import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";

import type { VitalReading } from "@openpulse/shared";

import { createClinicianStore } from "./clinicians.ts";
import { bunSql, migrate, openDatabase } from "./database.ts";
import { createPatientStore } from "./patients.ts";
import { seed } from "./seed.ts";
import { createVitalStore } from "./vitals.ts";

function fresh() {
  const db = openDatabase(":memory:");
  const patients = createPatientStore(bunSql(db));
  const clinicians = createClinicianStore(bunSql(db));
  const vitals = createVitalStore(bunSql(db));
  seed({ clinicians, patients });
  return { db, patients, clinicians, vitals };
}

function reading(patientId: number, recordedAt: string, heartRate = 70): VitalReading {
  return {
    patientId,
    heartRate,
    bpSystolic: 120,
    bpDiastolic: 80,
    spo2: 97,
    temperature: 36.6,
    isAnomaly: false,
    recordedAt,
  };
}

const columns = (db: Database, table: string) =>
  db
    .query<{ name: string; type: string }, []>(`PRAGMA table_info(${table})`)
    .all()
    .map((column) => `${column.name}:${column.type}`);

describe("migrate", () => {
  test("creates the schema on an empty database and records the version", () => {
    const db = openDatabase(":memory:");
    expect(columns(db, "vital_readings")).toContain("recorded_at:INTEGER");
    expect(columns(db, "patients")).toContain("access_code:TEXT");
    expect(columns(db, "clinicians")).toContain("password_hash:TEXT");
    expect(db.query<{ user_version: number }, []>("PRAGMA user_version").get()?.user_version).toBe(
      1,
    );
  });

  test("running it again changes nothing", () => {
    const { db, vitals } = fresh();
    vitals.insertMany([reading(1, "2026-07-10T12:00:00Z")]);
    migrate(db);
    expect(vitals.count()).toBe(1);
  });

  test("a database made by the Drizzle schema keeps its people and loses only text-dated readings", () => {
    const db = new Database(":memory:");
    db.run(`
      CREATE TABLE patients (
        id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        first_name text NOT NULL,
        last_name text NOT NULL,
        date_of_birth text NOT NULL,
        gender text NOT NULL,
        access_code text NOT NULL,
        qr_code_data text,
        primary_condition text,
        notes text,
        is_active integer DEFAULT true NOT NULL,
        created_at text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
        updated_at text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
      );
      CREATE UNIQUE INDEX access_code_idx ON patients (access_code);
      CREATE TABLE clinicians (
        id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        email text NOT NULL,
        password_hash text NOT NULL,
        first_name text NOT NULL,
        last_name text NOT NULL,
        role text DEFAULT 'member' NOT NULL,
        is_active integer DEFAULT true NOT NULL,
        created_at text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
        updated_at text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
      );
      CREATE UNIQUE INDEX email_idx ON clinicians (email);
      CREATE TABLE vital_readings (
        id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        patient_id integer NOT NULL REFERENCES patients(id) ON DELETE cascade,
        heart_rate integer,
        bp_systolic integer,
        bp_diastolic integer,
        spo2 real,
        temperature real,
        is_anomaly integer DEFAULT false NOT NULL,
        recorded_at text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
      );
      CREATE INDEX vital_patient_time_idx ON vital_readings (patient_id, recorded_at);
      INSERT INTO patients (first_name, last_name, date_of_birth, gender, access_code, qr_code_data)
        VALUES ('Priya', 'Sharma', '1994-07-11', 'female', 'PS32', '/portal/login?code=PS32');
      INSERT INTO clinicians (email, password_hash, first_name, last_name, role)
        VALUES ('admin@openpulse.dev', 'hash', 'Sarah', 'Mitchell', 'admin');
      INSERT INTO vital_readings (patient_id, heart_rate, recorded_at)
        VALUES (1, 70, '2026-07-10T12:00:00.000Z');
    `);

    migrate(db);

    const patients = createPatientStore(bunSql(db));
    const clinicians = createClinicianStore(bunSql(db));
    const vitals = createVitalStore(bunSql(db));
    expect(patients.getByAccessCode("PS32")).toMatchObject({
      firstName: "Priya",
      gender: "female",
    });
    expect(clinicians.getByEmail("admin@openpulse.dev")).toMatchObject({ isAdmin: true });
    expect(columns(db, "vital_readings")).toContain("recorded_at:INTEGER");
    expect(vitals.count()).toBe(0);

    const created = patients.create({
      firstName: "New",
      lastName: "Patient",
      dateOfBirth: "2000-01-01",
      gender: "other",
      primaryCondition: null,
      accessCode: "ZZ99",
    });
    vitals.insertMany([reading(created.id, "2026-07-10T12:00:00Z")]);
    expect(vitals.latest(created.id)?.heartRate).toBe(70);
  });
});

describe("seed", () => {
  test("adds the demo people once", () => {
    const { patients, clinicians } = fresh();
    expect(patients.list()).toHaveLength(9);
    expect(clinicians.count()).toBe(2);
    expect(seed({ clinicians, patients })).toEqual({ clinicians: 0, patients: 0 });
    expect(patients.count()).toBe(9);
  });

  test("the seed ids line up with the simulator's baselines", () => {
    const { patients } = fresh();
    expect(patients.get(1)).toMatchObject({ firstName: "Priya", accessCode: "PS32" });
    expect(patients.get(9)).toMatchObject({ firstName: "Liam", accessCode: "LT18" });
  });
});

