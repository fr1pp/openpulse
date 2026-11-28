import type { QueryClient } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";
import { createRootRouteWithContext, HeadContent, Outlet, useRouter } from "@tanstack/react-router";
import { OverlayHost } from "@ui-sdk/react/overlays";
import { Preferences } from "@ui-sdk/react/preferences";
import { useEffect, useRef } from "react";

import { NotFound } from "@/components/not-found.tsx";
import { useLiveConnection } from "@/lib/live-connection.ts";
import { meQuery } from "@/lib/queries.ts";
import { colorScheme } from "@/lib/theme.ts";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({ meta: [{ title: "openpulse" }] }),
  component: Root,
  notFoundComponent: NotFound,
});

function Root() {
  const router = useRouter();
  const { data: user } = useQuery(meQuery);
  const identity = user ? `${user.role}:${user.id}` : null;

  useLiveConnection(identity !== null);

  // Route guards read the signed-in user, so they run again whenever it changes.
  const seen = useRef(identity);
  useEffect(() => {
    if (seen.current === identity) return;
    seen.current = identity;
    void router.invalidate();
  }, [router, identity]);

  return (
    <Preferences preferences={[colorScheme]}>
      <HeadContent />
      <Outlet />
      <OverlayHost />
    </Preferences>
  );
}
