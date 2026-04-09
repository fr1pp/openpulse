import { thresholdColors } from "@/components/charts/chart-config";
import type { ThresholdResult } from "@/lib/thresholds";

interface TooltipPayloadItem {
  dataKey?: string;
  value?: number | null;
  name?: string;
  color?: string;
  payload?: Record<string, unknown>;
  type?: string;
}

export interface VitalTooltipContentProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  /** Data keys to display in the tooltip (e.g. ['heartRate'] or ['bpSystolic', 'bpDiastolic']). */
  dataKeys: string[];
  /** Map from data key to display label. */
  labels: Record<string, string>;
  /** Map from data key to unit string. */
  units: Record<string, string>;
  /** Optional evaluator to show threshold status for the primary value. */
  evaluator?: (v: number | null) => ThresholdResult;
  /** Which data key to evaluate for threshold (defaults to first in dataKeys). */
  evaluateKey?: string;
}

function formatTooltipTime(isoString: string): string {
  const d = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / 86400000);

  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  if (diffDays === 0) return time;
  if (diffDays === 1) return `Yesterday ${time}`;

  const date = d.toLocaleDateString([], { month: "short", day: "numeric" });
  return `${date} ${time}`;
}

const LEVEL_DOT_COLOR: Record<string, string> = {
  normal: thresholdColors.normal,
  concerning: thresholdColors.concerning,
  critical: thresholdColors.critical,
};

/**
 * Clinically-aware chart tooltip.
 * Shows formatted timestamp, vital values with units,
 * and an optional threshold status dot for the primary reading.
 */
export function VitalTooltipContent({
  active,
  payload,
  dataKeys,
  labels,
  units,
  evaluator,
  evaluateKey,
}: VitalTooltipContentProps) {
  if (!active || !payload?.length) return null;

  const record = payload[0]?.payload;
  const recordedAt = record?.recordedAt as string | undefined;

  // Find the primary value to evaluate threshold
  const primaryKey = evaluateKey ?? dataKeys[0];
  const primaryValue = record?.[primaryKey] as number | null | undefined;
  const threshold =
    evaluator && primaryValue !== null && primaryValue !== undefined
      ? evaluator(primaryValue)
      : null;

  return (
    <div
      className="rounded-lg border border-border/50 bg-background px-3 py-2 text-xs shadow-xl"
      role="tooltip"
    >
      {/* Timestamp */}
      {recordedAt && (
        <div className="mb-1.5 text-muted-foreground">{formatTooltipTime(recordedAt)}</div>
      )}

      {/* Values */}
      <div className="flex flex-col gap-1">
        {dataKeys.map((key) => {
          const entry = payload.find((p) => p.dataKey === key || p.name === key);
          const value = entry?.value ?? (record?.[key] as number | null | undefined);
          if (value === null || value === undefined) return null;

          const label = labels[key] ?? key;
          const unit = units[key] ?? "";
          const isEvalKey = key === primaryKey;

          return (
            <div key={key} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5">
                {/* Threshold dot for primary value */}
                {isEvalKey && threshold && (
                  <span
                    className="inline-block h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: LEVEL_DOT_COLOR[threshold.level] ?? "#94a3b8" }}
                  />
                )}
                <span className="text-muted-foreground">{label}</span>
              </div>
              <span className="font-mono font-medium text-foreground tabular-nums">
                {typeof value === "number" && key === "temperature"
                  ? value.toFixed(1)
                  : typeof value === "number" && key === "spo2"
                    ? value.toFixed(1)
                    : Math.round(value as number)}
                <span className="ml-0.5 font-normal text-muted-foreground">{unit}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
