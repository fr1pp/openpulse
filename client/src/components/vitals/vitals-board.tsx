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
import type { BoardSearch, PanelView } from "@/lib/board-search.ts";
import { historyQuery, latestQuery } from "@/lib/queries.ts";
import { useMedia } from "@/lib/use-media.ts";
import { useNow } from "@/lib/use-now.ts";

import { ErrorNote, SkeletonRows } from "../ui/feedback.tsx";
import { Panel, PanelBody } from "../ui/panel.tsx";
import { ReadingsTable } from "./readings-table.tsx";
import { VitalStrip } from "./vital-strip.tsx";

export const DEFAULT_RANGE: TimeRange = "6h";

interface VitalsBoardProps {
  patientId: number;
  title: string;
  audience: "clinician" | "patient";
  initial: BoardSearch;
  onChange: (search: BoardSearch) => void;
}

// One time range, one view and one cursor for all four measures, so their numbers always agree.
export function VitalsBoard({ patientId, title, audience, initial, onChange }: VitalsBoardProps) {
  const now = useNow();
  const [range, setRange] = useState<TimeRange>(initial.range ?? DEFAULT_RANGE);
  const [view, setView] = useState<PanelView>(initial.view ?? "chart");
  const [cursor, setCursor] = useState<number | null>(null);
  // Side by side, the strips read against one time axis under the last. Stacked, each has its own.
  const sideBySide = useMedia("(min-width: 48rem)");
  const change = (nextRange: TimeRange, nextView: PanelView) => {
    setRange(nextRange);
    setView(nextView);
    setCursor(null);
    onChange({
      ...(nextRange !== DEFAULT_RANGE && { range: nextRange }),
      ...(nextView === "table" && { view: "table" as const }),
    });
  };
  const latest = useQuery(latestQuery(patientId));
  const history = useQuery(historyQuery(patientId, range));

  return (
    <Panel
      title={title}
      actions={
        <>
          <SegmentedControl
            aria-label="Time range"
            value={range}
            onValueChange={(value) => isTimeRange(value) && change(value, view)}
          >
            <SegmentedControlIndicator />
            {TIME_RANGES.map((value) => (
              <SegmentedControlItem
                key={value}
                value={value}
                aria-label={RANGES[value].description}
              >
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
            <SegmentedControlItem value="table">Table</SegmentedControlItem>
          </SegmentedControl>
        </>
      }
    >
      {history.error && (
        <PanelBody>
          <ErrorNote>{errorMessage(history.error)}</ErrorNote>
        </PanelBody>
      )}

      {view === "chart" ? (
        MEASURES.map((measure, index) => (
          <VitalStrip
            key={measure}
            measure={measure}
            latest={latest.data}
            history={history.data}
            stale={history.isPlaceholderData}
            range={range}
            now={now}
            audience={audience}
            timeAxis={!sideBySide || index === MEASURES.length - 1}
            cursor={cursor}
            onCursor={setCursor}
          />
        ))
      ) : history.data ? (
        <ReadingsTable history={history.data} range={range} audience={audience} />
      ) : (
        <SkeletonRows count={8} />
      )}
    </Panel>
  );
}
