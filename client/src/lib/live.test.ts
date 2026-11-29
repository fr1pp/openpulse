import { TREND_LENGTH } from "@openpulse/shared";
import type {
  ClinicalEvent,
  HistoryPoint,
  LiveMessage,
  VitalReading,
  WardEntry,
} from "@openpulse/shared";
import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { applyLiveMessage } from "./live-cache.ts";
import { LiveSocket } from "./live.ts";
import { keys } from "./queries.ts";

class FakeSocket extends EventTarget {
  closed = false;
  close() {
    this.closed = true;
    this.dispatchEvent(new Event("close"));
  }
  open() {
    this.dispatchEvent(new Event("open"));
  }
  receive(data: unknown) {
    this.dispatchEvent(new MessageEvent("message", { data }));
  }
}

function setup() {
  const sockets: FakeSocket[] = [];
  const messages: LiveMessage[] = [];
  const opens: boolean[] = [];
  const live = new LiveSocket({
    url: "ws://test/api/live",
    onMessage: (message) => messages.push(message),
    onOpen: (reconnected) => opens.push(reconnected),
    random: () => 0.5,
    createSocket: () => {
      const socket = new FakeSocket();
      sockets.push(socket);
      return socket as unknown as WebSocket;
    },
  });
  return { live, sockets, messages, opens };
}

