import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Heart, Activity, Wind, Thermometer, Pencil } from 'lucide-react'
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
import { VitalLineChart } from '@/components/charts/VitalLineChart'
import { BPDualLineChart } from '@/components/charts/BPDualLineChart'
import { PatientBreadcrumb } from '@/components/patient-detail/PatientBreadcrumb'
import { VitalChartPanel } from '@/components/patient-detail/VitalChartPanel'
import { ChartZoneLegend } from '@/components/patient-detail/ChartZoneLegend'
import { AccessCodePanel } from '@/components/patient-detail/AccessCodePanel'
import { EditPatientDialog } from '@/components/management/EditPatientDialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { TimeRange, VitalReadingPayload, HistoricalReading } from '@openpulse/shared'

export const Route = createFileRoute('/_auth/dashboard/patient/$patientId')({
  component: PatientDetailPage,
})

/** Min/max range band is only shown for 7d (aggregated with min/max). */
function showsRangeBand(range: TimeRange): boolean {
  return range === '7d'
}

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

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumb + edit button */}
      <div className="flex items-center gap-2">
        <PatientBreadcrumb patientName={patientName} />
        {patient && (
          <Button variant="ghost" size="icon" onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" />
            <span className="sr-only">Edit patient</span>
          </Button>
        )}
      </div>

      {/* Zone legend */}
      <ChartZoneLegend />

      {/* Charts — single column */}
      {isInitialLoading ? (
        <div className="flex flex-col gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[380px] rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Heart Rate */}
          <VitalChartPanel
              icon={Heart}
              label="HR"
              currentValue={formatVitalParts('heartRate', latest?.heartRate ?? null).num}
              unit={formatVitalParts('heartRate', latest?.heartRate ?? null).unit}
              threshold={evaluateHeartRate(latest?.heartRate ?? null)}
              patientId={id}
              storageKey="openpulse-time-range-heartRate"
              renderChart={(activeData: VitalReadingPayload[] | HistoricalReading[], range: string, isHistory: boolean) => (
                <VitalLineChart
                  data={activeData}
                  dataKey="heartRate"
                  config={{ heartRate: vitalChartConfig.heartRate }}
                  thresholdLines={hrThresholdLines}
                  bands={hrBands}
                  yDomain={vitalYDomains.heartRate}
                  evaluator={evaluateHeartRate}
                  className="h-[280px]"
                  {...(isHistory ? { tickFormatter: compactRelativeTime } : {})}
                  {...(showsRangeBand(range as TimeRange) ? { showRangeBand: true, minKey: 'heartRateMin', maxKey: 'heartRateMax' } : {})}
                />
              )}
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
            renderChart={(activeData: VitalReadingPayload[] | HistoricalReading[], range: string, isHistory: boolean) => (
              <BPDualLineChart
                data={activeData}
                thresholdLines={bpThresholdLines}
                bands={bpBands}
                yDomain={vitalYDomains.bpSystolic}
                evaluator={evaluateBPSystolic}
                className="h-[280px]"
                {...(isHistory ? { tickFormatter: compactRelativeTime } : {})}
                {...(showsRangeBand(range as TimeRange) ? {
                  showRangeBand: true,
                  systolicMinKey: 'bpSystolicMin',
                  systolicMaxKey: 'bpSystolicMax',
                  diastolicMinKey: 'bpDiastolicMin',
                  diastolicMaxKey: 'bpDiastolicMax',
                } : {})}
              />
            )}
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
            renderChart={(activeData: VitalReadingPayload[] | HistoricalReading[], range: string, isHistory: boolean) => (
              <VitalLineChart
                data={activeData}
                dataKey="spo2"
                config={{ spo2: vitalChartConfig.spo2 }}
                thresholdLines={spo2ThresholdLines}
                bands={spo2Bands}
                yDomain={vitalYDomains.spo2}
                evaluator={evaluateSpO2}
                className="h-[280px]"
                {...(isHistory ? { tickFormatter: compactRelativeTime } : {})}
                {...(showsRangeBand(range as TimeRange) ? { showRangeBand: true, minKey: 'spo2Min', maxKey: 'spo2Max' } : {})}
              />
            )}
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
            renderChart={(activeData: VitalReadingPayload[] | HistoricalReading[], range: string, isHistory: boolean) => (
              <VitalLineChart
                data={activeData}
                dataKey="temperature"
                config={{ temperature: vitalChartConfig.temperature }}
                thresholdLines={tempThresholdLines}
                bands={tempBands}
                yDomain={vitalYDomains.temperature}
                evaluator={evaluateTemperature}
                className="h-[280px]"
                {...(isHistory ? { tickFormatter: compactRelativeTime } : {})}
                {...(showsRangeBand(range as TimeRange) ? { showRangeBand: true, minKey: 'temperatureMin', maxKey: 'temperatureMax' } : {})}
              />
            )}
          />
          </div>
        )}

      {/* Access Code Panel */}
      <AccessCodePanel patientId={id} patientName={patientName} />

      {/* Edit patient dialog */}
      <EditPatientDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        patient={patient ?? null}
      />
    </div>
  )
}
