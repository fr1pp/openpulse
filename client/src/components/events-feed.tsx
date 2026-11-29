import type { ClinicalEvent, Status } from "@openpulse/shared";
import { Link } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";
import {
  Timeline,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "@ui-sdk/react/timeline";
import { Activity, BellOff } from "lucide-react";

import { preciseTime } from "@/lib/format.ts";

import { EmptyState } from "./ui/feedback.tsx";
import { StatusIcon } from "./vitals/status.tsx";

function tone(event: ClinicalEvent): Status | "simulator" {
  switch (event.type) {
    case "threshold_worsened":
      return event.measureLevel ?? event.level;
    case "anomaly_started":
      return "concerning";
    case "threshold_improved":
    case "anomaly_resolved":
      return "normal";
    default:
      return "simulator";
  }
}

export function EventsFeed({ events, label }: { events: readonly ClinicalEvent[]; label: string }) {
  if (events.length === 0) {
    return (
      <EmptyState icon={BellOff} title="Nothing to report" compact>
        Threshold crossings and unusual readings show here as they happen.
      </EmptyState>
    );
  }

  return (
    <Timeline aria-label={label} className="flex flex-col">
      {events.map((event) => {
        const eventTone = tone(event);
        return (
          <TimelineItem
            key={event.id}
            value={event.id}
            className="row grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 py-2.5"
          >
            <TimelineMarker className="mt-0.5">
              {eventTone === "simulator" ? (
                <Activity className="size-4 text-ink-2" />
              ) : (
                <StatusIcon status={eventTone} />
              )}
            </TimelineMarker>
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <TimelineTitle className="text-sm font-semibold">
                  <Button
                    data-variant="link"
                    render={
                      <Link to="/patients/$patientId" params={{ patientId: event.patientId }} />
                    }
                  >
                    {event.patientName}
                  </Button>
                </TimelineTitle>
                <TimelineTime
                  dateTime={event.at}
                  className="shrink-0 text-xs text-ink-2 tabular-nums"
                >
                  {preciseTime(event.at)}
                </TimelineTime>
              </div>
              <TimelineDescription className="text-sm text-ink-2">
                {event.message}
              </TimelineDescription>
            </div>
          </TimelineItem>
        );
      })}
    </Timeline>
  );
}
