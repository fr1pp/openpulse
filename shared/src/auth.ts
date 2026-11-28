import { z } from "zod";

import { accessCodeSchema } from "./patient.ts";

export const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const patientLoginSchema = z.object({ code: accessCodeSchema });
export type PatientLoginInput = z.infer<typeof patientLoginSchema>;

export interface ClinicianUser {
  role: "clinician";
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  isAdmin: boolean;
}

export interface PatientUser {
  role: "patient";
  id: number;
  firstName: string;
  lastName: string;
}

export type AuthUser = ClinicianUser | PatientUser;

export interface ApiError {
  error: string;
  /** Messages for individual fields, keyed by field name. */
  fields?: Record<string, string>;
}
