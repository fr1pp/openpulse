import { fullName } from "@openpulse/shared";
import type { Context } from "hono";

import type { SessionConfig } from "./auth.ts";
import type { ClinicianStore } from "./db/clinicians.ts";
import type { PatientStore } from "./db/patients.ts";
import type { VitalStore } from "./db/vitals.ts";
import type { EventLog } from "./events.ts";
import type { LiveHub } from "./live.ts";
import type { FailureLimiter } from "./rate-limit.ts";
import type { SimulatorEngine } from "./simulator/engine.ts";
import type { Vitals } from "./simulator/model.ts";

export interface AppDeps {
  config: SessionConfig;
  patients: PatientStore;
  clinicians: ClinicianStore;
  vitals: VitalStore;
  engine: SimulatorEngine;
  events: EventLog;
  hub: LiveHub;
  limiter?: FailureLimiter;
  /** Checks a password against a stored bcrypt hash. */
  verifyPassword: (password: string, hash: string) => Promise<boolean>;
  /** Off where the host compresses responses itself, as Cloudflare does. */
  compress?: boolean;
  /** Answers every request the API doesn't; without it those are 404s. */
  serveClient?: (c: Context) => Promise<Response>;
}

export function syncSimulator(
  deps: Pick<AppDeps, "patients" | "engine">,
  latent?: ReadonlyMap<number, Vitals>,
): void {
  deps.engine.syncPatients(
    deps.patients.list().map((patient) => ({
      id: patient.id,
      name: fullName(patient),
      latent: latent?.get(patient.id),
    })),
  );
}
