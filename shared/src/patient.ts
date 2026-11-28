import { z } from "zod";

export const GENDERS = ["female", "male", "other"] as const;
export type Gender = (typeof GENDERS)[number];

export const ACCESS_CODE_LENGTH = 4;
/** Generated codes leave out I, O, 0 and 1, which are easy to misread on a printed card. */
export const ACCESS_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Sign-in accepts any letter or digit: codes issued before the alphabet was narrowed still work. */
export const accessCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{4}$/, "Enter the 4-character code from your card");

const name = (label: string) =>
  z.string().trim().min(1, `Enter a ${label}`).max(80, `Keep the ${label} under 80 characters`);

const today = () => new Date().toISOString().slice(0, 10);

const condition = z
  .string()
  .trim()
  .max(120, "Keep the condition under 120 characters")
  .transform((value) => value || null)
  .nullable();

const patientFields = {
  firstName: name("first name"),
  lastName: name("last name"),
  dateOfBirth: z.iso
    .date("Enter a date of birth")
    .refine((value) => value >= "1900-01-01", "Enter a date after 1900")
    .refine((value) => value <= today(), "A date of birth can't be in the future"),
  gender: z.enum(GENDERS, "Choose a gender"),
};

export const patientInputSchema = z.object({
  ...patientFields,
  primaryCondition: condition.default(null),
});

export type PatientInput = z.infer<typeof patientInputSchema>;

/** No defaults here: a field left out of an update keeps its stored value. */
export const patientUpdateSchema = z
  .object({ ...patientFields, primaryCondition: condition })
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Nothing to update");

export type PatientUpdate = z.infer<typeof patientUpdateSchema>;

export interface Patient {
  id: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Gender;
  primaryCondition: string | null;
}

export interface PatientDetail extends Patient {
  accessCode: string;
  notes: string | null;
}

export function fullName(person: { firstName: string; lastName: string }): string {
  return `${person.firstName} ${person.lastName}`;
}

/** The path a printed QR code opens. The portal sign-in page reads `code` from it. */
export function portalSignInPath(accessCode: string): string {
  return `/portal/login?code=${encodeURIComponent(accessCode)}`;
}

export function ageInYears(dateOfBirth: string, now: Date = new Date()): number {
  const born = new Date(`${dateOfBirth}T00:00:00Z`);
  let age = now.getUTCFullYear() - born.getUTCFullYear();
  const hadBirthday =
    now.getUTCMonth() > born.getUTCMonth() ||
    (now.getUTCMonth() === born.getUTCMonth() && now.getUTCDate() >= born.getUTCDate());
  if (!hadBirthday) age -= 1;
  return age;
}
