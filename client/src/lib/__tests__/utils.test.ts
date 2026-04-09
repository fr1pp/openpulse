import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

describe("cn", () => {
  it("resolves Tailwind padding conflict, last wins", () => {
    expect(cn("p-1", "p-2")).toBe("p-2");
  });

  it("resolves Tailwind text-color conflict, last wins", () => {
    expect(cn("text-red-500", "text-blue-500")).toBe("text-blue-500");
  });

  it("ignores falsy values like undefined", () => {
    expect(cn(undefined, "flex")).toBe("flex");
  });

  it("handles conditional object syntax", () => {
    expect(cn("px-2 py-1", { "font-bold": true, italic: false })).toBe("px-2 py-1 font-bold");
  });

  it("returns empty string when called with no arguments", () => {
    expect(cn()).toBe("");
  });

  it("filters out false, null, and undefined from the class list", () => {
    expect(cn("p-4", false, null, undefined, "m-2")).toBe("p-4 m-2");
  });

  it("flattens array arguments", () => {
    expect(cn("rounded", ["shadow", "border"])).toBe("rounded shadow border");
  });
});
