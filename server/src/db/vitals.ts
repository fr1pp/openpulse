import type { Database } from "bun:sqlite";

import { mapVitals, RANGES, TREND_LENGTH, VITAL_KEYS } from "@openpulse/shared";
import type {
  HistoryPoint,
  Stat,
  TimeRange,
  VitalKey,
  VitalReading,
  WardEntry,
} from "@openpulse/shared";

const COLUMN: Record<VitalKey, string> = {
  heartRate: "heart_rate",
  bpSystolic: "bp_systolic",
  bpDiastolic: "bp_diastolic",
  spo2: "spo2",
  temperature: "temperature",
};

interface ReadingRow {
  patient_id: number;
  heart_rate: number | null;
  bp_systolic: number | null;
  bp_diastolic: number | null;
  spo2: number | null;
  temperature: number | null;
  is_anomaly: number;
  recorded_at: number;
}

const READING_COLUMNS =
  "patient_id, heart_rate, bp_systolic, bp_diastolic, spo2, temperature, is_anomaly, recorded_at";

function toReading(row: ReadingRow): VitalReading {
  return {
    patientId: row.patient_id,
    heartRate: row.heart_rate,
    bpSystolic: row.bp_systolic,
    bpDiastolic: row.bp_diastolic,
    spo2: row.spo2,
    temperature: row.temperature,
    isAnomaly: row.is_anomaly === 1,
    recordedAt: new Date(row.recorded_at).toISOString(),
  };
}

type BucketRow = { bucket: number; count: number } & Record<string, number | null>;

const STAT_COLUMNS = VITAL_KEYS.map((key) => {
  const column = COLUMN[key];
  return `MIN(${column}) AS ${column}_min, AVG(${column}) AS ${column}_avg, MAX(${column}) AS ${column}_max`;
}).join(", ");

function toStat(row: BucketRow, key: VitalKey): Stat | null {
  const column = COLUMN[key];
  const min = row[`${column}_min`];
  const avg = row[`${column}_avg`];
  const max = row[`${column}_max`];
  if (typeof min !== "number" || typeof avg !== "number" || typeof max !== "number") return null;
  return { min, avg, max };
}

function toPoint(row: BucketRow): HistoryPoint {
  return {
    at: new Date(row.bucket).toISOString(),
    count: row.count,
    ...mapVitals((key) => toStat(row, key)),
  };
}

// The ward query is a LEFT JOIN: a patient with no readings comes back as one row of nulls.
type WardRow = { ward_patient_id: number } & { [K in keyof ReadingRow]: ReadingRow[K] | null };

function hasReading(row: WardRow): row is WardRow & ReadingRow {
  return row.patient_id !== null;
}

export function createVitalStore(db: Database) {
  const insert = db.query<
    unknown,
    [
      number,
      number | null,
      number | null,
      number | null,
      number | null,
      number | null,
      number,
      number,
    ]
  >(`INSERT INTO vital_readings (${READING_COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);

  const insertMany = db.transaction((readings: readonly VitalReading[]) => {
    for (const reading of readings) {
      insert.run(
        reading.patientId,
        reading.heartRate,
        reading.bpSystolic,
        reading.bpDiastolic,
        reading.spo2,
        reading.temperature,
        reading.isAnomaly ? 1 : 0,
        new Date(reading.recordedAt).getTime(),
      );
    }
  });

  const latest = db.query<ReadingRow, [number]>(
    `SELECT ${READING_COLUMNS} FROM vital_readings
     WHERE patient_id = ? ORDER BY recorded_at DESC, id DESC LIMIT 1`,
  );

  const history = db.query<BucketRow, [number, number, number, number, number]>(
    `SELECT (recorded_at / ?) * ? AS bucket, COUNT(*) AS count, ${STAT_COLUMNS}
     FROM vital_readings
     WHERE patient_id = ? AND recorded_at >= ? AND recorded_at <= ?
     GROUP BY bucket ORDER BY bucket`,
  );

  // A per-patient LIMIT walks the (patient_id, recorded_at) index from its end.
  // ROW_NUMBER() would rank every stored reading before discarding all but the newest few.
  const ward = db.query<WardRow, [number]>(
    `SELECT p.id AS ward_patient_id, ${READING_COLUMNS.split(", ")
      .map((column) => `v.${column}`)
      .join(", ")}
     FROM patients p
     LEFT JOIN vital_readings v ON v.id IN (
       SELECT id FROM vital_readings
       WHERE patient_id = p.id ORDER BY recorded_at DESC, id DESC LIMIT ?
     )
     WHERE p.is_active = 1
     ORDER BY p.id, v.recorded_at, v.id`,
  );

  const prune = db.query<unknown, [number]>("DELETE FROM vital_readings WHERE recorded_at < ?");
  const count = db.query<{ count: number }, []>("SELECT COUNT(*) AS count FROM vital_readings");

  return {
    insertMany: (readings: readonly VitalReading[]): void => insertMany(readings),
    latest(patientId: number): VitalReading | null {
      const row = latest.get(patientId);
      return row ? toReading(row) : null;
    },
    history(patientId: number, range: TimeRange, now: number = Date.now()): HistoryPoint[] {
      const { seconds, bucketSeconds } = RANGES[range];
      const width = bucketSeconds * 1000;
      return history.all(width, width, patientId, now - seconds * 1000, now).map(toPoint);
    },
    ward(trendLength: number = TREND_LENGTH): WardEntry[] {
      const entries = new Map<number, WardEntry>();
      for (const row of ward.all(trendLength)) {
        let entry = entries.get(row.ward_patient_id);
        if (!entry) {
          entry = { patientId: row.ward_patient_id, latest: null, trend: [] };
          entries.set(row.ward_patient_id, entry);
        }
        if (!hasReading(row)) continue;
        const reading = toReading(row);
        entry.trend.push(reading);
        entry.latest = reading;
      }
      return [...entries.values()];
    },
    prune: (olderThan: number): number => prune.run(olderThan).changes,
    count: (): number => count.get()?.count ?? 0,
  };
}

export type VitalStore = ReturnType<typeof createVitalStore>;
