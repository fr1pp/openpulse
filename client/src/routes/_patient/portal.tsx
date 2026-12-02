import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { PortalReadings } from "@/components/portal/portal-readings.tsx";
import { PortalVerdict } from "@/components/portal/portal-verdict.tsx";
import { Page, PageHeader, Stack } from "@/components/ui/page.tsx";
import { validateRangeSearch } from "@/lib/board-search.ts";
import { usePatientStory } from "@/lib/use-story.ts";

export const Route = createFileRoute("/_patient/portal")({
  validateSearch: validateRangeSearch,
  head: () => ({ meta: [{ title: "Your readings · openpulse" }] }),
  component: PortalPage,
});

function greeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function PortalPage() {
  const { user } = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [hello] = useState(() => greeting(new Date().getHours()));
  const story = usePatientStory(user.id);

  return (
    <Page width="reading">
      <PageHeader title={`${hello}, ${user.firstName}`} />
      <Stack gap="loose">
        <PortalVerdict story={story} />
        <PortalReadings
          patientId={user.id}
          story={story}
          initial={search}
          onChange={(next) => void navigate({ replace: true, resetScroll: false, search: next })}
        />
      </Stack>
    </Page>
  );
}
