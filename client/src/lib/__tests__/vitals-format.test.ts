import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  calculateAge,
  formatBP,
  formatBPParts,
  formatRelativeTime,
  formatVitalParts,
  formatVitalValue,
  vitalLabel,
  vitalUnit,
} from "@/lib/vitals-format";

describe("formatVitalValue", () => {
  it("returns '--' for null on every vital type", () => {
    expect(formatVitalValue("heartRate", null)).toBe("--");
    expect(formatVitalValue("bpSystolic", null)).toBe("--");
    expect(formatVitalValue("bpDiastolic", null)).toBe("--");
    expect(formatVitalValue("spo2", null)).toBe("--");
    expect(formatVitalValue("temperature", null)).toBe("--");
  });

  it("formats heartRate as rounded integer with bpm", () => {
    expect(formatVitalValue("heartRate", 78.4)).toBe("78 bpm");
    expect(formatVitalValue("heartRate", 78.6)).toBe("79 bpm");
  });

  it("formats bpSystolic as rounded integer (no unit)", () => {
    expect(formatVitalValue("bpSystolic", 120.6)).toBe("121");
    expect(formatVitalValue("bpSystolic", 120)).toBe("120");
  });

  it("formats bpDiastolic as rounded integer (no unit)", () => {
    expect(formatVitalValue("bpDiastolic", 80.2)).toBe("80");
  });

  it("formats spo2 with one decimal place and percent sign", () => {
    expect(formatVitalValue("spo2", 97.5)).toBe("97.5%");
    expect(formatVitalValue("spo2", 100)).toBe("100.0%");
  });

  it("formats temperature with one decimal place and °C", () => {
    expect(formatVitalValue("temperature", 36.7)).toBe("36.7 °C");
    expect(formatVitalValue("temperature", 37)).toBe("37.0 °C");
  });
});

describe("formatBP", () => {
  it("formats both values as 'sys/dia mmHg'", () => {
    expect(formatBP(120, 80)).toBe("120/80 mmHg");
  });

  it("rounds fractional values", () => {
    expect(formatBP(120.6, 79.4)).toBe("121/79 mmHg");
  });

  it("shows '--' for null systolic", () => {
    expect(formatBP(null, 80)).toBe("--/80 mmHg");
  });

  it("shows '--' for null diastolic", () => {
    expect(formatBP(120, null)).toBe("120/-- mmHg");
  });

  it("shows '--/--' for both null", () => {
    expect(formatBP(null, null)).toBe("--/-- mmHg");
  });
});

describe("formatVitalParts", () => {
  it("returns { num: '--', unit: '' } for null value", () => {
    expect(formatVitalParts("heartRate", null)).toEqual({ num: "--", unit: "" });
    expect(formatVitalParts("spo2", null)).toEqual({ num: "--", unit: "" });
  });

  it("splits heartRate into num and bpm unit", () => {
    expect(formatVitalParts("heartRate", 78)).toEqual({ num: "78", unit: "bpm" });
  });

  it("splits spo2 into num and % unit", () => {
    expect(formatVitalParts("spo2", 97.5)).toEqual({ num: "97.5", unit: "%" });
  });

  it("splits temperature into num and °C unit", () => {
    expect(formatVitalParts("temperature", 36.7)).toEqual({ num: "36.7", unit: "°C" });
  });

  it("bpSystolic has num but no unit", () => {
    expect(formatVitalParts("bpSystolic", 120)).toEqual({ num: "120", unit: "" });
  });

  it("bpDiastolic has num but no unit", () => {
    expect(formatVitalParts("bpDiastolic", 80)).toEqual({ num: "80", unit: "" });
  });
});

describe("formatBPParts", () => {
  it("formats both values with mmHg unit", () => {
    expect(formatBPParts(120, 80)).toEqual({ num: "120/80", unit: "mmHg" });
  });

  it("shows '--/--' for both null", () => {
    expect(formatBPParts(null, null)).toEqual({ num: "--/--", unit: "mmHg" });
  });

  it("shows '--' for null systolic", () => {
    expect(formatBPParts(null, 80)).toEqual({ num: "--/80", unit: "mmHg" });
  });
});

describe("vitalLabel", () => {
  it("returns HR for heartRate", () => {
    expect(vitalLabel("heartRate")).toBe("HR");
  });
  it("returns BP for bpSystolic", () => {
    expect(vitalLabel("bpSystolic")).toBe("BP");
  });
  it("returns BP for bpDiastolic", () => {
    expect(vitalLabel("bpDiastolic")).toBe("BP");
  });
  it("returns SpO2 for spo2", () => {
    expect(vitalLabel("spo2")).toBe("SpO2");
  });
  it("returns Temp for temperature", () => {
    expect(vitalLabel("temperature")).toBe("Temp");
  });
});

describe("vitalUnit", () => {
  it("returns bpm for heartRate", () => {
    expect(vitalUnit("heartRate")).toBe("bpm");
  });
  it("returns mmHg for bpSystolic", () => {
    expect(vitalUnit("bpSystolic")).toBe("mmHg");
  });
  it("returns mmHg for bpDiastolic", () => {
    expect(vitalUnit("bpDiastolic")).toBe("mmHg");
  });
  it("returns % for spo2", () => {
    expect(vitalUnit("spo2")).toBe("%");
  });
  it("returns °C for temperature", () => {
    expect(vitalUnit("temperature")).toBe("°C");
  });
});

describe("formatRelativeTime", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2025-01-01T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns 'just now' for less than 60 seconds ago", () => {
    const iso = new Date("2025-01-01T11:59:30.000Z").toISOString();
    expect(formatRelativeTime(iso)).toBe("just now");
  });

  it("returns '1m ago' for 90 seconds ago", () => {
    const iso = new Date("2025-01-01T11:58:30.000Z").toISOString();
    expect(formatRelativeTime(iso)).toBe("1m ago");
  });

  it("returns '30m ago' for 30 minutes ago", () => {
    const iso = new Date("2025-01-01T11:30:00.000Z").toISOString();
    expect(formatRelativeTime(iso)).toBe("30m ago");
  });

  it("returns '1h ago' for 90 minutes ago", () => {
    const iso = new Date("2025-01-01T10:30:00.000Z").toISOString();
    expect(formatRelativeTime(iso)).toBe("1h ago");
  });

  it("returns '1d ago' for 25 hours ago", () => {
    const iso = new Date("2024-12-31T11:00:00.000Z").toISOString();
    expect(formatRelativeTime(iso)).toBe("1d ago");
  });
});

describe("calculateAge", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2025-01-01T00:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("calculates age for a birthday that has already passed this year", () => {
    expect(calculateAge("1990-01-01")).toBe(35);
  });

  it("calculates age for a birthday not yet reached this year", () => {
    expect(calculateAge("1990-06-15")).toBe(34);
  });

  it("handles a newborn (same day)", () => {
    expect(calculateAge("2025-01-01")).toBe(0);
  });
});
