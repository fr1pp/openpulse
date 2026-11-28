import type { ClinicianStore, NewClinician } from "./clinicians.ts";
import type { NewPatient, PatientStore } from "./patients.ts";

// bcrypt, cost 12, of the published demo password "password123".
const DEMO_PASSWORD_HASH = "$2b$12$SPzxgOy7SKBajzkpqAODc.G6gQAaawNg3b1os4a4YIRQhreyoqAgm";

const CLINICIANS: NewClinician[] = [
  {
    email: "admin@openpulse.dev",
    passwordHash: DEMO_PASSWORD_HASH,
    firstName: "Sarah",
    lastName: "Mitchell",
    isAdmin: true,
  },
  {
    email: "nurse@openpulse.dev",
    passwordHash: DEMO_PASSWORD_HASH,
    firstName: "David",
    lastName: "Park",
    isAdmin: false,
  },
];

// Insertion order fixes the ids that SEED_BASELINES in simulator/model.ts is keyed by.
const PATIENTS: NewPatient[] = [
  {
    firstName: "Priya",
    lastName: "Sharma",
    dateOfBirth: "1994-07-11",
    gender: "female",
    accessCode: "PS32",
    primaryCondition: "Gestational hypertension",
    notes: "Elevated BP during third trimester, otherwise healthy baseline",
  },
  {
    firstName: "Marcus",
    lastName: "Williams",
    dateOfBirth: "1988-03-25",
    gender: "male",
    accessCode: "MW38",
    primaryCondition: "Asthma (moderate persistent)",
    notes: "Lower SpO2 during exacerbations, otherwise athletic baseline",
  },
  {
    firstName: "Sofia",
    lastName: "Reyes",
    dateOfBirth: "1970-12-03",
    gender: "female",
    accessCode: "SR55",
    primaryCondition: "Type 2 diabetes, early-stage CKD",
    notes: "Closely monitored BP and glucose, mild fluid retention",
  },
  {
    firstName: "James",
    lastName: "O'Brien",
    dateOfBirth: "1948-06-30",
    gender: "male",
    accessCode: "JO78",
    primaryCondition: "Congestive heart failure (stable)",
    notes: "Higher resting HR, slightly lower SpO2, closely monitored",
  },
  {
    firstName: "Aisha",
    lastName: "Okafor",
    dateOfBirth: "2001-09-18",
    gender: "female",
    accessCode: "AO25",
    primaryCondition: "Sickle cell disease",
    notes: "Periodic pain crises, lower baseline SpO2, elevated resting HR",
  },
  {
    firstName: "Robert",
    lastName: "Chen",
    dateOfBirth: "1955-08-22",
    gender: "male",
    accessCode: "RC71",
    primaryCondition: "Post-CABG recovery, hyperlipidemia",
    notes: "Recovering well, stable vitals, lipid management ongoing",
  },
  {
    firstName: "Elena",
    lastName: "Volkov",
    dateOfBirth: "1982-04-07",
    gender: "female",
    accessCode: "EV44",
    primaryCondition: "Multiple sclerosis (relapsing-remitting)",
    notes: "Baseline temperature slightly elevated during relapses, fatigue-related HR variability",
  },
  {
    firstName: "Daniel",
    lastName: "Nakamura",
    dateOfBirth: "1960-11-29",
    gender: "male",
    accessCode: "DN65",
    primaryCondition: "Atrial fibrillation, hypertension",
    notes: "Irregular heart rate baseline due to AF, elevated BP on medication",
  },
  {
    firstName: "Liam",
    lastName: "Torres",
    dateOfBirth: "2008-01-14",
    gender: "male",
    accessCode: "LT18",
    primaryCondition: "Type 1 diabetes",
    notes: "Adolescent patient, generally healthy vitals, glucose monitoring primary concern",
  },
];

export function seed(stores: { clinicians: ClinicianStore; patients: PatientStore }): {
  clinicians: number;
  patients: number;
} {
  const seeded = { clinicians: 0, patients: 0 };
  if (stores.clinicians.count() === 0) {
    for (const clinician of CLINICIANS) stores.clinicians.create(clinician);
    seeded.clinicians = CLINICIANS.length;
  }
  if (stores.patients.count() === 0) {
    for (const patient of PATIENTS) stores.patients.create(patient);
    seeded.patients = PATIENTS.length;
  }
  return seeded;
}
