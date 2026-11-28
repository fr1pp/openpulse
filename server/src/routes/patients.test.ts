import { beforeEach, describe, expect, test } from "bun:test";

import { ACCESS_CODE_ALPHABET } from "@openpulse/shared";
import type { PatientDetail } from "@openpulse/shared";

import { ADMIN, createTestServer, NURSE } from "../testing.ts";
import type { TestServer } from "../testing.ts";
import { generateAccessCode } from "./patients.ts";

let server: TestServer;
let admin: string;
let nurse: string;
let patient: string;

// bcrypt at cost 12 is slow, so the three sessions are made once and reused on fresh servers
// that share the default test secret.
const sessions = (async () => {
  const first = createTestServer();
  return {
    admin: await first.signIn(ADMIN),
    nurse: await first.signIn(NURSE),
    patient: await first.signInPatient("PS32"),
  };
})();

beforeEach(async () => {
  server = createTestServer();
  ({ admin, nurse, patient } = await sessions);
});

const newPatient = {
  firstName: "Grace",
  lastName: "Hopper",
  dateOfBirth: "1986-12-09",
  gender: "female",
  primaryCondition: "Hypertension",
};

describe("access", () => {
  const routes = [
    ["GET", "/api/patients", "clinician"],
    ["POST", "/api/patients", "admin"],
    ["GET", "/api/patients/1", "clinician"],
    ["PATCH", "/api/patients/1", "clinician"],
    ["DELETE", "/api/patients/1", "admin"],
    ["POST", "/api/patients/1/access-code", "admin"],
  ] as const;

  test.each(routes)("%s %s needs a session", async (method, path) => {
    const response = await server.send(path, { method });
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Sign in to continue" });
  });

  test.each(routes)("%s %s refuses a patient", async (method, path) => {
    const response = await server.send(path, { method, cookie: patient });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "You don't have access to that" });
  });

  test.each(routes.filter(([, , role]) => role === "admin"))(
    "%s %s refuses a clinician who isn't an admin",
    async (method, path) => {
      const response = await server.send(path, { method, cookie: nurse, json: newPatient });
      expect(response.status).toBe(403);
      expect(server.patients.list()).toHaveLength(9);
      expect(server.patients.get(1)?.accessCode).toBe("PS32");
    },
  );
});

describe("reading", () => {
  test("the list has no access codes and is ordered by last name", async () => {
    const response = await server.send("/api/patients", { cookie: nurse });
    const list = (await response.json()) as Array<Record<string, unknown>>;
    expect(list).toHaveLength(9);
    expect(list[0]).toEqual({
      id: 6,
      firstName: "Robert",
      lastName: "Chen",
      dateOfBirth: "1955-08-22",
      gender: "male",
      primaryCondition: "Post-CABG recovery, hyperlipidemia",
    });
  });

  test("the detail has the access code", async () => {
    const response = await server.send("/api/patients/1", { cookie: nurse });
    expect(await response.json()).toMatchObject({ id: 1, accessCode: "PS32", firstName: "Priya" });
  });

  test.each(["999", "abc", "0", "1.5"])("an id of %s is a 404", async (id) => {
    const response = await server.send(`/api/patients/${id}`, { cookie: nurse });
    expect(response.status).toBe(404);
  });
});

describe("creating", () => {
  test("an admin creates a patient with a generated code, and the simulator picks it up", async () => {
    const response = await server.send("/api/patients", { cookie: admin, json: newPatient });
    expect(response.status).toBe(201);
    const created = (await response.json()) as PatientDetail;
    expect(created).toMatchObject({ ...newPatient, id: 10, notes: null });
    expect(created.accessCode).toMatch(new RegExp(`^[${ACCESS_CODE_ALPHABET}]{4}$`));

    expect(server.engine.has(10)).toBe(true);
    expect(server.engine.status().patients.find((p) => p.patientId === 10)?.name).toBe(
      "Grace Hopper",
    );
    expect((await server.signInPatient(created.accessCode)).length).toBeGreaterThan(10);
  });

  test("invalid fields come back by name and nothing is created", async () => {
    const response = await server.send("/api/patients", {
      cookie: admin,
      json: { firstName: " ", lastName: "Hopper", dateOfBirth: "09/12/1986", gender: "robot" },
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Check the highlighted fields",
      fields: {
        firstName: "Enter a first name",
        dateOfBirth: "Enter a date of birth",
        gender: "Choose a gender",
      },
    });
    expect(server.patients.list()).toHaveLength(9);
  });
});

