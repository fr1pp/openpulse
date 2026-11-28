import type { Scenario, ScenarioId } from "@openpulse/shared";

import type { Effect } from "./model.ts";

export type ScenarioDefinition = Scenario & { effect: Effect };

export const SCENARIOS: Record<ScenarioId, ScenarioDefinition> = {
  bradycardia: {
    id: "bradycardia",
    name: "Bradycardia",
    description: "Heart rate falls well below 50 bpm and blood pressure dips with it.",
    durationMinutes: 30,
    effect: { shift: { heartRate: -30, bpSystolic: -10 }, onsetMinutes: 4 },
  },
  feverSpike: {
    id: "feverSpike",
    name: "Fever spike",
    description: "Temperature climbs past 38.5 °C and heart rate rises to compensate.",
    durationMinutes: 40,
    effect: { shift: { temperature: 2.2, heartRate: 18 }, onsetMinutes: 6 },
  },
  desaturation: {
    id: "desaturation",
    name: "Desaturation",
    description: "Oxygen saturation drops below 90% and heart rate rises to compensate.",
    durationMinutes: 30,
    effect: { shift: { spo2: -9, heartRate: 20 }, onsetMinutes: 4 },
  },
  hypertensiveCrisis: {
    id: "hypertensiveCrisis",
    name: "Hypertensive crisis",
    description: "Blood pressure surges above 160/100 mmHg.",
    durationMinutes: 30,
    effect: { shift: { bpSystolic: 45, bpDiastolic: 25, heartRate: 10 }, onsetMinutes: 4 },
  },
};

export function listScenarios(): Scenario[] {
  return Object.values(SCENARIOS).map(({ effect: _effect, ...scenario }) => scenario);
}
