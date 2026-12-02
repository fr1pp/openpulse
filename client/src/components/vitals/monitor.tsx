import {
  classify,
  formatMeasure,
  formatVital,
  isTimeRange,
  MEASURE_INFO,
  MEASURES,
  RANGES,
  TIME_RANGES,
  VITAL_LABEL,
  worst,
} from "@openpulse/shared";
import type { HistoryPoint, Measure, Status, TimeRange } from "@openpulse/shared";
import { useQuery } from "@tanstack/react-query";
import { bindHold } from "@ui-sdk/core";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import {
  Timeline,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "@ui-sdk/react/timeline";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { errorMessage } from "@/lib/api.ts";
import type { MonitorSearch } from "@/lib/board-search.ts";
import { mergeFactor, mergeHistory, nearestIndex, plotPoints } from "@/lib/chart.ts";
import { clockTime, cx, dateAndTime, relativeTime } from "@/lib/format.ts";
import { historyQuery, latestQuery } from "@/lib/queries.ts";
import type { Crossing } from "@/lib/triage.ts";
import { useNow } from "@/lib/use-now.ts";
import { useWidth } from "@/lib/use-width.ts";

import { ErrorNote, Skeleton } from "../ui/feedback.tsx";
import { Panel } from "../ui/panel.tsx";
import { ReadingsTable } from "./readings-table.tsx";
import { StatusChip, StatusIcon } from "./status.tsx";
import { PLOT_INSET, VitalChart } from "./vital-chart.tsx";

export const DEFAULT_RANGE: TimeRange = "6h";
const PLOT_HEIGHT = 340;
const SHOWN_CROSSINGS = 6;

interface PatientMonitorProps {
  patientId: number;
  // Each vital's settled status now.
  levels: Record<Measure, Status>;
  // Band changes over the last six hours, newest first.
  crossings: readonly Crossing[];
  initial: MonitorSearch;
  onChange: (search: MonitorSearch) => void;
}

// The four vitals as tabs over one large chart. The tabs always show all four numbers, at the
// latest reading or at the time under the cursor, so nothing is hidden by looking at one.
export function PatientMonitor({
  patientId,
  levels,
  crossings,
  initial,
  onChange,
}: PatientMonitorProps) {
  const now = useNow();
  const [range, setRange] = useState<TimeRange>(initial.range ?? DEFAULT_RANGE);
  const [measure, setMeasure] = useState<Measure>(initial.measure ?? MEASURES[0]);
  const [cursor, setCursor] = useState<number | null>(null);
  const change = (nextRange: TimeRange, nextMeasure: Measure) => {
    setRange(nextRange);
    setMeasure(nextMeasure);
    setCursor(null);
    onChange({
      ...(nextRange !== DEFAULT_RANGE && { range: nextRange }),
      ...(nextMeasure !== MEASURES[0] && { measure: nextMeasure }),
    });
  };
  const latest = useQuery(latestQuery(patientId));
  const history = useQuery(historyQuery(patientId, range));
  const [chartRef, chartWidth, chartColumn] = useWidth();
  useEffect(() => {
    if (cursor === null || !chartColumn) return;
    const dismiss = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || !chartColumn.contains(event.target)) setCursor(null);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [cursor, chartColumn]);
  const bucketSeconds = RANGES[range].bucketSeconds * mergeFactor(range, chartWidth - PLOT_INSET);
  // The charts, the scrubber and the numbers on the tabs all read the merged points, so they agree.
  const plotted = useMemo(
    () => history.data && mergeHistory(history.data, bucketSeconds),
    [history.data, bucketSeconds],
  );
  const at = useMemo(() => pointAt(plotted ?? [], cursor), [plotted, cursor]);

  const info = MEASURE_INFO[measure];
  const split = info.keys.length > 1;
  const earlier = crossings.length - SHOWN_CROSSINGS;

  return (
    <>
      <Tabs
        value={measure}
        onValueChange={(value) => {
          const next = MEASURES.find((each) => each === value);
          if (next && next !== measure) change(range, next);
        }}
        className="@container gap-5"
      >
        <TabsList
          aria-label="Vital sign"
          className="grid grid-cols-2 gap-x-4 gap-y-3 border-0 @4xl:grid-cols-4"
        >
          {MEASURES.map((each) => {
            const status = at
              ? worst(MEASURE_INFO[each].keys.map((key) => classify(key, at[key]?.avg)))
              : levels[each];
            return (
              <VitalTab
                key={each}
                value={each}
                onSelect={() => each !== measure && change(range, each)}
              >
                <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <span className="text-sm font-bold">{MEASURE_INFO[each].label}</span>
                  <StatusChip status={status} steady />
                </span>
                <span className="flex flex-col gap-1 text-xl leading-none font-extrabold tracking-tight whitespace-nowrap tabular-nums @xs:flex-row @xs:items-baseline @xs:gap-x-1.5 @md:text-2xl @xl:text-3xl">
                  {at
                    ? MEASURE_INFO[each].keys.map((key) => formatVital(key, at[key]?.avg)).join("/")
                    : formatMeasure(each, latest.data)}
                  <span className="text-sm font-bold tracking-normal">
                    {MEASURE_INFO[each].unit}
                  </span>
                </span>
              </VitalTab>
            );
          })}
        </TabsList>

        {MEASURES.map((each) => (
          <TabsPanel key={each} value={each} className="p-0 text-[length:inherit]">
            {each === measure && (
              <div className="grid box @4xl:grid-cols-[minmax(0,1fr)_17rem]">
                <div ref={chartRef} className="min-w-0 py-4">
                  {/* The readout has a line of its own: as it changes with the cursor it can't
                      reflow the header and slide the chart out from under the pointer. */}
                  <header className="mb-1 px-inset">
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <h2 className="text-lg">{info.label}</h2>
                      <SegmentedControl
                        aria-label="Time range"
                        value={range}
                        onValueChange={(value) => isTimeRange(value) && change(value, measure)}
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
                    </div>
                    <p data-testid="vital-readout" className="mt-1 truncate text-sm text-ink-2">
                      {at
                        ? `Reading at ${dateAndTime(at.at)}`
                        : latest.data
                          ? `Latest reading ${relativeTime(latest.data.recordedAt, now)}`
                          : "No reading yet"}
                    </p>
                  </header>

                  {history.error && (
                    <div className="px-inset py-2">
                      <ErrorNote>{errorMessage(history.error)}</ErrorNote>
                    </div>
                  )}
                  {plotted === undefined ? (
                    <div className="px-inset">
                      <Skeleton className="h-80 w-full" />
                    </div>
                  ) : (
                    <div
                      className={cx(
                        "pe-1.5 transition-opacity",
                        history.isPlaceholderData && "opacity-50",
                      )}
                    >
                      {info.keys.map((key, index) => (
                        <VitalChart
                          key={key}
                          vital={key}
                          points={plotPoints(plotted, key)}
                          title={split ? VITAL_LABEL[key] : undefined}
                          range={range}
                          bucketSeconds={bucketSeconds}
                          now={now}
                          timeAxis={index === info.keys.length - 1}
                          height={split ? PLOT_HEIGHT / 2 : PLOT_HEIGHT}
                          cursor={cursor}
                          onCursor={setCursor}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <aside className="border-t-2 border-edge px-inset py-4 @4xl:border-t-0 @4xl:border-l-2">
                  <h2 className="eyebrow">What happened · last 6 hours</h2>
                  {crossings.length === 0 ? (
                    <p className="mt-3 text-sm text-ink-2">No changes in the last 6 hours.</p>
                  ) : (
                    <Timeline aria-label="What happened" className="mt-3 grid gap-3">
                      {crossings.slice(0, SHOWN_CROSSINGS).map((crossing) => (
                        <TimelineItem
                          key={crossing.id}
                          value={crossing.id}
                          className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 text-sm"
                        >
                          <TimelineMarker className="row-span-2">
                            <StatusIcon status={crossing.level} />
                          </TimelineMarker>
                          <TimelineTitle className="leading-tight font-bold">
                            {crossing.text}
                          </TimelineTitle>
                          <TimelineTime
                            dateTime={new Date(crossing.time).toISOString()}
                            className="col-start-2 text-xs text-ink-2 tabular-nums"
                          >
                            {clockTime(crossing.time)}
                          </TimelineTime>
                        </TimelineItem>
                      ))}
                    </Timeline>
                  )}
                  {earlier > 0 && (
                    <p className="mt-3 text-xs text-ink-2">
                      and {earlier} earlier {earlier === 1 ? "change" : "changes"}
                    </p>
                  )}
                </aside>
              </div>
            )}
          </TabsPanel>
        ))}
      </Tabs>

      <Panel title="All readings">
        {history.data ? (
          <ReadingsTable history={history.data} range={range} audience="clinician" />
        ) : (
          <div className="p-inset">
            <Skeleton className="h-40 w-full" />
          </div>
        )}
      </Panel>
    </>
  );
}

function pointAt(history: readonly HistoryPoint[], cursor: number | null): HistoryPoint | null {
  if (cursor === null || history.length === 0) return null;
  const times = history.map((point) => {
    const time = new Date(point.at).getTime();
    return { time, avg: 0, min: 0, max: 0 };
  });
  return history[nearestIndex(times, cursor)] ?? null;
}

// setTimeout's longest delay: a press is never "held", so a long press still selects.
const NEVER_HELD = 2 ** 31 - 1;

// A tab looks pressed from JavaScript's view of the press, not :active, and is selected in the
// same event that ends it. A mouse selects as it goes down; a finger when it lifts, so a scroll
// that starts on a tab doesn't select it. ui-sdk's own click selection then finds nothing to do.
function VitalTab({
  value,
  onSelect,
  children,
}: {
  value: Measure;
  onSelect: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const select = useEffectEvent(onSelect);
  useEffect(() => {
    if (!ref.current) return;
    return bindHold(ref.current, {
      delay: NEVER_HELD,
      keys: [],
      onPress: ({ input, event }) => {
        if (input !== "mouse") return;
        if (!(event instanceof PointerEvent) || event.button !== 0 || event.ctrlKey) return false;
        select();
      },
      onEnd: ({ input, canceled }) => {
        if (input !== "mouse" && !canceled) select();
      },
    });
  }, []);

  return (
    <TabsTab
      ref={ref}
      value={value}
      className="mb-0 h-auto flex-col items-stretch gap-1.5 box px-4 py-3 text-start text-ink hover:bg-sunken data-holding:translate-1 data-holding:shadow-none data-selected:translate-1 data-selected:border-edge data-selected:bg-main data-selected:text-on-fill data-selected:shadow-none"
    >
      {children}
    </TabsTab>
  );
}
