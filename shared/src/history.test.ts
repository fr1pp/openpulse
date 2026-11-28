import { describe, expect, test } from "bun:test";

import { bucketStart, mergeReading, RANGES } from "./history.ts";
import type { HistoryPoint } from "./history.ts";
import { formatMeasure, formatMeasureWithUnit, formatVital, roundVital } from "./vitals.ts";
import type { VitalReading } from "./vitals.ts";

const reading = (recordedAt: string, heartRate: number): VitalReading => ({
  patientId: 1,
  heartRate,
  bpSystolic: 120,
  bpDiastolic: 80,
  spo2: 97,
  temperature: 36.6,
  isAnomaly: false,
  recordedAt,
});

const now = new Date("2026-07-10T12:30:00Z").getTime();

describe("bucketStart", () => {
  test("floors to the bucket width", () => {
    const time = new Date("2026-07-10T12:03:41Z").getTime();
    expect(new Date(bucketStart(time, 120)).toISOString()).toBe("2026-07-10T12:02:00.000Z");
    expect(new Date(bucketStart(time, 3600)).toISOString()).toBe("2026-07-10T12:00:00.000Z");
  });
});

describe("mergeReading", () => {
  test("starts a new bucket for a later reading", () => {
    const points = mergeReading([], reading("2026-07-10T12:00:30Z", 70), "6h", now);
    expect(points).toHaveLength(1);
    expect(points[0]).toMatchObject({
      at: "2026-07-10T12:00:00.000Z",
      count: 1,
      heartRate: { min: 70, avg: 70, max: 70 },
    });
  });

  test("folds a reading into the bucket it belongs to", () => {
    let points = mergeReading([], reading("2026-07-10T12:00:10Z", 70), "6h", now);
    points = mergeReading(points, reading("2026-07-10T12:01:50Z", 80), "6h", now);
    expect(points).toHaveLength(1);
    expect(points[0]).toMatchObject({ count: 2, heartRate: { min: 70, avg: 75, max: 80 } });
  });

  test("ignores a reading older than the last bucket", () => {
    const points = mergeReading([], reading("2026-07-10T12:10:00Z", 70), "6h", now);
    expect(mergeReading(points, reading("2026-07-10T12:00:00Z", 90), "6h", now)).toBe(points);
  });

  test("drops buckets that have left the range", () => {
    const old: HistoryPoint = {
      at: "2026-07-10T11:00:00.000Z",
      count: 1,
      heartRate: { min: 60, avg: 60, max: 60 },
      bpSystolic: null,
      bpDiastolic: null,
      spo2: null,
      temperature: null,
    };
    const points = mergeReading([old], reading("2026-07-10T12:29:00Z", 70), "1h", now);
    expect(points.map((point) => point.at)).toEqual(["2026-07-10T12:29:00.000Z"]);
  });

  test("keeps the earlier statistic when a vital is missing", () => {
    let points = mergeReading([], reading("2026-07-10T12:00:10Z", 70), "6h", now);
    points = mergeReading(
      points,
      { ...reading("2026-07-10T12:01:00Z", 80), spo2: null },
      "6h",
      now,
    );
    expect(points[0]?.spo2).toEqual({ min: 97, avg: 97, max: 97 });
  });

  test("no range asks for more than 180 buckets", () => {
    for (const range of Object.values(RANGES)) {
      expect(range.seconds / range.bucketSeconds).toBeLessThanOrEqual(180);
    }
  });
});

describe("formatting", () => {
  test("each vital has its own precision", () => {
    expect(formatVital("heartRate", 71.6)).toBe("72");
    expect(formatVital("spo2", 96.4)).toBe("96");
    expect(formatVital("temperature", 36.64)).toBe("36.6");
  });

  test("a missing value is a dash, never NaN", () => {
    expect(formatVital("heartRate", null)).toBe("–");
    expect(formatVital("heartRate", Number.NaN)).toBe("–");
    expect(formatMeasure("bloodPressure", null)).toBe("–/–");
  });

  test("blood pressure joins both numbers", () => {
    expect(formatMeasure("bloodPressure", { bpSystolic: 121.4, bpDiastolic: 79.6 })).toBe("121/80");
    expect(formatMeasureWithUnit("bloodPressure", { bpSystolic: 121, bpDiastolic: 80 })).toBe(
      "121/80 mmHg",
    );
    expect(formatMeasureWithUnit("spo2", { spo2: 97 })).toBe("97%");
  });

  test("roundVital rounds to the recorded precision", () => {
    expect(roundVital("spo2", 94.5)).toBe(95);
    expect(roundVital("temperature", 37.25)).toBe(37.3);
  });
});
