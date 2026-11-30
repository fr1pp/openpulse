import { mapVitals, RANGES, TREND_LENGTH, VITAL_KEYS } from "@openpulse/shared";
import type {
  HistoryPoint,
  Stat,
  TimeRange,
  VitalKey,
  VitalReading,
  WardEntry,
} from "@openpulse/shared";
import { z } from "zod";

import { countOf } from "./sql.ts";
import type { Sql } from "./sql.ts";

const COLUMN: Record<VitalKey, string> = {
  heartRate: "heart_rate",
  bpSystolic: "bp_systolic",
  bpDiastolic: "bp_diastolic",
  spo2: "spo2",
  temperature: "temperature",
};

const readingShape = {
  patient_id: z.number(),
  heart_rate: z.number().nullable(),
  bp_systolic: z.number().nullable(),
  bp_diastolic: z.number().nullable(),
  spo2: z.number().nullable(),
  temperature: z.number().nullable(),
  is_anomaly: z.number(),
  recorded_at: z.number(),
};
const readingRow = z.object(readingShape);
type ReadingRow = z.infer<typeof readingRow>;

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

// Besides these two, a bucket has a min, avg and max column for each vital.
const bucketRow = z
  .object({ bucket: z.number(), count: z.number() })
  .catchall(z.number().nullable());
type BucketRow = z.infer<typeof bucketRow>;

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
const wardRow = z.object({
  ward_patient_id: z.number(),
  ...readingShape,
  patient_id: z.number().nullable(),
  is_anomaly: z.number().nullable(),
  recorded_at: z.number().nullable(),
});
type WardRow = z.infer<typeof wardRow>;

function hasReading(row: WardRow): row is WardRow & ReadingRow {
  return row.patient_id !== null;
}

export function createVitalStore(sql: Sql) {
  const INSERT = `INSERT INTO vital_readings (${READING_COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

  // A per-patient LIMIT walks the (patient_id, recorded_at) index from its end.
  // ROW_NUMBER() would rank every stored reading before discarding all but the newest few.
  const WARD = `SELECT p.id AS ward_patient_id, ${READING_COLUMNS.split(", ")
    .map((column) => `v.${column}`)
    .join(", ")}
     FROM patients p
     LEFT JOIN vital_readings v ON v.id IN (
       SELECT id FROM vital_readings
       WHERE patient_id = p.id ORDER BY recorded_at DESC, id DESC LIMIT ?
     )
     WHERE p.is_active = 1
     ORDER BY p.id, v.recorded_at, v.id`;

  return {
    insertMany(readings: readonly VitalReading[]): void {
      sql.transaction(() => {
        for (const reading of readings) {
          sql.run(
            INSERT,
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
    },
    latest(patientId: number): VitalReading | null {
      const row = sql.get(
        `SELECT ${READING_COLUMNS} FROM vital_readings
         WHERE patient_id = ? ORDER BY recorded_at DESC, id DESC LIMIT 1`,
        patientId,
      );
      return row ? toReading(readingRow.parse(row)) : null;
    },
    history(patientId: number, range: TimeRange, now: number = Date.now()): HistoryPoint[] {
      const { seconds, bucketSeconds } = RANGES[range];
      const width = bucketSeconds * 1000;
      return sql
        .all(
          `SELECT (recorded_at / ?) * ? AS bucket, COUNT(*) AS count, ${STAT_COLUMNS}
           FROM vital_readings
           WHERE patient_id = ? AND recorded_at >= ? AND recorded_at <= ?
           GROUP BY bucket ORDER BY bucket`,
          width,
          width,
          patientId,
          now - seconds * 1000,
          now,
        )
        .map((row) => toPoint(bucketRow.parse(row)));
    },
    ward(trendLength: number = TREND_LENGTH): WardEntry[] {
      const entries = new Map<number, WardEntry>();
      for (const raw of sql.all(WARD, trendLength)) {
        const row = wardRow.parse(raw);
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
    prune: (olderThan: number): number =>
      sql.run("DELETE FROM vital_readings WHERE recorded_at < ?", olderThan),
    count: (): number => countOf(sql.get("SELECT COUNT(*) AS count FROM vital_readings")),
  };
}

export type VitalStore = ReturnType<typeof createVitalStore>;
