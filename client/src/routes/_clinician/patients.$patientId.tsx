import { noop, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { UserX } from "lucide-react";

import { BackToWard, PatientHeader } from "@/components/patients/patient-header.tsx";
import { EmptyState } from "@/components/ui/feedback.tsx";
import { Page } from "@/components/ui/page.tsx";
import { VitalsBoard } from "@/components/vitals/vitals-board.tsx";
import { ApiFailure, errorMessage } from "@/lib/api.ts";
import { validateBoardSearch } from "@/lib/board-search.ts";
import { latestQuery, patientQuery } from "@/lib/queries.ts";

export const Route = createFileRoute("/_clinician/patients/$patientId")({
  validateSearch: validateBoardSearch,
  params: {
    parse: (params) => ({ patientId: Number(params.patientId) }),
    stringify: (params) => ({ patientId: String(params.patientId) }),
  },
  loader: ({ context, params }) => {
    void context.queryClient.query(patientQuery(params.patientId)).catch(noop);
    void context.queryClient.query(latestQuery(params.patientId)).catch(noop);
  },
  head: () => ({ meta: [{ title: "Patient · openpulse" }] }),
  component: PatientPage,
});

function PatientPage() {
  const { patientId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { user } = Route.useRouteContext();
  const patient = useQuery(patientQuery(patientId));
  const latest = useQuery(latestQuery(patientId));

  if (patient.error) {
    const missing = patient.error instanceof ApiFailure && patient.error.status === 404;
    return (
      <Page>
        <BackToWard />
        <EmptyState
          icon={UserX}
          title={missing ? "Patient not found" : "Couldn't load this patient"}
        >
          {missing ? "They may have been removed from the ward." : errorMessage(patient.error)}
        </EmptyState>
      </Page>
    );
  }

  return (
    <Page>
      <PatientHeader
        patientId={patientId}
        patient={patient.data}
        latest={latest.data}
        search={search}
        canRegenerate={user.isAdmin}
      />
      <VitalsBoard
        key={patientId}
        patientId={patientId}
        title="Vital signs"
        audience="clinician"
        initial={search}
        onChange={(selection) => void navigate({ replace: true, search: selection })}
      />
    </Page>
  );
}
