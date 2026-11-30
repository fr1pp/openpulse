import { describe, expect, test } from "bun:test";

import { classify, classifyMeasure, RECOVERY_READINGS, SAMPLE_MINUTES } from "@openpulse/shared";
import type {
  ClinicalEvent,
  Measure,
  ScenarioId,
  SimulatorStatus,
  VitalKey,
  VitalReading,
} from "@openpulse/shared";

import { SimulatorEngine } from "./engine.ts";
import { DEFAULT_BASELINE, meansOf, seededRandom } from "./model.ts";
import type { Random } from "./model.ts";
import { SCENARIOS } from "./scenarios.ts";

function harness(options: { seed?: number; random?: Random } = {}) {
  const readings: VitalReading[][] = [];
  const events: ClinicalEvent[] = [];
  const statuses: SimulatorStatus[] = [];
  const timers: Array<{ callback: () => void; delayMs: number }> = [];
  let now = new Date("2026-07-10T12:00:00Z").getTime();

  const engine = new SimulatorEngine({
    onReadings: (batch) => readings.push(batch),
    onEvent: (event) => events.push(event),
    onStatus: (status) => statuses.push(status),
    random: options.random ?? seededRandom(options.seed ?? 1),
    now: () => now,
    setTimer(callback, delayMs) {
      const timer = { callback, delayMs };
      timers.push(timer);
      return () => {
        const index = timers.indexOf(timer);
        if (index !== -1) timers.splice(index, 1);
      };
    },
  });

  return {
    engine,
    readings,
    events,
    statuses,
    timers,
    advance(ms: number) {
      now += ms;
    },
    /** Runs the pending timer the way the clock would. */
    fire() {
      const timer = timers.shift();
      if (!timer) throw new Error("No timer is pending");
      now += timer.delayMs;
      timer.callback();
    },
    eventsOfType: (type: ClinicalEvent["type"]) => events.filter((event) => event.type === type),
  };
}

function thresholdEvents(events: ClinicalEvent[], measure: Measure) {
  return events
    .filter((event) => event.measure === measure)
    .map((event) => [event.type, event.message]);
}

const ada = { id: 100, name: "Ada Default" };
// gaussian() multiplies by cos(2π·v), which is zero at v = 0.25.
const noNoise: Random = () => 0.25;

describe("ticking", () => {
  test("a tick reports one reading per patient, stamped with the wall clock", () => {
    const h = harness();
    h.engine.syncPatients([ada, { id: 101, name: "Ben Default" }]);
    h.engine.tick();
    expect(h.readings).toHaveLength(1);
    expect(h.readings[0]?.map((reading) => reading.patientId)).toEqual([100, 101]);
    expect(h.readings[0]?.[0]?.recordedAt).toBe("2026-07-10T12:00:00.000Z");
    expect(h.statuses).toHaveLength(1);
  });

  test("simulated time advances two minutes a tick, whatever the speed", () => {
    const h = harness();
    h.engine.syncPatients([ada]);
    h.engine.setSpeed(60);
    h.engine.tick();
    h.engine.tick();
    expect(h.engine.status().simulatedTime).toBe("2026-07-10T12:04:00.000Z");
  });

  test("start schedules the next reading and each tick re-arms it", () => {
    const h = harness();
    h.engine.syncPatients([ada]);
    h.engine.start();
    expect(h.timers.map((timer) => timer.delayMs)).toEqual([SAMPLE_MINUTES * 60_000]);
    h.fire();
    expect(h.readings).toHaveLength(1);
    expect(h.timers).toHaveLength(1);
    expect(h.readings[0]?.[0]?.recordedAt).toBe("2026-07-10T12:02:00.000Z");
  });

  test("a speed change re-arms the timer with the shorter delay straight away", () => {
    const h = harness();
    h.engine.syncPatients([ada]);
    h.engine.start();
    h.engine.setSpeed(24);
    expect(h.timers.map((timer) => timer.delayMs)).toEqual([5000]);
    expect(h.engine.status()).toMatchObject({ speed: 24, tickSeconds: 5, running: true });
  });

  test("speed is clamped to the supported range", () => {
    const h = harness();
    h.engine.setSpeed(1000);
    expect(h.engine.status().speed).toBe(60);
    h.engine.setSpeed(0);
    expect(h.engine.status().speed).toBe(1);
  });

  test("pause cancels the pending reading and resume schedules one again", () => {
    const h = harness();
    h.engine.syncPatients([ada]);
    h.engine.start();
    h.engine.pause();
    expect(h.timers).toHaveLength(0);
    expect(h.engine.status().running).toBe(false);
    expect(h.statuses.at(-1)?.running).toBe(false);

    h.engine.setSpeed(12);
    expect(h.timers).toHaveLength(0);

    h.engine.resume();
    expect(h.timers.map((timer) => timer.delayMs)).toEqual([10_000]);
    expect(h.statuses.at(-1)?.running).toBe(true);
  });
});

