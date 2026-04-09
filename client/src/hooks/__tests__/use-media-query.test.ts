import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useMediaQuery } from "@/hooks/use-media-query";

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

describe("useMediaQuery", () => {
  it("returns true when matchMedia mock has matches: true", () => {
    const mock = createMatchMediaMock(true);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => mock)
    );

    const { result } = renderHook(() => useMediaQuery("(min-width: 768px)"));
    expect(result.current).toBe(true);
  });

  it("returns false when matchMedia mock has matches: false", () => {
    const mock = createMatchMediaMock(false);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => mock)
    );

    const { result } = renderHook(() => useMediaQuery("(min-width: 768px)"));
    expect(result.current).toBe(false);
  });

  it("updates state when mock fires a change event with matches: true → false", () => {
    const mock = createMatchMediaMock(true);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => mock)
    );

    const { result } = renderHook(() => useMediaQuery("(min-width: 768px)"));
    expect(result.current).toBe(true);

    act(() => {
      mock.dispatchChange(false);
    });

    expect(result.current).toBe(false);
  });

  it("updates state when mock fires a change event with matches: false → true", () => {
    const mock = createMatchMediaMock(false);
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => mock)
    );

    const { result } = renderHook(() => useMediaQuery("(min-width: 768px)"));
    expect(result.current).toBe(false);

    act(() => {
      mock.dispatchChange(true);
    });

    expect(result.current).toBe(true);
  });

  it("removes the event listener on unmount", () => {
    const mock = createMatchMediaMock(true);
    const removeEventListenerSpy = vi.fn(mock.removeEventListener.bind(mock));
    mock.removeEventListener = removeEventListenerSpy;
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => mock)
    );

    const { unmount } = renderHook(() => useMediaQuery("(min-width: 768px)"));
    unmount();

    expect(removeEventListenerSpy).toHaveBeenCalledWith("change", expect.any(Function));
  });
});
