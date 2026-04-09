import { useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";

import { socket } from "@/lib/socket";

export type ConnectionState = "connected" | "reconnecting" | "disconnected";

export interface ConnectionStatus {
  status: ConnectionState;
  reconnectAttempt: number;
  lastDataAt: Date | null;
  connectedAt: Date | null;
}

/**
 * Tracks Socket.io connection state for UI display.
 * On any (re)connect, invalidates active vitals queries to pull fresh data
 * rather than waiting up to 2 minutes for the next simulator tick.
 */
export function useConnectionStatus(): ConnectionStatus {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<ConnectionState>(
    socket.connected ? "connected" : "disconnected"
  );
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [lastDataAt, setLastDataAt] = useState<Date | null>(null);
  const [connectedAt, setConnectedAt] = useState<Date | null>(socket.connected ? new Date() : null);

  useEffect(() => {
    // Fires on every (re)connection — covers both initial connects and
    // manager-level reconnects so we don't need a separate "reconnect" handler.
    function onConnect() {
      setStatus("connected");
      setReconnectAttempt(0);
      setConnectedAt(new Date());
      // Invalidate only active latest + recent queries to trigger backfill.
      // History queries have 5min staleTime and will naturally refetch when accessed.
      // Using refetchType: 'active' ensures only queries with mounted observers refetch,
      // preventing a thundering herd of requests for patients the user isn't viewing.
      void queryClient.invalidateQueries({
        queryKey: ["vitals", "latest"],
        refetchType: "active",
      });
      void queryClient.invalidateQueries({
        queryKey: ["vitals", "recent"],
        refetchType: "active",
      });
    }

    function onDisconnect() {
      setStatus("disconnected");
    }

    function onConnectError() {
      setStatus("reconnecting");
    }

    function onReconnectAttempt(attempt: number) {
      setStatus("reconnecting");
      setReconnectAttempt(attempt);
    }

    function onData() {
      setLastDataAt(new Date());
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("vitals:update", onData);
    socket.on("vitals:batch", onData);
    socket.io.on("reconnect_attempt", onReconnectAttempt);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("vitals:update", onData);
      socket.off("vitals:batch", onData);
      socket.io.off("reconnect_attempt", onReconnectAttempt);
    };
  }, [queryClient]);

  return { status, reconnectAttempt, lastDataAt, connectedAt };
}
