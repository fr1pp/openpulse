import { cx, relativeTime } from "@/lib/format.ts";
import { useLiveStatus } from "@/lib/live-connection.ts";
import type { LiveStatus } from "@/lib/live.ts";
import { useNow } from "@/lib/use-now.ts";

const LABEL: Record<LiveStatus, string> = {
  idle: "Offline",
  connecting: "Connecting",
  live: "Live",
  reconnecting: "Reconnecting",
};

const DOT: Record<LiveStatus, string> = {
  idle: "bg-ink-2",
  connecting: "bg-concerning",
  live: "bg-normal",
  reconnecting: "bg-concerning",
};

export function ConnectionBadge({ className }: { className?: string }) {
  const { status, lastMessageAt } = useLiveStatus();
  const now = useNow(10_000);
  const detail =
    status === "live" && lastMessageAt
      ? `Last reading ${relativeTime(new Date(lastMessageAt).toISOString(), now)}`
      : status === "live"
        ? "Waiting for the next reading"
        : "Readings may be out of date";

  return (
    <output
      title={detail}
      className={cx("inline-flex items-center gap-2 text-xs font-semibold text-ink-2", className)}
    >
      <span aria-hidden="true" className={cx("size-2 rounded-full", DOT[status])} />
      {LABEL[status]}
      <span className="sr-only">. {detail}</span>
    </output>
  );
}
