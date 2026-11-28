import type { AuthUser, ClinicianUser, PatientUser } from "@openpulse/shared";
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { createMiddleware } from "hono/factory";
import { sign, verify } from "hono/jwt";

import type { Config } from "./config.ts";
import type { Clinician, ClinicianStore } from "./db/clinicians.ts";
import type { PatientStore } from "./db/patients.ts";

export const SESSION_COOKIE = "token";

const SESSION_SECONDS = { clinician: 24 * 60 * 60, patient: 8 * 60 * 60 } as const;

export type AuthEnv = { Variables: { user: AuthUser } };

export function clinicianUser(clinician: Clinician): ClinicianUser {
  return {
    role: "clinician",
    id: clinician.id,
    firstName: clinician.firstName,
    lastName: clinician.lastName,
    email: clinician.email,
    isAdmin: clinician.isAdmin,
  };
}

export function patientUser(patient: {
  id: number;
  firstName: string;
  lastName: string;
}): PatientUser {
  return {
    role: "patient",
    id: patient.id,
    firstName: patient.firstName,
    lastName: patient.lastName,
  };
}

function tokenFromCookieHeader(header: string | null): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name === SESSION_COOKIE) return decodeURIComponent(value.join("="));
  }
  return undefined;
}

const unauthenticated = (c: Context) => c.json({ error: "Sign in to continue" }, 401);
const forbidden = (c: Context) => c.json({ error: "You don't have access to that" }, 403);

export function createAuth(
  config: Pick<Config, "jwtSecret" | "production">,
  stores: { clinicians: ClinicianStore; patients: PatientStore },
) {
  const cookieOptions = {
    httpOnly: true,
    sameSite: "Lax",
    secure: config.production,
    path: "/",
  } as const;

  /** The stored user behind a session token, or null when the token or the user is no longer valid. */
  async function userFromToken(token: string | undefined): Promise<AuthUser | null> {
    if (!token) return null;
    let payload: Record<string, unknown>;
    try {
      payload = await verify(token, config.jwtSecret, "HS256");
    } catch {
      return null;
    }
    const id = Number(payload.sub);
    if (!Number.isInteger(id)) return null;
    if (payload.role === "clinician") {
      const clinician = stores.clinicians.get(id);
      return clinician ? clinicianUser(clinician) : null;
    }
    if (payload.role === "patient") {
      const patient = stores.patients.get(id);
      return patient ? patientUser(patient) : null;
    }
    return null;
  }

  const requireUser = createMiddleware<AuthEnv>(async (c, next) => {
    const user = await userFromToken(getCookie(c, SESSION_COOKIE));
    if (!user) return unauthenticated(c);
    c.set("user", user);
    await next();
  });

  const requireClinician = createMiddleware<AuthEnv>(async (c, next) => {
    const user = await userFromToken(getCookie(c, SESSION_COOKIE));
    if (!user) return unauthenticated(c);
    if (user.role !== "clinician") return forbidden(c);
    c.set("user", user);
    await next();
  });

  const requireAdmin = createMiddleware<AuthEnv>(async (c, next) => {
    const user = await userFromToken(getCookie(c, SESSION_COOKIE));
    if (!user) return unauthenticated(c);
    if (user.role !== "clinician" || !user.isAdmin) return forbidden(c);
    c.set("user", user);
    await next();
  });

  return {
    async signIn(c: Context, user: AuthUser): Promise<void> {
      const maxAge = SESSION_SECONDS[user.role];
      const issuedAt = Math.floor(Date.now() / 1000);
      const token = await sign(
        { sub: String(user.id), role: user.role, iat: issuedAt, exp: issuedAt + maxAge },
        config.jwtSecret,
        "HS256",
      );
      setCookie(c, SESSION_COOKIE, token, { ...cookieOptions, maxAge });
    },
    signOut(c: Context): void {
      deleteCookie(c, SESSION_COOKIE, cookieOptions);
    },
    userFromToken,
    userFromRequest: (request: Request): Promise<AuthUser | null> =>
      userFromToken(tokenFromCookieHeader(request.headers.get("cookie"))),
    requireUser,
    requireClinician,
    requireAdmin,
    forbidden,
  };
}

export type Auth = ReturnType<typeof createAuth>;
