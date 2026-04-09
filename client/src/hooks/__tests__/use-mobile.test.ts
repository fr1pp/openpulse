import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useIsMobile } from "@/hooks/use-mobile";

function createMatchMediaMock(matches: boolean) {
  const listeners: Array<(e: MediaQueryListEvent) => void> = [];
  return {
    matches,
    addEventListener: (_event: string, handler: (e: MediaQueryListEvent) => void) => {
      listeners.push(handler);
    },
    removeEventListener: (_event: string, handler: (e: MediaQueryListEvent) => void) => {
      const idx = listeners.indexOf(handler);
      if (idx !== -1) listeners.splice(idx, 1);
    },
    dispatchChange: (newMatches: boolean) => {
      for (const fn of listeners) fn({ matches: newMatches } as MediaQueryListEvent);
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useIsMobile", () => {
  it("returns true when media query matches (screen < 768px)", () => {
    const mock = createMatchMediaMock(true);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => mock)
    );
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 375,
    });

    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(true);
  });

  it("returns false when media query does not match (screen >= 768px)", () => {
    const mock = createMatchMediaMock(false);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => mock)
    );
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1024,
    });

    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(false);
  });

  it("updates state when media query changes from matching to non-matching", () => {
    const mock = createMatchMediaMock(true);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => mock)
    );
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 375,
    });

    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(true);

    // Simulate resize to desktop — the hook reads window.innerWidth inside onChange
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1024,
    });

    act(() => {
      mock.dispatchChange(false);
    });

    expect(result.current).toBe(false);
  });
});
