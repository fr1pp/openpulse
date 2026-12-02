import { SPEED_MAX, SPEED_MIN } from "@openpulse/shared";
import type { SimulatorStatus } from "@openpulse/shared";
import { AlertDialogTrigger } from "@ui-sdk/react/alert-dialog";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from "@ui-sdk/react/slider";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { RotateCcw } from "lucide-react";
import { useState } from "react";

import { preciseTime } from "@/lib/format.ts";
import { useSimulatorRun } from "@/lib/use-simulator.ts";

import { ConfirmAction } from "../ui/confirm-action.tsx";
import { Panel } from "../ui/panel.tsx";

function formatSeconds(seconds: number): string {
  if (seconds >= 60) {
    const minutes = seconds / 60;
    return `${Number.isInteger(minutes) ? minutes : minutes.toFixed(1)} min`;
  }
  return `${Number.isInteger(seconds) ? seconds : seconds.toFixed(1)} s`;
}

export function ResetEveryone() {
  const run = useSimulatorRun();
  return (
    <ConfirmAction
      trigger={
        <AlertDialogTrigger>
          <RotateCcw />
          Reset all patients
        </AlertDialogTrigger>
      }
      title="Reset every patient?"
      description="Each patient returns to their baseline vitals and any running scenario stops."
      confirmLabel="Reset everyone"
      agentConfirm="Returns every simulated patient to baseline and stops all running scenarios."
      onConfirm={() => run({ action: "reset" }, "Couldn't reset the patients")}
    />
  );
}

export function SimulatorControls({ simulator }: { simulator: SimulatorStatus | undefined }) {
  const run = useSimulatorRun();
  // While the slider is dragged it shows the pointer's value; once released, the server's.
  const [dragSpeed, setDragSpeed] = useState<number | null>(null);
  const speed = dragSpeed ?? simulator?.speed ?? SPEED_MIN;
  const commitSpeed = (value: number) =>
    void run({ action: "speed", speed: value }, "Couldn't change the speed")
      .catch(() => {})
      .finally(() => setDragSpeed(null));

  return (
    <Panel label="Simulator controls">
      <div className="grid items-center gap-x-8 gap-y-4 px-inset py-4 md:grid-cols-[auto_minmax(0,1fr)_auto]">
        <Field className="flex-row items-center gap-3">
          <Switch
            checked={simulator?.running ?? false}
            disabled={!simulator}
            onCheckedChange={(checked) =>
              void run(
                { action: checked ? "resume" : "pause" },
                "Couldn't change the simulator",
              ).catch(() => {})
            }
          >
            <SwitchThumb />
          </Switch>
          <FieldLabel>Simulation running</FieldLabel>
        </Field>

        <Field className="gap-y-1">
          <Slider
            min={SPEED_MIN}
            max={SPEED_MAX}
            step={1}
            largeStep={10}
            value={speed}
            format={(value) => `${value}×`}
            disabled={!simulator}
            onValueChange={setDragSpeed}
            onValueCommit={commitSpeed}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4"
          >
            <FieldLabel>Speed</FieldLabel>
            <SliderControl>
              <SliderTrack>
                <SliderIndicator />
                <SliderThumb />
              </SliderTrack>
            </SliderControl>
            <SliderValue className="w-8 text-right text-sm font-semibold tabular-nums" />
          </Slider>
          <FieldDescription>
            {simulator
              ? `A new reading every ${formatSeconds(simulator.tickSeconds)}. ${
                  speed === 1
                    ? "Time passes at its real pace."
                    : `An hour of readings takes ${formatSeconds(3600 / speed)}.`
                }`
              : "Loading…"}
          </FieldDescription>
        </Field>

        <p>
          <span className="block eyebrow">Simulated clock</span>
          <span className="font-mono text-lg font-semibold tabular-nums">
            {simulator ? preciseTime(simulator.simulatedTime) : "--:--:--"}
          </span>
        </p>
      </div>
    </Panel>
  );
}
