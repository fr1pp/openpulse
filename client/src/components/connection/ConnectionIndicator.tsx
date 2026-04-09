import { useState, useEffect } from 'react'
import {
  useConnectionStatus,
  type ConnectionState,
} from '@/hooks/use-connection-status'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

const statusConfig: Record<
  ConnectionState,
  { color: string; ring: string; label: string }
> = {
  connected: {
    color: 'bg-green-500',
    ring: 'bg-green-500/30',
    label: 'Live',
  },
  reconnecting: {
    color: 'bg-amber-500',
    ring: 'bg-amber-500/30',
    label: 'Reconnecting',
  },
  disconnected: {
    color: 'bg-red-500',
    ring: 'bg-red-500/30',
    label: 'Disconnected',
  },
}

function formatRelative(date: Date): string {
  const s = Math.floor((Date.now() - date.getTime()) / 1000)
  if (s < 5) return 'just now'
  if (s < 60) return `${s}s ago`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  return `${h}h ago`
}

export function ConnectionIndicator() {
  const { status, reconnectAttempt, lastDataAt } = useConnectionStatus()
  const config = statusConfig[status]
  const [, tick] = useState(0)

  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 5000)
    return () => clearInterval(id)
  }, [])

  const tooltipText =
    status === 'reconnecting' && reconnectAttempt > 0
      ? `${config.label} (attempt ${reconnectAttempt})`
      : lastDataAt
        ? `${config.label} · Last data ${formatRelative(lastDataAt)}`
        : `${config.label} · Waiting for data…`

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          className="flex items-baseline gap-1.5 px-2 rounded-md text-xs text-muted-foreground cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
          role="status"
          aria-label={tooltipText}
          aria-live="polite"
          tabIndex={0}
        >
          <span className="relative inline-flex h-2 w-2 shrink-0 translate-y-[-1px]" aria-hidden="true">
            {status !== 'disconnected' && (
              <span className={`absolute inset-0 rounded-full animate-ping ${config.ring}`} />
            )}
            <span className={`relative inline-flex h-2 w-2 rounded-full ${config.color}`} />
          </span>
          <span className="hidden sm:inline font-medium">{config.label}</span>
        </div>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={8}>
        {tooltipText}
      </TooltipContent>
    </Tooltip>
  )
}
