# openpulse

Remote patient health monitoring platform with real-time vital sign streaming and historical analytics.

![openpulse landing page](assets/screenshots/landing-desktop-light.png)

## Project Context

openpulse is the artefact for the BSc (Hons) Computing honours project **"Development and Evaluation of an Open-Source Web-Based Remote Patient Monitoring Platform with Clinically Coherent Interface Design"** at Glasgow Caledonian University, 2025-26.

- **Student:** Matthew Fripp
- **Supervisor:** Muhammad Ayub Ansari
- **Second Marker:** Zoe Tieges

This codebase accompanies the final honours project report submitted for BSc Computing, GCU, 2025-26. The report provides full justification for architectural and design decisions, evaluation methodology, and results analysis.

## Architecture Overview

openpulse is a TypeScript monorepo with three packages:

- **`client`** - React SPA providing role-differentiated dashboards for clinicians and patients
- **`server`** - Express REST API with Socket.io real-time broadcasting and Ornstein-Uhlenbeck vital sign simulation
- **`shared`** - TypeScript type definitions and socket event contracts consumed by both client and server

Clinicians authenticate with email/password to access a live multi-patient dashboard, patient histories with temporal aggregation, and patient management. Patients authenticate via 4-character access code or QR scan to view their own vitals.

## Live Demo

The application is running at **https://openpulse.fripp.xyz**

| Role | Credentials |
|---|---|
| Admin | `admin@openpulse.dev` / `password123` |
| Clinician | `nurse@openpulse.dev` / `password123` |
| Patient | Access codes: `PS32`, `MW38`, `JO78` |

## Tech Stack

| Layer | Technologies |
|---|---|
| Monorepo | pnpm workspaces, TypeScript 5.9, oxlint, oxfmt |
| Client | React 19, Vite 7, TanStack Router + Query + Table + Form, Recharts 3, Socket.io-client, shadcn/ui (Radix UI + Tailwind CSS 4), Zod 4 |
| Server | Express 5, Socket.io 4, Drizzle ORM + better-sqlite3 (SQLite), bcryptjs + jsonwebtoken (JWT auth), Zod 4 |
| Shared | Pure TypeScript types - no runtime dependencies |
| Testing | Vitest 4 (unit/integration), Playwright + axe-core (E2E + WCAG 2.1 AA accessibility) |

## Prerequisites

- **Node.js** >= 22
- **pnpm** >= 10.33.0

## Getting Started

```bash
# Install dependencies
pnpm install

# Seed the database (creates SQLite DB, seed patients, 7-day history backfill)
pnpm db:seed

# Start both client and server in development mode
pnpm dev
```

The client runs at `https://localhost:5173` and the server at `http://localhost:3000`.

## Available Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Run client and server in parallel |
| `pnpm dev:client` | Run client only |
| `pnpm dev:server` | Run server only |
| `pnpm build` | Build all packages |
| `pnpm db:push` | Push Drizzle schema to SQLite |
| `pnpm db:seed` | Seed database with patients and history |
| `pnpm typecheck` | Type-check all packages |
| `pnpm test` | Run Vitest tests |
| `pnpm test:coverage` | Tests with coverage |
| `pnpm test:e2e` | Playwright E2E tests |
| `pnpm lint` | Lint with oxlint |
| `pnpm format` | Format with oxfmt |

## Project Structure

```
openpulse/
├── client/                  React frontend (@openpulse/client)
│   └── src/
│       ├── api/             API client functions
│       ├── components/      UI components (charts, dashboard, auth, portal)
│       ├── hooks/           Socket and vitals streaming hooks
│       ├── lib/             Utilities, clinical thresholds
│       ├── routes/          File-based route definitions
│       ├── styles/          Tailwind CSS
│       └── test/            Test setup
├── server/                  Express backend (@openpulse/server)
│   └── src/
│       ├── db/              Drizzle schema, seed script
│       ├── lib/             Server utilities
│       ├── middleware/       JWT auth, role-based access control
│       ├── routes/          REST API handlers
│       ├── simulator/       OU engine, baselines, scenarios
│       └── socket/          Socket.io rooms and broadcasting
├── shared/                  Shared types (@openpulse/shared)
│   └── src/                 Type definitions and contracts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── .oxlintrc.json
└── .oxfmtrc.json
```

## Testing

Unit and integration tests use Vitest. E2E tests use Playwright with axe-core for WCAG 2.1 AA accessibility auditing. See package READMEs for details.

## Licence

MIT