describe("updating", () => {
  test("any clinician can change details, and a rename reaches the simulator", async () => {
    const response = await server.send("/api/patients/1", {
      method: "PATCH",
      cookie: nurse,
      json: { lastName: "Rao" },
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      firstName: "Priya",
      lastName: "Rao",
      primaryCondition: "Gestational hypertension",
      accessCode: "PS32",
    });
    expect(server.engine.status().patients.find((p) => p.patientId === 1)?.name).toBe("Priya Rao");
  });

  test("an empty update and a bad field are 400s", async () => {
    const empty = await server.send("/api/patients/1", {
      method: "PATCH",
      cookie: nurse,
      json: {},
    });
    expect(empty.status).toBe(400);
    expect(await empty.json()).toEqual({ error: "Nothing to update" });

    const bad = await server.send("/api/patients/1", {
      method: "PATCH",
      cookie: nurse,
      json: { dateOfBirth: "2999-01-01" },
    });
    expect(await bad.json()).toMatchObject({
      fields: { dateOfBirth: "A date of birth can't be in the future" },
    });
  });

  test("an unknown patient is a 404", async () => {
    const response = await server.send("/api/patients/999", {
      method: "PATCH",
      cookie: nurse,
      json: { lastName: "Rao" },
    });
    expect(response.status).toBe(404);
  });
});

describe("deleting", () => {
  test("a deleted patient is gone everywhere and can't sign in", async () => {
    const response = await server.send("/api/patients/1", { method: "DELETE", cookie: admin });
    expect(response.status).toBe(204);

    expect((await server.send("/api/patients/1", { cookie: admin })).status).toBe(404);
    expect((await server.send("/api/patients/1", { method: "DELETE", cookie: admin })).status).toBe(
      404,
    );
    expect(server.engine.has(1)).toBe(false);
    const list = (await (
      await server.send("/api/patients", { cookie: admin })
    ).json()) as unknown[];
    expect(list).toHaveLength(8);
    expect((await server.send("/api/auth/patient-login", { json: { code: "PS32" } })).status).toBe(
      401,
    );
    expect((await server.send("/api/auth/me", { cookie: patient })).status).toBe(401);
  });
});

describe("access codes", () => {
  test("regenerating gives a new code and the old one stops working", async () => {
    const response = await server.send("/api/patients/1/access-code", {
      method: "POST",
      cookie: admin,
    });
    expect(response.status).toBe(200);
    const updated = (await response.json()) as PatientDetail;
    expect(updated.accessCode).not.toBe("PS32");
    expect(updated.id).toBe(1);

    expect((await server.send("/api/auth/patient-login", { json: { code: "PS32" } })).status).toBe(
      401,
    );
    expect(
      (await server.send("/api/auth/patient-login", { json: { code: updated.accessCode } })).status,
    ).toBe(200);
  });

  test("an unknown patient is a 404", async () => {
    const response = await server.send("/api/patients/999/access-code", {
      method: "POST",
      cookie: admin,
    });
    expect(response.status).toBe(404);
  });

  test("generated codes skip codes already in use", () => {
    const taken = new Set<string>();
    let calls = 0;
    const code = generateAccessCode((candidate) => {
      calls += 1;
      if (calls <= 3) {
        taken.add(candidate);
        return true;
      }
      return false;
    });
    expect(calls).toBe(4);
    expect(taken.has(code)).toBe(false);
    expect(code).toMatch(new RegExp(`^[${ACCESS_CODE_ALPHABET}]{4}$`));
  });
});
