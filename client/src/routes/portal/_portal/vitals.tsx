import { memo } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { LogOut } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useLogout } from '@/api/mutations/auth'
import { vitalsKeys, fetchLatestVital, historicalVitalsQueryOptions } from '@/api/queries/vitals'
import {
  evaluateHeartRate,
  evaluateBPSystolic,
  evaluateSpO2,
  evaluateTemperature,
} from '@/lib/thresholds'
import { formatVitalParts, formatBPParts } from '@/lib/vitals-format'
import { PortalGreeting } from '@/components/portal/PortalGreeting'
import { PatientVitalCard } from '@/components/portal/PatientVitalCard'
import { VITAL_LABELS } from '@/components/portal/portal-status'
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
import { ChartTimeRangeSelector } from '@/components/charts/ChartTimeRangeSelector'
import { useTimeRange } from '@/hooks/use-time-range'
import type { TimeRange } from '@openpulse/shared'

export const Route = createFileRoute('/portal/_portal/vitals')({
  component: VitalsPage,
})

// -----------------------------------------------------------------------
// Per-vital section components
// Each subscribes to only the vital field(s) it needs via `select`,
// so it only re-renders when its own value changes — not when other
// vitals update.
// -----------------------------------------------------------------------

const UNKNOWN_THRESHOLD = { level: 'unknown' as const, valueTextClass: 'text-foreground', color: '', bgClass: '', textClass: '', borderClass: '', icon: 'Minus' as const }

const HeartRateSection = memo(function HeartRateSection({ patientId }: { patientId: number }) {
  const [range, setRange] = useTimeRange('openpulse-time-range-portal-heartRate')
  const { data: historyData } = useQuery(historicalVitalsQueryOptions(patientId, range))

  const { data: latest } = useQuery({
    queryKey: vitalsKeys.latest(patientId),
    queryFn: () => fetchLatestVital(patientId),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    select: (d) => d ? { heartRate: d.heartRate, recordedAt: d.recordedAt } : null,
  })

  const threshold = latest ? evaluateHeartRate(latest.heartRate) : UNKNOWN_THRESHOLD
  const parts = latest ? formatVitalParts('heartRate', latest.heartRate) : { num: '--', unit: '' }

  return (
    <PatientVitalCard
      label={VITAL_LABELS.heartRate}
      value={parts.num}
      unit={parts.unit}
      valueTextClass={threshold.valueTextClass}
      level={threshold.level}
      timestamp={latest?.recordedAt}
      headerActions={<ChartTimeRangeSelector value={range} onChange={setRange as (r: TimeRange) => void} />}
    >
      <VitalChart
        data={historyData ?? []}
        dataKey="heartRate"
        config={{ heartRate: vitalChartConfig.heartRate }}
        thresholdLines={hrThresholdLines}
        bands={hrBands}
        yDomain={vitalYDomains.heartRate}
        evaluator={evaluateHeartRate}
        tickFormatter={compactRelativeTime}
        className="h-[180px]"
      />
    </PatientVitalCard>
  )
})

const BloodPressureSection = memo(function BloodPressureSection({ patientId }: { patientId: number }) {
  const [range, setRange] = useTimeRange('openpulse-time-range-portal-bloodPressure')
  const { data: historyData } = useQuery(historicalVitalsQueryOptions(patientId, range))

  const { data: latest } = useQuery({
    queryKey: vitalsKeys.latest(patientId),
    queryFn: () => fetchLatestVital(patientId),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    select: (d) => d ? { bpSystolic: d.bpSystolic, bpDiastolic: d.bpDiastolic, recordedAt: d.recordedAt } : null,
  })

  const threshold = latest ? evaluateBPSystolic(latest.bpSystolic) : UNKNOWN_THRESHOLD
  const parts = latest ? formatBPParts(latest.bpSystolic, latest.bpDiastolic) : { num: '--', unit: '' }

  return (
    <PatientVitalCard
      label={VITAL_LABELS.bloodPressure}
      value={parts.num}
      unit={parts.unit}
      valueTextClass={threshold.valueTextClass}
      level={threshold.level}
      timestamp={latest?.recordedAt}
      headerActions={<ChartTimeRangeSelector value={range} onChange={setRange as (r: TimeRange) => void} />}
    >
      <VitalChart
        data={historyData ?? []}
        dataKey="bpSystolic"
        config={{ bpSystolic: vitalChartConfig.bpSystolic }}
        thresholdLines={bpThresholdLines}
        bands={bpBands}
        yDomain={vitalYDomains.bpSystolic}
        evaluator={evaluateBPSystolic}
        tickFormatter={compactRelativeTime}
        className="h-[180px]"
        tooltipKeys={[{ key: 'bpDiastolic', label: 'Diastolic', unit: 'mmHg' }]}
      />
    </PatientVitalCard>
  )
})

