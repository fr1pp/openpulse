import { LIVE_PATH } from "@openpulse/shared";
import type { Hono } from "hono";

import { SESSION_COOKIE } from "./auth.ts";
import type { Auth } from "./auth.ts";
import { sameHost } from "./http.ts";
import { liveWebSocket } from "./live.ts";
import type { LiveHub } from "./live.ts";

// Every API body is a few hundred bytes; Bun's default would buffer 128 MB before the route runs.
const MAX_BODY_BYTES = 64 * 1024;

/** Starts HTTP and the live WebSocket on one port. Port 0 picks a free one. */
export function startServer(options: { app: Hono; auth: Auth; hub: LiveHub; port: number }) {
  const { app, auth, hub } = options;
  const server = Bun.serve({
    port: options.port,
    maxRequestBodySize: MAX_BODY_BYTES,
    routes: {
      [LIVE_PATH]: async (request, bunServer) => {
        // Browsers don't apply the same-origin policy to WebSocket handshakes, so it is checked here.
        const origin = request.headers.get("origin");
        if (origin !== null && !sameHost(origin, request.url)) {
          return Response.json({ error: "You don't have access to that" }, { status: 403 });
        }
        const user = await auth.userFromToken(request.cookies.get(SESSION_COOKIE) ?? undefined);
        if (!user) return Response.json({ error: "Sign in to continue" }, { status: 401 });
        if (bunServer.upgrade(request, { data: { user } })) return undefined;
        return Response.json({ error: "Expected a WebSocket upgrade" }, { status: 426 });
      },
    },
    fetch: (request, bunServer) => app.fetch(request, { server: bunServer }),
    websocket: liveWebSocket,
  });
  hub.attach(server);
  return server;
}
