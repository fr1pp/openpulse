import { fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { describe, expect, it, vi } from "vitest";

// Mock qrcode.react so tests don't depend on canvas/SVG rendering details
vi.mock("qrcode.react", () => ({
  QRCodeSVG: ({ title }: { title?: string }) => (
    <svg data-testid="qr-code" role="img" aria-label={title}>
      <title>{title}</title>
    </svg>
  ),
}));

import { AccessCard, PrintAccessCardButton } from "@/components/auth/AccessCard";

const baseProps = {
  patientName: "Jane Doe",
  accessCode: "ABC123",
  qrUrl: "https://example.com/login?code=ABC123",
};

describe("AccessCard", () => {
  it("renders the patient name", () => {
    render(<AccessCard {...baseProps} />);
    expect(screen.getByText("Jane Doe")).toBeInTheDocument();
  });

  it("renders the access code", () => {
    render(<AccessCard {...baseProps} />);
    expect(screen.getByText("ABC123")).toBeInTheDocument();
  });

  it("renders the 'Patient' label", () => {
    render(<AccessCard {...baseProps} />);
    expect(screen.getByText("Patient")).toBeInTheDocument();
  });

  it("renders the 'Access Code' label", () => {
    render(<AccessCard {...baseProps} />);
    expect(screen.getByText("Access Code")).toBeInTheDocument();
  });

  it("renders a QR code", () => {
    render(<AccessCard {...baseProps} />);
    expect(screen.getByTestId("qr-code")).toBeInTheDocument();
  });

  it("renders the QR code with a descriptive title", () => {
    render(<AccessCard {...baseProps} />);
    expect(screen.getByRole("img", { name: /qr code for patient Jane Doe/i })).toBeInTheDocument();
  });

  it("renders instruction text", () => {
    render(<AccessCard {...baseProps} />);
    expect(screen.getByText(/scan the qr code or enter the access code/i)).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<AccessCard {...baseProps} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("PrintAccessCardButton", () => {
  it("renders a button element", () => {
    render(<PrintAccessCardButton {...baseProps} />);
    expect(screen.getByRole("button", { name: /print access card/i })).toBeInTheDocument();
  });

  it("calls window.print() when the button is clicked", () => {
    const printSpy = vi.fn();
    vi.stubGlobal("print", printSpy);

    render(<PrintAccessCardButton {...baseProps} />);
    fireEvent.click(screen.getByRole("button", { name: /print access card/i }));

    expect(printSpy).toHaveBeenCalledTimes(1);

    vi.unstubAllGlobals();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<PrintAccessCardButton {...baseProps} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
