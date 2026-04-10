# @openpulse/server

Express 5 backend providing a REST API for patient and vital sign data, JWT-based role authentication (clinician/patient), Socket.io real-time vital sign broadcasting, and an Ornstein-Uhlenbeck (OU) mean-reverting stochastic simulation engine that generates clinically coherent vital signs.

## Source Structure

```
src/
├── db/              Drizzle ORM schema (SQLite), seed script with 7-day history backfill
├── lib/             Shared server utilities
├── middleware/       JWT auth verification, role-based access control
├── routes/          REST endpoints (auth, patients, vitals, simulator control)
├── simulator/
│   ├── engine.ts    OU process tick loop with per-patient state
│   ├── baselines.ts Clinically derived per-patient baseline parameters
│   ├── scenarios.ts Clinical event scenarios (bradycardia, fever, desaturation, hypertensive crisis)
│   ├── correlations.ts Cross-vital correlation logic
│   ├── backfill.ts  Retroactive 7-day history generation using the OU process
│   └── ...          Clock, generators, persistence, pruning
└── socket/          Socket.io room-based event handlers and broadcasting
```

## Key Architectural Decisions

- **Ornstein-Uhlenbeck process** for vital sign simulation - produces mean-reverting time series with realistic variance and cross-vital correlations (e.g., heart rate and blood pressure co-movement)
- **Room-based WebSocket architecture** - clients subscribe to per-patient rooms, receiving only relevant data
- **Server-side temporal aggregation** - historical queries use SQLite `strftime` bucketing (avg/min/max over 1m to 2h windows), reducing data transfer for longer ranges
- **Drizzle ORM + SQLite** - type-safe schema with zero-config embedded database suited to prototype portability

## Database Setup

```bash
pnpm db:push         # Push Drizzle schema to SQLite (creates tables)
pnpm db:seed         # Seed 9 patients with baselines and 7-day simulated history
```

## Development

```bash
pnpm dev:server      # Runs schema push then starts tsx watch on src/index.ts
pnpm test            # Vitest unit/integration tests (from root or server/)
```

The server listens on `http://localhost:3000` by default.
