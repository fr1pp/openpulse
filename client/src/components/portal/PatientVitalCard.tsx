import type { ThresholdLevel } from '@openpulse/shared'
import { formatRelativeTime } from '@/lib/vitals-format'
import { CARD_TINT, STATUS_PHRASES, STATUS_TEXT_COLOR, ACTION_NUDGE } from './portal-status'

interface PatientVitalCardProps {
  label: string
  value: string
  unit?: string
  valueTextClass: string
  level: ThresholdLevel | 'unknown'
  timestamp?: string
  headerActions?: React.ReactNode
  children?: React.ReactNode
}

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
  const statusPhrase = STATUS_PHRASES[level]
  const statusColor = STATUS_TEXT_COLOR[level]
  const actionNudge = ACTION_NUDGE[level]

  return (
    <div className={`rounded-2xl border shadow-sm overflow-hidden ${CARD_TINT[level]}`}>
      {/* Header: label + time selector (left), value + unit + timestamp (right) */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col items-start gap-1.5">
            <span className="text-sm font-semibold text-foreground/70 leading-snug">{label}</span>
            {headerActions}
          </div>
          <div className="flex flex-col items-end gap-0.5 shrink-0">
            <span className="flex items-baseline gap-1.5 leading-none">
              <span className={`text-4xl font-bold font-mono tabular-nums ${valueTextClass}`}>
                {value}
              </span>
              {unit && (
                <span className="text-sm font-medium text-muted-foreground/70">
                  {unit}
                </span>
              )}
            </span>
            {timestamp && (
              <span className="text-xs text-muted-foreground/60 mt-0.5">
                {formatRelativeTime(timestamp)}
              </span>
            )}
          </div>
        </div>

        {/* Status phrase row */}
        <div className="flex items-center justify-between mt-2.5 gap-2">
          <span className={`text-xs font-medium ${statusColor}`}>
            {statusPhrase}
          </span>
          {actionNudge && (
            <span className="text-xs font-semibold text-red-700 dark:text-red-400 bg-red-100/70 dark:bg-red-900/20 px-2 py-0.5 rounded-full">
              {actionNudge}
            </span>
          )}
        </div>
      </div>

      {/* Chart — flush with card edges */}
      {children}
    </div>
  )
}
