# syntax=docker/dockerfile:1

# ---- Base ----------------------------------------------------------------
FROM node:24-slim AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV ASTRO_TELEMETRY_DISABLED="1"
ENV DATABASE_URL="file:/app/data/emdash.db"
RUN corepack enable
WORKDIR /app
RUN mkdir -p /app/data

# ---- Dependencies --------------------------------------------------------
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile

# Only what the running site needs.
FROM base AS runtime-deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --prod --frozen-lockfile

# ---- Build ---------------------------------------------------------------
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

# ---- Runtime -------------------------------------------------------------
FROM base AS runtime
ENV NODE_ENV=production
# Social images are drawn with system fonts, and the slim image has none.
RUN apt-get update \
  && apt-get install -y --no-install-recommends fontconfig fonts-dejavu-core \
  && rm -rf /var/lib/apt/lists/*
# Astro Node standalone server settings.
ENV HOST=0.0.0.0
ENV PORT=4321
# SQLite database + local media live here. Mount a persistent Dokploy volume
# at /app/data so content survives redeploys.
ENV DATABASE_URL=file:/app/data/emdash.db

COPY --from=runtime-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/seed ./seed
COPY package.json ./
COPY docker-entrypoint.sh ./
# Maintenance scripts (e.g. `pnpm set-site-url`) run inside the container.
COPY scripts ./scripts
RUN chmod +x ./docker-entrypoint.sh

RUN mkdir -p /app/data
VOLUME ["/app/data"]

EXPOSE 4321
# Fails when the CMS can't be read, even if pages still load.
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/healthz').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# Takes over the volume as root, then seeds and runs the server as "node".
ENTRYPOINT ["./docker-entrypoint.sh"]