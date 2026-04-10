import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { describe, expect, it, vi } from "vitest";

import { LoginForm } from "@/components/auth/LoginForm";

describe("LoginForm", () => {
  it("has no accessibility violations in default state", async () => {
    const { container } = render(<LoginForm onSubmit={vi.fn()} isPending={false} error={null} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no accessibility violations when showing an error", async () => {
    const { container } = render(
      <LoginForm onSubmit={vi.fn()} isPending={false} error="Invalid credentials" />
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no accessibility violations while pending", async () => {
    const { container } = render(<LoginForm onSubmit={vi.fn()} isPending={true} error={null} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("renders email and password fields", () => {
    render(<LoginForm onSubmit={vi.fn()} isPending={false} error={null} />);
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  it("shows error alert when error prop is set", () => {
    render(<LoginForm onSubmit={vi.fn()} isPending={false} error="Invalid credentials" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid credentials");
  });

  it("disables the submit button while pending", () => {
    render(<LoginForm onSubmit={vi.fn()} isPending={true} error={null} />);
    expect(screen.getByRole("button", { name: /signing in/i })).toBeDisabled();
  });

  it("calls onSubmit with email and password on form submit", async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();
    render(<LoginForm onSubmit={handleSubmit} isPending={false} error={null} />);

    await user.type(screen.getByLabelText(/email address/i), "test@example.com");
    await user.type(screen.getByLabelText(/password/i), "secret123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(handleSubmit).toHaveBeenCalledWith("test@example.com", "secret123");
  });

  it("shows submit-time validation errors for untouched fields", async () => {
    const user = userEvent.setup();
    render(<LoginForm onSubmit={vi.fn()} isPending={false} error={null} />);

    await user.type(screen.getByLabelText(/email address/i), "test@example.com");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(screen.getByText("Password is required")).toBeInTheDocument();
  });

  it("email and password fields are keyboard reachable via Tab", async () => {
    const user = userEvent.setup();
    render(<LoginForm onSubmit={vi.fn()} isPending={false} error={null} />);

    await user.tab();
    expect(screen.getByLabelText(/email address/i)).toHaveFocus();

    await user.tab();
    expect(screen.getByLabelText(/password/i)).toHaveFocus();

    await user.tab();
    expect(screen.getByRole("button", { name: /sign in/i })).toHaveFocus();
  });
});