const SpO2Section = memo(function SpO2Section({ patientId }: { patientId: number }) {
  const [range, setRange] = useTimeRange('openpulse-time-range-portal-spo2')
  const { data: historyData } = useQuery(historicalVitalsQueryOptions(patientId, range))

  const { data: latest } = useQuery({
    queryKey: vitalsKeys.latest(patientId),
    queryFn: () => fetchLatestVital(patientId),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    select: (d) => d ? { spo2: d.spo2, recordedAt: d.recordedAt } : null,
  })

  const threshold = latest ? evaluateSpO2(latest.spo2) : UNKNOWN_THRESHOLD
  const parts = latest ? formatVitalParts('spo2', latest.spo2) : { num: '--', unit: '' }

  return (
    <PatientVitalCard
      label={VITAL_LABELS.spo2}
      value={parts.num}
      unit={parts.unit}
      valueTextClass={threshold.valueTextClass}
      level={threshold.level}
      timestamp={latest?.recordedAt}
      headerActions={<ChartTimeRangeSelector value={range} onChange={setRange as (r: TimeRange) => void} />}
    >
      <VitalChart
        data={historyData ?? []}
        dataKey="spo2"
        config={{ spo2: vitalChartConfig.spo2 }}
        thresholdLines={spo2ThresholdLines}
        bands={spo2Bands}
        yDomain={vitalYDomains.spo2}
        evaluator={evaluateSpO2}
        tickFormatter={compactRelativeTime}
        className="h-[180px]"
      />
    </PatientVitalCard>
  )
})

const TemperatureSection = memo(function TemperatureSection({ patientId }: { patientId: number }) {
  const [range, setRange] = useTimeRange('openpulse-time-range-portal-temperature')
  const { data: historyData } = useQuery(historicalVitalsQueryOptions(patientId, range))

  const { data: latest } = useQuery({
    queryKey: vitalsKeys.latest(patientId),
    queryFn: () => fetchLatestVital(patientId),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    select: (d) => d ? { temperature: d.temperature, recordedAt: d.recordedAt } : null,
  })

  const threshold = latest ? evaluateTemperature(latest.temperature) : UNKNOWN_THRESHOLD
  const parts = latest ? formatVitalParts('temperature', latest.temperature) : { num: '--', unit: '' }

  return (
    <PatientVitalCard
      label={VITAL_LABELS.temperature}
      value={parts.num}
      unit={parts.unit}
      valueTextClass={threshold.valueTextClass}
      level={threshold.level}
      timestamp={latest?.recordedAt}
      headerActions={<ChartTimeRangeSelector value={range} onChange={setRange as (r: TimeRange) => void} />}
    >
      <VitalChart
        data={historyData ?? []}
        dataKey="temperature"
        config={{ temperature: vitalChartConfig.temperature }}
        thresholdLines={tempThresholdLines}
        bands={tempBands}
        yDomain={vitalYDomains.temperature}
        evaluator={evaluateTemperature}
        tickFormatter={compactRelativeTime}
        className="h-[180px]"
      />
    </PatientVitalCard>
  )
})

// -----------------------------------------------------------------------
// Main vitals page
// -----------------------------------------------------------------------

function VitalsPage() {
  const { user } = useAuth()
  // Safe: _portal.tsx beforeLoad guards patient role, so user is always set here
  const patientId = user!.id

  const navigate = useNavigate()
  const logout = useLogout()

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        navigate({ to: '/patient-login' })
      },
    })
  }

  return (
    <div>
      <PortalGreeting firstName={user?.firstName} />

      {/* Always-visible vital cards with per-chart time range selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <HeartRateSection patientId={patientId} />
        <BloodPressureSection patientId={patientId} />
        <SpO2Section patientId={patientId} />
        <TemperatureSection patientId={patientId} />
      </div>

      {/* Bottom logout — subtle text link, well-spaced from cards for touch safety */}
      <div className="mt-12 flex justify-center pb-8">
        <button
          onClick={handleLogout}
          disabled={logout.isPending}
          className="flex items-center gap-2 min-h-[48px] px-4 text-sm font-medium text-muted-foreground hover:text-foreground disabled:opacity-50 transition-colors duration-200"
          aria-label="Log out of patient portal"
        >
          <LogOut className="h-4 w-4" />
          {logout.isPending ? 'Logging out...' : 'Log out'}
        </button>
      </div>
    </div>
  )
}
