import { expect, test } from "bun:test";

import type { ClinicalEvent } from "@openpulse/shared";

import { createEventLog } from "./events.ts";

const event = (id: string): ClinicalEvent => ({
  id,
  type: "anomaly_started",
  patientId: 1,
  patientName: "Ada Lovelace",
  level: "normal",
  message: "Readings are outside this patient's usual range",
  at: "2026-07-10T12:00:00.000Z",
});

test("lists newest first and keeps only the limit", () => {
  const events = createEventLog(2);
  for (const id of ["a", "b", "c"]) events.add(event(id));
  expect(events.list().map((entry) => entry.id)).toEqual(["c", "b"]);
});

test("starts from earlier events, which stay behind newer ones", () => {
  const events = createEventLog(3, [event("b"), event("a")]);
  events.add(event("c"));
  expect(events.list().map((entry) => entry.id)).toEqual(["c", "b", "a"]);
});

test("earlier events beyond the limit are dropped", () => {
  const events = createEventLog(1, [event("b"), event("a")]);
  expect(events.list().map((entry) => entry.id)).toEqual(["b"]);
});
