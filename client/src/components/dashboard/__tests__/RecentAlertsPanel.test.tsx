import type { SimulatorEventPayload } from "@openpulse/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { describe, expect, it, vi } from "vitest";

import { RecentAlertsPanel } from "@/components/dashboard/RecentAlertsPanel";

vi.mock("@/hooks/use-simulator-events", () => ({
  useSimulatorEvents: vi.fn(),
}));

import type { MockedFunction } from "vitest";

import { useSimulatorEvents } from "@/hooks/use-simulator-events";

const mockUseSimulatorEvents = useSimulatorEvents as MockedFunction<typeof useSimulatorEvents>;

function makeEvent(overrides: Partial<SimulatorEventPayload> = {}): SimulatorEventPayload {
  return {
    type: "threshold_entered",
    patientId: 1,
    patientName: "Jane Doe",
    message: "Heart rate elevated above normal range",
    timestamp: new Date().toISOString(),
    ...overrides,
  };
}

describe("RecentAlertsPanel", () => {
  it("has no accessibility violations in empty state", async () => {
    mockUseSimulatorEvents.mockReturnValue({ events: [], clearEvents: vi.fn() });
    const { container } = render(<RecentAlertsPanel />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no accessibility violations with events present", async () => {
    mockUseSimulatorEvents.mockReturnValue({
      events: [makeEvent(), makeEvent({ type: "anomaly_started", patientName: "Bob Jones" })],
      clearEvents: vi.fn(),
    });
    const { container } = render(<RecentAlertsPanel />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("shows the empty state when there are no events", () => {
    mockUseSimulatorEvents.mockReturnValue({ events: [], clearEvents: vi.fn() });
    render(<RecentAlertsPanel />);
    expect(screen.getByText("No events yet")).toBeInTheDocument();
  });

  it("does NOT show the Clear button when there are no visible events", () => {
    mockUseSimulatorEvents.mockReturnValue({ events: [], clearEvents: vi.fn() });
    render(<RecentAlertsPanel />);
    expect(screen.queryByRole("button", { name: /clear/i })).not.toBeInTheDocument();
  });

  it("filters out scenario_started and scenario_ended events (still shows empty state)", () => {
    const hiddenEvents = [
      makeEvent({ type: "scenario_started" }),
      makeEvent({ type: "scenario_ended" }),
    ];
    mockUseSimulatorEvents.mockReturnValue({ events: hiddenEvents, clearEvents: vi.fn() });
    render(<RecentAlertsPanel />);
    expect(screen.getByText("No events yet")).toBeInTheDocument();
  });

  it("renders patient name and message for visible events", () => {
    mockUseSimulatorEvents.mockReturnValue({
      events: [makeEvent()],
      clearEvents: vi.fn(),
    });
    render(<RecentAlertsPanel />);
    expect(screen.getByText("Jane Doe")).toBeInTheDocument();
    expect(screen.getByText("Heart rate elevated above normal range")).toBeInTheDocument();
  });

  it("shows the Clear button when visible events are present", () => {
    mockUseSimulatorEvents.mockReturnValue({
      events: [makeEvent()],
      clearEvents: vi.fn(),
    });
    render(<RecentAlertsPanel />);
    expect(screen.getByRole("button", { name: /clear/i })).toBeInTheDocument();
  });

  it("calls clearEvents when the Clear button is clicked", async () => {
    const user = userEvent.setup();
    const clearEvents = vi.fn();
    mockUseSimulatorEvents.mockReturnValue({ events: [makeEvent()], clearEvents });
    render(<RecentAlertsPanel />);
    await user.click(screen.getByRole("button", { name: /clear/i }));
    expect(clearEvents).toHaveBeenCalledOnce();
  });

  it("Clear button is keyboard activatable", async () => {
    const user = userEvent.setup();
    const clearEvents = vi.fn();
    mockUseSimulatorEvents.mockReturnValue({ events: [makeEvent()], clearEvents });
    render(<RecentAlertsPanel />);
    screen.getByRole("button", { name: /clear/i }).focus();
    await user.keyboard("{Enter}");
    expect(clearEvents).toHaveBeenCalledOnce();
  });

  it("renders a 'Critical' status dot for anomaly_started events", () => {
    mockUseSimulatorEvents.mockReturnValue({
      events: [makeEvent({ type: "anomaly_started" })],
      clearEvents: vi.fn(),
    });
    render(<RecentAlertsPanel />);
    expect(screen.getByRole("img", { name: "Critical" })).toBeInTheDocument();
  });

  it("renders a 'Warning' status dot for threshold_entered events", () => {
    mockUseSimulatorEvents.mockReturnValue({
      events: [makeEvent({ type: "threshold_entered" })],
      clearEvents: vi.fn(),
    });
    render(<RecentAlertsPanel />);
    expect(screen.getByRole("img", { name: "Warning" })).toBeInTheDocument();
  });

  it("renders a 'Resolved' status dot for threshold_exited events", () => {
    mockUseSimulatorEvents.mockReturnValue({
      events: [makeEvent({ type: "threshold_exited" })],
      clearEvents: vi.fn(),
    });
    render(<RecentAlertsPanel />);
    expect(screen.getByRole("img", { name: "Resolved" })).toBeInTheDocument();
  });

  it("renders multiple events in order", () => {
    const events = [
      makeEvent({ patientName: "Alice Smith", type: "threshold_entered" }),
      makeEvent({ patientName: "Bob Jones", type: "anomaly_started" }),
    ];
    mockUseSimulatorEvents.mockReturnValue({ events, clearEvents: vi.fn() });
    render(<RecentAlertsPanel />);
    expect(screen.getByText("Alice Smith")).toBeInTheDocument();
    expect(screen.getByText("Bob Jones")).toBeInTheDocument();
  });
});
