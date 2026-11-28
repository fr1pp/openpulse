import { SAMPLE_MINUTES } from "@openpulse/shared";
import type { VitalReading } from "@openpulse/shared";

import type { VitalStore } from "../db/vitals.ts";
import {
  baselineFor,
  initialLatent,
  isAnomalous,
  latentFromObserved,
  observe,
  stepLatent,
} from "./model.ts";
import type { Random, Vitals } from "./model.ts";

const STEP_MS = SAMPLE_MINUTES * 60_000;
const BATCH_SIZE = 5000;

export interface BackfillResult {
  /** Where each patient's latent state ended, for the live engine to continue from. */
  latent: Map<number, Vitals>;
  inserted: number;
}

/**
 * Generates the readings missing between each patient's last stored reading
 * (or the start of the history window) and now.
 */
export function backfill(
  vitals: Pick<VitalStore, "latest" | "insertMany">,
  patientIds: readonly number[],
  options: { now: number; historyDays: number; random?: Random },
): BackfillResult {
  const random = options.random ?? Math.random;
  const windowStart = options.now - options.historyDays * 24 * 60 * 60_000;
  const latentByPatient = new Map<number, Vitals>();
  let batch: VitalReading[] = [];
  let inserted = 0;

  const flush = () => {
    if (batch.length === 0) return;
    vitals.insertMany(batch);
    inserted += batch.length;
    batch = [];
  };

  for (const patientId of patientIds) {
    const base = baselineFor(patientId);
    const last = vitals.latest(patientId);
    let latent = last ? latentFromObserved(last, base) : initialLatent(base, random);
    const lastAt = last ? new Date(last.recordedAt).getTime() : Number.NEGATIVE_INFINITY;

    for (let at = Math.max(lastAt + STEP_MS, windowStart); at <= options.now; at += STEP_MS) {
      latent = stepLatent(latent, base, SAMPLE_MINUTES, random);
      const values = observe(latent, base);
      batch.push({
        patientId,
        ...values,
        isAnomaly: isAnomalous(values, base),
        recordedAt: new Date(at).toISOString(),
      });
      if (batch.length >= BATCH_SIZE) flush();
    }
    latentByPatient.set(patientId, latent);
  }
  flush();

  return { latent: latentByPatient, inserted };
}
