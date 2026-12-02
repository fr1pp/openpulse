import { LIMITS, mapVitals, RANGES, SAMPLE_MINUTES } from "@openpulse/shared";
import type { HistoryPoint, Stat, TimeRange, VitalKey, VitalReading } from "@openpulse/shared";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const Y_STEP: Record<VitalKey, number> = {
  heartRate: 5,
  bpSystolic: 5,
  bpDiastolic: 5,
  spo2: 1,
  temperature: 0.1,
};
// Saturation can't read above 100, so its axis doesn't either.
const Y_CEILING: Partial<Record<VitalKey, number>> = { spo2: 100 };

export interface PlotPoint {
  time: number;
  avg: number;
  min: number;
  max: number;
}

export function plotPoints(history: readonly HistoryPoint[], key: VitalKey): PlotPoint[] {
  const points: PlotPoint[] = [];
  for (const point of history) {
    const stat = point[key];
    if (stat) points.push({ time: new Date(point.at).getTime(), ...stat });
  }
  return points;
}

export function readingPoints(readings: readonly VitalReading[], key: VitalKey): PlotPoint[] {
  const points: PlotPoint[] = [];
  for (const reading of readings) {
    const value = reading[key];
    if (value === null) continue;
    points.push({
      time: new Date(reading.recordedAt).getTime(),
      avg: value,
      min: value,
      max: value,
    });
  }
  return points;
}

// The stretch of time a chart of `range` covers, and how long a silence has to be before the
// line breaks for it. A monitor reports every few minutes, so the newest point is always a
// little behind the clock: the window ends on it, unless it is overdue. A short range has
// buckets narrower than the gap between two readings, so one missed reading is not a silence.
export function timeWindow(
  points: readonly PlotPoint[],
  range: TimeRange,
  now: number,
  bucketSeconds: number = RANGES[range].bucketSeconds,
): { start: number; end: number; maxGap: number } {
  const { seconds } = RANGES[range];
  const maxGap = Math.max(bucketSeconds, SAMPLE_MINUTES * 60) * 1000 * 3.5;
  const last = points.at(-1);
  const end = last && now - last.time < maxGap ? last.time : now;
  return { start: end - seconds * 1000, end, maxGap };
}

// How many of a range's buckets to merge into one point, so that points on a plot `width`
// pixels wide are at least `spacing` apart and the line reads as a trend, not a scribble.
export function mergeFactor(range: TimeRange, width: number, spacing = 3): number {
  const { seconds, bucketSeconds } = RANGES[range];
  if (width <= 0) return 1;
  return Math.max(1, Math.ceil(seconds / bucketSeconds / (width / spacing)));
}

// Merges history into buckets `bucketSeconds` wide, aligned to the clock so a bucket keeps its
// readings as new ones arrive. Averages are weighted by how many readings each bucket holds.
export function mergeHistory(
  history: readonly HistoryPoint[],
  bucketSeconds: number,
): HistoryPoint[] {
  const width = bucketSeconds * 1000;
  const groups = new Map<number, HistoryPoint[]>();
  for (const point of history) {
    const start = Math.floor(new Date(point.at).getTime() / width) * width;
    const group = groups.get(start);
    if (group) group.push(point);
    else groups.set(start, [point]);
  }
  return [...groups].map(([start, group]) => {
    if (group.length === 1) return group[0]!;
    const stats = mapVitals((key): Stat | null => {
      const present = group.filter((point) => point[key] !== null);
      if (present.length === 0) return null;
      const weight = present.reduce((sum, point) => sum + point.count, 0);
      return {
        min: Math.min(...present.map((point) => point[key]!.min)),
        avg: present.reduce((sum, point) => sum + point[key]!.avg * point.count, 0) / weight,
        max: Math.max(...present.map((point) => point[key]!.max)),
      };
    });
    const count = group.reduce((sum, point) => sum + point.count, 0);
    return { at: new Date(start).toISOString(), count, ...stats };
  });
}

// Averages runs of neighbouring points so no more than about `maxCount` are drawn, each keeping
// the lowest and highest of what it merged. Runs are split at gaps first, so a silence still
// breaks the line, and the newest point is kept as it is, so the line ends on the latest value.
export function thinRuns(
  points: readonly PlotPoint[],
  maxGap: number,
  maxCount: number,
): PlotPoint[][] {
  const runs = segments(points, maxGap);
  const factor = Math.max(1, Math.ceil(points.length / Math.max(1, maxCount)));
  if (factor === 1) return runs;
  return runs.map((run, index) => {
    const newest = index === runs.length - 1 ? run.at(-1) : undefined;
    const body = newest ? run.slice(0, -1) : run;
    const thinned: PlotPoint[] = [];
    // Grouped from the newest end, so the groups stay put as readings arrive.
    for (let end = body.length; end > 0; end -= factor) {
      const group = body.slice(Math.max(0, end - factor), end);
      thinned.unshift({
        time: group.reduce((sum, point) => sum + point.time, 0) / group.length,
        avg: group.reduce((sum, point) => sum + point.avg, 0) / group.length,
        min: Math.min(...group.map((point) => point.min)),
        max: Math.max(...group.map((point) => point.max)),
      });
    }
    return newest ? [...thinned, newest] : thinned;
  });
}

