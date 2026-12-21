# Local Docker deployment

The Compose stack runs four independently restartable services:

- **PostgreSQL** stores accounts, campaigns, leads, and delivery records. Its named volume keeps data across container replacement.
- **Redis** stores Bull queue state and also has a named volume, so queued jobs survive Redis container replacement.
- **API** handles HTTP requests and produces Bull jobs. It reaches PostgreSQL at `postgres:5432` and Redis at `redis:6379` on Compose's private network.
- **Worker** consumes email jobs and writes delivery results to PostgreSQL. It runs independently from the API, so either process can restart or scale without restarting the other.

Compose service names resolve to container IP addresses inside the project network. `localhost` inside a container refers to that same container, so database and Redis URLs must use `postgres` and `redis` as their hosts.

## Configure and start

1. Copy `.env.example` to `.env` in the repository root. Set a local PostgreSQL password, `JWT_SECRET`, and `EMAIL_UNSUBSCRIBE_SECRET` to unique values. The password in `DATABASE_URL` must match `POSTGRES_PASSWORD`.
2. From the repository root, validate the resolved configuration and start the stack:

   ```powershell
   docker compose config
   docker compose up --build -d
   ```

3. Inspect health and logs:

   ```powershell
   docker compose ps
   docker compose logs -f postgres redis migrate api worker
   ```

The API is available at `http://localhost:3000`. `/health` reports that the API process is responding; `/ready` checks PostgreSQL and Redis before returning ready. The worker listens on port `9100` inside the Compose network: `/health` checks the process, `/ready` checks PostgreSQL and Redis, and `/metrics` exposes worker and Bull queue metrics. Compose uses the worker readiness endpoint for its health check.

The API exposes Prometheus-format metrics at `http://localhost:3000/metrics`, including request counts, request duration totals, process uptime, and email queue counts. Both services write one-line JSON logs to stdout/stderr. Docker captures those logs for `docker compose logs`; forward them to your chosen log and error-monitoring service in a hosted deployment. Request logs omit query strings and bodies, while worker logs omit recipient addresses and message contents.

The default `EMAIL_PROVIDER=simulated` is safe for local queue verification and does not send real email. To use Resend, set the provider API key, verified sender, webhook signing secret, and HTTPS unsubscribe URL in the root `.env`.

## Prisma migrations and client

The API image installs Prisma CLI in a build stage and generates the API Prisma 7 client from `api/prisma/schema.prisma` using `api/prisma.config.ts`. The worker image includes the worker-specific generated client already present in `workers/src/generated/prisma`; it has its own package manifest and dependency versions.

Before API or worker startup, the one-shot `migrate` service waits for PostgreSQL's health check and runs `prisma migrate deploy`. This applies checked-in production migrations and does not create development migrations or reset data. API and worker then wait for successful migration completion; both also wait for Redis health. Do not remove the named volumes when you need to preserve local data.

## Operations

Rebuild after source or dependency changes:

```powershell
docker compose up --build -d
```

Stop containers while retaining PostgreSQL and Redis data:

```powershell
docker compose down
```

Check service status and logs:

```powershell
docker compose ps
docker compose logs --tail=200 api worker migrate
```

The root `.env` is ignored by Git. Keep deployment secrets in the hosting platform's secret manager, use exact HTTPS origins for `CORS_ORIGINS`, and put public traffic behind TLS. Docker Compose here is a local deployment setup; production hosting still needs platform-specific secret management, TLS, backups, and resource sizing.
