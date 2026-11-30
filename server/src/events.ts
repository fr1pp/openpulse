import type { ClinicalEvent } from "@openpulse/shared";

export interface EventLog {
  add(event: ClinicalEvent): void;
  /** Newest first. */
  list(): ClinicalEvent[];
}

/** `initial` is newest first, as `list()` returns it. */
export function createEventLog(limit = 50, initial: readonly ClinicalEvent[] = []): EventLog {
  let events: ClinicalEvent[] = initial.slice(0, limit);
  return {
    add(event) {
      events = [event, ...events].slice(0, limit);
    },
    list: () => [...events],
  };
}
