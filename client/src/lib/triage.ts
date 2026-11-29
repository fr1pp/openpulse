import { classify, LIMITS, MEASURE_INFO, MEASURES, severity } from "@openpulse/shared";
import type { Measure, VitalKey, VitalReading } from "@openpulse/shared";

import { capitalize, duration } from "./format.ts";

type Side = "low" | "high";

const WORD: Record<VitalKey, Record<Side, string>> = {
  heartRate: { low: "slow", high: "fast" },
  bpSystolic: { low: "low", high: "high" },
  bpDiastolic: { low: "low", high: "high" },
  spo2: { low: "low", high: "high" },
  temperature: { low: "low", high: "high" },
};

// A change smaller than this between now and a few readings ago counts as holding steady.
const STEADY: Record<VitalKey, number> = {
  heartRate: 3,
  bpSystolic: 4,
  bpDiastolic: 3,
  spo2: 1,
  temperature: 0.2,
};

// One measure that is out of range right now, and how it got there.
export interface Concern {
  measure: Measure;
  // The vital the measure is judged on: for blood pressure, whichever is further out.
  key: VitalKey;
  level: "concerning" | "critical";
  side: Side;
  word: string;
  value: number;
  // The limit it crossed to leave the normal range.
  threshold: number;
  since: number;
  criticalSince: number | null;
  // Out of range for as far back as the readings go, so `since` is the least it can be.
  open: boolean;
  heading: "worsening" | "improving" | "steady";
}

function sideOf(key: VitalKey, value: number): Side | null {
  const { concerningBelow, concerningAbove } = LIMITS[key];
  if (concerningBelow !== null && value < concerningBelow) return "low";
  if (concerningAbove !== null && value > concerningAbove) return "high";
  return null;
}

function concernFor(
  measure: Measure,
  key: VitalKey,
  readings: readonly VitalReading[],
): Concern | null {
  const latest = readings.at(-1);
  const value = latest?.[key];
  if (!latest || value === null || value === undefined) return null;
  const side = sideOf(key, value);
  const level = classify(key, value);
  if (!side || (level !== "concerning" && level !== "critical")) return null;

  let start = readings.length - 1;
  let criticalStart: number | null = level === "critical" ? start : null;
  let stillCritical = level === "critical";
  for (let index = readings.length - 2; index >= 0; index -= 1) {
    const earlier = readings[index]![key];
    if (earlier === null || sideOf(key, earlier) !== side) break;
    start = index;
    stillCritical &&= classify(key, earlier) === "critical";
    if (stillCritical) criticalStart = index;
  }

  const recent = readings
    .slice(-6, -1)
    .map((reading) => reading[key])
    .filter((earlier) => earlier !== null);
  const change =
    recent.length === 0 ? 0 : value - recent.reduce((sum, each) => sum + each, 0) / recent.length;
  const away = side === "high" ? change : -change;

  const time = (index: number) => new Date(readings[index]!.recordedAt).getTime();
  return {
    measure,
    key,
    level,
    side,
    word: WORD[key][side],
    value,
    threshold: (side === "low" ? LIMITS[key].concerningBelow : LIMITS[key].concerningAbove)!,
    since: time(start),
    criticalSince: criticalStart === null ? null : time(criticalStart),
    open: start === 0 && readings.length > 1,
    heading: away > STEADY[key] ? "worsening" : away < -STEADY[key] ? "improving" : "steady",
  };
}

// Every measure out of range in the latest reading: the most severe first, then the longest.
export function concerns(readings: readonly VitalReading[]): Concern[] {
  const found: Concern[] = [];
  for (const measure of MEASURES) {
    const perKey = MEASURE_INFO[measure].keys
      .map((key) => concernFor(measure, key, readings))
      .filter((concern) => concern !== null)
      .toSorted((a, b) => severity(b.level) - severity(a.level));
    if (perKey[0]) found.push(perKey[0]);
  }
  return found.toSorted((a, b) => severity(b.level) - severity(a.level) || a.since - b.since);
}

const HEADING: Record<Concern["heading"], Record<Side, string>> = {
  worsening: { low: "still falling", high: "still rising" },
  improving: { low: "recovering", high: "coming down" },
  steady: { low: "holding steady", high: "holding steady" },
};

// Under this, a length of time says less than "just now".
const MOMENT = 10_000;

function lasting(since: number, now: number, open: boolean): string {
  if (now - since < MOMENT) return "just now";
  return `for ${open ? "over " : ""}${duration(now - since)}`;
}

export function concernLength(concern: Concern, now: number): string {
  return `${concern.word} ${lasting(concern.since, now, concern.open)}`;
}

// "Critical for 18 min · low for 44 min · still falling"
export function concernSummary(concern: Concern, now: number): string {
  const parts: string[] = [];
  if (concern.criticalSince !== null) {
    const whole = concern.criticalSince === concern.since;
    parts.push(`Critical ${lasting(concern.criticalSince, now, whole && concern.open)}`);
    if (!whole) parts.push(concernLength(concern, now));
  } else {
    parts.push(capitalize(concernLength(concern, now)));
  }
  parts.push(HEADING[concern.heading][concern.side]);
  return parts.join(" · ");
}

// What to say about a patient with nothing out of range: when they last settled, if they did.
export function calmSummary(readings: readonly VitalReading[], now: number): string {
  if (readings.length < 2) return "All four in range";
  for (let index = readings.length - 2; index >= 0; index -= 1) {
    const reading = readings[index]!;
    const measure = MEASURES.find((each) =>
      MEASURE_INFO[each].keys.some((key) => {
        const value = reading[key];
        return value !== null && sideOf(key, value) !== null;
      }),
    );
    if (measure) {
      const settledAt = new Date(readings[index + 1]!.recordedAt).getTime();
      const ago = now - settledAt < MOMENT ? "just now" : `${duration(now - settledAt)} ago`;
      return `${MEASURE_INFO[measure].label} settled ${ago}`;
    }
  }
  const first = new Date(readings[0]!.recordedAt).getTime();
  return `In range for the last ${duration(now - first)}`;
}
