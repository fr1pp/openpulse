import { bands, classify, formatVital, MEASURE_INFO, RANGES, VITAL_LABEL } from "@openpulse/shared";
import type { HistoryPoint, Measure, TimeRange, VitalKey } from "@openpulse/shared";
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@ui-sdk/react/scroll-area";
import { Slider, SliderControl, SliderThumb, SliderTrack } from "@ui-sdk/react/slider";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";

import {
  areaPath,
  linePath,
  nearestIndex,
  plotPoints,
  scale,
  segments,
  spacedLabels,
  timeTicks,
  yDomain,
  yTicks,
} from "@/lib/chart.ts";
import type { PlotPoint } from "@/lib/chart.ts";
import { clockTime, dateAndTime, dayLabel } from "@/lib/format.ts";

import { StatusChip, StatusIcon } from "./status.tsx";

const MARGIN = { top: 8, right: 14, bottom: 22, left: 38 };
// Below a plot that leaves the time axis to the one under it.
const BARE_BOTTOM = 6;

const UNIT: Record<VitalKey, string> = {
  heartRate: MEASURE_INFO.heartRate.unit,
  bpSystolic: MEASURE_INFO.bloodPressure.unit,
  bpDiastolic: MEASURE_INFO.bloodPressure.unit,
  spo2: MEASURE_INFO.spo2.unit,
  temperature: MEASURE_INFO.temperature.unit,
};

const BAND_OPACITY = { normal: 0.06, concerning: 0.1, critical: 0.1 } as const;

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    setWidth(element.clientWidth);
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

interface VitalChartProps {
  vital: VitalKey;
  history: readonly HistoryPoint[];
  range: TimeRange;
  now: number;
  height?: number;
  title?: string;
  timeAxis?: boolean;
}

