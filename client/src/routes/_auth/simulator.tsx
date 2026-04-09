import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { useResetAllPatients } from "@/api/mutations/simulator";
import { EventLog } from "@/components/dev-panel/EventLog";
import { PatientCard } from "@/components/dev-panel/PatientCard";
import { SimulatorToolbar } from "@/components/dev-panel/SimulatorToolbar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSimulatorStatus } from "@/hooks/use-simulator-status";

export const Route = createFileRoute("/_auth/simulator")({
  component: SimulatorPage,
});

function SimulatorPage() {
  const { data: status, isLoading } = useSimulatorStatus();
  const resetAllMutation = useResetAllPatients();
  const [expandedPatientId, setExpandedPatientId] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const patients = status?.patients ?? [];

  function handleResetAll() {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    resetAllMutation.mutate();
    setConfirmReset(false);
  }

  function togglePatient(patientId: number) {
    setExpandedPatientId((prev) => (prev === patientId ? null : patientId));
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Simulator
          </h1>
          <p className="text-sm text-muted-foreground">
            Control the patient vitals simulator and trigger scenarios
          </p>
        </div>
        <Button
          variant={confirmReset ? "destructive" : "outline"}
          size="sm"
          className="shrink-0 self-end sm:self-auto"
          onClick={handleResetAll}
          disabled={resetAllMutation.isPending}
        >
          {confirmReset ? "Confirm Reset All" : "Reset All Patients"}
        </Button>
      </div>

      {/* Toolbar */}
      <SimulatorToolbar />

      {/* Two-column layout: patients + event log */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5 lg:gap-6">
        {/* Patients — wider column */}
        <div className="space-y-3 lg:col-span-3">
          <div className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
            Patients
            <span className="ml-1.5 inline-flex items-center justify-center rounded-full bg-muted px-1.5 py-0 text-[10px] font-semibold text-muted-foreground tabular-nums">
              {patients.length}
            </span>
          </div>
          {isLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-[72px] w-full rounded-lg" />
              ))}
            </div>
          ) : patients.length === 0 ? (
            <div className="rounded-lg border border-dashed bg-muted/30 px-4 py-8 text-center">
              <p className="text-sm text-muted-foreground">
                No patients connected — add patients from the{" "}
                <a
                  href="/management"
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  Management page
                </a>
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {patients.map((p) => (
                <PatientCard
                  key={p.patientId}
                  patient={p}
                  isExpanded={expandedPatientId === p.patientId}
                  onToggle={() => togglePatient(p.patientId)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Event log — narrower column */}
        <div className="lg:sticky lg:top-6 lg:col-span-2 lg:self-start">
          <EventLog />
        </div>
      </div>
    </div>
  );
}
