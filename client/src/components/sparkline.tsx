import type { VitalKey, VitalReading } from "@openpulse/shared";

import { linePath, scale } from "@/lib/chart.ts";

const WIDTH = 64;
const HEIGHT = 20;
const PAD = 3;

/** Decorative: the value it summarises is always printed beside it. */
export function Sparkline({ trend, vital }: { trend: readonly VitalReading[]; vital: VitalKey }) {
  const values = trend.map((reading) => reading[vital]).filter((value) => value !== null);
  if (values.length < 2) return <span aria-hidden="true" className="block h-5 w-16" />;

  const low = Math.min(...values);
  const high = Math.max(...values);
  const x = scale([0, values.length - 1], [PAD, WIDTH - PAD]);
  const y = scale(low === high ? [low - 1, high + 1] : [low, high], [HEIGHT - PAD, PAD]);
  const points = values.map((value, index) => [x(index), y(value)] as const);
  const [endX, endY] = points.at(-1)!;

  return (
    <svg width={WIDTH} height={HEIGHT} aria-hidden="true" className="block shrink-0">
      <path
        d={linePath(points)}
        fill="none"
        stroke="var(--edge)"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={endX} cy={endY} r={2.5} fill="var(--series)" />
    </svg>
  );
}
