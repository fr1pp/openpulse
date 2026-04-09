import { applyCorrelations } from "../../simulator/correlations";

const baselines = {
  heartRate: { mean: 75, stdDev: 5 },
  bpSystolic: { mean: 120, stdDev: 10 },
  bpDiastolic: { mean: 80, stdDev: 7 },
  spo2: { mean: 98, stdDev: 1 },
  temperature: { mean: 37, stdDev: 0.3 },
};

describe("applyCorrelations()", () => {
  it("high HR increases bpSystolic", () => {
    const readings = {
      heartRate: 100,
      bpSystolic: 120,
      bpDiastolic: 80,
      spo2: 98,
      temperature: 37,
    };
    const result = applyCorrelations(readings, baselines);
    expect(result.bpSystolic).toBeGreaterThan(readings.bpSystolic);
  });

  it("high HR increases bpDiastolic", () => {
    const readings = {
      heartRate: 100,
      bpSystolic: 120,
      bpDiastolic: 80,
      spo2: 98,
      temperature: 37,
    };
    const result = applyCorrelations(readings, baselines);
    expect(result.bpDiastolic).toBeGreaterThan(readings.bpDiastolic);
  });

  it("low SpO2 increases HR (compensatory tachycardia)", () => {
    const readings = {
      heartRate: 75,
      bpSystolic: 120,
      bpDiastolic: 80,
      spo2: 90,
      temperature: 37,
    };
    const result = applyCorrelations(readings, baselines);
    expect(result.heartRate).toBeGreaterThan(readings.heartRate);
  });

  it("high temperature increases HR", () => {
    const readings = {
      heartRate: 75,
      bpSystolic: 120,
      bpDiastolic: 80,
      spo2: 98,
      temperature: 39,
    };
    const result = applyCorrelations(readings, baselines);
    expect(result.heartRate).toBeGreaterThan(readings.heartRate);
  });

  it("normal vitals (all at baseline means) produce result values very close to inputs (within 0.01)", () => {
    const readings = {
      heartRate: 75,
      bpSystolic: 120,
      bpDiastolic: 80,
      spo2: 98,
      temperature: 37,
    };
    const result = applyCorrelations(readings, baselines);
    for (const key of Object.keys(readings) as Array<keyof typeof readings>) {
      expect(Math.abs(result[key] - readings[key])).toBeLessThanOrEqual(0.01);
    }
  });

  it("does not mutate the input readings object", () => {
    const readings = {
      heartRate: 100,
      bpSystolic: 120,
      bpDiastolic: 80,
      spo2: 90,
      temperature: 39,
    };
    const originalValues = { ...readings };
    applyCorrelations(readings, baselines);
    expect(readings).toEqual(originalValues);
  });

  it("returns a new object (not the same reference as input)", () => {
    const readings = {
      heartRate: 75,
      bpSystolic: 120,
      bpDiastolic: 80,
      spo2: 98,
      temperature: 37,
    };
    const result = applyCorrelations(readings, baselines);
    expect(result).not.toBe(readings);
  });

  it("does not throw when a baseline entry is missing for a vital", () => {
    const partialBaselines = {
      heartRate: { mean: 75, stdDev: 5 },
      // bpSystolic, bpDiastolic, spo2, temperature intentionally absent
    };
    const readings = { heartRate: 100, bpSystolic: 120 };
    expect(() => applyCorrelations(readings, partialBaselines)).not.toThrow();
  });
});
