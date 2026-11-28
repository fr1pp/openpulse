import { LIVE_PATH } from "@openpulse/shared";
import { useEffect, useSyncExternalStore } from "react";

import { applyLiveMessage, refreshAfterReconnect } from "./live-cache.ts";
import { LiveSocket } from "./live.ts";
import { queryClient } from "./query-client.ts";

const liveUrl = () =>
  `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}${LIVE_PATH}`;

let socket: LiveSocket | null = null;

function liveSocket(): LiveSocket {
  socket ??= new LiveSocket({
    url: liveUrl(),
    onMessage: (message) => applyLiveMessage(queryClient, message),
    onOpen: (reconnected) => {
      if (reconnected) refreshAfterReconnect(queryClient);
    },
  });
  return socket;
}

/** Keeps the live socket open while someone is signed in. Call once, near the root. */
export function useLiveConnection(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    const live = liveSocket();
    live.start();
    const wake = () => {
      if (document.visibilityState === "visible") live.wake();
    };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => {
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
      live.stop();
    };
  }, [enabled]);
}

export function useLiveStatus() {
  const live = liveSocket();
  return useSyncExternalStore(live.subscribe, live.getSnapshot);
}
