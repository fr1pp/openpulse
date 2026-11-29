import {
  classifyMeasure,
  formatMeasure,
  isTimeRange,
  MEASURE_INFO,
  MEASURES,
  RANGES,
} from "@openpulse/shared";
import type { Status, TimeRange } from "@openpulse/shared";
import { useQuery } from "@tanstack/react-query";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { useId, useMemo, useState } from "react";

import { errorMessage } from "@/lib/api.ts";
import type { RangeSearch } from "@/lib/board-search.ts";
import { cx } from "@/lib/format.ts";
import { plainState, usualRange } from "@/lib/plain.ts";
import { historyQuery } from "@/lib/queries.ts";
import { historyReadings } from "@/lib/triage.ts";
import type { PatientStory } from "@/lib/use-story.ts";

import { ErrorNote, Skeleton } from "../ui/feedback.tsx";
import { Panel } from "../ui/panel.tsx";
import { ReadingsTable } from "../vitals/readings-table.tsx";
import { StatusChip } from "../vitals/status.tsx";
import { TrendChart } from "../vitals/trend-chart.tsx";

export const DEFAULT_RANGE: TimeRange = "6h";
const PORTAL_RANGES = ["6h", "1d", "7d"] as const satisfies readonly TimeRange[];
const PERIOD: Record<(typeof PORTAL_RANGES)[number], string> = {
  "6h": "Today",
  "1d": "24 hours",
  "7d": "7 days",
};

const CALM: Partial<Record<Status, string>> = {
  normal: "In your usual range",
  unknown: "Waiting for a reading",
};

interface PortalReadingsProps {
  patientId: number;
  story: PatientStory;
  initial: RangeSearch;
  onChange: (search: RangeSearch) => void;
}

// The patient's four readings, each as a number, a plain word for it and a small chart.
export function PortalReadings({ patientId, story, initial, onChange }: PortalReadingsProps) {
  const headingId = useId();
  const [range, setRange] = useState<TimeRange>(
    PORTAL_RANGES.find((each) => each === initial.range) ?? DEFAULT_RANGE,
  );
  const history = useQuery(historyQuery(patientId, range));
  const readings = useMemo(
    () => historyReadings(history.data ?? [], story.latest),
    [history.data, story.latest],
  );

  return (
    <>
      <section aria-labelledby={headingId} className="@container">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id={headingId} className="text-xl">
            Your readings
          </h2>
          <SegmentedControl
            aria-label="Show"
            value={range}
            onValueChange={(value) => {
              if (!isTimeRange(value)) return;
              setRange(value);
              onChange(value === DEFAULT_RANGE ? {} : { range: value });
            }}
          >
            <SegmentedControlIndicator />
            {PORTAL_RANGES.map((value) => (
              <SegmentedControlItem
                key={value}
                value={value}
                aria-label={RANGES[value].description}
              >
                {PERIOD[value]}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </header>

        {history.error && <ErrorNote>{errorMessage(history.error)}</ErrorNote>}
        <ul className="grid gap-5 @2xl:grid-cols-2">
          {MEASURES.map((measure) => {
            const info = MEASURE_INFO[measure];
            const status = classifyMeasure(measure, story.latest);
            const concern = story.concerns.find((each) => each.measure === measure);
            const key = concern?.key ?? info.keys[0]!;
            const part =
              info.keys.length > 1
                ? key === info.keys[0]
                  ? "Top number · "
                  : "Bottom number · "
                : "";
            return (
              <li key={measure} data-status={status} className="box p-inset">
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                  <h3 className="text-base">{info.plainLabel}</h3>
                  <StatusChip
                    status={status}
                    label={concern ? plainState(concern) : CALM[status]}
                  />
                </div>
                <p className="mt-1 text-5xl leading-none font-extrabold tracking-tight tabular-nums">
                  {formatMeasure(measure, story.latest)}
                  <span className="ms-2 text-base font-bold tracking-normal">{info.unit}</span>
                </p>
                <div
                  className={cx(
                    "mt-4 transition-opacity",
                    history.isPlaceholderData && "opacity-50",
                  )}
                >
                  {history.data === undefined ? (
                    <Skeleton className="h-28 w-full" />
                  ) : (
                    <TrendChart
                      vital={key}
                      readings={readings}
                      height={110}
                      caption={`${part}Usual range ${usualRange(measure)}`}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <Panel title="All your readings">
        {history.data ? (
          <ReadingsTable history={history.data} range={range} audience="patient" />
        ) : (
          <div className="p-inset">
            <Skeleton className="h-40 w-full" />
          </div>
        )}
      </Panel>
    </>
  );
}
