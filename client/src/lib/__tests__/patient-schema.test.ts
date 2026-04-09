import { describe, expect, it } from "vitest";

import { patientFormSchema } from "@/lib/patient-schema";

const VALID_PATIENT = {
  firstName: "Jane",
  lastName: "Doe",
  dateOfBirth: "1990-01-15",
  gender: "female" as const,
};

describe("patientFormSchema", () => {
  describe("valid inputs", () => {
    it("accepts a fully valid patient record with gender female", () => {
      expect(patientFormSchema.safeParse(VALID_PATIENT).success).toBe(true);
    });

    it("accepts gender male", () => {
      expect(patientFormSchema.safeParse({ ...VALID_PATIENT, gender: "male" }).success).toBe(true);
    });

    it("accepts gender other", () => {
      expect(patientFormSchema.safeParse({ ...VALID_PATIENT, gender: "other" }).success).toBe(true);
    });

    it("accepts all three gender enum values", () => {
      for (const gender of ["male", "female", "other"] as const) {
        expect(patientFormSchema.safeParse({ ...VALID_PATIENT, gender }).success).toBe(true);
      }
    });
  });

  describe("firstName validation", () => {
    it("rejects empty firstName", () => {
      expect(patientFormSchema.safeParse({ ...VALID_PATIENT, firstName: "" }).success).toBe(false);
    });

    it("accepts whitespace-only firstName (schema has no trim — min(1) checks raw length)", () => {
      expect(patientFormSchema.safeParse({ ...VALID_PATIENT, firstName: "   " }).success).toBe(
        true
      );
    });
  });

  describe("lastName validation", () => {
    it("rejects empty lastName", () => {
      expect(patientFormSchema.safeParse({ ...VALID_PATIENT, lastName: "" }).success).toBe(false);
    });
  });

  describe("dateOfBirth validation", () => {
    it("rejects an arbitrary non-date string (regex)", () => {
      expect(
        patientFormSchema.safeParse({ ...VALID_PATIENT, dateOfBirth: "not-a-date" }).success
      ).toBe(false);
    });

    it("rejects MM/DD/YYYY format (wrong format)", () => {
      expect(
        patientFormSchema.safeParse({ ...VALID_PATIENT, dateOfBirth: "01/15/1990" }).success
      ).toBe(false);
    });

    it("accepts a future date of birth (schema only validates format, not range)", () => {
      expect(
        patientFormSchema.safeParse({ ...VALID_PATIENT, dateOfBirth: "2090-01-01" }).success
      ).toBe(true);
    });
  });

  describe("gender validation", () => {
    it("rejects gender 'unknown' (not in enum)", () => {
      expect(
        patientFormSchema.safeParse({ ...VALID_PATIENT, gender: "unknown" as never }).success
      ).toBe(false);
    });

    it("rejects gender 'nonbinary' (not in enum)", () => {
      expect(
        patientFormSchema.safeParse({ ...VALID_PATIENT, gender: "nonbinary" as never }).success
      ).toBe(false);
    });
  });
});
