import { classifyMeasure, formatMeasure, MEASURE_INFO, VITAL_LABEL } from "@openpulse/shared";
import type { HistoryPoint, Measure, Status, TimeRange, VitalReading } from "@openpulse/shared";
import { useId } from "react";

import type { PanelView } from "@/lib/board-search.ts";
import { cx, relativeTime } from "@/lib/format.ts";

import { Skeleton } from "./page.tsx";
import { StatusChip } from "./status.tsx";
import { VitalChart, VitalTable } from "./vital-chart.tsx";

const PLOT_HEIGHT = 248;

const PLAIN_STATUS: Record<Status, string> = {
  normal: "In the usual range",
  concerning: "A little outside the usual range",
  critical: "Outside the safe range. Tell your care team",
  unknown: "Waiting for a reading",
};

interface VitalPanelProps {
  measure: Measure;
  latest: VitalReading | null | undefined;
  history: readonly HistoryPoint[] | undefined;
  // True while a different range is loading and the previous one is still on screen.
  stale: boolean;
  range: TimeRange;
  view: PanelView;
  now: number;
  audience: "clinician" | "patient";
}

export function VitalPanel({
  measure,
  latest,
  history,
  stale,
  range,
  view,
  now,
  audience,
}: VitalPanelProps) {
  const headingId = useId();
  const info = MEASURE_INFO[measure];
  const status = classifyMeasure(measure, latest);
  const split = info.keys.length > 1;

  return (
    <section aria-labelledby={headingId} className="overflow-hidden card">
      <header className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
        <div className="min-w-0">
          <h3 id={headingId} className="font-semibold">
            {audience === "patient" ? info.plainLabel : info.label}
          </h3>
          <StatusChip
            status={status}
            label={audience === "patient" ? PLAIN_STATUS[status] : undefined}
            className="mt-1.5"
          />
        </div>
        <p className="shrink-0 text-right">
          <span className="text-3xl leading-none font-semibold">
            {formatMeasure(measure, latest)}
          </span>{" "}
          <span className="text-sm text-ink-2">{info.unit}</span>
          <span className="mt-1 block text-xs text-ink-2">
            {latest ? relativeTime(latest.recordedAt, now) : "No reading yet"}
          </span>
        </p>
      </header>

      {history === undefined ? (
        <div className="px-5 pb-5">
          <Skeleton className="w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : view === "table" ? (
        <VitalTable measure={measure} history={history} height={PLOT_HEIGHT} />
      ) : (
        <div className={cx("transition-opacity", stale && "opacity-50")}>
          {info.keys.map((key, index) => {
            // Stacked plots share the time axis under the last one.
            const last = index === info.keys.length - 1;
            return (
              <VitalChart
                key={key}
                vital={key}
                title={split ? VITAL_LABEL[key] : undefined}
                history={history}
                range={range}
                now={now}
                timeAxis={last}
                height={split ? (PLOT_HEIGHT - 44) / 2 + (last ? 8 : -8) : PLOT_HEIGHT}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
