import { thresholdBandColors } from "@/components/charts/chart-config";

/**
 * Zone swatch opacity at legend scale — higher than chart band opacity so
 * swatches are visible at 12px size. Chart bands sit at 6-7% to avoid
 * obscuring the data line; legend swatches use 30% for clear readability.
 */
const SWATCH_OPACITY = 0.3;

const ZONES = [
  { label: "Normal", color: thresholdBandColors.normal },
  { label: "Warning", color: thresholdBandColors.concerning },
  { label: "Critical", color: thresholdBandColors.critical },
];

/**
 * Shared legend explaining zone colors for all vital charts.
 * Rendered once above the chart stack — applies to both real-time and historical views.
 */
export function ChartZoneLegend() {
  return (
    <div
      className="flex items-center gap-4 text-xs text-muted-foreground"
      role="list"
      aria-label="Chart zone legend"
    >
      {ZONES.map((z) => (
        <div key={z.label} className="flex items-center gap-1.5" role="listitem">
          <span
            className="inline-block h-3 w-3 rounded-sm"
            style={{ backgroundColor: z.color, opacity: SWATCH_OPACITY }}
            aria-hidden="true"
          />
          <span>{z.label}</span>
        </div>
      ))}
    </div>
  );
}
