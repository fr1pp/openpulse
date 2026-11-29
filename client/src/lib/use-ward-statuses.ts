import { worst } from "@openpulse/shared";
import type { Status } from "@openpulse/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { wardQuery } from "./queries.ts";
import { measureLevels } from "./triage.ts";

// Each patient's settled status, as the ward shows it, by patient id.
export function useWardStatuses(): ReadonlyMap<number, Status> {
  const ward = useQuery(wardQuery);
  return useMemo(
    () =>
      new Map(
        (ward.data ?? []).map((entry) => [
          entry.patientId,
          worst(Object.values(measureLevels(entry.trend))),
        ]),
      ),
    [ward.data],
  );
}