describe("patients", () => {
  test("sync adds, renames and removes", () => {
    const h = harness();
    h.engine.syncPatients([ada, { id: 101, name: "Ben Default" }]);
    h.engine.syncPatients([
      { id: 100, name: "Ada Renamed" },
      { id: 102, name: "Cy Default" },
    ]);
    expect(h.engine.status().patients.map((patient) => [patient.patientId, patient.name])).toEqual([
      [100, "Ada Renamed"],
      [102, "Cy Default"],
    ]);
  });

  test("a patient continues from the latent state it is given", () => {
    const h = harness({ random: noNoise });
    const latent = { ...meansOf(DEFAULT_BASELINE), heartRate: 90 };
    h.engine.syncPatients([{ ...ada, latent }]);
    expect(h.engine.status().patients[0]?.values.heartRate).toBe(90);
  });

  test("a patient who starts out of range raises no event until something changes", () => {
    const h = harness({ random: noNoise });
    const baseline = { ...DEFAULT_BASELINE, bpSystolic: { mean: 150, sd: 10 } };
    h.engine.syncPatients([{ ...ada, baseline }]);
    for (let i = 0; i < 10; i++) h.engine.tick();
    expect(h.events).toEqual([]);
  });
});

describe("scenarios", () => {
  const critical: Record<ScenarioId, VitalKey> = {
    bradycardia: "heartRate",
    feverSpike: "temperature",
    desaturation: "spo2",
    hypertensiveCrisis: "bpSystolic",
  };

  test.each(Object.keys(SCENARIOS) as ScenarioId[])(
    "%s turns its vital critical within its duration and the patient recovers afterwards",
    (scenarioId) => {
      const key = critical[scenarioId];
      const h = harness({ seed: 11 });
      h.engine.syncPatients([{ ...ada, latent: meansOf(DEFAULT_BASELINE) }]);
      expect(h.engine.applyScenario(ada.id, scenarioId)).toBe(true);

      const ticks = SCENARIOS[scenarioId].durationMinutes / SAMPLE_MINUTES;
      const during: string[] = [];
      for (let i = 0; i < ticks; i++) {
        h.engine.tick();
        during.push(classify(key, h.readings.at(-1)?.[0]?.[key]));
      }
      expect(during).toContain("critical");
      expect(h.engine.status().patients[0]?.scenario).not.toBeNull();

      for (let i = 0; i < 120; i++) h.engine.tick();
      expect(h.engine.status().patients[0]?.scenario).toBeNull();
      const settled = h.readings.slice(-30).map((batch) => classify(key, batch[0]?.[key]));
      expect(settled.filter((status) => status === "critical")).toEqual([]);
    },
  );

  test("start and end are reported, and the end comes after the duration in simulated time", () => {
    for (const speed of [1, 60]) {
      const h = harness();
      h.engine.syncPatients([ada]);
      h.engine.setSpeed(speed);
      h.engine.applyScenario(ada.id, "bradycardia");
      expect(h.eventsOfType("scenario_started")).toHaveLength(1);
      expect(h.engine.status().patients[0]?.scenario).toEqual({
        id: "bradycardia",
        name: "Bradycardia",
        remainingMinutes: 30,
      });

      for (let i = 0; i < 15; i++) h.engine.tick();
      expect(h.eventsOfType("scenario_ended")).toHaveLength(0);
      expect(h.engine.status().patients[0]?.scenario?.remainingMinutes).toBe(0);

      h.engine.tick();
      expect(h.eventsOfType("scenario_ended")).toHaveLength(1);
      expect(h.engine.status().patients[0]?.scenario).toBeNull();
    }
  });

  test("a new scenario replaces the active one", () => {
    const h = harness();
    h.engine.syncPatients([ada]);
    h.engine.applyScenario(ada.id, "bradycardia");
    h.engine.applyScenario(ada.id, "feverSpike");
    expect(h.engine.status().patients[0]?.scenario?.id).toBe("feverSpike");
  });

  test("an unknown patient is refused", () => {
    const h = harness();
    expect(h.engine.applyScenario(999, "bradycardia")).toBe(false);
    expect(h.events).toEqual([]);
  });
});

