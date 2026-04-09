import { useState, useEffect } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useConnectionStatus, type ConnectionState } from "@/hooks/use-connection-status";

const statusConfig: Record<ConnectionState, { color: string; ring: string; label: string }> = {
  connected: {
    color: "bg-green-500",
    ring: "bg-green-500/30",
    label: "Live",
  },
  reconnecting: {
    color: "bg-amber-500",
    ring: "bg-amber-500/30",
    label: "Reconnecting",
  },
  disconnected: {
    color: "bg-red-500",
    ring: "bg-red-500/30",
    label: "Disconnected",
  },
};

function formatRelative(date: Date): string {
  const s = Math.floor((Date.now() - date.getTime()) / 1000);
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return `${h}h ago`;
}

export function ConnectionIndicator() {
  const { status, reconnectAttempt, lastDataAt, connectedAt } = useConnectionStatus();
  const config = statusConfig[status];
  const [, tick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 5000);
    return () => clearInterval(id);
  }, []);

  // Fall back to connectedAt when no vitals data has arrived yet (e.g. simulator
  // between ticks) so the tooltip confirms the connection is live immediately.
  const displayTime = lastDataAt ?? connectedAt;
  const tooltipText =
    status === "reconnecting" && reconnectAttempt > 0
      ? `${config.label} (attempt ${reconnectAttempt})`
      : displayTime
        ? `${config.label} · Last data ${formatRelative(displayTime)}`
        : `${config.label} · Waiting for data…`;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          className="flex cursor-default items-baseline gap-1.5 rounded-md px-2 text-xs text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:outline-none"
          role="status"
          aria-label={tooltipText}
          aria-live="polite"
          tabIndex={0}
        >
          <span className="relative inline-flex h-2 w-2 shrink-0" aria-hidden="true">
            {status !== "disconnected" && (
              <span className={`absolute inset-0 animate-ping rounded-full ${config.ring}`} />
            )}
            <span className={`relative inline-flex h-2 w-2 rounded-full ${config.color}`} />
          </span>
          <span className="hidden font-medium sm:inline">{config.label}</span>
        </div>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={8}>
        {tooltipText}
      </TooltipContent>
    </Tooltip>
  );
}
