import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";

import { createAuth } from "./auth.ts";
import type { AppDeps } from "./deps.ts";
import { RequestError } from "./http.ts";
import { log } from "./log.ts";
import { authRoutes } from "./routes/auth.ts";
import { patientRoutes } from "./routes/patients.ts";
import { simulatorRoutes } from "./routes/simulator.ts";
import { vitalRoutes } from "./routes/vitals.ts";
import { createStaticHandler } from "./static.ts";

export function createApp(deps: AppDeps) {
  const auth = createAuth(deps.config, deps);
  const app = new Hono();

  app.use(secureHeaders());

  app.get("/api/health", (c) => c.json({ status: "ok" }));
  app.route("/api/auth", authRoutes(deps, auth));
  app.route("/api/patients", patientRoutes(deps, auth));
  app.route("/api/vitals", vitalRoutes(deps, auth));
  app.route("/api/simulator", simulatorRoutes(deps, auth));
  app.get("/api/events", auth.requireClinician, (c) => c.json(deps.events.list()));
  app.all("/api/*", (c) => c.json({ error: "Not found" }, 404));

  const serveClient = createStaticHandler(deps.config.clientDist);
  if (serveClient) app.get("*", serveClient);

  app.notFound((c) => c.json({ error: "Not found" }, 404));
  app.onError((error, c) => {
    if (error instanceof RequestError) return c.json(error.body, error.status);
    log(`Unhandled error on ${c.req.method} ${c.req.path}: ${error.stack ?? error.message}`);
    return c.json({ error: "Something went wrong" }, 500);
  });

  return { app, auth };
}
