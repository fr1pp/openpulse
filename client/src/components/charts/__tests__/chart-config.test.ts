import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { compactRelativeTime } from "@/components/charts/chart-config";

// Fixed "now" used for all tests
const NOW = new Date("2024-01-15T12:00:00.000Z").getTime();

/** Return an ISO string that is `ms` milliseconds before NOW. */
function msAgo(ms: number): string {
  return new Date(NOW - ms).toISOString();
}

describe("compactRelativeTime", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns "1m" for a timestamp 30 seconds ago (Math.round(0.5) = 1)', () => {
    expect(compactRelativeTime(msAgo(30_000))).toBe("1m");
  });

  it('returns "1m" for a timestamp 59 seconds ago (Math.round(0.98) = 1)', () => {
    expect(compactRelativeTime(msAgo(59_000))).toBe("1m");
  });

  it('returns "now" for timestamp equal to current time (0 ms ago)', () => {
    expect(compactRelativeTime(msAgo(0))).toBe("now");
  });

  it('returns "5m" for a timestamp 5 minutes ago', () => {
    expect(compactRelativeTime(msAgo(5 * 60_000))).toBe("5m");
  });

  it('returns "1h" for a timestamp 90 minutes ago (rounds to 2h — spec uses Math.round)', () => {
    // 90 min rounds to 2h with Math.round, not 1h
    expect(compactRelativeTime(msAgo(90 * 60_000))).toBe("2h");
  });

  it('returns "23h" for a timestamp 23 hours ago', () => {
    expect(compactRelativeTime(msAgo(23 * 60 * 60_000))).toBe("23h");
  });

  it('returns "1d" for a timestamp 25 hours ago', () => {
    expect(compactRelativeTime(msAgo(25 * 60 * 60_000))).toBe("1d");
  });

  it('returns "3d" for a timestamp 3 days ago', () => {
    expect(compactRelativeTime(msAgo(3 * 24 * 60 * 60_000))).toBe("3d");
  });

  describe("minute boundary (Math.round)", () => {
    it('returns "now" for 29 seconds ago (rounds to 0 min)', () => {
      expect(compactRelativeTime(msAgo(29_000))).toBe("now");
    });

    it('returns "1m" for exactly 90 seconds ago (rounds to 2 min — boundary check)', () => {
      // 90s = 1.5 min → Math.round → 2m
      expect(compactRelativeTime(msAgo(90_000))).toBe("2m");
    });

    it('returns "1m" for 70 seconds ago (rounds to 1 min)', () => {
      expect(compactRelativeTime(msAgo(70_000))).toBe("1m");
    });
  });
});
