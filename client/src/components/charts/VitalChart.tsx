import type { VitalReadingPayload, HistoricalReading } from "@openpulse/shared";
import { useId, useState, useMemo, useRef, useEffect } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceLine,
  ReferenceArea,
} from "recharts";

import {
  thresholdColors,
  thresholdBandColors,
  BAND_OPACITY,
} from "@/components/charts/chart-config";
import { VitalTooltipContent } from "@/components/charts/VitalTooltipContent";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import type { ChartConfig } from "@/components/ui/chart";
import { useIsMobile } from "@/hooks/use-mobile";
import type { ThresholdResult } from "@/lib/thresholds";
import { cn } from "@/lib/utils";

const VITAL_UNITS: Record<string, string> = {
  heartRate: "bpm",
  bpSystolic: "mmHg",
  bpDiastolic: "mmHg",
  spo2: "%",
  temperature: "\u00B0C",
};

const TICK_COUNT = 8;

function defaultFormatTick(val: string) {
  const d = new Date(val);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function pickTicks(data: { recordedAt?: string }[], count: number): string[] {
  if (data.length <= count) return data.map((d) => d.recordedAt ?? "");
  const ticks: string[] = [];
  for (let i = 0; i < count; i++) {
    const idx = Math.round((i / (count - 1)) * (data.length - 1));
    ticks.push(data[idx].recordedAt ?? "");
  }
  return ticks;
}

export interface VitalChartProps {
  data: VitalReadingPayload[] | HistoricalReading[];
  dataKey: string;
  config: ChartConfig;
  thresholdLines: readonly { readonly y: number }[];
  yDomain: [number, number];
  className?: string;
  bands?: Array<{ y1: number; y2: number; level: "normal" | "concerning" | "critical" }>;
  evaluator?: (v: number | null) => ThresholdResult;
  tickFormatter?: (value: string) => string;
  /** Extra keys shown in tooltip only (e.g. bpDiastolic). */
  tooltipKeys?: Array<{ key: string; label: string; unit: string }>;
}

export function VitalChart({
  data,
  dataKey,
  config,
  thresholdLines,
  yDomain,
  className,
  bands,
  evaluator,
  tickFormatter,
  tooltipKeys,
}: VitalChartProps) {
  const fillId = useId();
  const isMobile = useIsMobile();
  const hasRendered = useRef(false);
  useEffect(() => {
    hasRendered.current = true;
  }, []);
  const [pinnedIndex, setPinnedIndex] = useState<number | null>(null);

  const handleChartClick = (chartData: { activeTooltipIndex?: number | string | null } | null) => {
    if (!isMobile) return;
    const tooltipIndex = chartData?.activeTooltipIndex;
    if (tooltipIndex !== null && tooltipIndex !== undefined) {
      const idx = typeof tooltipIndex === "number" ? tooltipIndex : Number(tooltipIndex);
      setPinnedIndex((prev) => (prev === idx ? null : idx));
    } else {
      setPinnedIndex(null);
    }
  };

  const tooltipProps = isMobile
    ? {
        trigger: "click" as const,
        active: pinnedIndex !== null ? true : undefined,
        defaultIndex: pinnedIndex ?? undefined,
      }
    : {};

  const ticks = useMemo(() => {
    const all = pickTicks(data, TICK_COUNT);
    return all.length > 1 ? all.slice(0, -1) : all;
  }, [data]);

  const allDataKeys = [dataKey, ...(tooltipKeys?.map((t) => t.key) ?? [])];
  const allLabels: Record<string, string> = {
    [dataKey]: (config[dataKey]?.label as string) ?? dataKey,
    ...Object.fromEntries(tooltipKeys?.map((t) => [t.key, t.label]) ?? []),
  };
  const allUnits: Record<string, string> = {
    [dataKey]: VITAL_UNITS[dataKey] ?? "",
    ...Object.fromEntries(tooltipKeys?.map((t) => [t.key, t.unit]) ?? []),
  };

  return (
    <ChartContainer config={config} className={cn("min-h-[200px] w-full", className)}>
      <AreaChart
        data={data as VitalReadingPayload[]}
        accessibilityLayer
        onClick={handleChartClick}
        margin={{ left: 0, right: 0, top: 0, bottom: 0 }}
      >
        <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
        <XAxis
          dataKey="recordedAt"
          tickFormatter={tickFormatter ?? defaultFormatTick}
          ticks={ticks}
          tickLine={false}
          axisLine={false}
          tickMargin={4}
        />
        <YAxis domain={yDomain} hide />
        {bands?.map((band, i) => (
          <ReferenceArea
            key={i}
            y1={band.y1}
            y2={band.y2}
            fill={thresholdBandColors[band.level]}
            fillOpacity={BAND_OPACITY[band.level]}
            ifOverflow="hidden"
          />
        ))}
        {thresholdLines.map((t) => (
          <ReferenceLine
            key={t.y}
            y={t.y}
            stroke={thresholdColors.line}
            strokeDasharray="4 4"
            strokeOpacity={0.5}
          />
        ))}
        <ChartTooltip
          {...tooltipProps}
          cursor={isMobile ? false : { stroke: "#94a3b8", strokeWidth: 1, strokeDasharray: "4 4" }}
          content={
            <VitalTooltipContent
              dataKeys={allDataKeys}
              labels={allLabels}
              units={allUnits}
              evaluator={evaluator}
            />
          }
        />
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={`var(--color-${dataKey})`} stopOpacity={0.8} />
            <stop offset="95%" stopColor={`var(--color-${dataKey})`} stopOpacity={0.1} />
          </linearGradient>
        </defs>
        <Area
          dataKey={dataKey}
          type="monotone"
          fill={`url(#${fillId})`}
          fillOpacity={0.4}
          stroke={`var(--color-${dataKey})`}
          strokeWidth={2.5}
          dot={false}
          connectNulls
          isAnimationActive={hasRendered.current}
        />
      </AreaChart>
    </ChartContainer>
  );
}
