import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { describe, expect, it, vi } from "vitest";

import { SectionCards } from "@/components/dashboard/SectionCards";
import type { SectionCardsStats } from "@/components/dashboard/SectionCards";

const defaultStats: SectionCardsStats = {
  total: 10,
  critical: 2,
  concerning: 3,
  normal: 5,
};

describe("SectionCards", () => {
  it("has no accessibility violations in loaded state", async () => {
    const { container } = render(
      <SectionCards
        stats={defaultStats}
        isLoading={false}
        activeFilter={undefined}
        onFilterChange={vi.fn()}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no accessibility violations with critical filter active", async () => {
    const { container } = render(
      <SectionCards
        stats={defaultStats}
        isLoading={false}
        activeFilter="critical"
        onFilterChange={vi.fn()}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no accessibility violations with zero critical patients", async () => {
    const { container } = render(
      <SectionCards
        stats={{ ...defaultStats, critical: 0 }}
        isLoading={false}
        activeFilter={undefined}
        onFilterChange={vi.fn()}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("renders skeleton placeholders when loading", () => {
    render(
      <SectionCards
        stats={defaultStats}
        isLoading={true}
        activeFilter={undefined}
        onFilterChange={vi.fn()}
      />
    );
    expect(
      screen.queryByRole("group", { name: /patient status summary/i })
    ).not.toBeInTheDocument();
  });

  it("renders the stats group when not loading", () => {
    render(
      <SectionCards
        stats={defaultStats}
        isLoading={false}
        activeFilter={undefined}
        onFilterChange={vi.fn()}
      />
    );
    expect(screen.getByRole("group", { name: /patient status summary/i })).toBeInTheDocument();
  });

  it("displays the total, critical, concerning, and normal counts", () => {
    render(
      <SectionCards
        stats={defaultStats}
        isLoading={false}
        activeFilter={undefined}
        onFilterChange={vi.fn()}
      />
    );
    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
  });

  it("critical button has aria-pressed='false' when no filter is active", () => {
    render(
      <SectionCards
        stats={defaultStats}
        isLoading={false}
        activeFilter={undefined}
        onFilterChange={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: /critical patients/i })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  it("critical button has aria-pressed='true' when critical filter is active", () => {
    render(
      <SectionCards
        stats={defaultStats}
        isLoading={false}
        activeFilter="critical"
        onFilterChange={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: /critical patients/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("clicking critical button calls onFilterChange('critical') when not active", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(
      <SectionCards
        stats={defaultStats}
        isLoading={false}
        activeFilter={undefined}
        onFilterChange={handleChange}
      />
    );
    await user.click(screen.getByRole("button", { name: /critical patients/i }));
    expect(handleChange).toHaveBeenCalledWith("critical");
  });

  it("clicking critical button calls onFilterChange(undefined) to toggle off", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(
      <SectionCards
        stats={defaultStats}
        isLoading={false}
        activeFilter="critical"
        onFilterChange={handleChange}
      />
    );
    await user.click(screen.getByRole("button", { name: /critical patients/i }));
    expect(handleChange).toHaveBeenCalledWith(undefined);
  });

  it("critical button is disabled when count is 0 and not the active filter", () => {
    render(
      <SectionCards
        stats={{ ...defaultStats, critical: 0 }}
        isLoading={false}
        activeFilter={undefined}
        onFilterChange={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: /critical patients/i })).toBeDisabled();
  });

  it("critical button is NOT disabled when count is 0 but IS the active filter", () => {
    render(
      <SectionCards
        stats={{ ...defaultStats, critical: 0 }}
        isLoading={false}
        activeFilter="critical"
        onFilterChange={vi.fn()}
      />
    );
    expect(screen.getByRole("button", { name: /critical patients/i })).not.toBeDisabled();
  });

  it("clicking concerning button calls onFilterChange('concerning')", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(
      <SectionCards
        stats={defaultStats}
        isLoading={false}
        activeFilter={undefined}
        onFilterChange={handleChange}
      />
    );
    await user.click(screen.getByRole("button", { name: /concerning patients/i }));
    expect(handleChange).toHaveBeenCalledWith("concerning");
  });

  it("clicking concerning button toggles off when already active", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(
      <SectionCards
        stats={defaultStats}
        isLoading={false}
        activeFilter="concerning"
        onFilterChange={handleChange}
      />
    );
    await user.click(screen.getByRole("button", { name: /concerning patients/i }));
    expect(handleChange).toHaveBeenCalledWith(undefined);
  });

  it("filter buttons are keyboard activatable with Enter", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(
      <SectionCards
        stats={defaultStats}
        isLoading={false}
        activeFilter={undefined}
        onFilterChange={handleChange}
      />
    );
    screen.getByRole("button", { name: /critical patients/i }).focus();
    await user.keyboard("{Enter}");
    expect(handleChange).toHaveBeenCalledWith("critical");
  });
});
