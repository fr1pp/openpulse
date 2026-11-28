import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;

export default defineConfig({
  testDir: "./e2e",
  // The tests share one server and its simulator, so they run one at a time.
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "line",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /mobile\.spec\.ts/ },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"] },
      testMatch: /(a11y|mobile|screenshots)\.spec\.ts/,
    },
  ],
  webServer: {
    // The real server on a throwaway database, serving the built client: what production runs.
    command: "bun ../server/src/index.ts",
    // Readiness is read from the server's log, not probed over HTTP. Under WSL2 mirrored
    // networking a connect to a closed port on 127.0.0.1 hangs for about two minutes
    // instead of being refused, and Playwright's probe has no timeout of its own.
    wait: { stdout: /listening on/ },
    env: {
      PORT: String(PORT),
      DB_PATH: ":memory:",
      CLIENT_DIST: "./dist",
    },
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
