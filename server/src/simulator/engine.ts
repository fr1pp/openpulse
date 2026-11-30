import {
  classifyMeasure,
  classifyReading,
  formatMeasureWithUnit,
  MEASURE_INFO,
  MEASURES,
  RECOVERY_READINGS,
  SAMPLE_MINUTES,
  severity,
  SPEED_MAX,
  SPEED_MIN,
} from "@openpulse/shared";
import type {
  ClinicalEvent,
  ClinicalEventType,
  Level,
  Measure,
  ScenarioId,
  SimulatedPatient,
  SimulatorStatus,
  Status,
  VitalReading,
} from "@openpulse/shared";

import { baselineFor, initialLatent, isAnomalous, meansOf, observe, stepLatent } from "./model.ts";
import type { Baseline, Random, Vitals } from "./model.ts";
import { SCENARIOS } from "./scenarios.ts";
import type { ScenarioDefinition } from "./scenarios.ts";

export interface EngineOptions {
  onReadings: (readings: VitalReading[]) => void;
  onEvent: (event: ClinicalEvent) => void;
  onStatus: (status: SimulatorStatus) => void;
  random?: Random;
  now?: () => number;
  /** Schedules `callback` and returns a function that cancels it. */
  setTimer?: (callback: () => void, delayMs: number) => () => void;
}

export interface SimulatedPatientInput {
  id: number;
  name: string;
  baseline?: Baseline;
  latent?: Vitals;
}

interface MeasureWatch {
  reported: Level;
  normalStreak: number;
  calmerStreak: number;
}

interface PatientState {
  id: number;
  name: string;
  baseline: Baseline;
  latent: Vitals;
  values: Vitals;
  isAnomaly: boolean;
  scenario: { definition: ScenarioDefinition; endsAtMinute: number } | null;
  watch: Record<Measure, MeasureWatch>;
}

/** Everything the engine holds in memory, as plain JSON, so a host that restarts can carry on. */
export interface EngineSnapshot {
  running: boolean;
  speed: number;
  startedAt: number;
  simulatedMinutes: number;
  eventCount: number;
  patients: Array<{
    id: number;
    latent: Vitals;
    scenario: { id: ScenarioId; endsAtMinute: number } | null;
    watch: Record<Measure, MeasureWatch>;
  }>;
}

// A simulated reading always has every vital, so there is always something to judge.
function known(status: Status): Level {
  return status === "unknown" ? "normal" : status;
}

function levelOf(values: Vitals): Level {
  return known(classifyReading(values));
}

export class SimulatorEngine {
  private readonly patients = new Map<number, PatientState>();
  private readonly options: EngineOptions;
  private readonly random: Random;
  private readonly now: () => number;
  private readonly setTimer: (callback: () => void, delayMs: number) => () => void;
  private startedAt: number;
  private simulatedMinutes = 0;
  private speed = SPEED_MIN;
  private running = false;
  private cancelTimer: (() => void) | null = null;
  private eventCount = 0;

  constructor(options: EngineOptions) {
    this.options = options;
    this.random = options.random ?? Math.random;
    this.now = options.now ?? Date.now;
    this.setTimer =
      options.setTimer ??
      ((callback, delayMs) => {
        const timer = setTimeout(callback, delayMs);
        return () => clearTimeout(timer);
      });
    this.startedAt = this.now();
  }

  syncPatients(list: readonly SimulatedPatientInput[]): void {
    const ids = new Set(list.map((patient) => patient.id));
    for (const id of this.patients.keys()) {
      if (!ids.has(id)) this.patients.delete(id);
    }
    for (const input of list) {
      const existing = this.patients.get(input.id);
      if (existing) {
        existing.name = input.name;
        continue;
      }
      const baseline = input.baseline ?? baselineFor(input.id);
      const latent = input.latent ?? initialLatent(baseline, this.random);
      const values = observe(latent, baseline);
      // Starting from the current status keeps a chronically abnormal patient
      // from raising a fresh event every time the server boots.
      const watchFrom = (measure: Measure): MeasureWatch => ({
        reported: known(classifyMeasure(measure, values)),
        normalStreak: 0,
        calmerStreak: 0,
      });
      const watch: Record<Measure, MeasureWatch> = {
        heartRate: watchFrom("heartRate"),
        bloodPressure: watchFrom("bloodPressure"),
        spo2: watchFrom("spo2"),
        temperature: watchFrom("temperature"),
      };
      this.patients.set(input.id, {
        id: input.id,
        name: input.name,
        baseline,
        latent,
        values,
        isAnomaly: isAnomalous(values, baseline),
        scenario: null,
        watch,
      });
    }
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.schedule();
  }

