import type { ServerToClientEvents, ClientToServerEvents } from "@openpulse/shared";
import type { Server, Socket } from "socket.io";

import { log } from "../lib/logger.js";
import type { AuthPayload } from "../middleware/auth.js";
import { getCachedPatientIds } from "./patient-cache.js";

type TypedServer = Server<ClientToServerEvents, ServerToClientEvents>;
type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

/**
 * Handle a new socket connection.
 *
 * Room strategy (avoids duplicate-delivery pitfall):
 * - Clinicians join every individual patient room (`patient:{id}`)
 *   so they receive all updates without a separate "all-patients" room.
 * - Patients join only their own room (`patient:{sub}`).
 */
export function handleConnection(io: TypedServer, socket: TypedSocket): void {
  const user = socket.data.user as AuthPayload;

  if (user.role === "clinician") {
    // Join all active patient rooms (uses cached list to avoid DB query per connection)
    const activePatientIds = getCachedPatientIds();

    for (const id of activePatientIds) {
      void socket.join(`patient:${id}`);
    }

    log(
      `[Socket] Clinician ${user.sub} connected, joined ${activePatientIds.length} patient rooms`
    );
  } else if (user.role === "patient") {
    // Patient joins only their own room
    void socket.join(`patient:${user.sub}`);
    log(`[Socket] Patient ${user.sub} connected, joined own room`);
  }

  // Allow clinicians to subscribe/unsubscribe from specific patient rooms
  socket.on("vitals:subscribe", ({ patientId }) => {
    if (user.role === "clinician") {
      void socket.join(`patient:${patientId}`);
    }
    // Patients MUST NOT subscribe to other patient rooms (hard security requirement)
  });

  socket.on("vitals:unsubscribe", ({ patientId }) => {
    if (user.role === "clinician") {
      void socket.leave(`patient:${patientId}`);
    }
  });

  socket.on("disconnect", (reason) => {
    log(`[Socket] ${user.role} ${user.sub} disconnected: ${reason}`);
  });
}
