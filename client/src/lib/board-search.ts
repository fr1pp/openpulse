import { isTimeRange } from "@openpulse/shared";
import type { TimeRange } from "@openpulse/shared";

export type PanelView = "chart" | "table";

export interface BoardSearch {
  range?: TimeRange;
  view?: PanelView;
}

export function validateBoardSearch(search: Record<string, unknown>): BoardSearch {
  return {
    ...(isTimeRange(search.range) && { range: search.range }),
    ...(search.view === "table" && { view: "table" as const }),
  };
}
