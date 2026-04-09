import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { UserPlus } from "lucide-react";
import { useState } from "react";

import { patientsQueryOptions } from "@/api/queries/patients";
import type { PatientListItem } from "@/api/queries/patients";
import { CodeRevealDialog } from "@/components/management/CodeRevealDialog";
import { CreatePatientDialog } from "@/components/management/CreatePatientDialog";
import { DeletePatientDialog } from "@/components/management/DeletePatientDialog";
import { EditPatientDialog } from "@/components/management/EditPatientDialog";
import { PatientTable } from "@/components/management/PatientTable";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminRole } from "@/hooks/use-admin-role";

export const Route = createFileRoute("/_auth/management")({
  component: ManagementPage,
});

function ManagementPage() {
  const { data: patients, isLoading } = useQuery(patientsQueryOptions);
  const isAdmin = useAdminRole();

  const [createOpen, setCreateOpen] = useState(false);
  const [editPatient, setEditPatient] = useState<PatientListItem | null>(null);
  const [deletePatient, setDeletePatient] = useState<PatientListItem | null>(null);
  const [revealData, setRevealData] = useState<{
    patientName: string;
    accessCode: string;
    qrCodeData: string;
  } | null>(null);

  return (
    <div className="space-y-8 pb-8">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Patient Management
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Manage patient records, access codes, and demographics
          </p>
        </div>
        {isAdmin && (
          <Button onClick={() => setCreateOpen(true)} className="shrink-0 self-start sm:self-auto">
            <UserPlus className="mr-2 h-4 w-4" />
            Add Patient
          </Button>
        )}
      </div>

      {/* Table area */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
        {isLoading ? (
          <div className="space-y-2.5 p-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 rounded-lg" />
            ))}
          </div>
        ) : (
          <PatientTable
            patients={patients ?? []}
            isAdmin={isAdmin}
            onEdit={(p) => setEditPatient(p)}
            onDelete={(p) => setDeletePatient(p)}
            renderName={(patient) => (
              <Link
                to="/dashboard/patient/$patientId"
                params={{ patientId: String(patient.id) }}
                className="font-medium underline-offset-4 transition-colors hover:text-primary hover:underline"
              >
                {patient.firstName} {patient.lastName}
              </Link>
            )}
          />
        )}
      </div>

      <CreatePatientDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(p) =>
          setRevealData({
            patientName: `${p.firstName} ${p.lastName}`,
            accessCode: p.accessCode,
            qrCodeData: p.qrCodeData,
          })
        }
      />
      <EditPatientDialog
        open={!!editPatient}
        onOpenChange={(open) => !open && setEditPatient(null)}
        patient={editPatient}
      />
      <DeletePatientDialog
        open={!!deletePatient}
        onOpenChange={(open) => !open && setDeletePatient(null)}
        patient={deletePatient}
      />
      <CodeRevealDialog
        open={!!revealData}
        onOpenChange={(open) => !open && setRevealData(null)}
        patientName={revealData?.patientName ?? ""}
        accessCode={revealData?.accessCode ?? ""}
        qrCodeData={revealData?.qrCodeData ?? ""}
      />
    </div>
  );
}
