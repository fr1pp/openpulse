import { createServer } from "node:http";

import cookieParser from "cookie-parser";
import cors from "cors";
import { eq } from "drizzle-orm";
import express from "express";

import { initDb, getDb } from "./db/connection.js";
import { patients, vitalReadings } from "./db/schema.js";
import { seed } from "./db/seed.js";
import { config } from "./lib/config.js";
import { log } from "./lib/logger.js";
import { authRouter } from "./routes/auth.js";
import { patientsRouter } from "./routes/patients.js";
import { simulatorRouter, setEngine, bufferEvent } from "./routes/simulator.js";
import { vitalsRouter } from "./routes/vitals.js";
import { backfillHistory } from "./simulator/backfill.js";
import { SimulatorEngine } from "./simulator/engine.js";
import { BatchPersister } from "./simulator/persistence.js";
import { startPruningSchedule } from "./simulator/pruning.js";
import { BatchEmitter } from "./socket/batch-emitter.js";
import { initSocketServer } from "./socket/index.js";
import { setCachedPatientIds } from "./socket/patient-cache.js";

const app = express();
const httpServer = createServer(app);

app.use(express.json());
app.use(
  cors({
    origin:
      process.env.NODE_ENV === "production" ? process.env.CLIENT_URL : "http://localhost:5173",
    credentials: true,
  })
);
app.use(cookieParser());

// Initialize database
initDb(config.dbPath);

// Auto-seed on startup (idempotent -- skips if data exists)
await seed();

// Routes
app.use("/api/auth", authRouter);
app.use("/api/vitals", vitalsRouter);
app.use("/api/patients", patientsRouter);
app.use("/api/simulator", simulatorRouter);

// Health check endpoint
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Initialize Socket.io (after all middleware and routes)
const io = initSocketServer(httpServer);

// === Simulator wiring: engine -> persistence + batch emitter -> Socket.io ===

// Create batch emitter (flushes to Socket.io rooms every 1s)
const batchEmitter = new BatchEmitter(io);

// Create batch persister (flushes inserts in a single transaction every 1s)
const batchPersister = new BatchPersister();

// Create simulator engine with callbacks
const engine = new SimulatorEngine(
  // onReading: enqueue for batched DB persist + Socket.io broadcast
  (reading) => {
    batchPersister.enqueue(reading);
    batchEmitter.enqueue(reading);
  },
  // onEvent: broadcast simulator events + buffer for hydration on refresh
  (event) => {
    bufferEvent(event);
    io.emit("simulator:event", event);
  }
);

// Wire engine to simulator API routes
setEngine(engine);

// Clear existing vitals and backfill 7 days of history for demo
const db = getDb();
db.delete(vitalReadings).run();

const activePatients = db.select().from(patients).where(eq(patients.isActive, true)).all();
const patientMeta = activePatients.map((p) => ({
  id: p.id,
  firstName: p.firstName,
  lastName: p.lastName,
}));
const initialValuesMap = backfillHistory(patientMeta);

// Start simulator with backfill terminal states for chart continuity
setCachedPatientIds(activePatients.map((p) => p.id));
engine.refreshPatients(patientMeta, initialValuesMap);
engine.start();
batchEmitter.start();
batchPersister.start();
log(`Simulator started: ${activePatients.length} patients, tick every 2m`);

// Start data pruning schedule (prune on startup + every 6 hours)
startPruningSchedule(6);

// Auto-detect new patients every 2 minutes (also refreshes socket patient cache)
setInterval(() => {
  const currentPatients = db.select().from(patients).where(eq(patients.isActive, true)).all();
  setCachedPatientIds(currentPatients.map((p) => p.id));
  engine.refreshPatients(
    currentPatients.map((p) => ({
      id: p.id,
      firstName: p.firstName,
      lastName: p.lastName,
    }))
  );
}, 120_000);

// Use httpServer.listen() instead of app.listen() so Socket.io can attach
httpServer.listen(config.port, () => {
  log(`Server running on http://localhost:${config.port}`);
});

export { io };
