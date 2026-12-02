import { classify, formatVital, MEASURE_INFO, RANGES, VITAL_LABEL } from "@openpulse/shared";
import type { TimeRange, VitalKey } from "@openpulse/shared";
import { Slider, SliderControl, SliderThumb, SliderTrack } from "@ui-sdk/react/slider";
import { useId } from "react";
import type { PointerEvent } from "react";

import {
  areaPath,
  linePath,
  nearestIndex,
  scale,
  segments,
  spacedLabels,
  timeTicks,
  timeWindow,
  yDomain,
  yTicks,
} from "@/lib/chart.ts";
import type { PlotPoint } from "@/lib/chart.ts";
import { clockTime, dateAndTime, dayLabel } from "@/lib/format.ts";
import { useWidth } from "@/lib/use-width.ts";

import { Bands } from "./bands.tsx";

const MARGIN = { top: 12, right: 14, bottom: 22, left: 40 };
export const PLOT_INSET = MARGIN.left + MARGIN.right;
// Below a plot that leaves the time axis to the one under it.
const BARE_BOTTOM = 6;

const UNIT: Record<VitalKey, string> = {
  heartRate: MEASURE_INFO.heartRate.unit,
  bpSystolic: MEASURE_INFO.bloodPressure.unit,
  bpDiastolic: MEASURE_INFO.bloodPressure.unit,
  spo2: MEASURE_INFO.spo2.unit,
  temperature: MEASURE_INFO.temperature.unit,
};

interface VitalChartProps {
  vital: VitalKey;
  points: readonly PlotPoint[];
  range: TimeRange;
  bucketSeconds: number;
  now: number;
  height: number;
  title?: string;
  timeAxis: boolean;
  // The time under the pointer or the keyboard, shared by every chart on the board.
  cursor: number | null;
  onCursor: (time: number | null) => void;
}

