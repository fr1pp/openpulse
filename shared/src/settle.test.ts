import { describe, expect, test } from "bun:test";

import { settledZones, zoneOf } from "./settle.ts";

describe("zoneOf", () => {
  test("says which side of the range a value is on, and how far", () => {
    expect([85, 92, 95, 100].map((value) => zoneOf("spo2", value))).toEqual([-2, -1, 0, 0]);
    expect([45, 55, 60, 100, 101, 121].map((value) => zoneOf("heartRate", value))).toEqual([
      -2, -1, 0, 0, 1, 2,
    ]);
  });
});

describe("settledZones", () => {
  // Systolic pressure: concerning above 140, critical above 160, clear of it at 132 or under.
  const systolic = (...values: Array<number | null>) => settledZones("bpSystolic", values);

  test("the first reading is taken at its word", () => {
    expect(systolic(145)).toEqual([1]);
    expect(systolic(120)).toEqual([0]);
  });

  test("critical is believed at once", () => {
    expect(systolic(120, 165)).toEqual([0, 2]);
    expect(systolic(145, 145, 165)).toEqual([1, 1, 2]);
  });

  test("a slide through concerning into critical keeps both steps", () => {
    expect(systolic(120, 145, 165)).toEqual([0, 1, 2]);
  });

  test("one concerning reading is a blip; two in a row are believed, from the first", () => {
    expect(systolic(120, 145, 120, 145, 120)).toEqual([0, 0, 0, 0, 0]);
    expect(systolic(120, 145, 146, 120)).toEqual([0, 1, 1, 1]);
  });

  test("three readings clear of the threshold settle it, dated from the first of them", () => {
    expect(systolic(145, 145, 130, 131, 129, 128)).toEqual([1, 1, 0, 0, 0, 0]);
    expect(systolic(145, 145, 130, 131, 145, 130)).toEqual([1, 1, 1, 1, 1, 1]);
  });

  test("back under the threshold but not clear of it is still flagged", () => {
    expect(systolic(145, 145, 138, 137, 139, 136, 138)).toEqual([1, 1, 1, 1, 1, 1, 1]);
  });

  test("a value hovering on a threshold is one long flag, not a new one each reading", () => {
    const hovering = [141, 139, 142, 138, 139, 141, 138, 142, 137, 143];
    expect(new Set(systolic(...hovering))).toEqual(new Set([1]));
    expect(new Set(systolic(120, 141, 139, 142, 138, 143, 139))).toEqual(new Set([0]));
  });

  test("critical eases only as far as the least calm of the readings that earned it", () => {
    expect(systolic(165, 150, 138, 150, 130, 130, 130)).toEqual([2, 1, 1, 1, 0, 0, 0]);
  });

  test("the margin applies on the side that was flagged", () => {
    const low = settledZones("spo2", [93, 93, 96, 96, 96, 97, 97, 98]);
    expect(low).toEqual([-1, -1, -1, -1, -1, 0, 0, 0]);
  });

  test("crossing to the other side of the range is a new concern, confirmed like any other", () => {
    expect(systolic(145, 145, 85, 85)).toEqual([1, 1, -1, -1]);
  });

  test("a missing value keeps the zone before it, and nothing is known before a first value", () => {
    expect(systolic(null, 145, null, 130, null, 131, 129)).toEqual([null, 1, 1, 0, 0, 0, 0]);
  });
});
