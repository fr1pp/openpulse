import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { VitalsBoard } from "@/components/vitals-board.tsx";
import { validateBoardSearch } from "@/lib/board-search.ts";

export const Route = createFileRoute("/_patient/portal")({
  validateSearch: validateBoardSearch,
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

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">
        {hello}, {user.firstName}
      </h1>
      <p className="mt-2 mb-8 max-w-prose text-ink-2">
        These are the readings your care team sees. If anything worries you, or a reading says to
        tell your care team, contact them. In an emergency call 999.
      </p>
      <VitalsBoard
        patientId={user.id}
        audience="patient"
        initial={search}
        onChange={(next) => void navigate({ replace: true, search: next })}
      />
    </>
  );
}
