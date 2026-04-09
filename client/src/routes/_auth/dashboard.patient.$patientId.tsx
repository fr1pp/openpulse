import { useState, useCallback } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Heart, Activity, Wind, Thermometer, Pencil, User, Calendar, Stethoscope } from 'lucide-react'
import { patientsQueryOptions } from '@/api/queries/patients'
import {
  recentVitalsQueryOptions,
  vitalsKeys,
  fetchLatestVital,
} from '@/api/queries/vitals'
import {
  evaluateHeartRate,
  evaluateBPSystolic,
  evaluateSpO2,
  evaluateTemperature,
} from '@/lib/thresholds'
import { formatVitalParts, formatBPParts } from '@/lib/vitals-format'
import {
  vitalChartConfig,
  vitalYDomains,
  hrThresholdLines,
  bpThresholdLines,
  spo2ThresholdLines,
  tempThresholdLines,
  hrBands,
  bpBands,
  spo2Bands,
  tempBands,
  compactRelativeTime,
} from '@/components/charts/chart-config'
import { VitalChart } from '@/components/charts/VitalChart'
import { VitalChartPanel } from '@/components/patient-detail/VitalChartPanel'
import { ChartZoneLegend } from '@/components/patient-detail/ChartZoneLegend'
import { AccessCodePanel } from '@/components/patient-detail/AccessCodePanel'
import { EditPatientDialog } from '@/components/management/EditPatientDialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { VitalReadingPayload, HistoricalReading } from '@openpulse/shared'

export const Route = createFileRoute('/_auth/dashboard/patient/$patientId')({
  component: PatientDetailPage,
})

