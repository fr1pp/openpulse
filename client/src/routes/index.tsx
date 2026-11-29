import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { Colophon, ExampleWard, Features, Hero } from "@/components/landing/sections.tsx";
import { PublicFrame } from "@/components/shell/frame.tsx";
import { LinkButton } from "@/components/ui/actions.tsx";
import { Page } from "@/components/ui/page.tsx";
import { HOME } from "@/lib/guards.ts";
import { meQuery } from "@/lib/queries.ts";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "openpulse · Remote patient monitoring" }] }),
  component: LandingPage,
});

function LandingPage() {
  const { data: user } = useQuery(meQuery);
  const home = user ? HOME[user.role] : null;
  const patient = user?.role === "patient";

  return (
    <PublicFrame
      actions={
        home ? (
          <LinkButton to={home} variant="solid">
            {patient ? "My readings" : "Open the ward"}
          </LinkButton>
        ) : (
          <LinkButton to="/login">Sign in</LinkButton>
        )
      }
    >
      <Page>
        <Hero
          actions={
            home ? (
              <LinkButton to={home} variant="solid" size="lg">
                {patient ? "Go to my readings" : "Go to the ward"}
              </LinkButton>
            ) : (
              <>
                <LinkButton to="/login" variant="solid" size="lg">
                  Clinician sign in
                </LinkButton>
                <LinkButton to="/portal/login" size="lg">
                  Patient access
                </LinkButton>
              </>
            )
          }
        />
        <ExampleWard />
        <Features />
      </Page>
      <Colophon />
    </PublicFrame>
  );
}
