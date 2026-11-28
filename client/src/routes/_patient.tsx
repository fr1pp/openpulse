import { createFileRoute, Outlet } from "@tanstack/react-router";

import { PublicHeader } from "@/components/app-shell.tsx";
import { ConnectionBadge } from "@/components/connection-badge.tsx";
import { ThemeMenu, UserMenu } from "@/components/menus.tsx";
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
    <div className="min-h-dvh">
      <PublicHeader>
        <ConnectionBadge className="mr-2" />
        <ThemeMenu />
        <UserMenu user={user} />
      </PublicHeader>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <Outlet />
      </main>
    </div>
  );
}
