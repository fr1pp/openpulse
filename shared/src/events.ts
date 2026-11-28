import type { Level } from "./thresholds.ts";
import type { Measure } from "./vitals.ts";

export const EVENT_TYPES = [
  "threshold_worsened",
  "threshold_improved",
  "anomaly_started",
  "anomaly_resolved",
  "scenario_started",
  "scenario_ended",
] as const;
export type ClinicalEventType = (typeof EVENT_TYPES)[number];

export interface ClinicalEvent {
  id: string;
  type: ClinicalEventType;
  patientId: number;
  patientName: string;
  /** The patient's overall status once this event happened. */
  level: Level;
  /** The measure that crossed a threshold, for threshold events. */
  measure?: Measure;
  /** That measure's own status after crossing, which can be milder than `level`. */
  measureLevel?: Level;
  message: string;
  /** ISO 8601, UTC. */
  at: string;
}

/** Scenario events describe the simulator, not the patient, so the ward feed leaves them out. */
export function isClinicalObservation(event: ClinicalEvent): boolean {
  return event.type !== "scenario_started" && event.type !== "scenario_ended";
}
