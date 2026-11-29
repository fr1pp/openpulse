import { ACCESS_CODE_LENGTH, accessCodeSchema } from "@openpulse/shared";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { AccessCodeForm } from "@/components/auth/access-code-form.tsx";
import { AuthPage, DemoAccess } from "@/components/auth/auth-page.tsx";
import { currentUser, HOME, safeRedirect } from "@/lib/guards.ts";
import { usePatientSignIn } from "@/lib/queries.ts";

const DEMO_CODES = ["PS32", "MW38", "JO78"].map((code) => ({
  value: code,
  hint: "Use code",
  label: code,
  code: true,
}));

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

  return (
    <AuthPage
      eyebrow="Patient portal"
      title="See your readings"
      description="Your care team gave you a card with a 4-character code and a QR code. Use either one."
      error={signIn.error?.message}
      demo={
        <DemoAccess
          title="Demo patients"
          options={DEMO_CODES}
          disabled={signIn.isPending}
          onPick={(demo) => {
            setCode(demo);
            submit(demo);
          }}
        />
      }
      footer={
        <>
          Are you a clinician? <Link to="/login">Sign in here</Link>
        </>
      }
    >
      <AccessCodeForm
        code={code}
        pending={signIn.isPending}
        onCodeChange={setCode}
        onSubmit={submit}
      />
    </AuthPage>
  );
}
