import { fullName } from "@openpulse/shared";
import type { PatientDetail } from "@openpulse/shared";
import { noop, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { UserPlus, Users } from "lucide-react";
import { useState } from "react";

import { AccessCardDialog } from "@/components/patients/access-card.tsx";
import { PatientFormDialog } from "@/components/patients/patient-form-dialog.tsx";
import { RecordsTable } from "@/components/patients/records-table.tsx";
import { EmptyState, ErrorNote, SkeletonRows } from "@/components/ui/feedback.tsx";
import { Page, PageHeader, Stack } from "@/components/ui/page.tsx";
import { Panel } from "@/components/ui/panel.tsx";
import { errorMessage } from "@/lib/api.ts";
import { patientsQuery } from "@/lib/queries.ts";

export const Route = createFileRoute("/_clinician/patients/")({
  loader: ({ context }) => {
    void context.queryClient.query(patientsQuery).catch(noop);
  },
  head: () => ({ meta: [{ title: "Patients · openpulse" }] }),
  component: PatientsPage,
});

function PatientsPage() {
  const { user } = Route.useRouteContext();
  const patients = useQuery(patientsQuery);
  const [created, setCreated] = useState<PatientDetail | null>(null);

  return (
    <Page>
      <PageHeader
        title="Patients"
        description="Records, demographics and portal access cards"
        actions={
          user.isAdmin && (
            <PatientFormDialog
              triggerVariant="solid"
              trigger={
                <>
                  <UserPlus />
                  Add patient
                </>
              }
              onSaved={setCreated}
            />
          )
        }
      />

      <Stack>
        {patients.error && <ErrorNote>{errorMessage(patients.error)}</ErrorNote>}
        <Panel label="Patient records">
          {patients.isPending ? (
            <SkeletonRows count={6} />
          ) : patients.data?.length ? (
            <RecordsTable patients={patients.data} isAdmin={user.isAdmin} />
          ) : (
            <EmptyState icon={Users} title="No patients yet">
              {user.isAdmin
                ? "Add the first patient to start monitoring."
                : "An admin can add patients here."}
            </EmptyState>
          )}
        </Panel>
      </Stack>

      {created && (
        <AccessCardDialog
          patientId={created.id}
          patientName={fullName(created)}
          canRegenerate={false}
          open
          onOpenChange={(open) => !open && setCreated(null)}
        />
      )}
    </Page>
  );
}
