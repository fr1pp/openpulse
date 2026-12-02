import { mapVitals } from "@openpulse/shared";
import type { HistoryPoint, Patient, VitalReading, WardEntry } from "@openpulse/shared";
import { describe, expect, test } from "vitest";

import { codeFromScan } from "./access-code.ts";
import {
  areaPath,
  linePath,
  mergeFactor,
  mergeHistory,
  nearestIndex,
  plotPoints,
  scale,
  segments,
  spacedLabels,
  thinRuns,
  timeTicks,
  timeWindow,
  yDomain,
  yTicks,
} from "./chart.ts";
import type { PlotPoint } from "./chart.ts";
import { duration, initials, relativeTime } from "./format.ts";
import { safeRedirect } from "./guards.ts";
import { plainState, plainVerdict, usualRange } from "./plain.ts";
import {
  calmSummary,
  concerns,
  concernSentence,
  concernSummary,
  crossings,
  historyReadings,
  measureLevels,
} from "./triage.ts";
import { searchWard, wardRows, wardSummary, wardTiers } from "./ward.ts";

const point = (time: number, avg: number, spread = 0): PlotPoint => ({
  time,
  avg,
  min: avg - spread,
  max: avg + spread,
});

describe("chart maths", () => {
  test("a chart's window ends on the newest reading, unless that reading is overdue", () => {
    const now = Date.UTC(2026, 6, 10, 12);
    const fresh = [point(now - 10 * 60_000, 70), point(now - 90_000, 72)];
    expect(timeWindow(fresh, "1h", now)).toMatchObject({
      start: now - 90_000 - 3_600_000,
      end: now - 90_000,
    });
    const stale = [point(now - 20 * 60_000, 70)];
    expect(timeWindow(stale, "1h", now)).toMatchObject({ start: now - 3_600_000, end: now });
    expect(timeWindow([], "6h", now).end).toBe(now);
  });

  test("one missed reading doesn't break the line on the shortest range, a real silence does", () => {
    const now = Date.UTC(2026, 6, 10, 12);
    const minutes = (...ago: number[]) => ago.map((each) => point(now - each * 60_000, 70));
    const { maxGap } = timeWindow([], "1h", now);
    expect(segments(minutes(12, 10, 6, 4, 2), maxGap)).toHaveLength(1);
    expect(segments(minutes(30, 28, 12, 10), maxGap)).toHaveLength(2);
    expect(timeWindow([], "7d", now).maxGap).toBe(3.5 * 3_600_000);
  });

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

  test("a range is merged only as far as the plot's width needs", () => {
    expect(mergeFactor("7d", 0)).toBe(1);
    expect(mergeFactor("7d", 800)).toBe(1);
    expect(mergeFactor("7d", 290)).toBe(2);
    expect(mergeFactor("1h", 290)).toBe(1);
  });

  test("merged buckets weight each average by its readings and keep the extremes", () => {
    const stat = (min: number, avg: number, max: number) => ({ min, avg, max });
    const bucket = (at: string, count: number, heartRate: ReturnType<typeof stat> | null) =>
      ({ at, count, ...mapVitals(() => null), heartRate }) as HistoryPoint;
    const history = [
      bucket("2026-07-10T12:00:00.000Z", 30, stat(60, 70, 80)),
      bucket("2026-07-10T13:00:00.000Z", 10, stat(75, 90, 110)),
      bucket("2026-07-10T14:00:00.000Z", 30, null),
    ];
    const merged = mergeHistory(history, 2 * 3600);
    expect(merged).toHaveLength(2);
    expect(merged[0]).toMatchObject({
      at: "2026-07-10T12:00:00.000Z",
      count: 40,
      heartRate: { min: 60, avg: 75, max: 110 },
      spo2: null,
    });
    expect(merged[1]).toBe(history[2]);
    expect(mergeHistory(history, 3600)).toEqual(history);
  });

  test("a small chart averages neighbouring readings, keeps their spread, and ends on the newest", () => {
    const run = [70, 74, 80, 60, 90, 72, 75].map((value, index) => point(index * 10, value));
    expect(thinRuns(run, 35, 10)).toEqual([run]);
    expect(thinRuns(run, 35, 4)).toEqual([
      [
        { time: 5, avg: 72, min: 70, max: 74 },
        { time: 25, avg: 70, min: 60, max: 80 },
        { time: 45, avg: 81, min: 72, max: 90 },
        point(60, 75),
      ],
    ]);
  });

  test("a small chart doesn't average across a silence", () => {
    const points = [point(0, 70), point(10, 80), point(100, 60), point(110, 64), point(120, 66)];
    expect(thinRuns(points, 35, 2)).toEqual([
      [{ time: 5, avg: 75, min: 70, max: 80 }],
      [{ time: 105, avg: 62, min: 60, max: 64 }, point(120, 66)],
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
    expect(rows.map((row) => row.concerns.map((concern) => concern.measure))).toEqual([
      [],
      ["spo2"],
      ["spo2"],
      [],
    ]);
  });

  test("the ward is a queue: one tier per status, each in name order", () => {
    const more = wardRows(
      [...patients, patient(5, "Zed", "Abbott")],
      [...ward, { patientId: 5, latest: reading(5, 91), trend: [] }],
    );
    const tiers = wardTiers(more);
    const names = (status: keyof typeof tiers) => tiers[status].map((row) => row.patient.lastName);
    expect(names("critical")).toEqual(["Williams"]);
    expect(names("concerning")).toEqual(["Abbott", "Okafor"]);
    expect(names("normal")).toEqual(["Sharma"]);
    expect(names("unknown")).toEqual(["Arrival"]);
  });

  test("search matches a name or a condition, whatever the case", () => {
    expect(searchWard(rows, " ASTH ").map((row) => row.patient.firstName)).toEqual(["Marcus"]);
    expect(searchWard(rows, "priya")).toHaveLength(1);
    expect(searchWard(rows, "nobody")).toEqual([]);
    expect(searchWard(rows, "  ")).toHaveLength(4);
  });

  test("the summary leads with the worst tier", () => {
    const tiers = (critical: number, concerning: number, normal: number, unknown = 0) => ({
      critical: Array(critical).fill(0),
      concerning: Array(concerning).fill(0),
      normal: Array(normal).fill(0),
      unknown: Array(unknown).fill(0),
    });
    expect(wardSummary(tiers(1, 2, 3))).toEqual({
      status: "critical",
      lead: "1 patient needs you now",
      rest: "2 others to keep an eye on, 3 stable",
    });
    expect(wardSummary(tiers(2, 1, 0))).toMatchObject({
      lead: "2 patients need you now",
      rest: "1 other to keep an eye on",
    });
    expect(wardSummary(tiers(0, 2, 3, 1))).toEqual({
      status: "concerning",
      lead: "2 patients to keep an eye on",
      rest: "3 stable, 1 with no readings yet",
    });
    expect(wardSummary(tiers(0, 0, 3))).toMatchObject({
      status: "normal",
      lead: "All 3 patients are stable",
    });
    expect(wardSummary(tiers(0, 0, 0))).toMatchObject({
      status: "unknown",
      lead: "No patients on the ward yet",
    });
  });
});

describe("triage", () => {
  const MIN = 60_000;
  const now = Date.UTC(2026, 6, 10, 12);
  // One reading every two minutes, the last of them at `now`.
  const series = (values: Array<Partial<VitalReading>>): VitalReading[] =>
    values.map((value, index) => ({
      patientId: 1,
      heartRate: 72,
      bpSystolic: 120,
      bpDiastolic: 80,
      spo2: 98,
      temperature: 36.6,
      isAnomaly: false,
      recordedAt: new Date(now - (values.length - 1 - index) * 2 * MIN).toISOString(),
      ...value,
    }));
  const spo2 = (...values: number[]) => series(values.map((value) => ({ spo2: value })));

  test("a length of time reads in the largest units that fit", () => {
    expect(duration(40_000)).toBe("40 s");
    expect(duration(18 * MIN)).toBe("18 min");
    expect(duration(120 * MIN)).toBe("2 h");
    expect(duration(154 * MIN)).toBe("2 h 34 min");
    expect(duration(7 * 24 * 60 * MIN + 28 * MIN)).toBe("7 days");
  });

  test("a concern runs from where the vital left its range, and knows when it turned critical", () => {
    const [concern] = concerns(spo2(98, 97, 94, 93, 91, 89, 88, 87));
    expect(concern).toMatchObject({
      measure: "spo2",
      key: "spo2",
      level: "critical",
      side: "low",
      word: "low",
      value: 87,
      threshold: 95,
      since: now - 10 * MIN,
      criticalSince: now - 4 * MIN,
      open: false,
      heading: "worsening",
    });
    expect(concernSummary(concern!, now)).toEqual({
      headline: "Critical for 4 min, still falling",
      detail: "Below 95% for 10 min",
    });
  });

  test("a critical blood pressure names the limit it first crossed, with its unit", () => {
    const high = series([150, 150, 150, 150, 182, 184].map((bpSystolic) => ({ bpSystolic })));
    expect(concernSummary(concerns(high)[0]!, now)).toEqual({
      headline: "Critical for 2 min, still rising",
      detail: "Above 140 mmHg for over 10 min",
    });
  });

  test("three readings clear of the threshold end a run, so an old dip is not counted", () => {
    const [concern] = concerns(spo2(93, 93, 97, 97, 98, 94, 94, 94));
    expect(concern?.since).toBe(now - 4 * MIN);
    expect(concernSummary(concern!, now).headline).toBe("Low for 4 min, still falling");
  });

  test("a value hovering on its threshold is one long concern, not a new one each time", () => {
    const hovering = spo2(98, 94, 94, 95, 94, 96, 95, 94, 95);
    const [concern] = concerns(hovering);
    expect(concern).toMatchObject({ level: "concerning", since: now - 14 * MIN, value: 95 });
    expect(measureLevels(hovering).spo2).toBe("concerning");
    expect(crossings(hovering).map((crossing) => crossing.text)).toEqual(["SpO₂ fell below 95%"]);
  });

  test("single readings over a threshold are blips, and flag nothing", () => {
    const blips = spo2(98, 94, 96, 94, 96, 94, 96);
    expect(concerns(blips)).toEqual([]);
    expect(crossings(blips)).toEqual([]);
    expect(calmSummary(blips, now)).toBe("In range for the last 12 min");
  });

  test("a patient is stable again once three readings in a row are clear of the threshold", () => {
    const settled = spo2(98, 94, 94, 97, 97, 98);
    expect(concerns(settled)).toEqual([]);
    expect(measureLevels(settled)).toEqual({
      heartRate: "normal",
      bloodPressure: "normal",
      spo2: "normal",
      temperature: "normal",
    });
    expect(calmSummary(settled, now)).toBe("Oxygen saturation settled 4 min ago");
    expect(measureLevels([]).spo2).toBe("unknown");
  });

  test("a run that reaches the first reading is at least that long", () => {
    const [concern] = concerns(spo2(93, 93, 93, 93));
    expect(concern?.open).toBe(true);
    expect(concernSummary(concern!, now)).toEqual({
      headline: "Low for over 6 min, holding steady",
      detail: null,
    });
  });

  test("a vital heading back towards its range is said to be", () => {
    const high = series([150, 150, 150, 150, 150, 143].map((bpSystolic) => ({ bpSystolic })));
    expect(concernSummary(concerns(high)[0]!, now).headline).toBe(
      "High for over 10 min, coming down",
    );
    expect(concernSummary(concerns(spo2(98, 90, 90, 90, 90, 90, 93))[0]!, now).headline).toBe(
      "Low for 10 min, recovering",
    );
  });

  test("a vital that left its range and turned critical moments apart says so once", () => {
    const fast = spo2(98, 93, 88).map((reading, index) => ({
      ...reading,
      recordedAt: new Date(now - (2 - index) * 2_000).toISOString(),
    }));
    expect(concernSummary(concerns(fast)[0]!, now)).toEqual({
      headline: "Critical just now, still falling",
      detail: null,
    });
  });

  test("a single reading out of range has only just happened", () => {
    expect(concernSummary(concerns(spo2(98, 98, 88))[0]!, now)).toEqual({
      headline: "Critical just now, still falling",
      detail: null,
    });
  });

  test("blood pressure is judged on whichever of its two numbers is further out", () => {
    const [concern] = concerns(series([{}, { bpSystolic: 145, bpDiastolic: 104 }]));
    expect(concern).toMatchObject({
      measure: "bloodPressure",
      key: "bpDiastolic",
      level: "critical",
    });
  });

  test("when both blood pressure numbers are out, the one out longest speaks for it", () => {
    const [concern] = concerns(
      series([
        { bpDiastolic: 94 },
        { bpDiastolic: 94 },
        { bpSystolic: 146, bpDiastolic: 94 },
        { bpSystolic: 146, bpDiastolic: 94 },
      ]),
    );
    expect(concern).toMatchObject({ key: "bpDiastolic", since: now - 6 * MIN, open: true });
  });

  test("several concerns come worst first, and a slow or fast heart is named as such", () => {
    const found = concerns(
      series([{}, { heartRate: 108, spo2: 88 }, { heartRate: 110, spo2: 87 }]),
    );
    expect(found.map((concern) => [concern.measure, concern.word])).toEqual([
      ["spo2", "low"],
      ["heartRate", "fast"],
    ]);
    expect(concerns(series([{ heartRate: 55 }]))[0]?.word).toBe("slow");
  });

  test("with nothing out of range there are no concerns, and the calm is described", () => {
    expect(concerns(spo2(98, 97, 98))).toEqual([]);
    expect(concerns([])).toEqual([]);
    expect(calmSummary(spo2(98, 97, 98, 98), now)).toBe("In range for the last 6 min");
    expect(calmSummary(spo2(98, 93, 93, 97, 98, 98), now)).toBe(
      "Oxygen saturation settled 4 min ago",
    );
    expect(calmSummary(spo2(98), now)).toBe("All four in range");
  });

  test("a verdict sentence names the measure, and only the first says where it is heading", () => {
    const found = concerns(
      series([{}, {}, { spo2: 93 }, { spo2: 89, heartRate: 108 }, { spo2: 87, heartRate: 108 }]),
    );
    expect(found.map((concern, index) => concernSentence(concern, now, index === 0))).toEqual([
      "Oxygen saturation has been critical for 2 min and is still falling.",
      "Heart rate has been fast for 2 min.",
    ]);
    expect(concernSentence(concerns(spo2(93, 93, 93))[0]!, now, false)).toBe(
      "Oxygen saturation has been low for over 4 min.",
    );
  });

  test("every band change is told once, newest first", () => {
    const told = crossings(spo2(98, 93, 89, 92, 92, 93, 97, 97, 98)).map((crossing) => [
      crossing.text,
      crossing.level,
      (now - crossing.time) / MIN,
    ]);
    expect(told).toEqual([
      ["SpO₂ back in range", "normal", 4],
      ["SpO₂ no longer critical", "concerning", 10],
      ["SpO₂ fell below 90%", "critical", 12],
      ["SpO₂ fell below 95%", "concerning", 14],
    ]);
    expect(
      crossings(
        series([{}, { heartRate: 104, bpSystolic: 150 }, { heartRate: 104, bpSystolic: 150 }]),
      ).map((crossing) => crossing.text),
    ).toEqual(["Heart rate rose above 100 bpm", "Systolic rose above 140 mmHg"]);
    expect(crossings(spo2(93, 93))).toEqual([]);
  });

  test("history reads as a run of readings that ends in the latest one", () => {
    const stat = (avg: number) => ({ min: avg, avg, max: avg });
    const bucket = (minutesAgo: number, spo2Avg: number, count = 1): HistoryPoint => ({
      at: new Date(now - minutesAgo * MIN).toISOString(),
      count,
      heartRate: stat(72),
      bpSystolic: stat(120),
      bpDiastolic: stat(80),
      spo2: stat(spo2Avg),
      temperature: null,
    });
    const latest = spo2(88)[0]!;
    const readings = historyReadings([bucket(4, 97), bucket(2, 93), bucket(0, 88)], latest);
    expect(readings.map((reading) => reading.spo2)).toEqual([97, 93, 88]);
    expect(readings.at(-1)).toBe(latest);
    expect(readings[0]?.temperature).toBeNull();
    expect(concerns(readings)[0]).toMatchObject({ level: "critical", since: now - 2 * MIN });
    expect(historyReadings([bucket(2, 97)], null)).toHaveLength(1);
  });

  test("the portal puts a concern in plain words", () => {
    const low = spo2(98, 93, 93);
    const verdict = plainVerdict(low.at(-1)!, concerns(low), now);
    expect(plainState(concerns(low)[0]!)).toBe("A little low");
    expect(verdict.status).toBe("concerning");
    expect(verdict.title).toBe("Your oxygen is a little low");
    expect(verdict.body).toMatch(
      /^It has been below your usual range since \d{1,2}:\d{2}.*\. Your care team can see this too\. If you feel unwell, call them\. In an emergency call 999\.$/,
    );

    const worse = series([
      { spo2: 88, heartRate: 108, bpSystolic: 150 },
      { spo2: 88, heartRate: 108, bpSystolic: 150 },
    ]);
    const urgent = plainVerdict(worse.at(-1)!, concerns(worse), now);
    expect(urgent.title).toBe("Your oxygen is too low");
    expect(urgent.body).toBe(
      "It has been below your usual range for more than 2 min. Your heartbeat and blood pressure are outside the usual range too. Tell your care team now. In an emergency call 999.",
    );
  });

  test("the portal says when all is well, and when it has nothing yet", () => {
    const calm = spo2(98, 98);
    expect(plainVerdict(calm.at(-1)!, concerns(calm), now)).toMatchObject({
      status: "normal",
      title: "Everything is in your usual range",
    });
    expect(plainVerdict(null, [], now)).toMatchObject({
      status: "unknown",
      title: "Waiting for your first reading",
    });
  });

  test("a usual range is given in the measure's own numbers", () => {
    expect(usualRange("heartRate")).toBe("60–100");
    expect(usualRange("spo2")).toBe("95 or above");
    expect(usualRange("bloodPressure")).toBe("90–140 over 60–90");
  });
});
