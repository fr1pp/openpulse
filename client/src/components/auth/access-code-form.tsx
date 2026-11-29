import { ACCESS_CODE_LENGTH } from "@openpulse/shared";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { OTPInput, OTPInputGroup, OTPInputSlot } from "@ui-sdk/react/otp-input";
import { ScanLine } from "lucide-react";
import { lazy, Suspense, useState } from "react";

import { codeFromScan } from "@/lib/access-code.ts";

import { SubmitButton } from "../ui/actions.tsx";
import { Form } from "../ui/form.tsx";

const QrScanner = lazy(() => import("./qr-scanner.tsx"));

const SLOTS = Array.from({ length: ACCESS_CODE_LENGTH }, (_, index) => index);

interface AccessCodeFormProps {
  code: string;
  pending: boolean;
  onCodeChange: (code: string) => void;
  onSubmit: (code: string) => void;
}

export function AccessCodeForm({ code, pending, onCodeChange, onSubmit }: AccessCodeFormProps) {
  const [scanning, setScanning] = useState(false);

  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(code);
      }}
    >
      <Field>
        <FieldLabel>Access code</FieldLabel>
        <OTPInput
          name="code"
          maxLength={ACCESS_CODE_LENGTH}
          pattern="alphanumeric"
          autoComplete="off"
          required
          disabled={pending}
          value={code}
          onValueChange={(value) => onCodeChange(value.toUpperCase())}
          onValueCommit={(value) => onSubmit(value.toUpperCase())}
        >
          <OTPInputGroup className="grid w-full grid-cols-4 gap-3">
            {SLOTS.map((index) => (
              <OTPInputSlot
                key={index}
                index={index}
                className="h-16 w-full rounded-(--radius-control) border font-mono text-3xl font-bold uppercase"
              />
            ))}
          </OTPInputGroup>
        </OTPInput>
        <FieldDescription>Letters and numbers, in any case.</FieldDescription>
      </Field>

      <SubmitButton pending={pending} size="lg">
        View my readings
      </SubmitButton>

      <Dialog open={scanning} onOpenChange={setScanning} presentation="auto">
        <DialogTrigger data-size="lg">
          <ScanLine />
          Scan the QR code instead
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Scan your card</DialogTitle>
          <DialogDescription>
            Hold the QR code on your card in front of the camera.
          </DialogDescription>
          {scanning && (
            <Suspense fallback={<p className="py-10 text-center text-ink-2">Starting camera…</p>}>
              <QrScanner
                onScan={(text) => {
                  const scanned = codeFromScan(text);
                  if (!scanned) return false;
                  setScanning(false);
                  onCodeChange(scanned);
                  onSubmit(scanned);
                  return true;
                }}
              />
            </Suspense>
          )}
          <DialogClose>Enter the code by hand</DialogClose>
        </DialogContent>
      </Dialog>
    </Form>
  );
}
