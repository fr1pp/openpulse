import { isTimeRange, MEASURES, RANGES, TIME_RANGES } from "@openpulse/shared";
import type { TimeRange } from "@openpulse/shared";
import { useQuery } from "@tanstack/react-query";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { useState } from "react";

import { errorMessage } from "@/lib/api.ts";
import { historyQuery, latestQuery } from "@/lib/queries.ts";
import { useNow } from "@/lib/use-now.ts";

import { ErrorNote } from "./page.tsx";
import { VitalPanel } from "./vital-panel.tsx";
import type { PanelView } from "./vital-panel.tsx";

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

export const DEFAULT_RANGE: TimeRange = "6h";

interface VitalsBoardProps {
  patientId: number;
  audience: "clinician" | "patient";
  /** The range and view to start on, usually from the URL. */
  initial: BoardSearch;
  /** Called with the whole selection on every change, for the URL to mirror. */
  onChange: (search: BoardSearch) => void;
}

/** One time range and one view scope all four panels, so their numbers always agree. */
export function VitalsBoard({ patientId, audience, initial, onChange }: VitalsBoardProps) {
  const now = useNow();
  const [range, setRange] = useState<TimeRange>(initial.range ?? DEFAULT_RANGE);
  const [view, setView] = useState<PanelView>(initial.view ?? "chart");
  const change = (nextRange: TimeRange, nextView: PanelView) => {
    setRange(nextRange);
    setView(nextView);
    onChange({
      ...(nextRange !== DEFAULT_RANGE && { range: nextRange }),
      ...(nextView === "table" && { view: "table" as const }),
    });
  };
  const latest = useQuery(latestQuery(patientId));
  const history = useQuery(historyQuery(patientId, range));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          aria-label="Time range"
          value={range}
          onValueChange={(value) => isTimeRange(value) && change(value, view)}
        >
          <SegmentedControlIndicator />
          {TIME_RANGES.map((value) => (
            <SegmentedControlItem key={value} value={value} aria-label={RANGES[value].description}>
              {RANGES[value].label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <SegmentedControl
          aria-label="Show readings as"
          value={view}
          onValueChange={(value) => change(range, value === "table" ? "table" : "chart")}
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="chart">Charts</SegmentedControlItem>
          <SegmentedControlItem value="table">Tables</SegmentedControlItem>
        </SegmentedControl>
      </div>

      {history.error && <ErrorNote>{errorMessage(history.error)}</ErrorNote>}

      <div className="grid gap-4 md:grid-cols-2">
        {MEASURES.map((measure) => (
          <VitalPanel
            key={measure}
            measure={measure}
            latest={latest.data}
            history={history.data}
            stale={history.isPlaceholderData}
            range={range}
            view={view}
            now={now}
            audience={audience}
          />
        ))}
      </div>
    </div>
  );
}
