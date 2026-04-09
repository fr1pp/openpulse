import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { describe, expect, it } from "vitest";

import { ChartZoneLegend } from "@/components/patient-detail/ChartZoneLegend";

describe("ChartZoneLegend", () => {
  it("renders the 'Normal' zone label", () => {
    render(<ChartZoneLegend />);
    expect(screen.getByText("Normal")).toBeInTheDocument();
  });

  it("renders the 'Warning' zone label", () => {
    render(<ChartZoneLegend />);
    expect(screen.getByText("Warning")).toBeInTheDocument();
  });

  it("renders the 'Critical' zone label", () => {
    render(<ChartZoneLegend />);
    expect(screen.getByText("Critical")).toBeInTheDocument();
  });

  it("renders exactly 3 zone list items", () => {
    render(<ChartZoneLegend />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("renders a role=list wrapper", () => {
    render(<ChartZoneLegend />);
    expect(screen.getByRole("list")).toBeInTheDocument();
  });

  it("renders 3 colour swatch elements (aria-hidden spans with inline background)", () => {
    const { container } = render(<ChartZoneLegend />);
    // Swatches are aria-hidden inline spans with a backgroundColor style
    const swatches = Array.from(container.querySelectorAll("span[aria-hidden='true']"));
    expect(swatches).toHaveLength(3);
    for (const swatch of swatches) {
      expect((swatch as HTMLElement).style.backgroundColor).toBeTruthy();
    }
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<ChartZoneLegend />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
