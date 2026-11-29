import { classifyMeasure, MEASURE_INFO, MEASURES } from "@openpulse/shared";
import type { Status, VitalReading } from "@openpulse/shared";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { Page, PageHeader, Stack } from "@/components/ui/page.tsx";
import { StatusNote } from "@/components/vitals/status.tsx";
import { VitalsBoard } from "@/components/vitals/vitals-board.tsx";
import { validateBoardSearch } from "@/lib/board-search.ts";
import { capitalize } from "@/lib/format.ts";
import { latestQuery } from "@/lib/queries.ts";

export const Route = createFileRoute("/_patient/portal")({
  validateSearch: validateBoardSearch,
  head: () => ({ meta: [{ title: "Your readings · openpulse" }] }),
  component: PortalPage,
});

const names = new Intl.ListFormat(undefined, { type: "conjunction" });

// The four panels in one sentence, worst news first.
function summarise(latest: VitalReading | null | undefined): { status: Status; text: string } {
  if (!latest) return { status: "unknown", text: "Waiting for your first reading." };
  const named = (level: Status) => {
    const labels = MEASURES.filter((measure) => classifyMeasure(measure, latest) === level).map(
      (measure) => MEASURE_INFO[measure].plainLabel.toLowerCase(),
    );
    return { count: labels.length, list: capitalize(names.format(labels)) };
  };
  const critical = named("critical");
  if (critical.count > 0) {
    return {
      status: "critical",
      text: `${critical.list} ${critical.count === 1 ? "is" : "are"} outside the safe range. Tell your care team now.`,
    };
  }
  const concerning = named("concerning");
  if (concerning.count > 0) {
    return {
      status: "concerning",
      text: `${concerning.list} ${concerning.count === 1 ? "is" : "are"} a little outside the usual range. Your care team can see this too.`,
    };
  }
  return { status: "normal", text: "All four readings are in the usual range." };
}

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
  const latest = useQuery(latestQuery(user.id));
  const summary = summarise(latest.data);

  return (
    <Page>
      <PageHeader
        title={`${hello}, ${user.firstName}`}
        description="These are the readings your care team sees. If anything worries you, or a reading says to tell your care team, contact them. In an emergency call 999."
      />
      <Stack>
        {!latest.isPending && <StatusNote status={summary.status}>{summary.text}</StatusNote>}
        <VitalsBoard
          patientId={user.id}
          title="Your readings"
          audience="patient"
          initial={search}
          onChange={(next) => void navigate({ replace: true, search: next })}
        />
      </Stack>
    </Page>
  );
}
