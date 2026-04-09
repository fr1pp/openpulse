import { getDefaultBaseline, getBaselines } from "../../simulator/baselines";

describe("getDefaultBaseline()", () => {
  it("returns an object with heartRate, systolic, diastolic, spo2, temperature fields", () => {
    const baseline = getDefaultBaseline();
    expect(baseline).toHaveProperty("heartRate");
    expect(baseline).toHaveProperty("systolic");
    expect(baseline).toHaveProperty("diastolic");
    expect(baseline).toHaveProperty("spo2");
    expect(baseline).toHaveProperty("temperature");
  });

  it("each field has mean (number) and stdDev (number > 0)", () => {
    const baseline = getDefaultBaseline();
    for (const field of Object.values(baseline)) {
      expect(typeof field.mean).toBe("number");
      expect(typeof field.stdDev).toBe("number");
      expect(field.stdDev).toBeGreaterThan(0);
    }
  });

  it("heartRate.mean is in plausible range [50, 100]", () => {
    const { heartRate } = getDefaultBaseline();
    expect(heartRate.mean).toBeGreaterThanOrEqual(50);
    expect(heartRate.mean).toBeLessThanOrEqual(100);
  });

  it("spo2.mean is in plausible range [95, 100]", () => {
    const { spo2 } = getDefaultBaseline();
    expect(spo2.mean).toBeGreaterThanOrEqual(95);
    expect(spo2.mean).toBeLessThanOrEqual(100);
  });

  it("temperature.mean is in plausible range [36, 38]", () => {
    const { temperature } = getDefaultBaseline();
    expect(temperature.mean).toBeGreaterThanOrEqual(36);
    expect(temperature.mean).toBeLessThanOrEqual(38);
  });
});

describe("getBaselines()", () => {
  it("returns a record with at least 1 entry", () => {
    const baselines = getBaselines();
    expect(typeof baselines).toBe("object");
    expect(Object.keys(baselines).length).toBeGreaterThanOrEqual(1);
  });

  it("every entry has all 5 vital fields (heartRate, systolic, diastolic, spo2, temperature)", () => {
    const baselines = getBaselines();
    for (const baseline of Object.values(baselines)) {
      expect(baseline).toHaveProperty("heartRate");
      expect(baseline).toHaveProperty("systolic");
      expect(baseline).toHaveProperty("diastolic");
      expect(baseline).toHaveProperty("spo2");
      expect(baseline).toHaveProperty("temperature");
    }
  });

  it("all stdDev values in all baselines are positive numbers", () => {
    const baselines = getBaselines();
    for (const baseline of Object.values(baselines)) {
      for (const field of Object.values(baseline)) {
        expect(typeof field.stdDev).toBe("number");
        expect(field.stdDev).toBeGreaterThan(0);
      }
    }
  });

  it("all mean values are within physiologically plausible ranges", () => {
    const baselines = getBaselines();
    for (const baseline of Object.values(baselines)) {
      expect(baseline.heartRate.mean).toBeGreaterThan(40);
      expect(baseline.heartRate.mean).toBeLessThan(130);
      expect(baseline.systolic.mean).toBeGreaterThan(80);
      expect(baseline.systolic.mean).toBeLessThan(180);
      expect(baseline.diastolic.mean).toBeGreaterThan(40);
      expect(baseline.diastolic.mean).toBeLessThan(120);
      expect(baseline.spo2.mean).toBeGreaterThan(85);
      expect(baseline.spo2.mean).toBeLessThanOrEqual(100);
      expect(baseline.temperature.mean).toBeGreaterThan(35);
      expect(baseline.temperature.mean).toBeLessThan(39);
    }
  });
});
