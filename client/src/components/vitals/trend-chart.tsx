import type { VitalKey, VitalReading } from "@openpulse/shared";

import {
  areaPath,
  linePath,
  readingPoints,
  scale,
  spacedLabels,
  thinRuns,
  timeTicks,
  typicalGap,
  yDomain,
  yTicks,
} from "@/lib/chart.ts";
import { clockTime, dayLabel } from "@/lib/format.ts";
import type { Concern } from "@/lib/triage.ts";
import { useWidth } from "@/lib/use-width.ts";

import { Bands } from "./bands.tsx";

const MARGIN = { top: 6, right: 8, bottom: 20, left: 34 };
const AXIS_TEXT = "fill-ink-2 text-[11px] tabular-nums";

interface TrendChartProps {
  vital: VitalKey;
  readings: readonly VitalReading[];
  height: number;
  // Draws where this concern left the normal range, and where it turned critical.
  concern?: Concern;
  // Names the crossings on the plot. Left off where the chart is too small to hold the words.
  labels?: boolean;
  caption?: string;
}

// A patient's recent readings for one vital, as a picture beside the words that describe it.
export function TrendChart({
  vital,
  readings,
  height,
  concern,
  labels = false,
  caption,
}: TrendChartProps) {
  const [ref, width] = useWidth<HTMLElement>();
  const points = readingPoints(readings, vital);
  const first = points[0];
  const last = points.at(-1);

  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = height - MARGIN.top - MARGIN.bottom;
  const domain = yDomain(vital, points);
  const start = first?.time ?? 0;
  const end = last?.time ?? 1;
  const x = scale([start, end], [MARGIN.left, MARGIN.left + plotWidth]);
  const y = scale(domain, [MARGIN.top + plotHeight, MARGIN.top]);
  const ticks = yTicks(vital, domain);
  const labelled = spacedLabels(ticks, y, 14);
  // A small chart has room for a point every few pixels; more turns the line into a scribble.
  const runs = thinRuns(points, typicalGap(points) * 3.5, plotWidth / 6);

  const crossings = concern
    ? [
        !concern.open && {
          time: concern.since,
          text: `${concern.side === "low" ? "Below" : "Above"} ${concern.threshold}`,
        },
        concern.criticalSince !== null &&
          concern.criticalSince > start && { time: concern.criticalSince, text: "Critical" },
      ].filter((crossing) => crossing !== false)
    : [];

  return (
    <figure ref={ref} aria-hidden="true">
      <div style={{ height }}>
        {width > 0 && last && (
          <svg width={width} height={height} className="block overflow-visible">
            <Bands vital={vital} domain={domain} y={y} x={MARGIN.left} width={plotWidth} />

            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={MARGIN.left}
                  x2={MARGIN.left + plotWidth}
                  y1={y(tick)}
                  y2={y(tick)}
                  stroke="var(--grid)"
                />
                {labelled.has(tick) && (
                  <text
                    x={MARGIN.left - 7}
                    y={y(tick)}
                    dy="0.32em"
                    textAnchor="end"
                    className={AXIS_TEXT}
                  >
                    {tick}
                  </text>
                )}
              </g>
            ))}

            {timeTicks(start, end, Math.max(2, Math.floor(plotWidth / 90)))
              .filter(
                (tick) => x(tick) > MARGIN.left + 18 && x(tick) < MARGIN.left + plotWidth - 18,
              )
              .map((tick) => (
                <text
                  key={tick}
                  x={x(tick)}
                  y={height - 5}
                  textAnchor="middle"
                  className={AXIS_TEXT}
                >
                  {end - start > 36 * 3_600_000 ? dayLabel(tick) : clockTime(tick)}
                </text>
              ))}

            <rect
              x={MARGIN.left}
              y={MARGIN.top}
              width={plotWidth}
              height={plotHeight}
              fill="none"
              stroke="var(--edge)"
              strokeWidth={2}
            />

            {crossings.map((crossing, index) => {
              const onRight = x(crossing.time) > MARGIN.left + plotWidth * 0.6;
              return (
                <g key={crossing.text}>
                  <line
                    x1={x(crossing.time)}
                    x2={x(crossing.time)}
                    y1={MARGIN.top}
                    y2={MARGIN.top + plotHeight}
                    stroke="var(--ink)"
                    strokeDasharray="3 3"
                  />
                  {labels && (
                    <text
                      x={x(crossing.time) + (onRight ? -6 : 6)}
                      y={MARGIN.top + 14 + index * 15}
                      textAnchor={onRight ? "end" : "start"}
                      className="fill-ink text-[11px] font-bold"
                    >
                      {crossing.text}
                    </text>
                  )}
                </g>
              );
            })}

            {runs.map((run) =>
              run.some((point) => point.max !== point.min) ? (
                <path
                  key={`spread-${run[0]!.time}`}
                  d={areaPath(
                    run.map((point) => [x(point.time), y(point.max)] as const),
                    run.map((point) => [x(point.time), y(point.min)] as const),
                  )}
                  fill="var(--ink)"
                  opacity={0.12}
                />
              ) : null,
            )}
            {runs.map((run) => (
              <path
                key={run[0]!.time}
                d={linePath(run.map((point) => [x(point.time), y(point.avg)] as const))}
                fill="none"
                stroke="var(--ink)"
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
            <circle
              cx={x(last.time)}
              cy={y(last.avg)}
              r={5}
              fill="var(--main)"
              stroke="var(--edge)"
              strokeWidth={2}
            />
          </svg>
        )}
      </div>
      {caption && <figcaption className="mt-1 text-xs text-ink-2">{caption}</figcaption>}
    </figure>
  );
}
