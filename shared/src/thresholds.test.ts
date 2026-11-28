import { describe, expect, test } from "bun:test";

import { bands, classify, classifyMeasure, classifyReading, worst } from "./thresholds.ts";

describe("classify", () => {
  test.each([
    ["heartRate", 49, "critical"],
    ["heartRate", 50, "concerning"],
    ["heartRate", 59, "concerning"],
    ["heartRate", 60, "normal"],
    ["heartRate", 100, "normal"],
    ["heartRate", 101, "concerning"],
    ["heartRate", 120, "concerning"],
    ["heartRate", 121, "critical"],
    ["bpSystolic", 79, "critical"],
    ["bpSystolic", 80, "concerning"],
    ["bpSystolic", 90, "normal"],
    ["bpSystolic", 140, "normal"],
    ["bpSystolic", 160, "concerning"],
    ["bpSystolic", 161, "critical"],
    ["bpDiastolic", 90, "normal"],
    ["bpDiastolic", 91, "concerning"],
    ["bpDiastolic", 101, "critical"],
    ["spo2", 100, "normal"],
    ["spo2", 95, "normal"],
    ["spo2", 94, "concerning"],
    ["spo2", 90, "concerning"],
    ["spo2", 89, "critical"],
    ["temperature", 34.9, "critical"],
    ["temperature", 35, "concerning"],
    ["temperature", 36.1, "normal"],
    ["temperature", 37.2, "normal"],
    ["temperature", 37.3, "concerning"],
    ["temperature", 38.5, "concerning"],
    ["temperature", 38.6, "critical"],
  ] as const)("%s %d is %s", (key, value, expected) => {
    expect(classify(key, value)).toBe(expected);
  });

  test("a missing value is unknown, not normal", () => {
    expect(classify("heartRate", null)).toBe("unknown");
    expect(classify("heartRate", undefined)).toBe("unknown");
    expect(classify("heartRate", Number.NaN)).toBe("unknown");
  });
});

describe("worst", () => {
  test("picks the most severe status", () => {
    expect(worst(["normal", "critical", "concerning"])).toBe("critical");
    expect(worst(["normal", "unknown"])).toBe("normal");
    expect(worst([])).toBe("unknown");
  });
});

describe("classifyMeasure", () => {
  test("blood pressure is judged on both numbers", () => {
    expect(classifyMeasure("bloodPressure", { bpSystolic: 120, bpDiastolic: 80 })).toBe("normal");
    expect(classifyMeasure("bloodPressure", { bpSystolic: 120, bpDiastolic: 95 })).toBe(
      "concerning",
    );
    expect(classifyMeasure("bloodPressure", { bpSystolic: 170, bpDiastolic: 95 })).toBe("critical");
  });

  test("no values means unknown", () => {
    expect(classifyMeasure("spo2", null)).toBe("unknown");
  });
});

describe("classifyReading", () => {
  test("one critical vital makes the reading critical", () => {
    expect(
      classifyReading({
        heartRate: 72,
        bpSystolic: 118,
        bpDiastolic: 76,
        spo2: 88,
        temperature: 36.6,
      }),
    ).toBe("critical");
  });
});

describe("bands", () => {
  test("cover the range without gaps or overlap", () => {
    const result = bands("heartRate", 30, 160);
    expect(result).toEqual([
      { from: 30, to: 50, level: "critical" },
      { from: 50, to: 60, level: "concerning" },
      { from: 60, to: 100, level: "normal" },
      { from: 100, to: 120, level: "concerning" },
      { from: 120, to: 160, level: "critical" },
    ]);
  });

  test("a vital with no upper limit ends on normal", () => {
    expect(bands("spo2", 80, 100)).toEqual([
      { from: 80, to: 90, level: "critical" },
      { from: 90, to: 95, level: "concerning" },
      { from: 95, to: 100, level: "normal" },
    ]);
  });

  test("bands outside the range are left out", () => {
    expect(bands("heartRate", 70, 90)).toEqual([{ from: 70, to: 90, level: "normal" }]);
  });
});
