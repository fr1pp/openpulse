import { useQuery } from "@tanstack/react-query";
import { Copy, KeyRound, Printer, RefreshCw } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { toast } from "sonner";

import { patientDetailQueryOptions } from "@/api/queries/patients";
import { AccessCard } from "@/components/auth/AccessCard";
import { CodeRevealDialog } from "@/components/management/CodeRevealDialog";
import { RegenCodeDialog } from "@/components/management/RegenCodeDialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminRole } from "@/hooks/use-admin-role";

interface AccessCodePanelProps {
  patientId: number;
  patientName: string;
}

export function AccessCodePanel({ patientId, patientName }: AccessCodePanelProps) {
  const isAdmin = useAdminRole();
  const { data: patient, isLoading } = useQuery(patientDetailQueryOptions(patientId));

  const [regenOpen, setRegenOpen] = useState(false);
  const [revealData, setRevealData] = useState<{
    accessCode: string;
    qrCodeData: string;
  } | null>(null);

  if (isLoading) {
    return (
      <div
        className="rounded-2xl border bg-card p-5 shadow-sm"
        role="region"
        aria-label="Patient access code"
        aria-busy="true"
      >
        <Skeleton className="mb-4 h-5 w-32" />
        <div className="flex items-center gap-6">
          <Skeleton className="h-16 w-32" />
          <Skeleton className="h-[96px] w-[96px]" />
        </div>
      </div>
    );
  }

  if (!patient) return null;

  const qrUrl = patient.qrCodeData ? `${window.location.origin}${patient.qrCodeData}` : "";

  const handleCopy = () => {
    void navigator.clipboard.writeText(patient.accessCode);
    toast.success("Code copied to clipboard");
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <div
        className="rounded-2xl border bg-card p-5 shadow-sm"
        role="region"
        aria-label="Patient access code"
      >
        <div className="mb-4 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-foreground">Access Code</h3>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {/* Code + QR grouped together as a unit */}
          <div className="flex min-w-0 flex-1 items-center gap-5">
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-xs text-muted-foreground">Patient code</span>
              <span
                className="font-mono text-3xl font-bold tracking-widest"
                aria-label={`Access code: ${patient.accessCode}`}
              >
                {patient.accessCode}
              </span>
            </div>

            {qrUrl && (
              <QRCodeSVG
                value={qrUrl}
                size={80}
                level="M"
                title={`QR code for patient ${patientName}`}
                className="shrink-0"
              />
            )}
          </div>

          {/* Action buttons — stacked on mobile, column on desktop */}
          <div className="flex flex-row flex-wrap gap-2 sm:shrink-0 sm:flex-col sm:items-stretch sm:gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="flex-1 sm:flex-none"
              aria-label="Copy access code to clipboard"
            >
              <Copy className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
              Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="flex-1 sm:flex-none"
              aria-label="Print access card"
            >
              <Printer className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
              Print
            </Button>
            {isAdmin && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRegenOpen(true)}
                className="flex-1 sm:flex-none"
                aria-label="Regenerate access code"
              >
                <RefreshCw className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
                Regenerate
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Hidden access card for print — becomes visible during print via print:block */}
      <div className="hidden print:block">
        <AccessCard patientName={patientName} accessCode={patient.accessCode} qrUrl={qrUrl} />
      </div>

      <RegenCodeDialog
        open={regenOpen}
        onOpenChange={setRegenOpen}
        patientId={patientId}
        patientName={patientName}
        onRegenerated={(data) => {
          setRevealData(data);
        }}
      />

      <CodeRevealDialog
        open={!!revealData}
        onOpenChange={(open) => !open && setRevealData(null)}
        patientName={patientName}
        accessCode={revealData?.accessCode ?? ""}
        qrCodeData={revealData?.qrCodeData ?? ""}
      />
    </>
  );
}
