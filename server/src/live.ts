import { LIVE_PATH } from "@openpulse/shared";
import type {
  AuthUser,
  ClinicalEvent,
  LiveMessage,
  SimulatorStatus,
  VitalReading,
} from "@openpulse/shared";

const WARD_TOPIC = "ward";
const patientTopic = (patientId: number) => `patient:${patientId}`;

export interface LiveSocketData {
  user: AuthUser;
}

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

export function isLiveRequest(request: Request): boolean {
  return new URL(request.url).pathname === LIVE_PATH;
}

export const liveWebSocket: Bun.WebSocketHandler<LiveSocketData> = {
  open(ws) {
    const { user } = ws.data;
    ws.subscribe(user.role === "clinician" ? WARD_TOPIC : patientTopic(user.id));
  },
  message() {},
};
