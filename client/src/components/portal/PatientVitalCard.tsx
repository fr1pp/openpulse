import type { ThresholdLevel } from '@openpulse/shared'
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

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const seconds = Math.floor(diffMs / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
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
    <div className={`rounded-2xl shadow-sm overflow-hidden ${CARD_TINT[level]}`}>
      {/* Header — matches clinician layout: label+range left, value right */}
      <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">{label}</span>
          {headerActions}
        </div>
        <div className="flex flex-col items-end gap-0.5">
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

      {/* Chart — flush with card edges */}
      {children}
    </div>
  )
}
