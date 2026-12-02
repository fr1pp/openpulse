import { ageInYears, formatMeasure, fullName, MEASURE_INFO, MEASURES } from "@openpulse/shared";
import type { Patient, Status } from "@openpulse/shared";
import { Link } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";
import { ArrowRight } from "lucide-react";
import { Fragment } from "react";
import type { ReactNode } from "react";

import { cx } from "@/lib/format.ts";
import { calmSummary, concernLength, concernSummary } from "@/lib/triage.ts";
import { wardTiers } from "@/lib/ward.ts";
import type { WardRow } from "@/lib/ward.ts";

import { Section } from "../ui/page.tsx";
import {
  STATUS_FILL,
  STATUS_LABEL,
  StatusChip,
  StatusGlyph,
  StatusIcon,
} from "../vitals/status.tsx";
import { TrendChart } from "../vitals/trend-chart.tsx";

const TIER_TITLE: Record<Status, string> = {
  critical: "Needs you now",
  concerning: "Keep an eye on",
  normal: "Stable",
  unknown: "No readings yet",
};

// The ward as a queue. How much room a patient gets follows how urgently they need someone:
// a wide card with a large chart, then a smaller card, then a single line.
export function WardBoard({ rows, now }: { rows: readonly WardRow[]; now: number }) {
  const tiers = wardTiers(rows);
  const tier = (status: Status, list: (rows: readonly WardRow[]) => ReactNode) =>
    tiers[status].length > 0 && (
      <Section title={TIER_TITLE[status]} icon={<StatusIcon status={status} />}>
        {list(tiers[status])}
      </Section>
    );

  return (
    <div className="grid gap-9">
      {tier("critical", (critical) => (
        <ul className="grid gap-5">
          {critical.map((row) => (
            <PatientCard key={row.patient.id} row={row} now={now} lead />
          ))}
        </ul>
      ))}
      {tier("concerning", (concerning) => (
        <ul className="grid gap-5 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {concerning.map((row) => (
            <PatientCard key={row.patient.id} row={row} now={now} />
          ))}
        </ul>
      ))}
      {(["normal", "unknown"] as const).map((status) => (
        <Fragment key={status}>
          {tier(status, (quiet) => (
            <ul className="overflow-hidden box">
              {quiet.map((row) => (
                <PatientLine key={row.patient.id} row={row} now={now} />
              ))}
            </ul>
          ))}
        </Fragment>
      ))}
    </div>
  );
}

// The patient's name as the link for the whole card or line it sits in.
function PatientLink({ patient, className }: { patient: Patient; className?: string }) {
  return (
    <Button
      data-variant="link"
      render={<Link to="/patients/$patientId" params={{ patientId: patient.id }} />}
      className={cx("font-extrabold after:absolute after:inset-0", className)}
    >
      {fullName(patient)}
    </Button>
  );
}

function about(patient: Patient): string {
  return `${ageInYears(patient.dateOfBirth)}y${patient.primaryCondition ? ` · ${patient.primaryCondition}` : ""}`;
}

function PatientCard({ row, now, lead = false }: { row: WardRow; now: number; lead?: boolean }) {
  const { patient, entry, status } = row;
  const [main, ...others] = row.concerns;
  const summary = main && concernSummary(main, now);
  const latest = entry?.latest;
  const inRange = MEASURES.filter((measure) => row.levels[measure] === "normal");

  return (
    <li
      data-status={status}
      className="@container relative flex pressable flex-col overflow-hidden box"
    >
      <header
        className={cx(
          "flex items-center gap-3 border-b-2 border-edge px-inset py-2.5",
          STATUS_FILL[status],
        )}
      >
        <StatusGlyph status={status} className={lead ? "size-6" : "size-5"} />
        <div className="min-w-0 flex-1">
          <h3 className={lead ? "text-xl" : "text-lg"}>
            <PatientLink patient={patient} />
          </h3>
          <p className="truncate text-xs font-bold">
            <span className="sr-only">{STATUS_LABEL[status]} · </span>
            {about(patient)}
          </p>
        </div>
        <ArrowRight aria-hidden="true" className="size-5 shrink-0" />
      </header>

      {main && summary && (
        <div
          className={cx(
            "flex flex-1 flex-col gap-4 p-inset",
            lead &&
              "@3xl:grid @3xl:grid-cols-[17rem_minmax(0,1fr)] @3xl:grid-rows-[auto_1fr] @3xl:gap-x-8",
          )}
        >
          <div>
            <p className="eyebrow">{MEASURE_INFO[main.measure].label}</p>
            <p
              className={cx(
                "mt-1 leading-none font-extrabold tracking-tight tabular-nums",
                lead ? "text-6xl" : "text-4xl",
              )}
            >
              {formatMeasure(main.measure, latest)}
              <span className="ms-1.5 text-base font-bold tracking-normal">
                {MEASURE_INFO[main.measure].unit}
              </span>
            </p>
            <p className="mt-2 font-bold text-pretty">{summary.headline}</p>
            {summary.detail && <p className="text-sm text-ink-2">{summary.detail}</p>}
          </div>

          <div className={cx(lead && "@3xl:col-start-2 @3xl:row-span-2 @3xl:row-start-1")}>
            <TrendChart
              vital={main.key}
              readings={entry?.trend ?? []}
              height={lead ? 230 : 130}
              concern={main}
              labels={lead}
            />
          </div>

          <div className="mt-auto grid gap-1.5 border-t-2 border-edge pt-3 text-sm @3xl:mt-0 @3xl:self-start">
            {others.map((concern) => (
              <p key={concern.measure} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <StatusChip
                  status={concern.level}
                  label={`${MEASURE_INFO[concern.measure].shortLabel} ${formatMeasure(concern.measure, latest)}`}
                />
                {concernLength(concern, now)}
              </p>
            ))}
            {inRange.length > 0 && (
              <p className="text-ink-2">
                In range:{" "}
                {inRange
                  .map(
                    (measure) =>
                      `${MEASURE_INFO[measure].shortLabel} ${formatMeasure(measure, latest)}`,
                  )
                  .join(" · ")}
              </p>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

function PatientLine({ row, now }: { row: WardRow; now: number }) {
  const { patient, entry, status } = row;
  const latest = entry?.latest;

  return (
    <li
      data-status={status}
      className="row relative grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 py-2.5 hover:bg-sunken @3xl:grid-cols-[auto_minmax(0,1.5fr)_repeat(4,4.5rem)_minmax(0,1.2fr)] @3xl:gap-x-4"
    >
      <StatusIcon status={status} />
      <div className="min-w-0">
        <PatientLink patient={patient} />
        <span className="sr-only"> · {STATUS_LABEL[status]}</span>
        <p className="truncate text-xs text-ink-2">{about(patient)}</p>
      </div>
      <div className="col-start-2 flex flex-wrap gap-x-5 @3xl:contents">
        {MEASURES.map((measure) => (
          <p key={measure}>
            <span className="block eyebrow text-ink-2">{MEASURE_INFO[measure].shortLabel}</span>
            <span className="font-extrabold tabular-nums">{formatMeasure(measure, latest)}</span>
          </p>
        ))}
      </div>
      <p className="col-start-2 text-sm text-ink-2 @3xl:col-start-auto @3xl:text-end">
        {latest ? calmSummary(entry?.trend ?? [], now) : "Waiting for a first reading"}
      </p>
    </li>
  );
}