  stop(): void {
    this.running = false;
    this.cancel();
  }

  pause(): void {
    if (!this.running) return;
    this.stop();
    this.publishStatus();
  }

  resume(): void {
    if (this.running) return;
    this.start();
    this.publishStatus();
  }

  setSpeed(speed: number): void {
    this.speed = Math.min(SPEED_MAX, Math.max(SPEED_MIN, Math.round(speed)));
    if (this.running) this.schedule();
    this.publishStatus();
  }

  applyScenario(patientId: number, scenarioId: ScenarioId): boolean {
    const patient = this.patients.get(patientId);
    if (!patient) return false;
    const definition = SCENARIOS[scenarioId];
    patient.scenario = {
      definition,
      endsAtMinute: this.simulatedMinutes + definition.durationMinutes,
    };
    this.emit(patient, "scenario_started", `${definition.name} scenario started`);
    this.publishStatus();
    return true;
  }

  /** Returns false when `patientId` is given and isn't simulated. */
  reset(patientId?: number): boolean {
    const one = patientId === undefined ? undefined : this.patients.get(patientId);
    if (patientId !== undefined && !one) return false;
    for (const patient of one ? [one] : this.patients.values()) {
      if (patient.scenario) {
        const { name } = patient.scenario.definition;
        patient.scenario = null;
        this.emit(patient, "scenario_ended", `${name} scenario ended`);
      }
      patient.latent = meansOf(patient.baseline);
      patient.values = observe(patient.latent, patient.baseline);
      this.updateAnomaly(patient);
    }
    this.publishStatus();
    return true;
  }

  tick(): void {
    this.simulatedMinutes += SAMPLE_MINUTES;
    const recordedAt = new Date(this.now()).toISOString();
    const readings: VitalReading[] = [];

    for (const patient of this.patients.values()) {
      if (patient.scenario && this.simulatedMinutes > patient.scenario.endsAtMinute) {
        const { name } = patient.scenario.definition;
        patient.scenario = null;
        this.emit(patient, "scenario_ended", `${name} scenario ended`);
      }

      patient.latent = stepLatent(
        patient.latent,
        patient.baseline,
        SAMPLE_MINUTES,
        this.random,
        patient.scenario?.definition.effect,
      );
      patient.values = observe(patient.latent, patient.baseline);
      this.updateAnomaly(patient);
      this.updateThresholds(patient);

      readings.push({
        patientId: patient.id,
        ...patient.values,
        isAnomaly: patient.isAnomaly,
        recordedAt,
      });
    }

    this.options.onReadings(readings);
    this.publishStatus();
  }

  status(): SimulatorStatus {
    return {
      running: this.running,
      speed: this.speed,
      tickSeconds: this.tickDelayMs() / 1000,
      simulatedTime: new Date(this.startedAt + this.simulatedMinutes * 60_000).toISOString(),
      patients: [...this.patients.values()].map((patient) => this.describe(patient)),
    };
  }

  snapshot(): EngineSnapshot {
    return {
      running: this.running,
      speed: this.speed,
      startedAt: this.startedAt,
      simulatedMinutes: this.simulatedMinutes,
      eventCount: this.eventCount,
      patients: [...this.patients.values()].map((patient) => ({
        id: patient.id,
        latent: { ...patient.latent },
        scenario: patient.scenario
          ? { id: patient.scenario.definition.id, endsAtMinute: patient.scenario.endsAtMinute }
          : null,
        watch: structuredClone(patient.watch),
      })),
    };
  }

