import { classifyReading } from "@openpulse/shared";
import type { Patient, Status, WardEntry } from "@openpulse/shared";

import { concerns } from "./triage.ts";
import type { Concern } from "./triage.ts";

export interface WardRow {
  patient: Patient;
  entry: WardEntry | undefined;
  status: Status;
  // What is out of range, worst first. Empty unless the status is concerning or critical.
  concerns: Concern[];
}

const byName = (a: WardRow, b: WardRow) =>
  a.patient.lastName.localeCompare(b.patient.lastName) ||
  a.patient.firstName.localeCompare(b.patient.firstName);

export function wardRows(patients: readonly Patient[], ward: readonly WardEntry[]): WardRow[] {
  const entries = new Map(ward.map((entry) => [entry.patientId, entry]));
  return patients.map((patient) => {
    const entry = entries.get(patient.id);
    const latest = entry?.latest;
    // The latest reading decides the status, so it is judged even if the trend has not caught up.
    const readings = entry?.trend.length ? entry.trend : latest ? [latest] : [];
    return { patient, entry, status: classifyReading(latest), concerns: concerns(readings) };
  });
}

export function searchWard(rows: readonly WardRow[], query: string): WardRow[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return [...rows];
  return rows.filter((row) =>
    `${row.patient.firstName} ${row.patient.lastName} ${row.patient.primaryCondition ?? ""}`
      .toLowerCase()
      .includes(wanted),
  );
}

// The ward as a queue: one list per status, each in name order so a card keeps its place.
export function wardTiers(rows: readonly WardRow[]): Record<Status, WardRow[]> {
  const tiers: Record<Status, WardRow[]> = {
    critical: [],
    concerning: [],
    normal: [],
    unknown: [],
  };
  for (const row of rows) tiers[row.status].push(row);
  for (const tier of Object.values(tiers)) tier.sort(byName);
  return tiers;
}

export interface WardSummary {
  status: Status;
  lead: string;
  rest: string;
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

// The ward in a sentence. `lead` is the part that matters most and takes the status's colour.
export function wardSummary(tiers: Record<Status, readonly unknown[]>): WardSummary {
  const critical = tiers.critical.length;
  const concerning = tiers.concerning.length;
  const stable = tiers.normal.length;
  const waiting = tiers.unknown.length;
  const tail = [stable > 0 && `${stable} stable`, waiting > 0 && `${waiting} with no readings yet`]
    .filter(Boolean)
    .join(", ");

  if (critical > 0) {
    const watch = concerning > 0 && `${count(concerning, "other", "others")} to keep an eye on`;
    return {
      status: "critical",
      lead: `${count(critical, "patient needs", "patients need")} you now`,
      rest: [watch, tail].filter(Boolean).join(", "),
    };
  }
  if (concerning > 0) {
    return {
      status: "concerning",
      lead: `${count(concerning, "patient", "patients")} to keep an eye on`,
      rest: tail,
    };
  }
  if (stable > 0) {
    return {
      status: "normal",
      lead: stable === 1 ? "The patient is stable" : `All ${stable} patients are stable`,
      rest: waiting > 0 ? `${waiting} with no readings yet` : "",
    };
  }
  return {
    status: "unknown",
    lead: waiting > 0 ? "No readings yet" : "No patients on the ward yet",
    rest: "",
  };
}
