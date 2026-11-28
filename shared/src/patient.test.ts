import { describe, expect, test } from "bun:test";

import { loginSchema, patientLoginSchema } from "./auth.ts";
import {
  ageInYears,
  patientInputSchema,
  patientUpdateSchema,
  portalSignInPath,
} from "./patient.ts";

const valid = {
  firstName: "Priya",
  lastName: "Sharma",
  dateOfBirth: "1994-07-11",
  gender: "female",
} as const;

describe("patientInputSchema", () => {
  test("accepts a complete patient and defaults the condition to null", () => {
    expect(patientInputSchema.parse(valid)).toEqual({ ...valid, primaryCondition: null });
  });

  test("trims names and turns a blank condition into null", () => {
    const parsed = patientInputSchema.parse({
      ...valid,
      firstName: "  Priya ",
      primaryCondition: "   ",
    });
    expect(parsed.firstName).toBe("Priya");
    expect(parsed.primaryCondition).toBeNull();
  });

  test.each([
    ["firstName", ""],
    ["lastName", "   "],
    ["dateOfBirth", "11/07/1994"],
    ["dateOfBirth", "2999-01-01"],
    ["dateOfBirth", "1850-01-01"],
    ["gender", "unknown"],
  ])("rejects %s = %p", (field, value) => {
    const result = patientInputSchema.safeParse({ ...valid, [field]: value });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual([field]);
  });
});

describe("patientUpdateSchema", () => {
  test("accepts one field", () => {
    expect(patientUpdateSchema.parse({ lastName: "Rao" })).toEqual({ lastName: "Rao" });
  });

  test("rejects an empty update", () => {
    expect(patientUpdateSchema.safeParse({}).success).toBe(false);
  });
});

describe("sign-in schemas", () => {
  test("an access code is trimmed and upper-cased", () => {
    expect(patientLoginSchema.parse({ code: " ps32 " })).toEqual({ code: "PS32" });
  });

  test("codes issued with ambiguous characters still sign in", () => {
    expect(patientLoginSchema.safeParse({ code: "JO78" }).success).toBe(true);
    expect(patientLoginSchema.safeParse({ code: "LT18" }).success).toBe(true);
  });

  test.each(["", "PS3", "PS321", "PS-2"])("rejects the code %p", (code) => {
    expect(patientLoginSchema.safeParse({ code }).success).toBe(false);
  });

  test("clinician sign-in needs an email and a password", () => {
    expect(loginSchema.safeParse({ email: "nurse@openpulse.dev", password: "x" }).success).toBe(
      true,
    );
    expect(loginSchema.safeParse({ email: "nurse", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "nurse@openpulse.dev", password: "" }).success).toBe(
      false,
    );
  });
});

test("portalSignInPath is the path printed QR codes open", () => {
  expect(portalSignInPath("PS32")).toBe("/portal/login?code=PS32");
});

describe("ageInYears", () => {
  const now = new Date("2026-07-10T12:00:00Z");

  test("counts the birthday only once it has passed", () => {
    expect(ageInYears("1994-07-11", now)).toBe(31);
    expect(ageInYears("1994-07-10", now)).toBe(32);
    expect(ageInYears("1994-01-01", now)).toBe(32);
  });
});
