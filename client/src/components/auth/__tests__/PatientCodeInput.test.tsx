import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { describe, expect, it, vi } from "vitest";

import { PatientCodeInput } from "@/components/auth/PatientCodeInput";

describe("PatientCodeInput", () => {
  it("has no accessibility violations in default state", async () => {
    const { container } = render(<PatientCodeInput value="" onChange={vi.fn()} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no accessibility violations when disabled", async () => {
    const { container } = render(<PatientCodeInput value="" onChange={vi.fn()} disabled />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no accessibility violations with a partial value", async () => {
    const { container } = render(<PatientCodeInput value="AB" onChange={vi.fn()} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("renders 4 character inputs with correct aria-labels", () => {
    render(<PatientCodeInput value="" onChange={vi.fn()} />);
    expect(screen.getByLabelText("Character 1 of 4")).toBeInTheDocument();
    expect(screen.getByLabelText("Character 2 of 4")).toBeInTheDocument();
    expect(screen.getByLabelText("Character 3 of 4")).toBeInTheDocument();
    expect(screen.getByLabelText("Character 4 of 4")).toBeInTheDocument();
  });

  it("has a group with accessible label", () => {
    render(<PatientCodeInput value="" onChange={vi.fn()} />);
    expect(screen.getByRole("group", { name: /access code/i })).toBeInTheDocument();
  });

  it("displays the current value across the 4 slots", () => {
    render(<PatientCodeInput value="AB12" onChange={vi.fn()} />);
    expect(screen.getByLabelText("Character 1 of 4")).toHaveValue("A");
    expect(screen.getByLabelText("Character 2 of 4")).toHaveValue("B");
    expect(screen.getByLabelText("Character 3 of 4")).toHaveValue("1");
    expect(screen.getByLabelText("Character 4 of 4")).toHaveValue("2");
  });

  it("uppercases the displayed value", () => {
    render(<PatientCodeInput value="ab12" onChange={vi.fn()} />);
    expect(screen.getByLabelText("Character 1 of 4")).toHaveValue("A");
    expect(screen.getByLabelText("Character 2 of 4")).toHaveValue("B");
  });

  it("calls onChange with uppercased code when typing an alphanumeric char", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(<PatientCodeInput value="" onChange={handleChange} />);
    await user.type(screen.getByLabelText("Character 1 of 4"), "a");
    expect(handleChange).toHaveBeenCalledWith("A");
  });

  it("does NOT call onChange when typing a non-alphanumeric char", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(<PatientCodeInput value="" onChange={handleChange} />);
    await user.type(screen.getByLabelText("Character 1 of 4"), "$");
    expect(handleChange).not.toHaveBeenCalled();
  });

  it("does NOT call onChange for a space character", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(<PatientCodeInput value="" onChange={handleChange} />);
    await user.type(screen.getByLabelText("Character 1 of 4"), " ");
    expect(handleChange).not.toHaveBeenCalled();
  });

  it("disables all inputs when disabled prop is true", () => {
    render(<PatientCodeInput value="" onChange={vi.fn()} disabled />);
    for (const input of screen.getAllByRole("textbox")) {
      expect(input).toBeDisabled();
    }
  });

  it("calls onChange with full code when pasting 4 alphanumeric chars", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(<PatientCodeInput value="" onChange={handleChange} />);
    await user.click(screen.getByLabelText("Character 1 of 4"));
    await user.paste("ab12");
    expect(handleChange).toHaveBeenCalledWith("AB12");
  });

  it("strips non-alphanumeric chars from a paste", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(<PatientCodeInput value="" onChange={handleChange} />);
    await user.click(screen.getByLabelText("Character 1 of 4"));
    await user.paste("A!B2");
    expect(handleChange).toHaveBeenCalledWith("AB2");
  });

  it("truncates a paste longer than 4 chars", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(<PatientCodeInput value="" onChange={handleChange} />);
    await user.click(screen.getByLabelText("Character 1 of 4"));
    await user.paste("ABCDEFGH");
    expect(handleChange).toHaveBeenCalledWith("ABCD");
  });

  it("all 4 inputs are reachable in sequence via Tab", async () => {
    const user = userEvent.setup();
    render(<PatientCodeInput value="" onChange={vi.fn()} />);

    await user.tab();
    expect(screen.getByLabelText("Character 1 of 4")).toHaveFocus();

    await user.tab();
    expect(screen.getByLabelText("Character 2 of 4")).toHaveFocus();

    await user.tab();
    expect(screen.getByLabelText("Character 3 of 4")).toHaveFocus();

    await user.tab();
    expect(screen.getByLabelText("Character 4 of 4")).toHaveFocus();
  });
});
