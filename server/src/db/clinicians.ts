import { z } from "zod";

import { countOf } from "./sql.ts";
import type { Sql, SqlRow } from "./sql.ts";

export interface Clinician {
  id: number;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  isAdmin: boolean;
}

const clinicianRow = z.object({
  id: z.number(),
  email: z.string(),
  password_hash: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  role: z.string(),
});
type ClinicianRow = z.infer<typeof clinicianRow>;

const clinicianOf = (row: SqlRow | null): Clinician | null =>
  row ? toClinician(clinicianRow.parse(row)) : null;

const COLUMNS = "id, email, password_hash, first_name, last_name, role";

function toClinician(row: ClinicianRow): Clinician {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    firstName: row.first_name,
    lastName: row.last_name,
    isAdmin: row.role === "admin",
  };
}

export type NewClinician = Omit<Clinician, "id">;

export function createClinicianStore(sql: Sql) {
  return {
    get: (id: number): Clinician | null =>
      clinicianOf(sql.get(`SELECT ${COLUMNS} FROM clinicians WHERE id = ? AND is_active = 1`, id)),
    getByEmail: (email: string): Clinician | null =>
      clinicianOf(
        sql.get(
          `SELECT ${COLUMNS} FROM clinicians WHERE email = ? COLLATE NOCASE AND is_active = 1`,
          email,
        ),
      ),
    count: (): number => countOf(sql.get("SELECT COUNT(*) AS count FROM clinicians")),
    create(clinician: NewClinician): void {
      sql.run(
        `INSERT INTO clinicians (email, password_hash, first_name, last_name, role)
         VALUES (?, ?, ?, ?, ?)`,
        clinician.email,
        clinician.passwordHash,
        clinician.firstName,
        clinician.lastName,
        clinician.isAdmin ? "admin" : "member",
      );
    },
  };
}

export type ClinicianStore = ReturnType<typeof createClinicianStore>;
