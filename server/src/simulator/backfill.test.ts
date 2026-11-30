import { describe, expect, test } from "bun:test";

import { createClinicianStore } from "../db/clinicians.ts";
import { bunSql, openDatabase } from "../db/database.ts";
import { createPatientStore } from "../db/patients.ts";
import { seed } from "../db/seed.ts";
import { createVitalStore } from "../db/vitals.ts";
import { backfill } from "./backfill.ts";
import { seededRandom } from "./model.ts";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const now = new Date("2026-07-10T12:00:00Z").getTime();

function fresh() {
  const db = openDatabase(":memory:");
  const patients = createPatientStore(bunSql(db));
  seed({ clinicians: createClinicianStore(bunSql(db)), patients });
  return { db, vitals: createVitalStore(bunSql(db)) };
}

const times = (db: ReturnType<typeof fresh>["db"], patientId: number) =>
  db
    .query<{ recorded_at: number }, [number]>(
      "SELECT recorded_at FROM vital_readings WHERE patient_id = ? ORDER BY recorded_at",
    )
    .all(patientId)
    .map((row) => row.recorded_at);

describe("backfill", () => {
  test("an empty history is filled for the whole window at two-minute steps", () => {
    const { db, vitals } = fresh();
    const result = backfill(vitals, [1, 2], { now, historyDays: 1, random: seededRandom(1) });

    const perPatient = DAY / (2 * MINUTE) + 1;
    expect(result.inserted).toBe(2 * perPatient);
    const recorded = times(db, 1);
    expect(recorded[0]).toBe(now - DAY);
    expect(recorded.at(-1)).toBe(now);
    expect(new Set(recorded.slice(1).map((time, i) => time - (recorded[i] ?? 0)))).toEqual(
      new Set([2 * MINUTE]),
    );
    expect([...result.latent.keys()]).toEqual([1, 2]);
  });

  test("only the gap since the last stored reading is generated", () => {
    const { db, vitals } = fresh();
    backfill(vitals, [1], { now: now - 10 * MINUTE, historyDays: 1, random: seededRandom(1) });
    const before = vitals.count();

    const result = backfill(vitals, [1], { now, historyDays: 1, random: seededRandom(2) });
    expect(result.inserted).toBe(5);
    expect(vitals.count()).toBe(before + 5);
    const recorded = times(db, 1);
    expect(new Set(recorded).size).toBe(recorded.length);
    expect(recorded.at(-1)).toBe(now);
  });

  test("running it twice at the same moment adds nothing", () => {
    const { vitals } = fresh();
    backfill(vitals, [1, 2, 3], { now, historyDays: 1, random: seededRandom(1) });
    const count = vitals.count();
    const again = backfill(vitals, [1, 2, 3], { now, historyDays: 1, random: seededRandom(1) });
    expect(again.inserted).toBe(0);
    expect(vitals.count()).toBe(count);
  });

  test("generation continues from the last stored reading rather than jumping", () => {
    const { vitals } = fresh();
    vitals.insertMany([
      {
        patientId: 9,
        heartRate: 118,
        bpSystolic: 112,
        bpDiastolic: 70,
        spo2: 99,
        temperature: 36.6,
        isAnomaly: true,
        recordedAt: new Date(now - 2 * MINUTE).toISOString(),
      },
    ]);
    const result = backfill(vitals, [9], { now, historyDays: 1, random: () => 0.25 });
    expect(result.inserted).toBe(1);
    const next = vitals.latest(9);
    // Patient 9 rests at 76 bpm: one step from 118 should still be most of the way up.
    expect(next?.heartRate).toBeGreaterThan(105);
    expect(next?.heartRate).toBeLessThan(118);
    expect(result.latent.get(9)?.heartRate).toBeGreaterThan(105);
  });

  test("a reading older than the window doesn't pull the start before it", () => {
    const { db, vitals } = fresh();
    vitals.insertMany([
      {
        patientId: 1,
        heartRate: 84,
        bpSystolic: 142,
        bpDiastolic: 90,
        spo2: 98,
        temperature: 36.7,
        isAnomaly: false,
        recordedAt: new Date(now - 30 * DAY).toISOString(),
      },
    ]);
    backfill(vitals, [1], { now, historyDays: 1, random: seededRandom(1) });
    expect(times(db, 1)[1]).toBe(now - DAY);
  });

  test("stored values are in physiological range and flagged by the anomaly rule", () => {
    const { db, vitals } = fresh();
    backfill(vitals, [5], { now, historyDays: 7, random: seededRandom(4) });
    const summary = db
      .query<{ low: number; high: number; anomalies: number; total: number }, []>(
        `SELECT MIN(spo2) AS low, MAX(spo2) AS high, SUM(is_anomaly) AS anomalies, COUNT(*) AS total
         FROM vital_readings`,
      )
      .get();
    expect(summary?.low).toBeGreaterThanOrEqual(60);
    expect(summary?.high).toBeLessThanOrEqual(100);
    expect(summary?.anomalies).toBeGreaterThan(0);
    expect(summary?.anomalies).toBeLessThan((summary?.total ?? 0) / 4);
  });
});
