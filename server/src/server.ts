import { LIVE_PATH } from "@openpulse/shared";
import type { AuthUser } from "@openpulse/shared";
import type { Hono } from "hono";

import type { Auth } from "./auth.ts";
import { authorizeLive, topicFor, upgradeRequired } from "./live.ts";
import type { LiveHub } from "./live.ts";

// Every API body is a few hundred bytes; Bun's default would buffer 128 MB before the route runs.
const MAX_BODY_BYTES = 64 * 1024;

const liveWebSocket: Bun.WebSocketHandler<{ user: AuthUser }> = {
  open: (ws) => void ws.subscribe(topicFor(ws.data.user)),
};

/** Starts HTTP and the live WebSocket on one port. Port 0 picks a free one. */
export function startServer(options: { app: Hono; auth: Auth; hub: LiveHub; port: number }) {
  const { app, auth, hub } = options;
  const server = Bun.serve({
    port: options.port,
    maxRequestBodySize: MAX_BODY_BYTES,
    routes: {
      [LIVE_PATH]: async (request, bunServer) => {
        const user = await authorizeLive(request, auth);
        if (user instanceof Response) return user;
        if (bunServer.upgrade(request, { data: { user } })) return undefined;
        return upgradeRequired();
      },
    },
    fetch: (request, bunServer) => app.fetch(request, { server: bunServer }),
    websocket: liveWebSocket,
  });
  hub.attach(server);
  return server;
}
