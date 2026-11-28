import { beforeAll, beforeEach, describe, expect, test } from "bun:test";

import type { ClinicalEvent, Scenario, SimulatorStatus } from "@openpulse/shared";

import { createTestServer, NURSE } from "../testing.ts";
import type { TestServer } from "../testing.ts";

let server: TestServer;
let nurse: string;
let patient: string;

beforeAll(async () => {
  const first = createTestServer();
  nurse = await first.signIn(NURSE);
  patient = await first.signInPatient("PS32");
});

beforeEach(() => {
  server = createTestServer();
});

const routes = [
  ["GET", "/api/simulator"],
  ["GET", "/api/simulator/scenarios"],
  ["POST", "/api/simulator/pause"],
  ["POST", "/api/simulator/resume"],
  ["POST", "/api/simulator/speed"],
  ["POST", "/api/simulator/scenario"],
  ["POST", "/api/simulator/reset"],
  ["GET", "/api/events"],
] as const;

describe("access", () => {
  test.each(routes)("%s %s needs a session", async (method, path) => {
    expect((await server.send(path, { method })).status).toBe(401);
  });

  test.each(routes)("%s %s refuses a patient", async (method, path) => {
    const response = await server.send(path, { method, cookie: patient });
    expect(response.status).toBe(403);
    expect(server.engine.status()).toMatchObject({ running: false, speed: 1 });
  });
});

describe("status and scenarios", () => {
  test("status lists every simulated patient", async () => {
    const status = (await (
      await server.send("/api/simulator", { cookie: nurse })
    ).json()) as SimulatorStatus;
    expect(status).toMatchObject({ running: false, speed: 1, tickSeconds: 120 });
    expect(status.patients).toHaveLength(9);
    expect(status.patients[0]).toMatchObject({ patientId: 6, name: "Robert Chen", scenario: null });
  });

  test("scenarios are listed without their internal effects", async () => {
    const scenarios = (await (
      await server.send("/api/simulator/scenarios", { cookie: nurse })
    ).json()) as Scenario[];
    expect(scenarios.map((scenario) => scenario.id)).toEqual([
      "bradycardia",
      "feverSpike",
      "desaturation",
      "hypertensiveCrisis",
    ]);
    expect(Object.keys(scenarios[0] ?? {}).toSorted()).toEqual([
      "description",
      "durationMinutes",
      "id",
      "name",
    ]);
  });
});

describe("controls", () => {
  test("resume and pause return the new status", async () => {
    const resumed = await server.send("/api/simulator/resume", { method: "POST", cookie: nurse });
    expect(await resumed.json()).toMatchObject({ running: true });
    const paused = await server.send("/api/simulator/pause", { method: "POST", cookie: nurse });
    expect(await paused.json()).toMatchObject({ running: false });
  });

  test("speed is set within 1 to 60", async () => {
    const response = await server.send("/api/simulator/speed", {
      cookie: nurse,
      json: { speed: 24 },
    });
    expect(await response.json()).toMatchObject({ speed: 24, tickSeconds: 5 });

    for (const speed of [0, 61, 1.5, "fast"]) {
      const bad = await server.send("/api/simulator/speed", { cookie: nurse, json: { speed } });
      expect(bad.status).toBe(400);
      expect(await bad.json()).toMatchObject({ fields: { speed: expect.any(String) } });
    }
    expect(server.engine.status().speed).toBe(24);
  });

  test("a scenario is applied, shows in the status and is logged as an event", async () => {
    const response = await server.send("/api/simulator/scenario", {
      cookie: nurse,
      json: { patientId: 2, scenarioId: "desaturation" },
    });
    expect(response.status).toBe(200);
    const status = (await response.json()) as SimulatorStatus;
    expect(status.patients.find((p) => p.patientId === 2)?.scenario).toEqual({
      id: "desaturation",
      name: "Desaturation",
      remainingMinutes: 30,
    });

    for (let i = 0; i < 12; i++) server.engine.tick();
    const events = (await (
      await server.send("/api/events", { cookie: nurse })
    ).json()) as ClinicalEvent[];
    expect(events.at(-1)).toMatchObject({ type: "scenario_started", patientId: 2 });
    expect(
      events.some((event) => event.type === "threshold_worsened" && event.measure === "spo2"),
    ).toBe(true);
    const times = events.map((event) => event.at);
    expect(times).toEqual(times.toSorted().toReversed());
  });

  test("a scenario for an unknown patient is a 404 and an unknown scenario is a 400", async () => {
    const missing = await server.send("/api/simulator/scenario", {
      cookie: nurse,
      json: { patientId: 999, scenarioId: "desaturation" },
    });
    expect(missing.status).toBe(404);

    const unknown = await server.send("/api/simulator/scenario", {
      cookie: nurse,
      json: { patientId: 2, scenarioId: "hiccups" },
    });
    expect(unknown.status).toBe(400);
    expect(await unknown.json()).toMatchObject({ fields: { scenarioId: expect.any(String) } });
  });

  test("reset clears one patient's scenario, or everyone's with no body", async () => {
    server.engine.applyScenario(1, "bradycardia");
    server.engine.applyScenario(2, "feverSpike");

    const one = (await (
      await server.send("/api/simulator/reset", { cookie: nurse, json: { patientId: 1 } })
    ).json()) as SimulatorStatus;
    expect(one.patients.find((p) => p.patientId === 1)?.scenario).toBeNull();
    expect(one.patients.find((p) => p.patientId === 2)?.scenario).not.toBeNull();

    const all = await server.send("/api/simulator/reset", { method: "POST", cookie: nurse });
    expect(all.status).toBe(200);
    expect(((await all.json()) as SimulatorStatus).patients.every((p) => p.scenario === null)).toBe(
      true,
    );

    const missing = await server.send("/api/simulator/reset", {
      cookie: nurse,
      json: { patientId: 999 },
    });
    expect(missing.status).toBe(404);
  });

  test("the event log keeps only the newest 50", async () => {
    for (let i = 0; i < 60; i++) server.engine.applyScenario(1, "bradycardia");
    const events = (await (
      await server.send("/api/events", { cookie: nurse })
    ).json()) as ClinicalEvent[];
    expect(events).toHaveLength(50);
  });
});
