import type { Database } from "bun:sqlite";

import { GENDERS } from "@openpulse/shared";
import type {
  Gender,
  Patient,
  PatientDetail,
  PatientInput,
  PatientUpdate,
} from "@openpulse/shared";

interface PatientRow {
  id: number;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: string;
  access_code: string;
  primary_condition: string | null;
  notes: string | null;
}

const COLUMNS =
  "id, first_name, last_name, date_of_birth, gender, access_code, primary_condition, notes";

function toGender(value: string): Gender {
  return (GENDERS as readonly string[]).includes(value) ? (value as Gender) : "other";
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

const UPDATABLE = {
  firstName: "first_name",
  lastName: "last_name",
  dateOfBirth: "date_of_birth",
  gender: "gender",
  primaryCondition: "primary_condition",
} as const satisfies Record<keyof PatientUpdate, string>;

export type NewPatient = PatientInput & { accessCode: string; notes?: string | null };

export function createPatientStore(db: Database) {
  const list = db.query<PatientRow, []>(
    `SELECT ${COLUMNS} FROM patients WHERE is_active = 1 ORDER BY last_name, first_name, id`,
  );
  const byId = db.query<PatientRow, [number]>(
    `SELECT ${COLUMNS} FROM patients WHERE id = ? AND is_active = 1`,
  );
  const byCode = db.query<PatientRow, [string]>(
    `SELECT ${COLUMNS} FROM patients WHERE access_code = ? AND is_active = 1`,
  );
  const codeTaken = db.query<{ id: number }, [string]>(
    "SELECT id FROM patients WHERE access_code = ?",
  );
  const insert = db.query<
    PatientRow,
    [string, string, string, string, string, string | null, string | null]
  >(
    `INSERT INTO patients
       (first_name, last_name, date_of_birth, gender, access_code, primary_condition, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     RETURNING ${COLUMNS}`,
  );
  const deactivate = db.query<{ id: number }, [number]>(
    `UPDATE patients SET is_active = 0, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND is_active = 1 RETURNING id`,
  );
  const setCode = db.query<PatientRow, [string, number]>(
    `UPDATE patients SET access_code = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND is_active = 1 RETURNING ${COLUMNS}`,
  );
  const count = db.query<{ count: number }, []>("SELECT COUNT(*) AS count FROM patients");

  return {
    list: (): Patient[] => list.all().map(toPatient),
    get(id: number): PatientDetail | null {
      const row = byId.get(id);
      return row ? toDetail(row) : null;
    },
    getByAccessCode(code: string): PatientDetail | null {
      const row = byCode.get(code);
      return row ? toDetail(row) : null;
    },
    accessCodeTaken: (code: string): boolean => codeTaken.get(code) !== null,
    count: (): number => count.get()?.count ?? 0,
    create(patient: NewPatient): PatientDetail {
      const row = insert.get(
        patient.firstName,
        patient.lastName,
        patient.dateOfBirth,
        patient.gender,
        patient.accessCode,
        patient.primaryCondition,
        patient.notes ?? null,
      );
      if (!row) throw new Error("Patient insert returned no row");
      return toDetail(row);
    },
    update(id: number, changes: PatientUpdate): PatientDetail | null {
      const keys = (Object.keys(UPDATABLE) as Array<keyof PatientUpdate>).filter(
        (key) => changes[key] !== undefined,
      );
      if (keys.length === 0) return this.get(id);
      const assignments = keys.map((key) => `${UPDATABLE[key]} = ?`).join(", ");
      const values = keys.map((key) => changes[key] ?? null);
      const row = db
        .query<PatientRow, Array<string | number | null>>(
          `UPDATE patients SET ${assignments}, updated_at = CURRENT_TIMESTAMP
           WHERE id = ? AND is_active = 1 RETURNING ${COLUMNS}`,
        )
        .get(...values, id);
      return row ? toDetail(row) : null;
    },
    remove: (id: number): boolean => deactivate.get(id) !== null,
    setAccessCode(id: number, code: string): PatientDetail | null {
      const row = setCode.get(code, id);
      return row ? toDetail(row) : null;
    },
  };
}

export type PatientStore = ReturnType<typeof createPatientStore>;
