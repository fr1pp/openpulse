import { VITAL_KEYS } from "./vitals.ts";
import type { VitalKey, VitalReading } from "./vitals.ts";

export const TIME_RANGES = ["1h", "6h", "1d", "7d"] as const;
export type TimeRange = (typeof TIME_RANGES)[number];

const MINUTE = 60;
const HOUR = 60 * MINUTE;

export interface RangeInfo {
  label: string;
  description: string;
  seconds: number;
  /** Readings are averaged into buckets this wide, so no range returns more than ~180 points. */
  bucketSeconds: number;
}

export const RANGES: Record<TimeRange, RangeInfo> = {
  "1h": { label: "1H", description: "Last hour", seconds: HOUR, bucketSeconds: MINUTE },
  "6h": { label: "6H", description: "Last 6 hours", seconds: 6 * HOUR, bucketSeconds: 2 * MINUTE },
  "1d": {
    label: "1D",
    description: "Last 24 hours",
    seconds: 24 * HOUR,
    bucketSeconds: 10 * MINUTE,
  },
  "7d": { label: "7D", description: "Last 7 days", seconds: 7 * 24 * HOUR, bucketSeconds: HOUR },
};

export function isTimeRange(value: unknown): value is TimeRange {
  return typeof value === "string" && (TIME_RANGES as readonly string[]).includes(value);
}

export interface Stat {
  min: number;
  avg: number;
  max: number;
}

export type HistoryPoint = Record<VitalKey, Stat | null> & {
  /** Start of the bucket. ISO 8601, UTC. */
  at: string;
  /** Readings averaged into this bucket. */
  count: number;
};

export function bucketStart(timeMs: number, bucketSeconds: number): number {
  const width = bucketSeconds * 1000;
  return Math.floor(timeMs / width) * width;
}

/**
 * Folds a live reading into history already on screen, so a chart moves without a refetch.
 * Returns the same array when the reading is older than the last bucket or out of order.
 */
export function mergeReading(
  points: readonly HistoryPoint[],
  reading: VitalReading,
  range: TimeRange,
  now: number = Date.now(),
): readonly HistoryPoint[] {
  const { bucketSeconds, seconds } = RANGES[range];
  const start = bucketStart(new Date(reading.recordedAt).getTime(), bucketSeconds);
  const last = points.at(-1);
  const lastStart = last ? new Date(last.at).getTime() : Number.NEGATIVE_INFINITY;
  if (start < lastStart) return points;

  const merged = start === lastStart && last ? fold(last, reading) : fold(null, reading, start);
  const kept = start === lastStart ? points.slice(0, -1) : points;
  const cutoff = now - seconds * 1000;
  return [...kept.filter((point) => new Date(point.at).getTime() >= cutoff), merged];
}

function fold(point: HistoryPoint | null, reading: VitalReading, start = 0): HistoryPoint {
  const count = (point?.count ?? 0) + 1;
  const next = { at: point?.at ?? new Date(start).toISOString(), count } as HistoryPoint;
  for (const key of VITAL_KEYS) {
    const value = reading[key];
    const stat = point?.[key] ?? null;
    if (value === null) {
      next[key] = stat;
    } else if (stat === null) {
      next[key] = { min: value, avg: value, max: value };
    } else {
      next[key] = {
        min: Math.min(stat.min, value),
        avg: stat.avg + (value - stat.avg) / count,
        max: Math.max(stat.max, value),
      };
    }
  }
  return next;
}

export interface WardEntry {
  patientId: number;
  latest: VitalReading | null;
  /** Recent readings, oldest first, for a sparkline. */
  trend: VitalReading[];
}

export const TREND_LENGTH = 30;
