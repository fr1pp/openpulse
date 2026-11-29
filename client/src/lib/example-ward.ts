import type { Patient, VitalKey, VitalReading } from "@openpulse/shared";
import { mapVitals, roundVital, TREND_LENGTH, VITAL_KEYS } from "@openpulse/shared";

import { arrangeWard, wardRows } from "./ward.ts";
import type { WardRow } from "./ward.ts";

interface Example {
  patient: Patient;
  // Where each vital ends up, and how far it has drifted to get there.
  now: Record<VitalKey, number>;
  drift?: Partial<Record<VitalKey, number>>;
}

const person = (
  id: number,
  firstName: string,
  lastName: string,
  born: string,
  primaryCondition: string,
): Patient => ({ id, firstName, lastName, dateOfBirth: born, gender: "other", primaryCondition });

const EXAMPLES: readonly Example[] = [
  {
    patient: person(1, "Robert", "Chen", "1955-08-22", "After heart surgery"),
    now: { heartRate: 104, bpSystolic: 128, bpDiastolic: 80, spo2: 88, temperature: 36.9 },
    drift: { spo2: -8, heartRate: 22 },
  },
  {
    patient: person(2, "Priya", "Sharma", "1994-07-11", "Gestational hypertension"),
    now: { heartRate: 86, bpSystolic: 148, bpDiastolic: 92, spo2: 98, temperature: 36.7 },
    drift: { bpSystolic: 16, bpDiastolic: 8 },
  },
  {
    patient: person(3, "Aisha", "Okafor", "2001-09-18", "Sickle cell disease"),
    now: { heartRate: 92, bpSystolic: 110, bpDiastolic: 70, spo2: 93, temperature: 37.6 },
    drift: { temperature: 0.7 },
  },
  {
    patient: person(4, "Liam", "Torres", "2008-01-14", "Type 1 diabetes"),
    now: { heartRate: 72, bpSystolic: 118, bpDiastolic: 66, spo2: 99, temperature: 36.6 },
  },
  {
    patient: person(5, "Elena", "Volkov", "1982-04-07", "Multiple sclerosis"),
    now: { heartRate: 68, bpSystolic: 122, bpDiastolic: 76, spo2: 97, temperature: 36.8 },
  },
];

const JITTER: Record<VitalKey, number> = {
  heartRate: 2.5,
  bpSystolic: 3,
  bpDiastolic: 2,
  spo2: 0.6,
  temperature: 0.08,
};

// Noise from a fixed hash, so the example looks the same on every visit.
function wobble(seed: number, step: number): number {
  const at = (index: number) => {
    const value = Math.sin(seed * 127.1 + index * 311.7) * 43758.5453;
    return (value - Math.floor(value)) * 2 - 1;
  };
  return (at(step) + at(step - 1)) / 2;
}

// A made-up ward for the landing page, in the shape the real one arrives in.
export function exampleWard(now: number): WardRow[] {
  const entries = EXAMPLES.map(({ patient, now: target, drift = {} }) => {
    const trend = Array.from({ length: TREND_LENGTH }, (_, step): VitalReading => {
      const progress = step / (TREND_LENGTH - 1);
      const last = step === TREND_LENGTH - 1;
      const values = mapVitals((key) => {
        const start = target[key] - (drift[key] ?? 0);
        const value = start + (target[key] - start) * progress ** 2;
        const seed = patient.id * 7 + VITAL_KEYS.indexOf(key);
        return roundVital(key, value + (last ? 0 : wobble(seed, step) * JITTER[key]));
      });
      return {
        ...values,
        patientId: patient.id,
        isAnomaly: false,
        recordedAt: new Date(now - (TREND_LENGTH - 1 - step) * 120_000).toISOString(),
      };
    });
    return { patientId: patient.id, latest: trend.at(-1) ?? null, trend };
  });

  return arrangeWard(
    wardRows(
      EXAMPLES.map((example) => example.patient),
      entries,
    ),
    { sort: "severity" },
  );
}
