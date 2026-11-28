import { isTimeRange } from "@openpulse/shared";
import { Hono } from "hono";
import { createMiddleware } from "hono/factory";

import type { Auth, AuthEnv } from "../auth.ts";
import type { AppDeps } from "../deps.ts";
import { idParam } from "../http.ts";

export function vitalRoutes(deps: AppDeps, auth: Auth) {
  const { vitals } = deps;

  const ownVitalsOnly = createMiddleware<AuthEnv>(async (c, next) => {
    const user = c.get("user");
    if (user.role === "patient" && user.id !== idParam(c, "patientId")) return auth.forbidden(c);
    await next();
  });

  return new Hono<AuthEnv>()
    .get("/ward", auth.requireClinician, (c) => c.json(vitals.ward()))
    .get("/:patientId/latest", auth.requireUser, ownVitalsOnly, (c) =>
      c.json(vitals.latest(idParam(c, "patientId"))),
    )
    .get("/:patientId/history", auth.requireUser, ownVitalsOnly, (c) => {
      const range = c.req.query("range");
      if (!isTimeRange(range)) {
        return c.json({ error: "Choose a range of 1h, 6h, 1d or 7d" }, 400);
      }
      return c.json(vitals.history(idParam(c, "patientId"), range));
    });
}
