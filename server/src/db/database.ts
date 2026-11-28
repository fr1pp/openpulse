import { Database } from "bun:sqlite";

const SCHEMA_VERSION = 1;

const TABLES = `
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

export function migrate(db: Database): void {
  const { user_version: version } = db
    .query<{ user_version: number }, []>("PRAGMA user_version")
    .get() ?? { user_version: 0 };
  if (version >= SCHEMA_VERSION) return;

  db.transaction(() => {
    // Databases made before schema versions stored recorded_at as ISO text.
    const recordedAt = db
      .query<{ name: string; type: string }, []>("PRAGMA table_info(vital_readings)")
      .all()
      .find((column) => column.name === "recorded_at");
    if (recordedAt && recordedAt.type.toUpperCase() !== "INTEGER") {
      db.run("DROP TABLE vital_readings");
    }
    db.run(TABLES);
    db.run(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  })();
}

export function openDatabase(path: string): Database {
  const db = new Database(path, { create: true, strict: true });
  db.run("PRAGMA journal_mode = WAL");
  db.run("PRAGMA foreign_keys = ON");
  db.run("PRAGMA synchronous = NORMAL");
  migrate(db);
  return db;
}
