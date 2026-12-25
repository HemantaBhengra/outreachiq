FROM node:22-bookworm-slim AS base

WORKDIR /app
ENV NODE_ENV=production

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/*

# Prisma CLI is a dev dependency. Keep it in this stage for client generation
# and deployment migrations, even though the API runtime omits dev dependencies.
FROM base AS prisma
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --include=dev --legacy-peer-deps
COPY prisma ./prisma
COPY prisma.config.ts ./prisma.config.ts
ENV DATABASE_URL=postgresql://outreachiq:build-only@postgres:5432/outreachiq?schema=public
RUN npx prisma generate --config prisma.config.ts

FROM prisma AS migrate
CMD ["npm", "run", "db:migrate"]

FROM base AS runtime
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --legacy-peer-deps \
  && npm install --no-save --legacy-peer-deps prisma@^7.9.1
COPY --from=prisma /app/generated ./generated
COPY --from=prisma /app/prisma ./prisma
COPY --from=prisma /app/prisma.config.ts ./prisma.config.ts
COPY src ./src

EXPOSE 3000
CMD ["npm", "run", "start"]
