import { classifyReading } from "@openpulse/shared";
import type { Status, VitalReading } from "@openpulse/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { historyQuery, latestQuery } from "./queries.ts";
import { concerns, crossings, historyReadings } from "./triage.ts";
import type { Concern, Crossing } from "./triage.ts";

export interface PatientStory {
  loading: boolean;
  latest: VitalReading | null;
  status: Status;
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
    return {
      loading: latest.isPending || history.isPending,
      latest: latest.data ?? null,
      status: classifyReading(latest.data),
      readings,
      concerns: concerns(readings),
      crossings: crossings(readings),
    };
  }, [latest.data, latest.isPending, history.data, history.isPending]);
}
