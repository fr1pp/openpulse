import { classify, LIMITS } from "./thresholds.ts";
import type { VitalKey } from "./vitals.ts";

/** A vital has to read calmer this many times in a row before it is believed to have improved. */
export const RECOVERY_READINGS = 3;
/** A vital has to read concerning this many times in a row before it is believed. */
export const CONFIRM_READINGS = 2;
/** How far inside its range a flagged vital has to be before a reading counts as back in range. */
export const RECOVERY_MARGIN: Record<VitalKey, number> = {
  heartRate: 6,
  bpSystolic: 8,
  bpDiastolic: 6,
  spo2: 2,
  temperature: 0.4,
};

/** How far out of range a value is: 0 in range, 1 concerning, 2 critical, negative when low. */
export type Zone = -2 | -1 | 0 | 1 | 2;

export function zoneOf(key: VitalKey, value: number): Zone {
  const { concerningBelow, concerningAbove } = LIMITS[key];
  const low = concerningBelow !== null && value < concerningBelow;
  const high = concerningAbove !== null && value > concerningAbove;
  if (!low && !high) return 0;
  if (classify(key, value) === "critical") return low ? -2 : 2;
  return low ? -1 : 1;
}

// What a reading counts as for a vital already flagged on one side: in range only once it is
// clear of that threshold by the margin.
function zoneWhileFlagged(key: VitalKey, value: number, flagged: Zone): Zone {
  const zone = zoneOf(key, value);
  if (zone !== 0 || flagged === 0) return zone;
  const { concerningBelow, concerningAbove } = LIMITS[key];
  const margin = RECOVERY_MARGIN[key];
  if (flagged < 0) return concerningBelow !== null && value < concerningBelow + margin ? -1 : 0;
  return concerningAbove !== null && value > concerningAbove - margin ? 1 : 0;
}

const calmer = (zone: Zone, than: Zone) =>
  Math.abs(zone) < Math.abs(than) && (zone === 0 || Math.sign(zone) === Math.sign(than));

/**
 * The zone each reading is taken to be in, so that a value hovering on a threshold doesn't
 * change a patient's status with every reading.
 *
 * - Critical is believed at once.
 * - Concerning is believed after `CONFIRM_READINGS` in a row.
 * - Getting better is believed after `RECOVERY_READINGS` calmer readings in a row, where in
 *   range means inside the range by `RECOVERY_MARGIN`.
 *
 * A change is dated from the first reading of the run that earned it, and the first reading of
 * all is taken at its word. A missing value keeps the zone before it.
 */
export function settledZones(
  key: VitalKey,
  values: ReadonlyArray<number | null | undefined>,
): Array<Zone | null> {
  const zones: Array<Zone | null> = [];
  let settled: Zone | null = null;
  // The readings in a row that disagree with `settled` in the same direction.
  let run: Array<{ index: number; zone: Zone }> = [];
  let easing = false;

  values.forEach((value, index) => {
    if (value === null || value === undefined || Number.isNaN(value)) {
      zones.push(settled);
      return;
    }
    if (settled === null) {
      settled = zoneOf(key, value);
      zones.push(settled);
      return;
    }

    const zone = zoneWhileFlagged(key, value, settled);
    zones.push(settled);
    if (zone === settled) {
      run = [];
      return;
    }
    const nowEasing = calmer(zone, settled);
    const sameWay =
      run.length > 0 &&
      nowEasing === easing &&
      (easing || Math.sign(zone) === Math.sign(run[0]!.zone));
    if (!sameWay) run = [];
    easing = nowEasing;
    run.push({ index, zone });

    const needed = easing ? RECOVERY_READINGS : Math.abs(zone) === 2 ? 1 : CONFIRM_READINGS;
    if (run.length < needed) return;

    // Easing goes no further than the least calm of the readings that earned it. Worsening
    // keeps each reading's own zone, so a slide through concerning into critical shows both.
    const reached = run.reduce((worst, each) =>
      Math.abs(each.zone) > Math.abs(worst.zone) ? each : worst,
    ).zone;
    let current: Zone = easing ? reached : run[0]!.zone;
    for (let at = run[0]!.index; at <= index; at += 1) {
      if (!easing) current = run.find((each) => each.index === at)?.zone ?? current;
      zones[at] = current;
    }
    settled = current;
    run = [];
  });
  return zones;
}
