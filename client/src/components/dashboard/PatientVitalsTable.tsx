import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Search, Users, X } from "lucide-react";
import { memo, useMemo, useRef } from "react";

import type { PatientListItem } from "@/api/queries/patients";
import { vitalsKeys, fetchLatestVital } from "@/api/queries/vitals";
import { PatientSortToggle, type SortMode } from "@/components/dashboard/PatientSortToggle";
import { Skeleton } from "@/components/ui/skeleton";
import type { SeverityFilter } from "@/lib/patient-severity";
import {
  evaluateHeartRate,
  evaluateBPSystolic,
  evaluateSpO2,
  evaluateTemperature,
  worstOfFour,
  type ThresholdResult,
} from "@/lib/thresholds";
import { cn } from "@/lib/utils";
import { formatVitalParts, formatBPParts, formatRelativeTime } from "@/lib/vitals-format";

interface PatientVitalsTableProps {
  patients: PatientListItem[];
  isLoading: boolean;
  sortBy: SortMode;
  onSortChange: (sort: SortMode) => void;
  onPatientClick: (id: number) => void;
  searchValue: string;
  onSearchChange: (value: string) => void;
  severityFilter: SeverityFilter | undefined;
  onClearSeverityFilter: () => void;
}

const LEVEL_ROW_BG: Record<string, string> = {
  critical: "bg-gradient-to-l from-red-500/8 to-transparent to-60% hover:from-red-500/12",
  concerning: "bg-gradient-to-l from-amber-500/8 to-transparent to-60% hover:from-amber-500/12",
  normal: "hover:bg-muted/30",
  unknown: "hover:bg-muted/30",
};

function VitalDisplay({
  label,
  num,
  unit,
  result,
  isLoading,
}: {
  label: string;
  num: string;
  unit: string;
  result: ThresholdResult;
  isLoading: boolean;
}) {
  const valueClass =
    result.level === "unknown" ? "text-muted-foreground/60" : result.valueTextClass;

  return (
    <div className="flex items-baseline gap-1">
      <span className="mr-0.5 text-[9px] font-medium tracking-widest text-muted-foreground uppercase select-none">
        {label}
      </span>
      {isLoading ? (
        <Skeleton className="h-3.5 w-10" />
      ) : (
        <>
          <span className={cn("font-mono text-sm font-semibold tabular-nums", valueClass)}>
            {num}
          </span>
          {unit && <span className="text-[10px] text-muted-foreground/70">{unit}</span>}
        </>
      )}
    </div>
  );
}

const STALE_MS = 30 * 60 * 1000;
const SKELETON_COUNT = 6;

