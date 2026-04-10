# ── Base: install monorepo dependencies ──────────────────────────
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY client/package.json client/
COPY server/package.json server/
COPY shared/package.json shared/
RUN pnpm install --frozen-lockfile

COPY shared/ shared/
COPY client/ client/
COPY server/ server/

# ── Client build ─────────────────────────────────────────────────
FROM base AS client-build
RUN cd client && npx vite build

# ── Client runtime (nginx) ──────────────────────────────────────
FROM nginx:alpine AS client
COPY --from=client-build /app/client/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80

# ── Server runtime ──────────────────────────────────────────────
FROM base AS server
WORKDIR /app/server
ENV NODE_ENV=production
EXPOSE 3001
CMD ["sh", "-c", "npx drizzle-kit push && npx tsx --conditions=@openpulse/source src/index.ts"]
