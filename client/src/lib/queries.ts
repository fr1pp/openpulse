import type {
  AuthUser,
  ClinicalEvent,
  HistoryPoint,
  LoginInput,
  Patient,
  PatientDetail,
  PatientInput,
  PatientUpdate,
  Scenario,
  ScenarioId,
  SimulatorStatus,
  TimeRange,
  VitalReading,
  WardEntry,
} from "@openpulse/shared";
import { keepPreviousData, queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";

import { api, ApiFailure } from "./api.ts";

export const keys = {
  me: ["me"] as const,
  patients: ["patients"] as const,
  patient: (id: number) => ["patients", id] as const,
  ward: ["ward"] as const,
  vitals: (id: number) => ["vitals", id] as const,
  latest: (id: number) => ["vitals", id, "latest"] as const,
  histories: (id: number) => ["vitals", id, "history"] as const,
  history: (id: number, range: TimeRange) => ["vitals", id, "history", range] as const,
  events: ["events"] as const,
  simulator: ["simulator"] as const,
  scenarios: ["scenarios"] as const,
};

export const meQuery = queryOptions({
  queryKey: keys.me,
  queryFn: async ({ signal }): Promise<AuthUser | null> => {
    try {
      return await api<AuthUser>("/auth/me", { signal });
    } catch (error) {
      if (error instanceof ApiFailure && error.status === 401) return null;
      throw error;
    }
  },
  staleTime: Number.POSITIVE_INFINITY,
  retry: false,
});

export const patientsQuery = queryOptions({
  queryKey: keys.patients,
  queryFn: ({ signal }) => api<Patient[]>("/patients", { signal }),
  staleTime: 5 * 60_000,
});

export const patientQuery = (id: number) =>
  queryOptions({
    queryKey: keys.patient(id),
    queryFn: ({ signal }) => api<PatientDetail>(`/patients/${id}`, { signal }),
    staleTime: 60_000,
  });

// The live socket keeps these four fresh, so they never go stale on a timer.
export const wardQuery = queryOptions({
  queryKey: keys.ward,
  queryFn: ({ signal }) => api<WardEntry[]>("/vitals/ward", { signal }),
  staleTime: Number.POSITIVE_INFINITY,
});

export const latestQuery = (id: number) =>
  queryOptions({
    queryKey: keys.latest(id),
    queryFn: ({ signal }) => api<VitalReading | null>(`/vitals/${id}/latest`, { signal }),
    staleTime: Number.POSITIVE_INFINITY,
  });

export const historyQuery = (id: number, range: TimeRange) =>
  queryOptions({
    queryKey: keys.history(id, range),
    queryFn: ({ signal }) =>
      api<HistoryPoint[]>(`/vitals/${id}/history?range=${range}`, { signal }),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 10 * 60_000,
    placeholderData: keepPreviousData,
  });

export const eventsQuery = queryOptions({
  queryKey: keys.events,
  queryFn: ({ signal }) => api<ClinicalEvent[]>("/events", { signal }),
  staleTime: Number.POSITIVE_INFINITY,
});

export const simulatorQuery = queryOptions({
  queryKey: keys.simulator,
  queryFn: ({ signal }) => api<SimulatorStatus>("/simulator", { signal }),
  staleTime: Number.POSITIVE_INFINITY,
});

export const scenariosQuery = queryOptions({
  queryKey: keys.scenarios,
  queryFn: ({ signal }) => api<Scenario[]>("/simulator/scenarios", { signal }),
  staleTime: Number.POSITIVE_INFINITY,
});

export function useSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) =>
      api<AuthUser>("/auth/login", { method: "POST", body: input }),
    onSuccess: (user) => queryClient.setQueryData(keys.me, user),
  });
}

export function usePatientSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) =>
      api<AuthUser>("/auth/patient-login", { method: "POST", body: { code } }),
    onSuccess: (user) => queryClient.setQueryData(keys.me, user),
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>("/auth/logout", { method: "POST" }),
    onSuccess: () => {
      queryClient.setQueryData(keys.me, null);
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== "me" });
    },
  });
}

function usePatientWrite<Input>(write: (input: Input) => Promise<PatientDetail>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: write,
    onSuccess: (patient) => {
      queryClient.setQueryData(keys.patient(patient.id), patient);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.patients, exact: true }),
        queryClient.invalidateQueries({ queryKey: keys.ward }),
      ]);
    },
  });
}

export function useCreatePatient() {
  return usePatientWrite((input: PatientInput) =>
    api<PatientDetail>("/patients", { method: "POST", body: input }),
  );
}

export function useUpdatePatient(id: number) {
  return usePatientWrite((input: PatientUpdate) =>
    api<PatientDetail>(`/patients/${id}`, { method: "PATCH", body: input }),
  );
}

export function useRegenerateAccessCode() {
  return usePatientWrite((id: number) =>
    api<PatientDetail>(`/patients/${id}/access-code`, { method: "POST" }),
  );
}

export function useDeletePatient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>(`/patients/${id}`, { method: "DELETE" }),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: keys.patient(id) });
      queryClient.removeQueries({ queryKey: keys.vitals(id) });
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.patients, exact: true }),
        queryClient.invalidateQueries({ queryKey: keys.ward }),
      ]);
    },
  });
}

type SimulatorCommand =
  | { action: "pause" | "resume" }
  | { action: "speed"; speed: number }
  | { action: "scenario"; patientId: number; scenarioId: ScenarioId }
  | { action: "reset"; patientId?: number };

export function useSimulatorCommand() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ action, ...body }: SimulatorCommand) =>
      api<SimulatorStatus>(`/simulator/${action}`, { method: "POST", body }),
    onSuccess: (status) => queryClient.setQueryData(keys.simulator, status),
  });
}
