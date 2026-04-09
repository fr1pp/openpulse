import { createFileRoute, redirect, Outlet } from "@tanstack/react-router";

import { TopNav } from "@/components/layout/TopNav";

export const Route = createFileRoute("/portal/_portal")({
  beforeLoad: ({ context, location }) => {
    if (!context.auth.isAuthenticated || context.auth.user?.role !== "patient") {
      throw redirect({
        to: "/patient-login",
        search: { redirect: location.href },
      });
    }
  },
  component: PortalLayout,
});

function PortalLayout() {
  return (
    <div className="min-h-screen bg-background">
      <TopNav showNavLinks={false} />
      <div className="pt-14">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