describe("threshold events", () => {
  test("worsening is reported at once, recovery only after three normal readings", () => {
    const h = harness({ random: noNoise });
    h.engine.syncPatients([{ ...ada, latent: meansOf(DEFAULT_BASELINE) }]);
    h.engine.applyScenario(ada.id, "desaturation");

    const statuses: string[] = [];
    for (let i = 0; i < 15; i++) {
      h.engine.tick();
      statuses.push(classifyMeasure("spo2", h.readings.at(-1)?.[0]));
    }
    const firstConcerning = statuses.indexOf("concerning");
    const firstCritical = statuses.indexOf("critical");
    expect(firstConcerning).toBeGreaterThanOrEqual(0);
    expect(firstCritical).toBeGreaterThan(firstConcerning);

    const worsened = thresholdEvents(h.events, "spo2");
    expect(worsened.map(([type]) => type)).toEqual(["threshold_worsened", "threshold_worsened"]);
    expect(worsened[0]?.[1]).toMatch(/^SpO₂ \d+% is concerning$/);
    expect(worsened[1]?.[1]).toMatch(/^SpO₂ \d+% is critical$/);
    expect(h.events.find((event) => event.message.endsWith("is critical"))?.level).toBe("critical");
    expect(
      h.events.filter((event) => event.measure === "spo2").map((event) => event.measureLevel),
    ).toEqual(["concerning", "critical"]);

    statuses.length = 0;
    const improvedAt: number[] = [];
    for (let i = 0; i < 40; i++) {
      h.engine.tick();
      statuses.push(classifyMeasure("spo2", h.readings.at(-1)?.[0]));
      if (h.eventsOfType("threshold_improved").some((event) => event.measure === "spo2")) {
        improvedAt.push(i);
      }
    }
    const firstNormal = statuses.indexOf("normal");
    expect(firstNormal).toBeGreaterThanOrEqual(0);
    expect(improvedAt[0]).toBe(firstNormal + RECOVERY_READINGS - 1);
    expect(thresholdEvents(h.events, "spo2").at(-1)).toEqual([
      "threshold_improved",
      expect.stringMatching(/^SpO₂ \d+% is back in the normal range$/),
    ]);
    expect(thresholdEvents(h.events, "spo2")).toHaveLength(3);
  });

  test("a value hovering on a threshold doesn't raise an event per reading", () => {
    // Alternates just under and just over the concerning limit for heart rate.
    let flip = false;
    const h = harness({ random: noNoise });
    const baseline = { ...DEFAULT_BASELINE, heartRate: { mean: 100, sd: 7 } };
    h.engine.syncPatients([{ ...ada, baseline, latent: meansOf(baseline) }]);
    const state = h.engine as unknown as {
      patients: Map<number, { latent: Record<VitalKey, number> }>;
    };
    for (let i = 0; i < 40; i++) {
      flip = !flip;
      const patient = state.patients.get(ada.id);
      if (patient) patient.latent.heartRate = flip ? 104.2 : 99.4;
      h.engine.tick();
    }
    const seen = new Set(h.readings.map((batch) => classify("heartRate", batch[0]?.heartRate)));
    expect(seen).toEqual(new Set(["normal", "concerning"]));
    expect(thresholdEvents(h.events, "heartRate")).toEqual([
      ["threshold_worsened", expect.stringMatching(/^HR \d+ bpm is concerning$/)],
    ]);
  });

  test("critical easing to concerning is silent, but a return to critical is reported", () => {
    const h = harness({ random: noNoise });
    h.engine.syncPatients([{ ...ada, latent: meansOf(DEFAULT_BASELINE) }]);
    const state = h.engine as unknown as {
      patients: Map<number, { latent: Record<VitalKey, number> }>;
    };
    const hold = (heartRate: number, ticks: number) => {
      for (let i = 0; i < ticks; i++) {
        const patient = state.patients.get(ada.id);
        // Solve the reversion step backwards so the reading lands on `heartRate`.
        if (patient) patient.latent.heartRate = 74 + (heartRate - 74) / Math.exp(-0.075 * 2);
        h.engine.tick();
      }
    };
    hold(130, 2);
    hold(110, 5);
    hold(130, 1);
    expect(thresholdEvents(h.events, "heartRate").map(([, message]) => message)).toEqual([
      "HR 130 bpm is critical",
      "HR 130 bpm is critical",
    ]);
  });
});

describe("anomaly events", () => {
  test("start and resolution are each reported once", () => {
    const h = harness({ random: noNoise });
    h.engine.syncPatients([{ ...ada, latent: meansOf(DEFAULT_BASELINE) }]);
    h.engine.applyScenario(ada.id, "feverSpike");
    for (let i = 0; i < 100; i++) h.engine.tick();
    expect(h.eventsOfType("anomaly_started")).toHaveLength(1);
    expect(h.eventsOfType("anomaly_resolved")).toHaveLength(1);
    expect(h.readings.some((batch) => batch[0]?.isAnomaly)).toBe(true);
    expect(h.readings.at(-1)?.[0]?.isAnomaly).toBe(false);
  });
});

