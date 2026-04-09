import type { SimulatorEventPayload } from "@openpulse/shared";
import { useCallback, useSyncExternalStore } from "react";

import { socket } from "@/lib/socket";

// Module-level event buffer — survives component mount/unmount cycles.
const MAX_EVENTS = 50;
let events: SimulatorEventPayload[] = [];
const listeners = new Set<() => void>();
let listening = false;
let hydrated = false;

function notify() {
  for (const cb of listeners) cb();
}

function startSocketListener() {
  if (listening) return;
  listening = true;
  socket.on("simulator:event", (event: SimulatorEventPayload) => {
    events = [event, ...events].slice(0, MAX_EVENTS);
    notify();
  });
}

// Fetch buffered events from the server so alerts survive page refresh.
// Called once on first subscribe; subsequent mounts reuse the module-level buffer.
async function hydrate() {
  if (hydrated) return;
  hydrated = true;
  try {
    const res = await fetch("/api/simulator/events", { credentials: "include" });
    if (!res.ok) return;
    const serverEvents: SimulatorEventPayload[] = await res.json();
    if (serverEvents.length > 0 && events.length === 0) {
      events = serverEvents.slice(0, MAX_EVENTS);
      notify();
    }
  } catch {
    // Non-critical — real-time events will still arrive via socket
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  startSocketListener();
  void hydrate();
  return () => {
    listeners.delete(cb);
  };
}

function getSnapshot() {
  return events;
}

export function useSimulatorEvents() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot);

  const clearEvents = useCallback(() => {
    events = [];
    notify();
  }, []);

  return { events: snapshot, clearEvents };
}
