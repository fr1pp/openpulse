import { describe, expect, test } from "bun:test";

import { loadConfig } from "./config.ts";

describe("loadConfig", () => {
  test("has development defaults", () => {
    const config = loadConfig({});
    expect(config).toMatchObject({
      port: 3001,
      dbPath: "./openpulse.db",
      production: false,
      historyDays: 7,
    });
    expect(config.clientDist).toEndWith("/client/dist");
    expect(config.jwtSecret).toBe(loadConfig({}).jwtSecret);
  });

  test("reads the environment", () => {
    const config = loadConfig({
      PORT: "8080",
      DB_PATH: "/data/openpulse.db",
      JWT_SECRET: "from-env",
      CLIENT_DIST: "/srv/client",
      HISTORY_DAYS: "3",
      NODE_ENV: "production",
    });
    expect(config).toEqual({
      port: 8080,
      dbPath: "/data/openpulse.db",
      production: true,
      jwtSecret: "from-env",
      clientDist: "/srv/client",
      historyDays: 3,
    });
  });

  test("ignores numbers that make no sense", () => {
    expect(loadConfig({ PORT: "abc", HISTORY_DAYS: "-2" })).toMatchObject({
      port: 3001,
      historyDays: 7,
    });
  });

  test("production without a secret gets a random one per boot, never the development default", () => {
    const first = loadConfig({ NODE_ENV: "production" }).jwtSecret;
    const second = loadConfig({ NODE_ENV: "production" }).jwtSecret;
    expect(first).not.toBe(second);
    expect(first).not.toBe(loadConfig({}).jwtSecret);
    expect(first.length).toBeGreaterThanOrEqual(64);
  });
});
