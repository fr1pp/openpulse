import type { AuthUser, ClinicianUser, PatientUser } from "@openpulse/shared";
import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";

import { meQuery } from "./queries.ts";

export const HOME = { clinician: "/dashboard", patient: "/portal" } as const;

// Only same-origin paths are followed, so a crafted link can't send someone off-site.
export function safeRedirect(target: string | undefined, fallback: string): string {
  return target && target.startsWith("/") && !target.startsWith("//") ? target : fallback;
}

export async function currentUser(queryClient: QueryClient): Promise<AuthUser | null> {
  return queryClient.query({ ...meQuery, staleTime: "static" });
}

export async function requireClinician(
  queryClient: QueryClient,
  href: string,
): Promise<ClinicianUser> {
  const user = await currentUser(queryClient);
  if (user?.role !== "clinician") throw redirect({ to: "/login", search: { redirect: href } });
  return user;
}

export async function requirePatient(queryClient: QueryClient, href: string): Promise<PatientUser> {
  const user = await currentUser(queryClient);
  if (user?.role !== "patient") {
    throw redirect({ to: "/portal/login", search: { redirect: href } });
  }
  return user;
}
