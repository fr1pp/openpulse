import {
  classify,
  classifyMeasure,
  formatMeasure,
  formatVital,
  MEASURE_INFO,
  VITAL_LABEL,
  worst,
} from "@openpulse/shared";
import type { HistoryPoint, Measure, Status, TimeRange, VitalReading } from "@openpulse/shared";
import { useId, useMemo } from "react";

import { nearestIndex, plotPoints } from "@/lib/chart.ts";
import { cx, dateAndTime, relativeTime } from "@/lib/format.ts";

import { Skeleton } from "../ui/feedback.tsx";
import { StatusChip } from "./status.tsx";
import { VitalChart } from "./vital-chart.tsx";

const PLOT_HEIGHT = 128;
const SPLIT_PLOT_HEIGHT = 84;
const TIME_AXIS_HEIGHT = 16;

const PLAIN_STATUS: Record<Status, string> = {
  normal: "In the usual range",
  concerning: "A little outside the usual range",
  critical: "Outside the safe range. Tell your care team",
  unknown: "Waiting for a reading",
};

interface VitalStripProps {
  measure: Measure;
  latest: VitalReading | null | undefined;
  history: readonly HistoryPoint[] | undefined;
  // True while a different range is loading and the previous one is still on screen.
  stale: boolean;
  range: TimeRange;
  now: number;
  audience: "clinician" | "patient";
  timeAxis: boolean;
  cursor: number | null;
  onCursor: (time: number | null) => void;
}

// One measure across the board: what it reads on the left, how it got there on the right.
export function VitalStrip({
  measure,
  latest,
  history,
  stale,
  range,
  now,
  audience,
  timeAxis,
  cursor,
  onCursor,
}: VitalStripProps) {
  const headingId = useId();
  const info = MEASURE_INFO[measure];
  const split = info.keys.length > 1;
  const series = useMemo(
    () => info.keys.map((key) => ({ key, points: plotPoints(history ?? [], key) })),
    [info, history],
  );

  // While a chart is being read, the strip shows the reading under the cursor, not the latest.
  const picked =
    cursor === null ? [] : series.map(({ points }) => points[nearestIndex(points, cursor)]);
  const scrubbing = picked.length > 0 && picked.every((point) => point !== undefined);
  const status = scrubbing
    ? worst(series.map(({ key }, index) => classify(key, picked[index]?.avg)))
    : classifyMeasure(measure, latest);
  const value = scrubbing
    ? series.map(({ key }, index) => formatVital(key, picked[index]?.avg)).join("/")
    : formatMeasure(measure, latest);
  const when = scrubbing
    ? dateAndTime(picked[0]!.time)
    : latest
      ? relativeTime(latest.recordedAt, now)
      : "No reading yet";

  return (
    <section
      aria-labelledby={headingId}
      className="grid border-b-2 border-edge last:border-0 md:grid-cols-[14rem_minmax(0,1fr)]"
    >
      <header className="flex items-start justify-between gap-3 px-inset pt-3 md:flex-col md:justify-start md:gap-2 md:pe-0 md:pb-3">
        <div className="min-w-0">
          <h3 id={headingId} className="font-semibold">
            {audience === "patient" ? info.plainLabel : info.label}
          </h3>
          <StatusChip
            status={status}
            label={audience === "patient" ? PLAIN_STATUS[status] : undefined}
            className="mt-1"
          />
        </div>
        <p data-testid="vital-readout" className="shrink-0 text-right md:text-left">
          <span className="text-2xl leading-none font-semibold tabular-nums">{value}</span>{" "}
          <span className="text-sm text-ink-2">{info.unit}</span>
          <span className="mt-0.5 block text-xs text-ink-2">{when}</span>
        </p>
      </header>

      {history === undefined ? (
        <div className="px-inset py-3">
          <Skeleton className="h-28 w-full" />
        </div>
      ) : (
        <div className={cx("min-w-0 transition-opacity", stale && "opacity-50")}>
          {series.map(({ key, points }, index) => {
            const axis = timeAxis && index === series.length - 1;
            return (
              <VitalChart
                key={key}
                vital={key}
                points={points}
                title={split ? VITAL_LABEL[key] : undefined}
                range={range}
                now={now}
                timeAxis={axis}
                height={(split ? SPLIT_PLOT_HEIGHT : PLOT_HEIGHT) + (axis ? TIME_AXIS_HEIGHT : 0)}
                cursor={cursor}
                onCursor={onCursor}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
