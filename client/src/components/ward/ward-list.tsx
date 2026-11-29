import {
  ageInYears,
  classifyMeasure,
  formatMeasure,
  fullName,
  MEASURE_INFO,
  MEASURES,
} from "@openpulse/shared";
import type { Measure, VitalKey, VitalReading } from "@openpulse/shared";
import { Link } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";
import { ChevronRight } from "lucide-react";

import { cx, relativeTime } from "@/lib/format.ts";
import type { WardRow } from "@/lib/ward.ts";

import { ColumnHeads } from "../ui/panel.tsx";
import { Row, Rows } from "../ui/rows.tsx";
import { Sparkline } from "../vitals/sparkline.tsx";
import { STATUS_LABEL, StatusIcon } from "../vitals/status.tsx";

// Shared by the heads and every row, so the columns line up. They size to the panel, not the
// window: in a narrow panel a row stacks its four readings under the name.
const COLUMNS =
  "@3xl:grid @3xl:grid-cols-[minmax(10rem,1.2fr)_repeat(4,minmax(0,1fr))_1rem] @3xl:gap-x-3 @5xl:grid-cols-[minmax(10rem,1.7fr)_repeat(4,minmax(0,1fr))_1rem]";
const TRENDS = "hidden @min-[54rem]:block";

const SPARK_KEY: Record<Measure, VitalKey> = {
  heartRate: "heartRate",
  bloodPressure: "bpSystolic",
  spo2: "spo2",
  temperature: "temperature",
};

function trendValues(trend: readonly VitalReading[] | undefined, key: VitalKey): number[] {
  return (trend ?? []).map((reading) => reading[key]).filter((value) => value !== null);
}

export function WardList({ rows, now }: { rows: readonly WardRow[]; now: number }) {
  return (
    <>
      <ColumnHeads className={cx("hidden", COLUMNS)}>
        <span>Patient</span>
        {MEASURES.map((measure) => (
          <span key={measure} className="px-2">
            {MEASURE_INFO[measure].shortLabel}{" "}
            <span className="font-normal tracking-normal normal-case">
              {MEASURE_INFO[measure].unit}
            </span>
          </span>
        ))}
      </ColumnHeads>
      <Rows>
        {rows.map((row) => (
          <WardRowItem key={row.patient.id} row={row} now={now} />
        ))}
      </Rows>
    </>
  );
}

function WardRowItem({ row, now }: { row: WardRow; now: number }) {
  const { patient, entry, status } = row;
  const latest = entry?.latest;

  return (
    <Row
      status={status}
      className={cx(
        "grid grid-cols-[1fr_1.4fr_1fr_1fr] gap-x-1 gap-y-2 @3xl:items-center @3xl:py-2",
        COLUMNS,
      )}
    >
      <div className="col-span-4 flex min-w-0 items-center gap-2.5 @3xl:col-span-1">
        <StatusIcon status={status} />
        <span className="sr-only">{STATUS_LABEL[status]}</span>
        <div className="min-w-0 flex-1">
          <Button
            data-variant="link"
            render={<Link to="/patients/$patientId" params={{ patientId: patient.id }} />}
            className="font-semibold after:absolute after:inset-0"
          >
            {fullName(patient)}
          </Button>
          <p className="truncate text-xs text-ink-2">
            {ageInYears(patient.dateOfBirth)}y
            {patient.primaryCondition && ` · ${patient.primaryCondition}`}
          </p>
        </div>
        {latest && (
          <span className="shrink-0 text-xs text-ink-2 @3xl:hidden">
            {relativeTime(latest.recordedAt, now)}
          </span>
        )}
      </div>

      {MEASURES.map((measure) => {
        const measureStatus = classifyMeasure(measure, latest);
        const flagged = measureStatus === "concerning" || measureStatus === "critical";
        return (
          <p
            key={measure}
            className={cx(
              "min-w-0 rounded-md px-1.5 py-1 @3xl:flex @3xl:items-center @3xl:gap-2 @3xl:px-2",
              measureStatus === "critical" && "wash-critical",
              measureStatus === "concerning" && "wash-concerning",
            )}
          >
            <span className="block text-[0.6875rem] text-ink-2 @3xl:sr-only">
              {MEASURE_INFO[measure].shortLabel}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="font-semibold tabular-nums">{formatMeasure(measure, latest)}</span>
              {flagged && (
                <>
                  <StatusIcon status={measureStatus} className="size-3.5" />
                  <span className="sr-only">{measureStatus}</span>
                </>
              )}
            </span>
            <Sparkline
              values={trendValues(entry?.trend, SPARK_KEY[measure])}
              className={cx("ms-auto w-12 @5xl:w-16", TRENDS)}
            />
          </p>
        );
      })}

      <ChevronRight className="hidden size-4 text-ink-2 @3xl:block" />
    </Row>
  );
}
