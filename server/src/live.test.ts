import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { LIVE_PATH } from "@openpulse/shared";
import type { LiveMessage } from "@openpulse/shared";

import { startServer } from "./server.ts";
import { createTestServer, NURSE } from "./testing.ts";
import type { TestServer } from "./testing.ts";

let context: TestServer;
let server: ReturnType<typeof startServer>;
const sockets: WebSocket[] = [];

beforeAll(() => {
  context = createTestServer();
  server = startServer({ app: context.app, auth: context.auth, hub: context.hub, port: 0 });
});

afterAll(async () => {
  for (const socket of sockets) socket.close();
  await server.stop(true);
});

function connect(cookie?: string) {
  const messages: LiveMessage[] = [];
  const socket = new WebSocket(`ws://localhost:${server.port}${LIVE_PATH}`, {
    headers: cookie ? { cookie } : {},
  });
  sockets.push(socket);
  socket.addEventListener("message", (event) => {
    messages.push(JSON.parse(String(event.data)) as LiveMessage);
  });
  const opened = new Promise<boolean>((resolve) => {
    socket.addEventListener("open", () => resolve(true));
    socket.addEventListener("error", () => resolve(false));
    socket.addEventListener("close", () => resolve(false));
  });
  return { socket, messages, opened };
}

async function until(condition: () => boolean, label: string): Promise<void> {
  const deadline = Date.now() + 2000;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${label}`);
    await Bun.sleep(5);
  }
}

describe("live socket", () => {
  test("an upgrade without a session is refused with a 401", async () => {
    const response = await fetch(`http://localhost:${server.port}${LIVE_PATH}`, {
      headers: { upgrade: "websocket", connection: "Upgrade" },
    });
    expect(response.status).toBe(401);
    expect(await connect().opened).toBe(false);
    expect(await connect("token=forged").opened).toBe(false);
  });

  test("a cookie that can't be decoded is a 401, not a crash", async () => {
    const response = await fetch(`http://localhost:${server.port}${LIVE_PATH}`, {
      headers: { cookie: "token=%E0%A4%A" },
    });
    expect(response.status).toBe(401);
  });

  test("a page on another origin can't open the socket with the visitor's session", async () => {
    const cookie = await context.signIn(NURSE);
    const url = `http://localhost:${server.port}${LIVE_PATH}`;
    const foreign = await fetch(url, { headers: { cookie, origin: "https://evil.example" } });
    expect(foreign.status).toBe(403);
    const own = await fetch(url, {
      headers: { cookie, origin: `https://localhost:${server.port}` },
    });
    expect(own.status).toBe(426);
  });

  test("a body far larger than any request the API takes is refused", async () => {
    const response = await fetch(`http://localhost:${server.port}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "a".repeat(200_000), password: "x" }),
    });
    expect(response.status).toBe(413);
  });

  test("a clinician gets every reading, events and simulator status; a patient only their own readings", async () => {
    const clinician = connect(await context.signIn(NURSE));
    const priya = connect(await context.signInPatient("PS32"));
    const marcus = connect(await context.signInPatient("MW38"));
    expect(await clinician.opened).toBe(true);
    expect(await priya.opened).toBe(true);
    expect(await marcus.opened).toBe(true);

    context.engine.applyScenario(2, "desaturation");
    context.engine.tick();
    context.hub.patientsChanged();

    await until(
      () => clinician.messages.some((message) => message.type === "patients-changed"),
      "the clinician's messages",
    );
    await until(() => priya.messages.length > 0 && marcus.messages.length > 0, "patient readings");
    // Anything wrongly sent to a patient would arrive in this window.
    await Bun.sleep(50);

    const vitals = clinician.messages.find((message) => message.type === "vitals");
    expect(
      vitals?.type === "vitals" &&
        vitals.readings.map((r) => r.patientId).toSorted((a, b) => a - b),
    ).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const event = clinician.messages.find((message) => message.type === "event");
    expect(event).toMatchObject({
      event: { type: "scenario_started", patientName: "Marcus Williams" },
    });
    const status = clinician.messages.findLast((message) => message.type === "simulator");
    expect(status?.type === "simulator" && status.status.patients).toHaveLength(9);

    for (const [patient, id] of [
      [priya, 1],
      [marcus, 2],
    ] as const) {
      expect(patient.messages).toHaveLength(1);
      const [message] = patient.messages;
      expect(message?.type).toBe("vitals");
      expect(message?.type === "vitals" && message.readings.map((r) => r.patientId)).toEqual([id]);
      expect(JSON.stringify(patient.messages)).not.toContain("Williams");
    }
  });

  test("messages a client sends are ignored", async () => {
    const clinician = connect(await context.signIn(NURSE));
    expect(await clinician.opened).toBe(true);
    clinician.socket.send(JSON.stringify({ type: "vitals:subscribe", patientId: 1 }));
    clinician.socket.send("not json");
    context.engine.tick();
    await until(() => clinician.messages.some((message) => message.type === "vitals"), "a reading");
    expect(clinician.socket.readyState).toBe(WebSocket.OPEN);
  });

  test("ordinary requests on the same port still reach the app", async () => {
    const response = await fetch(`http://localhost:${server.port}/api/health`);
    expect(await response.json()).toEqual({ status: "ok" });
  });

  test("sign-in works without a proxy header, where the client address comes from the socket", async () => {
    const response = await fetch(`http://localhost:${server.port}/api/auth/patient-login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: "ZZZZ" }),
    });
    expect(response.status).toBe(401);
  });
});
