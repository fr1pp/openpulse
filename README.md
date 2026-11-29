# openpulse

Remote patient monitoring with live vital signs: a ward view for clinicians that sorts itself by clinical urgency, and a plain-language portal for patients.

![The ward, with one patient critical](assets/screenshots/ward-critical-desktop.png)

## Project context

openpulse is the artefact for the BSc (Hons) Computing honours project **"Development and Evaluation of an Open-Source Web-Based Remote Patient Monitoring Platform with Clinically Coherent Interface Design"** at Glasgow Caledonian University, 2025-26.

- **Student:** Matthew Fripp
- **Supervisor:** Muhammad Ayub Ansari
- **Second marker:** Zoe Tieges

The honours report describes the version before this rewrite (commit `3a168bd`). This codebase has since been rewritten: the features are the same, but the stack, the simulator's timing model and the visual design are new, so the report's screenshots and dependency list no longer match.

It is not a medical device. Every patient and reading is simulated.

## Live demo

**https://openpulse.fripp.xyz**

| Role      | Sign in with                          |
| --------- | ------------------------------------- |
| Admin     | `admin@openpulse.dev` / `password123` |
| Clinician | `nurse@openpulse.dev` / `password123` |
| Patient   | Access code `PS32`, `MW38` or `JO78`  |

## What it does

- **Ward.** A triage queue. Patients fall into three tiers, and the room each gets follows how urgently they need someone: a wide card with a large chart for anyone critical, a smaller card for those to keep an eye on, and one line for each stable patient. A card says in words what is wrong, for how long and which way it is heading ("Critical for 18 min · low for 44 min · still falling"). Search by name or condition. A value hovering on a threshold does not flip a patient between tiers: critical is believed at once, concerning after two readings in a row, and recovery only after three readings clear of the threshold.
- **Patient page.** A sentence gives the verdict. The four measures are tabs that always show their number and status; the chosen one is charted large (1 hour to 7 days) over its concerning and critical bands, beside a list of each threshold it crossed in the last six hours. Pointing at the chart, or stepping through it with the arrow keys, sets all four tabs to that moment. A table lists every reading.
- **Records.** Add, edit and remove patients (admins), and hand out the access card: a 4-character code and a QR code that signs the patient in.
- **Patient portal.** Patients sign in with their code or by scanning their card. A headline gives the worst news first in everyday words, with what to do about it; each reading is a card with its number, a plain word for its state, a small chart and its usual range.
- **Simulator.** Drives the demo ward. Pause it, speed it up to 60×, and run a clinical scenario (bradycardia, fever spike, desaturation, hypertensive crisis) on any patient.

**Design.** The interface is neo-brutalist: black edges, hard shadows, flat fills and one violet accent. Red, amber and green are used for clinical status and nothing else, so a colour on screen always means something. Status is never shown by colour alone: each level has its own icon shape and label.

## Architecture

A Bun workspace with three packages:

