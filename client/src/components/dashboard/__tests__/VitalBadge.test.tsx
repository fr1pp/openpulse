import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { describe, expect, it } from "vitest";

import { VitalBadge } from "@/components/dashboard/VitalBadge";
import {
  evaluateBPSystolic,
  evaluateHeartRate,
  evaluateSpO2,
  evaluateTemperature,
} from "@/lib/thresholds";

describe("VitalBadge", () => {
  it("has no accessibility violations for normal status", async () => {
    const { container } = render(<VitalBadge label="78 bpm" threshold={evaluateHeartRate(78)} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no accessibility violations for critical status", async () => {
    const { container } = render(<VitalBadge label="30 bpm" threshold={evaluateHeartRate(30)} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no accessibility violations for concerning status", async () => {
    const { container } = render(<VitalBadge label="55 bpm" threshold={evaluateHeartRate(55)} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no accessibility violations for unknown status", async () => {
    const { container } = render(<VitalBadge label="--" threshold={evaluateHeartRate(null)} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("renders the provided label", () => {
    render(<VitalBadge label="78 bpm" threshold={evaluateHeartRate(78)} />);
    expect(screen.getByText("78 bpm")).toBeInTheDocument();
  });

  it("applies the bgClass from the threshold result to the badge", () => {
    const threshold = evaluateHeartRate(78);
    const { container } = render(<VitalBadge label="78 bpm" threshold={threshold} />);
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toContain(threshold.bgClass);
  });

  it("renders an SVG icon for normal status (CheckCircle2)", () => {
    const { container } = render(<VitalBadge label="78 bpm" threshold={evaluateHeartRate(78)} />);
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("renders an SVG icon for critical status (XOctagon)", () => {
    const { container } = render(<VitalBadge label="30 bpm" threshold={evaluateHeartRate(30)} />);
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("renders an SVG icon for concerning status (AlertTriangle)", () => {
    const { container } = render(<VitalBadge label="55 bpm" threshold={evaluateHeartRate(55)} />);
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("renders an SVG icon for unknown status (Minus)", () => {
    const { container } = render(<VitalBadge label="--" threshold={evaluateHeartRate(null)} />);
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("applies emerald bg for normal heart rate", () => {
    const { container } = render(<VitalBadge label="78 bpm" threshold={evaluateHeartRate(78)} />);
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toContain("emerald");
  });

  it("applies amber bg for concerning blood pressure", () => {
    const { container } = render(<VitalBadge label="85" threshold={evaluateBPSystolic(85)} />);
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toContain("amber");
  });

  it("applies red bg for critical SpO2", () => {
    const { container } = render(<VitalBadge label="88%" threshold={evaluateSpO2(88)} />);
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toContain("red");
  });

  it("size='sm' applies smaller text class", () => {
    const { container } = render(
      <VitalBadge label="78 bpm" threshold={evaluateHeartRate(78)} size="sm" />
    );
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toContain("text-xs");
  });

  it("size='default' applies larger text class", () => {
    const { container } = render(
      <VitalBadge label="78 bpm" threshold={evaluateTemperature(37)} size="default" />
    );
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toContain("text-sm");
  });

  it("accepts an optional className prop", () => {
    const { container } = render(
      <VitalBadge label="78 bpm" threshold={evaluateHeartRate(78)} className="custom-class" />
    );
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toContain("custom-class");
  });
});
