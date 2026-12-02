import { noop, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { UserX } from "lucide-react";

import { BackToWard, PatientHeader } from "@/components/patients/patient-header.tsx";
import { EmptyState } from "@/components/ui/feedback.tsx";
import { Page, Stack } from "@/components/ui/page.tsx";
import { PatientMonitor } from "@/components/vitals/monitor.tsx";
import { ClinicalVerdict } from "@/components/vitals/verdict.tsx";
import { ApiFailure, errorMessage } from "@/lib/api.ts";
import { validateMonitorSearch } from "@/lib/board-search.ts";
import { latestQuery, patientQuery } from "@/lib/queries.ts";
import { usePatientStory } from "@/lib/use-story.ts";

export const Route = createFileRoute("/_clinician/patients/$patientId")({
  validateSearch: validateMonitorSearch,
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
  const story = usePatientStory(patientId);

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
        status={story.status}
        search={search}
        canRegenerate={user.isAdmin}
      />
      <Stack>
        <ClinicalVerdict story={story} />
        <PatientMonitor
          key={patientId}
          patientId={patientId}
          levels={story.levels}
          crossings={story.crossings}
          initial={search}
          onChange={(selection) =>
            void navigate({ replace: true, resetScroll: false, search: selection })
          }
        />
      </Stack>
    </Page>
  );
}
