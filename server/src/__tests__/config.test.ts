import { describe, it, expect } from "vitest";

import { config } from "../lib/config.js";

describe("server config", () => {
  it("has a numeric port", () => {
    expect(typeof config.port).toBe("number");
    expect(Number.isInteger(config.port)).toBe(true);
  });

  it("defaults to port 3001 when PORT env var is not set", () => {
    expect(config.port).toBe(3001);
  });

  it("has a non-empty JWT secret", () => {
    expect(typeof config.jwtSecret).toBe("string");
    expect(config.jwtSecret.length).toBeGreaterThan(0);
  });

  it("cookieOptions has httpOnly true", () => {
    expect(config.cookieOptions.httpOnly).toBe(true);
  });
});
