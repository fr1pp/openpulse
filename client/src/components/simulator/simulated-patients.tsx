import { formatMeasureWithUnit, MEASURES } from "@openpulse/shared";
import type { Scenario, SimulatedPatient, Status } from "@openpulse/shared";
import { Button } from "@ui-sdk/react/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu";
import { ChevronDown, Users } from "lucide-react";

import { useSimulatorRun } from "@/lib/use-simulator.ts";

import { EmptyState } from "../ui/feedback.tsx";
import { Pill, Row, RowActions, Rows, RowText } from "../ui/rows.tsx";
import { StatusChip } from "../vitals/status.tsx";

export function SimulatedPatients({
  patients,
  scenarios,
  statuses,
}: {
  patients: readonly SimulatedPatient[];
  scenarios: readonly Scenario[];
  // The status the ward shows for each patient, which settles out a value hovering on a
  // threshold. The numbers on this page are the simulator's latest output all the same.
  statuses: ReadonlyMap<number, Status>;
}) {
  if (patients.length === 0) {
    return (
      <EmptyState icon={Users} title="No patients to simulate" compact>
        Add one on the Patients page.
      </EmptyState>
    );
  }

  return (
    <Rows>
      {patients.map((patient) => (
        <SimulatedPatientRow
          key={patient.patientId}
          patient={patient}
          scenarios={scenarios}
          status={statuses.get(patient.patientId) ?? patient.level}
        />
      ))}
    </Rows>
  );
}

function SimulatedPatientRow({
  patient,
  scenarios,
  status,
}: {
  patient: SimulatedPatient;
  scenarios: readonly Scenario[];
  status: Status;
}) {
  const run = useSimulatorRun();

  return (
    <Row>
      <RowText
        title={
          <>
            {patient.name}
            <StatusChip status={status} />
            {patient.isAnomaly && <StatusChip status="concerning" label="Unusual for them" />}
            {patient.scenario && (
              <Pill>
                {patient.scenario.name} · {Math.ceil(patient.scenario.remainingMinutes)} min left
              </Pill>
            )}
          </>
        }
        meta={MEASURES.map((measure) => formatMeasureWithUnit(measure, patient.values)).join(" · ")}
      />
      <RowActions>
        <Menu
          onAction={(id) => {
            const scenario = scenarios.find((candidate) => candidate.id === id);
            if (!scenario) return;
            run(
              { action: "scenario", patientId: patient.patientId, scenarioId: scenario.id },
              "Couldn't start the scenario",
            ).catch(() => {});
          }}
        >
          <MenuTrigger disabled={scenarios.length === 0}>
            <span>
              Scenario <span className="sr-only">for {patient.name}</span>
            </span>
            <ChevronDown />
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
      </RowActions>
    </Row>
  );
}
