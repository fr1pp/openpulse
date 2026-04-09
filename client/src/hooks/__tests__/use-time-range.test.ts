import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useTimeRange } from "@/hooks/use-time-range";

beforeEach(() => sessionStorage.clear());

describe("useTimeRange", () => {
  it('returns "6h" as default when sessionStorage is empty', () => {
    const { result } = renderHook(() => useTimeRange());
    const [range] = result.current;
    expect(range).toBe("6h");
  });

  it('returns stored value "1h" when sessionStorage has it', () => {
    sessionStorage.setItem("openpulse-time-range", "1h");
    const { result } = renderHook(() => useTimeRange());
    const [range] = result.current;
    expect(range).toBe("1h");
  });

  it('returns stored value "7d" when sessionStorage has it', () => {
    sessionStorage.setItem("openpulse-time-range", "7d");
    const { result } = renderHook(() => useTimeRange());
    const [range] = result.current;
    expect(range).toBe("7d");
  });

  it('falls back to "6h" when sessionStorage has an invalid value', () => {
    sessionStorage.setItem("openpulse-time-range", "invalid");
    const { result } = renderHook(() => useTimeRange());
    const [range] = result.current;
    expect(range).toBe("6h");
  });

  it('calling updateRange("1d") changes the returned range to "1d"', () => {
    const { result } = renderHook(() => useTimeRange());
    act(() => {
      const [, updateRange] = result.current;
      updateRange("1d");
    });
    const [range] = result.current;
    expect(range).toBe("1d");
  });

  it('calling updateRange("1d") writes to sessionStorage', () => {
    const { result } = renderHook(() => useTimeRange());
    act(() => {
      const [, updateRange] = result.current;
      updateRange("1d");
    });
    expect(sessionStorage.getItem("openpulse-time-range")).toBe("1d");
  });

  it("different storageKey values maintain independent state", () => {
    sessionStorage.setItem("key-a", "1h");
    sessionStorage.setItem("key-b", "7d");

    const { result: resultA } = renderHook(() => useTimeRange("key-a"));
    const { result: resultB } = renderHook(() => useTimeRange("key-b"));

    const [rangeA] = resultA.current;
    const [rangeB] = resultB.current;

    expect(rangeA).toBe("1h");
    expect(rangeB).toBe("7d");
  });
});
