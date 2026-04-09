import { memo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Skeleton } from '@/components/ui/skeleton'
import { ChartTimeRangeSelector } from '@/components/charts/ChartTimeRangeSelector'
import { useTimeRange } from '@/hooks/use-time-range'
import { historicalVitalsQueryOptions } from '@/api/queries/vitals'
import { formatRelativeTime } from '@/lib/vitals-format'
import type { ThresholdResult } from '@/lib/thresholds'
import type { VitalReadingPayload, HistoricalReading } from '@openpulse/shared'

export interface VitalChartPanelProps {
  /** Lucide icon component for the panel header. */
  icon: React.ElementType
  /** Abbreviated clinical label (e.g. 'HR'). */
  label: string
  /** Formatted numeric value (e.g. '78'). */
  currentValue: string
  /** Unit label (e.g. 'bpm'). Rendered smaller and uncolored beside the value. */
  unit: string
  /** Threshold evaluation for the current value — drives the colored text. */
  threshold: ThresholdResult
  /** Patient ID for fetching historical data. */
  patientId: number
  /** Vital key used for per-chart sessionStorage key (e.g. 'heartRate'). */
  storageKey: string
  /** ISO timestamp of the latest reading for this vital. */
  lastUpdated?: string | null
  /**
   * Render function receiving the data to render as chart children.
   * Called with both recentData and historyData so the parent can pick.
   */
  renderChart: (
    activeData: VitalReadingPayload[] | HistoricalReading[],
    range: string,
    isHistory: boolean,
  ) => React.ReactNode
}

/**
 * Self-contained chart panel.
 * Header: icon + label + time range selector stacked on left; colored value + unit + timestamp on right.
 */
export const VitalChartPanel = memo(function VitalChartPanel({
  icon: Icon,
  label,
  currentValue,
  unit,
  threshold,
  patientId,
  storageKey,
  lastUpdated,
  renderChart,
}: VitalChartPanelProps) {
  const [range, updateRange] = useTimeRange(storageKey)

  // Always fetch historical data for the selected range
  const { data: historyData, isLoading: historyLoading } = useQuery(
    historicalVitalsQueryOptions(patientId, range),
  )

  // All views use historical data (no real-time range option exists)
  const isHistory = true
  const activeData = historyData ?? []

  return (
    <div
      className="rounded-2xl ring-1 ring-border/50 bg-card shadow-sm overflow-hidden"
      role="region"
      aria-label={`${label} vital chart`}
    >
      {/* Header */}
      <div className="px-4 sm:px-5 pt-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col items-start gap-1.5">
            <div className="flex items-center gap-2">
              <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span className="text-base font-medium text-muted-foreground">{label}</span>
            </div>
            <ChartTimeRangeSelector value={range} onChange={updateRange} />
          </div>
          <div className="flex flex-col items-end gap-0.5">
            <span className="flex items-baseline gap-1.5 leading-none">
              <span className={`text-3xl font-bold font-mono tabular-nums ${threshold.valueTextClass}`}>
                {currentValue}
              </span>
              {unit && (
                <span className="text-sm font-medium text-muted-foreground/60">
                  {unit}
                </span>
              )}
            </span>
            {lastUpdated && (
              <span className="text-[11px] text-muted-foreground/60">
                {formatRelativeTime(lastUpdated)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Chart — flush with card edges */}
      {historyLoading ? (
        <div className="px-4 sm:px-5 pb-4">
          <Skeleton className="h-[240px] sm:h-[280px] w-full rounded-xl" />
        </div>
      ) : (
        renderChart(activeData, range, isHistory)
      )}
    </div>
  )
})
