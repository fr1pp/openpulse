import { loginSchema, patientLoginSchema } from "@openpulse/shared";
import type { Context } from "hono";
import { Hono } from "hono";

import { clinicianUser, patientUser } from "../auth.ts";
import type { Auth, AuthEnv } from "../auth.ts";
import type { AppDeps } from "../deps.ts";
import { readBody } from "../http.ts";
import { createFailureLimiter } from "../rate-limit.ts";

// Verifying against a real hash when the email is unknown keeps response time
// from revealing which emails have accounts.
const DECOY_HASH = "$2b$12$SPzxgOy7SKBajzkpqAODc.G6gQAaawNg3b1os4a4YIRQhreyoqAgm";

interface AddressSource {
  requestIP(request: Request): { address: string } | null;
}

type Env = AuthEnv & { Bindings: { server?: AddressSource } | undefined };

function clientIp(c: Context<Env>): string {
  const forwarded = c.req.header("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  return c.env?.server?.requestIP(c.req.raw)?.address ?? "unknown";
}

const tooMany = (c: Context) => c.json({ error: "Too many attempts. Try again in a minute." }, 429);

export function authRoutes(deps: AppDeps, auth: Auth) {
  const limiter = deps.limiter ?? createFailureLimiter();
  return new Hono<Env>()
    .post("/login", async (c) => {
      const ip = clientIp(c);
      if (limiter.blocked(ip)) return tooMany(c);
      const { email, password } = await readBody(c, loginSchema);
      const clinician = deps.clinicians.getByEmail(email);
      const valid = await deps.verifyPassword(password, clinician?.passwordHash ?? DECOY_HASH);
      if (!clinician || !valid) {
        limiter.fail(ip);
        return c.json({ error: "Incorrect email or password" }, 401);
      }
      const user = clinicianUser(clinician);
      await auth.signIn(c, user);
      return c.json(user);
    })
    .post("/patient-login", async (c) => {
      const ip = clientIp(c);
      if (limiter.blocked(ip)) return tooMany(c);
      const { code } = await readBody(c, patientLoginSchema);
      const patient = deps.patients.getByAccessCode(code);
      if (!patient) {
        limiter.fail(ip);
        return c.json({ error: "That code wasn't recognised" }, 401);
      }
      const user = patientUser(patient);
      await auth.signIn(c, user);
      return c.json(user);
    })
    .get("/me", auth.requireUser, (c) => c.json(c.get("user")))
    .post("/logout", (c) => {
      auth.signOut(c);
      return c.body(null, 204);
    });
}
