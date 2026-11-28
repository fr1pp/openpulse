import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";
import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@ui-sdk/react/password-input";
import { LoaderCircle } from "lucide-react";
import type { SubmitEventHandler } from "react";

import { PublicHeader } from "@/components/app-shell.tsx";
import { ThemeMenu } from "@/components/menus.tsx";
import { ErrorNote } from "@/components/page.tsx";
import { currentUser, HOME, safeRedirect } from "@/lib/guards.ts";
import { useSignIn } from "@/lib/queries.ts";

const DEMO_PASSWORD = "password123";
const DEMO_ACCOUNTS = [
  { label: "Demo admin", email: "admin@openpulse.dev" },
  { label: "Demo clinician", email: "nurse@openpulse.dev" },
];

export const Route = createFileRoute("/login")({
  validateSearch: (search): { redirect?: string } =>
    typeof search.redirect === "string" ? { redirect: search.redirect } : {},
  beforeLoad: async ({ context, search }) => {
    const user = await currentUser(context.queryClient);
    if (user?.role === "clinician") {
      throw redirect({ href: safeRedirect(search.redirect, HOME.clinician) });
    }
  },
  head: () => ({ meta: [{ title: "Clinician sign-in · openpulse" }] }),
  component: LoginPage,
});

function LoginPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const signIn = useSignIn();

  const submit = (email: string, password: string) =>
    signIn.mutate(
      { email, password },
      { onSuccess: () => navigate({ href: safeRedirect(search.redirect, HOME.clinician) }) },
    );

  const onSubmit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = form.get("email");
    const password = form.get("password");
    if (typeof email === "string" && typeof password === "string") submit(email, password);
  };

  return (
    <div className="min-h-dvh">
      <PublicHeader>
        <ThemeMenu />
      </PublicHeader>
      <main className="mx-auto max-w-sm px-4 py-12 sm:py-20">
        <p className="eyebrow">Clinician access</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Sign in</h1>

        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5 card p-6">
          {signIn.error && <ErrorNote>{signIn.error.message}</ErrorNote>}
          <Field name="email">
            <FieldLabel>Email address</FieldLabel>
            <Input type="email" autoComplete="username" required />
            <FieldError match="valueMissing">Enter your email address.</FieldError>
            <FieldError match="typeMismatch">
              Enter an email address like name@example.com.
            </FieldError>
          </Field>
          <Field>
            <FieldLabel>Password</FieldLabel>
            <PasswordInput name="password" autoComplete="current-password" required>
              <PasswordInputControl />
              <PasswordInputToggle aria-label="Show password" />
            </PasswordInput>
            <FieldError match="valueMissing">Enter your password.</FieldError>
          </Field>
          <Button
            type="submit"
            data-variant="solid"
            data-size="lg"
            disabled={signIn.isPending}
            focusableWhenDisabled
          >
            {signIn.isPending && <LoaderCircle className="animate-spin" />}
            Sign in
          </Button>
        </form>

        <section
          aria-labelledby="demo-heading"
          className="mt-6 rounded-(--radius-card) border border-dashed border-edge p-4"
        >
          <h2 id="demo-heading" className="eyebrow">
            Demo accounts
          </h2>
          <div className="mt-3 flex flex-col gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <Button
                key={account.email}
                disabled={signIn.isPending}
                onClick={() => submit(account.email, DEMO_PASSWORD)}
                className="justify-between"
              >
                Use {account.label.toLowerCase()}
                <span className="font-mono text-xs font-normal text-ink-2">{account.email}</span>
              </Button>
            ))}
          </div>
        </section>

        <p className="mt-8 text-center text-sm text-ink-2">
          Are you a patient? <Link to="/portal/login">Use your access code</Link>
        </p>
      </main>
    </div>
  );
}
