import { roundVital, VITAL_KEYS } from "@openpulse/shared";
import type { VitalKey, VitalValues } from "@openpulse/shared";

export type Baseline = Record<VitalKey, { mean: number; sd: number }>;
export type Vitals = Record<VitalKey, number>;

const stat = ([mean, sd]: [number, number]) => ({ mean, sd });

function baseline(
  heartRate: [number, number],
  bpSystolic: [number, number],
  bpDiastolic: [number, number],
  spo2: [number, number],
  temperature: [number, number],
): Baseline {
  return {
    heartRate: stat(heartRate),
    bpSystolic: stat(bpSystolic),
    bpDiastolic: stat(bpDiastolic),
    spo2: stat(spo2),
    temperature: stat(temperature),
  };
}

export const DEFAULT_BASELINE: Baseline = baseline(
  [74, 7],
  [120, 10],
  [78, 7],
  [97, 1.5],
  [36.6, 0.3],
);

/** Keyed by the ids the seed patients get, in the order db/seed.ts inserts them. */
export const SEED_BASELINES: Record<number, Baseline> = {
  1: baseline([84, 7], [142, 10], [90, 7], [98, 1], [36.7, 0.2]),
  2: baseline([70, 6], [118, 8], [74, 5], [95, 2.5], [36.6, 0.2]),
  3: baseline([76, 7], [138, 11], [84, 7], [96, 1.5], [36.6, 0.3]),
  4: baseline([88, 10], [132, 12], [82, 8], [93, 2.5], [36.5, 0.2]),
  5: baseline([90, 12], [114, 10], [70, 7], [92, 3], [36.8, 0.4]),
  6: baseline([72, 6], [128, 10], [78, 6], [97, 1.5], [36.7, 0.2]),
  7: baseline([74, 9], [122, 8], [76, 6], [97, 1], [36.9, 0.4]),
  8: baseline([82, 14], [145, 14], [86, 9], [95, 2], [36.5, 0.3]),
  9: baseline([76, 6], [112, 8], [70, 5], [99, 0.5], [36.6, 0.2]),
};

export function baselineFor(patientId: number): Baseline {
  return SEED_BASELINES[patientId] ?? DEFAULT_BASELINE;
}

/** Mean reversion per simulated minute. */
export const REVERSION: Record<VitalKey, number> = {
  heartRate: 0.075,
  bpSystolic: 0.06,
  bpDiastolic: 0.06,
  spo2: 0.1,
  temperature: 0.05,
};

/** The spread a vital settles into, as a fraction of the patient's baseline SD. */
export const VOLATILITY = 0.6;

export const BOUNDS: Record<VitalKey, readonly [number, number]> = {
  heartRate: [20, 200],
  bpSystolic: [60, 260],
  bpDiastolic: [30, 160],
  spo2: [60, 100],
  temperature: [34, 42],
};

/** Target SDs moved per source SD of deviation. */
const COUPLINGS: ReadonlyArray<{ source: VitalKey; target: VitalKey; coefficient: number }> = [
  { source: "heartRate", target: "bpSystolic", coefficient: 0.3 },
  { source: "heartRate", target: "bpDiastolic", coefficient: 0.2 },
  { source: "spo2", target: "heartRate", coefficient: -0.4 },
  { source: "temperature", target: "heartRate", coefficient: 0.25 },
];

export const ANOMALY_SDS = 2;

export interface Effect {
  shift: Partial<Vitals>;
  /** Shifted vitals close on their new mean with at least this time constant. */
  onsetMinutes: number;
}

export type Random = () => number;

export function seededRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(random: Random): number {
  // 1 - u keeps the logarithm's argument above zero when random() returns 0.
  const u = 1 - random();
  const v = random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function meansOf(base: Baseline): Vitals {
  const result = {} as Vitals;
  for (const key of VITAL_KEYS) result[key] = base[key].mean;
  return result;
}

export function initialLatent(base: Baseline, random: Random): Vitals {
  const result = {} as Vitals;
  for (const key of VITAL_KEYS) {
    result[key] = base[key].mean + gaussian(random) * base[key].sd * VOLATILITY;
  }
  return result;
}

/** One exact Ornstein–Uhlenbeck step of `minutes` simulated minutes. */
export function stepLatent(
  latent: Vitals,
  base: Baseline,
  minutes: number,
  random: Random,
  effect?: Effect | null,
): Vitals {
  const next = {} as Vitals;
  for (const key of VITAL_KEYS) {
    const shift = effect?.shift[key];
    const mean = base[key].mean + (shift ?? 0);
    const theta =
      effect && shift !== undefined
        ? Math.max(REVERSION[key], 1 / effect.onsetMinutes)
        : REVERSION[key];
    const decay = Math.exp(-theta * minutes);
    const spread = VOLATILITY * base[key].sd * Math.sqrt(1 - decay * decay);
    next[key] = mean + (latent[key] - mean) * decay + spread * gaussian(random);
  }
  return next;
}

function coupling(latent: Vitals, base: Baseline, target: VitalKey): number {
  let offset = 0;
  for (const { source, target: coupled, coefficient } of COUPLINGS) {
    if (coupled !== target) continue;
    const deviation = (latent[source] - base[source].mean) / base[source].sd;
    offset += deviation * coefficient * base[target].sd;
  }
  return offset;
}

/** What a monitor would record: the latent state plus cross-vital coupling, clamped and rounded. */
export function observe(latent: Vitals, base: Baseline): Vitals {
  const observed = {} as Vitals;
  for (const key of VITAL_KEYS) {
    const [min, max] = BOUNDS[key];
    const value = latent[key] + coupling(latent, base, key);
    observed[key] = roundVital(key, Math.min(max, Math.max(min, value)));
  }
  return observed;
}

/**
 * The latent state that would have produced a stored reading, so generation can continue from it.
 * Order matters: heart rate is uncoupled first because the pressures are coupled to latent heart rate.
 */
export function latentFromObserved(values: Partial<VitalValues>, base: Baseline): Vitals {
  const latent = {} as Vitals;
  for (const key of VITAL_KEYS) latent[key] = values[key] ?? base[key].mean;
  latent.heartRate -= coupling(latent, base, "heartRate");
  latent.bpSystolic -= coupling(latent, base, "bpSystolic");
  latent.bpDiastolic -= coupling(latent, base, "bpDiastolic");
  return latent;
}

export function isAnomalous(values: Vitals, base: Baseline): boolean {
  return VITAL_KEYS.some(
    (key) => Math.abs(values[key] - base[key].mean) > ANOMALY_SDS * base[key].sd,
  );
}
