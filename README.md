# OutreachIQ

OutreachIQ is an email campaign platform with a TypeScript API, PostgreSQL database, Redis-backed Bull queues, and an independent email worker. The backend supports authentication, campaign and lead management, consent-aware campaign delivery, retries, idempotency, a dead-letter queue, unsubscribe handling, Resend webhooks, and delivery analytics.

## Architecture

```mermaid
flowchart LR
  Client[React / API client] --> API[Express API]
  API --> DB[(PostgreSQL)]
  API --> Redis[(Redis / Bull)]
  Redis --> Worker[Email worker]
  Worker --> DB
  Worker --> Provider[Simulated provider or Resend]
  Provider --> Webhook[Resend webhook endpoint]
  Webhook --> API
```

The API and worker run as separate processes and containers. The API handles HTTP and queues campaign email jobs; the worker consumes those jobs and persists delivery outcomes. In Docker Compose, services reach PostgreSQL and Redis by the service names `postgres` and `redis`. Named volumes persist PostgreSQL and Redis data across container replacement.

## Technology

- Node.js 22, TypeScript, Express 5
- PostgreSQL and Prisma 7
- Redis 7 and Bull 4
- React, TypeScript, and Vite frontend
- Docker and Docker Compose
- Vitest and Supertest for API tests; Node test runner for worker tests

## Run with Docker Compose

1. Copy `.env.example` to `.env` in the repository root.
2. Replace the placeholder PostgreSQL password and secrets. The password in `DATABASE_URL` must match `POSTGRES_PASSWORD`. Keep `.env` private; it is ignored by Git.
3. From the repository root, validate and start the stack:

   ```powershell
   docker compose config
   docker compose up --build -d
   ```

4. Check status and logs:

   ```powershell
   docker compose ps
   docker compose logs -f postgres redis migrate api worker
   ```

The API listens on `http://localhost:3000`. The migration service waits for PostgreSQL readiness and runs `prisma migrate deploy`; API and worker wait for successful migrations and Redis health. The default email provider is `simulated`, so local queue checks do not send real email. See [DOCKER.md](DOCKER.md) for environment details, persistence, health checks, metrics, shutdown, and deployment notes.

## Run the frontend

The React app uses the backend API and bearer token session. In PowerShell, start the API stack first, then run:

```powershell
cd frontend
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Set `VITE_API_BASE_URL` in `frontend/.env` to the API origin (the local default is `http://localhost:3000`). `VITE_ENABLE_PREVIEW_MODE` defaults to `false`; when enabled, the app may create a mock session after an API network failure. Keep this disabled for real integration and deployment. Leads supports CRUD, consent recording, and CSV import. Campaign creation assigns consented leads and can launch through Bull. The Email Jobs, Retry, and DLQ screens use authenticated, campaign-scoped API endpoints; daily analytics history still needs a time-series backend endpoint.

## Health and observability

- API liveness: `GET /health`
- API readiness (PostgreSQL and Redis): `GET /ready`
- API Prometheus metrics: `GET /metrics`
- Worker liveness, readiness, and metrics: port `9100` inside the Compose network at `/health`, `/ready`, and `/metrics`

API and worker write structured JSON logs to stdout/stderr. Request logs contain request IDs, route templates, response status, and duration; they omit query strings and request bodies. Worker logs omit recipient addresses and email contents. Forward container logs and scrape metrics using the monitoring services configured for your deployment.

## Run locally without Docker

Install and start PostgreSQL and Redis locally first. Copy the API and worker example environment files to their respective `.env` files and set the same database URL and compatible Redis settings. For local processes, database and Redis hosts are normally `localhost` or `127.0.0.1`.

In `api/`:

```powershell
npm ci --legacy-peer-deps
npx.cmd prisma generate --config prisma.config.ts
npm run db:migrate
npm run dev
```

In another terminal, in `workers/`:

```powershell
npm ci --legacy-peer-deps
npm run dev
```

For production email delivery, configure the Resend API key, verified sender, webhook signing secret, and HTTPS unsubscribe base URL. Never place real secrets in source control.

## Tests and checks

With a test PostgreSQL database and Redis available and `DATABASE_URL`, `REDIS_HOST`, and `REDIS_PORT` set:

```powershell
cd api
npm test -- --run
```

Worker unit tests:

```powershell
cd workers
npm test
```

TypeScript checks:

```powershell
cd api
npx.cmd tsc --noEmit
cd ../workers
npx.cmd tsc --noEmit --project tsconfig.json
```

API integration tests use the configured database and Redis, so point them at isolated test services. They include an end-to-end campaign-to-worker flow and should not run against data you need to preserve.

## Current verification

- Docker Compose build, migrations, service health, API readiness, and worker readiness passed.
- API suite: 61 tests passed. Worker suite: 13 tests passed.
- Simulated queued delivery, persistence, restart behavior, and invalid JWT configuration were verified.
- Resend provider unit tests mock the external API; no live email was sent.
- API and worker npm audits report zero vulnerabilities. UUID and Effect overrides use patched transitive releases while preserving Bull 4 and Prisma 7. Effect's fix is documented in the [upstream security advisory](https://github.com/Effect-TS/effect/security/advisories/GHSA-7589-6fvf-x4pw); Prisma's exact pin is tracked in its [upstream issue](https://github.com/prisma/orm/issues/31125).

## Project status

Days 18 (Docker), 19 (observability), and 20 (final integration) are complete. API and worker dependency audits pass. Choose a hosted metrics/log collection target and configure live Resend credentials before public deployment. See [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md) for implementation history and verification notes.
