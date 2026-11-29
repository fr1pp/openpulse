import { ageInYears, fullName } from "@openpulse/shared";
import type { Patient } from "@openpulse/shared";
import { Link } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";
import { ArrowDown, ArrowUp, IdCard, Pencil } from "lucide-react";
import { useState } from "react";

import { capitalize, dateOfBirthLabel } from "@/lib/format.ts";

import { DataTable, Td, Th } from "../ui/table.tsx";
import { AccessCardDialog } from "./access-card.tsx";
import { PatientFormDialog } from "./patient-form-dialog.tsx";
import { RemovePatient } from "./remove-patient.tsx";

export function RecordsTable({
  patients,
  isAdmin,
}: {
  patients: readonly Patient[];
  isAdmin: boolean;
}) {
  const [descending, setDescending] = useState(false);
  const rows = patients.toSorted(
    (a, b) => (descending ? -1 : 1) * fullName(a).localeCompare(fullName(b)),
  );

  return (
    <DataTable caption="Patient records">
      <thead>
        <tr>
          <Th scope="col" aria-sort={descending ? "descending" : "ascending"}>
            <Button
              data-variant="ghost"
              onClick={() => setDescending((current) => !current)}
              className="-ms-3 eyebrow"
            >
              Name
              {descending ? <ArrowDown /> : <ArrowUp />}
            </Button>
          </Th>
          <Th scope="col" from="sm">
            Age
          </Th>
          <Th scope="col" from="sm">
            Date of birth
          </Th>
          <Th scope="col" from="md">
            Gender
          </Th>
          <Th scope="col" from="lg">
            Condition
          </Th>
          <Th scope="col" align="end">
            Actions
          </Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((patient) => (
          <RecordRow key={patient.id} patient={patient} isAdmin={isAdmin} />
        ))}
      </tbody>
    </DataTable>
  );
}

function RecordRow({ patient, isAdmin }: { patient: Patient; isAdmin: boolean }) {
  const name = fullName(patient);

  return (
    <tr>
      <th scope="row">
        <Button
          data-variant="link"
          render={<Link to="/patients/$patientId" params={{ patientId: patient.id }} />}
        >
          {name}
        </Button>
        <span className="block text-xs font-normal text-ink-2 sm:hidden">
          {ageInYears(patient.dateOfBirth)}y · {dateOfBirthLabel(patient.dateOfBirth)}
        </span>
      </th>
      <Td from="sm" className="tabular-nums">
        {ageInYears(patient.dateOfBirth)}
      </Td>
      <Td from="sm" className="whitespace-nowrap">
        {dateOfBirthLabel(patient.dateOfBirth)}
      </Td>
      <Td from="md">{capitalize(patient.gender)}</Td>
      <Td from="lg" quiet={!patient.primaryCondition}>
        {patient.primaryCondition ?? "None recorded"}
      </Td>
      <Td align="end" className="py-0">
        <div className="-me-2 inline-flex gap-1">
          <AccessCardDialog
            patientId={patient.id}
            patientName={name}
            canRegenerate={isAdmin}
            triggerLabel={`Access card for ${name}`}
            triggerVariant="ghost"
            tip="Access card"
            trigger={<IdCard />}
          />
          <PatientFormDialog
            patient={patient}
            triggerVariant="ghost"
            triggerLabel={`Edit ${name}`}
            tip="Edit details"
            trigger={<Pencil />}
          />
          {isAdmin && <RemovePatient patient={patient} />}
        </div>
      </Td>
    </tr>
  );
}
