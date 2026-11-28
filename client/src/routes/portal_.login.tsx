import { ACCESS_CODE_LENGTH, accessCodeSchema } from "@openpulse/shared";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";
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
import { LoaderCircle, ScanLine } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { SubmitEventHandler } from "react";

import { PublicHeader } from "@/components/app-shell.tsx";
import { ThemeMenu } from "@/components/menus.tsx";
import { ErrorNote } from "@/components/page.tsx";
import { codeFromScan } from "@/lib/access-code.ts";
import { currentUser, HOME, safeRedirect } from "@/lib/guards.ts";
import { usePatientSignIn } from "@/lib/queries.ts";

const QrScanner = lazy(() => import("@/components/qr-scanner.tsx"));

const DEMO_CODES = ["PS32", "MW38", "JO78"];
const SLOTS = Array.from({ length: ACCESS_CODE_LENGTH }, (_, index) => index);

export const Route = createFileRoute("/portal_/login")({
  validateSearch: (search): { code?: string; redirect?: string } => ({
    ...(typeof search.code === "string" && { code: search.code }),
    ...(typeof search.redirect === "string" && { redirect: search.redirect }),
  }),
  beforeLoad: async ({ context, search }) => {
    const user = await currentUser(context.queryClient);
    if (user?.role === "patient") {
      throw redirect({ href: safeRedirect(search.redirect, HOME.patient) });
    }
  },
  head: () => ({ meta: [{ title: "Patient sign-in · openpulse" }] }),
  component: PortalLoginPage,
});

function PortalLoginPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const signIn = usePatientSignIn();
  const linked = accessCodeSchema.safeParse(search.code ?? "");
  const [code, setCode] = useState(linked.success ? linked.data : "");
  const [scanning, setScanning] = useState(false);
  const autoSubmitted = useRef(false);

  const submit = (value: string) => {
    if (value.length !== ACCESS_CODE_LENGTH || signIn.isPending) return;
    signIn.mutate(value, {
      onSuccess: () => navigate({ href: safeRedirect(search.redirect, HOME.patient) }),
    });
  };

  // A code arriving in the link, from a scanned card, signs in without another press.
  useEffect(() => {
    if (linked.success && !autoSubmitted.current) {
      autoSubmitted.current = true;
      submit(linked.data);
    }
  });

  const onSubmit: SubmitEventHandler = (event) => {
    event.preventDefault();
    submit(code);
  };

  return (
    <div className="min-h-dvh">
      <PublicHeader>
        <ThemeMenu />
      </PublicHeader>
      <main className="mx-auto max-w-md px-4 py-12 sm:py-20">
        <p className="eyebrow">Patient portal</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">See your readings</h1>
        <p className="mt-3 text-ink-2">
          Your care team gave you a card with a 4-character code and a QR code. Use either one.
        </p>

        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5 card p-6">
          {signIn.error && <ErrorNote>{signIn.error.message}</ErrorNote>}
          <Field>
            <FieldLabel>Access code</FieldLabel>
            <OTPInput
              name="code"
              maxLength={ACCESS_CODE_LENGTH}
              pattern="alphanumeric"
              autoComplete="off"
              required
              disabled={signIn.isPending}
              value={code}
              onValueChange={(value) => setCode(value.toUpperCase())}
              onValueCommit={(value) => submit(value.toUpperCase())}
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

          <Button
            type="submit"
            data-variant="solid"
            data-size="lg"
            disabled={signIn.isPending}
            focusableWhenDisabled
          >
            {signIn.isPending && <LoaderCircle className="animate-spin" />}
            View my readings
          </Button>

          <Dialog open={scanning} onOpenChange={setScanning} presentation="auto">
            <DialogTrigger data-size="lg">
              <ScanLine />
              Scan the QR code instead
            </DialogTrigger>
            <DialogContent className="w-[min(26rem,calc(100vw-2rem))]">
              <DialogTitle>Scan your card</DialogTitle>
              <DialogDescription>
                Hold the QR code on your card in front of the camera.
              </DialogDescription>
              {scanning && (
                <Suspense
                  fallback={<p className="py-10 text-center text-ink-2">Starting camera…</p>}
                >
                  <QrScanner
                    onScan={(text) => {
                      const scanned = codeFromScan(text);
                      if (!scanned) return false;
                      setScanning(false);
                      setCode(scanned);
                      submit(scanned);
                      return true;
                    }}
                  />
                </Suspense>
              )}
              <DialogClose>Enter the code by hand</DialogClose>
            </DialogContent>
          </Dialog>
        </form>

        <section
          aria-labelledby="demo-heading"
          className="mt-6 rounded-(--radius-card) border border-dashed border-edge p-4"
        >
          <h2 id="demo-heading" className="eyebrow">
            Demo patients
          </h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {DEMO_CODES.map((demo) => (
              <Button
                key={demo}
                disabled={signIn.isPending}
                onClick={() => {
                  setCode(demo);
                  submit(demo);
                }}
                className="h-auto flex-col gap-0 py-2"
              >
                <span className="text-xs font-normal text-ink-2">Use code</span>
                <span className="font-mono text-base font-bold tracking-widest">{demo}</span>
              </Button>
            ))}
          </div>
        </section>

        <p className="mt-8 text-center text-sm text-ink-2">
          Are you a clinician? <Link to="/login">Sign in here</Link>
        </p>
      </main>
    </div>
  );
}
