import { createFileRoute, Outlet } from "@tanstack/react-router";

import { PatientFrame } from "@/components/shell/frame.tsx";
import { requirePatient } from "@/lib/guards.ts";

export const Route = createFileRoute("/_patient")({
  beforeLoad: async ({ context, location }) => ({
    user: await requirePatient(context.queryClient, location.href),
  }),
  component: PatientLayout,
});

function PatientLayout() {
  const { user } = Route.useRouteContext();
  return (
    <PatientFrame user={user}>
      <Outlet />
    </PatientFrame>
  );
}
