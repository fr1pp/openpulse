import { z } from "zod";

export type SqlValue = string | number | null;

/** A row as the driver hands it over; each store checks the shape it asked for. */
export type SqlRow = Record<string, unknown>;

/** The slice of SQLite the stores need, so they run on bun:sqlite and on Durable Object storage. */
export interface Sql {
  all(query: string, ...params: SqlValue[]): SqlRow[];
  get(query: string, ...params: SqlValue[]): SqlRow | null;
  /** Returns how many rows the statement changed. */
  run(query: string, ...params: SqlValue[]): number;
  transaction<Result>(work: () => Result): Result;
}

const countRow = z.object({ count: z.number() });

/** The number a `SELECT COUNT(*) AS count` query returned. */
export const countOf = (row: SqlRow | null): number => countRow.parse(row).count;

export const TABLES = `
  CREATE TABLE IF NOT EXISTS patients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    date_of_birth TEXT NOT NULL,
    gender TEXT NOT NULL,
    access_code TEXT NOT NULL UNIQUE,
    primary_condition TEXT,
    notes TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  );

  CREATE TABLE IF NOT EXISTS clinicians (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP),
    updated_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
  );

  CREATE TABLE IF NOT EXISTS vital_readings (
    id INTEGER PRIMARY KEY,
    patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    heart_rate REAL,
    bp_systolic REAL,
    bp_diastolic REAL,
    spo2 REAL,
    temperature REAL,
    is_anomaly INTEGER NOT NULL DEFAULT 0,
    recorded_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS vital_readings_patient_time
    ON vital_readings (patient_id, recorded_at);
`;