  /**
   * Puts back what `snapshot()` took, for the patients already synced. The engine is left
   * stopped and nothing is published: call `start()` if the snapshot was running.
   */
  restore(snapshot: EngineSnapshot): void {
    this.stop();
    this.speed = snapshot.speed;
    this.startedAt = snapshot.startedAt;
    this.simulatedMinutes = snapshot.simulatedMinutes;
    this.eventCount = snapshot.eventCount;
    for (const saved of snapshot.patients) {
      const patient = this.patients.get(saved.id);
      if (!patient) continue;
      patient.latent = { ...saved.latent };
      patient.values = observe(patient.latent, patient.baseline);
      patient.isAnomaly = isAnomalous(patient.values, patient.baseline);
      patient.scenario = saved.scenario
        ? { definition: SCENARIOS[saved.scenario.id], endsAtMinute: saved.scenario.endsAtMinute }
        : null;
      patient.watch = structuredClone(saved.watch);
    }
  }

  has(patientId: number): boolean {
    return this.patients.has(patientId);
  }

  private describe(patient: PatientState): SimulatedPatient {
    return {
      patientId: patient.id,
      name: patient.name,
      values: { ...patient.values },
      level: levelOf(patient.values),
      isAnomaly: patient.isAnomaly,
      scenario: patient.scenario
        ? {
            id: patient.scenario.definition.id,
            name: patient.scenario.definition.name,
            remainingMinutes: Math.max(0, patient.scenario.endsAtMinute - this.simulatedMinutes),
          }
        : null,
    };
  }

  private updateAnomaly(patient: PatientState): void {
    const anomalous = isAnomalous(patient.values, patient.baseline);
    if (anomalous === patient.isAnomaly) return;
    patient.isAnomaly = anomalous;
    if (anomalous) {
      this.emit(patient, "anomaly_started", "Readings are outside this patient's usual range");
    } else {
      this.emit(patient, "anomaly_resolved", "Readings are back within this patient's usual range");
    }
  }

  private updateThresholds(patient: PatientState): void {
    for (const measure of MEASURES) {
      const watch = patient.watch[measure];
      const status = known(classifyMeasure(measure, patient.values));
      const reading = `${MEASURE_INFO[measure].shortLabel} ${formatMeasureWithUnit(measure, patient.values)}`;

      if (severity(status) > severity(watch.reported)) {
        watch.reported = status;
        watch.normalStreak = 0;
        watch.calmerStreak = 0;
        this.emit(patient, "threshold_worsened", `${reading} is ${status}`, measure, status);
        continue;
      }

      watch.normalStreak = status === "normal" ? watch.normalStreak + 1 : 0;
      watch.calmerStreak = severity(status) < severity(watch.reported) ? watch.calmerStreak + 1 : 0;

      if (watch.reported !== "normal" && watch.normalStreak >= RECOVERY_READINGS) {
        watch.reported = "normal";
        watch.normalStreak = 0;
        watch.calmerStreak = 0;
        this.emit(
          patient,
          "threshold_improved",
          `${reading} is back in the normal range`,
          measure,
          "normal",
        );
      } else if (status !== "normal" && watch.calmerStreak >= RECOVERY_READINGS) {
        // Settling from critical to concerning raises no event, but a later
        // return to critical has to: lower what counts as already reported.
        watch.reported = status;
        watch.calmerStreak = 0;
      }
    }
  }

  private emit(
    patient: PatientState,
    type: ClinicalEventType,
    message: string,
    measure?: Measure,
    measureLevel?: Level,
  ): void {
    const at = this.now();
    this.eventCount += 1;
    this.options.onEvent({
      id: `${at.toString(36)}-${this.eventCount.toString(36)}`,
      type,
      patientId: patient.id,
      patientName: patient.name,
      level: levelOf(patient.values),
      ...(measure ? { measure } : {}),
      ...(measureLevel ? { measureLevel } : {}),
      message,
      at: new Date(at).toISOString(),
    });
  }

  private tickDelayMs(): number {
    return (SAMPLE_MINUTES * 60_000) / this.speed;
  }

  private schedule(): void {
    this.cancel();
    this.cancelTimer = this.setTimer(() => {
      this.cancelTimer = null;
      this.tick();
      if (this.running) this.schedule();
    }, this.tickDelayMs());
  }

  private cancel(): void {
    this.cancelTimer?.();
    this.cancelTimer = null;
  }

  private publishStatus(): void {
    this.options.onStatus(this.status());
  }
}
