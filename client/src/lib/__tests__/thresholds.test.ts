import { describe, expect, it } from "vitest";

import {
  STATUS_MAP,
  evaluateBPSystolic,
  evaluateHeartRate,
  evaluateSpO2,
  evaluateTemperature,
  evaluateVital,
  worstOfFour,
} from "@/lib/thresholds";

describe("evaluateHeartRate", () => {
  it("returns unknown for null", () => {
    expect(evaluateHeartRate(null).level).toBe("unknown");
  });
  it("returns normal at 60 bpm (lower boundary)", () => {
    expect(evaluateHeartRate(60).level).toBe("normal");
  });
  it("returns normal at 100 bpm (upper boundary)", () => {
    expect(evaluateHeartRate(100).level).toBe("normal");
  });
  it("returns normal at 80 bpm (midrange)", () => {
    expect(evaluateHeartRate(80).level).toBe("normal");
  });
  it("returns concerning at 50 bpm", () => {
    expect(evaluateHeartRate(50).level).toBe("concerning");
  });
  it("returns concerning at 59 bpm", () => {
    expect(evaluateHeartRate(59).level).toBe("concerning");
  });
  it("returns concerning at 101 bpm", () => {
    expect(evaluateHeartRate(101).level).toBe("concerning");
  });
  it("returns concerning at 120 bpm", () => {
    expect(evaluateHeartRate(120).level).toBe("concerning");
  });
  it("returns critical at 49 bpm", () => {
    expect(evaluateHeartRate(49).level).toBe("critical");
  });
  it("returns critical at 121 bpm", () => {
    expect(evaluateHeartRate(121).level).toBe("critical");
  });
});

describe("evaluateBPSystolic", () => {
  it("returns unknown for null", () => {
    expect(evaluateBPSystolic(null).level).toBe("unknown");
  });
  it("returns normal at 90 mmHg (lower boundary)", () => {
    expect(evaluateBPSystolic(90).level).toBe("normal");
  });
  it("returns normal at 140 mmHg (upper boundary)", () => {
    expect(evaluateBPSystolic(140).level).toBe("normal");
  });
  it("returns concerning at 80 mmHg", () => {
    expect(evaluateBPSystolic(80).level).toBe("concerning");
  });
  it("returns concerning at 89 mmHg", () => {
    expect(evaluateBPSystolic(89).level).toBe("concerning");
  });
  it("returns concerning at 141 mmHg", () => {
    expect(evaluateBPSystolic(141).level).toBe("concerning");
  });
  it("returns concerning at 160 mmHg", () => {
    expect(evaluateBPSystolic(160).level).toBe("concerning");
  });
  it("returns critical at 79 mmHg", () => {
    expect(evaluateBPSystolic(79).level).toBe("critical");
  });
  it("returns critical at 161 mmHg", () => {
    expect(evaluateBPSystolic(161).level).toBe("critical");
  });
});

describe("evaluateSpO2", () => {
  it("returns unknown for null", () => {
    expect(evaluateSpO2(null).level).toBe("unknown");
  });
  it("returns normal at 95%", () => {
    expect(evaluateSpO2(95).level).toBe("normal");
  });
  it("returns normal at 100%", () => {
    expect(evaluateSpO2(100).level).toBe("normal");
  });
  it("returns concerning at 94%", () => {
    expect(evaluateSpO2(94).level).toBe("concerning");
  });
  it("returns concerning at 90%", () => {
    expect(evaluateSpO2(90).level).toBe("concerning");
  });
  it("returns critical at 89%", () => {
    expect(evaluateSpO2(89).level).toBe("critical");
  });
  it("returns critical at 0%", () => {
    expect(evaluateSpO2(0).level).toBe("critical");
  });
});