describe("reset", () => {
  test("returns a patient to baseline and ends the scenario", () => {
    const h = harness({ random: noNoise });
    h.engine.syncPatients([{ ...ada, latent: meansOf(DEFAULT_BASELINE) }]);
    h.engine.applyScenario(ada.id, "hypertensiveCrisis");
    for (let i = 0; i < 10; i++) h.engine.tick();
    expect(h.engine.status().patients[0]?.level).toBe("critical");

    expect(h.engine.reset(ada.id)).toBe(true);
    const patient = h.engine.status().patients[0];
    expect(patient?.scenario).toBeNull();
    expect(patient?.values).toEqual({
      heartRate: 74,
      bpSystolic: 120,
      bpDiastolic: 78,
      spo2: 97,
      temperature: 36.6,
    });
    expect(patient?.isAnomaly).toBe(false);
    expect(h.eventsOfType("scenario_ended")).toHaveLength(1);
  });

  test("with no id resets everyone; an unknown id is refused", () => {
    const h = harness();
    h.engine.syncPatients([ada, { id: 101, name: "Ben Default" }]);
    h.engine.applyScenario(100, "bradycardia");
    h.engine.applyScenario(101, "feverSpike");
    expect(h.engine.reset()).toBe(true);
    expect(h.engine.status().patients.every((patient) => patient.scenario === null)).toBe(true);
    expect(h.engine.reset(999)).toBe(false);
  });
});

test("event ids are unique", () => {
  const h = harness({ seed: 3 });
  h.engine.syncPatients([ada, { id: 101, name: "Ben Default" }]);
  h.engine.applyScenario(100, "desaturation");
  h.engine.applyScenario(101, "hypertensiveCrisis");
  for (let i = 0; i < 60; i++) h.engine.tick();
  expect(h.events.length).toBeGreaterThan(4);
  expect(new Set(h.events.map((event) => event.id)).size).toBe(h.events.length);
});

describe("snapshot and restore", () => {
  const roster = [
    { id: 1, name: "Ada Lovelace" },
    { id: 2, name: "Alan Turing" },
  ];

  test("a restored engine carries on exactly where the first one was", () => {
    const first = harness({ seed: 3 });
    first.engine.syncPatients(roster);
    first.engine.start();
    first.engine.setSpeed(10);
    first.engine.applyScenario(2, "desaturation");
    first.fire();
    first.fire();
    const snapshot = structuredClone(first.engine.snapshot());

    const second = harness({ seed: 9 });
    second.engine.syncPatients(roster);
    second.engine.restore(snapshot);

    expect(second.engine.snapshot()).toEqual({ ...snapshot, running: false });
    const { running: _running, ...restored } = second.engine.status();
    const { running: _wasRunning, ...original } = first.engine.status();
    expect(restored).toEqual(original);
  });

  test("restoring schedules nothing until the engine is started", () => {
    const first = harness();
    first.engine.syncPatients(roster);
    first.engine.start();
    const snapshot = first.engine.snapshot();
    expect(snapshot.running).toBe(true);

    const second = harness();
    second.engine.syncPatients(roster);
    second.engine.restore(snapshot);
    expect(second.timers).toHaveLength(0);
    expect(second.engine.status().running).toBe(false);
    expect(second.statuses).toHaveLength(0);

    second.engine.start();
    expect(second.timers).toHaveLength(1);
  });

  test("a scenario keeps its remaining time and still ends", () => {
    const first = harness();
    first.engine.syncPatients(roster);
    first.engine.applyScenario(1, "feverSpike");
    first.engine.tick();
    const remaining = first.engine.status().patients[0]?.scenario?.remainingMinutes;

    const second = harness();
    second.engine.syncPatients(roster);
    second.engine.restore(first.engine.snapshot());
    expect(second.engine.status().patients[0]?.scenario?.remainingMinutes).toBe(remaining);

    const ticks = SCENARIOS.feverSpike.durationMinutes / SAMPLE_MINUTES + 1;
    for (let tick = 0; tick < ticks; tick++) second.engine.tick();
    expect(second.eventsOfType("scenario_ended")).toHaveLength(1);
  });

  test("a patient who has since been removed is skipped", () => {
    const first = harness();
    first.engine.syncPatients(roster);
    const snapshot = first.engine.snapshot();

    const second = harness();
    second.engine.syncPatients([{ id: 2, name: "Alan Turing" }]);
    second.engine.restore(snapshot);
    expect(second.engine.status().patients.map((patient) => patient.patientId)).toEqual([2]);
  });

  test("event ids don't repeat after a restore", () => {
    const first = harness();
    first.engine.syncPatients(roster);
    first.engine.applyScenario(1, "bradycardia");

    const second = harness();
    second.engine.syncPatients(roster);
    second.engine.restore(first.engine.snapshot());
    second.engine.applyScenario(2, "bradycardia");
    expect(second.events[0]?.id).not.toBe(first.events[0]?.id);
  });
});
