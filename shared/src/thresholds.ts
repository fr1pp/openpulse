import { MEASURE_INFO, VITAL_KEYS } from "./vitals.ts";
import type { Measure, VitalKey, VitalValues } from "./vitals.ts";

export const LEVELS = ["normal", "concerning", "critical"] as const;
export type Level = (typeof LEVELS)[number];
/** `unknown` means there is no reading to judge. */
export type Status = Level | "unknown";

export interface Limits {
  /** Below this is critical. */
  criticalBelow: number | null;
  /** Below this is at least concerning. */
  concerningBelow: number | null;
  /** Above this is at least concerning. */
  concerningAbove: number | null;
  /** Above this is critical. */
  criticalAbove: number | null;
}

/** Adult resting ranges. A value on a boundary belongs to the milder side. */
export const LIMITS: Record<VitalKey, Limits> = {
  heartRate: { criticalBelow: 50, concerningBelow: 60, concerningAbove: 100, criticalAbove: 120 },
  bpSystolic: { criticalBelow: 80, concerningBelow: 90, concerningAbove: 140, criticalAbove: 160 },
  bpDiastolic: { criticalBelow: 50, concerningBelow: 60, concerningAbove: 90, criticalAbove: 100 },
  spo2: { criticalBelow: 90, concerningBelow: 95, concerningAbove: null, criticalAbove: null },
  temperature: {
    criticalBelow: 35,
    concerningBelow: 36.1,
    concerningAbove: 37.2,
    criticalAbove: 38.5,
  },
};

const SEVERITY: Record<Status, number> = { unknown: 0, normal: 1, concerning: 2, critical: 3 };

export function severity(status: Status): number {
  return SEVERITY[status];
}

export function classify(key: VitalKey, value: number | null | undefined): Status {
  if (value === null || value === undefined || Number.isNaN(value)) return "unknown";
  const limits = LIMITS[key];
  if (limits.criticalBelow !== null && value < limits.criticalBelow) return "critical";
  if (limits.criticalAbove !== null && value > limits.criticalAbove) return "critical";
  if (limits.concerningBelow !== null && value < limits.concerningBelow) return "concerning";
  if (limits.concerningAbove !== null && value > limits.concerningAbove) return "concerning";
  return "normal";
}

export function worst(statuses: readonly Status[]): Status {
  let result: Status = "unknown";
  for (const status of statuses) {
    if (SEVERITY[status] > SEVERITY[result]) result = status;
  }
  return result;
}

export function classifyMeasure(
  measure: Measure,
  values: Partial<VitalValues> | null | undefined,
): Status {
  return worst(MEASURE_INFO[measure].keys.map((key) => classify(key, values?.[key])));
}

export function classifyReading(values: Partial<VitalValues> | null | undefined): Status {
  return worst(VITAL_KEYS.map((key) => classify(key, values?.[key])));
}

export interface Band {
  from: number;
  to: number;
  level: Level;
}

/** The status bands that cover `[min, max]`, lowest first, for drawing behind a chart. */
export function bands(key: VitalKey, min: number, max: number): Band[] {
  const { criticalBelow, concerningBelow, concerningAbove, criticalAbove } = LIMITS[key];
  const edges: Array<{ upTo: number; level: Level }> = [];
  if (criticalBelow !== null) edges.push({ upTo: criticalBelow, level: "critical" });
  if (concerningBelow !== null) edges.push({ upTo: concerningBelow, level: "concerning" });
  edges.push({ upTo: concerningAbove ?? Number.POSITIVE_INFINITY, level: "normal" });
  if (concerningAbove !== null) {
    edges.push({ upTo: criticalAbove ?? Number.POSITIVE_INFINITY, level: "concerning" });
  }
  if (criticalAbove !== null) edges.push({ upTo: Number.POSITIVE_INFINITY, level: "critical" });

  const result: Band[] = [];
  let from = min;
  for (const edge of edges) {
    const to = Math.min(edge.upTo, max);
    if (to > from) {
      result.push({ from, to, level: edge.level });
      from = to;
    }
  }
  return result;
}
