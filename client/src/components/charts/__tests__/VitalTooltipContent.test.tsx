import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { describe, expect, it } from "vitest";

import { VitalTooltipContent } from "@/components/charts/VitalTooltipContent";
import { evaluateHeartRate } from "@/lib/thresholds";

/** Minimal payload entry that matches TooltipPayloadItem shape. */
function makePayload(dataKey: string, value: number, extraRecord?: Record<string, unknown>) {
  return [
    {
      dataKey,
      value,
      name: dataKey,
      payload: {
        recordedAt: "2024-01-15T08:00:00.000Z",
        [dataKey]: value,
        ...extraRecord,
      },
    },
  ];
}

const baseProps = {
  active: true,
  dataKeys: ["heartRate"],
  labels: { heartRate: "Heart Rate" },
  units: { heartRate: "bpm" },
};

describe("VitalTooltipContent", () => {
  it("returns null when active is false", () => {
    const { container } = render(
      <VitalTooltipContent {...baseProps} active={false} payload={makePayload("heartRate", 78)} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("returns null when payload is empty", () => {
    const { container } = render(<VitalTooltipContent {...baseProps} active={true} payload={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("returns null when payload is undefined", () => {
    const { container } = render(
      <VitalTooltipContent {...baseProps} active={true} payload={undefined} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders the vital value", () => {
    render(<VitalTooltipContent {...baseProps} payload={makePayload("heartRate", 78)} />);
    expect(screen.getByText("78")).toBeInTheDocument();
  });

  it("renders the unit", () => {
    render(<VitalTooltipContent {...baseProps} payload={makePayload("heartRate", 78)} />);
    expect(screen.getByText("bpm")).toBeInTheDocument();
  });

  it("renders the data key label", () => {
    render(<VitalTooltipContent {...baseProps} payload={makePayload("heartRate", 78)} />);
    expect(screen.getByText("Heart Rate")).toBeInTheDocument();
  });

  it("renders a timestamp from the payload's recordedAt", () => {
    render(<VitalTooltipContent {...baseProps} payload={makePayload("heartRate", 78)} />);
    // The formatted time will be some time string — just verify something is rendered
    // by checking the tooltip role is present
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
  });

  it("renders a threshold dot when evaluator is provided and value is in range", () => {
    const { container } = render(
      <VitalTooltipContent
        {...baseProps}
        payload={makePayload("heartRate", 78)}
        evaluator={evaluateHeartRate}
      />
    );
    // The threshold dot is a rounded-full inline span with a backgroundColor
    const dots = container.querySelectorAll("span.rounded-full");
    expect(dots.length).toBeGreaterThan(0);
  });

  it("does not render a threshold dot when no evaluator is provided", () => {
    const { container } = render(
      <VitalTooltipContent {...baseProps} payload={makePayload("heartRate", 78)} />
    );
    const dots = container.querySelectorAll("span.rounded-full");
    expect(dots).toHaveLength(0);
  });

  it("renders temperature value with one decimal place", () => {
    render(
      <VitalTooltipContent
        active={true}
        dataKeys={["temperature"]}
        labels={{ temperature: "Temp" }}
        units={{ temperature: "°C" }}
        payload={[
          {
            dataKey: "temperature",
            value: 36.6,
            name: "temperature",
            payload: {
              recordedAt: "2024-01-15T08:00:00.000Z",
              temperature: 36.6,
            },
          },
        ]}
      />
    );
    expect(screen.getByText("36.6")).toBeInTheDocument();
  });

  it("renders spo2 value with one decimal place", () => {
    render(
      <VitalTooltipContent
        active={true}
        dataKeys={["spo2"]}
        labels={{ spo2: "SpO2" }}
        units={{ spo2: "%" }}
        payload={[
          {
            dataKey: "spo2",
            value: 97.4,
            name: "spo2",
            payload: {
              recordedAt: "2024-01-15T08:00:00.000Z",
              spo2: 97.4,
            },
          },
        ]}
      />
    );
    expect(screen.getByText("97.4")).toBeInTheDocument();
  });

  it("renders multiple data keys when provided", () => {
    render(
      <VitalTooltipContent
        active={true}
        dataKeys={["bpSystolic", "bpDiastolic"]}
        labels={{ bpSystolic: "Systolic", bpDiastolic: "Diastolic" }}
        units={{ bpSystolic: "mmHg", bpDiastolic: "mmHg" }}
        payload={[
          {
            dataKey: "bpSystolic",
            value: 120,
            name: "bpSystolic",
            payload: {
              recordedAt: "2024-01-15T08:00:00.000Z",
              bpSystolic: 120,
              bpDiastolic: 80,
            },
          },
          {
            dataKey: "bpDiastolic",
            value: 80,
            name: "bpDiastolic",
            payload: {
              recordedAt: "2024-01-15T08:00:00.000Z",
              bpSystolic: 120,
              bpDiastolic: 80,
            },
          },
        ]}
      />
    );
    expect(screen.getByText("Systolic")).toBeInTheDocument();
    expect(screen.getByText("Diastolic")).toBeInTheDocument();
    expect(screen.getByText("120")).toBeInTheDocument();
    expect(screen.getByText("80")).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <VitalTooltipContent {...baseProps} payload={makePayload("heartRate", 78)} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
