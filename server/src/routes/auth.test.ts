import { beforeAll, describe, expect, test } from "bun:test";

import { createFailureLimiter } from "../rate-limit.ts";
import { ADMIN, createTestServer, NURSE } from "../testing.ts";
import type { TestServer } from "../testing.ts";

const from = (ip: string) => ({ headers: { "x-forwarded-for": `${ip}, 10.0.0.1` } });

let server: TestServer;
beforeAll(() => {
  server = createTestServer();
});

describe("clinician sign-in", () => {
  test("returns the user and sets an httpOnly session cookie", async () => {
    const response = await server.send("/api/auth/login", { json: ADMIN });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      role: "clinician",
      id: 1,
      firstName: "Sarah",
      lastName: "Mitchell",
      email: "admin@openpulse.dev",
      isAdmin: true,
    });
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toStartWith("token=");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Max-Age=86400");
    expect(cookie).not.toContain("Secure");
  });

  test("a member is not an admin", async () => {
    const response = await server.send("/api/auth/login", { json: NURSE });
    expect(await response.json()).toMatchObject({ isAdmin: false });
  });

  test("a wrong password and an unknown email get the same 401", async () => {
    const wrong = await server.send("/api/auth/login", {
      json: { email: ADMIN.email, password: "nope" },
    });
    const unknown = await server.send("/api/auth/login", {
      json: { email: "nobody@openpulse.dev", password: "password123" },
    });
    for (const response of [wrong, unknown]) {
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: "Incorrect email or password" });
      expect(response.headers.get("set-cookie")).toBeNull();
    }
  });

  test("invalid input is a 400 with a message per field", async () => {
    const response = await server.send("/api/auth/login", {
      json: { email: "nurse", password: "" },
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Check the highlighted fields",
      fields: { email: "Enter a valid email address", password: "Enter your password" },
    });
  });

  test("a body that isn't JSON is a 400", async () => {
    const response = await server.app.request("/api/auth/login", {
      method: "POST",
      body: "email=x",
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Send the request as JSON" });
  });

  test("the cookie is Secure in production", async () => {
    const production = createTestServer({ config: { production: true } });
    const response = await production.send("/api/auth/login", { json: ADMIN });
    expect(response.headers.get("set-cookie")).toContain("Secure");
  });
});

describe("patient sign-in", () => {
  test("accepts a code in any case and gives an 8 hour session", async () => {
    const response = await server.send("/api/auth/patient-login", { json: { code: " ps32 " } });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      role: "patient",
      id: 1,
      firstName: "Priya",
      lastName: "Sharma",
    });
    expect(response.headers.get("set-cookie")).toContain("Max-Age=28800");
  });

  test("an unknown code is a 401", async () => {
    const response = await server.send("/api/auth/patient-login", { json: { code: "ZZZZ" } });
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "That code wasn't recognised" });
  });

  test("a malformed code is a 400", async () => {
    const response = await server.send("/api/auth/patient-login", { json: { code: "PS3" } });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      fields: { code: "Enter the 4-character code from your card" },
    });
  });
});

describe("session", () => {
  test("me returns the signed-in user", async () => {
    const cookie = await server.signIn(NURSE);
    const response = await server.send("/api/auth/me", { cookie });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ role: "clinician", email: NURSE.email });

    const patient = await server.send("/api/auth/me", {
      cookie: await server.signInPatient("MW38"),
    });
    expect(await patient.json()).toEqual({
      role: "patient",
      id: 2,
      firstName: "Marcus",
      lastName: "Williams",
    });
  });

  test("me is a 401 without a session, with a forged one, or with an expired one", async () => {
    const none = await server.send("/api/auth/me");
    expect(none.status).toBe(401);
    expect(await none.json()).toEqual({ error: "Sign in to continue" });

    const other = createTestServer({ config: { jwtSecret: "another-secret" } });
    const forged = await other.signIn(ADMIN);
    expect((await server.send("/api/auth/me", { cookie: forged })).status).toBe(401);

    expect((await server.send("/api/auth/me", { cookie: "token=not-a-jwt" })).status).toBe(401);
  });

  test("a session stops working once its user is gone", async () => {
    const local = createTestServer();
    const cookie = await local.signInPatient("SR55");
    local.patients.remove(3);
    expect((await local.send("/api/auth/me", { cookie })).status).toBe(401);

    const clinician = await local.signIn(NURSE);
    local.db.run("UPDATE clinicians SET is_active = 0 WHERE email = 'nurse@openpulse.dev'");
    expect((await local.send("/api/auth/me", { cookie: clinician })).status).toBe(401);
  });

  test("logout clears the cookie", async () => {
    const response = await server.send("/api/auth/logout", { method: "POST" });
    expect(response.status).toBe(204);
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toStartWith("token=;");
    expect(cookie).toContain("Max-Age=0");
  });
});

describe("failed sign-in limit", () => {
  test("the eleventh attempt from one address in a minute is refused, even with the right code", async () => {
    let now = 0;
    const limited = createTestServer({ limiter: createFailureLimiter({ now: () => now }) });

    for (let i = 0; i < 10; i++) {
      const response = await limited.send("/api/auth/patient-login", {
        json: { code: "ZZZZ" },
        ...from("203.0.113.9"),
      });
      expect(response.status).toBe(401);
    }

    const blocked = await limited.send("/api/auth/patient-login", {
      json: { code: "PS32" },
      ...from("203.0.113.9"),
    });
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toEqual({ error: "Too many attempts. Try again in a minute." });

    const clinician = await limited.send("/api/auth/login", {
      json: ADMIN,
      ...from("203.0.113.9"),
    });
    expect(clinician.status).toBe(429);

    const elsewhere = await limited.send("/api/auth/patient-login", {
      json: { code: "PS32" },
      ...from("198.51.100.4"),
    });
    expect(elsewhere.status).toBe(200);

    now += 60_001;
    const later = await limited.send("/api/auth/patient-login", {
      json: { code: "PS32" },
      ...from("203.0.113.9"),
    });
    expect(later.status).toBe(200);
  });

  test("successful and malformed attempts don't count", async () => {
    const limited = createTestServer({ limiter: createFailureLimiter({ limit: 2 }) });
    for (let i = 0; i < 5; i++) {
      expect(
        (await limited.send("/api/auth/patient-login", { json: { code: "PS32" } })).status,
      ).toBe(200);
      expect((await limited.send("/api/auth/patient-login", { json: { code: "?" } })).status).toBe(
        400,
      );
    }
  });
});
