import { describe, expect, test } from "bun:test";

import { VITAL_KEYS } from "@openpulse/shared";

import {
  BOUNDS,
  DEFAULT_BASELINE,
  gaussian,
  initialLatent,
  isAnomalous,
  latentFromObserved,
  meansOf,
  observe,
  REVERSION,
  seededRandom,
  stepLatent,
  VOLATILITY,
} from "./model.ts";

const base = DEFAULT_BASELINE;
// gaussian() multiplies by cos(2π·v), which is zero at v = 0.25.
const noNoise = () => 0.25;

function spread(values: number[]): { mean: number; sd: number } {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return { mean, sd: Math.sqrt(variance) };
}

describe("seededRandom", () => {
  test("repeats for the same seed and stays in [0, 1)", () => {
    const a = seededRandom(7);
    const b = seededRandom(7);
    for (let i = 0; i < 1000; i++) {
      const value = a();
      expect(value).toBe(b());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  test("gaussian has zero mean and unit spread", () => {
    const random = seededRandom(1);
    const { mean, sd } = spread(Array.from({ length: 20_000 }, () => gaussian(random)));
    expect(Math.abs(mean)).toBeLessThan(0.03);
    expect(Math.abs(sd - 1)).toBeLessThan(0.03);
  });

  test("gaussian is finite when the source returns 0", () => {
    expect(Number.isFinite(gaussian(() => 0))).toBe(true);
  });

  test("gaussian is zero when the second draw is a quarter turn", () => {
    expect(gaussian(() => 0.25)).toBeCloseTo(0, 12);
  });
});

describe("stepLatent", () => {
  test("pulls a displaced vital back toward its mean at the reversion rate", () => {
    const start = { ...meansOf(base), heartRate: base.heartRate.mean + 40 };
    const next = stepLatent(start, base, 2, noNoise);
    expect(next.heartRate).toBeCloseTo(
      base.heartRate.mean + 40 * Math.exp(-REVERSION.heartRate * 2),
      6,
    );
  });

  test("settles into the stationary spread whatever the step size", () => {
    for (const minutes of [2, 10]) {
      const random = seededRandom(42);
      let latent = meansOf(base);
      const samples: number[] = [];
      for (let i = 0; i < 20_000; i++) {
        latent = stepLatent(latent, base, minutes, random);
        samples.push(latent.heartRate);
      }
      const { mean, sd } = spread(samples);
      expect(Math.abs(mean - base.heartRate.mean)).toBeLessThan(0.5);
      expect(Math.abs(sd - VOLATILITY * base.heartRate.sd)).toBeLessThan(0.25);
    }
  });

  test("an effect moves the mean and speeds up only the vitals it shifts", () => {
    const displaced = { ...meansOf(base), temperature: base.temperature.mean + 1 };
    const effect = { shift: { spo2: -9 }, onsetMinutes: 4 };
    const next = stepLatent(displaced, base, 2, noNoise, effect);
    expect(next.spo2).toBeCloseTo(base.spo2.mean - 9 * (1 - Math.exp(-2 / 4)), 6);
    expect(next.temperature).toBeCloseTo(
      base.temperature.mean + Math.exp(-REVERSION.temperature * 2),
      6,
    );
  });
});

describe("observe", () => {
  test("at the baseline means nothing is coupled", () => {
    expect(observe(meansOf(base), base)).toEqual({
      heartRate: 74,
      bpSystolic: 120,
      bpDiastolic: 78,
      spo2: 97,
      temperature: 36.6,
    });
  });

  test("a fast heart raises both pressures", () => {
    const observed = observe({ ...meansOf(base), heartRate: base.heartRate.mean + 14 }, base);
    expect(observed.bpSystolic).toBe(126);
    expect(observed.bpDiastolic).toBe(81);
  });

  test("low oxygen and fever both raise heart rate", () => {
    const lowOxygen = observe({ ...meansOf(base), spo2: base.spo2.mean - 3 }, base);
    expect(lowOxygen.heartRate).toBeGreaterThan(base.heartRate.mean);
    const fever = observe({ ...meansOf(base), temperature: base.temperature.mean + 1.2 }, base);
    expect(fever.heartRate).toBeGreaterThan(base.heartRate.mean);
  });

  test("coupling doesn't chain: oxygen moves heart rate but not pressure", () => {
    const observed = observe({ ...meansOf(base), spo2: base.spo2.mean - 6 }, base);
    expect(observed.bpSystolic).toBe(base.bpSystolic.mean);
  });

  test("clamps to physiological bounds", () => {
    const means = meansOf(base);
    for (const key of VITAL_KEYS) {
      const [min, max] = BOUNDS[key];
      expect(observe({ ...means, [key]: -1000 }, base)[key]).toBe(min);
      expect(observe({ ...means, [key]: 1000 }, base)[key]).toBe(max);
    }
  });

  test("rounds to each vital's recorded precision", () => {
    const observed = observe(
      { heartRate: 74.4, bpSystolic: 120.3, bpDiastolic: 78.2, spo2: 96.6, temperature: 36.64 },
      base,
    );
    expect(observed.spo2).toBe(97);
    expect(observed.temperature).toBe(36.6);
    expect(Number.isInteger(observed.heartRate)).toBe(true);
  });
});

describe("latentFromObserved", () => {
  test("undoes observe to within rounding", () => {
    const random = seededRandom(9);
    for (let i = 0; i < 50; i++) {
      const latent = initialLatent(base, random);
      const recovered = latentFromObserved(observe(latent, base), base);
      for (const key of VITAL_KEYS) {
        expect(Math.abs(recovered[key] - latent[key])).toBeLessThan(1.5);
      }
    }
  });

  test("a missing vital starts from the baseline mean", () => {
    const recovered = latentFromObserved({ heartRate: null }, base);
    expect(recovered.heartRate).toBe(base.heartRate.mean);
    expect(recovered.spo2).toBe(base.spo2.mean);
  });
});

describe("isAnomalous", () => {
  test("needs a vital more than two baseline SDs out", () => {
    const means = meansOf(base);
    expect(isAnomalous(means, base)).toBe(false);
    expect(isAnomalous({ ...means, heartRate: 74 + 14 }, base)).toBe(false);
    expect(isAnomalous({ ...means, heartRate: 74 + 15 }, base)).toBe(true);
    expect(isAnomalous({ ...means, spo2: 97 - 3.5 }, base)).toBe(true);
  });
});
