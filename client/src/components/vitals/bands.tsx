import { bands } from "@openpulse/shared";
import type { VitalKey } from "@openpulse/shared";

// The normal band is left clear: only readings outside it sit on colour.
const OPACITY = { normal: 0, concerning: 0.3, critical: 0.32 } as const;

// The status bands behind a plot.
export function Bands({
  vital,
  domain,
  y,
  x,
  width,
}: {
  vital: VitalKey;
  domain: [number, number];
  y: (value: number) => number;
  x: number;
  width: number;
}) {
  return bands(vital, domain[0], domain[1]).map((band) => (
    <rect
      key={band.from}
      x={x}
      width={width}
      y={y(band.to)}
      height={y(band.from) - y(band.to)}
      fill={`var(--${band.level})`}
      opacity={OPACITY[band.level]}
    />
  ));
}
