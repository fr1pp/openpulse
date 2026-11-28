import { fullName, portalSignInPath } from "@openpulse/shared";
import type { PatientDetail } from "@openpulse/shared";
import { useQuery } from "@tanstack/react-query";
import { AlertDialogTrigger } from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { toast } from "@ui-sdk/react/toast";
import { Copy, Printer, RefreshCw } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

import { errorMessage } from "@/lib/api.ts";
import { cx } from "@/lib/format.ts";
import { patientQuery, useRegenerateAccessCode } from "@/lib/queries.ts";

import { PulseMark } from "./brand.tsx";
import { ConfirmAction } from "./confirm-action.tsx";
import { Skeleton } from "./page.tsx";
import { Tip } from "./tip.tsx";

const signInUrl = (accessCode: string) => `${location.origin}${portalSignInPath(accessCode)}`;

export function AccessCard({ patient }: { patient: PatientDetail }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-(--radius-card) border border-line bg-white p-6 text-center text-black">
      <p className="flex items-center gap-2 text-base font-bold">
        <PulseMark className="size-5" />
        openpulse
      </p>
      <p className="text-lg font-semibold">{fullName(patient)}</p>
      <QRCodeSVG
        value={signInUrl(patient.accessCode)}
        size={148}
        level="M"
        title={`QR code that signs ${fullName(patient)} in`}
      />
      <p>
        <span className="block text-[0.6875rem] font-semibold tracking-widest text-neutral-600 uppercase">
          Access code
        </span>
        <span data-agent-secret className="font-mono text-4xl font-bold tracking-[0.2em]">
          {patient.accessCode}
        </span>
      </p>
      <p className="max-w-56 text-xs text-neutral-600">
        Scan the code with your phone camera, or type the access code at the patient sign-in page.
      </p>
    </div>
  );
}

interface AccessCardDialogProps {
  patientId: number;
  patientName: string;
  canRegenerate: boolean;
  trigger?: ReactNode;
  triggerLabel?: string;
  triggerVariant?: "ghost";
  tip?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AccessCardDialog({
  patientId,
  patientName,
  canRegenerate,
  trigger,
  triggerLabel,
  triggerVariant,
  tip,
  open,
  onOpenChange,
}: AccessCardDialogProps) {
  const opener = trigger && (
    <DialogTrigger aria-label={triggerLabel} data-variant={triggerVariant}>
      {trigger}
    </DialogTrigger>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange} presentation="auto">
      {opener && tip ? <Tip label={tip}>{opener}</Tip> : opener}
      <DialogContent className="w-[min(24rem,calc(100vw-2rem))]">
        <DialogTitle>Access card for {patientName}</DialogTitle>
        <DialogDescription>
          {patientName.split(" ")[0]} signs in to the patient portal with this card.
        </DialogDescription>
        <AccessCardBody patientId={patientId} canRegenerate={canRegenerate} />
        <DialogClose data-variant="solid">Done</DialogClose>
      </DialogContent>
    </Dialog>
  );
}

function AccessCardBody({
  patientId,
  canRegenerate,
}: {
  patientId: number;
  canRegenerate: boolean;
}) {
  const { data: patient, error } = useQuery(patientQuery(patientId));
  const regenerate = useRegenerateAccessCode();

  if (error) return <p role="alert">{errorMessage(error)}</p>;
  if (!patient) return <Skeleton className="h-80" />;

  const name = fullName(patient);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(patient.accessCode);
      toast.success("Access code copied");
    } catch {
      toast.error("Couldn't copy the code", { description: "Copy it by hand instead." });
    }
  };

  return (
    <>
      <AccessCard patient={patient} />
      <div className={cx("grid gap-2", canRegenerate ? "grid-cols-3" : "grid-cols-2")}>
        <Button onClick={copy}>
          <Copy />
          Copy code
        </Button>
        <Button onClick={() => window.print()}>
          <Printer />
          Print card
        </Button>
        {canRegenerate && (
          <ConfirmAction
            trigger={
              <AlertDialogTrigger>
                <RefreshCw />
                New code
              </AlertDialogTrigger>
            }
            title={`Replace ${name}'s access code?`}
            description="The current code stops working straight away, and any printed card has to be reprinted."
            confirmLabel="Replace code"
            agentConfirm={`Replaces ${name}'s access code. Their current code and printed card stop working.`}
            onConfirm={async () => {
              try {
                await regenerate.mutateAsync(patient.id);
                toast.success(`New access code for ${name}`);
              } catch (cause) {
                toast.error("Couldn't replace the code", { description: errorMessage(cause) });
                throw cause;
              }
            }}
          />
        )}
      </div>
      {createPortal(
        <div className="print-card mx-auto mt-16 w-80">
          <AccessCard patient={patient} />
        </div>,
        document.body,
      )}
    </>
  );
}
