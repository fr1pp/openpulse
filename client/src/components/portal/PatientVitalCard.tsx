import type { ThresholdLevel } from '@openpulse/shared'
import { formatRelativeTime } from '@/lib/vitals-format'
import { CARD_TINT } from './portal-status'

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
  return (
    <div className={`rounded-2xl border shadow-sm overflow-hidden ${CARD_TINT[level]}`}>
      {/* Header: label + time selector (left), value + unit + timestamp (right) */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col items-start gap-1.5">
            <span className="text-base font-medium text-muted-foreground leading-snug">{label}</span>
            {headerActions}
          </div>
          <div className="flex flex-col items-end gap-0.5 shrink-0">
            <span className="flex items-baseline gap-1.5 leading-none">
              <span className={`text-3xl font-bold font-mono tabular-nums ${valueTextClass}`}>
                {value}
              </span>
              {unit && (
                <span className="text-sm font-medium text-muted-foreground/60">
                  {unit}
                </span>
              )}
            </span>
            {timestamp && (
              <span className="text-[11px] text-muted-foreground/60">
                {formatRelativeTime(timestamp)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Chart — flush with card edges */}
      {children}
    </div>
  )
}
