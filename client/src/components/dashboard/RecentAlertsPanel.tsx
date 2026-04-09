import { Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useSimulatorEvents } from '@/hooks/use-simulator-events'
import { cn } from '@/lib/utils'

const EVENT_STYLES: Record<string, { label: string; className: string }> = {
  threshold_entered: {
    label: 'warn',
    className: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  },
  threshold_exited: {
    label: 'ok',
    className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  anomaly_started: {
    label: 'alert',
    className: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  },
  anomaly_resolved: {
    label: 'ok',
    className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  scenario_started: {
    label: 'start',
    className: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  },
  scenario_ended: {
    label: 'end',
    className: 'bg-muted text-muted-foreground',
  },
}

const FALLBACK_STYLE = { label: '?', className: 'bg-muted text-muted-foreground' }

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  } catch {
    return '--:--:--'
  }
}

export function RecentAlertsPanel() {
  const { events, clearEvents } = useSimulatorEvents()

  return (
    <Card className="flex flex-col pb-0">
      <CardHeader className="flex flex-row items-center justify-between pb-1 shrink-0">
        <CardTitle className="text-base font-semibold">Recent Events</CardTitle>
        {events.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground transition-colors duration-150"
            onClick={clearEvents}
          >
            Clear
          </Button>
        )}
      </CardHeader>
      <CardContent className="p-0 flex-1 min-h-0 border-t">
        <ScrollArea className="h-[450px]">
          {events.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 h-full min-h-[200px] text-center px-6 py-12">
              <Bell className="h-7 w-7 text-muted-foreground/25" aria-hidden="true" />
              <p className="text-sm font-medium text-muted-foreground">No events yet</p>
              <p className="text-xs text-muted-foreground/60 leading-relaxed">
                Threshold crossings and anomalies will appear here in real time.
              </p>
            </div>
          ) : (
            <div>
              {events.map((event, i) => {
                const style = EVENT_STYLES[event.type] ?? FALLBACK_STYLE
                return (
                  <div
                    key={`${event.timestamp}-${event.patientId}-${i}`}
                    className="flex items-start gap-3 px-4 py-2.5 border-b border-border/40 last:border-0"
                  >
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-1.5 py-0.5 text-[11px] font-medium shrink-0 mt-0.5',
                        style.className
                      )}
                    >
                      {style.label}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-foreground truncate">
                        {event.patientName}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                        {event.message}
                      </div>
                    </div>
                    <time
                      dateTime={event.timestamp}
                      className="text-[11px] text-muted-foreground font-mono tabular-nums shrink-0 mt-0.5"
                    >
                      {formatTime(event.timestamp)}
                    </time>
                  </div>
                )
              })}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
