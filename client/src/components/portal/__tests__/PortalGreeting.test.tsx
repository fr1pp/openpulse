import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PortalGreeting } from "@/components/portal/PortalGreeting";

describe("PortalGreeting", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows 'Good morning' at 8am", () => {
    vi.setSystemTime(new Date("2024-01-15T08:00:00"));
    render(<PortalGreeting firstName="Alice" />);
    expect(screen.getByRole("heading")).toHaveTextContent(/good morning/i);
  });

  it("includes the patient's first name at 8am", () => {
    vi.setSystemTime(new Date("2024-01-15T08:00:00"));
    render(<PortalGreeting firstName="Alice" />);
    expect(screen.getByRole("heading")).toHaveTextContent("Alice");
  });

  it("shows 'Good afternoon' at 2pm", () => {
    vi.setSystemTime(new Date("2024-01-15T14:00:00"));
    render(<PortalGreeting firstName="Bob" />);
    expect(screen.getByRole("heading")).toHaveTextContent(/good afternoon/i);
  });

  it("shows 'Good evening' at 7pm", () => {
    vi.setSystemTime(new Date("2024-01-15T19:00:00"));
    render(<PortalGreeting firstName="Carol" />);
    expect(screen.getByRole("heading")).toHaveTextContent(/good evening/i);
  });

  it("shows 'Good evening' at 11pm", () => {
    vi.setSystemTime(new Date("2024-01-15T23:00:00"));
    render(<PortalGreeting firstName="Dan" />);
    expect(screen.getByRole("heading")).toHaveTextContent(/good evening/i);
  });

  it("renders without a name when firstName is undefined", () => {
    vi.setSystemTime(new Date("2024-01-15T08:00:00"));
    render(<PortalGreeting firstName={undefined} />);
    expect(screen.getByRole("heading")).toHaveTextContent(/good morning/i);
  });

  it("has no accessibility violations", async () => {
    vi.setSystemTime(new Date("2024-01-15T08:00:00"));
    const { container } = render(<PortalGreeting firstName="Alice" />);
    // axe uses async internals that require real timers to resolve
    vi.useRealTimers();
    expect(await axe(container)).toHaveNoViolations();
  });
});