export function VitalChart({
  vital,
  points,
  range,
  bucketSeconds,
  now,
  height,
  title,
  timeAxis,
  cursor,
  onCursor,
}: VitalChartProps) {
  const [ref, width] = useWidth();
  const clipId = useId();
  const info = RANGES[range];
  const label = VITAL_LABEL[vital];
  const unit = UNIT[vital];

  const domain = yDomain(vital, points);

  const { start, end, maxGap } = timeWindow(points, range, now, bucketSeconds);
  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = height - MARGIN.top - (timeAxis ? MARGIN.bottom : BARE_BOTTOM);
  const x = scale([start, end], [MARGIN.left, MARGIN.left + plotWidth]);
  const y = scale(domain, [MARGIN.top + plotHeight, MARGIN.top]);

  const ticks = yTicks(vital, domain);
  const labelled = spacedLabels(ticks, y, 14);
  const runs = segments(points, maxGap);
  const hasEnvelope = points.some((point) => point.max !== point.min);
  const first = points[0];
  const last = points.at(-1);
  // Before the first reading the plot is empty because nothing was recorded, so it says so.
  const unrecorded = first && first.time - start > maxGap ? x(first.time) - MARGIN.left : 0;
  const active = cursor === null ? -1 : nearestIndex(points, cursor);
  const current = points[active] ?? null;

  // The scrubber counts buckets across the whole range, so its thumb sits where the time is.
  const bucket = bucketSeconds * 1000;
  const steps = Math.round((end - start) / bucket);
  const stepOf = (time: number) =>
    Math.max(0, Math.min(steps, Math.round((time - start) / bucket)));
  const describe = (point: PlotPoint) =>
    `${dateAndTime(point.time)}: ${formatVital(vital, point.avg)} ${unit}, ${classify(vital, point.avg)}`;

  const scrubTo = (step: number, byKeyboard: boolean) => {
    let index = nearestIndex(points, start + step * bucket);
    const from = active < 0 ? points.length - 1 : active;
    // Readings can be further apart than one step, so a key press always reaches the next one.
    if (byKeyboard && index === from && points[from]) {
      index += Math.sign(step - stepOf(points[from].time));
    }
    onCursor(points[Math.max(0, Math.min(points.length - 1, index))]?.time ?? null);
  };

  // Touches and drags belong to the slider. Answering them here as well gave two sources for
  // the cursor on each move, and it flickered between neighbouring points.
  const onHover = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse" || event.buttons !== 0) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - bounds.left) / Math.max(1, bounds.width);
    onCursor(points[nearestIndex(points, start + ratio * (end - start))]?.time ?? null);
  };

  return (
    <div>
      {title && (
        <p className="pt-2 eyebrow" style={{ paddingInlineStart: MARGIN.left }}>
          {title}
        </p>
      )}
      <div ref={ref} className="relative select-none" style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} aria-hidden="true" className="block overflow-visible">
            <clipPath id={clipId}>
              <rect x={MARGIN.left} y={MARGIN.top} width={plotWidth} height={plotHeight} />
            </clipPath>

            <Bands vital={vital} domain={domain} y={y} x={MARGIN.left} width={plotWidth} />
            {unrecorded > 0 && (
              <g>
                <rect
                  x={MARGIN.left}
                  y={MARGIN.top}
                  width={unrecorded}
                  height={plotHeight}
                  fill="var(--sunken)"
                />
                {unrecorded > 76 && (
                  <text
                    x={MARGIN.left + unrecorded / 2}
                    y={MARGIN.top + plotHeight / 2}
                    dy="0.32em"
                    textAnchor="middle"
                    className="fill-ink-2 text-[11px] font-bold"
                  >
                    No readings
                  </text>
                )}
              </g>
            )}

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
                    x={MARGIN.left - 8}
                    y={y(tick)}
                    dy="0.32em"
                    textAnchor="end"
                    className="fill-ink-2 text-[11px] tabular-nums"
                  >
                    {tick}
                  </text>
                )}
              </g>
            ))}

            {(timeAxis ? timeTicks(start, end, Math.max(2, Math.floor(plotWidth / 110))) : []).map(
              (tick) => {
                // A label centred on a tick at the right edge would run off the card.
                const atEdge = x(tick) > MARGIN.left + plotWidth - 28;
                return (
                  <text
                    key={tick}
                    x={atEdge ? MARGIN.left + plotWidth + MARGIN.right - 4 : x(tick)}
                    y={height - 6}
                    textAnchor={atEdge ? "end" : "middle"}
                    className="fill-ink-2 text-[11px] tabular-nums"
                  >
                    {range === "7d" ? dayLabel(tick) : clockTime(tick)}
                  </text>
                );
              },
            )}

            <rect
              x={MARGIN.left}
              y={MARGIN.top}
              width={plotWidth}
              height={plotHeight}
              fill="none"
              stroke="var(--edge)"
              strokeWidth={2}
            />

            <g clipPath={`url(#${clipId})`}>
              {hasEnvelope &&
                runs.map((run) => (
                  <path
                    key={run[0]!.time}
                    d={areaPath(
                      run.map((point) => [x(point.time), y(point.max)] as const),
                      run.map((point) => [x(point.time), y(point.min)] as const),
                    )}
                    fill="var(--ink)"
                    opacity={0.12}
                  />
                ))}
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
            </g>

            {current && (
              <line
                x1={x(current.time)}
                x2={x(current.time)}
                y1={MARGIN.top}
                y2={MARGIN.top + plotHeight}
                stroke="var(--edge)"
              />
            )}
            {(current ?? last) && (
              <circle
                cx={x((current ?? last)!.time)}
                cy={y((current ?? last)!.avg)}
                r={5}
                fill="var(--main)"
                stroke="var(--edge)"
                strokeWidth={2}
              />
            )}
          </svg>
        )}

        {points.length === 0 && (
          <p className="absolute inset-0 grid place-items-center text-sm text-ink-2">
            No readings in this period
          </p>
        )}

        <Slider
          min={0}
          max={Math.max(1, steps)}
          step={1}
          value={current ? stepOf(current.time) : Math.max(1, steps)}
          disabled={points.length === 0}
          format={(step) => {
            const point = points[nearestIndex(points, start + step * bucket)];
            return point ? describe(point) : "No readings";
          }}
          onValueChange={(step, details) => scrubTo(step, details.source === "keyboard")}
          // Only a move to another control clears it. A tap on iOS can drop focus to the page
          // after the press, and the reading tapped on has to stay.
          onBlur={(event) => {
            if (event.relatedTarget instanceof Element) onCursor(null);
          }}
          className="scrubber"
          style={{ left: MARGIN.left, top: MARGIN.top, width: plotWidth, height: plotHeight }}
        >
          <SliderControl
            onPointerMove={onHover}
            onPointerLeave={(event) => event.pointerType === "mouse" && onCursor(null)}
          >
            <SliderTrack>
              <SliderThumb aria-label={`${label} reading, ${info.description.toLowerCase()}`} />
            </SliderTrack>
          </SliderControl>
        </Slider>
      </div>
    </div>
  );
}
