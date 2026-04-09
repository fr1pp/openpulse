import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";

import { NotFoundPage } from "@/components/NotFoundPage";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { AuthState } from "@/hooks/use-auth";
import { useSocket } from "@/hooks/use-socket";
import { useVitalsStream } from "@/hooks/use-vitals-stream";

export interface RouterContext {
  auth: AuthState;
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
  notFoundComponent: NotFoundPage,
});

/**
 * Side-effect component that manages socket lifecycle and vitals cache bridge.
 * Only rendered when user is authenticated. Returns null — no UI here.
 */
function SocketBridge() {
  useSocket();
  useVitalsStream();
  return null;
}

function RootComponent() {
  const { auth } = Route.useRouteContext();

  return (
    <TooltipProvider delayDuration={300}>
      <div className="min-h-screen bg-background text-foreground">
        {auth.isAuthenticated && <SocketBridge />}
        <Outlet />
        <Toaster />
      </div>
    </TooltipProvider>
  );
}
