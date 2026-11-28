import { fullName } from "@openpulse/shared";

import type { Config } from "./config.ts";
import type { ClinicianStore } from "./db/clinicians.ts";
import type { PatientStore } from "./db/patients.ts";
import type { VitalStore } from "./db/vitals.ts";
import type { EventLog } from "./events.ts";
import type { LiveHub } from "./live.ts";
import type { FailureLimiter } from "./rate-limit.ts";
import type { SimulatorEngine } from "./simulator/engine.ts";
import type { Vitals } from "./simulator/model.ts";

export interface AppDeps {
  config: Config;
  patients: PatientStore;
  clinicians: ClinicianStore;
  vitals: VitalStore;
  engine: SimulatorEngine;
  events: EventLog;
  hub: LiveHub;
  limiter?: FailureLimiter;
}

/** Brings the simulator in line with the stored patients. */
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
