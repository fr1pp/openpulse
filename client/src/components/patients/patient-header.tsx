import { ageInYears, classifyReading, fullName } from "@openpulse/shared";
import type { PatientDetail, VitalReading } from "@openpulse/shared";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@ui-sdk/react/button";
import { ArrowLeft, ChevronLeft, ChevronRight, IdCard, Pencil } from "lucide-react";
import type { ReactNode } from "react";

import type { BoardSearch } from "@/lib/board-search.ts";
import { capitalize, dateOfBirthLabel } from "@/lib/format.ts";
import { patientsQuery } from "@/lib/queries.ts";

import { LinkButton } from "../ui/actions.tsx";
import { Skeleton } from "../ui/feedback.tsx";
import { Facts, PageHeader } from "../ui/page.tsx";
import { StatusChip } from "../vitals/status.tsx";
import { AccessCardDialog } from "./access-card.tsx";
import { PatientFormDialog } from "./patient-form-dialog.tsx";

export function BackToWard() {
  return (
    <LinkButton to="/dashboard" variant="link">
      <ArrowLeft className="me-1 inline size-3.5 align-[-2px]" />
      Ward
    </LinkButton>
  );
}

interface PatientHeaderProps {
  patientId: number;
  patient: PatientDetail | undefined;
  latest: VitalReading | null | undefined;
  search: BoardSearch;
  canRegenerate: boolean;
}

export function PatientHeader({
  patientId,
  patient,
  latest,
  search,
  canRegenerate,
}: PatientHeaderProps) {
  if (!patient) {
    return (
      <PageHeader
        eyebrow={<BackToWard />}
        title={<Skeleton className="h-8 w-56" />}
        description={<Skeleton className="h-5 w-80 max-w-full" />}
      />
    );
  }

  return (
    <PageHeader
      eyebrow={<BackToWard />}
      title={fullName(patient)}
      badge={<StatusChip status={classifyReading(latest)} />}
      description={
        <>
          <Facts
            items={[
              {
                term: "Born",
                detail: `${dateOfBirthLabel(patient.dateOfBirth)} (${ageInYears(patient.dateOfBirth)}y)`,
              },
              { term: "Gender", detail: capitalize(patient.gender) },
              ...(patient.primaryCondition
                ? [{ term: "Condition", detail: patient.primaryCondition }]
                : []),
            ]}
          />
          {patient.notes && <p className="mt-1 text-sm">{patient.notes}</p>}
        </>
      }
      actions={
        <>
          <PatientPager patientId={patientId} search={search} />
          <AccessCardDialog
            patientId={patient.id}
            patientName={fullName(patient)}
            canRegenerate={canRegenerate}
            trigger={
              <>
                <IdCard />
                Access card
              </>
            }
          />
          <PatientFormDialog
            patient={patient}
            trigger={
              <>
                <Pencil />
                Edit details
              </>
            }
          />
        </>
      }
    />
  );
}

// Steps through the patients in list order, keeping the range and view that are on screen.
function PatientPager({ patientId, search }: { patientId: number; search: BoardSearch }) {
  const { data: list = [] } = useQuery(patientsQuery);
  const position = list.findIndex((entry) => entry.id === patientId);
  if (list.length < 2 || position < 0) return null;

  const step = (label: string, target: number | undefined, icon: ReactNode) =>
    target === undefined ? (
      <Button data-variant="ghost" aria-label={label} disabled>
        {icon}
      </Button>
    ) : (
      <LinkButton
        to="/patients/$patientId"
        params={{ patientId: target }}
        search={search}
        variant="ghost"
        aria-label={label}
      >
        {icon}
      </LinkButton>
    );

  return (
    <nav aria-label="Other patients" className="flex items-center gap-1 sm:me-2">
      {step("Previous patient", list[position - 1]?.id, <ChevronLeft />)}
      <span className="text-xs text-ink-2 tabular-nums max-sm:sr-only">
        {position + 1} of {list.length}
      </span>
      {step("Next patient", list[position + 1]?.id, <ChevronRight />)}
    </nav>
  );
}
