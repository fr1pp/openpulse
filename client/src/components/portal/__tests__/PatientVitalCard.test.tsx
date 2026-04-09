import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { describe, expect, it } from "vitest";

import { PatientVitalCard } from "../PatientVitalCard";

const baseProps = {
  label: "Your Heartbeat",
  value: "78",
  unit: "bpm",
  valueTextClass: "text-emerald-600/70",
  level: "normal" as const,
};

describe("PatientVitalCard", () => {
  it("has no accessibility violations for normal level", async () => {
    const { container } = render(<PatientVitalCard {...baseProps} level="normal" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no accessibility violations for concerning level", async () => {
    const { container } = render(<PatientVitalCard {...baseProps} level="concerning" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no accessibility violations for critical level", async () => {
    const { container } = render(<PatientVitalCard {...baseProps} level="critical" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no accessibility violations for unknown level", async () => {
    const { container } = render(<PatientVitalCard {...baseProps} level="unknown" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("renders the label", () => {
    render(<PatientVitalCard {...baseProps} />);
    expect(screen.getByText("Your Heartbeat")).toBeInTheDocument();
  });

  it("renders the value", () => {
    render(<PatientVitalCard {...baseProps} />);
    expect(screen.getByText("78")).toBeInTheDocument();
  });

  it("renders the unit when provided", () => {
    render(<PatientVitalCard {...baseProps} />);
    expect(screen.getByText("bpm")).toBeInTheDocument();
  });

  it("does not render a unit element when omitted", () => {
    render(<PatientVitalCard {...baseProps} unit={undefined} />);
    expect(screen.queryByText("bpm")).not.toBeInTheDocument();
  });

  it("shows 'Looking good' phrase for normal level", () => {
    render(<PatientVitalCard {...baseProps} level="normal" />);
    expect(screen.getByText("Looking good")).toBeInTheDocument();
  });

  it("shows no action nudge for normal level", () => {
    render(<PatientVitalCard {...baseProps} level="normal" />);
    expect(screen.queryByText(/care team/i)).not.toBeInTheDocument();
  });

  it("shows 'A little off' phrase for concerning level", () => {
    render(<PatientVitalCard {...baseProps} level="concerning" />);
    expect(screen.getByText(/a little off/i)).toBeInTheDocument();
  });

  it("shows no action nudge for concerning level", () => {
    render(<PatientVitalCard {...baseProps} level="concerning" />);
    expect(screen.queryByText(/care team/i)).not.toBeInTheDocument();
  });

  it("shows 'Please tell your nurse' phrase for critical level", () => {
    render(<PatientVitalCard {...baseProps} level="critical" />);
    expect(screen.getByText(/please tell your nurse/i)).toBeInTheDocument();
  });

  it("shows action nudge for critical level", () => {
    render(<PatientVitalCard {...baseProps} level="critical" />);
    expect(screen.getByText(/care team/i)).toBeInTheDocument();
  });

  it("shows 'Checking...' phrase for unknown level", () => {
    render(<PatientVitalCard {...baseProps} level="unknown" />);
    expect(screen.getByText("Checking...")).toBeInTheDocument();
  });

  it("shows no action nudge for unknown level", () => {
    render(<PatientVitalCard {...baseProps} level="unknown" />);
    expect(screen.queryByText(/care team/i)).not.toBeInTheDocument();
  });

  it("renders a relative time string when timestamp is provided", () => {
    const recent = new Date(Date.now() - 5000).toISOString();
    render(<PatientVitalCard {...baseProps} timestamp={recent} />);
    expect(screen.getByText("just now")).toBeInTheDocument();
  });

  it("does not render a time element when timestamp is omitted", () => {
    render(<PatientVitalCard {...baseProps} />);
    expect(screen.queryByText(/ago/i)).not.toBeInTheDocument();
    expect(screen.queryByText("just now")).not.toBeInTheDocument();
  });

  it("renders children in the card body", () => {
    render(
      <PatientVitalCard {...baseProps}>
        <div data-testid="chart-child">chart</div>
      </PatientVitalCard>
    );
    expect(screen.getByTestId("chart-child")).toBeInTheDocument();
  });

  it("renders headerActions when provided", () => {
    render(
      <PatientVitalCard
        {...baseProps}
        headerActions={<button type="button">Select range</button>}
      />
    );
    expect(screen.getByRole("button", { name: "Select range" })).toBeInTheDocument();
  });
});
