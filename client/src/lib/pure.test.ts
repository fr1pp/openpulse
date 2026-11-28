import type { HistoryPoint, Patient, VitalReading, WardEntry } from "@openpulse/shared";
import { describe, expect, test } from "vitest";

import { codeFromScan } from "./access-code.ts";
import {
  areaPath,
  linePath,
  nearestIndex,
  plotPoints,
  scale,
  segments,
  spacedLabels,
  timeTicks,
  yDomain,
  yTicks,
} from "./chart.ts";
import type { PlotPoint } from "./chart.ts";
import { initials, relativeTime } from "./format.ts";
import { safeRedirect } from "./guards.ts";
import { arrangeWard, countByStatus, wardRows, wardSummary } from "./ward.ts";

const point = (time: number, avg: number, spread = 0): PlotPoint => ({
  time,
  avg,
  min: avg - spread,
  max: avg + spread,
});

describe("chart maths", () => {
  test("scale maps a domain onto a range, either way up", () => {
    expect(scale([0, 10], [0, 100])(2.5)).toBe(25);
    expect(scale([40, 140], [200, 0])(140)).toBe(0);
    expect(scale([5, 5], [0, 100])(5)).toBe(0);
  });

  test("plotPoints keeps only buckets that have the vital", () => {
    const history = [
      { at: "2026-07-10T12:00:00.000Z", count: 1, heartRate: { min: 70, avg: 72, max: 75 } },
      { at: "2026-07-10T12:02:00.000Z", count: 1, heartRate: null },
    ] as HistoryPoint[];
    expect(plotPoints(history, "heartRate")).toEqual([
      { time: Date.parse("2026-07-10T12:00:00.000Z"), min: 70, avg: 72, max: 75 },
    ]);
  });

  test("the y domain holds the normal band and a margin around it", () => {
    expect(yDomain("heartRate", [point(0, 80)])).toEqual([55, 105]);
    expect(yDomain("heartRate", [])).toEqual([55, 105]);
    expect(yDomain("temperature", [point(0, 36.6)])).toEqual([35.9, 37.4]);
  });

  test("the y domain grows to fit readings outside the normal band", () => {
    expect(yDomain("heartRate", [point(0, 163), point(1, 31)])).toEqual([15, 180]);
    expect(yDomain("temperature", [point(0, 40.2)])).toEqual([35.6, 40.7]);
  });

  test("oxygen saturation is never drawn above 100", () => {
    expect(yDomain("spo2", [point(0, 99)])).toEqual([94, 100]);
    expect(yDomain("spo2", [point(0, 86, 1)])).toEqual([83, 100]);
  });

  test("gridlines sit on the clinical thresholds first, then the ends of the axis", () => {
    expect(yTicks("heartRate", [55, 105])).toEqual([60, 100, 55, 105]);
    expect(yTicks("spo2", [83, 100])).toEqual([90, 95, 83, 100]);
  });

  test("labels that would overlap are dropped, first one wins", () => {
    const position = (tick: number) => tick;
    expect([...spacedLabels([0, 5, 20, 26, 40], position, 13)]).toEqual([0, 20, 40]);
  });

  test("time ticks land on round clock times inside the range", () => {
    const start = new Date(2026, 6, 10, 9, 7).getTime();
    const end = new Date(2026, 6, 10, 15, 7).getTime();
    const ticks = timeTicks(start, end, 6);
    expect(ticks.map((tick) => new Date(tick).getHours())).toEqual([10, 11, 12, 13, 14, 15]);
    expect(ticks.every((tick) => new Date(tick).getMinutes() === 0)).toBe(true);
    expect(timeTicks(start, end, 3).length).toBeLessThanOrEqual(3);
  });

  test("a gap in the readings splits the line", () => {
    const runs = segments([point(0, 1), point(10, 2), point(100, 3), point(110, 4)], 30);
    expect(runs.map((run) => run.map((entry) => entry.avg))).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(segments([], 30)).toEqual([]);
  });

  test("paths are drawn through every point", () => {
    expect(
      linePath([
        [0, 0],
        [10.04, 5.55],
      ]),
    ).toBe("M0,0L10,5.6");
    expect(
      areaPath(
        [
          [0, 0],
          [10, 0],
        ],
        [
          [0, 5],
          [10, 5],
        ],
      ),
    ).toBe("M0,0L10,0L10,5L0,5Z");
    expect(areaPath([], [])).toBe("");
  });

  test("nearestIndex finds the closest reading in time", () => {
    const points = [point(0, 1), point(10, 2), point(20, 3)];
    expect(nearestIndex(points, -5)).toBe(0);
    expect(nearestIndex(points, 4)).toBe(0);
    expect(nearestIndex(points, 6)).toBe(1);
    expect(nearestIndex(points, 99)).toBe(2);
    expect(nearestIndex([], 5)).toBe(-1);
  });
});

