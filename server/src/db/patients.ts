import { GENDERS } from "@openpulse/shared";
import type {
  Gender,
  Patient,
  PatientDetail,
  PatientInput,
  PatientUpdate,
} from "@openpulse/shared";
import { z } from "zod";

import { countOf } from "./sql.ts";
import type { Sql, SqlRow } from "./sql.ts";

const patientRow = z.object({
  id: z.number(),
  first_name: z.string(),
  last_name: z.string(),
  date_of_birth: z.string(),
  gender: z.string(),
  access_code: z.string(),
  primary_condition: z.string().nullable(),
  notes: z.string().nullable(),
});
type PatientRow = z.infer<typeof patientRow>;

const detailOf = (row: SqlRow | null): PatientDetail | null =>
  row ? toDetail(patientRow.parse(row)) : null;

const COLUMNS =
  "id, first_name, last_name, date_of_birth, gender, access_code, primary_condition, notes";

function toGender(value: string): Gender {
  return GENDERS.find((gender) => gender === value) ?? "other";
}

function toDetail(row: PatientRow): PatientDetail {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    dateOfBirth: row.date_of_birth,
    gender: toGender(row.gender),
    primaryCondition: row.primary_condition,
    accessCode: row.access_code,
    notes: row.notes,
  };
}

function toPatient(row: PatientRow): Patient {
  const { accessCode: _accessCode, notes: _notes, ...patient } = toDetail(row);
  return patient;
}

const UPDATABLE = [
  ["firstName", "first_name"],
  ["lastName", "last_name"],
  ["dateOfBirth", "date_of_birth"],
  ["gender", "gender"],
  ["primaryCondition", "primary_condition"],
] as const satisfies ReadonlyArray<readonly [keyof PatientUpdate, string]>;

export type NewPatient = PatientInput & { accessCode: string; notes?: string | null };

const active = (where: string) =>
  `SELECT ${COLUMNS} FROM patients WHERE ${where} AND is_active = 1`;

export function createPatientStore(sql: Sql) {
  return {
    list: (): Patient[] =>
      sql
        .all(
          `SELECT ${COLUMNS} FROM patients WHERE is_active = 1 ORDER BY last_name, first_name, id`,
        )
        .map((row) => toPatient(patientRow.parse(row))),
    get: (id: number): PatientDetail | null => detailOf(sql.get(active("id = ?"), id)),
    getByAccessCode: (code: string): PatientDetail | null =>
      detailOf(sql.get(active("access_code = ?"), code)),
    accessCodeTaken: (code: string): boolean =>
      sql.get("SELECT id FROM patients WHERE access_code = ?", code) !== null,
    count: (): number => countOf(sql.get("SELECT COUNT(*) AS count FROM patients")),
    create(patient: NewPatient): PatientDetail {
      const created = detailOf(
        sql.get(
          `INSERT INTO patients
             (first_name, last_name, date_of_birth, gender, access_code, primary_condition, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           RETURNING ${COLUMNS}`,
          patient.firstName,
          patient.lastName,
          patient.dateOfBirth,
          patient.gender,
          patient.accessCode,
          patient.primaryCondition,
          patient.notes ?? null,
        ),
      );
      if (!created) throw new Error("Patient insert returned no row");
      return created;
    },
    update(id: number, changes: PatientUpdate): PatientDetail | null {
      const changed = UPDATABLE.filter(([key]) => changes[key] !== undefined);
      if (changed.length === 0) return this.get(id);
      const assignments = changed.map(([, column]) => `${column} = ?`).join(", ");
      const values = changed.map(([key]) => changes[key] ?? null);
      return detailOf(
        sql.get(
          `UPDATE patients SET ${assignments}, updated_at = CURRENT_TIMESTAMP
           WHERE id = ? AND is_active = 1 RETURNING ${COLUMNS}`,
          ...values,
          id,
        ),
      );
    },
    remove: (id: number): boolean =>
      sql.get(
        `UPDATE patients SET is_active = 0, updated_at = CURRENT_TIMESTAMP
         WHERE id = ? AND is_active = 1 RETURNING id`,
        id,
      ) !== null,
    setAccessCode: (id: number, code: string): PatientDetail | null =>
      detailOf(
        sql.get(
          `UPDATE patients SET access_code = ?, updated_at = CURRENT_TIMESTAMP
           WHERE id = ? AND is_active = 1 RETURNING ${COLUMNS}`,
          code,
          id,
        ),
      ),
  };
}

export type PatientStore = ReturnType<typeof createPatientStore>;
