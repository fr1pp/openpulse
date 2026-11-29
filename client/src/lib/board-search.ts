import { isTimeRange, MEASURES } from "@openpulse/shared";
import type { Measure, TimeRange } from "@openpulse/shared";

export type PanelView = "chart" | "table";

export interface BoardSearch {
  range?: TimeRange;
  view?: PanelView;
}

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

export function validateBoardSearch(search: Record<string, unknown>): BoardSearch {
  return {
    ...(isTimeRange(search.range) && { range: search.range }),
    ...(search.view === "table" && { view: "table" as const }),
  };
}