describe("evaluateTemperature", () => {
  it("returns unknown for null", () => {
    expect(evaluateTemperature(null).level).toBe("unknown");
  });
  it("returns normal at 36.1°C (lower boundary)", () => {
    expect(evaluateTemperature(36.1).level).toBe("normal");
  });
  it("returns normal at 37.2°C (upper boundary)", () => {
    expect(evaluateTemperature(37.2).level).toBe("normal");
  });
  it("returns concerning at 35°C", () => {
    expect(evaluateTemperature(35).level).toBe("concerning");
  });
  it("returns concerning at 36.0°C", () => {
    expect(evaluateTemperature(36.0).level).toBe("concerning");
  });
  it("returns concerning at 37.3°C", () => {
    expect(evaluateTemperature(37.3).level).toBe("concerning");
  });
  it("returns concerning at 38.5°C", () => {
    expect(evaluateTemperature(38.5).level).toBe("concerning");
  });
  it("returns critical at 34.9°C", () => {
    expect(evaluateTemperature(34.9).level).toBe("critical");
  });
  it("returns critical at 38.6°C", () => {
    expect(evaluateTemperature(38.6).level).toBe("critical");
  });
});

describe("evaluateVital", () => {
  it("dispatches heartRate", () => {
    expect(evaluateVital("heartRate", 80).level).toBe("normal");
    expect(evaluateVital("heartRate", 45).level).toBe("critical");
  });
  it("dispatches bpSystolic", () => {
    expect(evaluateVital("bpSystolic", 120).level).toBe("normal");
    expect(evaluateVital("bpSystolic", 79).level).toBe("critical");
  });
  it("dispatches bpDiastolic", () => {
    expect(evaluateVital("bpDiastolic", 75).level).toBe("normal");
    expect(evaluateVital("bpDiastolic", 40).level).toBe("critical");
  });
  it("dispatches spo2", () => {
    expect(evaluateVital("spo2", 98).level).toBe("normal");
    expect(evaluateVital("spo2", 88).level).toBe("critical");
  });
  it("dispatches temperature", () => {
    expect(evaluateVital("temperature", 36.5).level).toBe("normal");
    expect(evaluateVital("temperature", 39).level).toBe("critical");
  });
});

describe("worstOfFour", () => {
  it("returns unknown when all statuses are unknown (all nulls)", () => {
    const unknowns = [
      evaluateHeartRate(null),
      evaluateBPSystolic(null),
      evaluateSpO2(null),
      evaluateTemperature(null),
    ];
    expect(worstOfFour(unknowns).level).toBe("unknown");
  });

  it("returns critical when one vital is critical", () => {
    const statuses = [
      evaluateHeartRate(80),
      evaluateBPSystolic(180), // critical
      evaluateSpO2(98),
      evaluateTemperature(37),
    ];
    expect(worstOfFour(statuses).level).toBe("critical");
  });

  it("returns concerning from a mix of normal and concerning", () => {
    const statuses = [
      evaluateHeartRate(80),
      evaluateBPSystolic(85), // concerning
      evaluateSpO2(98),
      evaluateTemperature(37),
    ];
    expect(worstOfFour(statuses).level).toBe("concerning");
  });

  it("returns normal when all statuses are normal", () => {
    const statuses = [
      evaluateHeartRate(80),
      evaluateBPSystolic(120),
      evaluateSpO2(98),
      evaluateTemperature(37),
    ];
    expect(worstOfFour(statuses).level).toBe("normal");
  });

  it("ignores unknown when computing worst of known statuses", () => {
    const statuses = [
      evaluateHeartRate(null), // unknown
      evaluateBPSystolic(85), // concerning
      evaluateSpO2(null), // unknown
      evaluateTemperature(null), // unknown
    ];
    expect(worstOfFour(statuses).level).toBe("concerning");
  });
});

describe("STATUS_MAP", () => {
  it("normal has CheckCircle2 icon", () => {
    expect(STATUS_MAP.normal.icon).toBe("CheckCircle2");
  });
  it("concerning has AlertTriangle icon", () => {
    expect(STATUS_MAP.concerning.icon).toBe("AlertTriangle");
  });
  it("critical has XOctagon icon", () => {
    expect(STATUS_MAP.critical.icon).toBe("XOctagon");
  });
  it("unknown has Minus icon", () => {
    expect(STATUS_MAP.unknown.icon).toBe("Minus");
  });
  it("each level has a distinct bgClass", () => {
    const bgClasses = new Set([
      STATUS_MAP.normal.bgClass,
      STATUS_MAP.concerning.bgClass,
      STATUS_MAP.critical.bgClass,
      STATUS_MAP.unknown.bgClass,
    ]);
    expect(bgClasses.size).toBe(4);
  });
});
