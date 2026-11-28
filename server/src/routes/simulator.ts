import { applyScenarioSchema, speedSchema } from "@openpulse/shared";
import { Hono } from "hono";
import { z } from "zod";

import type { Auth, AuthEnv } from "../auth.ts";
import type { AppDeps } from "../deps.ts";
import { notFound, readBody } from "../http.ts";
import { listScenarios } from "../simulator/scenarios.ts";

const resetSchema = z.object({ patientId: z.number().int().positive().optional() });
const NOT_SIMULATED = "That patient isn't being simulated";

export function simulatorRoutes(deps: AppDeps, auth: Auth) {
  const { engine } = deps;

  return new Hono<AuthEnv>()
    .use(auth.requireClinician)
    .get("/", (c) => c.json(engine.status()))
    .get("/scenarios", (c) => c.json(listScenarios()))
    .post("/pause", (c) => {
      engine.pause();
      return c.json(engine.status());
    })
    .post("/resume", (c) => {
      engine.resume();
      return c.json(engine.status());
    })
    .post("/speed", async (c) => {
      const { speed } = await readBody(c, speedSchema);
      engine.setSpeed(speed);
      return c.json(engine.status());
    })
    .post("/scenario", async (c) => {
      const { patientId, scenarioId } = await readBody(c, applyScenarioSchema);
      if (!engine.applyScenario(patientId, scenarioId)) throw notFound(NOT_SIMULATED);
      return c.json(engine.status());
    })
    .post("/reset", async (c) => {
      const { patientId } = await readBody(c, resetSchema, { optional: true });
      if (!engine.reset(patientId)) throw notFound(NOT_SIMULATED);
      return c.json(engine.status());
    });
}
