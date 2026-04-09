import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useScrollDirection } from "@/hooks/use-scroll-direction";

// Captured callbacks
let rafCallback: FrameRequestCallback | undefined;
let scrollHandler: (() => void) | undefined;
let removeScrollSpy = vi.fn();

beforeEach(() => {
  rafCallback = undefined;
  scrollHandler = undefined;

  vi.stubGlobal(
    "requestAnimationFrame",
    vi.fn((cb: FrameRequestCallback) => {
      rafCallback = cb;
      return 1;
    })
  );
  vi.stubGlobal("cancelAnimationFrame", vi.fn());

  removeScrollSpy = vi.fn();

  vi.spyOn(window, "addEventListener").mockImplementation(
    (event: string, handler: EventListenerOrEventListenerObject, _options?: unknown) => {
      if (event === "scroll") {
        scrollHandler = handler as () => void;
      }
    }
  );

  vi.spyOn(window, "removeEventListener").mockImplementation(
    (event: string, handler: EventListenerOrEventListenerObject, _options?: unknown) => {
      if (event === "scroll") {
        removeScrollSpy(handler);
      }
    }
  );

  // Start at top
  Object.defineProperty(window, "scrollY", { value: 0, writable: true, configurable: true });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function simulateScroll(y: number) {
  Object.defineProperty(window, "scrollY", { value: y, writable: true, configurable: true });
  scrollHandler?.();
  if (rafCallback) {
    act(() => {
      rafCallback!(performance.now());
    });
  }
}

describe("useScrollDirection", () => {
  it('initially returns "up"', () => {
    const { result } = renderHook(() => useScrollDirection());
    expect(result.current).toBe("up");
  });

  it('returns "up" when scrollY is 0 (at top)', () => {
    const { result } = renderHook(() => useScrollDirection());
    simulateScroll(0);
    expect(result.current).toBe("up");
  });

  it('returns "up" when scrollY is 30 (below absolute threshold of 64)', () => {
    const { result } = renderHook(() => useScrollDirection());
    simulateScroll(30);
    expect(result.current).toBe("up");
  });

  it('returns "down" after scrolling from 100 to 120 (20px > threshold of 10)', () => {
    const { result } = renderHook(() => useScrollDirection());

    // Establish baseline at 100 (above the 64px absolute threshold)
    simulateScroll(100);
    // Now scroll down by 20px
    simulateScroll(120);

    expect(result.current).toBe("down");
  });

  it('returns "up" after scrolling from 120 down to 100 (scrolled back up)', () => {
    const { result } = renderHook(() => useScrollDirection());

    // Establish position at 120 going down first
    simulateScroll(120);
    // Then scroll back up 20px
    simulateScroll(100);

    expect(result.current).toBe("up");
  });

  it("ignores small scrolls: scrolling from 100 to 105 (5px < threshold of 10) keeps same direction", () => {
    const { result } = renderHook(() => useScrollDirection());

    // Establish baseline at 100
    simulateScroll(100);
    // Direction is still "up" from the absolute threshold reset at 30, then was "up" reset at 100
    // Now scroll only 5px — should not change direction
    const directionBeforeSmallScroll = result.current;
    simulateScroll(105);

    expect(result.current).toBe(directionBeforeSmallScroll);
  });

  it("removes scroll listener on unmount", () => {
    const { unmount } = renderHook(() => useScrollDirection());
    unmount();
    expect(removeScrollSpy).toHaveBeenCalled();
  });
});
