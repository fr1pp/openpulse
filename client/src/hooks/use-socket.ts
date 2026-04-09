import { useEffect } from "react";

import { useAuth } from "@/hooks/use-auth";
import { socket } from "@/lib/socket";

/**
 * Manages socket lifecycle tied to authentication state.
 * Connect when authenticated, disconnect when not.
 * Call ONCE in the root/authenticated layout.
 */
export function useSocket() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      socket.connect();
    } else {
      socket.disconnect();
    }

    return () => {
      socket.disconnect();
    };
  }, [isAuthenticated]);

  // Proactively reconnect when the tab regains visibility or the network
  // comes back online, rather than waiting for the next reconnect backoff tick.
  useEffect(() => {
    if (!isAuthenticated) return;

    function reconnectIfNeeded() {
      if (!socket.connected) {
        socket.connect();
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        reconnectIfNeeded();
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("online", reconnectIfNeeded);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("online", reconnectIfNeeded);
    };
  }, [isAuthenticated]);
}
