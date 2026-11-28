import { expect, test } from "bun:test";

import { createFailureLimiter } from "./rate-limit.ts";

test("blocks a key at the limit and frees it when the window ends", () => {
  let now = 1000;
  const limiter = createFailureLimiter({ limit: 3, windowMs: 100, now: () => now });
  limiter.fail("a");
  limiter.fail("a");
  expect(limiter.blocked("a")).toBe(false);
  limiter.fail("a");
  expect(limiter.blocked("a")).toBe(true);
  expect(limiter.blocked("b")).toBe(false);

  now += 99;
  expect(limiter.blocked("a")).toBe(true);
  now += 1;
  expect(limiter.blocked("a")).toBe(false);
  limiter.fail("a");
  expect(limiter.blocked("a")).toBe(false);
});

test("the window is fixed: later failures don't extend it", () => {
  let now = 0;
  const limiter = createFailureLimiter({ limit: 2, windowMs: 100, now: () => now });
  limiter.fail("a");
  now = 90;
  limiter.fail("a");
  expect(limiter.blocked("a")).toBe(true);
  now = 100;
  expect(limiter.blocked("a")).toBe(false);
});
