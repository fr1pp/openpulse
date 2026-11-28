import { ageInYears, classifyReading, fullName } from "@openpulse/shared";
import { noop, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";
import { ArrowLeft, ChevronLeft, ChevronRight, IdCard, Pencil, UserX } from "lucide-react";

import { AccessCardDialog } from "@/components/access-card.tsx";
import { EmptyState, Skeleton } from "@/components/page.tsx";
import { PatientFormDialog } from "@/components/patient-form-dialog.tsx";
import { StatusChip } from "@/components/status.tsx";
import { VitalsBoard } from "@/components/vitals-board.tsx";
import { ApiFailure, errorMessage } from "@/lib/api.ts";
import { validateBoardSearch } from "@/lib/board-search.ts";
import { capitalize, dateOfBirthLabel } from "@/lib/format.ts";
import { latestQuery, patientQuery, patientsQuery } from "@/lib/queries.ts";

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
  const patients = useQuery(patientsQuery);
  const latest = useQuery(latestQuery(patientId));

  const backLink = (
    <Button data-variant="ghost" render={<Link to="/dashboard" />} className="-ml-3 no-underline">
      <ArrowLeft />
      Ward
    </Button>
  );

  if (patient.error) {
    const missing = patient.error instanceof ApiFailure && patient.error.status === 404;
    return (
      <>
        {backLink}
        <EmptyState
          icon={UserX}
          title={missing ? "Patient not found" : "Couldn't load this patient"}
        >
          {missing ? "They may have been removed from the ward." : errorMessage(patient.error)}
        </EmptyState>
      </>
    );
  }

  const list = patients.data ?? [];
  const position = list.findIndex((entry) => entry.id === patientId);
  const previous = position > 0 ? list[position - 1] : undefined;
  const next = position >= 0 ? list[position + 1] : undefined;
  const person = patient.data;

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        {backLink}
        {list.length > 1 && position >= 0 && (
          <nav aria-label="Other patients" className="flex items-center gap-1">
            <Button
              data-variant="ghost"
              aria-label="Previous patient"
              disabled={!previous}
              render={
                <Link
                  to="/patients/$patientId"
                  params={{ patientId: previous?.id ?? patientId }}
                  search={search}
                />
              }
            >
              <ChevronLeft />
            </Button>
            <span className="text-xs text-ink-2 tabular-nums">
              {position + 1} of {list.length}
            </span>
            <Button
              data-variant="ghost"
              aria-label="Next patient"
              disabled={!next}
              render={
                <Link
                  to="/patients/$patientId"
                  params={{ patientId: next?.id ?? patientId }}
                  search={search}
                />
              }
            >
              <ChevronRight />
            </Button>
          </nav>
        )}
      </div>

      <header className="mb-6 flex flex-wrap items-start justify-between gap-4 card p-5">
        {person ? (
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-2xl font-bold tracking-tight">{fullName(person)}</h1>
              <StatusChip status={classifyReading(latest.data)} />
            </div>
            <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <div className="flex gap-1.5">
                <dt className="text-ink-2">Born</dt>
                <dd>
                  {dateOfBirthLabel(person.dateOfBirth)} ({ageInYears(person.dateOfBirth)}y)
                </dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="text-ink-2">Gender</dt>
                <dd>{capitalize(person.gender)}</dd>
              </div>
              {person.primaryCondition && (
                <div className="flex gap-1.5">
                  <dt className="text-ink-2">Condition</dt>
                  <dd>{person.primaryCondition}</dd>
                </div>
              )}
            </dl>
            {person.notes && <p className="mt-2 max-w-prose text-sm text-ink-2">{person.notes}</p>}
          </div>
        ) : (
          <div className="flex-1">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="mt-3 h-4 w-80 max-w-full" />
          </div>
        )}
        {person && (
          <div className="flex flex-wrap gap-2">
            <AccessCardDialog
              patientId={person.id}
              patientName={fullName(person)}
              canRegenerate={user.isAdmin}
              trigger={
                <>
                  <IdCard />
                  Access card
                </>
              }
            />
            <PatientFormDialog
              patient={person}
              trigger={
                <>
                  <Pencil />
                  Edit details
                </>
              }
            />
          </div>
        )}
      </header>

      <h2 className="sr-only">Vital signs</h2>
      <VitalsBoard
        patientId={patientId}
        audience="clinician"
        key={patientId}
        initial={search}
        onChange={(selection) => void navigate({ replace: true, search: selection })}
      />
    </>
  );
}
