// Generates 7 days of synthetic historical vital readings on startup.
// Uses the same OU process, correlations, and clamping as the live engine
// so backfilled data is indistinguishable from real-time data.

import type { PatientBaseline } from "@openpulse/shared";

import { getDb } from "../db/connection.js";
import { vitalReadings } from "../db/schema.js";
import { log } from "../lib/logger.js";
import { getBaselines, getDefaultBaseline } from "./baselines.js";
import { applyCorrelations } from "./correlations.js";
import { ouStep, clampVital, gaussianRandom } from "./generators.js";
import type { OUParams } from "./generators.js";

const VITAL_TYPES = ["heartRate", "bpSystolic", "bpDiastolic", "spo2", "temperature"] as const;

const DEFAULT_OU_PARAMS: Record<string, { theta: number; volatilityFraction: number }> = {
  heartRate: { theta: 0.15, volatilityFraction: 0.6 },
  bpSystolic: { theta: 0.12, volatilityFraction: 0.6 },
  bpDiastolic: { theta: 0.12, volatilityFraction: 0.6 },
  spo2: { theta: 0.2, volatilityFraction: 0.6 },
  temperature: { theta: 0.1, volatilityFraction: 0.6 },
};

const BASELINE_KEY_MAP: Record<string, keyof PatientBaseline> = {
  heartRate: "heartRate",
  bpSystolic: "systolic",
  bpDiastolic: "diastolic",
  spo2: "spo2",
  temperature: "temperature",
};

const TICK_INTERVAL_MS = 120_000;
const BATCH_SIZE = 1000;

type CurrentValues = {
  heartRate: number;
  bpSystolic: number;
  bpDiastolic: number;
  spo2: number;
  temperature: number;
};

/**
 * Generate historical vital readings for all patients.
 * Returns a map of patientId -> final current values so the live engine
 * can continue seamlessly from where the backfill left off.
 */
export function backfillHistory(
  patientList: Array<{ id: number; firstName: string; lastName: string }>,
  days = 7
): Map<number, CurrentValues> {
  const startTime = performance.now();
  const db = getDb();
  const baselines = getBaselines();
  const now = Date.now();
  const startMs = now - days * 24 * 60 * 60 * 1000;
  const totalTicks = Math.floor((now - startMs) / TICK_INTERVAL_MS);
  const initialValuesMap = new Map<number, CurrentValues>();

  let totalRows = 0;
  let batch: Array<{
    patientId: number;
    heartRate: number;
    bpSystolic: number;
    bpDiastolic: number;
    spo2: number;
    temperature: number;
    isAnomaly: boolean;
    recordedAt: string;
  }> = [];

  function flushBatch() {
    if (batch.length === 0) return;
    db.insert(vitalReadings).values(batch).run();
    totalRows += batch.length;
    batch = [];
  }

  for (const patient of patientList) {
    const baseline = baselines[patient.id] ?? getDefaultBaseline();

    // Initialize at baseline means with small jitter (same as PatientState constructor)
    const current: CurrentValues = {
      heartRate: baseline.heartRate.mean + gaussianRandom() * baseline.heartRate.stdDev * 0.3,
      bpSystolic: baseline.systolic.mean + gaussianRandom() * baseline.systolic.stdDev * 0.3,
      bpDiastolic: baseline.diastolic.mean + gaussianRandom() * baseline.diastolic.stdDev * 0.3,
      spo2: baseline.spo2.mean + gaussianRandom() * baseline.spo2.stdDev * 0.3,
      temperature: baseline.temperature.mean + gaussianRandom() * baseline.temperature.stdDev * 0.3,
    };

    // Build baseline lookup for correlations
    const baselineLookup: Record<string, { mean: number; stdDev: number }> = {};
    for (const vitalType of VITAL_TYPES) {
      const key = BASELINE_KEY_MAP[vitalType];
      baselineLookup[vitalType] = baseline[key];
    }

    for (let tick = 0; tick < totalTicks; tick++) {
      // Step 1: OU process per vital
      const rawReadings: Record<string, number> = {};
      for (const vitalType of VITAL_TYPES) {
        const key = BASELINE_KEY_MAP[vitalType];
        const stat = baseline[key];
        const defaults = DEFAULT_OU_PARAMS[vitalType];
        const sigma = defaults.volatilityFraction * stat.stdDev * Math.sqrt(2 * defaults.theta);

        const params: OUParams = {
          theta: defaults.theta,
          mu: stat.mean,
          sigma,
          dt: 1,
        };

        rawReadings[vitalType] = ouStep(current[vitalType as keyof CurrentValues], params);
      }

      // Step 2: Cross-vital correlations
      const correlated = applyCorrelations(rawReadings, baselineLookup);

      // Step 3: Clamp and update current values
      for (const vitalType of VITAL_TYPES) {
        current[vitalType as keyof CurrentValues] = clampVital(correlated[vitalType], vitalType);
      }

      // Step 4: Anomaly check (any vital >2 stdDevs from baseline)
      let isAnomaly = false;
      for (const vitalType of VITAL_TYPES) {
        const key = BASELINE_KEY_MAP[vitalType];
        const stat = baseline[key];
        const deviation =
          Math.abs(current[vitalType as keyof CurrentValues] - stat.mean) / stat.stdDev;
        if (deviation > 2) {
          isAnomaly = true;
          break;
        }
      }

      // Step 5: Accumulate row
      batch.push({
        patientId: patient.id,
        heartRate: Math.round(current.heartRate),
        bpSystolic: Math.round(current.bpSystolic),
        bpDiastolic: Math.round(current.bpDiastolic),
        spo2: Math.round(current.spo2 * 10) / 10,
        temperature: Math.round(current.temperature * 10) / 10,
        isAnomaly,
        recordedAt: new Date(startMs + tick * TICK_INTERVAL_MS).toISOString(),
      });

      if (batch.length >= BATCH_SIZE) {
        flushBatch();
      }
    }

    // Store terminal values for engine continuity
    initialValuesMap.set(patient.id, { ...current });
  }

  // Flush remaining rows
  flushBatch();

  const elapsed = (performance.now() - startTime).toFixed(0);
  log(
    `[Backfill] Generated ${totalRows} readings for ${patientList.length} patients (${days}d) in ${elapsed}ms`
  );

  return initialValuesMap;
}
