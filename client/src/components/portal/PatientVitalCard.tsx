import type { ThresholdLevel } from '@openpulse/shared'
import { CARD_TINT } from './portal-status'

interface PatientVitalCardProps {
  label: string
  value: string
  /** Unit label (e.g. 'bpm'). Rendered smaller and uncolored beside the value. */
  unit?: string
  valueTextClass: string
  level: ThresholdLevel | 'unknown'
  /** ISO date string of the most recent vital reading (recordedAt) */
  timestamp?: string
  /** Inline actions rendered next to the label (e.g. time range selector). */
  headerActions?: React.ReactNode
  children?: React.ReactNode
}

/**
 * Computes a human-readable relative time string from an ISO timestamp.
 */
function relativeTime(timestamp: string): string {
  const diffMs = Date.now() - new Date(timestamp).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'just now'
  if (mins === 1) return '1 minute ago'
  return `${mins} minutes ago`
}

function isStale(timestamp: string): boolean {
  const diffMs = Date.now() - new Date(timestamp).getTime()
  return diffMs > 5 * 60 * 1000 // > 5 minutes
}

/**
 * Simplified patient vital card for the portal — always shows chart.
 * No expand/collapse interaction, no status phrase text.
 * Chart renders directly as children, always visible.
 *
 * Apple Health / accessibility-first design:
 * - Large value text for elderly readability
 * - Subtle card tint per threshold level
 * - Freshness indicator below value
 */
export function PatientVitalCard({
  label,
  value,
  unit,
  valueTextClass,
  level,
  timestamp,
  headerActions,
  children,
}: PatientVitalCardProps) {
  const stale = timestamp ? isStale(timestamp) : false

  return (
    <div
      className={`rounded-2xl border shadow-sm ${CARD_TINT[level]}`}
    >
      {/* Card header — vital label, large value, freshness */}
      <div className="px-5 pt-5 pb-3">
        <div className="flex flex-col items-start">
          {/* Vital label + inline actions */}
          <div className="flex items-center gap-2.5">
            <span className="text-base font-medium text-muted-foreground">{label}</span>
            {headerActions}
          </div>
          {/* Large vital number — sized for elderly readability */}
          <span className="flex items-baseline gap-2 mt-1">
            <span className={`text-4xl sm:text-5xl font-bold font-mono tabular-nums leading-none ${valueTextClass}`}>
              {value}
            </span>
            {unit && (
              <span className="text-base sm:text-lg font-medium text-muted-foreground/50">
                {unit}
              </span>
            )}
          </span>

          {/* Freshness indicator — shows relative time below the value */}
          {timestamp && (
            <span
              className={`text-sm mt-2 transition-colors duration-300 ${
                stale
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-muted-foreground'
              }`}
            >
              Updated {relativeTime(timestamp)}
            </span>
          )}
        </div>
      </div>

      {/* Chart area — always visible, with slight horizontal bleed */}
      {children && (
        <div className="pb-5 px-1">
          {children}
        </div>
      )}
    </div>
  )
}
