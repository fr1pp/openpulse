import type { VitalReadingPayload } from "@openpulse/shared";

import { getDb } from "../db/connection.js";
import { vitalReadings } from "../db/schema.js";

function toRow(reading: VitalReadingPayload) {
  return {
    patientId: reading.patientId,
    heartRate: reading.heartRate !== null ? Math.round(reading.heartRate) : null,
    bpSystolic: reading.bpSystolic !== null ? Math.round(reading.bpSystolic) : null,
    bpDiastolic: reading.bpDiastolic !== null ? Math.round(reading.bpDiastolic) : null,
    spo2: reading.spo2,
    temperature: reading.temperature !== null ? Math.round(reading.temperature * 10) / 10 : null,
    isAnomaly: reading.isAnomaly,
    recordedAt: reading.recordedAt,
  };
}

/**
 * Batches vital reading inserts and flushes them in a single
 * multi-row INSERT transaction on a timer.
 *
 * At 50 patients x 1 reading per 5s = 10 inserts/sec. Without batching,
 * each insert is a separate SQLite transaction (with fsync overhead).
 * Batching to 1 transaction/sec reduces write contention by ~10x.
 */
export class BatchPersister {
  private buffer: VitalReadingPayload[] = [];
  private intervalId: ReturnType<typeof setInterval> | null = null;

  enqueue(reading: VitalReadingPayload): void {
    this.buffer.push(reading);
  }

  start(intervalMs = 1000): void {
    this.intervalId = setInterval(() => this.flush(), intervalMs);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.flush();
  }

  private flush(): void {
    if (this.buffer.length === 0) return;
    const batch = this.buffer.splice(0);
    const db = getDb();
    db.insert(vitalReadings).values(batch.map(toRow)).run();
  }
}
