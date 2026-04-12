import { createFileRoute, redirect, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { z } from "zod/v4";

import { usePatientLogin } from "@/api/mutations/auth";
import { DemoAccountButton, DemoAccountsPanel } from "@/components/auth/DemoAccountsPanel";
import { PatientCodeInput } from "@/components/auth/PatientCodeInput";
import { QrScanner } from "@/components/auth/QrScanner";
import { Logo } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const patientLoginSearchSchema = z.object({
  code: z.string().optional().default(""),
  redirect: z.string().optional().default("/portal/vitals"),
});

export const Route = createFileRoute("/patient-login")({
  validateSearch: patientLoginSearchSchema,
  beforeLoad: ({ context, search }) => {
    if (context.auth.isAuthenticated && context.auth.user?.role === "patient") {
      throw redirect({ to: search.redirect || "/portal/vitals" });
    }
  },
  component: PatientLoginPage,
});

function PatientLoginPage() {
  const { code: initialCode, redirect: redirectTo } = Route.useSearch();
  const navigate = useNavigate();
  const patientLogin = usePatientLogin();

  const [code, setCode] = useState(initialCode || "");

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
    }
  }, [initialCode]);

  const [activeMethod, setActiveMethod] = useState<"code" | "scan">("code");
  const autoSubmitDone = useRef(false);

  const handleLogin = (codeToSubmit?: string) => {
    const submitCode = codeToSubmit || code;
    if (submitCode.length !== 4) return;

    patientLogin.mutate(
      { code: submitCode },
      {
        onSuccess: () => {
          void navigate({ to: redirectTo || "/portal/vitals" });
        },
      }
    );
  };

  // Auto-submit when code comes from URL search param
  useEffect(() => {
    if (initialCode && initialCode.length === 4 && !autoSubmitDone.current) {
      const timer = setTimeout(() => {
        autoSubmitDone.current = true;
        handleLogin(initialCode);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [initialCode]);

  const errorMessage = patientLogin.error
    ? patientLogin.error.message.toLowerCase().includes("invalid") ||
      patientLogin.error.message.toLowerCase().includes("access code") ||
      patientLogin.error.message.toLowerCase().includes("not found")
      ? "We didn't recognise that code. Please check the code on your card and try again."
      : "Something went wrong. Please try again."
    : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleLogin();
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <Logo size="lg" className="mb-12" />

      <div className="w-full max-w-2xl">
        <div className="mb-10 text-center">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
            Welcome
          </h1>
          <p className="mt-3 text-base text-muted-foreground">
            Use either option below to view your health information
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            aria-live="polite"
            className="mx-auto mb-6 max-w-md rounded-lg bg-destructive/10 px-4 py-3 text-center text-sm text-destructive"
          >
            {errorMessage}
          </div>
        )}

        {/* Two equal-prominence panels on desktop, stacked on mobile */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-8">
          {/* Panel 1: Enter Access Code */}
          <Card
            className={`cursor-pointer shadow-sm transition-all duration-200 hover:shadow-md ${
              activeMethod === "code" ? "shadow-md ring-2 ring-ring" : ""
            }`}
            onClick={() => setActiveMethod("code")}
            aria-pressed={activeMethod === "code"}
          >
            <CardContent className="flex flex-col items-center gap-6 p-8">
              <div className="text-center">
                <h2 className="font-display text-base font-semibold text-foreground">
                  Enter Access Code
                </h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Type the 4-character code from your card
                </p>
              </div>

              <form onSubmit={handleSubmit} className="flex w-full flex-col items-center gap-4">
                <PatientCodeInput
                  value={code}
                  onChange={setCode}
                  disabled={patientLogin.isPending || patientLogin.isSuccess || activeMethod !== "code"}
                  autoFocus={!initialCode && activeMethod === "code"}
                />

                <Button
                  type="submit"
                  disabled={code.length !== 4 || patientLogin.isPending || patientLogin.isSuccess || activeMethod !== "code"}
                  className="min-h-[48px] w-full text-base font-semibold"
                  onClick={(e) => {
                    if (activeMethod !== "code") {
                      e.preventDefault();
                      setActiveMethod("code");
                    }
                  }}
                >
                  {patientLogin.isPending || patientLogin.isSuccess ? (
                    <span className="flex items-center gap-2">
                      <svg
                        className="h-4 w-4 animate-spin"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                        />
                      </svg>
                      Checking code…
                    </span>
                  ) : (
                    "Log In"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Mobile "or" divider */}
          <div className="relative flex items-center md:hidden" aria-hidden="true">
            <div className="flex-1 border-t border-border" />
            <span className="mx-3 text-xs tracking-widest text-muted-foreground uppercase">or</span>
            <div className="flex-1 border-t border-border" />
          </div>

          {/* Panel 2: Scan QR Code */}
          <Card
            className={`cursor-pointer shadow-sm transition-all duration-200 hover:shadow-md ${
              activeMethod === "scan" ? "shadow-md ring-2 ring-ring" : ""
            }`}
            onClick={() => {
              if (activeMethod !== "scan") setActiveMethod("scan");
            }}
            aria-pressed={activeMethod === "scan"}
          >
            <CardContent className="flex flex-col items-center gap-6 p-8">
              <div className="text-center">
                <h2 className="font-display text-base font-semibold text-foreground">
                  Scan QR Code
                </h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Point your camera at the QR code on your card
                </p>
              </div>

              {activeMethod === "scan" ? (
                <QrScanner
                  onScan={(decodedText) => {
                    let scannedCode = "";
                    try {
                      const url = new URL(decodedText);
                      const urlCode = url.searchParams.get("code");
                      if (urlCode) {
                        scannedCode = urlCode.toUpperCase();
                      }
                    } catch {
                      // Not a URL — treat as raw code if 4 chars alphanumeric
                      const cleaned = decodedText.toUpperCase().replace(/[^A-Z0-9]/g, "");
                      if (cleaned.length === 4) {
                        scannedCode = cleaned;
                      }
                    }
                    if (scannedCode) {
                      setCode(scannedCode);
                      setActiveMethod("code");
                      handleLogin(scannedCode);
                    }
                  }}
                  onError={() => {
                    // QrScanner handles its own fallback UI
                  }}
                  onClose={() => setActiveMethod("code")}
                />
              ) : (
                <div className="flex w-full flex-col items-center gap-4" aria-hidden="true">
                  {/* Placeholder camera icon area */}
                  <div className="flex h-[160px] w-full max-w-[220px] items-center justify-center rounded-xl border border-dashed border-border bg-muted/30">
                    <div className="flex flex-col items-center gap-3 text-muted-foreground">
                      <svg
                        className="h-10 w-10 opacity-60"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3 7V5a2 2 0 0 1 2-2h2" />
                        <path d="M17 3h2a2 2 0 0 1 2 2v2" />
                        <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
                        <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
                        <rect width="10" height="10" x="7" y="7" rx="1" />
                      </svg>
                      <span className="text-xs tracking-wide">Tap to activate</span>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveMethod("scan");
                    }}
                    className="min-h-[48px] w-full text-base"
                    aria-label="Open camera to scan QR code"
                  >
                    Open Camera
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-10 text-center text-sm text-muted-foreground">
          Are you a clinician?{" "}
          <Link
            to="/login"
            className="font-medium text-foreground underline underline-offset-4 transition-opacity hover:opacity-70"
          >
            Log in here
          </Link>
        </div>

        <DemoAccountsPanel>
          <div className="flex flex-wrap justify-center gap-1.5">
            {(["PS32", "MW38", "JO78"] as const).map((demoCode) => (
              <DemoAccountButton
                key={demoCode}
                label={demoCode}
                onClick={() => handleLogin(demoCode)}
                disabled={patientLogin.isPending || patientLogin.isSuccess}
                compact
              />
            ))}
          </div>
        </DemoAccountsPanel>
      </div>
    </div>
  );
}