// The usual time between neighbouring points, for telling a gap from the normal rhythm.
export function typicalGap(points: readonly PlotPoint[]): number {
  const gaps = points.slice(1).map((point, index) => point.time - points[index]!.time);
  return gaps.toSorted((a, b) => a - b)[gaps.length >> 1] ?? 0;
}

// The normal band is always in view, so a line reads against it at a glance. The range grows
// to hold the readings, with a margin that lets the next band show as context.
export function yDomain(key: VitalKey, points: readonly PlotPoint[]): [number, number] {
  const limits = LIMITS[key];
  const step = Y_STEP[key];
  const ceiling = Y_CEILING[key] ?? Number.POSITIVE_INFINITY;
  let low = limits.concerningBelow ?? Number.POSITIVE_INFINITY;
  let high = limits.concerningAbove ?? ceiling;
  for (const point of points) {
    low = Math.min(low, point.min);
    high = Math.max(high, point.max);
  }
  const margin = Math.max(step, (high - low) * 0.12);
  const snap = (value: number) => Number((Math.round(value / step) * step).toFixed(1));
  return [
    snap(Math.floor((low - margin) / step) * step),
    Math.min(ceiling, snap(Math.ceil((high + margin) / step) * step)),
  ];
}

// Gridlines sit on the thresholds a reading is judged against, then on the ends of the axis.
// Thresholds come first, so they keep their labels when the two would overlap.
export function yTicks(key: VitalKey, [low, high]: [number, number]): number[] {
  const thresholds = Object.values(LIMITS[key]).filter(
    (value): value is number => value !== null && value > low && value < high,
  );
  return [...thresholds, low, high];
}

// Drops labels that would print over a neighbour. The gridlines themselves all stay.
export function spacedLabels(
  ticks: readonly number[],
  position: (tick: number) => number,
  minGap: number,
): Set<number> {
  const kept: number[] = [];
  for (const tick of ticks) {
    if (kept.every((other) => Math.abs(position(other) - position(tick)) >= minGap))
      kept.push(tick);
  }
  return new Set(kept);
}

export function scale(
  [d0, d1]: readonly [number, number],
  [r0, r1]: readonly [number, number],
): (value: number) => number {
  const ratio = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
  return (value) => r0 + (value - d0) * ratio;
}

const TICK_STEPS = [
  5 * MINUTE,
  10 * MINUTE,
  15 * MINUTE,
  30 * MINUTE,
  HOUR,
  2 * HOUR,
  3 * HOUR,
  6 * HOUR,
  12 * HOUR,
  DAY,
  2 * DAY,
];

// Tick times on round local-clock boundaries, at most `maxCount` of them.
export function timeTicks(start: number, end: number, maxCount: number): number[] {
  const span = end - start;
  const step = TICK_STEPS.find((candidate) => span / candidate <= maxCount) ?? 2 * DAY;
  const offset = new Date(start).getTimezoneOffset() * MINUTE;
  const first = Math.ceil((start - offset) / step) * step + offset;
  const ticks: number[] = [];
  for (let time = first; time <= end; time += step) ticks.push(time);
  return ticks;
}

// Runs of points with no gap longer than `maxGap` between neighbours. A line is drawn per run,
// so time the monitor was offline shows as a break instead of an invented slope.
export function segments(points: readonly PlotPoint[], maxGap: number): PlotPoint[][] {
  const runs: PlotPoint[][] = [];
  let current: PlotPoint[] = [];
  for (const point of points) {
    const previous = current.at(-1);
    if (previous && point.time - previous.time > maxGap) {
      runs.push(current);
      current = [];
    }
    current.push(point);
  }
  if (current.length > 0) runs.push(current);
  return runs;
}

type XY = readonly [number, number];
const fixed = (value: number) => Math.round(value * 10) / 10;

export function linePath(points: readonly XY[]): string {
  return points
    .map(([x, y], index) => `${index === 0 ? "M" : "L"}${fixed(x)},${fixed(y)}`)
    .join("");
}

export function areaPath(upper: readonly XY[], lower: readonly XY[]): string {
  if (upper.length === 0) return "";
  return `${linePath(upper)}${linePath(lower.toReversed()).replace("M", "L")}Z`;
}

export function nearestIndex(points: readonly PlotPoint[], time: number): number {
  if (points.length === 0) return -1;
  let low = 0;
  let high = points.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (points[middle]!.time <= time) low = middle;
    else high = middle;
  }
  return time - points[low]!.time <= points[high]!.time - time ? low : high;
}
