import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Terminal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useSimulatorStatus } from '@/hooks/use-simulator-status'
import { useResetAllPatients } from '@/api/mutations/simulator'
import { SimulatorToolbar } from '@/components/dev-panel/SimulatorToolbar'
import { PatientCard } from '@/components/dev-panel/PatientCard'
import { EventLog } from '@/components/dev-panel/EventLog'

export const Route = createFileRoute('/_auth/simulator')({
  component: SimulatorPage,
})

function SimulatorPage() {
  const { data: status, isLoading } = useSimulatorStatus()
  const resetAllMutation = useResetAllPatients()
  const [expandedPatientId, setExpandedPatientId] = useState<number | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const patients = status?.patients ?? []
  const isRunning = status?.running ?? false

  function handleResetAll() {
    if (!confirmReset) {
      setConfirmReset(true)
      setTimeout(() => setConfirmReset(false), 3000)
      return
    }
    resetAllMutation.mutate()
    setConfirmReset(false)
  }

  function togglePatient(patientId: number) {
    setExpandedPatientId((prev) => (prev === patientId ? null : patientId))
  }

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary/10 shrink-0">
              <Terminal className="size-5 text-primary" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Simulator
            </h1>
            <div
              className={`w-2.5 h-2.5 rounded-full shrink-0 transition-colors ${
                isRunning
                  ? 'bg-emerald-500 shadow-[0_0_6px_2px_rgba(16,185,129,0.4)]'
                  : 'bg-amber-500'
              }`}
              aria-label={isRunning ? 'Simulator running' : 'Simulator paused'}
            />
          </div>
          <p className="text-sm text-muted-foreground pl-[46px]">
            Control the patient vitals simulator and trigger scenarios
          </p>
        </div>
        <Button
          variant={confirmReset ? 'destructive' : 'outline'}
          size="sm"
          className="shrink-0 self-end sm:self-auto"
          onClick={handleResetAll}
          disabled={resetAllMutation.isPending}
        >
          {confirmReset ? 'Confirm Reset All' : 'Reset All Patients'}
        </Button>
      </div>

      {/* Toolbar */}
      <SimulatorToolbar />

      {/* Two-column layout: patients + event log */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Patients — wider column */}
        <div className="lg:col-span-3 space-y-3">
          <div className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Patients ({patients.length})
          </div>
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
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
        <div className="lg:col-span-2">
          <EventLog />
        </div>
      </div>
    </div>
  )
}
