import type { Hono } from "hono";

import type { Auth } from "./auth.ts";
import { isLiveRequest, liveWebSocket } from "./live.ts";
import type { LiveHub, LiveSocketData } from "./live.ts";

/** Starts HTTP and the live WebSocket on one port. Port 0 picks a free one. */
export function startServer(options: {
  app: Hono;
  auth: Auth;
  hub: LiveHub;
  port: number;
}): Bun.Server<LiveSocketData> {
  const { app, auth, hub } = options;
  const server = Bun.serve<LiveSocketData>({
    port: options.port,
    async fetch(request, bunServer) {
      if (isLiveRequest(request)) {
        const user = await auth.userFromRequest(request);
        if (!user) return Response.json({ error: "Sign in to continue" }, { status: 401 });
        if (bunServer.upgrade(request, { data: { user } })) return undefined;
        return Response.json({ error: "Expected a WebSocket upgrade" }, { status: 426 });
      }
      return app.fetch(request, { server: bunServer });
    },
    websocket: liveWebSocket,
  });
  hub.attach(server);
  return server;
}
