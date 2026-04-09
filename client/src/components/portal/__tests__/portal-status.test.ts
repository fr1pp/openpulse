import { describe, expect, it } from "vitest";

import {
  ACTION_NUDGE,
  CARD_TINT,
  STATUS_PHRASES,
  STATUS_TEXT_COLOR,
  VITAL_LABELS,
} from "../portal-status";

const ALL_LEVELS = ["normal", "concerning", "critical", "unknown"] as const;

describe("STATUS_PHRASES", () => {
  it.each(ALL_LEVELS)("has a phrase for '%s'", (level) => {
    expect(typeof STATUS_PHRASES[level]).toBe("string");
    expect(STATUS_PHRASES[level].length).toBeGreaterThan(0);
  });

  it("normal phrase conveys a positive status", () => {
    expect(STATUS_PHRASES.normal.toLowerCase()).toMatch(/good|fine|well|ok/i);
  });

  it("critical phrase prompts action", () => {
    expect(STATUS_PHRASES.critical.toLowerCase()).toMatch(/nurse|doctor|care|tell|alert/i);
  });
});

describe("ACTION_NUDGE", () => {
  it("has a nudge only for critical", () => {
    expect(ACTION_NUDGE.critical).toBeTruthy();
  });

  it("has no nudge for normal", () => {
    expect(ACTION_NUDGE.normal).toBeUndefined();
  });

  it("has no nudge for concerning", () => {
    expect(ACTION_NUDGE.concerning).toBeUndefined();
  });

  it("has no nudge for unknown", () => {
    expect(ACTION_NUDGE.unknown).toBeUndefined();
  });
});

describe("CARD_TINT", () => {
  it.each(ALL_LEVELS)("has a tint class string for '%s'", (level) => {
    expect(typeof CARD_TINT[level]).toBe("string");
    expect(CARD_TINT[level].length).toBeGreaterThan(0);
  });

  it("all four levels have distinct tint classes", () => {
    const tints = new Set(ALL_LEVELS.map((l) => CARD_TINT[l]));
    expect(tints.size).toBe(4);
  });

  it("normal tint uses emerald colour", () => {
    expect(CARD_TINT.normal).toMatch(/emerald/);
  });

  it("concerning tint uses amber colour", () => {
    expect(CARD_TINT.concerning).toMatch(/amber/);
  });

  it("critical tint uses red colour", () => {
    expect(CARD_TINT.critical).toMatch(/red/);
  });
});

describe("STATUS_TEXT_COLOR", () => {
  it.each(ALL_LEVELS)("has a text-colour class for '%s'", (level) => {
    expect(typeof STATUS_TEXT_COLOR[level]).toBe("string");
    expect(STATUS_TEXT_COLOR[level]).toMatch(/^text-/);
  });

  it("all four levels have distinct text colours", () => {
    const colours = new Set(ALL_LEVELS.map((l) => STATUS_TEXT_COLOR[l]));
    expect(colours.size).toBe(4);
  });
});

describe("VITAL_LABELS", () => {
  it("has a label for heartRate", () => {
    expect(VITAL_LABELS.heartRate).toBeTruthy();
  });
  it("has a label for bloodPressure", () => {
    expect(VITAL_LABELS.bloodPressure).toBeTruthy();
  });
  it("has a label for spo2", () => {
    expect(VITAL_LABELS.spo2).toBeTruthy();
  });
  it("has a label for temperature", () => {
    expect(VITAL_LABELS.temperature).toBeTruthy();
  });
});