export function VitalChart({
  vital,
  history,
  range,
  now,
  height = 200,
  title,
  timeAxis = true,
}: VitalChartProps) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);
  const clipId = useId();
  const info = RANGES[range];
  const label = VITAL_LABEL[vital];
  const unit = UNIT[vital];

  const points = useMemo(() => plotPoints(history, vital), [history, vital]);
  const domain = useMemo(() => yDomain(vital, points), [vital, points]);

  const start = now - info.seconds * 1000;
  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = height - MARGIN.top - (timeAxis ? MARGIN.bottom : BARE_BOTTOM);
  const x = scale([start, now], [MARGIN.left, MARGIN.left + plotWidth]);
  const y = scale(domain, [MARGIN.top + plotHeight, MARGIN.top]);

  const ticks = yTicks(vital, domain);
  const labelled = spacedLabels(ticks, y, 14);
  const runs = segments(points, info.bucketSeconds * 1000 * 3.5);
  const hasEnvelope = points.some((point) => point.max !== point.min);
  const last = points.at(-1);
  const current = active === null ? null : (points[active] ?? null);

  // The scrubber counts buckets across the whole range, so its thumb sits where the time is.
  const bucket = info.bucketSeconds * 1000;
  const steps = Math.round((now - start) / bucket);
  const stepOf = (time: number) =>
    Math.max(0, Math.min(steps, Math.round((time - start) / bucket)));
  const describe = (point: PlotPoint) =>
    `${dateAndTime(point.time)}: ${formatVital(vital, point.avg)} ${unit}, ${classify(vital, point.avg)}`;

  const scrubTo = (step: number, byKeyboard: boolean) => {
    let index = nearestIndex(points, start + step * bucket);
    const from = active ?? points.length - 1;
    // Readings can be further apart than one step, so a key press always reaches the next one.
    if (byKeyboard && index === from && points[from]) {
      index += Math.sign(step - stepOf(points[from].time));
    }
    setActive(index < 0 ? null : Math.max(0, Math.min(points.length - 1, index)));
  };

  const onHover = (event: PointerEvent<HTMLElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - bounds.left) / Math.max(1, bounds.width);
    const index = nearestIndex(points, start + ratio * (now - start));
    setActive(index < 0 ? null : index);
  };

  return (
    <div>
      {title && <p className="px-5 pb-1 eyebrow">{title}</p>}
      <div ref={ref} className="relative select-none" style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} aria-hidden="true" className="block overflow-visible">
            <clipPath id={clipId}>
              <rect x={MARGIN.left} y={MARGIN.top} width={plotWidth} height={plotHeight} />
            </clipPath>

            {bands(vital, domain[0], domain[1]).map((band) => (
              <rect
                key={band.from}
                x={MARGIN.left}
                width={plotWidth}
                y={y(band.to)}
                height={y(band.from) - y(band.to)}
                fill={`var(--${band.level})`}
                opacity={BAND_OPACITY[band.level]}
              />
            ))}

            {ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={MARGIN.left}
                  x2={MARGIN.left + plotWidth}
                  y1={y(tick)}
                  y2={y(tick)}
                  stroke="var(--line)"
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

            {(timeAxis ? timeTicks(start, now, Math.max(2, Math.floor(plotWidth / 76))) : []).map(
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

            <g clipPath={`url(#${clipId})`}>
              {hasEnvelope &&
                runs.map((run) => (
                  <path
                    key={run[0]!.time}
                    d={areaPath(
                      run.map((point) => [x(point.time), y(point.max)] as const),
                      run.map((point) => [x(point.time), y(point.min)] as const),
                    )}
                    fill="var(--series)"
                    opacity={0.14}
                  />
                ))}
              {runs.map((run) => (
                <path
                  key={run[0]!.time}
                  d={linePath(run.map((point) => [x(point.time), y(point.avg)] as const))}
                  fill="none"
                  stroke="var(--series)"
                  strokeWidth={2}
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
                r={4.5}
                fill="var(--series)"
                stroke="var(--surface)"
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

        {current && (
          <div
            data-testid="chart-tooltip"
            className="pointer-events-none absolute top-1 z-10 w-max max-w-56 rounded-(--radius-control) border border-line bg-surface px-3 py-2 text-xs shadow-lg"
            style={
              x(current.time) > width / 2
                ? { right: width - x(current.time) + 12 }
                : { left: x(current.time) + 12 }
            }
          >
            <p className="flex items-baseline gap-1">
              <span className="text-base font-semibold text-ink">
                {formatVital(vital, current.avg)}
              </span>
              <span className="text-ink-2">{unit}</span>
            </p>
            {current.max !== current.min && (
              <p className="text-ink-2">
                Range {formatVital(vital, current.min)}–{formatVital(vital, current.max)}
              </p>
            )}
            <p className="mt-0.5 text-ink-2">{dateAndTime(current.time)}</p>
            <StatusChip status={classify(vital, current.avg)} className="mt-1.5" />
          </div>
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
          onBlur={() => setActive(null)}
          className="scrubber"
          style={{ left: MARGIN.left, top: MARGIN.top, width: plotWidth, height: plotHeight }}
        >
          <SliderControl
            onPointerMove={onHover}
            onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)}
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

const TABLE_VITALS: Record<Measure, readonly VitalKey[]> = {
  heartRate: ["heartRate"],
  bloodPressure: ["bpSystolic", "bpDiastolic"],
  spo2: ["spo2"],
  temperature: ["temperature"],
};

// The same readings as the chart, as rows: every value is reachable without hovering.
export function VitalTable({
  measure,
  history,
  height,
}: {
  measure: Measure;
  history: readonly HistoryPoint[];
  height: number;
}) {
  const info = MEASURE_INFO[measure];
  const vitals = TABLE_VITALS[measure];
  const rows = history.filter((point) => vitals.some((key) => point[key])).toReversed();

  return (
    <ScrollArea className="rounded-none border-0 border-t border-line" style={{ height }}>
      <ScrollAreaViewport
        render={<section aria-label={`${info.label} readings table`} />}
        className="size-full"
      >
        <ScrollAreaContent>
          <table className="w-full text-sm tabular-nums">
            <thead className="sticky top-0 bg-surface text-left text-xs text-ink-2">
              <tr>
                <th scope="col" className="px-5 py-2 font-semibold">
                  Time
                </th>
                {vitals.map((key) => (
                  <th key={key} scope="col" className="px-3 py-2 text-right font-semibold">
                    {vitals.length > 1 ? VITAL_LABEL[key] : `Average (${info.unit})`}
                  </th>
                ))}
                {vitals.length === 1 && (
                  <th scope="col" className="px-5 py-2 text-right font-semibold">
                    Range
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((point) => (
                <tr key={point.at} className="border-t border-line">
                  <th scope="row" className="px-5 py-1.5 text-left font-normal whitespace-nowrap">
                    {dateAndTime(point.at)}
                  </th>
                  {vitals.map((key) => {
                    const level = classify(key, point[key]?.avg);
                    const flagged = level === "concerning" || level === "critical";
                    return (
                      <td key={key} className="px-3 py-1.5 text-right">
                        {flagged && (
                          <>
                            <StatusIcon
                              status={level}
                              className="me-1.5 inline size-3.5 align-[-2px]"
                            />
                            <span className="sr-only">{level}: </span>
                          </>
                        )}
                        {formatVital(key, point[key]?.avg)}
                      </td>
                    );
                  })}
                  {vitals.length === 1 && (
                    <td className="px-5 py-1.5 text-right text-ink-2">
                      {formatVital(vitals[0]!, point[vitals[0]!]?.min)}–
                      {formatVital(vitals[0]!, point[vitals[0]!]?.max)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-ink-2">No readings in this period</p>
          )}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar orientation="vertical">
        <ScrollAreaThumb />
      </ScrollAreaScrollbar>
    </ScrollArea>
  );
}
