import { classifyReading, severity } from "@openpulse/shared";
import type { Patient, Status, WardEntry } from "@openpulse/shared";

export interface WardRow {
  patient: Patient;
  entry: WardEntry | undefined;
  status: Status;
}

export type WardSort = "severity" | "name";
export type WardFilter = "critical" | "concerning" | "normal";

const byName = (a: Patient, b: Patient) =>
  a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName);

export function wardRows(patients: readonly Patient[], ward: readonly WardEntry[]): WardRow[] {
  const entries = new Map(ward.map((entry) => [entry.patientId, entry]));
  return patients.map((patient) => {
    const entry = entries.get(patient.id);
    return { patient, entry, status: classifyReading(entry?.latest) };
  });
}

export function countByStatus(rows: readonly WardRow[]): Record<Status, number> {
  const counts: Record<Status, number> = { critical: 0, concerning: 0, normal: 0, unknown: 0 };
  for (const row of rows) counts[row.status] += 1;
  return counts;
}

export function arrangeWard(
  rows: readonly WardRow[],
  options: { filter?: WardFilter; query?: string; sort: WardSort },
): WardRow[] {
  const query = options.query?.trim().toLowerCase();
  return rows
    .filter((row) => !options.filter || row.status === options.filter)
    .filter(
      (row) =>
        !query ||
        `${row.patient.firstName} ${row.patient.lastName} ${row.patient.primaryCondition ?? ""}`
          .toLowerCase()
          .includes(query),
    )
    .toSorted((a, b) =>
      options.sort === "name"
        ? byName(a.patient, b.patient)
        : severity(b.status) - severity(a.status) || byName(a.patient, b.patient),
    );
}

export function wardSummary(counts: Record<Status, number>): string {
  const total = counts.critical + counts.concerning + counts.normal + counts.unknown;
  if (total === 0) return "No patients on the ward yet";
  if (counts.critical > 0) {
    return `${counts.critical} ${counts.critical === 1 ? "patient needs" : "patients need"} attention now`;
  }
  if (counts.concerning > 0) {
    return `${counts.concerning} ${counts.concerning === 1 ? "patient is" : "patients are"} worth a closer look`;
  }
  return total === 1 ? "The patient is stable" : `All ${total} patients are stable`;
}
