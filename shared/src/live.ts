import type { ClinicalEvent } from "./events.ts";
import type { SimulatorStatus } from "./simulator.ts";
import type { VitalReading } from "./vitals.ts";

export const LIVE_PATH = "/api/live";

/** Messages the server pushes over the live WebSocket. Clients send nothing. */
export type LiveMessage =
  | { type: "vitals"; readings: VitalReading[] }
  | { type: "event"; event: ClinicalEvent }
  | { type: "simulator"; status: SimulatorStatus }
  | { type: "patients-changed" };
