import type { VitalKey, VitalReading } from "@openpulse/shared";

import { linePath, scale } from "@/lib/chart.ts";
import { cx } from "@/lib/format.ts";

const WIDTH = 64;
const HEIGHT = 20;
const PAD = 3;

// Decorative: the value it summarises is always printed beside it.
export function Sparkline({
  trend,
  vital,
  className,
}: {
  trend: readonly VitalReading[];
  vital: VitalKey;
  className?: string;
}) {
  const values = trend.map((reading) => reading[vital]).filter((value) => value !== null);
  const box = cx("block aspect-16/5 shrink-0", className ?? "w-16");
  if (values.length < 2) return <span aria-hidden="true" className={box} />;

  const low = Math.min(...values);
  const high = Math.max(...values);
  const x = scale([0, values.length - 1], [PAD, WIDTH - PAD]);
  const y = scale(low === high ? [low - 1, high + 1] : [low, high], [HEIGHT - PAD, PAD]);
  const points = values.map((value, index) => [x(index), y(value)] as const);
  const [endX, endY] = points.at(-1)!;

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" className={box}>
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
