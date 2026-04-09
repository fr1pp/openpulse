import { ChevronRight } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useSimulatorEvents } from "@/hooks/use-simulator-events";
import { cn } from "@/lib/utils";

const eventStyles: Record<string, { label: string; fullLabel: string; className: string }> = {
  threshold_entered: {
    label: "warn",
    fullLabel: "Threshold Crossed",
    className: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  },
  threshold_exited: {
    label: "ok",
    fullLabel: "Threshold Normal",
    className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  anomaly_started: {
    label: "alert",
    fullLabel: "Anomaly Detected",
    className: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  },
  anomaly_resolved: {
    label: "ok",
    fullLabel: "Anomaly Resolved",
    className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  scenario_started: {
    label: "start",
    fullLabel: "Scenario Started",
    className: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  },
  scenario_ended: {
    label: "end",
    fullLabel: "Scenario Ended",
    className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
};

const fallbackStyle = {
  label: "?",
  fullLabel: "Unknown Event",
  className: "bg-muted text-muted-foreground",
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

export function EventLog() {
  const { events, clearEvents } = useSimulatorEvents();
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  function toggleExpand(index: number) {
    setExpandedIndex((prev) => (prev === index ? null : index));
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <span className="text-[11px] font-semibold tracking-widest text-muted-foreground/70 uppercase">
            Events
          </span>
          {events.length > 0 && (
            <>
              <span className="text-[11px] text-muted-foreground/75 tabular-nums">
                {events.length}
              </span>
              <span className="text-[10px] text-muted-foreground/65">newest first</span>
            </>
          )}
        </div>
        {events.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => {
              clearEvents();
              setExpandedIndex(null);
            }}
          >
            Clear
          </Button>
        )}
      </div>

      <ScrollArea className="h-[320px] rounded-md bg-card ring-1 ring-border">
        {events.length === 0 ? (
          <div className="flex h-[320px] items-center justify-center text-sm text-muted-foreground">
            No events yet
          </div>
        ) : (
          <div>
            {events.map((event, i) => {
              const style = eventStyles[event.type] ?? fallbackStyle;
              const isExpanded = expandedIndex === i;

              return (
                <div
                  key={`${event.timestamp}-${event.patientId}-${i}`}
                  className={cn(
                    "cursor-pointer transition-colors hover:bg-muted/40",
                    i % 2 === 1 ? "bg-muted/20" : "",
                    isExpanded && "bg-accent/60"
                  )}
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleExpand(i)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleExpand(i);
                    }
                  }}
                >
                  {/* Main row */}
                  <div className="flex items-center gap-2 px-3 py-2">
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium ${style.className}`}
                    >
                      {style.label}
                    </span>
                    <span className="flex-1 truncate text-xs font-medium">{event.patientName}</span>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                      {formatTime(event.timestamp)}
                    </span>
                    <ChevronRight
                      className={cn(
                        "ml-auto h-3 w-3 shrink-0 text-muted-foreground/40 transition-transform duration-200",
                        isExpanded && "rotate-90"
                      )}
                    />
                  </div>

                  {/* Expandable detail */}
                  <div
                    className={cn(
                      "grid transition-[grid-template-rows] duration-200 ease-out",
                      isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    )}
                  >
                    <div className="overflow-hidden">
                      <div className="mx-2 border-t border-border/40 px-3 pt-2 pb-3">
                        <p className="text-xs leading-relaxed text-foreground/80">
                          {event.message}
                        </p>
                        <span className="mt-1.5 block text-[11px] text-muted-foreground">
                          {style.fullLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
