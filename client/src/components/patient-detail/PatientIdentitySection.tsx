import { useQuery } from "@tanstack/react-query";
import { Copy, Pencil, Printer, RefreshCw } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { toast } from "sonner";

import { patientDetailQueryOptions } from "@/api/queries/patients";
import type { PatientListItem } from "@/api/queries/patients";
import { AccessCard } from "@/components/auth/AccessCard";
import { CodeRevealDialog } from "@/components/management/CodeRevealDialog";
import { RegenCodeDialog } from "@/components/management/RegenCodeDialog";
import { ChartZoneLegend } from "@/components/patient-detail/ChartZoneLegend";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminRole } from "@/hooks/use-admin-role";

interface PatientIdentitySectionProps {
  patient: PatientListItem | undefined;
  patientId: number;
  onEdit: () => void;
}

function formatDOB(dob: string): string {
  return new Date(dob).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <span className="text-sm leading-snug text-foreground/85">
      <span className="mr-1.5 font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
        {label}
      </span>
      {value}
    </span>
  );
}

export function PatientIdentitySection({
  patient,
  patientId,
  onEdit,
}: PatientIdentitySectionProps) {
  const isAdmin = useAdminRole();
  const { data: detail, isLoading: detailLoading } = useQuery(patientDetailQueryOptions(patientId));

  const [regenOpen, setRegenOpen] = useState(false);
  const [revealData, setRevealData] = useState<{
    accessCode: string;
    qrCodeData: string;
  } | null>(null);

  const qrUrl = detail?.qrCodeData ? `${window.location.origin}${detail.qrCodeData}` : "";

  const fullName = patient ? `${patient.firstName} ${patient.lastName}` : "";

  const handleCopy = () => {
    if (!detail) return;
    void navigator.clipboard.writeText(detail.accessCode);
    toast.success("Code copied");
  };

  return (
    <>
      <div
        className="overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border/50"
        role="region"
        aria-label="Patient identity and access"
      >
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto]">
          {/* ── Demographics ─────────────────────────────────────────── */}
          <div className="flex flex-col gap-3 px-6 pt-5 pb-4">
            <span className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase select-none">
              Patient Record
            </span>

            {/* Name + edit */}
            <div className="flex items-start gap-2">
              {patient ? (
                <h2 className="font-display text-[1.8rem] leading-tight font-bold tracking-tight text-foreground">
                  {patient.firstName} <span className="text-foreground">{patient.lastName}</span>
                </h2>
              ) : (
                <Skeleton className="h-9 w-56" />
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={onEdit}
                aria-label="Edit patient"
                className="mt-1 h-7 w-7 shrink-0 text-muted-foreground/35 hover:text-foreground"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Clinical metadata */}
            {patient ? (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                <MetaItem label="DOB" value={formatDOB(patient.dateOfBirth)} />
                <MetaItem label="Gender" value={capitalize(patient.gender)} />
                {patient.primaryCondition && (
                  <MetaItem label="Condition" value={patient.primaryCondition} />
                )}
              </div>
            ) : (
              <div className="flex gap-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-20" />
              </div>
            )}

            {/* Chart zone legend — anchored to bottom of the demographics zone */}
            <div className="mt-auto pt-1">
              <ChartZoneLegend />
            </div>
          </div>

          {/* ── Access Credential ─────────────────────────────────────── */}
          {/* Subtle dot-grid texture marks this zone as a secure document */}
          <div className="relative overflow-hidden border-t border-border/40 md:min-w-[260px] md:border-t-0 md:border-l">
            {/* Dot grid — security-paper texture at low opacity */}
            <div
              className="absolute inset-0 opacity-[0.35]"
              style={{
                backgroundImage: `radial-gradient(var(--border) 0.8px, transparent 0.8px)`,
                backgroundSize: "10px 10px",
                backgroundPosition: "5px 5px",
              }}
              aria-hidden="true"
            />

            <div className="relative flex flex-col gap-3 px-6 pt-5 pb-4">
              <span className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase select-none">
                Portal Access
              </span>

              {/* Code + QR side by side */}
              <div className="flex items-center gap-5">
                <div className="flex flex-col gap-1">
                  {detailLoading ? (
                    <Skeleton className="h-12 w-20" />
                  ) : (
                    <span
                      className="font-mono text-[2.625rem] leading-none font-bold tracking-[0.06em] text-foreground tabular-nums"
                      aria-label={`Access code: ${detail?.accessCode ?? ""}`}
                    >
                      {detail?.accessCode ?? "——"}
                    </span>
                  )}
                </div>

                {!detailLoading && qrUrl ? (
                  <div className="shrink-0 rounded-md bg-white p-1.5 ring-1 ring-border/30">
                    <QRCodeSVG
                      value={qrUrl}
                      size={68}
                      level="M"
                      title={`QR code for ${fullName}`}
                    />
                  </div>
                ) : detailLoading ? (
                  <Skeleton className="h-[80px] w-[80px] rounded-md" />
                ) : null}
              </div>

              {/* Actions */}
              <div className="-ml-2 flex items-center gap-0.5">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCopy}
                  disabled={!detail}
                  className="h-7 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Copy className="h-3 w-3" />
                  Copy
                </Button>
                <span className="text-xs text-border select-none">·</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => window.print()}
                  className="h-7 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Printer className="h-3 w-3" />
                  Print
                </Button>
                {isAdmin && (
                  <>
                    <span className="text-xs text-border select-none">·</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setRegenOpen(true)}
                      className="h-7 gap-1.5 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Regenerate
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hidden print card */}
      {detail && qrUrl && (
        <div className="hidden print:block">
          <AccessCard patientName={fullName} accessCode={detail.accessCode} qrUrl={qrUrl} />
        </div>
      )}

      <RegenCodeDialog
        open={regenOpen}
        onOpenChange={setRegenOpen}
        patientId={patientId}
        patientName={fullName}
        onRegenerated={(data) => setRevealData(data)}
      />

      <CodeRevealDialog
        open={!!revealData}
        onOpenChange={(open) => !open && setRevealData(null)}
        patientName={fullName}
        accessCode={revealData?.accessCode ?? ""}
        qrCodeData={revealData?.qrCodeData ?? ""}
      />
    </>
  );
}
