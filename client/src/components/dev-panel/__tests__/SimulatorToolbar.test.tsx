import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { describe, expect, it, vi } from "vitest";

import { SimulatorToolbar } from "@/components/dev-panel/SimulatorToolbar";

vi.mock("@/api/mutations/simulator", () => ({
  usePauseSimulator: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useResumeSimulator: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useSetSimulatorSpeed: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}));

vi.mock("@/hooks/use-simulator-status", () => ({
  useSimulatorStatus: vi.fn(),
}));

import {
  usePauseSimulator,
  useResumeSimulator,
  useSetSimulatorSpeed,
} from "@/api/mutations/simulator";
import { useSimulatorStatus } from "@/hooks/use-simulator-status";

const mockUsePauseSimulator = vi.mocked(usePauseSimulator);
const mockUseResumeSimulator = vi.mocked(useResumeSimulator);
const mockUseSetSimulatorSpeed = vi.mocked(useSetSimulatorSpeed);
const mockUseSimulatorStatus = vi.mocked(useSimulatorStatus);

function makeRunningStatus(speed = 1) {
  return {
    data: { running: true, speed, simulatedTime: null },
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof useSimulatorStatus>;
}

function makePausedStatus(speed = 1) {
  return {
    data: { running: false, speed, simulatedTime: null },
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof useSimulatorStatus>;
}

function makeMutationMock(mutate = vi.fn()) {
  return { mutate, isPending: false } as unknown as ReturnType<typeof usePauseSimulator>;
}

describe("SimulatorToolbar", () => {
  it('when simulator is running: play/pause button has aria-label="Pause simulation"', () => {
    mockUsePauseSimulator.mockReturnValue(makeMutationMock());
    mockUseResumeSimulator.mockReturnValue(
      makeMutationMock() as unknown as ReturnType<typeof useResumeSimulator>
    );
    mockUseSetSimulatorSpeed.mockReturnValue(
      makeMutationMock() as unknown as ReturnType<typeof useSetSimulatorSpeed>
    );
    mockUseSimulatorStatus.mockReturnValue(makeRunningStatus());

    render(<SimulatorToolbar />);

    expect(screen.getByRole("button", { name: "Pause simulation" })).toBeInTheDocument();
  });

  it('when simulator is paused: play/pause button has aria-label="Resume simulation"', () => {
    mockUsePauseSimulator.mockReturnValue(makeMutationMock());
    mockUseResumeSimulator.mockReturnValue(
      makeMutationMock() as unknown as ReturnType<typeof useResumeSimulator>
    );
    mockUseSetSimulatorSpeed.mockReturnValue(
      makeMutationMock() as unknown as ReturnType<typeof useSetSimulatorSpeed>
    );
    mockUseSimulatorStatus.mockReturnValue(makePausedStatus());

    render(<SimulatorToolbar />);

    expect(screen.getByRole("button", { name: "Resume simulation" })).toBeInTheDocument();
  });

  it("clicking pause button calls pauseMutate", async () => {
    const user = userEvent.setup();
    const pauseMutate = vi.fn();
    mockUsePauseSimulator.mockReturnValue(makeMutationMock(pauseMutate));
    mockUseResumeSimulator.mockReturnValue(
      makeMutationMock() as unknown as ReturnType<typeof useResumeSimulator>
    );
    mockUseSetSimulatorSpeed.mockReturnValue(
      makeMutationMock() as unknown as ReturnType<typeof useSetSimulatorSpeed>
    );
    mockUseSimulatorStatus.mockReturnValue(makeRunningStatus());

    render(<SimulatorToolbar />);

    await user.click(screen.getByRole("button", { name: "Pause simulation" }));
    expect(pauseMutate).toHaveBeenCalled();
  });

  it("clicking resume button calls resumeMutate", async () => {
    const user = userEvent.setup();
    const resumeMutate = vi.fn();
    mockUsePauseSimulator.mockReturnValue(makeMutationMock());
    mockUseResumeSimulator.mockReturnValue(
      makeMutationMock(resumeMutate) as unknown as ReturnType<typeof useResumeSimulator>
    );
    mockUseSetSimulatorSpeed.mockReturnValue(
      makeMutationMock() as unknown as ReturnType<typeof useSetSimulatorSpeed>
    );
    mockUseSimulatorStatus.mockReturnValue(makePausedStatus());

    render(<SimulatorToolbar />);

    await user.click(screen.getByRole("button", { name: "Resume simulation" }));
    expect(resumeMutate).toHaveBeenCalled();
  });

  it("renders speed display showing current speed", () => {
    mockUsePauseSimulator.mockReturnValue(makeMutationMock());
    mockUseResumeSimulator.mockReturnValue(
      makeMutationMock() as unknown as ReturnType<typeof useResumeSimulator>
    );
    mockUseSetSimulatorSpeed.mockReturnValue(
      makeMutationMock() as unknown as ReturnType<typeof useSetSimulatorSpeed>
    );
    mockUseSimulatorStatus.mockReturnValue(makeRunningStatus(3));

    render(<SimulatorToolbar />);

    expect(screen.getByText("3×")).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    mockUsePauseSimulator.mockReturnValue(makeMutationMock());
    mockUseResumeSimulator.mockReturnValue(
      makeMutationMock() as unknown as ReturnType<typeof useResumeSimulator>
    );
    mockUseSetSimulatorSpeed.mockReturnValue(
      makeMutationMock() as unknown as ReturnType<typeof useSetSimulatorSpeed>
    );
    mockUseSimulatorStatus.mockReturnValue(makeRunningStatus());

    const { container } = render(<SimulatorToolbar />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
