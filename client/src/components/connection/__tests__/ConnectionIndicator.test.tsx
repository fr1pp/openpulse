import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { describe, expect, it, vi } from "vitest";

import { ConnectionIndicator } from "@/components/connection/ConnectionIndicator";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { ConnectionStatus } from "@/hooks/use-connection-status";

vi.mock("@/hooks/use-connection-status", () => ({
  useConnectionStatus: vi.fn(),
}));

import { useConnectionStatus } from "@/hooks/use-connection-status";

const mockUseConnectionStatus = vi.mocked(useConnectionStatus);

function renderWithProvider() {
  return render(
    <TooltipProvider>
      <ConnectionIndicator />
    </TooltipProvider>
  );
}

const connectedStatus: ConnectionStatus = {
  status: "connected",
  reconnectAttempt: 0,
  lastDataAt: null,
  connectedAt: new Date(),
};

const reconnectingStatus: ConnectionStatus = {
  status: "reconnecting",
  reconnectAttempt: 2,
  lastDataAt: null,
  connectedAt: null,
};

const disconnectedStatus: ConnectionStatus = {
  status: "disconnected",
  reconnectAttempt: 0,
  lastDataAt: null,
  connectedAt: null,
};

describe("ConnectionIndicator", () => {
  it('connected state: renders "Live" label', () => {
    mockUseConnectionStatus.mockReturnValue(connectedStatus);
    renderWithProvider();
    expect(screen.getByText("Live")).toBeInTheDocument();
  });

  it("connected state: status dot has green color class", () => {
    mockUseConnectionStatus.mockReturnValue(connectedStatus);
    const { container } = renderWithProvider();
    const greenDot = container.querySelector(".bg-green-500");
    expect(greenDot).toBeInTheDocument();
  });

  it('reconnecting state: renders "Reconnecting" label', () => {
    mockUseConnectionStatus.mockReturnValue(reconnectingStatus);
    renderWithProvider();
    expect(screen.getByText("Reconnecting")).toBeInTheDocument();
  });

  it("reconnecting state: shows reconnect attempt count in aria-label", () => {
    mockUseConnectionStatus.mockReturnValue(reconnectingStatus);
    renderWithProvider();
    const statusEl = screen.getByRole("status");
    expect(statusEl).toHaveAttribute("aria-label", expect.stringContaining("attempt 2"));
  });

  it('disconnected state: renders "Disconnected" label', () => {
    mockUseConnectionStatus.mockReturnValue(disconnectedStatus);
    renderWithProvider();
    expect(screen.getByText("Disconnected")).toBeInTheDocument();
  });

  it("has no accessibility violations in connected state", async () => {
    mockUseConnectionStatus.mockReturnValue(connectedStatus);
    const { container } = renderWithProvider();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no accessibility violations in disconnected state", async () => {
    mockUseConnectionStatus.mockReturnValue(disconnectedStatus);
    const { container } = renderWithProvider();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has role="status" on the indicator element', () => {
    mockUseConnectionStatus.mockReturnValue(connectedStatus);
    renderWithProvider();
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it('has aria-live="polite" on the indicator element', () => {
    mockUseConnectionStatus.mockReturnValue(connectedStatus);
    renderWithProvider();
    const statusEl = screen.getByRole("status");
    expect(statusEl).toHaveAttribute("aria-live", "polite");
  });
});
