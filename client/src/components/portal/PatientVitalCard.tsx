import type { ThresholdLevel } from "@openpulse/shared";

import { formatRelativeTime } from "@/lib/vitals-format";

import { CARD_TINT, STATUS_PHRASES, STATUS_TEXT_COLOR, ACTION_NUDGE } from "./portal-status";

interface PatientVitalCardProps {
  label: string;
  value: string;
  unit?: string;
  valueTextClass: string;
  level: ThresholdLevel | "unknown";
  timestamp?: string;
  headerActions?: React.ReactNode;
  children?: React.ReactNode;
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
  const statusPhrase = STATUS_PHRASES[level];
  const statusColor = STATUS_TEXT_COLOR[level];
  const actionNudge = ACTION_NUDGE[level];

  return (
    <div className={`overflow-hidden rounded-2xl border shadow-sm ${CARD_TINT[level]}`}>
      {/* Header: label + time selector (left), value + unit + timestamp (right) */}
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col items-start gap-2">
            <span className="text-[11px] leading-snug font-semibold tracking-wide text-muted-foreground uppercase">
              {label}
            </span>
            {headerActions}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="flex items-baseline gap-1.5 leading-none">
              <span className={`font-mono text-4xl font-bold tabular-nums ${valueTextClass}`}>
                {value}
              </span>
              {unit && <span className="text-sm font-medium text-muted-foreground/80">{unit}</span>}
            </span>
            {timestamp && (
              <span className="text-xs text-muted-foreground/75">
                {formatRelativeTime(timestamp)}
              </span>
            )}
          </div>
        </div>

        {/* Status phrase row */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className={`text-xs font-medium ${statusColor}`}>{statusPhrase}</span>
          {actionNudge && (
            <span className="rounded-full bg-red-100/70 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-900/20 dark:text-red-400">
              {actionNudge}
            </span>
          )}
        </div>
      </div>

      {/* Chart — flush with card edges */}
      {children}
    </div>
  );
}
