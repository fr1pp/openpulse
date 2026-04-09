import { Bell } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useSimulatorEvents } from "@/hooks/use-simulator-events";
import { cn } from "@/lib/utils";

// Simulator lifecycle events are internal artifacts, not clinical observations.
const HIDDEN_EVENT_TYPES = new Set(["scenario_started", "scenario_ended"]);

const EVENT_DOT: Record<string, string> = {
  threshold_entered: "bg-amber-400",
  threshold_exited: "bg-emerald-400",
  anomaly_started: "bg-red-500",
  anomaly_resolved: "bg-emerald-400",
};

const EVENT_LABEL: Record<string, string> = {
  threshold_entered: "Warning",
  threshold_exited: "Resolved",
  anomaly_started: "Critical",
  anomaly_resolved: "Resolved",
};

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "--:--:--";
  }
}

export function RecentAlertsPanel() {
  const { events, clearEvents } = useSimulatorEvents();
  const visibleEvents = events.filter((e) => !HIDDEN_EVENT_TYPES.has(e.type));

  return (
    <div className="flex h-[280px] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm lg:h-[705.4px]">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-border/50 px-5 py-4">
        <h2 className="text-sm font-semibold tracking-tight text-foreground">Events</h2>
        {visibleEvents.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs text-muted-foreground/75 hover:text-foreground"
            onClick={clearEvents}
          >
            Clear
          </Button>
        )}
      </div>

      {/* Timeline feed */}
      <ScrollArea className="min-h-0 flex-1">
        {visibleEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <Bell className="h-6 w-6 text-muted-foreground/35" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">No events yet</p>
              <p className="mx-auto max-w-[22ch] text-xs leading-relaxed text-muted-foreground/70">
                Threshold crossings and anomalies appear here in real time.
              </p>
            </div>
          </div>
        ) : (
          <div>
            {visibleEvents.map((event, i) => {
              const dotClass = EVENT_DOT[event.type] ?? "bg-border";
              const label = EVENT_LABEL[event.type] ?? "Event";
              return (
                <div
                  key={`${event.timestamp}-${event.patientId}-${i}`}
                  className="flex items-start gap-3 border-b border-border/30 px-4 py-3 last:border-0"
                >
                  {/* Timestamp */}
                  <time
                    dateTime={event.timestamp}
                    className="w-14 shrink-0 pt-px font-mono text-[10px] text-muted-foreground/70 tabular-nums"
                  >
                    {formatTime(event.timestamp)}
                  </time>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs leading-tight font-medium text-foreground">
                      {event.patientName}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground/80">
                      {event.message}
                    </p>
                  </div>

                  {/* Status dot */}
                  <span
                    className={cn("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", dotClass)}
                    aria-label={label}
                    role="img"
                  />
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
