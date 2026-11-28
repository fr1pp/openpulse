import type { ClinicalEvent } from "@openpulse/shared";

export interface EventLog {
  add(event: ClinicalEvent): void;
  /** Newest first. */
  list(): ClinicalEvent[];
}

export function createEventLog(limit = 50): EventLog {
  let events: ClinicalEvent[] = [];
  return {
    add(event) {
      events = [event, ...events].slice(0, limit);
    },
    list: () => [...events],
  };
}
