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

# Run unit and component tests
test:
    bun test shared server
    bun run --filter '@openpulse/client' test

# Run the browser tests against a built app (needs: just e2e-install)
e2e: build
    cd client && bunx playwright test

# Download the browsers the e2e tests use
e2e-install:
    cd client && bunx playwright install chromium

# Retake the screenshots in assets/screenshots
screenshots: build
    cd client && SCREENSHOTS=1 bunx playwright test screenshots

# Type-check every workspace
typecheck:
    bunx tsc -p shared/tsconfig.json
    bunx tsc -p server/tsconfig.json
    bunx tsc -p client/tsconfig.json

# Lint with oxlint
lint:
    bunx oxlint

# Format with oxfmt
fmt:
    bunx oxfmt

# Everything CI would run, short of the browser tests
check:
    bunx oxfmt --check
    bunx oxlint
    just typecheck
    just test

# Build the production image
docker-build:
    docker build -t openpulse .
