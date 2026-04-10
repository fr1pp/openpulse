import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo } from "react";

import { patientsQueryOptions } from "@/api/queries/patients";
import { useAllLatestVitals } from "@/hooks/use-all-latest-vitals";
import { SEVERITY_ORDER, getSeverityScore } from "@/lib/patient-severity";
import { cn } from "@/lib/utils";

interface PatientNavBarProps {
  currentId: number;
}

export function PatientNavBar({ currentId }: PatientNavBarProps) {
  const navigate = useNavigate();
  // Read filter/search from the patient detail route's URL params.
  // These are passed through when navigating from the dashboard.
  const { filter, search: searchParam } = useSearch({
    from: "/_auth/dashboard/patient/$patientId",
  });

  const { data: patients } = useQuery(patientsQueryOptions);
  const patientIds = useMemo(() => (patients ?? []).map((p) => p.id), [patients]);
  const latestVitals = useAllLatestVitals(patientIds);

  // Re-derive the same sorted+filtered list as the dashboard overview.
  // TanStack Query has this data cached, so no extra requests are made.
  const orderedPatients = useMemo(() => {
    if (!patients) return [];

    // Severity sort (same logic as dashboard.index.tsx)
    let sorted = [...patients].sort((a, b) => {
      const diff =
        getSeverityScore(latestVitals.get(b.id) ?? null) -
        getSeverityScore(latestVitals.get(a.id) ?? null);
      if (diff !== 0) return diff;
      return (latestVitals.get(b.id)?.recordedAt ?? "").localeCompare(
        latestVitals.get(a.id)?.recordedAt ?? ""
      );
    });

    // Severity filter
    if (filter) {
      sorted = sorted.filter(
        (p) => getSeverityScore(latestVitals.get(p.id) ?? null) === SEVERITY_ORDER[filter]
      );
    }

    // Name/condition search filter (same logic as patientGlobalFilter)
    if (searchParam) {
      const q = searchParam.toLowerCase();
      sorted = sorted.filter(
        (p) =>
          p.firstName.toLowerCase().includes(q) ||
          p.lastName.toLowerCase().includes(q) ||
          (p.primaryCondition?.toLowerCase().includes(q) ?? false)
      );
    }

    return sorted;
  }, [patients, latestVitals, filter, searchParam]);

  const currentIdx = orderedPatients.findIndex((p) => p.id === currentId);
  const prevPatient = currentIdx > 0 ? orderedPatients[currentIdx - 1] : null;
  const nextPatient =
    currentIdx >= 0 && currentIdx < orderedPatients.length - 1
      ? orderedPatients[currentIdx + 1]
      : null;

  // Don't render if we can't establish position or there's only one patient
  if (orderedPatients.length <= 1 || currentIdx < 0) return null;

  const position = currentIdx + 1;
  const total = orderedPatients.length;

  const positionLabel = filter
    ? `${position} of ${total} ${filter}`
    : searchParam
      ? `${position} of ${total} results`
      : `Patient ${position} of ${total}`;
  const mobilePositionLabel = `${position} of ${total}`;

  const goTo = (id: number) =>
    navigate({
      to: "/dashboard/patient/$patientId",
      params: { patientId: String(id) },
      search: { filter, search: searchParam || undefined },
    });

  return (
    <div className="absolute -mt-11 mb-1 flex items-center justify-between gap-3 self-end px-1 sm:gap-10">
      <button
        type="button"
        disabled={!prevPatient}
        onClick={() => prevPatient && goTo(prevPatient.id)}
        className={cn(
          "flex min-w-0 items-center gap-1 rounded py-1.5 text-sm transition-colors duration-150",
          "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
          prevPatient
            ? "cursor-pointer text-muted-foreground hover:text-foreground"
            : "cursor-default text-muted-foreground/40"
        )}
        aria-label={
          prevPatient
            ? `Previous: ${prevPatient.firstName} ${prevPatient.lastName}`
            : "No previous patient"
        }
      >
        <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        {prevPatient && (
          <span className="hidden max-w-[150px] truncate font-mono text-xs tabular-nums sm:inline">
            {prevPatient.lastName}, {prevPatient.firstName}
          </span>
        )}
      </button>

      <span className="shrink-0 font-mono text-xs text-muted-foreground/75 tabular-nums sm:hidden">
        {mobilePositionLabel}
      </span>
      <span className="hidden shrink-0 font-mono text-xs text-muted-foreground/75 tabular-nums sm:inline">
        {positionLabel}
      </span>

      <button
        type="button"
        disabled={!nextPatient}
        onClick={() => nextPatient && goTo(nextPatient.id)}
        className={cn(
          "flex min-w-0 items-center gap-1 rounded py-1.5 text-sm transition-colors duration-150",
          "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
          nextPatient
            ? "cursor-pointer text-muted-foreground hover:text-foreground"
            : "cursor-default text-muted-foreground/40"
        )}
        aria-label={
          nextPatient ? `Next: ${nextPatient.firstName} ${nextPatient.lastName}` : "No next patient"
        }
      >
        {nextPatient && (
          <span className="hidden max-w-[150px] truncate font-mono text-xs tabular-nums sm:inline">
            {nextPatient.lastName}, {nextPatient.firstName}
          </span>
        )}
        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
      </button>
    </div>
  );
}
