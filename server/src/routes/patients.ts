import {
  ACCESS_CODE_ALPHABET,
  ACCESS_CODE_LENGTH,
  patientInputSchema,
  patientUpdateSchema,
} from "@openpulse/shared";
import { Hono } from "hono";

import type { Auth, AuthEnv } from "../auth.ts";
import { syncSimulator } from "../deps.ts";
import type { AppDeps } from "../deps.ts";
import { idParam, notFound, readBody } from "../http.ts";

const PATIENT_NOT_FOUND = "That patient doesn't exist";

export function generateAccessCode(isTaken: (code: string) => boolean): string {
  for (let attempt = 0; attempt < 200; attempt++) {
    const bytes = crypto.getRandomValues(new Uint8Array(ACCESS_CODE_LENGTH));
    // The alphabet has 32 characters, so a byte modulo its length is unbiased.
    const code = Array.from(
      bytes,
      (byte) => ACCESS_CODE_ALPHABET[byte % ACCESS_CODE_ALPHABET.length],
    ).join("");
    if (!isTaken(code)) return code;
  }
  throw new Error("Could not generate an unused access code");
}

export function patientRoutes(deps: AppDeps, auth: Auth) {
  const { patients } = deps;
  const rosterChanged = () => {
    syncSimulator(deps);
    deps.hub.patientsChanged();
  };

  return new Hono<AuthEnv>()
    .get("/", auth.requireClinician, (c) => c.json(patients.list()))
    .post("/", auth.requireAdmin, async (c) => {
      const input = await readBody(c, patientInputSchema);
      const created = patients.create({
        ...input,
        accessCode: generateAccessCode(patients.accessCodeTaken),
      });
      rosterChanged();
      return c.json(created, 201);
    })
    .get("/:id", auth.requireClinician, (c) => {
      const patient = patients.get(idParam(c, "id"));
      if (!patient) throw notFound(PATIENT_NOT_FOUND);
      return c.json(patient);
    })
    .patch("/:id", auth.requireClinician, async (c) => {
      const id = idParam(c, "id");
      const changes = await readBody(c, patientUpdateSchema);
      const updated = patients.update(id, changes);
      if (!updated) throw notFound(PATIENT_NOT_FOUND);
      rosterChanged();
      return c.json(updated);
    })
    .delete("/:id", auth.requireAdmin, (c) => {
      if (!patients.remove(idParam(c, "id"))) throw notFound(PATIENT_NOT_FOUND);
      rosterChanged();
      return c.body(null, 204);
    })
    .post("/:id/access-code", auth.requireAdmin, (c) => {
      const updated = patients.setAccessCode(
        idParam(c, "id"),
        generateAccessCode(patients.accessCodeTaken),
      );
      if (!updated) throw notFound(PATIENT_NOT_FOUND);
      return c.json(updated);
    });
}
