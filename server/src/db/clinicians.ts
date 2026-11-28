import type { Database } from "bun:sqlite";

export interface Clinician {
  id: number;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  isAdmin: boolean;
}

interface ClinicianRow {
  id: number;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  role: string;
}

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

export function createClinicianStore(db: Database) {
  const byId = db.query<ClinicianRow, [number]>(
    `SELECT ${COLUMNS} FROM clinicians WHERE id = ? AND is_active = 1`,
  );
  const byEmail = db.query<ClinicianRow, [string]>(
    `SELECT ${COLUMNS} FROM clinicians WHERE email = ? COLLATE NOCASE AND is_active = 1`,
  );
  const insert = db.query<unknown, [string, string, string, string, string]>(
    `INSERT INTO clinicians (email, password_hash, first_name, last_name, role)
     VALUES (?, ?, ?, ?, ?)`,
  );
  const count = db.query<{ count: number }, []>("SELECT COUNT(*) AS count FROM clinicians");

  return {
    get(id: number): Clinician | null {
      const row = byId.get(id);
      return row ? toClinician(row) : null;
    },
    getByEmail(email: string): Clinician | null {
      const row = byEmail.get(email);
      return row ? toClinician(row) : null;
    },
    count: (): number => count.get()?.count ?? 0,
    create(clinician: NewClinician): void {
      insert.run(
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
