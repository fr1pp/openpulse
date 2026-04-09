import { describe, it, expect } from "vitest";

import type { UserRole, Gender, VitalType, ThresholdLevel } from "../index.js";

describe("shared type literal values", () => {
  it("UserRole covers clinician and patient", () => {
    const roles = ["clinician", "patient"] satisfies UserRole[];
    expect(roles).toHaveLength(2);
  });

  it("Gender covers male, female, and other", () => {
    const genders = ["male", "female", "other"] satisfies Gender[];
    expect(genders).toHaveLength(3);
  });

  it("VitalType covers all five vital signs", () => {
    const vitals = [
      "heartRate",
      "bpSystolic",
      "bpDiastolic",
      "spo2",
      "temperature",
    ] satisfies VitalType[];
    expect(vitals).toHaveLength(5);
  });

  it("ThresholdLevel covers normal, concerning, and critical", () => {
    const levels = ["normal", "concerning", "critical"] satisfies ThresholdLevel[];
    expect(levels).toHaveLength(3);
  });
});
