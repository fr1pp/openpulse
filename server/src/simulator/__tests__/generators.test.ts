import { gaussianRandom, ouStep, clampVital } from "../../simulator/generators";

describe("gaussianRandom()", () => {
  it("returns a finite number on a single call", () => {
    const value = gaussianRandom();
    expect(typeof value).toBe("number");
    expect(isFinite(value)).toBe(true);
  });

  it("all 1000 samples are finite numbers", () => {
    for (let i = 0; i < 1000; i++) {
      const value = gaussianRandom();
      expect(isFinite(value)).toBe(true);
    }
  });

  it("mean of 1000 samples is approximately 0 (within 0.3)", () => {
    const samples = Array.from({ length: 1000 }, () => gaussianRandom());
    const mean = samples.reduce((sum, v) => sum + v, 0) / samples.length;
    expect(Math.abs(mean)).toBeLessThanOrEqual(0.3);
  });

  it("stdDev of 1000 samples is approximately 1 (within 0.3)", () => {
    const samples = Array.from({ length: 1000 }, () => gaussianRandom());
    const mean = samples.reduce((sum, v) => sum + v, 0) / samples.length;
    const variance = samples.reduce((sum, v) => sum + (v - mean) ** 2, 0) / samples.length;
    const stdDev = Math.sqrt(variance);
    expect(Math.abs(stdDev - 1)).toBeLessThanOrEqual(0.3);
  });
});

describe("ouStep()", () => {
  // ouStep(current, params: OUParams): number
  // With sigma=0, no diffusion — only deterministic drift

  it("at equilibrium (current === mu, sigma=0) returns exactly current", () => {
    const result = ouStep(80, { theta: 1, mu: 80, sigma: 0, dt: 1 });
    expect(result).toBe(80);
  });

  it("mean-reverts fully from above when theta=1, dt=1, sigma=0", () => {
    // current + theta*(mu - current)*dt = 100 + 1*(80 - 100)*1 = 100 - 20 = 80
    const result = ouStep(100, { theta: 1, mu: 80, sigma: 0, dt: 1 });
    expect(result).toBe(80);
  });

  it("mean-reverts from below when theta=1, dt=1, sigma=0", () => {
    // 60 + 1*(80 - 60)*1 = 60 + 20 = 80
    const result = ouStep(60, { theta: 1, mu: 80, sigma: 0, dt: 1 });
    expect(result).toBe(80);
  });
});

describe("clampVital()", () => {
  // clampVital(value, vitalType) — value first, type second

  it("clamps heartRate below minimum: 10 → 20", () => {
    expect(clampVital(10, "heartRate")).toBe(20);
  });

  it("clamps heartRate above maximum: 300 → 200", () => {
    expect(clampVital(300, "heartRate")).toBe(200);
  });

  it("clamps spo2 above maximum: 110 → 100", () => {
    expect(clampVital(110, "spo2")).toBe(100);
  });

  it("clamps spo2 below minimum: 50 → 60", () => {
    expect(clampVital(50, "spo2")).toBe(60);
  });

  it("clamps temperature below minimum: 33 → 34", () => {
    expect(clampVital(33, "temperature")).toBe(34);
  });

  it("clamps temperature above maximum: 50 → 42", () => {
    expect(clampVital(50, "temperature")).toBe(42);
  });

  it("clamps bpSystolic below minimum: 30 → 60", () => {
    expect(clampVital(30, "bpSystolic")).toBe(60);
  });

  it("clamps bpDiastolic above maximum: 200 → 130 (actual max from source is 160)", () => {
    // Source has bpDiastolic max at 160; 200 should clamp to 160
    expect(clampVital(200, "bpDiastolic")).toBe(160);
  });

  it("passes through unknown vital type unchanged", () => {
    expect(clampVital(999, "unknownType" as any)).toBe(999);
  });
});