| Package  | What it is                                                                                           |
| -------- | ---------------------------------------------------------------------------------------------------- |
| `shared` | The contract: vital and threshold logic, Zod schemas, history bucketing and the live message types   |
| `server` | Hono on Bun. REST API, a WebSocket that pushes readings and events, SQLite storage and the simulator |
| `client` | React single-page app built with Vite, with every control a [ui-sdk](https://ui-sdk.dev) component   |

One server process serves the API, the WebSocket and the built client, so production is a single container.

**Client structure.** Files in `client/src/routes` fetch data and put components together, and carry no styling. Layout lives in `client/src/components/ui` (page, panel, rows, table, form), and each feature (ward, patients, vitals, simulator, sign-in, landing) builds on those in its own folder. Spacing comes from three measures set in `client/src/styles/app.css`.

**Live data.** The server pushes each reading over a WebSocket at `/api/live`. Clinicians receive the whole ward; a patient's socket receives only their own readings and no events. The client writes each message straight into its TanStack Query cache, so the ward, the charts and the event feed update without polling, and refetches what it missed after a reconnect.

**Simulator.** Each vital is an Ornstein–Uhlenbeck process around the patient's own baseline, with coupling between vitals (a fall in SpO₂ raises heart rate, for example). One reading covers two simulated minutes. Speed shortens the real time between readings, and scenarios last a fixed number of simulated minutes, so a scenario plays out the same way at any speed, only faster. On startup the server fills the gap since the last stored reading, up to 7 days.

**Access.** Sessions are a signed, HTTP-only cookie. Clinician routes, admin-only routes and each patient's own data are enforced on the server. Requests that change anything, and the WebSocket handshake, are accepted only from the app's own origin. Failed sign-ins are rate limited per address.

## Stack

| Layer   | Uses                                                                                             |
| ------- | ------------------------------------------------------------------------------------------------ |
| Runtime | Bun 1.4 (package manager, server runtime, SQLite, password hashing, backend test runner)         |
| Server  | Hono 4, `bun:sqlite`, Zod 4                                                                      |
| Client  | React 19, Vite 8, TanStack Router and Query, ui-sdk, Tailwind CSS 4, Zod 4                       |
| Charts  | SVG drawn in the app, no chart library                                                           |
| Tooling | TypeScript 7, oxlint, oxfmt, just                                                                |
| Testing | `bun test` (shared, server), Vitest with Testing Library (client), Playwright with axe (browser) |

## Getting started

You need [Bun](https://bun.sh) 1.4.5 or newer and [just](https://just.systems). Node.js 22 or newer is also needed for the client's dev server, tests and browser tests.

```bash
just install   # install dependencies
just dev       # API on :3001, client on http://localhost:5173
```

The first start creates `server/openpulse.db`, seeds two clinicians and nine patients, and generates a week of history.

The QR scanner needs a secure context: it works on `localhost`, and on HTTPS anywhere else.

## Commands

| Command             | What it does                                                 |
| ------------------- | ------------------------------------------------------------ |
| `just dev`          | Run the API and the client dev server together               |
| `just build`        | Build the client into `client/dist`                          |
| `just start`        | Build, then serve everything from one process on :3001       |
| `just test`         | Unit and component tests for all three packages              |
| `just e2e`          | Browser tests against a built app (`just e2e-install` first) |
| `just typecheck`    | Type-check every package                                     |
| `just lint`         | Lint with oxlint                                             |
| `just fmt`          | Format with oxfmt                                            |
| `just fmt-check`    | Fail if anything isn't formatted                             |
| `just check`        | Format check, lint, type-check and tests                     |
| `just screenshots`  | Retake the screenshots in `assets/screenshots`               |
| `just docker-build` | Build the production image                                   |

## Configuration

The server reads these environment variables:

| Variable       | Default                      | Purpose                                                                                                                      |
| -------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `PORT`         | `3001`                       | Port to listen on                                                                                                            |
| `DB_PATH`      | `./openpulse.db`             | SQLite database file                                                                                                         |
| `JWT_SECRET`   | a fixed value in development | Signs session cookies. In production, set it: left unset, a random one is made on each start and sessions end with a restart |
| `CLIENT_DIST`  | `../client/dist`             | Built client to serve. Skipped when the folder has no `index.html`                                                           |
| `HISTORY_DAYS` | `7`                          | Days of readings to keep and to backfill                                                                                     |
| `NODE_ENV`     |                              | `production` marks the session cookie `Secure`                                                                               |

## Deployment

```bash
docker compose up -d --build
```

`docker-compose.yml` runs the single container behind Traefik on the external `proxy` network and keeps the database in the `data` volume at `/data`. Set `JWT_SECRET` in the environment or an `.env` file beside it.

A database created by the previous version is upgraded in place: patients and clinicians are kept, and stored readings are replaced by a fresh week of history.

## Testing

- **`shared` and `server`** run under `bun test`: threshold boundaries, schemas, the simulator's maths and scenarios with a seeded random source, database migrations, every route's access rules, and the WebSocket against a real server.
- **`client`** runs under Vitest in jsdom: chart maths, the reconnecting socket, the cache bridge, and the whole app rendered at a route against a mocked API. These include ui-sdk agent tests, which check that every control has a name and that an assistant can operate the forms, and is refused the destructive actions until a person agrees.
- **Browser tests** run in Playwright against the real server with the built client, on desktop and phone sizes: sign-in for both roles, the ward, charts, records, a scenario arriving live over the WebSocket, and axe audits (WCAG 2.1 A and AA) of every page.

## Screenshots

|                                                         |                                                          |
| ------------------------------------------------------- | -------------------------------------------------------- |
| ![Patient page](assets/screenshots/patient-desktop.png) | ![Patient portal](assets/screenshots/portal-desktop.png) |
| ![Simulator](assets/screenshots/simulator-desktop.png)  | ![Records](assets/screenshots/records-desktop.png)       |

<p>
  <img src="assets/screenshots/ward-mobile.png" alt="The ward on a phone" width="240" />
  <img src="assets/screenshots/portal-mobile.png" alt="The patient portal on a phone" width="240" />
  <img src="assets/screenshots/patient-sign-in-mobile.png" alt="Patient sign-in on a phone" width="240" />
</p>

## Licence

MIT
