import type { PatientSimState } from "@openpulse/shared";
import {
  X,
  ChevronRight,
  HeartPulse,
  Thermometer as ThermometerIcon,
  Wind,
  TrendingUp,
  RotateCcw,
  Activity,
  Heart,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  useAvailableScenarios,
  useApplyScenario,
  useResetPatient,
} from "@/api/mutations/simulator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const scenarioMeta: Record<string, { icon: LucideIcon; color: string; bg: string }> = {
  bradycardia: {
    icon: HeartPulse,
    color: "text-rose-500 dark:text-rose-400",
    bg: "bg-rose-500/10 hover:bg-rose-500/20",
  },
  feverSpike: {
    icon: ThermometerIcon,
    color: "text-amber-500 dark:text-amber-400",
    bg: "bg-amber-500/10 hover:bg-amber-500/20",
  },
  desaturation: {
    icon: Wind,
    color: "text-sky-500 dark:text-sky-400",
    bg: "bg-sky-500/10 hover:bg-sky-500/20",
  },
  hypertensiveCrisis: {
    icon: TrendingUp,
    color: "text-red-500 dark:text-red-400",
    bg: "bg-red-500/10 hover:bg-red-500/20",
  },
};

const fallbackMeta = {
  icon: Activity,
  color: "text-muted-foreground",
  bg: "bg-muted/50 hover:bg-muted",
};

interface PatientCardProps {
  patient: PatientSimState;
  isExpanded: boolean;
  onToggle: () => void;
}

export function PatientCard({ patient, isExpanded, onToggle }: PatientCardProps) {
  const { data: scenarios } = useAvailableScenarios();
  const applyMutation = useApplyScenario();
  const resetMutation = useResetPatient();

  const v = patient.currentValues;
  const hasStatus = patient.isAnomaly || patient.activeScenario;

  return (
    <div
      className={cn(
        "rounded-lg border bg-card transition-all duration-150",
        isExpanded ? "border-border shadow-sm" : "border-border/60 hover:border-border/90"
      )}
    >
      {/* Card header */}
      <div
        role="button"
        tabIndex={0}
        className="w-full cursor-pointer rounded-lg px-4 py-3 text-left outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggle();
          }
        }}
      >
        {/* Name row */}
        <div className="mb-2.5 flex items-center gap-2">
          <ChevronRight
            className={cn(
              "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-200",
              isExpanded && "rotate-90"
            )}
          />
          <span className="flex-1 truncate text-sm font-medium">{patient.patientName}</span>
          {/* Inline status pills */}
          {hasStatus && (
            <div className="flex shrink-0 items-center gap-1.5">
              {patient.isAnomaly && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-1 dark:bg-red-500/15">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                  <span className="text-xs font-medium text-red-700 dark:text-red-300">
                    Anomaly
                  </span>
                </span>
              )}
              {patient.activeScenario && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-1 dark:bg-blue-500/15">
                  <span className="text-xs font-medium text-blue-700 dark:text-blue-300">
                    {patient.activeScenario.name}
                  </span>
                  <span className="font-mono text-[11px] text-blue-500 tabular-nums dark:text-blue-400">
                    {Math.ceil(patient.activeScenario.remainingMs / 1000)}s remaining
                  </span>
                  <button
                    type="button"
                    className="inline-flex min-h-[24px] min-w-[24px] items-center justify-center rounded-full p-1.5 text-blue-400 transition-colors hover:bg-blue-200 hover:text-blue-600 dark:hover:bg-blue-800/50 dark:hover:text-blue-200"
                    onClick={(e) => {
                      e.stopPropagation();
                      resetMutation.mutate(patient.patientId, {
                        onError: () => toast.error("Failed to cancel scenario"),
                      });
                    }}
                    aria-label={`Cancel ${patient.activeScenario.name}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Vitals row with icons */}
        <div className="ml-[22px] grid grid-cols-4 gap-x-3">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1">
              <Heart className="h-3.5 w-3.5 shrink-0 text-rose-400/70" />
              <span className="font-mono text-sm leading-none font-semibold tabular-nums">
                {Math.round(v.heartRate)}
              </span>
            </div>
            <div className="pl-[18px] text-[11px] text-muted-foreground">bpm</div>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1">
              <Activity className="h-3.5 w-3.5 shrink-0 text-violet-400/70" />
              <span className="font-mono text-sm leading-none font-semibold tabular-nums">
                {Math.round(v.bpSystolic)}/{Math.round(v.bpDiastolic)}
              </span>
            </div>
            <div className="pl-[18px] text-[11px] text-muted-foreground">mmHg</div>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1">
              <Wind className="h-3.5 w-3.5 shrink-0 text-sky-400/70" />
              <span className="font-mono text-sm leading-none font-semibold tabular-nums">
                {v.spo2.toFixed(1)}
              </span>
            </div>
            <div className="pl-[18px] text-[11px] text-muted-foreground">%SpO&#x2082;</div>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1">
              <ThermometerIcon className="h-3.5 w-3.5 shrink-0 text-amber-400/70" />
              <span className="font-mono text-sm leading-none font-semibold tabular-nums">
                {v.temperature.toFixed(1)}
              </span>
            </div>
            <div className="pl-[18px] text-[11px] text-muted-foreground">°C</div>
          </div>
        </div>
      </div>

      {/* Expandable scenario controls */}
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-200 ease-out",
          isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        <div className="overflow-hidden">
          <div className="border-t border-border/50 px-4 pt-3 pb-3">
            {/* Section header with inline reset */}
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                Scenarios
              </span>
              <button
                type="button"
                className="inline-flex cursor-pointer items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                title="Clear active scenario and restore baseline vitals"
                onClick={(e) => {
                  e.stopPropagation();
                  resetMutation.mutate(patient.patientId, {
                    onError: () => toast.error("Failed to reset patient"),
                  });
                }}
                disabled={resetMutation.isPending}
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>

            {/* Scenario icon tiles */}
            {scenarios && (
              <div className="grid grid-cols-4 gap-2">
                {scenarios.map((s) => {
                  const meta = scenarioMeta[s.id] ?? fallbackMeta;
                  const Icon = meta.icon;
                  return (
                    <Tooltip key={s.id}>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className={cn(
                            "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg px-2 py-3 transition-colors",
                            meta.bg,
                            applyMutation.isPending && "pointer-events-none opacity-50"
                          )}
                          onClick={(e) => {
                            e.stopPropagation();
                            applyMutation.mutate(
                              {
                                patientId: patient.patientId,
                                scenarioId: s.id,
                              },
                              {
                                onError: () => toast.error("Failed to apply scenario"),
                              }
                            );
                          }}
                        >
                          <Icon className={cn("h-5 w-5", meta.color)} />
                          <span className="text-center text-xs leading-tight font-medium text-foreground/80">
                            {s.name}
                          </span>
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom">{s.description}</TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