describe("formatting", () => {
  const now = Date.parse("2026-07-10T12:00:00Z");

  test.each([
    ["2026-07-10T11:59:55Z", "just now"],
    ["2026-07-10T11:59:20Z", "40s ago"],
    ["2026-07-10T11:57:00Z", "3m ago"],
    ["2026-07-10T09:00:00Z", "3h ago"],
    ["2026-07-08T12:00:00Z", "2d ago"],
    ["2026-07-10T12:00:30Z", "just now"],
  ])("relativeTime(%s) is %s", (iso, expected) => {
    expect(relativeTime(iso, now)).toBe(expected);
  });

  test("initials take the first letter of each name", () => {
    expect(initials({ firstName: "sarah", lastName: "Mitchell" })).toBe("SM");
  });
});

describe("safeRedirect", () => {
  test.each([
    ["/patients/4", "/patients/4"],
    [undefined, "/dashboard"],
    ["https://evil.example", "/dashboard"],
    ["//evil.example", "/dashboard"],
    ["javascript:alert(1)", "/dashboard"],
  ])("%s goes to %s", (target, expected) => {
    expect(safeRedirect(target, "/dashboard")).toBe(expected);
  });
});

describe("codeFromScan", () => {
  test("reads the code from a card's sign-in link", () => {
    expect(codeFromScan("https://openpulse.example/portal/login?code=ps32")).toBe("PS32");
  });

  test("accepts a bare code", () => {
    expect(codeFromScan(" mw38 ")).toBe("MW38");
  });

  test.each(["https://example.com/", "hello world", "PS321", ""])("rejects %j", (text) => {
    expect(codeFromScan(text)).toBeNull();
  });
});

describe("ward", () => {
  const patient = (id: number, firstName: string, lastName: string, condition = ""): Patient => ({
    id,
    firstName,
    lastName,
    dateOfBirth: "1980-01-01",
    gender: "other",
    primaryCondition: condition || null,
  });
  const reading = (patientId: number, spo2: number): VitalReading => ({
    patientId,
    heartRate: 72,
    bpSystolic: 120,
    bpDiastolic: 80,
    spo2,
    temperature: 36.6,
    isAnomaly: false,
    recordedAt: "2026-07-10T12:00:00Z",
  });
  const patients = [
    patient(1, "Priya", "Sharma", "Gestational hypertension"),
    patient(2, "Marcus", "Williams", "Asthma"),
    patient(3, "Aisha", "Okafor"),
    patient(4, "New", "Arrival"),
  ];
  const ward: WardEntry[] = [
    { patientId: 1, latest: reading(1, 98), trend: [] },
    { patientId: 2, latest: reading(2, 88), trend: [] },
    { patientId: 3, latest: reading(3, 93), trend: [] },
  ];
  const rows = wardRows(patients, ward);

  test("each patient is judged on their latest reading", () => {
    expect(rows.map((row) => row.status)).toEqual(["normal", "critical", "concerning", "unknown"]);
    expect(countByStatus(rows)).toEqual({ critical: 1, concerning: 1, normal: 1, unknown: 1 });
  });

  test("the most urgent patient comes first, and names break ties", () => {
    const names = arrangeWard(rows, { sort: "severity" }).map((row) => row.patient.lastName);
    expect(names).toEqual(["Williams", "Okafor", "Sharma", "Arrival"]);
    expect(arrangeWard(rows, { sort: "name" }).map((row) => row.patient.lastName)).toEqual([
      "Arrival",
      "Okafor",
      "Sharma",
      "Williams",
    ]);
  });

  test("filter and search narrow the list", () => {
    expect(arrangeWard(rows, { sort: "name", filter: "critical" })).toHaveLength(1);
    expect(
      arrangeWard(rows, { sort: "name", query: " ASTH " }).map((row) => row.patient.firstName),
    ).toEqual(["Marcus"]);
    expect(arrangeWard(rows, { sort: "name", query: "nobody" })).toEqual([]);
  });

  test("the summary leads with the worst status", () => {
    expect(wardSummary({ critical: 1, concerning: 2, normal: 3, unknown: 0 })).toBe(
      "1 patient needs attention now",
    );
    expect(wardSummary({ critical: 0, concerning: 2, normal: 3, unknown: 0 })).toBe(
      "2 patients are worth a closer look",
    );
    expect(wardSummary({ critical: 0, concerning: 0, normal: 3, unknown: 0 })).toBe(
      "All 3 patients are stable",
    );
    expect(wardSummary({ critical: 0, concerning: 0, normal: 0, unknown: 0 })).toBe(
      "No patients on the ward yet",
    );
  });
});
