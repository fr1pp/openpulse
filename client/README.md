[Wireframe Wall](../assets/wireframes/attempt-04/wireframe-wall.excalidraw)

# @openpulse/client

React single-page application providing role-differentiated vital sign monitoring interfaces. Clinicians see a multi-patient live dashboard with drill-down into individual patient histories, patient management, and clinical threshold indicators. Patients see a simplified portal displaying only their own current and historical vitals, accessed via a 4-character code or QR scan.

## Source Structure

```
src/
├── api/             TanStack Query functions for REST endpoints
├── components/
│   ├── auth/        Login forms (clinician email/password, patient access code)
│   ├── charts/      Recharts-based vital sign charts (live + historical)
│   ├── dashboard/   Clinician multi-patient dashboard and cards
│   ├── portal/      Patient self-service portal
│   ├── management/  Patient CRUD management views
│   ├── ui/          shadcn/ui primitives (Radix UI + Tailwind CSS 4)
│   └── ...          Layout, connection status, dev panel
├── hooks/           use-socket, use-vitals-stream (Socket.io-to-QueryCache bridge)
├── lib/             Clinical thresholds, utilities
├── routes/          TanStack Router file-based route definitions
└── styles/          Global Tailwind CSS entry point
```

## Key Architectural Decisions

- **TanStack Router** for fully type-safe, file-based routing with route-level data loading
- **Socket.io-client** for real-time vitals; a custom hook bridges WebSocket events directly into TanStack Query's cache, avoiding redundant fetches
- **shadcn/ui** (Radix UI + CVA + Tailwind CSS 4) as the component library, providing accessible primitives without runtime overhead
- **Recharts 3** for vital sign visualisation with clinical threshold reference lines

## Development

```bash
pnpm dev:client     # Vite dev server at https://localhost:5173
pnpm test           # Vitest unit tests (from root or client/)
pnpm test:e2e       # Playwright E2E + axe-core accessibility auditing
```
