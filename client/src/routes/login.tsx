import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";

import { AuthPage, DemoAccess } from "@/components/auth/auth-page.tsx";
import { ClinicianForm } from "@/components/auth/clinician-form.tsx";
import { currentUser, HOME, safeRedirect } from "@/lib/guards.ts";
import { useSignIn } from "@/lib/queries.ts";

const DEMO_PASSWORD = "password123";
const DEMO_ACCOUNTS = [
  { value: "admin@openpulse.dev", hint: "Use demo", label: "Admin" },
  { value: "nurse@openpulse.dev", hint: "Use demo", label: "Clinician" },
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

  return (
    <AuthPage
      eyebrow="Clinician access"
      title="Sign in"
      error={signIn.error?.message}
      demo={
        <DemoAccess
          title="Demo accounts"
          options={DEMO_ACCOUNTS}
          disabled={signIn.isPending}
          onPick={(email) => submit(email, DEMO_PASSWORD)}
        />
      }
      footer={
        <>
          Are you a patient? <Link to="/portal/login">Use your access code</Link>
        </>
      }
    >
      <ClinicianForm pending={signIn.isPending} onSubmit={submit} />
    </AuthPage>
  );
}
