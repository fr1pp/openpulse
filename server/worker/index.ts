import { LIVE_PATH, SPEED_MIN } from "@openpulse/shared";
import type { ClinicalEvent } from "@openpulse/shared";
import { compare } from "bcryptjs";
import { DurableObject } from "cloudflare:workers";

import { createApp } from "../src/app.ts";
import { createClinicianStore } from "../src/db/clinicians.ts";
import { createPatientStore } from "../src/db/patients.ts";
import { seed } from "../src/db/seed.ts";
import { TABLES } from "../src/db/sql.ts";
import type { Sql } from "../src/db/sql.ts";
import { createVitalStore } from "../src/db/vitals.ts";
import { syncSimulator } from "../src/deps.ts";
import { createEventLog } from "../src/events.ts";
import {
  authorizeLive,
  createLiveHub,
  topicFor,
  upgradeRequired,
  WARD_TOPIC,
} from "../src/live.ts";
import { log } from "../src/log.ts";
import { backfill } from "../src/simulator/backfill.ts";
import { SimulatorEngine } from "../src/simulator/engine.ts";
import type { EngineSnapshot } from "../src/simulator/engine.ts";

interface Env {
  JWT_SECRET: string;
  WARD: DurableObjectNamespace<Ward>;
}

const HISTORY_DAYS = 7;
// A week of history is about 90,000 row writes with the index, most of the Workers Free
// plan's 100,000 a day. Three days leaves room for the day's readings; the rest accrues.
const SEED_HISTORY_DAYS = 3;
const PRUNE_INTERVAL_MS = 6 * 60 * 60_000;
const MAX_BODY_BYTES = 64 * 1024;

const ENGINE_KEY = "engine";
const EVENTS_KEY = "events";
const PRUNED_AT_KEY = "prunedAt";

function durableSql(storage: DurableObjectStorage): Sql {
  return {
    all: (query, ...params) => storage.sql.exec(query, ...params).toArray(),
    get: (query, ...params) => storage.sql.exec(query, ...params).toArray()[0] ?? null,
    run(query, ...params) {
      storage.sql.exec(query, ...params);
      return storage.sql.exec<{ changed: number }>("SELECT changes() AS changed").one().changed;
    },
    transaction: (work) => storage.transactionSync(work),
  };
}

/**
 * The whole ward: its database, its simulator and its live sockets. The simulator's memory is
 * saved after every change because an idle Durable Object is evicted and built again on demand.
 */
export class Ward extends DurableObject<Env> {
  private readonly app;
  private readonly auth;
  private readonly engine;
  private readonly vitals;
  private savedEngine = "";

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    if (!env.JWT_SECRET) throw new Error("JWT_SECRET is not set");
    const { storage } = ctx;

    storage.sql.exec(TABLES);
    const sql = durableSql(storage);
    const patients = createPatientStore(sql);
    const clinicians = createClinicianStore(sql);
    const vitals = createVitalStore(sql);
    seed({ clinicians, patients });

    const events = createEventLog(undefined, storage.kv.get<ClinicalEvent[]>(EVENTS_KEY));
    const hub = createLiveHub();
    hub.attach({
      publish(topic, data) {
        for (const socket of ctx.getWebSockets(topic)) {
          try {
            socket.send(data);
          } catch {
            // The socket closed between being listed and being written to.
          }
        }
      },
    });

    const engine = new SimulatorEngine({
      onReadings(readings) {
        vitals.insertMany(readings);
        hub.vitals(readings);
      },
      onEvent(event) {
        events.add(event);
        storage.kv.put(EVENTS_KEY, events.list());
        hub.event(event);
      },
      onStatus: (status) => hub.simulator(status),
      // Timers don't outlive an eviction: an alarm drives the ticks instead.
      setTimer: () => () => {},
    });

