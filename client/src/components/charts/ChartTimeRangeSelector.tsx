import type { TimeRange } from '@openpulse/shared'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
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

export function ChartTimeRangeSelector({ value, onChange, className }: ChartTimeRangeSelectorProps) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(v) => {
        if (v) onChange(v as TimeRange)
      }}
      variant="outline"
      size="sm"
      className={cn('h-7 sm:h-8', className)}
      aria-label="Select time range"
    >
      {RANGES.map(({ value: rangeValue, label }) => (
        <ToggleGroupItem
          key={rangeValue}
          value={rangeValue}
          className="px-2 sm:px-2.5 text-[10px] sm:text-xs font-base tracking-wide"
        >
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
