import { mergeReading, TREND_LENGTH } from "@openpulse/shared";
import type {
  ClinicalEvent,
  HistoryPoint,
  LiveMessage,
  TimeRange,
  VitalReading,
  WardEntry,
} from "@openpulse/shared";
import type { QueryClient } from "@tanstack/react-query";

import { keys } from "./queries.ts";

const MAX_EVENTS = 50;

/** Writes a live message into the query cache, so screens update without refetching. */
export function applyLiveMessage(queryClient: QueryClient, message: LiveMessage): void {
  switch (message.type) {
    case "vitals":
      applyReadings(queryClient, message.readings);
      break;
    case "event":
      // Left alone until the first fetch lands, or that fetch would be skipped as fresh.
      queryClient.setQueryData<ClinicalEvent[]>(keys.events, (events) =>
        events ? [message.event, ...events].slice(0, MAX_EVENTS) : events,
      );
      break;
    case "simulator":
      queryClient.setQueryData(keys.simulator, message.status);
      break;
    case "patients-changed":
      void queryClient.invalidateQueries({ queryKey: keys.patients });
      void queryClient.invalidateQueries({ queryKey: keys.ward });
      break;
  }
}

function applyReadings(queryClient: QueryClient, readings: VitalReading[]): void {
  const byPatient = new Map(readings.map((reading) => [reading.patientId, reading]));

  queryClient.setQueryData<WardEntry[]>(keys.ward, (entries) =>
    entries?.map((entry) => {
      const reading = byPatient.get(entry.patientId);
      if (!reading) return entry;
      return {
        ...entry,
        latest: reading,
        trend: [...entry.trend, reading].slice(-TREND_LENGTH),
      };
    }),
  );

  for (const reading of readings) {
    queryClient.setQueryData(keys.latest(reading.patientId), reading);
    const histories = queryClient.getQueriesData<HistoryPoint[]>({
      queryKey: keys.histories(reading.patientId),
    });
    for (const [key, points] of histories) {
      if (!points) continue;
      queryClient.setQueryData(key, mergeReading(points, reading, key[3] as TimeRange));
    }
  }
}

/** After a gap in the connection, anything the socket would have kept fresh is refetched. */
export function refreshAfterReconnect(queryClient: QueryClient): void {
  for (const queryKey of [keys.ward, ["vitals"], keys.events, keys.simulator]) {
    void queryClient.invalidateQueries({ queryKey });
  }
}
