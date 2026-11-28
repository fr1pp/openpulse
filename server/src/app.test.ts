import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createTestServer } from "./testing.ts";

describe("api", () => {
  const server = createTestServer();

  test("health needs no session", async () => {
    const response = await server.send("/api/health");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });

  test("an unknown api path is a JSON 404 for any method", async () => {
    for (const method of ["GET", "POST", "DELETE"]) {
      const response = await server.send("/api/nope", { method });
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ error: "Not found" });
    }
  });

  test("responses carry the default security headers but no content security policy", async () => {
    const response = await server.send("/api/health");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-frame-options")).toBe("SAMEORIGIN");
    expect(response.headers.get("content-security-policy")).toBeNull();
  });

  test("without a built client, pages are a 404", async () => {
    expect((await server.send("/dashboard")).status).toBe(404);
  });
});

describe("built client", () => {
  let dist: string;
  let server: ReturnType<typeof createTestServer>;

  beforeAll(() => {
    dist = mkdtempSync(join(tmpdir(), "openpulse-dist-"));
    mkdirSync(join(dist, "assets"));
    writeFileSync(join(dist, "index.html"), "<!doctype html><title>openpulse</title>");
    writeFileSync(join(dist, "favicon.svg"), "<svg/>");
    writeFileSync(join(dist, "assets", "app-abc123.js"), "console.log(1)");
    writeFileSync(join(dist, "..", "openpulse-secret.txt"), "secret");
    server = createTestServer({ config: { clientDist: dist } });
  });

  afterAll(() => {
    rmSync(dist, { recursive: true, force: true });
    rmSync(join(dist, "..", "openpulse-secret.txt"), { force: true });
  });

  test("the root and client routes get index.html, uncached", async () => {
    for (const path of ["/", "/dashboard", "/patients/3", "/assets"]) {
      const response = await server.send(path);
      expect(response.status).toBe(200);
      expect(await response.text()).toContain("<title>openpulse</title>");
      expect(response.headers.get("cache-control")).toBe("no-cache");
      expect(response.headers.get("content-type")).toContain("text/html");
    }
  });

  test("hashed assets are served as immutable", async () => {
    const response = await server.send("/assets/app-abc123.js");
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("console.log(1)");
    expect(response.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(response.headers.get("content-type")).toContain("javascript");
  });

  test("other files are served without the immutable header", async () => {
    const response = await server.send("/favicon.svg");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBeNull();
  });

  test("a missing file with an extension is a 404, not the app shell", async () => {
    const response = await server.send("/assets/app-old.js");
    expect(response.status).toBe(404);
  });

  test("a path can't climb out of the client directory", async () => {
    const response = await server.app.request("http://localhost/%2e%2e/openpulse-secret.txt");
    expect(await response.text()).not.toContain("secret");
  });

  test("api paths never fall through to the client", async () => {
    const response = await server.send("/api/nope");
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Not found" });
  });
});
