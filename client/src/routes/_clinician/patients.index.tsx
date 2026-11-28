import { ageInYears, fullName } from "@openpulse/shared";
import type { Patient, PatientDetail } from "@openpulse/shared";
import { noop, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertDialogTrigger } from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { ArrowDown, ArrowUp, IdCard, Pencil, Trash2, UserPlus, Users } from "lucide-react";
import { useState } from "react";

import { AccessCardDialog } from "@/components/access-card.tsx";
import { ConfirmAction } from "@/components/confirm-action.tsx";
import { EmptyState, ErrorNote, PageHeader, Skeleton } from "@/components/page.tsx";
import { PatientFormDialog } from "@/components/patient-form-dialog.tsx";
import { Tip } from "@/components/tip.tsx";
import { errorMessage } from "@/lib/api.ts";
import { capitalize, dateOfBirthLabel } from "@/lib/format.ts";
import { patientsQuery, useDeletePatient } from "@/lib/queries.ts";

export const Route = createFileRoute("/_clinician/patients/")({
  loader: ({ context }) => {
    void context.queryClient.query(patientsQuery).catch(noop);
  },
  component: PatientsPage,
});

function PatientsPage() {
  const { user } = Route.useRouteContext();
  const patients = useQuery(patientsQuery);
  const [descending, setDescending] = useState(false);
  const [created, setCreated] = useState<PatientDetail | null>(null);

  const rows = (patients.data ?? []).toSorted(
    (a, b) => (descending ? -1 : 1) * fullName(a).localeCompare(fullName(b)),
  );

  return (
    <>
      <PageHeader
        title="Patients"
        description="Records, demographics and portal access cards"
        actions={
          user.isAdmin && (
            <PatientFormDialog
              triggerVariant="solid"
              trigger={
                <>
                  <UserPlus aria-hidden="true" />
                  Add patient
                </>
              }
              onSaved={setCreated}
            />
          )
        }
      />

      {patients.error && <ErrorNote>{errorMessage(patients.error)}</ErrorNote>}

      <div className="overflow-x-auto card">
        {patients.isPending ? (
          <div className="flex flex-col gap-3 p-4">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-10" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Users} title="No patients yet">
            {user.isAdmin
              ? "Add the first patient to start monitoring."
              : "An admin can add patients here."}
          </EmptyState>
        ) : (
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Patient records</caption>
            <thead className="border-b border-line eyebrow">
              <tr>
                <th
                  scope="col"
                  aria-sort={descending ? "descending" : "ascending"}
                  className="px-4 py-2"
                >
                  <Button
                    data-variant="ghost"
                    onClick={() => setDescending((current) => !current)}
                    className="-ml-3 eyebrow"
                  >
                    Name
                    {descending ? <ArrowDown aria-hidden="true" /> : <ArrowUp aria-hidden="true" />}
                  </Button>
                </th>
                <th scope="col" className="hidden px-4 py-2 sm:table-cell">
                  Date of birth
                </th>
                <th scope="col" className="hidden px-4 py-2 md:table-cell">
                  Gender
                </th>
                <th scope="col" className="hidden px-4 py-2 lg:table-cell">
                  Condition
                </th>
                <th scope="col" className="px-4 py-2 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((patient) => (
                <PatientRow key={patient.id} patient={patient} isAdmin={user.isAdmin} />
              ))}
            </tbody>
          </table>
        )}
      </div>

      {created && (
        <AccessCardDialog
          patientId={created.id}
          patientName={fullName(created)}
          canRegenerate={false}
          open
          onOpenChange={(open) => !open && setCreated(null)}
        />
      )}
    </>
  );
}

function PatientRow({ patient, isAdmin }: { patient: Patient; isAdmin: boolean }) {
  const remove = useDeletePatient();
  const name = fullName(patient);

  return (
    <tr className="border-b border-line last:border-0">
      <th scope="row" className="px-4 py-3 font-semibold">
        <Button
          data-variant="link"
          render={<Link to="/patients/$patientId" params={{ patientId: patient.id }} />}
        >
          {name}
        </Button>
        <span className="block text-xs font-normal text-ink-2 sm:hidden">
          {dateOfBirthLabel(patient.dateOfBirth)}
        </span>
      </th>
      <td className="hidden px-4 py-3 whitespace-nowrap sm:table-cell">
        {dateOfBirthLabel(patient.dateOfBirth)}{" "}
        <span className="text-ink-2">({ageInYears(patient.dateOfBirth)}y)</span>
      </td>
      <td className="hidden px-4 py-3 md:table-cell">{capitalize(patient.gender)}</td>
      <td className="hidden px-4 py-3 text-ink-2 lg:table-cell">
        {patient.primaryCondition ?? "None recorded"}
      </td>
      <td className="px-4 py-2">
        <div className="flex justify-end gap-1">
          <AccessCardDialog
            patientId={patient.id}
            patientName={name}
            canRegenerate={isAdmin}
            triggerLabel={`Access card for ${name}`}
            triggerVariant="ghost"
            tip="Access card"
            trigger={<IdCard aria-hidden="true" />}
          />
          <PatientFormDialog
            patient={patient}
            triggerVariant="ghost"
            triggerLabel={`Edit ${name}`}
            tip="Edit details"
            trigger={<Pencil aria-hidden="true" />}
          />
          {isAdmin && (
            <ConfirmAction
              trigger={
                <Tip label="Remove">
                  <AlertDialogTrigger aria-label={`Remove ${name}`} data-variant="ghost">
                    <Trash2 aria-hidden="true" />
                  </AlertDialogTrigger>
                </Tip>
              }
              title={`Remove ${name}?`}
              description="They leave the ward and every list, and their access code stops working. This can't be undone here."
              confirmLabel="Remove patient"
              agentConfirm={`Removes ${name} from the ward and disables their access code.`}
              destructive
              onConfirm={async () => {
                try {
                  await remove.mutateAsync(patient.id);
                  toast.success(`${name} removed`);
                } catch (cause) {
                  toast.error("Couldn't remove the patient", { description: errorMessage(cause) });
                  throw cause;
                }
              }}
            />
          )}
        </div>
      </td>
    </tr>
  );
}
