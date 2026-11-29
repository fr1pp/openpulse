import { worst } from "@openpulse/shared";
import type { Measure, Status, VitalReading } from "@openpulse/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { historyQuery, latestQuery } from "./queries.ts";
import { concerns, crossings, historyReadings, measureLevels } from "./triage.ts";
import type { Concern, Crossing } from "./triage.ts";

export interface PatientStory {
  loading: boolean;
  latest: VitalReading | null;
  // Settled statuses: a value hovering on a threshold does not flip them with every reading.
  status: Status;
  levels: Record<Measure, Status>;
  readings: VitalReading[];
  concerns: Concern[];
  crossings: Crossing[];
}

// What a patient's last six hours amount to: what is out of range now, and each band change.
// It always reads the same six hours, whatever range the charts are showing.
export function usePatientStory(patientId: number): PatientStory {
  const latest = useQuery(latestQuery(patientId));
  const history = useQuery(historyQuery(patientId, "6h"));

  return useMemo(() => {
    const readings = historyReadings(history.data ?? [], latest.data);
    const levels = measureLevels(readings);
    return {
      loading: latest.isPending || history.isPending,
      latest: latest.data ?? null,
      status: worst(Object.values(levels)),
      levels,
      readings,
      concerns: concerns(readings),
      crossings: crossings(readings),
    };
  }, [latest.data, latest.isPending, history.data, history.isPending]);
}
