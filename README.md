# openpulse

A proof of concept exploring neo-brutalist design in remote patient monitoring: who needs attention, why, and for how long, at a glance.

Built as an honours project. Not a medical device: all patients and readings are simulated.

![The ward, with one patient critical](assets/screenshots/ward-critical-desktop.png)

## Live demo

**https://openpulse.site**

| Role      | Sign in with                          |
| --------- | ------------------------------------- |
| Admin     | `admin@openpulse.dev` / `password123` |
| Clinician | `nurse@openpulse.dev` / `password123` |
| Patient   | Access code `PS32`, `MW38` or `JO78`  |

## Features

- **Ward.** A triage queue that says in words what is wrong with each patient, for how long and which way it is heading.
- **Patient page.** A one-sentence verdict, live vitals charted over 1 hour to 7 days, and every threshold crossed in the last six hours.
- **Records.** Add, edit and remove patients, and hand out access cards with a code and a QR code.
- **Patient portal.** Patients sign in with their card and see their own readings in everyday words.
- **Simulator.** Pause the demo ward, speed it up to 60×, or run a clinical scenario on any patient.

## Architecture

A Bun workspace. Locally, one process serves the API, the WebSocket and the built client. The live demo runs the same server code on Cloudflare: see [Deployment](#deployment).

| Package  | What it is                                           | Built with                                                    |
| -------- | ---------------------------------------------------- | ------------------------------------------------------------- |
| `shared` | Vital and threshold logic, schemas and message types | TypeScript, Zod                                               |
| `server` | REST API, live WebSocket, storage and the simulator  | Bun, Hono, SQLite                                             |
| `client` | Single-page app                                      | React, Vite, TanStack, [ui-sdk](https://ui-sdk.dev), Tailwind |

## Getting started

You need [Bun](https://bun.sh) 1.4.5+, [just](https://just.systems) and Node.js 22+.

```bash
just install
just dev       # API on :3001, client on http://localhost:5173
```

The first start seeds two clinicians, nine patients and a week of history.

| Command      | What it does                                                      |
| ------------ | ----------------------------------------------------------------- |
| `just start` | Build, then serve everything on :3001 in production mode          |
| `just check` | Format check, lint, type-check and unit tests                     |
| `just e2e`   | Browser tests and accessibility audits (`just e2e-install` first) |

Run `just` to list the rest.

## Configuration

| Variable       | Default          | Purpose                                                                        |
| -------------- | ---------------- | ------------------------------------------------------------------------------ |
| `PORT`         | `3001`           | Port to listen on                                                              |
| `DB_PATH`      | `./openpulse.db` | SQLite database file                                                           |
| `JWT_SECRET`   |                  | Signs session cookies. Set it in production, or sessions end with each restart |
| `CLIENT_DIST`  | `client/dist`    | Built client to serve                                                          |
| `HISTORY_DAYS` | `7`              | Days of readings to keep                                                       |
| `NODE_ENV`     |                  | `production` requires HTTPS for session cookies                                |

## Deployment

The live demo runs on Cloudflare Workers. The built client is served as static assets, and the API, the WebSocket and the simulator run in one SQLite-backed Durable Object (`server/worker/index.ts`), which an alarm wakes for each reading.

```bash
just dev-worker   # the Worker on http://localhost:5173, with its own local database
just deploy       # build the client and the Worker, then deploy both
```

You need the [`cf` CLI](https://developers.cloudflare.com/cf/) signed in, and a `JWT_SECRET` secret on the Worker. Locally the secret comes from `client/.dev.vars`:

```bash
echo "JWT_SECRET=dev-secret" > client/.dev.vars
```

Two things differ from the Bun server, both to stay inside the Workers Free plan's daily storage writes:

- A new ward starts with three days of history, not seven. The rest builds up as it runs.
- The simulator drops back to 1× when no clinician is connected.

## Licence

[MIT](LICENSE)
