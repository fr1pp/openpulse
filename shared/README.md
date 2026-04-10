# @openpulse/shared

Pure TypeScript type definitions and socket event contracts shared across the `client` and `server` packages. This package has no runtime dependencies -- it exists solely to enforce type safety at the monorepo boundary, ensuring that API payloads, WebSocket events, and domain models remain consistent between client and server at compile time.

## Main Exports

- **`patient.ts`** -- `PatientBaseline` (per-vital mean/stdDev), `Gender` type
- **`vitals.ts`** -- `VitalType`, `ThresholdLevel`, `VitalThresholds`, `HistoricalReading` (raw and aggregated), `TimeRange`, `AggregationBucket`
- **`auth.ts`** -- `UserRole` (`"clinician" | "patient"`)
- **`socket-events.ts`** -- `ServerToClientEvents`, `ClientToServerEvents` (typed Socket.io event maps), `VitalReadingPayload`, `SimulatorStatusPayload`, `SimulatorEventPayload`
- **`simulator.ts`** -- `ScenarioId`, `ScenarioDefinition`, `PatientSimState`, `SimulatorStatus`, `SimulatorEvent`, dev panel request/response types
