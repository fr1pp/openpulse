import { vi } from "vitest";

// Mock the db/connection module before importing access-code
vi.mock("../../db/connection.js", () => ({
  getDb: vi.fn(),
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn((_col: unknown, _val: unknown) => ({ _col, _val })),
}));

vi.mock("../../db/schema.js", () => ({
  patients: {
    id: "id",
    accessCode: "accessCode",
  },
}));

import { getDb } from "../../db/connection.js";
import { generateAccessCode } from "../access-code";

const ALLOWED_CHARSET = new Set("ABCDEFGHJKLMNPQRSTUVWXYZ23456789".split(""));

describe("generateAccessCode()", () => {
  function buildMockDb(getResult: () => unknown) {
    const mockGet = vi.fn(getResult);
    const mockWhere = { get: mockGet };
    const mockFrom = { where: vi.fn(() => mockWhere) };
    const mockSelect = { from: vi.fn(() => mockFrom) };
    return {
      select: vi.fn(() => mockSelect),
    };
  }

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns a 4-character string when db returns no existing code", () => {
    (getDb as ReturnType<typeof vi.fn>).mockReturnValue(buildMockDb(() => undefined));
    const code = generateAccessCode();
    expect(typeof code).toBe("string");
    expect(code).toHaveLength(4);
  });

  it("all characters in the returned code are from the allowed charset (no I, O, 0, 1)", () => {
    (getDb as ReturnType<typeof vi.fn>).mockReturnValue(buildMockDb(() => undefined));
    const code = generateAccessCode();
    for (const char of code) {
      expect(ALLOWED_CHARSET.has(char)).toBe(true);
    }
  });

  it("the code contains only uppercase letters and digits from charset", () => {
    (getDb as ReturnType<typeof vi.fn>).mockReturnValue(buildMockDb(() => undefined));
    const code = generateAccessCode();
    // CHARSET excludes I, O (ambiguous letters) and 0, 1 (ambiguous digits)
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{4}$/);
  });

  it("returns a unique code when first attempt is taken (second call returns undefined)", () => {
    let callCount = 0;
    (getDb as ReturnType<typeof vi.fn>).mockReturnValue(
      buildMockDb(() => {
        callCount += 1;
        if (callCount === 1) return { id: 1 };
        return undefined;
      })
    );
    const code = generateAccessCode();
    expect(typeof code).toBe("string");
    expect(code).toHaveLength(4);
    expect(callCount).toBe(2);
  });

  it("throws after 100 failed attempts when db always returns an existing record", () => {
    (getDb as ReturnType<typeof vi.fn>).mockReturnValue(buildMockDb(() => ({ id: 1 })));
    expect(() => generateAccessCode()).toThrow(
      "Failed to generate unique access code after 100 attempts"
    );
  });
});
