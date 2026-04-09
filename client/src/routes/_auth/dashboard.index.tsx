import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useMemo, useCallback } from "react";
import { z } from "zod/v4";

import { patientsQueryOptions } from "@/api/queries/patients";
import type { SortMode } from "@/components/dashboard/PatientSortToggle";
import { PatientVitalsTable } from "@/components/dashboard/PatientVitalsTable";
import { RecentAlertsPanel } from "@/components/dashboard/RecentAlertsPanel";
import { SectionCards } from "@/components/dashboard/SectionCards";
import { useAllLatestVitals } from "@/hooks/use-all-latest-vitals";
import { SEVERITY_ORDER, getSeverityScore } from "@/lib/patient-severity";
import type { SeverityFilter } from "@/lib/patient-severity";
import { formatRelativeTime } from "@/lib/vitals-format";

const dashboardSearchSchema = z.object({
  filter: z.enum(["critical", "concerning"]).optional(),
  search: z.string().optional(),
});

export const Route = createFileRoute("/_auth/dashboard/")({
  validateSearch: dashboardSearchSchema,
  component: DashboardPage,
});

function DashboardPage() {
  const navigate = useNavigate({ from: Route.fullPath });
  const { filter, search: searchParam } = Route.useSearch();
  const { data: patients, isLoading } = useQuery(patientsQueryOptions);
  const [sortBy, setSortBy] = useState<SortMode>("severity");

  const patientIds = useMemo(() => (patients ?? []).map((p) => p.id), [patients]);
  const latestVitals = useAllLatestVitals(patientIds);

  const setFilter = useCallback(
    (f: SeverityFilter | undefined) => navigate({ search: (prev) => ({ ...prev, filter: f }) }),
    [navigate]
  );

  const setSearch = useCallback(
    (s: string) => navigate({ search: (prev) => ({ ...prev, search: s || undefined }) }),
    [navigate]
  );

  const sortedPatients = useMemo(() => {
    if (!patients) return [];
    if (sortBy === "alphabetical") {
      return [...patients].sort((a, b) => {
        const cmp = a.lastName.localeCompare(b.lastName);
        return cmp !== 0 ? cmp : a.firstName.localeCompare(b.firstName);
      });
    }
    return [...patients].sort((a, b) => {
      const latestA = latestVitals.get(a.id) ?? null;
      const latestB = latestVitals.get(b.id) ?? null;
      const diff = getSeverityScore(latestB) - getSeverityScore(latestA);
      if (diff !== 0) return diff;
      return (latestB?.recordedAt ?? "").localeCompare(latestA?.recordedAt ?? "");
    });
  }, [patients, sortBy, latestVitals]);

  const filteredPatients = useMemo(() => {
    if (!filter) return sortedPatients;
    return sortedPatients.filter(
      (p) => getSeverityScore(latestVitals.get(p.id) ?? null) === SEVERITY_ORDER[filter]
    );
  }, [sortedPatients, filter, latestVitals]);

  const stats = useMemo(() => {
    let critical = 0,
      concerning = 0,
      normal = 0;
    for (const id of patientIds) {
      const score = getSeverityScore(latestVitals.get(id) ?? null);
      if (score === SEVERITY_ORDER.critical) critical++;
      else if (score === SEVERITY_ORDER.concerning) concerning++;
      else if (score === SEVERITY_ORDER.normal) normal++;
    }
    return { total: patientIds.length, critical, concerning, normal };
  }, [patientIds, latestVitals]);

  const lastSyncedAt = useMemo(() => {
    let max = "";
    for (const vital of latestVitals.values()) {
      if (vital?.recordedAt && vital.recordedAt > max) max = vital.recordedAt;
    }
    return max || null;
  }, [latestVitals]);

  const statusSummary = useMemo(() => {
    if (isLoading || patientIds.length === 0) return null;
    if (stats.critical > 0) {
      return `${stats.critical} patient${stats.critical !== 1 ? "s" : ""} need${stats.critical === 1 ? "s" : ""} attention`;
    }
    if (stats.concerning > 0) {
      return `${stats.concerning} patient${stats.concerning !== 1 ? "s" : ""} worth reviewing`;
    }
    return `All ${stats.total} patients stable`;
  }, [stats, isLoading, patientIds.length]);

  const handlePatientClick = useCallback(
    (id: number) =>
      navigate({
        to: "/dashboard/patient/$patientId",
        params: { patientId: String(id) },
        search: { filter, search: searchParam || undefined },
      }),
    [navigate, filter, searchParam]
  );

  return (
    <div className="flex flex-col gap-5 lg:gap-7">
      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Dashboard
          </h1>
          {statusSummary && (
            <p className="text-sm text-muted-foreground">
              {statusSummary}
              {lastSyncedAt && (
                <span className="text-muted-foreground/65">
                  {" · "}
                  {formatRelativeTime(lastSyncedAt)}
                </span>
              )}
            </p>
          )}
        </div>
        <SectionCards
          stats={stats}
          isLoading={isLoading}
          activeFilter={filter}
          onFilterChange={setFilter}
        />
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PatientVitalsTable
            patients={filteredPatients}
            isLoading={isLoading}
            sortBy={sortBy}
            onSortChange={setSortBy}
            onPatientClick={handlePatientClick}
            searchValue={searchParam ?? ""}
            onSearchChange={setSearch}
            severityFilter={filter}
            onClearSeverityFilter={() => setFilter(undefined)}
          />
        </div>
        <div className="lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)] lg:self-start">
          <RecentAlertsPanel />
        </div>
      </div>
    </div>
  );
}
