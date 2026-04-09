import { useState, useMemo, useCallback } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { patientsQueryOptions } from '@/api/queries/patients'
import { useAllLatestVitals } from '@/hooks/use-all-latest-vitals'
import { SectionCards } from '@/components/dashboard/SectionCards'
import { PatientVitalsTable } from '@/components/dashboard/PatientVitalsTable'
import { RecentAlertsPanel } from '@/components/dashboard/RecentAlertsPanel'
import type { SortMode } from '@/components/dashboard/PatientSortToggle'
import {
  evaluateHeartRate,
  evaluateBPSystolic,
  evaluateSpO2,
  evaluateTemperature,
  worstOfFour,
} from '@/lib/thresholds'
import { LayoutDashboard } from 'lucide-react'
import type { VitalReadingPayload } from '@openpulse/shared'

export const Route = createFileRoute('/_auth/dashboard/')({
  component: DashboardPage,
})

const SEVERITY_ORDER = { unknown: 0, normal: 1, concerning: 2, critical: 3 } as const

function getSeverityScore(latest: VitalReadingPayload | null | undefined): number {
  if (!latest) return -1
  const worst = worstOfFour([
    evaluateHeartRate(latest.heartRate),
    evaluateBPSystolic(latest.bpSystolic),
    evaluateSpO2(latest.spo2),
    evaluateTemperature(latest.temperature),
  ])
  return SEVERITY_ORDER[worst.level]
}

function DashboardPage() {
  const navigate = useNavigate()
  const { data: patients, isLoading } = useQuery(patientsQueryOptions)
  const [sortBy, setSortBy] = useState<SortMode>('severity')

  const patientIds = useMemo(() => (patients ?? []).map((p) => p.id), [patients])
  const latestVitals = useAllLatestVitals(patientIds)

  const sortedPatients = useMemo(() => {
    if (!patients) return []
    if (sortBy === 'alphabetical') {
      return [...patients].sort((a, b) => {
        const cmp = a.lastName.localeCompare(b.lastName)
        return cmp !== 0 ? cmp : a.firstName.localeCompare(b.firstName)
      })
    }
    return [...patients].sort((a, b) => {
      const latestA = latestVitals.get(a.id) ?? null
      const latestB = latestVitals.get(b.id) ?? null
      const diff = getSeverityScore(latestB) - getSeverityScore(latestA)
      if (diff !== 0) return diff
      return (latestB?.recordedAt ?? '').localeCompare(latestA?.recordedAt ?? '')
    })
  }, [patients, sortBy, latestVitals])

  const stats = useMemo(() => {
    let critical = 0, concerning = 0, normal = 0
    for (const id of patientIds) {
      const latest = latestVitals.get(id) ?? null
      const score = getSeverityScore(latest)
      if (score === SEVERITY_ORDER.critical) critical++
      else if (score === SEVERITY_ORDER.concerning) concerning++
      else if (score === SEVERITY_ORDER.normal) normal++
    }
    return { total: patientIds.length, critical, concerning, normal }
  }, [patientIds, latestVitals])

  const handlePatientClick = useCallback(
    (id: number) =>
      navigate({
        to: '/dashboard/patient/$patientId',
        params: { patientId: String(id) },
      }),
    [navigate],
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary/10 shrink-0">
            <LayoutDashboard className="size-5 text-primary" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Dashboard
          </h1>
        </div>
        <p className="text-sm text-muted-foreground pl-[46px]">
          Real-time patient vital signs overview
        </p>
      </div>

      <SectionCards stats={stats} isLoading={isLoading} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <PatientVitalsTable
            patients={sortedPatients}
            isLoading={isLoading}
            sortBy={sortBy}
            onSortChange={setSortBy}
            onPatientClick={handlePatientClick}
          />
        </div>
        <RecentAlertsPanel />
      </div>
    </div>
  )
}
