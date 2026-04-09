import { fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { describe, expect, it, vi } from "vitest";

import { ChartTimeRangeSelector } from "@/components/charts/ChartTimeRangeSelector";

describe("ChartTimeRangeSelector", () => {
  it("renders 4 toggle options", () => {
    render(<ChartTimeRangeSelector value="1h" onChange={vi.fn()} />);
    // Each ToggleGroupItem renders a button
    expect(screen.getAllByRole("radio")).toHaveLength(4);
  });

  it("renders the 1H option", () => {
    render(<ChartTimeRangeSelector value="1h" onChange={vi.fn()} />);
    expect(screen.getByText("1H")).toBeInTheDocument();
  });

  it("renders the 6H option", () => {
    render(<ChartTimeRangeSelector value="6h" onChange={vi.fn()} />);
    expect(screen.getByText("6H")).toBeInTheDocument();
  });

  it("renders the 1D option", () => {
    render(<ChartTimeRangeSelector value="1d" onChange={vi.fn()} />);
    expect(screen.getByText("1D")).toBeInTheDocument();
  });

  it("renders the 7D option", () => {
    render(<ChartTimeRangeSelector value="7d" onChange={vi.fn()} />);
    expect(screen.getByText("7D")).toBeInTheDocument();
  });

  it("has an accessible label 'Select time range'", () => {
    render(<ChartTimeRangeSelector value="1h" onChange={vi.fn()} />);
    expect(screen.getByRole("group", { name: "Select time range" })).toBeInTheDocument();
  });

  it("marks the active value as data-state='on'", () => {
    render(<ChartTimeRangeSelector value="6h" onChange={vi.fn()} />);
    const activeButton = screen.getByText("6H").closest("[data-state]");
    expect(activeButton).toHaveAttribute("data-state", "on");
  });

  it("marks inactive values as data-state='off'", () => {
    render(<ChartTimeRangeSelector value="6h" onChange={vi.fn()} />);
    const inactiveButton = screen.getByText("1H").closest("[data-state]");
    expect(inactiveButton).toHaveAttribute("data-state", "off");
  });

  it("calls onChange with '1h' when 1H is clicked", () => {
    const onChange = vi.fn();
    render(<ChartTimeRangeSelector value="6h" onChange={onChange} />);
    fireEvent.click(screen.getByText("1H"));
    expect(onChange).toHaveBeenCalledWith("1h");
  });

  it("calls onChange with '7d' when 7D is clicked", () => {
    const onChange = vi.fn();
    render(<ChartTimeRangeSelector value="1h" onChange={onChange} />);
    fireEvent.click(screen.getByText("7D"));
    expect(onChange).toHaveBeenCalledWith("7d");
  });

  it("does not call onChange when the already-active value is clicked", () => {
    const onChange = vi.fn();
    render(<ChartTimeRangeSelector value="1h" onChange={onChange} />);
    // Radix ToggleGroup single-mode: clicking the active item deselects (empty string),
    // so the guard `if (v) onChange(v)` prevents the call.
    fireEvent.click(screen.getByText("1H"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<ChartTimeRangeSelector value="1h" onChange={vi.fn()} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
