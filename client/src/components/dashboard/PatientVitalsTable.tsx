import { memo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Heart, Activity, Wind, Thermometer } from 'lucide-react'
import type { PatientListItem } from '@/api/queries/patients'
import { vitalsKeys, fetchLatestVital } from '@/api/queries/vitals'
import {
  evaluateHeartRate,
  evaluateBPSystolic,
  evaluateSpO2,
  evaluateTemperature,
  worstOfFour,
} from '@/lib/thresholds'
import { formatVitalParts, formatBPParts } from '@/lib/vitals-format'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PatientSortToggle, type SortMode } from '@/components/dashboard/PatientSortToggle'
import { cn } from '@/lib/utils'

interface PatientVitalsTableProps {
  patients: PatientListItem[]
  isLoading: boolean
  sortBy: SortMode
  onSortChange: (sort: SortMode) => void
  onPatientClick: (id: number) => void
}

const LEVEL_DOT: Record<string, string> = {
  critical:   'bg-red-500',
  concerning: 'bg-amber-500',
  normal:     'bg-emerald-500',
  unknown:    'bg-border',
}

// Per-patient row — calls its own vitals query
const PatientVitalsRow = memo(function PatientVitalsRow({
  patient,
  onPatientClick,
}: {
  patient: PatientListItem
  onPatientClick: (id: number) => void
}) {
  const { data: latest, isLoading } = useQuery({
    queryKey: vitalsKeys.latest(patient.id),
    queryFn: () => fetchLatestVital(patient.id),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })

  const hrResult   = evaluateHeartRate(latest?.heartRate ?? null)
  const bpResult   = evaluateBPSystolic(latest?.bpSystolic ?? null)
  const spo2Result = evaluateSpO2(latest?.spo2 ?? null)
  const tempResult = evaluateTemperature(latest?.temperature ?? null)
  const worst      = worstOfFour([hrResult, bpResult, spo2Result, tempResult])

  return (
    <tr
      className="group border-b border-border/50 last:border-0 hover:bg-muted/30 cursor-pointer transition-colors"
      onClick={() => onPatientClick(patient.id)}
    >
      {/* Status dot */}
      <td className="w-10 px-4 py-3">
        <span
          className={cn('block h-2.5 w-2.5 rounded-full', LEVEL_DOT[worst.level])}
          aria-label={`Status: ${worst.level}`}
        />
      </td>

      {/* Name + condition */}
      <td className="py-3 pr-4">
        <div className="text-sm font-medium text-foreground leading-tight">
          {patient.firstName} {patient.lastName}
        </div>
      </td>

      {/* HR */}
      <td className="w-24 py-3 pr-4">
        {isLoading ? (
          <Skeleton className="h-4 w-16" />
        ) : (
          <span className="flex items-baseline gap-1">
            <span className={cn('text-[15px] font-semibold font-mono tabular-nums', hrResult.valueTextClass)}>
              {formatVitalParts('heartRate', latest?.heartRate ?? null).num}
            </span>
            <span className="text-[11px] text-muted-foreground/50">
              {formatVitalParts('heartRate', latest?.heartRate ?? null).unit}
            </span>
          </span>
        )}
      </td>

      {/* BP */}
      <td className="w-28 py-3 pr-4">
        {isLoading ? (
          <Skeleton className="h-4 w-20" />
        ) : (
          <span className="flex items-baseline gap-1">
            <span className={cn('text-[15px] font-semibold font-mono tabular-nums', bpResult.valueTextClass)}>
              {formatBPParts(latest?.bpSystolic ?? null, latest?.bpDiastolic ?? null).num}
            </span>
            <span className="text-[11px] text-muted-foreground/50">
              {formatBPParts(latest?.bpSystolic ?? null, latest?.bpDiastolic ?? null).unit}
            </span>
          </span>
        )}
      </td>

      {/* SpO₂ */}
      <td className="w-20 py-3 pr-4">
        {isLoading ? (
          <Skeleton className="h-4 w-12" />
        ) : (
          <span className="flex items-baseline gap-1">
            <span className={cn('text-[15px] font-semibold font-mono tabular-nums', spo2Result.valueTextClass)}>
              {formatVitalParts('spo2', latest?.spo2 ?? null).num}
            </span>
            <span className="text-[11px] text-muted-foreground/50">
              {formatVitalParts('spo2', latest?.spo2 ?? null).unit}
            </span>
          </span>
        )}
      </td>

      {/* Temp */}
      <td className="w-20 py-3 pr-4">
        {isLoading ? (
          <Skeleton className="h-4 w-14" />
        ) : (
          <span className="flex items-baseline gap-1">
            <span className={cn('text-[15px] font-semibold font-mono tabular-nums', tempResult.valueTextClass)}>
              {formatVitalParts('temperature', latest?.temperature ?? null).num}
            </span>
            <span className="text-[11px] text-muted-foreground/50">
              {formatVitalParts('temperature', latest?.temperature ?? null).unit}
            </span>
          </span>
        )}
      </td>

      {/* Navigate */}
      <td className="w-10 px-4 py-3 text-right">
        <ArrowRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors ml-auto" />
      </td>
    </tr>
  )
})

const SKELETON_ROWS = 6

export function PatientVitalsTable({
  patients,
  isLoading,
  sortBy,
  onSortChange,
  onPatientClick,
}: PatientVitalsTableProps) {
  return (
    <Card className="flex flex-col pb-0">
      <CardHeader className="flex flex-row items-center justify-between pb-0 shrink-0">
        <CardTitle className="text-base font-semibold">Patient Monitor</CardTitle>
        <PatientSortToggle sortBy={sortBy} onSortChange={onSortChange} />
      </CardHeader>
      <CardContent className="p-0 border-t">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="w-10 px-4 py-2.5" />
                <th className="py-2.5 pr-4 text-left text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Patient
                </th>
                <th className="w-24 py-2.5 pr-4 text-left">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    <Heart className="h-3 w-3" />
                    HR
                  </span>
                </th>
                <th className="w-28 py-2.5 pr-4 text-left">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    <Activity className="h-3 w-3" />
                    BP
                  </span>
                </th>
                <th className="w-20 py-2.5 pr-4 text-left">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    <Wind className="h-3 w-3" />
                    SpO₂
                  </span>
                </th>
                <th className="w-20 py-2.5 pr-4 text-left">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    <Thermometer className="h-3 w-3" />
                    Temp
                  </span>
                </th>
                <th className="w-10 px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: SKELETON_ROWS }).map((_, i) => (
                    <tr key={i} className="border-b border-border/50 last:border-0">
                      <td className="w-10 px-4 py-3">
                        <Skeleton className="h-2.5 w-2.5 rounded-full" />
                      </td>
                      <td className="py-3 pr-4">
                        <Skeleton className="h-4 w-32 mb-1" />
                        <Skeleton className="h-3 w-24" />
                      </td>
                      <td className="py-3 pr-4"><Skeleton className="h-4 w-16" /></td>
                      <td className="py-3 pr-4"><Skeleton className="h-4 w-20" /></td>
                      <td className="py-3 pr-4"><Skeleton className="h-4 w-12" /></td>
                      <td className="py-3 pr-4"><Skeleton className="h-4 w-14" /></td>
                      <td className="w-10 px-4 py-3" />
                    </tr>
                  ))
                : patients.map((patient) => (
                    <PatientVitalsRow
                      key={patient.id}
                      patient={patient}
                      onPatientClick={onPatientClick}
                    />
                  ))}
            </tbody>
          </table>

          {!isLoading && patients.length === 0 && (
            <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              No patients found
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
