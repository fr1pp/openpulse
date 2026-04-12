import { createFileRoute, redirect, Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod/v4";

import { useLogin } from "@/api/mutations/auth";
import { DemoAccountButton, DemoAccountsPanel } from "@/components/auth/DemoAccountsPanel";
import { LoginForm } from "@/components/auth/LoginForm";
import { Logo } from "@/components/layout/Logo";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

const loginSearchSchema = z.object({
  redirect: z.string().optional().default("/dashboard"),
});

export const Route = createFileRoute("/login")({
  validateSearch: loginSearchSchema,
  beforeLoad: ({ context, search }) => {
    if (context.auth.isAuthenticated && context.auth.user?.role === "clinician") {
      throw redirect({ to: search.redirect || "/dashboard" });
    }
  },
  component: LoginPage,
});

function LoginPage() {
  const { redirect: redirectTo } = Route.useSearch();
  const navigate = useNavigate();
  const login = useLogin();

  const handleSubmit = (email: string, password: string) => {
    login.mutate(
      { email, password },
      {
        onSuccess: () => {
          void navigate({ to: redirectTo || "/dashboard" });
        },
      }
    );
  };

  const errorMessage = login.error
    ? login.error.message.toLowerCase().includes("invalid") ||
      login.error.message.toLowerCase().includes("incorrect")
      ? "Incorrect email or password. Please try again."
      : "Something went wrong. Please try again."
    : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      {/* Subtle radial vignette to give the flat background depth */}
      <div
        className="pointer-events-none fixed inset-0"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 40%, transparent 40%, oklch(from var(--background) calc(l - 0.06) c h / 0.45) 100%)",
        }}
      />

      <div className="relative w-full max-w-sm">
        {/* Logo — generous space below keeps it clearly separated from the card */}
        <Logo size="lg" className="mb-10 justify-center" />

        <Card className="shadow-md ring-1 ring-border/50">
          <CardHeader className="px-7 pt-7 pb-5 text-center">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
              Sign in
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">Clinician access</p>
          </CardHeader>
          <CardContent className="px-7 pb-7">
            <LoginForm onSubmit={handleSubmit} isPending={login.isPending || login.isSuccess} error={errorMessage} />

            <div className="mt-8 text-center text-sm text-muted-foreground">
              Are you a patient?{" "}
              <Link
                to="/patient-login"
                className="font-medium text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Log in here
              </Link>
            </div>
          </CardContent>
        </Card>

        <DemoAccountsPanel>
          <div className="flex flex-col gap-1">
            <DemoAccountButton
              label="Admin"
              detail="admin@openpulse.dev"
              onClick={() => handleSubmit("admin@openpulse.dev", "password123")}
              disabled={login.isPending || login.isSuccess}
            />
            <DemoAccountButton
              label="Clinician"
              detail="nurse@openpulse.dev"
              onClick={() => handleSubmit("nurse@openpulse.dev", "password123")}
              disabled={login.isPending || login.isSuccess}
            />
          </div>
        </DemoAccountsPanel>
      </div>
    </main>
  );
}
