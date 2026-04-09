// Patient baselines derived from seed patient conditions.
// Each patient's baselines reflect their clinical profile:
//   Patient 1 (Priya, 32): gestational hypertension
//   Patient 2 (Marcus, 38): moderate persistent asthma
//   Patient 3 (Sofia, 55): type 2 diabetes + early CKD
//   Patient 4 (James, 78): congestive heart failure (stable)
//   Patient 5 (Aisha, 25): sickle cell disease
//   Patient 6 (Robert, 71): post-CABG recovery
//   Patient 7 (Elena, 44): relapsing-remitting MS
//   Patient 8 (Daniel, 65): atrial fibrillation + hypertension
//   Patient 9 (Liam, 18): type 1 diabetes

import type { PatientBaseline } from '@openpulse/shared'

export const PATIENT_BASELINES: Record<number, PatientBaseline> = {
  1: {
    // Priya Sharma - gestational hypertension
    heartRate:   { mean: 84, stdDev: 7 },
    systolic:    { mean: 142, stdDev: 10 },
    diastolic:   { mean: 90, stdDev: 7 },
    spo2:        { mean: 98, stdDev: 1 },
    temperature: { mean: 36.7, stdDev: 0.2 },
  },
  2: {
    // Marcus Williams - moderate persistent asthma
    heartRate:   { mean: 70, stdDev: 6 },
    systolic:    { mean: 118, stdDev: 8 },
    diastolic:   { mean: 74, stdDev: 5 },
    spo2:        { mean: 95, stdDev: 2.5 },
    temperature: { mean: 36.6, stdDev: 0.2 },
  },
  3: {
    // Sofia Reyes - type 2 diabetes, early CKD
    heartRate:   { mean: 76, stdDev: 7 },
    systolic:    { mean: 138, stdDev: 11 },
    diastolic:   { mean: 84, stdDev: 7 },
    spo2:        { mean: 96, stdDev: 1.5 },
    temperature: { mean: 36.6, stdDev: 0.3 },
  },
  4: {
    // James O'Brien - congestive heart failure (stable)
    heartRate:   { mean: 88, stdDev: 10 },
    systolic:    { mean: 132, stdDev: 12 },
    diastolic:   { mean: 82, stdDev: 8 },
    spo2:        { mean: 93, stdDev: 2.5 },
    temperature: { mean: 36.5, stdDev: 0.2 },
  },
  5: {
    // Aisha Okafor - sickle cell disease
    heartRate:   { mean: 90, stdDev: 12 },
    systolic:    { mean: 114, stdDev: 10 },
    diastolic:   { mean: 70, stdDev: 7 },
    spo2:        { mean: 92, stdDev: 3 },
    temperature: { mean: 36.8, stdDev: 0.4 },
  },
  6: {
    // Robert Chen - post-CABG recovery
    heartRate:   { mean: 72, stdDev: 6 },
    systolic:    { mean: 128, stdDev: 10 },
    diastolic:   { mean: 78, stdDev: 6 },
    spo2:        { mean: 97, stdDev: 1.5 },
    temperature: { mean: 36.7, stdDev: 0.2 },
  },
  7: {
    // Elena Volkov - relapsing-remitting MS
    heartRate:   { mean: 74, stdDev: 9 },
    systolic:    { mean: 122, stdDev: 8 },
    diastolic:   { mean: 76, stdDev: 6 },
    spo2:        { mean: 97, stdDev: 1 },
    temperature: { mean: 36.9, stdDev: 0.4 },
  },
  8: {
    // Daniel Nakamura - atrial fibrillation + hypertension
    heartRate:   { mean: 82, stdDev: 14 },
    systolic:    { mean: 145, stdDev: 14 },
    diastolic:   { mean: 86, stdDev: 9 },
    spo2:        { mean: 95, stdDev: 2 },
    temperature: { mean: 36.5, stdDev: 0.3 },
  },
  9: {
    // Liam Torres - type 1 diabetes
    heartRate:   { mean: 76, stdDev: 6 },
    systolic:    { mean: 112, stdDev: 8 },
    diastolic:   { mean: 70, stdDev: 5 },
    spo2:        { mean: 99, stdDev: 0.5 },
    temperature: { mean: 36.6, stdDev: 0.2 },
  },
}

/**
 * Get baselines for all known patients.
 * Future: could query DB for dynamic patients.
 */
export function getBaselines(): Record<number, PatientBaseline> {
  return PATIENT_BASELINES
}

/**
 * Get a generic adult baseline for patients not in the hardcoded map.
 */
export function getDefaultBaseline(): PatientBaseline {
  return {
    heartRate:   { mean: 74, stdDev: 7 },
    systolic:    { mean: 120, stdDev: 10 },
    diastolic:   { mean: 78, stdDev: 7 },
    spo2:        { mean: 97, stdDev: 1.5 },
    temperature: { mean: 36.6, stdDev: 0.3 },
  }
}
