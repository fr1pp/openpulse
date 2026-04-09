import type { VitalReadingPayload } from "@openpulse/shared";
import { describe, expect, it } from "vitest";

import { getSeverityScore } from "@/lib/patient-severity";

const normalReading: VitalReadingPayload = {
  patientId: 1,
  heartRate: 80,
  bpSystolic: 120,
  bpDiastolic: 80,
  spo2: 98,
  temperature: 37.0,
  isAnomaly: false,
  recordedAt: new Date().toISOString(),
};

describe("getSeverityScore", () => {
  it("returns -1 for null reading", () => {
    expect(getSeverityScore(null)).toBe(-1);
  });

  it("returns -1 for undefined reading", () => {
    expect(getSeverityScore(undefined)).toBe(-1);
  });

  it("returns 1 (normal) for all-normal vitals", () => {
    expect(getSeverityScore(normalReading)).toBe(1);
  });

  it("returns 3 (critical) when heart rate is critically low", () => {
    const reading: VitalReadingPayload = { ...normalReading, heartRate: 30 };
    expect(getSeverityScore(reading)).toBe(3);
  });

  it("returns 3 (critical) when blood pressure is critically high", () => {
    const reading: VitalReadingPayload = { ...normalReading, bpSystolic: 200 };
    expect(getSeverityScore(reading)).toBe(3);
  });

  it("returns 3 (critical) when SpO2 is critically low", () => {
    const reading: VitalReadingPayload = { ...normalReading, spo2: 85 };
    expect(getSeverityScore(reading)).toBe(3);
  });

  it("returns 2 (concerning) for a mix of normal and concerning vitals", () => {
    const reading: VitalReadingPayload = { ...normalReading, bpSystolic: 85 };
    expect(getSeverityScore(reading)).toBe(2);
  });

  it("returns 3 (critical) even when other vitals are only concerning", () => {
    const reading: VitalReadingPayload = {
      ...normalReading,
      bpSystolic: 85, // concerning
      heartRate: 30, // critical
    };
    expect(getSeverityScore(reading)).toBe(3);
  });

  it("returns 1 (normal) when non-scored vital (bpDiastolic) is abnormal but scored vitals are normal", () => {
    // getSeverityScore only evaluates HR, bpSystolic, spo2, temperature — not bpDiastolic
    const reading: VitalReadingPayload = { ...normalReading, bpDiastolic: 150 };
    expect(getSeverityScore(reading)).toBe(1);
  });
});