describe("patients", () => {
  test("lists active patients by last then first name", () => {
    const { patients } = fresh();
    const names = patients.list().map((patient) => patient.lastName);
    expect(names).toEqual(names.toSorted((a, b) => a.localeCompare(b)));
    expect(patients.list()[0]).not.toHaveProperty("accessCode");
  });

  test("update changes only the fields it is given", () => {
    const { patients } = fresh();
    const updated = patients.update(1, { lastName: "Rao" });
    expect(updated).toMatchObject({
      firstName: "Priya",
      lastName: "Rao",
      primaryCondition: "Gestational hypertension",
    });
    expect(patients.update(1, { primaryCondition: null })?.primaryCondition).toBeNull();
  });

  test("a removed patient disappears but keeps its access code reserved", () => {
    const { patients } = fresh();
    expect(patients.remove(1)).toBe(true);
    expect(patients.remove(1)).toBe(false);
    expect(patients.get(1)).toBeNull();
    expect(patients.getByAccessCode("PS32")).toBeNull();
    expect(patients.update(1, { lastName: "Rao" })).toBeNull();
    expect(patients.accessCodeTaken("PS32")).toBe(true);
    expect(patients.list()).toHaveLength(8);
  });
});

describe("clinicians", () => {
  test("email lookup ignores case", () => {
    const { clinicians } = fresh();
    expect(clinicians.getByEmail("Admin@OpenPulse.dev")?.id).toBe(1);
    expect(clinicians.getByEmail("nobody@openpulse.dev")).toBeNull();
  });
});

describe("vitals", () => {
  test("latest is the newest reading, with an ISO timestamp", () => {
    const { vitals } = fresh();
    vitals.insertMany([
      reading(1, "2026-07-10T12:00:00Z", 70),
      reading(1, "2026-07-10T12:02:00Z", 75),
      reading(2, "2026-07-10T12:04:00Z", 99),
    ]);
    expect(vitals.latest(1)).toEqual(reading(1, "2026-07-10T12:02:00.000Z", 75));
    expect(vitals.latest(3)).toBeNull();
  });

  test("history buckets readings with min, avg, max and count", () => {
    const { vitals } = fresh();
    const now = new Date("2026-07-10T13:00:00Z").getTime();
    vitals.insertMany([
      reading(1, "2026-07-10T10:00:00Z", 60),
      reading(1, "2026-07-10T10:04:00Z", 70),
      reading(1, "2026-07-10T10:08:00Z", 95),
      reading(1, "2026-07-10T10:10:00Z", 80),
      { ...reading(1, "2026-07-10T10:12:00Z", 90), spo2: null },
      reading(2, "2026-07-10T10:00:00Z", 150),
      reading(1, "2026-07-08T10:00:00Z", 200),
    ]);

    const day = vitals.history(1, "1d", now);
    expect(day.map((point) => [point.at, point.count])).toEqual([
      ["2026-07-10T10:00:00.000Z", 3],
      ["2026-07-10T10:10:00.000Z", 2],
    ]);
    expect(day[0]?.heartRate).toEqual({ min: 60, avg: 75, max: 95 });
    expect(day[1]?.heartRate).toEqual({ min: 80, avg: 85, max: 90 });
    expect(day[1]?.spo2).toEqual({ min: 97, avg: 97, max: 97 });

    expect(vitals.history(1, "6h", now)).toHaveLength(5);
    expect(vitals.history(1, "1h", now)).toEqual([]);
    expect(vitals.history(1, "7d", now).map((point) => point.at)).toEqual([
      "2026-07-08T10:00:00.000Z",
      "2026-07-10T10:00:00.000Z",
    ]);
  });

  test("a bucket where a vital was never recorded reports null for it", () => {
    const { vitals } = fresh();
    const now = new Date("2026-07-10T12:30:00Z").getTime();
    vitals.insertMany([{ ...reading(1, "2026-07-10T12:00:00Z"), temperature: null }]);
    expect(vitals.history(1, "1h", now)[0]?.temperature).toBeNull();
  });

  test("ward has every active patient, with the newest readings oldest first", () => {
    const { vitals, patients } = fresh();
    const start = new Date("2026-07-10T12:00:00Z").getTime();
    const batch: VitalReading[] = [];
    for (let i = 0; i < 6; i++) {
      batch.push(reading(2, new Date(start + i * 120_000).toISOString(), 60 + i));
      batch.push(reading(1, new Date(start + i * 120_000).toISOString(), 80 + i));
    }
    vitals.insertMany(batch);
    patients.remove(3);

    const ward = vitals.ward(4);
    expect(ward.map((entry) => entry.patientId)).toEqual([1, 2, 4, 5, 6, 7, 8, 9]);
    expect(ward[0]?.trend.map((point) => point.heartRate)).toEqual([82, 83, 84, 85]);
    expect(ward[0]?.latest?.heartRate).toBe(85);
    expect(ward[1]?.trend.map((point) => point.heartRate)).toEqual([62, 63, 64, 65]);
    expect(ward[2]).toEqual({ patientId: 4, latest: null, trend: [] });
  });

  test("prune removes readings older than the cutoff and reports how many", () => {
    const { vitals } = fresh();
    vitals.insertMany([
      reading(1, "2026-07-01T12:00:00Z"),
      reading(1, "2026-07-09T12:00:00Z"),
      reading(1, "2026-07-10T12:00:00Z"),
    ]);
    expect(vitals.prune(new Date("2026-07-09T12:00:00Z").getTime())).toBe(1);
    expect(vitals.count()).toBe(2);
  });

  test("deleting a patient row takes its readings with it", () => {
    const { db, vitals } = fresh();
    vitals.insertMany([reading(1, "2026-07-10T12:00:00Z")]);
    db.run("DELETE FROM patients WHERE id = 1");
    expect(vitals.count()).toBe(0);
  });
});
