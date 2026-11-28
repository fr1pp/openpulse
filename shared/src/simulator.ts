import { z } from "zod";

import type { Level } from "./thresholds.ts";
import type { VitalKey } from "./vitals.ts";

export const SCENARIO_IDS = [
  "bradycardia",
  "feverSpike",
  "desaturation",
  "hypertensiveCrisis",
] as const;
export type ScenarioId = (typeof SCENARIO_IDS)[number];

export interface Scenario {
  id: ScenarioId;
  name: string;
  description: string;
  /** How long the scenario holds, in simulated minutes. */
  durationMinutes: number;
}

/** One reading covers this much simulated time. */
export const SAMPLE_MINUTES = 2;
export const SPEED_MIN = 1;
export const SPEED_MAX = 60;

export const speedSchema = z.object({
  speed: z.number().int().min(SPEED_MIN).max(SPEED_MAX),
});

export const applyScenarioSchema = z.object({
  patientId: z.number().int().positive(),
  scenarioId: z.enum(SCENARIO_IDS),
});

export interface SimulatedPatient {
  patientId: number;
  name: string;
  values: Record<VitalKey, number>;
  level: Level;
  isAnomaly: boolean;
  scenario: { id: ScenarioId; name: string; remainingMinutes: number } | null;
}

export interface SimulatorStatus {
  running: boolean;
  /** Simulated minutes per real minute. */
  speed: number;
  /** Real seconds between readings at the current speed. */
  tickSeconds: number;
  /** ISO 8601, UTC. */
  simulatedTime: string;
  patients: SimulatedPatient[];
}
