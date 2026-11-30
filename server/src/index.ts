import { createApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import { createClinicianStore } from "./db/clinicians.ts";
import { bunSql, openDatabase } from "./db/database.ts";
import { createPatientStore } from "./db/patients.ts";
import { seed } from "./db/seed.ts";
import { createVitalStore } from "./db/vitals.ts";
import { syncSimulator } from "./deps.ts";
import { createEventLog } from "./events.ts";
import { createLiveHub } from "./live.ts";
import { log } from "./log.ts";
import { startServer } from "./server.ts";
import { backfill } from "./simulator/backfill.ts";
import { SimulatorEngine } from "./simulator/engine.ts";
import { createStaticHandler } from "./static.ts";

const PRUNE_INTERVAL_MS = 6 * 60 * 60_000;

const config = loadConfig();
const db = openDatabase(config.dbPath);
const sql = bunSql(db);
const patients = createPatientStore(sql);
const clinicians = createClinicianStore(sql);
const vitals = createVitalStore(sql);
const events = createEventLog();
const hub = createLiveHub();

const seeded = seed({ clinicians, patients });
if (seeded.clinicians || seeded.patients) {
  log(`Seeded ${seeded.clinicians} clinicians and ${seeded.patients} patients`);
}

const historyMs = config.historyDays * 24 * 60 * 60_000;
const prune = () => {
  const removed = vitals.prune(Date.now() - historyMs);
  if (removed > 0) log(`Pruned ${removed} readings older than ${config.historyDays} days`);
};
prune();

const engine = new SimulatorEngine({
  onReadings(readings) {
    vitals.insertMany(readings);
    hub.vitals(readings);
  },
  onEvent(event) {
    events.add(event);
    hub.event(event);
  },
  onStatus: (status) => hub.simulator(status),
});

const roster = patients.list();
const startedAt = performance.now();
const filled = backfill(
  vitals,
  roster.map((patient) => patient.id),
  { now: Date.now(), historyDays: config.historyDays },
);
log(
  `Backfilled ${filled.inserted} readings for ${roster.length} patients in ${Math.round(performance.now() - startedAt)} ms`,
);
syncSimulator({ patients, engine }, filled.latent);

const { app, auth } = createApp({
  config,
  patients,
  clinicians,
  vitals,
  engine,
  events,
  hub,
  verifyPassword: (password, hash) => Bun.password.verify(password, hash),
  compress: true,
  serveClient: createStaticHandler(config.clientDist) ?? undefined,
});
const server = startServer({ app, auth, hub, port: config.port });
engine.start();
const pruneTimer = setInterval(prune, PRUNE_INTERVAL_MS);
log(`openpulse listening on http://localhost:${server.port}`);

function shutdown(): void {
  clearInterval(pruneTimer);
  engine.stop();
  void server.stop(true);
  db.close();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
