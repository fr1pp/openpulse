import { fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { describe, expect, it, vi } from "vitest";

import { PatientSortToggle } from "@/components/dashboard/PatientSortToggle";

describe("PatientSortToggle", () => {
  it("renders two buttons", () => {
    render(<PatientSortToggle sortBy="severity" onSortChange={vi.fn()} />);
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("renders a severity button", () => {
    render(<PatientSortToggle sortBy="severity" onSortChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Severity" })).toBeInTheDocument();
  });

  it("renders an alphabetical (A–Z) button", () => {
    render(<PatientSortToggle sortBy="severity" onSortChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "A–Z" })).toBeInTheDocument();
  });

  it("has role=group wrapper", () => {
    render(<PatientSortToggle sortBy="severity" onSortChange={vi.fn()} />);
    expect(screen.getByRole("group")).toBeInTheDocument();
  });

  describe("with sortBy='severity'", () => {
    it("sets aria-pressed=true on severity button", () => {
      render(<PatientSortToggle sortBy="severity" onSortChange={vi.fn()} />);
      expect(screen.getByRole("button", { name: "Severity" })).toHaveAttribute(
        "aria-pressed",
        "true"
      );
    });

    it("sets aria-pressed=false on alphabetical button", () => {
      render(<PatientSortToggle sortBy="severity" onSortChange={vi.fn()} />);
      expect(screen.getByRole("button", { name: "A–Z" })).toHaveAttribute("aria-pressed", "false");
    });
  });

  describe("with sortBy='alphabetical'", () => {
    it("sets aria-pressed=true on alphabetical button", () => {
      render(<PatientSortToggle sortBy="alphabetical" onSortChange={vi.fn()} />);
      expect(screen.getByRole("button", { name: "A–Z" })).toHaveAttribute("aria-pressed", "true");
    });

    it("sets aria-pressed=false on severity button", () => {
      render(<PatientSortToggle sortBy="alphabetical" onSortChange={vi.fn()} />);
      expect(screen.getByRole("button", { name: "Severity" })).toHaveAttribute(
        "aria-pressed",
        "false"
      );
    });
  });

  it("calls onSortChange with 'alphabetical' when alphabetical button is clicked", () => {
    const onSortChange = vi.fn();
    render(<PatientSortToggle sortBy="severity" onSortChange={onSortChange} />);
    fireEvent.click(screen.getByRole("button", { name: "A–Z" }));
    expect(onSortChange).toHaveBeenCalledWith("alphabetical");
  });

  it("calls onSortChange with 'severity' when severity button is clicked", () => {
    const onSortChange = vi.fn();
    render(<PatientSortToggle sortBy="alphabetical" onSortChange={onSortChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Severity" }));
    expect(onSortChange).toHaveBeenCalledWith("severity");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<PatientSortToggle sortBy="severity" onSortChange={vi.fn()} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
