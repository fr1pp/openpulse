import type { VitalReadingPayload } from "@openpulse/shared";

import {
  evaluateHeartRate,
  evaluateBPSystolic,
  evaluateSpO2,
  evaluateTemperature,
  worstOfFour,
} from "@/lib/thresholds";

export const SEVERITY_ORDER = { unknown: 0, normal: 1, concerning: 2, critical: 3 } as const;

export type SeverityFilter = "critical" | "concerning";

export function getSeverityScore(latest: VitalReadingPayload | null | undefined): number {
  if (!latest) return -1;
  const worst = worstOfFour([
    evaluateHeartRate(latest.heartRate),
    evaluateBPSystolic(latest.bpSystolic),
    evaluateSpO2(latest.spo2),
    evaluateTemperature(latest.temperature),
  ]);
  return SEVERITY_ORDER[worst.level];
}
