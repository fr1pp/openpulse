import {
  classify,
  LIMITS,
  mapVitals,
  MEASURE_INFO,
  MEASURES,
  severity,
  VITAL_KEYS,
  VITAL_LABEL,
} from "@openpulse/shared";
import type { HistoryPoint, Level, Measure, VitalKey, VitalReading } from "@openpulse/shared";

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
    // Two "just now"s in a row say nothing the first did not.
    if (!whole && now - concern.since >= MOMENT) parts.push(concernLength(concern, now));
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

// "Oxygen saturation has been critical for 18 min and is still falling."
export function concernSentence(concern: Concern, now: number, withHeading: boolean): string {
  const critical = concern.criticalSince !== null;
  const state = critical ? "critical" : concern.word;
  const since = concern.criticalSince ?? concern.since;
  const open = concern.open && since === concern.since;
  const label = MEASURE_INFO[concern.measure].label;
  const told =
    now - since < MOMENT
      ? `${label} has just turned ${state}`
      : `${label} has been ${state} ${lasting(since, now, open)}`;
  return `${told}${withHeading ? ` and is ${HEADING[concern.heading][concern.side]}` : ""}.`;
}

// History as a run of readings ending in the latest one, so it can be read like a ward trend.
export function historyReadings(
  history: readonly HistoryPoint[],
  latest: VitalReading | null | undefined,
): VitalReading[] {
  const readings = history.map((point): VitalReading => ({
    ...mapVitals((key) => point[key]?.avg ?? null),
    patientId: latest?.patientId ?? 0,
    isAnomaly: false,
    recordedAt: point.at,
  }));
  if (!latest) return readings;
  const before = readings.filter((reading) => reading.recordedAt < latest.recordedAt);
  // A last bucket less than a bucket's width behind the latest reading is an average that
  // already includes it.
  const [previous, last] = before
    .slice(-2)
    .map((reading) => new Date(reading.recordedAt).getTime());
  const sinceLast = new Date(latest.recordedAt).getTime() - (last ?? 0);
  if (previous !== undefined && last !== undefined && sinceLast < last - previous) before.pop();
  return [...before, latest];
}

// A moment a vital moved from one band to another.
export interface Crossing {
  id: string;
  time: number;
  level: Level;
  text: string;
}

// How far out a value is: 0 in range, 1 concerning, 2 critical, negative when low.
function zone(key: VitalKey, value: number): number {
  const side = sideOf(key, value);
  if (!side) return 0;
  return (classify(key, value) === "critical" ? 2 : 1) * (side === "low" ? -1 : 1);
}

function withUnit(key: VitalKey, value: number): string {
  const measure = MEASURES.find((each) => MEASURE_INFO[each].keys.includes(key))!;
  const { unit } = MEASURE_INFO[measure];
  return `${value}${unit === "%" ? "" : " "}${unit}`;
}

// Every band change in the readings, newest first.
export function crossings(readings: readonly VitalReading[]): Crossing[] {
  const found: Crossing[] = [];
  for (const key of VITAL_KEYS) {
    let before: number | null = null;
    for (const reading of readings) {
      const value = reading[key];
      if (value === null) continue;
      const after = zone(key, value);
      if (before !== null && after !== before) {
        const limits = LIMITS[key];
        const worse = Math.abs(after) > Math.abs(before) || Math.sign(after) !== Math.sign(before);
        const crossed =
          after < 0
            ? after === -2
              ? limits.criticalBelow
              : limits.concerningBelow
            : after === 2
              ? limits.criticalAbove
              : limits.concerningAbove;
        found.push({
          id: `${key}-${reading.recordedAt}`,
          time: new Date(reading.recordedAt).getTime(),
          level: after === 0 ? "normal" : Math.abs(after) === 2 ? "critical" : "concerning",
          text:
            after === 0
              ? `${VITAL_LABEL[key]} back in range`
              : worse && crossed !== null
                ? `${VITAL_LABEL[key]} ${after < 0 ? "fell below" : "rose above"} ${withUnit(key, crossed)}`
                : `${VITAL_LABEL[key]} no longer critical`,
        });
      }
      before = after;
    }
  }
  return found.toSorted((a, b) => b.time - a.time);
}
