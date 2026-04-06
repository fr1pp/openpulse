import type { TimeRange } from '@openpulse/shared'
import { cn } from '@/lib/utils'

const RANGES: { value: TimeRange; label: string }[] = [
  { value: '1h', label: '1H' },
  { value: '6h', label: '6H' },
  { value: '1d', label: '1D' },
  { value: '7d', label: '7D' },
]

export interface ChartTimeRangeSelectorProps {
  value: TimeRange
  onChange: (range: TimeRange) => void
  className?: string
}

/**
 * Compact inline button group for time range selection.
 * Designed to sit next to a metric label in a header row.
 */
export function ChartTimeRangeSelector({ value, onChange, className }: ChartTimeRangeSelectorProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-md border border-border/60 bg-muted/30 p-px',
        className,
      )}
      role="group"
      aria-label="Select time range"
    >
      {RANGES.map(({ value: rangeValue, label }) => {
        const isActive = value === rangeValue
        return (
          <button
            key={rangeValue}
            type="button"
            onClick={() => onChange(rangeValue)}
            className={cn(
              'min-h-[26px] min-w-[32px] px-1.5 text-[11px] font-semibold tracking-wide transition-colors duration-100',
              'first:rounded-l-[5px] last:rounded-r-[5px]',
              isActive
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground/70 hover:text-foreground hover:bg-muted/50',
            )}
            aria-pressed={isActive}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