    const saved = storage.kv.get<EngineSnapshot>(ENGINE_KEY);
    if (saved) {
      syncSimulator({ patients, engine });
      engine.restore(saved);
      if (saved.running) engine.start();
      this.savedEngine = JSON.stringify(saved);
    } else {
      const roster = patients.list().map((patient) => patient.id);
      const filled = backfill(vitals, roster, { now: Date.now(), historyDays: SEED_HISTORY_DAYS });
      log(`Backfilled ${filled.inserted} readings for ${roster.length} patients`);
      syncSimulator({ patients, engine }, filled.latent);
      engine.start();
    }

    const { app, auth } = createApp({
      config: { jwtSecret: env.JWT_SECRET, production: true },
      patients,
      clinicians,
      vitals,
      engine,
      events,
      hub,
      verifyPassword: compare,
    });
    this.app = app;
    this.auth = auth;
    this.engine = engine;
    this.vitals = vitals;

    this.saveEngine();
    void ctx.blockConcurrencyWhile(() => this.scheduleTick());
  }

  override async fetch(request: Request): Promise<Response> {
    if (new URL(request.url).pathname === LIVE_PATH) return this.openLive(request);
    const response = await this.app.fetch(request);
    if (request.method !== "GET") {
      this.saveEngine();
      await this.scheduleTick();
    }
    return response;
  }

  override async alarm(): Promise<void> {
    const { running, speed } = this.engine.status();
    if (!running) return;
    // A fast-forwarded ward nobody is watching would spend the day's storage writes on its own.
    if (speed > SPEED_MIN && this.ctx.getWebSockets(WARD_TOPIC).length === 0) {
      this.engine.setSpeed(SPEED_MIN);
    }
    this.engine.tick();
    this.prune();
    this.saveEngine();
    await this.scheduleTick();
  }

  override webSocketClose(socket: WebSocket): void {
    // Answers the client's Close frame; left unanswered, the client reports an abnormal closure.
    socket.close();
  }

  private async openLive(request: Request): Promise<Response> {
    const user = await authorizeLive(request, this.auth);
    if (user instanceof Response) return user;
    if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") return upgradeRequired();
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1], [topicFor(user)]);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  private saveEngine(): void {
    const snapshot = this.engine.snapshot();
    const serialised = JSON.stringify(snapshot);
    if (serialised === this.savedEngine) return;
    this.ctx.storage.kv.put(ENGINE_KEY, snapshot);
    this.savedEngine = serialised;
  }

  /** Keeps one alarm a tick away while the simulator runs, and none while it is paused. */
  private async scheduleTick(): Promise<void> {
    const { storage } = this.ctx;
    const { running, tickSeconds } = this.engine.status();
    const pending = await storage.getAlarm();
    if (!running) {
      if (pending !== null) await storage.deleteAlarm();
      return;
    }
    const due = Date.now() + tickSeconds * 1000;
    if (pending === null || pending > due) await storage.setAlarm(due);
  }

  private prune(): void {
    const { kv } = this.ctx.storage;
    const now = Date.now();
    if (now - (kv.get<number>(PRUNED_AT_KEY) ?? 0) < PRUNE_INTERVAL_MS) return;
    const removed = this.vitals.prune(now - HISTORY_DAYS * 24 * 60 * 60_000);
    kv.put(PRUNED_AT_KEY, now);
    if (removed > 0) log(`Pruned ${removed} readings older than ${HISTORY_DAYS} days`);
  }
}

export default {
  async fetch(request, env) {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
      return Response.json({ error: "That request is too large" }, { status: 413 });
    }
    const headers = new Headers(request.headers);
    // Cloudflare appends the caller's address to whatever X-Forwarded-For the caller sent,
    // so the sign-in limiter is given the address Cloudflare itself saw.
    const address = headers.get("cf-connecting-ip");
    if (address) headers.set("x-forwarded-for", address);
    else headers.delete("x-forwarded-for");
    return env.WARD.getByName("ward").fetch(new Request(request, { headers }));
  },
} satisfies ExportedHandler<Env>;
