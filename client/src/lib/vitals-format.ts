import type { VitalType } from "@openpulse/shared";

/**
 * Format a vital sign value for display.
 * Returns '--' for null values, never NaN.
 */
export function formatVitalValue(type: VitalType, value: number | null): string {
  if (value === null || value === undefined) return "--";

  switch (type) {
    case "heartRate":
      return `${Math.round(value)} bpm`;
    case "bpSystolic":
    case "bpDiastolic":
      return `${Math.round(value)}`;
    case "spo2":
      return `${value.toFixed(1)}%`;
    case "temperature":
      return `${value.toFixed(1)} \u00B0C`;
  }
}

/**
 * Format blood pressure as "systolic/diastolic mmHg".
 * Handles null values gracefully.
 */
export function formatBP(systolic: number | null, diastolic: number | null): string {
  const sys = systolic !== null && systolic !== undefined ? Math.round(systolic) : "--";
  const dia = diastolic !== null && diastolic !== undefined ? Math.round(diastolic) : "--";
  return `${sys}/${dia} mmHg`;
}

/**
 * Split a vital value into its numeric part and unit for independent styling.
 * Returns { num, unit } where num is the formatted number and unit is the label.
 */
export function formatVitalParts(
  type: VitalType,
  value: number | null
): { num: string; unit: string } {
  if (value === null || value === undefined) return { num: "--", unit: "" };

  switch (type) {
    case "heartRate":
      return { num: `${Math.round(value)}`, unit: "bpm" };
    case "bpSystolic":
    case "bpDiastolic":
      return { num: `${Math.round(value)}`, unit: "" };
    case "spo2":
      return { num: `${value.toFixed(1)}`, unit: "%" };
    case "temperature":
      return { num: `${value.toFixed(1)}`, unit: "\u00B0C" };
  }
}

/**
 * Split blood pressure into numeric part and unit for independent styling.
 */
export function formatBPParts(
  systolic: number | null,
  diastolic: number | null
): { num: string; unit: string } {
  const sys = systolic !== null && systolic !== undefined ? Math.round(systolic) : "--";
  const dia = diastolic !== null && diastolic !== undefined ? Math.round(diastolic) : "--";
  return { num: `${sys}/${dia}`, unit: "mmHg" };
}

/** Abbreviated clinical label for a vital type. */
export function vitalLabel(type: VitalType): string {
  switch (type) {
    case "heartRate":
      return "HR";
    case "bpSystolic":
      return "BP";
    case "bpDiastolic":
      return "BP";
    case "spo2":
      return "SpO2";
    case "temperature":
      return "Temp";
  }
}

/** Unit string for a vital type. */
export function vitalUnit(type: VitalType): string {
  switch (type) {
    case "heartRate":
      return "bpm";
    case "bpSystolic":
    case "bpDiastolic":
      return "mmHg";
    case "spo2":
      return "%";
    case "temperature":
      return "\u00B0C";
  }
}

/** Calculate age in years from an ISO date-of-birth string. */
export function calculateAge(dateOfBirth: string): number {
  return Math.floor((Date.now() - new Date(dateOfBirth).getTime()) / 31557600000);
}

/** Format an ISO timestamp as a human-readable relative time string. */
export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
