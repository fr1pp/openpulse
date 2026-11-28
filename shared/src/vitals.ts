export const VITAL_KEYS = [
  "heartRate",
  "bpSystolic",
  "bpDiastolic",
  "spo2",
  "temperature",
] as const;
export type VitalKey = (typeof VITAL_KEYS)[number];

export type VitalValues = Record<VitalKey, number | null>;

export interface VitalReading extends VitalValues {
  patientId: number;
  isAnomaly: boolean;
  /** ISO 8601, UTC. */
  recordedAt: string;
}

/** Decimal places each vital is recorded and displayed with. */
export const VITAL_DIGITS: Record<VitalKey, number> = {
  heartRate: 0,
  bpSystolic: 0,
  bpDiastolic: 0,
  spo2: 0,
  temperature: 1,
};

export function roundVital(key: VitalKey, value: number): number {
  const factor = 10 ** VITAL_DIGITS[key];
  return Math.round(value * factor) / factor;
}

/** What a person reads on screen: blood pressure is one measure made of two vitals. */
export const MEASURES = ["heartRate", "bloodPressure", "spo2", "temperature"] as const;
export type Measure = (typeof MEASURES)[number];

export interface MeasureInfo {
  label: string;
  shortLabel: string;
  /** The label a patient sees in the portal. */
  plainLabel: string;
  unit: string;
  keys: readonly VitalKey[];
}

export const MEASURE_INFO: Record<Measure, MeasureInfo> = {
  heartRate: {
    label: "Heart rate",
    shortLabel: "HR",
    plainLabel: "Heartbeat",
    unit: "bpm",
    keys: ["heartRate"],
  },
  bloodPressure: {
    label: "Blood pressure",
    shortLabel: "BP",
    plainLabel: "Blood pressure",
    unit: "mmHg",
    keys: ["bpSystolic", "bpDiastolic"],
  },
  spo2: {
    label: "Oxygen saturation",
    shortLabel: "SpO₂",
    plainLabel: "Oxygen",
    unit: "%",
    keys: ["spo2"],
  },
  temperature: {
    label: "Temperature",
    shortLabel: "Temp",
    plainLabel: "Temperature",
    unit: "°C",
    keys: ["temperature"],
  },
};

export const VITAL_LABEL: Record<VitalKey, string> = {
  heartRate: "Heart rate",
  bpSystolic: "Systolic",
  bpDiastolic: "Diastolic",
  spo2: "SpO₂",
  temperature: "Temperature",
};

const MISSING = "–";

export function formatVital(key: VitalKey, value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return MISSING;
  return value.toFixed(VITAL_DIGITS[key]);
}

export function formatMeasure(
  measure: Measure,
  values: Partial<VitalValues> | null | undefined,
): string {
  return MEASURE_INFO[measure].keys.map((key) => formatVital(key, values?.[key])).join("/");
}

export function formatMeasureWithUnit(
  measure: Measure,
  values: Partial<VitalValues> | null | undefined,
): string {
  const { unit } = MEASURE_INFO[measure];
  const joiner = unit === "%" ? "" : " ";
  return `${formatMeasure(measure, values)}${joiner}${unit}`;
}
