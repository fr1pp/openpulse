import {
  LIMITS,
  mapVitals,
  MEASURE_INFO,
  MEASURES,
  settledZones,
  severity,
  VITAL_LABEL,
  worst,
} from "@openpulse/shared";
import type {
  HistoryPoint,
  Level,
  Measure,
  Status,
  VitalKey,
  VitalReading,
  Zone,
} from "@openpulse/shared";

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

// Each vital's zone at every reading, with threshold-hopping settled out of it.
type Zones = Record<VitalKey, Array<Zone | null>>;

function zonesOf(readings: readonly VitalReading[]): Zones {
  return mapVitals((key) =>
    settledZones(
      key,
      readings.map((reading) => reading[key]),
    ),
  );
}

const levelOf = (zone: Zone): Level =>
  zone === 0 ? "normal" : Math.abs(zone) === 2 ? "critical" : "concerning";

// Each measure's settled status at the latest reading.
export function measureLevels(readings: readonly VitalReading[]): Record<Measure, Status> {
  const zones = zonesOf(readings);
  const level = (measure: Measure) =>
    worst(
      MEASURE_INFO[measure].keys.map((key) => {
        const zone = zones[key].at(-1);
        return zone === null || zone === undefined ? "unknown" : levelOf(zone);
      }),
    );
  return {
    heartRate: level("heartRate"),
    bloodPressure: level("bloodPressure"),
    spo2: level("spo2"),
    temperature: level("temperature"),
  };
}

function concernFor(
  measure: Measure,
  key: VitalKey,
  readings: readonly VitalReading[],
  zones: ReadonlyArray<Zone | null>,
): Concern | null {
  const zone = zones.at(-1);
  const value = readings.findLast((reading) => reading[key] !== null)?.[key];
  if (!zone || value === null || value === undefined) return null;
  const side: Side = zone < 0 ? "low" : "high";

  let start = zones.length - 1;
  let criticalStart: number | null = Math.abs(zone) === 2 ? start : null;
  let stillCritical = criticalStart !== null;
  for (let index = zones.length - 2; index >= 0; index -= 1) {
    const earlier = zones[index];
    if (!earlier || Math.sign(earlier) !== Math.sign(zone)) break;
    start = index;
    stillCritical &&= Math.abs(earlier) === 2;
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
    level: Math.abs(zone) === 2 ? "critical" : "concerning",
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

// Every measure taken to be out of range now: the most severe first, then the longest.
export function concerns(readings: readonly VitalReading[]): Concern[] {
  const zones = zonesOf(readings);
  const found: Concern[] = [];
  for (const measure of MEASURES) {
    const perKey = MEASURE_INFO[measure].keys
      .map((key) => concernFor(measure, key, readings, zones[key]))
      .filter((concern) => concern !== null)
      // Of blood pressure's two numbers, the worse one speaks for it, then the one out longest.
      .toSorted((a, b) => severity(b.level) - severity(a.level) || a.since - b.since);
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

export interface ConcernSummary {
  headline: string;
  // Only when it left the normal range well before it turned critical.
  detail: string | null;
}

export function concernSummary(concern: Concern, now: number): ConcernSummary {
  const heading = HEADING[concern.heading][concern.side];
  if (concern.criticalSince === null) {
    return { headline: `${capitalize(concernLength(concern, now))}, ${heading}`, detail: null };
  }
  const whole = concern.criticalSince === concern.since;
  const headline = `Critical ${lasting(concern.criticalSince, now, whole && concern.open)}, ${heading}`;
  // Two "just now"s in a row say nothing the first did not.
  if (whole || now - concern.since < MOMENT) return { headline, detail: null };
  const side = concern.side === "low" ? "Below" : "Above";
  return {
    headline,
    detail: `${side} ${withUnit(concern.key, concern.threshold)} ${lasting(concern.since, now, concern.open)}`,
  };
}

// What to say about a patient with nothing out of range: when they last settled, if they did.
export function calmSummary(readings: readonly VitalReading[], now: number): string {
  if (readings.length < 2) return "All four in range";
  const zones = zonesOf(readings);
  for (let index = readings.length - 2; index >= 0; index -= 1) {
    const measure = MEASURES.find((each) =>
      MEASURE_INFO[each].keys.some((key) => Boolean(zones[key][index])),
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

function withUnit(key: VitalKey, value: number): string {
  const measure = MEASURES.find((each) => MEASURE_INFO[each].keys.includes(key))!;
  const { unit } = MEASURE_INFO[measure];
  return `${value}${unit === "%" ? "" : " "}${unit}`;
}

// Every settled band change in the readings, newest first. Blood pressure changes band as one
// measure, on whichever of its two numbers is further out, so the pair is not told twice.
export function crossings(readings: readonly VitalReading[]): Crossing[] {
  const zones = zonesOf(readings);
  const found: Crossing[] = [];
  for (const measure of MEASURES) {
    const { keys, label } = MEASURE_INFO[measure];
    const name = (key: VitalKey) => (keys.length > 1 ? label : VITAL_LABEL[key]);
    let before: Zone | null = null;
    readings.forEach((reading, index) => {
      let key = keys[0]!;
      let after: Zone | null = null;
      for (const each of keys) {
        const zone = zones[each][index] ?? null;
        if (zone !== null && (after === null || Math.abs(zone) > Math.abs(after))) {
          after = zone;
          key = each;
        }
      }
      if (after === null) return;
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
          id: `${measure}-${reading.recordedAt}`,
          time: new Date(reading.recordedAt).getTime(),
          level: levelOf(after),
          text:
            after === 0
              ? `${name(key)} back in range`
              : worse && crossed !== null
                ? `${VITAL_LABEL[key]} ${after < 0 ? "fell below" : "rose above"} ${withUnit(key, crossed)}`
                : `${name(key)} no longer critical`,
        });
      }
      before = after;
    });
  }
  return found.toSorted((a, b) => b.time - a.time);
}
