import { formatMeasureWithUnit, MEASURES, SPEED_MAX, SPEED_MIN } from "@openpulse/shared";
import type { Scenario, ScenarioId, SimulatedPatient } from "@openpulse/shared";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { AlertDialogTrigger } from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { toast } from "@ui-sdk/react/toast";
import { ChevronDown, RotateCcw } from "lucide-react";
import { useState } from "react";

import { ConfirmAction } from "@/components/confirm-action.tsx";
import { EventsFeed } from "@/components/events-feed.tsx";
import { ErrorNote, PageHeader, Skeleton } from "@/components/page.tsx";
import { StatusChip } from "@/components/status.tsx";
import { errorMessage } from "@/lib/api.ts";
import { preciseTime } from "@/lib/format.ts";
import { eventsQuery, scenariosQuery, simulatorQuery, useSimulatorCommand } from "@/lib/queries.ts";

export const Route = createFileRoute("/_clinician/simulator")({
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(simulatorQuery);
    void context.queryClient.prefetchQuery(scenariosQuery);
  },
  component: SimulatorPage,
});

function useCommand() {
  const command = useSimulatorCommand();
  return (input: Parameters<typeof command.mutateAsync>[0], failure: string) =>
    command.mutateAsync(input).catch((cause: unknown) => {
      toast.error(failure, { description: errorMessage(cause) });
      throw cause;
    });
}

function SimulatorPage() {
  const status = useQuery(simulatorQuery);
  const scenarios = useQuery(scenariosQuery);
  const events = useQuery(eventsQuery);
  const run = useCommand();
  const simulator = status.data;

  // While the slider is dragged it shows the pointer's value; once released, the server's.
  const [dragSpeed, setDragSpeed] = useState<number | null>(null);
  const speed = dragSpeed ?? simulator?.speed ?? SPEED_MIN;
  const commitSpeed = (value: number) =>
    void run({ action: "speed", speed: value }, "Couldn't change the speed")
      .catch(() => {})
      .finally(() => setDragSpeed(null));

  return (
    <>
      <PageHeader
        title="Simulator"
        description="Drives the demo ward: every reading on this site comes from here"
        actions={
          <ConfirmAction
            trigger={
              <AlertDialogTrigger>
                <RotateCcw aria-hidden="true" />
                Reset all patients
              </AlertDialogTrigger>
            }
            title="Reset every patient?"
            description="Each patient returns to their baseline vitals and any running scenario stops."
            confirmLabel="Reset everyone"
            agentConfirm="Returns every simulated patient to baseline and stops all running scenarios."
            onConfirm={() => run({ action: "reset" }, "Couldn't reset the patients")}
          />
        }
      />

      {status.error && <ErrorNote>{errorMessage(status.error)}</ErrorNote>}

      <section
        aria-label="Simulator controls"
        className="mb-6 grid gap-6 card p-5 md:grid-cols-[auto_1fr_auto] md:items-center"
      >
        <Field className="flex-row! items-center gap-3!">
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

        <Field>
          <div className="flex items-baseline justify-between">
            <FieldLabel>Speed</FieldLabel>
            <output className="text-sm font-semibold tabular-nums">{speed}×</output>
          </div>
          <Slider
            min={SPEED_MIN}
            max={SPEED_MAX}
            step={1}
            largeStep={10}
            value={speed}
            disabled={!simulator}
            onValueChange={(value, details) => {
              setDragSpeed(value);
              // An assistant sets the value in one step, with no release to commit it.
              if (details.source === "agent") commitSpeed(value);
            }}
            onValueCommit={commitSpeed}
          >
            <SliderControl>
              <SliderTrack>
                <SliderIndicator />
                <SliderThumb />
              </SliderTrack>
            </SliderControl>
          </Slider>
          <FieldDescription>
            {simulator
              ? `A new reading every ${formatSeconds(simulator.tickSeconds)}. Scenarios unfold ${speed}× faster than real time.`
              : "Loading…"}
          </FieldDescription>
        </Field>

        <p className="text-sm">
          <span className="block eyebrow">Simulated clock</span>
          <span className="font-mono text-lg font-semibold tabular-nums">
            {simulator ? preciseTime(simulator.simulatedTime) : "--:--:--"}
          </span>
        </p>
      </section>

      <div className="grid items-start gap-4 xl:grid-cols-[1fr_22rem]">
        <section aria-labelledby="sim-patients" className="overflow-hidden card">
          <h2 id="sim-patients" className="border-b border-line px-4 py-3 font-semibold">
            Patients
          </h2>
          {!simulator ? (
            <div className="flex flex-col gap-3 p-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-14" />
              ))}
            </div>
          ) : simulator.patients.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-ink-2">
              No patients to simulate. Add one on the Patients page.
            </p>
          ) : (
            <ul>
              {simulator.patients.map((patient) => (
                <SimulatedPatientRow
                  key={patient.patientId}
                  patient={patient}
                  scenarios={scenarios.data ?? []}
                />
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="sim-events" className="overflow-hidden card xl:sticky xl:top-8">
          <h2 id="sim-events" className="border-b border-line px-4 py-3 font-semibold">
            Event log
          </h2>
          <div className="max-h-[32rem] overflow-y-auto">
            <EventsFeed label="Simulator event log" events={events.data ?? []} />
          </div>
        </section>
      </div>
    </>
  );
}

function formatSeconds(seconds: number): string {
  if (seconds >= 60) {
    const minutes = seconds / 60;
    return `${Number.isInteger(minutes) ? minutes : minutes.toFixed(1)} min`;
  }
  return `${Number.isInteger(seconds) ? seconds : seconds.toFixed(1)} s`;
}

function SimulatedPatientRow({
  patient,
  scenarios,
}: {
  patient: SimulatedPatient;
  scenarios: readonly Scenario[];
}) {
  const run = useCommand();

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-3 last:border-0">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          {patient.name}
          <StatusChip status={patient.level} />
          {patient.isAnomaly && <StatusChip status="concerning" label="Unusual for them" />}
          {patient.scenario && (
            <span className="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-semibold">
              {patient.scenario.name} · {Math.ceil(patient.scenario.remainingMinutes)} min left
            </span>
          )}
        </p>
        <p className="mt-1 text-sm text-ink-2 tabular-nums">
          {MEASURES.map((measure) => formatMeasureWithUnit(measure, patient.values)).join(" · ")}
        </p>
      </div>
      <div className="flex gap-2">
        <Menu
          onAction={(scenarioId) =>
            run(
              {
                action: "scenario",
                patientId: patient.patientId,
                scenarioId: scenarioId as ScenarioId,
              },
              "Couldn't start the scenario",
            ).catch(() => {})
          }
        >
          <MenuTrigger disabled={scenarios.length === 0}>
            <span>
              Scenario <span className="sr-only">for {patient.name}</span>
            </span>
            <ChevronDown aria-hidden="true" />
          </MenuTrigger>
          <MenuContent align="end" className="max-w-72">
            {scenarios.map((scenario) => (
              <MenuItem key={scenario.id} value={scenario.id} label={scenario.name}>
                <span>
                  <span className="block font-semibold">{scenario.name}</span>
                  <span className="block text-xs text-ink-2">{scenario.description}</span>
                </span>
              </MenuItem>
            ))}
          </MenuContent>
        </Menu>
        <Button
          onClick={() =>
            run(
              { action: "reset", patientId: patient.patientId },
              "Couldn't reset the patient",
            ).catch(() => {})
          }
        >
          Reset <span className="sr-only">{patient.name}</span>
        </Button>
      </div>
    </li>
  );
}