function PatientDetailPage() {
  const { patientId } = Route.useParams()
  const id = Number(patientId)

  // Edit dialog state
  const [editOpen, setEditOpen] = useState(false)

  // Patient list — select narrows to this patient so the component
  // doesn't re-render when other patients' data changes
  const { data: patient, isLoading: patientsLoading } = useQuery({
    ...patientsQueryOptions,
    select: (patients) => patients.find((p) => p.id === id),
  })
  const patientName = patient
    ? `${patient.firstName} ${patient.lastName}`
    : 'Loading...'

  // Recent vitals for real-time display in chart headers (30-min window)
  const { isLoading: vitalsLoading } = useQuery(
    recentVitalsQueryOptions(id),
  )

  // Latest vital for header values (always active for live data)
  const { data: latest } = useQuery({
    queryKey: vitalsKeys.latest(id),
    queryFn: () => fetchLatestVital(id),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })

  const isInitialLoading = patientsLoading || vitalsLoading

  const renderHR = useCallback(
    (activeData: VitalReadingPayload[] | HistoricalReading[], _range: string, isHistory: boolean) => (
      <VitalChart
        data={activeData}
        dataKey="heartRate"
        config={{ heartRate: vitalChartConfig.heartRate }}
        thresholdLines={hrThresholdLines}
        bands={hrBands}
        yDomain={vitalYDomains.heartRate}
        evaluator={evaluateHeartRate}
        className="h-[240px] sm:h-[280px]"
        {...(isHistory ? { tickFormatter: compactRelativeTime } : {})}
      />
    ), [],
  )

  const renderBP = useCallback(
    (activeData: VitalReadingPayload[] | HistoricalReading[], _range: string, isHistory: boolean) => (
      <VitalChart
        data={activeData}
        dataKey="bpSystolic"
        config={{ bpSystolic: vitalChartConfig.bpSystolic }}
        thresholdLines={bpThresholdLines}
        bands={bpBands}
        yDomain={vitalYDomains.bpSystolic}
        evaluator={evaluateBPSystolic}
        className="h-[240px] sm:h-[280px]"
        tooltipKeys={[{ key: 'bpDiastolic', label: 'Diastolic', unit: 'mmHg' }]}
        {...(isHistory ? { tickFormatter: compactRelativeTime } : {})}
      />
    ), [],
  )

  const renderSpO2 = useCallback(
    (activeData: VitalReadingPayload[] | HistoricalReading[], _range: string, isHistory: boolean) => (
      <VitalChart
        data={activeData}
        dataKey="spo2"
        config={{ spo2: vitalChartConfig.spo2 }}
        thresholdLines={spo2ThresholdLines}
        bands={spo2Bands}
        yDomain={vitalYDomains.spo2}
        evaluator={evaluateSpO2}
        className="h-[240px] sm:h-[280px]"
        {...(isHistory ? { tickFormatter: compactRelativeTime } : {})}
      />
    ), [],
  )

  const renderTemp = useCallback(
    (activeData: VitalReadingPayload[] | HistoricalReading[], _range: string, isHistory: boolean) => (
      <VitalChart
        data={activeData}
        dataKey="temperature"
        config={{ temperature: vitalChartConfig.temperature }}
        thresholdLines={tempThresholdLines}
        bands={tempBands}
        yDomain={vitalYDomains.temperature}
        evaluator={evaluateTemperature}
        className="h-[240px] sm:h-[280px]"
        {...(isHistory ? { tickFormatter: compactRelativeTime } : {})}
      />
    ), [],
  )

  return (
    <div className="flex flex-col gap-6">
      {/* Patient info + Access code */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border bg-card p-4 shadow-sm" role="region" aria-label="Patient information">
          <div className="flex items-center gap-2 mb-3">
            <User className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-foreground">Patient Info</h3>
            {patient && (
              <Button variant="ghost" size="icon" className="ml-auto h-7 w-7" onClick={() => setEditOpen(true)}>
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sr-only">Edit patient</span>
              </Button>
            )}
          </div>
          {patient ? (
            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">Name</span>
                <span className="text-sm font-medium">{patient.firstName} {patient.lastName}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground flex items-center gap-1"><Calendar className="h-3 w-3" aria-hidden="true" />Date of Birth</span>
                <span className="text-sm font-medium">{new Date(patient.dateOfBirth).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted-foreground">Gender</span>
                <span className="text-sm font-medium capitalize">{patient.gender}</span>
              </div>
              {patient.primaryCondition && (
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-muted-foreground flex items-center gap-1"><Stethoscope className="h-3 w-3" aria-hidden="true" />Condition</span>
                  <span className="text-sm font-medium">{patient.primaryCondition}</span>
                </div>
              )}
            </div>
          ) : (
            <Skeleton className="h-20 w-full" />
          )}
        </div>
        <AccessCodePanel patientId={id} patientName={patientName} />
      </div>

      {/* Zone legend — applies to all four charts below */}
      <div className="flex justify-end" role="note" aria-label="Chart zone key">
        <ChartZoneLegend />
      </div>

      {/* Charts */}
      {isInitialLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="Vital sign charts loading" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[300px] sm:h-[380px] rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" role="region" aria-label="Vital sign charts">
          {/* Heart Rate */}
          <VitalChartPanel
            icon={Heart}
            label="HR"
            currentValue={formatVitalParts('heartRate', latest?.heartRate ?? null).num}
            unit={formatVitalParts('heartRate', latest?.heartRate ?? null).unit}
            threshold={evaluateHeartRate(latest?.heartRate ?? null)}
            patientId={id}
            storageKey="openpulse-time-range-heartRate"
            lastUpdated={latest?.recordedAt}
            renderChart={renderHR}
          />

          {/* Blood Pressure */}
          <VitalChartPanel
            icon={Activity}
            label="BP"
            currentValue={formatBPParts(latest?.bpSystolic ?? null, latest?.bpDiastolic ?? null).num}
            unit={formatBPParts(latest?.bpSystolic ?? null, latest?.bpDiastolic ?? null).unit}
            threshold={evaluateBPSystolic(latest?.bpSystolic ?? null)}
            patientId={id}
            storageKey="openpulse-time-range-bp"
            lastUpdated={latest?.recordedAt}
            renderChart={renderBP}
          />

          {/* SpO2 */}
          <VitalChartPanel
            icon={Wind}
            label="SpO2"
            currentValue={formatVitalParts('spo2', latest?.spo2 ?? null).num}
            unit={formatVitalParts('spo2', latest?.spo2 ?? null).unit}
            threshold={evaluateSpO2(latest?.spo2 ?? null)}
            patientId={id}
            storageKey="openpulse-time-range-spo2"
            lastUpdated={latest?.recordedAt}
            renderChart={renderSpO2}
          />

          {/* Temperature */}
          <VitalChartPanel
            icon={Thermometer}
            label="Temp"
            currentValue={formatVitalParts('temperature', latest?.temperature ?? null).num}
            unit={formatVitalParts('temperature', latest?.temperature ?? null).unit}
            threshold={evaluateTemperature(latest?.temperature ?? null)}
            patientId={id}
            storageKey="openpulse-time-range-temperature"
            lastUpdated={latest?.recordedAt}
            renderChart={renderTemp}
          />
        </div>
      )}

      {/* Edit patient dialog */}
      <EditPatientDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        patient={patient ?? null}
      />
    </div>
  )
}