const PatientRow = memo(function PatientRow({
  patient,
  onPatientClick,
}: {
  patient: PatientListItem;
  onPatientClick: (id: number) => void;
}) {
  const {
    data: latest,
    isLoading,
    isError,
  } = useQuery({
    queryKey: vitalsKeys.latest(patient.id),
    queryFn: () => fetchLatestVital(patient.id),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const hrResult = evaluateHeartRate(latest?.heartRate ?? null);
  const bpResult = evaluateBPSystolic(latest?.bpSystolic ?? null);
  const spo2Result = evaluateSpO2(latest?.spo2 ?? null);
  const tempResult = evaluateTemperature(latest?.temperature ?? null);
  const worst = worstOfFour([hrResult, bpResult, spo2Result, tempResult]);

  const isStale = latest?.recordedAt
    ? Date.now() - new Date(latest.recordedAt).getTime() > STALE_MS
    : false;

  const hrParts = formatVitalParts("heartRate", latest?.heartRate ?? null);
  const bpParts = formatBPParts(latest?.bpSystolic ?? null, latest?.bpDiastolic ?? null);
  const spo2Parts = formatVitalParts("spo2", latest?.spo2 ?? null);
  const tempParts = formatVitalParts("temperature", latest?.temperature ?? null);

  return (
    <div
      className={cn(
        "group @container cursor-pointer px-4 py-3 sm:px-5 sm:py-3.5",
        "border-b border-border/35 last:border-0",
        "transition-colors duration-150",
        "outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-inset",
        LEVEL_ROW_BG[worst.level] ?? ""
      )}
      onClick={() => onPatientClick(patient.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onPatientClick(patient.id);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`${patient.firstName} ${patient.lastName}, status: ${worst.level}. Click to view details.`}
    >
      {/* Identity row */}
      <div className="mb-2 flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="truncate text-sm leading-none font-medium text-foreground">
            {patient.firstName} {patient.lastName}
          </span>
          {patient.primaryCondition && (
            <span className="hidden truncate text-[11px] leading-none text-muted-foreground/75 sm:block">
              {patient.primaryCondition}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!isLoading && isError && (
            <span className="text-[10px] text-amber-500/60">unavailable</span>
          )}
          {!isLoading && !isError && latest?.recordedAt && (
            <span
              className={cn(
                "font-mono text-[10px] tabular-nums",
                isStale ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground/65"
              )}
            >
              {formatRelativeTime(latest.recordedAt)}
            </span>
          )}
          <ArrowRight
            className="h-3.5 w-3.5 text-muted-foreground/30 transition-colors duration-150 group-hover:text-muted-foreground/70"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Vitals row — 2×2 grid on narrow containers, single row flex when wide enough */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 @[402px]:flex @[402px]:flex-wrap @[402px]:items-baseline @[402px]:gap-y-1">
        <VitalDisplay
          label="HR"
          num={hrParts.num}
          unit={hrParts.unit}
          result={hrResult}
          isLoading={isLoading}
        />
        <VitalDisplay
          label="BP"
          num={bpParts.num}
          unit={bpParts.unit}
          result={bpResult}
          isLoading={isLoading}
        />
        <VitalDisplay
          label="SpO₂"
          num={spo2Parts.num}
          unit={spo2Parts.unit}
          result={spo2Result}
          isLoading={isLoading}
        />
        <VitalDisplay
          label="Temp"
          num={tempParts.num}
          unit={tempParts.unit}
          result={tempResult}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
});

export function PatientVitalsTable({
  patients,
  isLoading,
  sortBy,
  onSortChange,
  onPatientClick,
  searchValue,
  onSearchChange,
  severityFilter,
  onClearSeverityFilter,
}: PatientVitalsTableProps) {
  const searchRef = useRef<HTMLInputElement>(null);

  const visiblePatients = useMemo(() => {
    if (!searchValue) return patients;
    const q = searchValue.toLowerCase();
    return patients.filter(
      (p) =>
        p.firstName.toLowerCase().includes(q) ||
        p.lastName.toLowerCase().includes(q) ||
        (p.primaryCondition?.toLowerCase().includes(q) ?? false)
    );
  }, [patients, searchValue]);

  const showOriginalEmpty = !isLoading && patients.length === 0 && !searchValue && !severityFilter;
  const showFilterEmpty = !isLoading && patients.length === 0 && !!severityFilter;
  const showSearchEmpty = !isLoading && patients.length > 0 && visiblePatients.length === 0;

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      {/* Controls */}
      <div className="flex shrink-0 flex-col gap-2 border-b border-border/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-5">
        <div className="relative flex min-w-0 flex-1 items-center sm:max-w-[220px]">
          <Search
            className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground/60"
            aria-hidden="true"
          />
          <input
            ref={searchRef}
            type="text"
            placeholder="Search patients…"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-7 w-full rounded-full border border-border/60 bg-muted/30 pr-7 pl-8 text-sm transition-colors placeholder:text-muted-foreground/60 focus:ring-2 focus:ring-ring/40 focus:outline-none"
            aria-label="Search patients by name or condition"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => {
                onSearchChange("");
                searchRef.current?.focus();
              }}
              className="absolute right-2 rounded text-muted-foreground/65 transition-colors hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {severityFilter && (
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
                severityFilter === "critical"
                  ? "bg-red-500/8 text-red-600 dark:text-red-400"
                  : "bg-amber-500/8 text-amber-600 dark:text-amber-400"
              )}
            >
              {severityFilter === "critical" ? "Critical only" : "Concerning only"}
              <button
                type="button"
                onClick={onClearSeverityFilter}
                className="rounded transition-opacity hover:opacity-60 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                aria-label="Clear severity filter"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          )}
          <PatientSortToggle sortBy={sortBy} onSortChange={onSortChange} />
        </div>
      </div>

      {/* Patient list */}
      <div aria-label="Patient list">
        {isLoading ? (
          <>
            {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
              <div
                key={i}
                className="border-b border-border/35 px-4 py-3 last:border-0 sm:px-5 sm:py-3.5"
              >
                <div className="mb-2 flex items-center gap-2.5">
                  <Skeleton className="h-1.5 w-1.5 shrink-0 rounded-full" />
                  <Skeleton className="h-3.5 w-32" />
                </div>
                <div className="flex items-baseline gap-5">
                  <Skeleton className="h-3.5 w-12" />
                  <Skeleton className="h-3.5 w-16" />
                  <Skeleton className="h-3.5 w-12" />
                  <Skeleton className="h-3.5 w-14" />
                </div>
              </div>
            ))}
          </>
        ) : showOriginalEmpty ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-20 text-center">
            <Users className="h-7 w-7 text-muted-foreground/35" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">No patients assigned</p>
              <p className="mx-auto max-w-[26ch] text-xs leading-relaxed text-muted-foreground/75">
                Patients will appear here once added to your monitoring panel.
              </p>
            </div>
          </div>
        ) : showFilterEmpty ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <p className="text-sm font-medium text-muted-foreground">
              No {severityFilter} patients right now
            </p>
            <button
              type="button"
              onClick={onClearSeverityFilter}
              className="text-xs text-muted-foreground/75 underline underline-offset-2 transition-colors hover:text-muted-foreground"
            >
              Show all patients
            </button>
          </div>
        ) : showSearchEmpty ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <Search className="h-6 w-6 text-muted-foreground/35" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">
                No patients match &ldquo;{searchValue}&rdquo;
              </p>
              <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground/75">
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="underline underline-offset-2 transition-colors hover:text-muted-foreground"
                >
                  Clear search
                </button>
                {severityFilter && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={onClearSeverityFilter}
                      className="underline underline-offset-2 transition-colors hover:text-muted-foreground"
                    >
                      Show all patients
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            {visiblePatients.map((patient) => (
              <PatientRow key={patient.id} patient={patient} onPatientClick={onPatientClick} />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
