import type {
  AuthUser,
  ClinicalEvent,
  LiveMessage,
  SimulatorStatus,
  VitalReading,
} from "@openpulse/shared";
import { parse } from "hono/utils/cookie";

import { SESSION_COOKIE } from "./auth.ts";
import type { Auth } from "./auth.ts";
import { sameHost } from "./http.ts";

export const WARD_TOPIC = "ward";
const patientTopic = (patientId: number) => `patient:${patientId}`;

/** The one topic a user's socket listens to. */
export const topicFor = (user: AuthUser) =>
  user.role === "clinician" ? WARD_TOPIC : patientTopic(user.id);

/** The signed-in user a live handshake belongs to, or the response that refuses it. */
export async function authorizeLive(request: Request, auth: Auth): Promise<AuthUser | Response> {
  // Browsers don't apply the same-origin policy to WebSocket handshakes, so it is checked here.
  const origin = request.headers.get("origin");
  if (origin !== null && !sameHost(origin, request.url)) {
    return Response.json({ error: "You don't have access to that" }, { status: 403 });
  }
  const cookies = parse(request.headers.get("cookie") ?? "", SESSION_COOKIE);
  const user = await auth.userFromToken(cookies[SESSION_COOKIE]);
  return user ?? Response.json({ error: "Sign in to continue" }, { status: 401 });
}

export const upgradeRequired = () =>
  Response.json({ error: "Expected a WebSocket upgrade" }, { status: 426 });

interface Publisher {
  publish(topic: string, data: string): unknown;
}

export interface LiveHub {
  attach(publisher: Publisher): void;
  vitals(readings: VitalReading[]): void;
  event(event: ClinicalEvent): void;
  simulator(status: SimulatorStatus): void;
  patientsChanged(): void;
}

export function createLiveHub(): LiveHub {
  let publisher: Publisher | null = null;
  const send = (topic: string, message: LiveMessage) =>
    publisher?.publish(topic, JSON.stringify(message));

  return {
    attach(next) {
      publisher = next;
    },
    vitals(readings) {
      if (readings.length === 0) return;
      send(WARD_TOPIC, { type: "vitals", readings });
      for (const reading of readings) {
        send(patientTopic(reading.patientId), { type: "vitals", readings: [reading] });
      }
    },
    // Events, simulator status and roster changes name other patients, so they go to clinicians only.
    event: (event) => void send(WARD_TOPIC, { type: "event", event }),
    simulator: (status) => void send(WARD_TOPIC, { type: "simulator", status }),
    patientsChanged: () => void send(WARD_TOPIC, { type: "patients-changed" }),
  };
}
