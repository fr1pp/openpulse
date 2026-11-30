import type { ClinicalEvent, SimulatorStatus, VitalReading } from "@openpulse/shared";

import { createApp } from "./app.ts";
import type { Config } from "./config.ts";
import { createClinicianStore } from "./db/clinicians.ts";
import { bunSql, openDatabase } from "./db/database.ts";
import { createPatientStore } from "./db/patients.ts";
import { seed } from "./db/seed.ts";
import { createVitalStore } from "./db/vitals.ts";
import { syncSimulator } from "./deps.ts";
import { createEventLog } from "./events.ts";
import { createLiveHub } from "./live.ts";
import type { FailureLimiter } from "./rate-limit.ts";
import { SimulatorEngine } from "./simulator/engine.ts";
import { seededRandom } from "./simulator/model.ts";
import { createStaticHandler } from "./static.ts";

export const ADMIN = { email: "admin@openpulse.dev", password: "password123" };
export const NURSE = { email: "nurse@openpulse.dev", password: "password123" };

export const testConfig: Config = {
  port: 0,
  dbPath: ":memory:",
  production: false,
  jwtSecret: "test-secret",
  clientDist: "/nonexistent",
  historyDays: 7,
};

function cookieFrom(response: Response): string {
  const header = response.headers.get("set-cookie");
  if (!header) throw new Error(`No session cookie on a ${response.status} response`);
  return header.split(";")[0] ?? "";
}

/** A seeded in-memory server whose simulator only ticks when a test calls `engine.tick()`. */
export function createTestServer(
  options: { limiter?: FailureLimiter; config?: Partial<Config> } = {},
) {
  const config = { ...testConfig, ...options.config };
  const db = openDatabase(":memory:");
  const sql = bunSql(db);
  const patients = createPatientStore(sql);
  const clinicians = createClinicianStore(sql);
  const vitals = createVitalStore(sql);
  seed({ clinicians, patients });
  const events = createEventLog();
  const hub = createLiveHub();
  const published = {
    readings: [] as VitalReading[][],
    events: [] as ClinicalEvent[],
    statuses: [] as SimulatorStatus[],
  };

  const engine = new SimulatorEngine({
    onReadings(readings) {
      vitals.insertMany(readings);
      hub.vitals(readings);
      published.readings.push(readings);
    },
    onEvent(event) {
      events.add(event);
      hub.event(event);
      published.events.push(event);
    },
    onStatus(status) {
      hub.simulator(status);
      published.statuses.push(status);
    },
    random: seededRandom(5),
    setTimer: () => () => {},
  });
  syncSimulator({ patients, engine });

  const { app, auth } = createApp({
    config,
    patients,
    clinicians,
    vitals,
    engine,
    events,
    hub,
    limiter: options.limiter,
    verifyPassword: (password, hash) => Bun.password.verify(password, hash),
    compress: true,
    serveClient: createStaticHandler(config.clientDist) ?? undefined,
  });

  async function send(
    path: string,
    init: {
      method?: string;
      json?: unknown;
      body?: string;
      cookie?: string;
      headers?: Record<string, string>;
    } = {},
  ): Promise<Response> {
    // What a browser on the app's own pages sends; without it the CSRF check refuses a POST with no body.
    const headers: Record<string, string> = { origin: "http://localhost", ...init.headers };
    if (init.cookie) headers.cookie = init.cookie;
    if (init.json !== undefined) headers["content-type"] = "application/json";
    return app.request(path, {
      method: init.method ?? (init.json === undefined ? "GET" : "POST"),
      headers,
      body: init.json === undefined ? init.body : JSON.stringify(init.json),
    });
  }

  return {
    db,
    app,
    auth,
    hub,
    engine,
    events,
    patients,
    clinicians,
    vitals,
    published,
    send,
    cookieFrom,
    async signIn(credentials: { email: string; password: string }): Promise<string> {
      return cookieFrom(await send("/api/auth/login", { json: credentials }));
    },
    async signInPatient(code: string): Promise<string> {
      return cookieFrom(await send("/api/auth/patient-login", { json: { code } }));
    },
  };
}

export type TestServer = ReturnType<typeof createTestServer>;
