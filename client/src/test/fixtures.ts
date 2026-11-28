import type {
  ClinicianUser,
  Patient,
  PatientDetail,
  PatientUser,
  Scenario,
  SimulatorStatus,
  VitalReading,
  WardEntry,
} from "@openpulse/shared";

export const admin: ClinicianUser = {
  role: "clinician",
  id: 1,
  firstName: "Sarah",
  lastName: "Mitchell",
  email: "admin@openpulse.dev",
  isAdmin: true,
};

export const member: ClinicianUser = {
  ...admin,
  id: 2,
  firstName: "David",
  lastName: "Park",
  isAdmin: false,
};

export const patientUser: PatientUser = {
  role: "patient",
  id: 1,
  firstName: "Priya",
  lastName: "Sharma",
};

export const patients: Patient[] = [
  {
    id: 1,
    firstName: "Priya",
    lastName: "Sharma",
    dateOfBirth: "1994-07-11",
    gender: "female",
    primaryCondition: "Gestational hypertension",
  },
  {
    id: 2,
    firstName: "Marcus",
    lastName: "Williams",
    dateOfBirth: "1988-03-25",
    gender: "male",
    primaryCondition: "Asthma",
  },
  {
    id: 3,
    firstName: "Liam",
    lastName: "Torres",
    dateOfBirth: "2008-01-14",
    gender: "male",
    primaryCondition: null,
  },
];

export const detail = (patient: Patient): PatientDetail => ({
  ...patient,
  accessCode: "PS32",
  notes: null,
});

export function reading(patientId: number, values: Partial<VitalReading> = {}): VitalReading {
  return {
    patientId,
    heartRate: 72,
    bpSystolic: 120,
    bpDiastolic: 80,
    spo2: 97,
    temperature: 36.6,
    isAnomaly: false,
    recordedAt: new Date().toISOString(),
    ...values,
  };
}

export const ward: WardEntry[] = [
  { patientId: 1, latest: reading(1, { bpSystolic: 148 }), trend: [] },
  { patientId: 2, latest: reading(2, { spo2: 88 }), trend: [] },
  { patientId: 3, latest: reading(3), trend: [] },
];

export const scenarios: Scenario[] = [
  {
    id: "bradycardia",
    name: "Bradycardia",
    description: "Heart rate falls below 50 bpm",
    durationMinutes: 30,
  },
  {
    id: "feverSpike",
    name: "Fever spike",
    description: "Temperature climbs past 38.5 °C",
    durationMinutes: 40,
  },
];

export const simulator: SimulatorStatus = {
  running: true,
  speed: 1,
  tickSeconds: 120,
  simulatedTime: "2026-07-10T12:00:00.000Z",
  patients: patients.map((patient) => ({
    patientId: patient.id,
    name: `${patient.firstName} ${patient.lastName}`,
    values: { heartRate: 72, bpSystolic: 120, bpDiastolic: 80, spo2: 97, temperature: 36.6 },
    level: "normal",
    isAnomaly: false,
    scenario: null,
  })),
};
