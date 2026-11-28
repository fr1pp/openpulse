import type { LiveMessage } from "@openpulse/shared";

export type LiveStatus = "idle" | "connecting" | "live" | "reconnecting";

export interface LiveSnapshot {
  status: LiveStatus;
  attempt: number;
  // When the last message arrived, as epoch milliseconds.
  lastMessageAt: number | null;
}

interface LiveSocketOptions {
  url: string;
  onMessage: (message: LiveMessage) => void;
  // Runs on every successful connection. `reconnected` is false for the first one.
  onOpen?: (reconnected: boolean) => void;
  createSocket?: (url: string) => WebSocket;
  random?: () => number;
}

const BASE_DELAY = 1_000;
const MAX_DELAY = 30_000;

export class LiveSocket {
  private socket: WebSocket | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private wanted = false;
  private opened = false;
  private snapshot: LiveSnapshot = { status: "idle", attempt: 0, lastMessageAt: null };
  private readonly listeners = new Set<() => void>();
  private readonly options: LiveSocketOptions;

  constructor(options: LiveSocketOptions) {
    this.options = options;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): LiveSnapshot => this.snapshot;

  start(): void {
    if (this.wanted) return;
    this.wanted = true;
    this.connect();
  }

  stop(): void {
    this.wanted = false;
    this.opened = false;
    this.clearTimer();
    const socket = this.socket;
    this.socket = null;
    socket?.close();
    this.update({ status: "idle", attempt: 0 });
  }

  // Skips the backoff wait, for when the tab becomes visible or the network returns.
  wake(): void {
    if (!this.wanted || this.socket) return;
    this.clearTimer();
    this.connect();
  }

  private connect(): void {
    const socket = (this.options.createSocket ?? ((url) => new WebSocket(url)))(this.options.url);
    this.socket = socket;
    this.update({ status: this.opened ? "reconnecting" : "connecting" });

    socket.addEventListener("open", () => {
      if (this.socket !== socket) return;
      const reconnected = this.opened;
      this.opened = true;
      this.update({ status: "live", attempt: 0 });
      this.options.onOpen?.(reconnected);
    });

    socket.addEventListener("message", (event) => {
      if (this.socket !== socket || typeof event.data !== "string") return;
      let message: LiveMessage;
      try {
        // Trusted the same way as an API response: the server sends only LiveMessage.
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion
        message = JSON.parse(event.data) as LiveMessage;
      } catch {
        return;
      }
      this.update({ lastMessageAt: Date.now() });
      this.options.onMessage(message);
    });

    socket.addEventListener("close", () => {
      if (this.socket !== socket) return;
      this.socket = null;
      if (!this.wanted) return;
      const attempt = this.snapshot.attempt + 1;
      this.update({ status: "reconnecting", attempt });
      const jitter = 0.5 + (this.options.random ?? Math.random)();
      const delay = Math.min(MAX_DELAY, BASE_DELAY * 2 ** (attempt - 1)) * jitter;
      this.timer = setTimeout(() => {
        this.timer = null;
        this.connect();
      }, delay);
    });
  }

  private clearTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private update(change: Partial<LiveSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...change };
    for (const listener of this.listeners) listener();
  }
}
