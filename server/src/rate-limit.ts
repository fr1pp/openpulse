export interface FailureLimiter {
  blocked(key: string): boolean;
  fail(key: string): void;
}

/** Counts failures per key in fixed windows; a key is blocked once it reaches `limit` in a window. */
export function createFailureLimiter(
  options: { limit?: number; windowMs?: number; now?: () => number } = {},
): FailureLimiter {
  const { limit = 10, windowMs = 60_000, now = Date.now } = options;
  const windows = new Map<string, { count: number; resetAt: number }>();

  function current(key: string) {
    const entry = windows.get(key);
    if (entry && entry.resetAt > now()) return entry;
    windows.delete(key);
    return undefined;
  }

  return {
    blocked: (key) => (current(key)?.count ?? 0) >= limit,
    fail(key) {
      const entry = current(key);
      if (entry) {
        entry.count += 1;
        return;
      }
      if (windows.size > 10_000) {
        const time = now();
        for (const [other, window] of windows) {
          if (window.resetAt <= time) windows.delete(other);
        }
      }
      windows.set(key, { count: 1, resetAt: now() + windowMs });
    },
  };
}
