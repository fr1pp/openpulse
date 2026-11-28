import { randomBytes } from "node:crypto";
import { resolve } from "node:path";

import { log } from "./log.ts";

export interface Config {
  port: number;
  dbPath: string;
  production: boolean;
  jwtSecret: string;
  clientDist: string;
  historyDays: number;
}

const DEV_SECRET = "openpulse-dev-secret";

type Env = Record<string, string | undefined>;

function positiveNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function loadConfig(env: Env = process.env): Config {
  const production = env.NODE_ENV === "production";
  let jwtSecret = env.JWT_SECRET;
  if (!jwtSecret) {
    if (production) {
      jwtSecret = randomBytes(32).toString("hex");
      log("JWT_SECRET is not set: using a random secret, so sessions end when the server restarts");
    } else {
      jwtSecret = DEV_SECRET;
    }
  }
  return {
    port: positiveNumber(env.PORT, 3001),
    dbPath: env.DB_PATH || "./openpulse.db",
    production,
    jwtSecret,
    clientDist: resolve(env.CLIENT_DIST || resolve(import.meta.dir, "../../client/dist")),
    historyDays: positiveNumber(env.HISTORY_DAYS, 7),
  };
}
