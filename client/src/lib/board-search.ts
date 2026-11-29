import { isTimeRange, MEASURES } from "@openpulse/shared";
import type { Measure, TimeRange } from "@openpulse/shared";

export interface MonitorSearch {
  range?: TimeRange;
  measure?: Measure;
}

export function validateMonitorSearch(search: Record<string, unknown>): MonitorSearch {
  const measure = MEASURES.find((each) => each === search.measure);
  return {
    ...(isTimeRange(search.range) && { range: search.range }),
    ...(measure && { measure }),
  };
}

export interface RangeSearch {
  range?: TimeRange;
}

export function validateRangeSearch(search: Record<string, unknown>): RangeSearch {
  return { ...(isTimeRange(search.range) && { range: search.range }) };
}
