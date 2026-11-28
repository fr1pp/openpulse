import { createFileRoute, Outlet } from "@tanstack/react-router";

import { AppShell } from "@/components/app-shell.tsx";
import { requireClinician } from "@/lib/guards.ts";

export const Route = createFileRoute("/_clinician")({
  beforeLoad: async ({ context, location }) => ({
    user: await requireClinician(context.queryClient, location.href),
  }),
  component: ClinicianLayout,
});

function ClinicianLayout() {
  const { user } = Route.useRouteContext();
  return (
    <AppShell user={user}>
      <Outlet />
    </AppShell>
  );
}
