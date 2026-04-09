import type { VitalReadingPayload } from "@openpulse/shared";
import { useQueries } from "@tanstack/react-query";
import { useMemo } from "react";

import { vitalsKeys, fetchLatestVital } from "@/api/queries/vitals";

/**
 * Reactively subscribes to the latest vital reading for every patient ID.
 *
 * Uses useQueries so the returned map updates whenever any patient's
 * vitals:latest cache entry is written to (e.g. via the socket bridge).
 * This solves the stale-sort bug where queryClient.getQueryData reads
 * are not reactive and useMemo deps on queryClient never fire.
 */
export function useAllLatestVitals(patientIds: number[]): Map<number, VitalReadingPayload | null> {
  const results = useQueries({
    queries: patientIds.map((id) => ({
      queryKey: vitalsKeys.latest(id),
      queryFn: () => fetchLatestVital(id),
      staleTime: Infinity,
      refetchOnWindowFocus: false,
    })),
  });

  return useMemo(() => {
    const map = new Map<number, VitalReadingPayload | null>();
    for (let i = 0; i < patientIds.length; i++) {
      map.set(patientIds[i], results[i].data ?? null);
    }
    return map;
  }, [patientIds, results]);
}
