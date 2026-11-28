import {
  ageInYears,
  classifyMeasure,
  formatMeasure,
  fullName,
  isClinicalObservation,
  MEASURE_INFO,
  MEASURES,
} from "@openpulse/shared";
import type { Measure, VitalKey, VitalReading } from "@openpulse/shared";
import { noop, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";
import { Input, InputClear, InputGroup } from "@ui-sdk/react/input";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { ChevronRight, Search, SearchX, Users, X } from "lucide-react";
import { useState } from "react";

import { EventsFeed } from "@/components/events-feed.tsx";
import { EmptyState, ErrorNote, PageHeader, Skeleton } from "@/components/page.tsx";
import { Sparkline } from "@/components/sparkline.tsx";
import { StatusChip, StatusIcon } from "@/components/status.tsx";
import { errorMessage } from "@/lib/api.ts";
import { cx, relativeTime } from "@/lib/format.ts";
import { eventsQuery, patientsQuery, wardQuery } from "@/lib/queries.ts";
import { useNow } from "@/lib/use-now.ts";
import { arrangeWard, countByStatus, wardRows, wardSummary } from "@/lib/ward.ts";
import type { WardFilter, WardRow, WardSort } from "@/lib/ward.ts";

interface WardSearch {
  status?: WardFilter;
  q?: string;
  sort?: "name";
}

const FILTERS: readonly WardFilter[] = ["critical", "concerning", "normal"];
const SORTS: Array<{ value: WardSort; label: string }> = [
  { value: "severity", label: "Most urgent first" },
  { value: "name", label: "Name" },
];
// Shared by the header and every row, so the columns line up. Trends need the width of xl.
const COLUMNS =
  "lg:grid-cols-[minmax(11rem,1fr)_repeat(4,5.75rem)_1.5rem] xl:grid-cols-[minmax(11rem,1fr)_repeat(4,10.25rem)_1.5rem]";

const SPARK_KEY: Record<Measure, VitalKey> = {
  heartRate: "heartRate",
  bloodPressure: "bpSystolic",
  spo2: "spo2",
  temperature: "temperature",
};

export const Route = createFileRoute("/_clinician/dashboard")({
  validateSearch: (search): WardSearch => {
    const status = FILTERS.find((filter) => filter === search.status);
    return {
      ...(status && { status }),
      ...(typeof search.q === "string" && search.q && { q: search.q }),
      ...(search.sort === "name" && { sort: "name" as const }),
    };
  },
  loader: ({ context }) => {
    void context.queryClient.query(patientsQuery).catch(noop);
    void context.queryClient.query(wardQuery).catch(noop);
  },
  head: () => ({ meta: [{ title: "Ward · openpulse" }] }),
  component: WardPage,
});

function WardPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const now = useNow();
  const patients = useQuery(patientsQuery);
  const ward = useQuery(wardQuery);
  const events = useQuery(eventsQuery);

  // Kept in state as well as the URL, so the controls answer before the navigation settles.
  const [filter, setFilter] = useState<WardFilter | "all">(search.status ?? "all");
  const [query, setQuery] = useState(search.q ?? "");
  const [sort, setSort] = useState<WardSort>(search.sort ?? "severity");

  const update = (next: { filter?: WardFilter | "all"; query?: string; sort?: WardSort }) => {
    const merged = { filter, query, sort, ...next };
    setFilter(merged.filter);
    setQuery(merged.query);
    setSort(merged.sort);
    void navigate({
      replace: true,
      search: {
        ...(merged.filter !== "all" && { status: merged.filter }),
        ...(merged.query && { q: merged.query }),
        ...(merged.sort === "name" && { sort: "name" as const }),
      },
    });
  };

  const loading = patients.isPending || ward.isPending;
  const failure = patients.error ?? ward.error;
  const rows = wardRows(patients.data ?? [], ward.data ?? []);
  const counts = countByStatus(rows);
  const visible = arrangeWard(rows, {
    filter: filter === "all" ? undefined : filter,
    query,
    sort,
  });
  const lastReading = rows.reduce<string | null>((latest, row) => {
    const at = row.entry?.latest?.recordedAt;
    return at && (!latest || at > latest) ? at : latest;
  }, null);

  return (
    <>
      <PageHeader
        title="Ward"
        description={
          loading ? (
            "Loading patients…"
          ) : (
            <>
              {wardSummary(counts)}
              {lastReading && <> · last reading {relativeTime(lastReading, now)}</>}
            </>
          )
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3 lg:grid lg:grid-cols-[auto_minmax(8rem,1fr)_auto]">
        <SegmentedControl
          aria-label="Filter by status"
          className="max-sm:w-full max-sm:*:data-[slot=segmented-control-item]:flex-1"
          value={filter}
          onValueChange={(value) => update({ filter: value ?? "all" })}
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="all">All {rows.length}</SegmentedControlItem>
          <SegmentedControlItem value="critical">Critical {counts.critical}</SegmentedControlItem>
          <SegmentedControlItem value="concerning">
            Concerning {counts.concerning}
          </SegmentedControlItem>
          <SegmentedControlItem value="normal">Normal {counts.normal}</SegmentedControlItem>
        </SegmentedControl>

        <InputGroup className="w-full sm:ms-auto sm:w-64 lg:w-full lg:max-w-64 lg:justify-self-end">
          <Search className="size-4 text-ink-2" />
          <Input
            type="search"
            aria-label="Search patients"
            placeholder="Name or condition"
            value={query}
            onValueChange={(value) => update({ query: value })}
          />
          <InputClear aria-label="Clear search">
            <X />
          </InputClear>
        </InputGroup>

        <Select
          items={SORTS}
          value={sort}
          onValueChange={(value) => update({ sort: value === "name" ? "name" : "severity" })}
        >
          <SelectTrigger aria-label="Sort patients" className="w-full sm:w-44 lg:w-40 xl:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORTS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
                <SelectItemIndicator />
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {failure && <ErrorNote>{errorMessage(failure)}</ErrorNote>}

      <div className="grid items-start gap-4 2xl:grid-cols-[1fr_20rem]">
        <section aria-label="Patients" className="overflow-hidden card">
          <div
            aria-hidden="true"
            className={cx("hidden gap-3 border-b border-line px-4 py-2.5 eyebrow lg:grid", COLUMNS)}
          >
            <span>Patient</span>
            {MEASURES.map((measure) => (
              <span key={measure} className="px-2">
                {MEASURE_INFO[measure].shortLabel}{" "}
                <span className="font-normal tracking-normal normal-case">
                  {MEASURE_INFO[measure].unit}
                </span>
              </span>
            ))}
          </div>

          {loading ? (
            <div className="flex flex-col gap-3 p-4">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-12" />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <EmptyState icon={Users} title="No patients yet">
              Add a patient from the Patients page and their readings appear here.
            </EmptyState>
          ) : visible.length === 0 ? (
            <EmptyState icon={SearchX} title="No patients match">
              <Button data-variant="link" onClick={() => update({ filter: "all", query: "" })}>
                Show all patients
              </Button>
            </EmptyState>
          ) : (
            <ul>
              {visible.map((row) => (
                <WardRowItem key={row.patient.id} row={row} now={now} />
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="events-heading"
          className="overflow-hidden card xl:sticky xl:top-8"
        >
          <h2 id="events-heading" className="border-b border-line px-4 py-3 font-semibold">
            Events
          </h2>
          <div className="max-h-[32rem] overflow-y-auto">
            {events.error ? (
              <p role="alert" className="p-4 text-sm">
                {errorMessage(events.error)}
              </p>
            ) : (
              <EventsFeed
                label="Ward events"
                events={(events.data ?? []).filter(isClinicalObservation)}
              />
            )}
          </div>
        </section>
      </div>
    </>
  );
}

function trendValues(trend: readonly VitalReading[] | undefined, key: VitalKey): number[] {
  return (trend ?? []).map((reading) => reading[key]).filter((value) => value !== null);
}

function WardRowItem({ row, now }: { row: WardRow; now: number }) {
  const { patient, entry, status } = row;
  const latest = entry?.latest;

  return (
    <li
      data-status={status}
      className={cx(
        "relative grid grid-cols-2 gap-x-3 gap-y-2 border-b border-line px-4 py-3 last:border-0 hover:bg-sunken/60 lg:items-center",
        COLUMNS,
      )}
    >
      <div className="col-span-2 flex min-w-0 items-start gap-2.5 lg:col-span-1">
        <StatusIcon status={status} className="mt-1" />
        <div className="min-w-0">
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
          <p className="mt-1 flex items-center gap-2 text-xs text-ink-2 lg:hidden">
            <StatusChip status={status} />
            {latest && relativeTime(latest.recordedAt, now)}
          </p>
        </div>
      </div>

      {MEASURES.map((measure) => {
        const measureStatus = classifyMeasure(measure, latest);
        const flagged = measureStatus === "concerning" || measureStatus === "critical";
        return (
          <p
            key={measure}
            className={cx(
              "flex items-end justify-between gap-2 rounded-md px-2 py-1 lg:items-center lg:justify-start",
              measureStatus === "critical" && "wash-critical",
              measureStatus === "concerning" && "wash-concerning",
            )}
          >
            <span className="flex flex-col lg:w-19 lg:shrink-0">
              <span className="text-[0.6875rem] text-ink-2 lg:sr-only">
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
            </span>
            <Sparkline
              values={trendValues(entry?.trend, SPARK_KEY[measure])}
              className="mb-0.5 w-11 sm:w-16 lg:mb-0 lg:hidden xl:block"
            />
          </p>
        );
      })}

      <ChevronRight className="hidden size-4 text-ink-2 lg:block" />
    </li>
  );
}
