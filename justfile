set shell := ["bash", "-euo", "pipefail", "-c"]

# List the recipes
default:
    @just --list

# Install dependencies for every workspace
install:
    bun install

# Run the API (port 3001) and the client dev server (port 5173) together
dev:
    bun run --filter '@openpulse/server' --filter '@openpulse/client' dev

# Build the client into client/dist
build:
    bun run --filter '@openpulse/client' build

# Serve the API and the built client from one process, as production does
start: build
    NODE_ENV=production bun server/src/index.ts

# Run the Cloudflare Worker locally, with its own database under client/.cloudflare
[working-directory('client')]
dev-worker:
    bunx cf dev --mode cloudflare

# Build the client and the Worker, then deploy both to Cloudflare
[working-directory('client')]
deploy *args:
    bunx cf deploy --mode cloudflare {{ args }}

# Run unit and component tests
test:
    bun test --parallel shared server
    bun run --filter '@openpulse/client' test

# Run the browser tests against a built app (needs: just e2e-install)
[working-directory('client')]
e2e: build
    bunx playwright test

# Download the browsers the e2e tests use
[working-directory('client')]
e2e-install:
    bunx playwright install chromium

# Retake the screenshots in assets/screenshots
[working-directory('client')]
screenshots: build
    SCREENSHOTS=1 bunx playwright test screenshots

# Type-check every workspace, and the Worker against the Cloudflare runtime's types
typecheck:
    bunx tsc -p shared/tsconfig.json
    bunx tsc -p server/tsconfig.json
    bunx tsc -p client/tsconfig.json
    cd client && bunx cf workers types --mode cloudflare > /dev/null
    bunx tsc -p server/worker/tsconfig.json

# Lint with oxlint
lint:
    bunx oxlint

# Format with oxfmt
fmt:
    bunx oxfmt

# Fail if anything isn't formatted
fmt-check:
    bunx oxfmt --check

# Everything CI would run, short of the browser tests
check: fmt-check lint typecheck test