describe("LiveSocket", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test("goes from connecting to live and passes messages on", () => {
    const { live, sockets, messages, opens } = setup();
    expect(live.getSnapshot().status).toBe("idle");

    live.start();
    expect(live.getSnapshot().status).toBe("connecting");

    sockets[0]!.open();
    expect(live.getSnapshot().status).toBe("live");
    expect(opens).toEqual([false]);

    sockets[0]!.receive(JSON.stringify({ type: "patients-changed" }));
    expect(messages).toEqual([{ type: "patients-changed" }]);
    expect(live.getSnapshot().lastMessageAt).not.toBeNull();
  });

  test("ignores text that isn't JSON", () => {
    const { live, sockets, messages } = setup();
    live.start();
    sockets[0]!.open();
    sockets[0]!.receive("not json");
    expect(messages).toEqual([]);
    expect(live.getSnapshot().status).toBe("live");
  });

  test("reconnects with a delay that doubles, and says so when it is back", () => {
    const { live, sockets, opens } = setup();
    live.start();
    sockets[0]!.open();

    sockets[0]!.close();
    expect(live.getSnapshot()).toMatchObject({ status: "reconnecting", attempt: 1 });
    vi.advanceTimersByTime(999);
    expect(sockets).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(sockets).toHaveLength(2);

    sockets[1]!.close();
    expect(live.getSnapshot().attempt).toBe(2);
    vi.advanceTimersByTime(1_999);
    expect(sockets).toHaveLength(2);
    vi.advanceTimersByTime(1);
    expect(sockets).toHaveLength(3);

    sockets[2]!.open();
    expect(live.getSnapshot()).toMatchObject({ status: "live", attempt: 0 });
    expect(opens).toEqual([false, true]);
  });

  test("never waits longer than the cap", () => {
    const { live, sockets } = setup();
    live.start();
    for (let attempt = 0; attempt < 12; attempt++) {
      sockets.at(-1)!.close();
      vi.advanceTimersByTime(30_000);
    }
    expect(sockets).toHaveLength(13);
  });

  test("wake reconnects straight away", () => {
    const { live, sockets } = setup();
    live.start();
    sockets[0]!.close();
    live.wake();
    expect(sockets).toHaveLength(2);
    vi.advanceTimersByTime(60_000);
    expect(sockets).toHaveLength(2);
  });

  test("wake does nothing while connected or stopped", () => {
    const { live, sockets } = setup();
    live.wake();
    expect(sockets).toHaveLength(0);
    live.start();
    live.wake();
    expect(sockets).toHaveLength(1);
  });

  test("stop closes the socket and stays closed", () => {
    const { live, sockets } = setup();
    live.start();
    sockets[0]!.open();
    live.stop();
    expect(sockets[0]!.closed).toBe(true);
    expect(live.getSnapshot().status).toBe("idle");
    vi.advanceTimersByTime(60_000);
    expect(sockets).toHaveLength(1);
  });

  test("tells subscribers about each change until they unsubscribe", () => {
    const { live, sockets } = setup();
    const listener = vi.fn();
    const unsubscribe = live.subscribe(listener);
    live.start();
    sockets[0]!.open();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    sockets[0]!.close();
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe("applyLiveMessage", () => {
  const reading = (patientId: number, heartRate: number, recordedAt: string): VitalReading => ({
    patientId,
    heartRate,
    bpSystolic: 120,
    bpDiastolic: 80,
    spo2: 97,
    temperature: 36.6,
    isAnomaly: false,
    recordedAt,
  });
  const event = (id: string): ClinicalEvent => ({
    id,
    type: "threshold_worsened",
    patientId: 1,
    patientName: "Priya Sharma",
    level: "critical",
    message: "SpO₂ 88% is critical",
    at: "2026-07-10T12:00:00Z",
  });

  test("a reading updates the ward, the latest value and every loaded chart", () => {
    const queryClient = new QueryClient();
    const now = new Date().toISOString();
    queryClient.setQueryData<WardEntry[]>(keys.ward, [
      { patientId: 1, latest: null, trend: [] },
      { patientId: 2, latest: null, trend: [] },
    ]);
    queryClient.setQueryData<HistoryPoint[]>(keys.history(1, "6h"), []);

    applyLiveMessage(queryClient, { type: "vitals", readings: [reading(1, 91, now)] });

    const ward = queryClient.getQueryData<WardEntry[]>(keys.ward)!;
    expect(ward[0]).toMatchObject({ latest: { heartRate: 91 }, trend: [{ heartRate: 91 }] });
    expect(ward[1]).toEqual({ patientId: 2, latest: null, trend: [] });
    expect(queryClient.getQueryData(keys.latest(1))).toMatchObject({ heartRate: 91 });
    expect(queryClient.getQueryData<HistoryPoint[]>(keys.history(1, "6h"))).toMatchObject([
      { count: 1, heartRate: { avg: 91 } },
    ]);
    expect(queryClient.getQueryData(keys.history(1, "1d"))).toBeUndefined();
  });

  test("the trend keeps only the most recent readings", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData<WardEntry[]>(keys.ward, [{ patientId: 1, latest: null, trend: [] }]);
    for (let minute = 0; minute < TREND_LENGTH + 10; minute++) {
      const at = new Date(Date.UTC(2026, 6, 10, 12, minute)).toISOString();
      applyLiveMessage(queryClient, { type: "vitals", readings: [reading(1, 60 + minute, at)] });
    }
    const trend = queryClient.getQueryData<WardEntry[]>(keys.ward)![0]!.trend;
    expect(trend).toHaveLength(TREND_LENGTH);
    expect(trend.at(-1)!.heartRate).toBe(60 + TREND_LENGTH + 9);
  });

  test("an event is added to a loaded feed, newest first, and capped", () => {
    const queryClient = new QueryClient();
    applyLiveMessage(queryClient, { type: "event", event: event("early") });
    expect(queryClient.getQueryData(keys.events)).toBeUndefined();

    queryClient.setQueryData(
      keys.events,
      Array.from({ length: 50 }, (_, index) => event(`old-${index}`)),
    );
    applyLiveMessage(queryClient, { type: "event", event: event("new") });
    const events = queryClient.getQueryData<ClinicalEvent[]>(keys.events)!;
    expect(events).toHaveLength(50);
    expect(events[0]!.id).toBe("new");
  });

  test("a patient change marks the lists for refetching", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(keys.patients, []);
    queryClient.setQueryData(keys.ward, []);
    applyLiveMessage(queryClient, { type: "patients-changed" });
    expect(queryClient.getQueryState(keys.patients)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(keys.ward)?.isInvalidated).toBe(true);
  });
});
