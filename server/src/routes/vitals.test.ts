import { beforeAll, describe, expect, test } from "bun:test";

import type { HistoryPoint, VitalReading, WardEntry } from "@openpulse/shared";

import { createTestServer, NURSE } from "../testing.ts";
import type { TestServer } from "../testing.ts";

let server: TestServer;
let nurse: string;
let priya: string;

beforeAll(async () => {
  server = createTestServer();
  nurse = await server.signIn(NURSE);
  priya = await server.signInPatient("PS32");
  for (let i = 0; i < 3; i++) server.engine.tick();
});

describe("ward", () => {
  test("a clinician gets every patient's latest reading and trend", async () => {
    const response = await server.send("/api/vitals/ward", { cookie: nurse });
    expect(response.status).toBe(200);
    const ward = (await response.json()) as WardEntry[];
    expect(ward.map((entry) => entry.patientId)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(ward[0]?.trend).toHaveLength(3);
    expect(ward[0]?.latest).toEqual(ward[0]?.trend.at(-1) ?? null);
  });

  test("a patient is refused and a visitor must sign in", async () => {
    expect((await server.send("/api/vitals/ward", { cookie: priya })).status).toBe(403);
    expect((await server.send("/api/vitals/ward")).status).toBe(401);
  });
});

describe("one patient's vitals", () => {
  test("a clinician can read anyone's latest reading and history", async () => {
    const latest = (await (
      await server.send("/api/vitals/2/latest", { cookie: nurse })
    ).json()) as VitalReading;
    expect(latest.patientId).toBe(2);
    expect(typeof latest.heartRate).toBe("number");

    const history = (await (
      await server.send("/api/vitals/2/history?range=1h", { cookie: nurse })
    ).json()) as HistoryPoint[];
    expect(history.length).toBeGreaterThan(0);
    expect(history.reduce((sum, point) => sum + point.count, 0)).toBe(3);
    expect(history[0]?.heartRate).toMatchObject({
      min: expect.any(Number),
      max: expect.any(Number),
    });
  });

  test("a patient can read their own vitals and nobody else's", async () => {
    expect((await server.send("/api/vitals/1/latest", { cookie: priya })).status).toBe(200);
    expect((await server.send("/api/vitals/1/history?range=6h", { cookie: priya })).status).toBe(
      200,
    );

    for (const path of ["/api/vitals/2/latest", "/api/vitals/2/history?range=6h"]) {
      const response = await server.send(path, { cookie: priya });
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ error: "You don't have access to that" });
    }
  });

  test("both need a session", async () => {
    expect((await server.send("/api/vitals/1/latest")).status).toBe(401);
    expect((await server.send("/api/vitals/1/history?range=1h")).status).toBe(401);
  });

  test.each(["", "?range=30d", "?range=1H"])("history with %p is a 400", async (query) => {
    const response = await server.send(`/api/vitals/1/history${query}`, { cookie: nurse });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Choose a range of 1h, 6h, 1d or 7d" });
  });

  test("a patient with no readings has a null latest and an empty history", async () => {
    const empty = createTestServer();
    const cookie = await empty.signInPatient("PS32");
    expect(await (await empty.send("/api/vitals/1/latest", { cookie })).json()).toBeNull();
    expect(await (await empty.send("/api/vitals/1/history?range=7d", { cookie })).json()).toEqual(
      [],
    );
  });
});
