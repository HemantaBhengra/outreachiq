# OutreachIQ — 20-Day Backend Development Progress

## Phase 1 — Background Job Reliability

- [x] **Day 1 — Bull and Redis architecture**: `emailQueue`, `campaignQueue`, `failedEmailsQueue`, worker listener (`workers/src/lib/queue.ts`, `workers/src/workers/emailWorker.ts`).
- [x] **Day 2 — Retry strategies and DLQ**: Custom exponential backoff, `InvalidEmailDataError` non-retryable handling, DLQ insertion, `workers/src/recoverEmailJob.ts`.
- [x] **Day 3 — Idempotency and duplicate prevention**: Atomic DB claiming, Prisma `P2002` handling, duplicate skipping without DLQ insertion, `sent`/`failed` status transitions, stale `processing` recovery (`workers/src/services/idempotency.service.ts`, `workers/src/workers/emailWorker.ts`, verified via `workers/src/testIdempotency.ts`).
- [x] **Day 4 — Worker concurrency and rate limiting**: Env-driven Bull concurrency (`EMAIL_WORKER_CONCURRENCY`), Bull queue `limiter` (`EMAIL_RATE_LIMIT_MAX` / `EMAIL_RATE_LIMIT_DURATION_MS`), `ProviderThrottleError` backoff, env-based Redis config (`workers/src/config/env.ts`, `workers/src/lib/queue.ts`, `workers/src/lib/redis.ts`, `workers/src/types/error.ts`, `workers/src/workers/emailWorker.ts`, verified via `workers/src/testConcurrency.ts`).
- [x] **Day 5 — Graceful shutdown**: Idempotent `SIGINT`/`SIGTERM` shutdown closing Bull queues (`emailQueue`, `campaignQueue`, `failedEmailsQueue`), Redis client, and Prisma with timeout guard, plus `stalled`/`error` queue listeners (`workers/src/lib/shutdown.ts`, `workers/src/index.ts`, `workers/src/workers/emailWorker.ts`, verified via `workers/src/testShutdown.ts`).

## Phase 2 — Core API Development

- [x] **Day 6 — Express architecture**: Centralized `AppError` classes and status-mapped `errorHandler` (`400`/`401`/`403`/`404`/`409`/`500`), fixed Express 5 `204` response chaining, fixed `lead.controller` `userId` assignment, fixed Redis paginated cache keys & `scanIterator` invalidation, added resilient rate limiter, added `/health` & `/ready` endpoints, and removed `hashedPassword` from auth responses.
- [x] **Day 7 — Campaign management**: Enforced campaign ownership (`403 Forbidden` / `404 NotFound`) on `getById`/`update`/`delete`, removed `userId` from `updateCampaignSchema`, implemented lifecycle state machine (`draft -> queued -> processing -> completed`, plus `paused` & `failed`), added `PATCH /:id`, `PATCH /:id/status`, `POST /:id/pause`, `POST /:id/resume`, and unit tests (`api/src/tests/campaign.service.test.ts`).
- [x] **Day 8 — Lead management**: Enforced lead ownership (`403`/`404`), duplicate email handling (`409 ConflictError` + normalized lowercase emails), paginated/searchable/filterable `GET /leads` (`page`, `limit`, `search`, `status`, `campaignId`), `PATCH /leads/:id`, and CSV bulk import `POST /leads/import` (`api/src/tests/lead.service.test.ts`).
- [x] **Day 9 — Campaign execution**: Wired Bull `emailQueue` producer into `api/` (`api/src/lib/queue.ts`), implemented `POST /campaigns/:id/launch` (`202 Accepted` with ownership check, duplicate launch `409`, eligible lead filtering, deterministic `jobId`, and partial/total enqueue failure handling) and `GET /campaigns/:id/stats` (`api/src/tests/campaign.service.test.ts`).

## Phase 3 — Database and Security

- [x] **Day 10 — Database architecture**: Reconciled Prisma with the partially applied PostgreSQL schema, repaired and applied the failed migration without deleting records, added delivery/event relations and supporting indexes, and regenerated both Prisma clients.
- [x] **Day 11 — Authentication**: Replaced the hardcoded JWT key with required environment configuration, set 15-minute signed access tokens, normalized auth emails, strengthened password validation, handled duplicate-signup races, added `GET /auth/me`, implemented Redis-backed `POST /auth/logout`, and corrected authenticated integration coverage.
- [x] **Day 12 — Email provider integration**: Added a Resend adapter with timeouts, provider idempotency, error-aware retries, consent and suppression checks, one-click unsubscribe, and provider acceptance persistence. Live sending stays disabled by default.
- [x] **Day 13 — Authorization and API security** (moved from Day 12 by user reprioritization): Kept campaign/lead ownership enforcement, blocked attaching leads to other users' campaigns, added auth-specific and global Redis rate limits, configured exact-origin CORS, added security headers, and sanitized request/configuration errors.

## Day 10 — Verification details

- **Topics completed:** Prisma model relationships, nullable foreign key behavior, migration history recovery, idempotent migration SQL, and query indexes.
- **Features implemented:** Added `EmailEvent` and `SuppressionList`; connected `User` to campaigns and leads, campaigns to deliveries, and deliveries to events; added query indexes; retained the orphaned delivery row by setting its invalid optional `campaignId` to `NULL`.
- **Files created:** `api/prisma/migrations/20261219112428_day10_relations_indexes_compliance/migration.sql`; generated worker Prisma model files for `EmailEvent` and `SuppressionList`.
- **Files modified:** `api/prisma/schema.prisma`; migration SQL; generated Prisma client files under `workers/src/generated/prisma`.
- **Tests and checks:** `prisma validate` passed; `prisma migrate status` reports the database is up to date; `prisma generate` succeeded for API and worker clients; `tsc --noEmit` passed; campaign/lead service tests passed (12/12). Day 11 corrected the authentication setup in the integration tests; the current full API suite passes (33/33).
- **Remaining tasks:** Worker behavior still needs its own runtime checks.
- **Suggested Git commit:** `fix(db): safely complete day 10 schema migration`
- **Next objectives:** Day 11 — authentication review and hardening.

## Day 11 — Verification details

- **Topics completed:** Password hashing and limits, JWT signing/verification, token expiry, registration/login behavior, email normalization, protected profile access, and duplicate registration races.
- **Features implemented:** JWT secret is environment supplied and validated; access tokens expire after 15 minutes and validate issuer, audience, algorithm, and token ID; registration requires a 10-character password and respects bcrypt's 72-byte limit; emails are trimmed/lowercased; concurrent duplicate signups return `409`; `GET /auth/me` returns the current user without password fields; `POST /auth/logout` stores token revocation in Redis until token expiry, and protected requests fail closed when Redis cannot check revocation. The existing frontend logout clears its session token.
- **Files created:** `api/src/validators/auth.validator.ts`, `api/src/tests/setup.ts`, `api/src/tests/helpers/auth.ts`, `api/vitest.config.ts`, `api/src/tests/auth.integration.test.ts`.
- **Files modified:** Auth routes/controller, user service/repository, JWT helper, auth middleware, API config, `.env.example`, campaign and lead integration tests, and this progress file.
- **Tests executed:** `tsc --noEmit` passed; full API suite passed (35/35), including registration, duplicate signup, weak password, login, profile, logout/revocation, fail-closed Redis behavior, campaign, lead, and health tests.
- **Remaining tasks:** Add a strong `JWT_SECRET` (at least 32 characters) to the local `api/.env`; it was intentionally left untouched. Refresh tokens are not needed for the current 15-minute access-token flow, but can be considered when adding persistent sessions.
- **Suggested Git commit:** `feat(auth): secure JWT sessions and logout`
- **Next objectives:** Day 12 — integrate the email provider, per the user's reprioritization.

## Day 12 — Verification details

- **Topics completed:** Provider adapter design, HTTP timeout and error handling, rate-limit backoff, provider idempotency, recipient consent, suppression, unsubscribe handling, and provider acceptance vs. delivery state.
- **Features implemented:** Resend REST adapter with a 10-second timeout; Resend idempotency keys; `Retry-After` based 429 delays; permanent vs retryable error classification; worker stores provider message IDs and marks provider-accepted mail as `accepted`; campaign recipient selection requires recorded consent and excludes suppressed addresses; worker rechecks consent/suppression immediately before live send; emails include a visible unsubscribe link and one-click headers; public GET confirmation and POST unsubscribe endpoint records suppression and clears consent. Provider selection defaults to `simulated`.
- **Files created:** Worker Resend provider and unsubscribe token services/tests; API unsubscribe service/controller/token validator; worker environment example; two additive Prisma migrations for consent/provider tracking and provider accepted timestamp.
- **Files modified:** Prisma schema and generated clients; campaign/lead repositories and validators; email worker, provider error handling, environment config, package scripts and TypeScript config; API app, environment example, lead integration tests; this progress file.
- **Tests executed:** Prisma validation passed; migration deploy/status passed (11 migrations up to date); API TypeScript passed; API tests passed (37/37); worker TypeScript passed; provider unit tests passed (4/4). Tests mocked the Resend API; no live email was sent.
- **Remaining tasks:** Add matching secrets/provider settings to local API and worker environment files; verify a sender domain and API key with Resend before enabling live mode. Local `.env` files were not modified. Delivery, bounce, and complaint webhooks remain Day 14 work.
- **Suggested Git commit:** `feat(email): add safe Resend provider integration`
- **Next objectives:** Day 13 — authorization and API security, then Day 14 webhooks and delivery events.

## Day 13 — Verification details

- **Topics completed:** Resource ownership, authorization boundaries, route-specific and global rate limits, CORS allowlists, HTTP security headers, request validation, and safe configuration/error responses.
- **Features implemented:** Confirmed campaign and lead owner checks; added campaign ownership checks when creating, updating, or importing leads; auth routes are limited to 10 requests per IP per 15 minutes; global API routes are limited to 100 requests per IP per minute and fail closed when Redis is unavailable; exact-origin CORS supports configured origins and preflight requests; API responses include security headers and production HSTS; validated request bodies replace raw input; validation errors omit submitted values; malformed/oversized JSON receives safe 400/413 responses; startup errors identify setting names without printing values.
- **Files created:** `api/src/middlewares/cors.middleware.ts`, `api/src/middlewares/securityHeaders.middleware.ts`.
- **Files modified:** API configuration, app wiring, rate limit/validation/error middleware, auth routes, lead repository/service, integration/service tests, and this progress file.
- **Tests executed:** API TypeScript passed; API test suite passed (46/46), including cross-user campaign/lead access, foreign campaign assignment, auth rate limiting, CORS, headers, malformed JSON, and no credential echo.
- **Remaining tasks:** Set production `CORS_ORIGINS` to exact frontend origins and review proxy/TLS deployment settings in the deployment phase.
- **Suggested Git commit:** `feat(security): enforce API access and request boundaries`
- **Next objectives:** Day 14 — provider webhooks and delivery event persistence.

## Phase 4 — Real Email Infrastructure

- [x] **Day 14 — Webhooks and delivery events**: Added signed Resend webhook ingestion using raw request bytes and Svix HMAC headers, five-minute timestamp validation, replay-safe event persistence, delivery state updates, and bounce/complaint/suppression safeguards. Existing Day 10 models and indexes were sufficient; no schema migration was needed.
- [x] **Day 15 — Analytics**: Added authenticated account-level analytics backed by PostgreSQL/Prisma aggregation. Metrics are scoped to the current user; rates use persisted delivery and campaign outcomes.

## Day 15 — Verification details

- **Topics completed:** Database aggregation with Prisma `groupBy` and `count`, account scoping, status-based metrics, and safe zero-denominator rate handling.
- **Features implemented:** Added `GET /analytics` with total campaigns, active campaigns (`queued` or `processing`), completed campaigns, total leads, total deliveries, emails sent (provider-accepted or later delivery states), delivered emails, failed emails (`failed` plus `bounced`), pending emails (`pending`, `processing`, or `delayed`), bounced emails, delivery success rate (delivered divided by resolved delivery outcomes), and campaign completion rate (completed divided by all campaigns). Empty datasets report rates as zero. No schema migration was needed.
- **Files created:** `api/src/repositories/analytics.repository.ts`, `api/src/services/analytics.service.ts`, `api/src/controllers/analytics.controller.ts`, `api/src/routes/analytics.routes.ts`, `api/src/tests/analytics.test.ts`.
- **Files modified:** `api/src/app.ts` and this progress file.
- **Tests executed:** API TypeScript check passed; full API suite passed (53/53), covering metric calculations, authenticated user scoping, zero-data rates, and authentication requirement.
- **Remaining tasks:** Add date-range and per-campaign breakdowns if the frontend requires them; these are outside the current Day 15 metric set.
- **Suggested Git commit:** `feat(analytics): add account delivery and campaign metrics`
- **Next objectives:** Day 16 — unit testing for validation, authentication, idempotency, retries, and provider error handling.

## Day 14 — Verification details

- **Topics completed:** Svix webhook signature verification, raw-body handling, timestamp replay window, idempotent event ingestion, event persistence, and provider acceptance versus delivery status.
- **Features implemented:** Added `POST /webhooks/resend` before JSON parsing with a 256 KB request limit and the existing Redis rate limiter; verified `svix-id`, `svix-timestamp`, and all `v1` signatures with constant-time comparison; persisted supported events in `EmailEvent` keyed by unique provider event ID; mapped matching Resend message IDs to delivery records; prevented out-of-order delivery events from undoing terminal outcomes; added recipient suppression for bounce, complaint, and provider-suppressed events. Unknown event types are acknowledged after signature verification.
- **Files created:** `api/src/controllers/resendWebhook.controller.ts`, `api/src/services/resendWebhook.service.ts`, `api/src/tests/resendWebhook.integration.test.ts`.
- **Files modified:** `api/src/app.ts`, `api/.env.example`, `api/src/tests/setup.ts`, and this progress file.
- **Tests executed:** API TypeScript check passed; full API test suite passed (50/50), including valid delivery, duplicate replay, invalid/stale signatures, and bounce suppression. No live Resend webhook was sent.
- **Remaining tasks:** Configure `RESEND_WEBHOOK_SECRET` in deployment; test an actual endpoint against Resend's dashboard or replay feature after deployment. No local `.env` was changed.
- **Suggested Git commit:** `feat(webhooks): persist and verify Resend delivery events`
- **Next objectives:** Day 15 — database-backed campaign and delivery analytics.

## Phase 5 — Testing

- [x] **Day 16 — Unit testing**: Added focused unit coverage for request schemas, authentication service behavior, worker delivery idempotency, retry/backoff policy, and provider failure classification; retained the existing campaign and lead service tests.
- [x] **Day 17 — Integration and end-to-end testing**: Verified authenticated API flows and added a real Redis/Bull worker E2E path against PostgreSQL covering launch, delivery persistence, duplicate suppression, DLQ insertion, and recovery.

## Day 17 — Verification details

- **Topics completed:** API/database integration, Redis-backed Bull production and consumption, worker persistence, idempotency across queue jobs, DLQ insertion and recovery, and provider webhook persistence.
- **Features implemented:** Added an end-to-end test that launches a consented campaign recipient through the API, waits for a real Bull worker using the simulated provider, confirms a single persisted sent delivery, rejects repeat campaign launch, and verifies a second queued duplicate is skipped. It intentionally fails another worker job, checks the DLQ record and failed database state, re-enqueues it using enqueue-then-remove ordering, and verifies the delivery becomes sent. Vitest integration files now run serially because they share a PostgreSQL schema and some existing fixtures perform broad cleanup.
- **Files created:** `api/src/tests/worker.e2e.test.ts`.
- **Files modified:** `api/vitest.config.ts`, `api/tsconfig.json`, and this progress file.
- **Tests executed:** API TypeScript check passed; full API suite passed (61/61) with PostgreSQL and Redis/Bull available. Worker TypeScript check passed; worker unit suite passed (13/13). The worker E2E used the simulated provider; no live email was sent.
- **Remaining tasks:** Exercise the complete stack under Docker and deployment-like configuration during Day 18; add provider-hosted webhook replay testing after deployment.
- **Suggested Git commit:** `test: cover campaign worker and dlq end-to-end flows`
- **Next objectives:** Day 18 — Docker and deployment setup, health checks, persistent data, and environment configuration.

## Day 16 — Verification details

- **Topics completed:** Zod boundary validation, auth service outcomes, atomic idempotency decisions, stale-processing reclamation, permanent versus retryable provider errors, and exponential/throttle backoff behavior.
- **Features implemented:** Added a small injectable boundary to the delivery idempotency service so its state decisions can be unit tested without opening a database connection; extracted Bull's custom backoff callback into a pure function used by the queue and its tests; added signup/login/logout service tests and auth/campaign/lead/unsubscribe schema tests; extended provider tests for network failure and Resend's concurrent idempotency conflict.
- **Files created:** `api/src/tests/validators.test.ts`, `api/src/tests/user.service.test.ts`, `workers/src/services/idempotency.core.ts`, `workers/src/services/idempotency.service.test.ts`, `workers/src/services/retryPolicy.ts`, `workers/src/services/retryPolicy.test.ts`.
- **Files modified:** `workers/src/services/idempotency.service.ts`, `workers/src/lib/queue.ts`, `workers/src/services/emailProvider.service.test.ts`, `workers/package.json`, and this progress file.
- **Tests executed:** API TypeScript check passed; full API suite passed (59/59). Worker TypeScript check passed; worker test suite passed (13/13), including provider, idempotency, and retry policy tests.
- **Remaining tasks:** Integration and end-to-end testing across API, PostgreSQL, Redis/Bull, workers, webhook ingestion, and failure recovery.
- **Suggested Git commit:** `test: cover auth idempotency retries and validation`
- **Next objectives:** Day 17 — integration and end-to-end failure scenario testing.

## Phase 6 — Deployment and Operations

- [x] **Day 18 — Docker**: Built and verified API, worker, PostgreSQL, Redis, and Prisma production migrations with Docker Compose.
- [x] **Day 19 — Observability and performance**: Added structured logs, request and worker metrics, queue depth metrics, and worker readiness.
- [x] **Day 20 — Final integration**: Full backend tests passed; Docker, migrations, integrations, docs, and dependency security fixes verified.

## Day 18 - Docker and deployment (completed)

- **Audit:** Existing Compose already defined PostgreSQL, Redis, API, worker, and a migration service. PostgreSQL and Redis had named volumes and health checks; API `/ready` checks PostgreSQL and Redis. API and worker have separate packages and generated Prisma clients. The API Dockerfile's production `NODE_ENV` risked omitting Prisma CLI from the migration image; it also relied on a copied generated API client. Dockerfiles, Compose, and documentation were uncommitted before this work. The working tree also contains numerous in-progress backend and generated-client edits, which were preserved.
- **Changes made:** Updated `api/Dockerfile` to install Prisma CLI in a dedicated stage, generate the API client with Prisma 7 config, run `prisma migrate deploy` from that stage, and copy the generated API client into the runtime image. Kept worker dependencies independent and its generated client included through its source tree. Updated the Compose worker health check to monitor the worker container's main npm process. Rewrote `DOCKER.md` with networking, volumes, migration, startup, and operational commands.
- **Files modified:** `api/Dockerfile`, `compose.yaml`, `DOCKER.md`, and this progress file.
- **Commands executed:** `docker compose --env-file .env.example config --quiet`, `docker compose --env-file .env.example build`, and `docker compose -p outreachiq-day18 --env-file .env.example up -d`; inspected container logs and health; exercised API auth, campaign, lead, and launch endpoints; restarted API, worker, Redis, and PostgreSQL; ran one API container with an invalid JWT secret.
- **Verification performed:** Compose configuration validation and all three image builds passed. The API Prisma 7 client generated in the image; migration service applied all 11 checked-in migrations successfully. PostgreSQL, Redis, API, and worker reached healthy status; `/health` and `/ready` passed. Two simulated email jobs were enqueued through the API and processed by the worker; campaign stats confirmed persisted sent deliveries. API and worker restarts succeeded; Redis restarted healthy and API readiness recovered; PostgreSQL restarted healthy and the prior delivery remained persisted. A short `JWT_SECRET` was rejected at startup with the expected configuration error. Container logs confirmed migrations, worker startup and completion, and Redis/PostgreSQL persistence across restart.
- **Observed dependency notices:** npm reported 2 critical vulnerabilities in the API runtime dependency tree, 1 high vulnerability in the worker runtime tree, and 3 critical in the API stage that includes development dependencies. Dependency updates are left for a focused security review.
- **Files modified:** `api/Dockerfile`, `compose.yaml`, `DOCKER.md`, and this progress file. Smoke testing used isolated Compose project `outreachiq-day18` with fresh volumes; pre-existing `outreachiq_postgres-data` and `outreachiq_redis-data` volumes were left untouched. Test containers were stopped after verification; test volumes were retained.
- **Remaining tasks at the end of Day 18:** Day 19 observability and performance; Day 20 final integration and dependency review.
- **Next objectives:** Day 19 observability and performance.

## Day 19 - Observability and performance (completed)

- **Topics completed:** Structured service logs; API request IDs, status and duration logging; worker job outcome and timing logs; API and worker Prometheus-format metrics; Bull queue depth; worker health/readiness; dependency health checks; and safe error logging.
- **Features implemented:** API request logs use route templates and omit query strings and bodies. Logs avoid credentials, email addresses, message content, raw errors, and queue job IDs. API `/metrics` exposes request totals/duration summaries, process uptime, and email queue counts. Worker `:9100/health`, `/ready`, and `/metrics` endpoints report process/dependency status, job attempt totals/durations, and counts for email, campaign, and DLQ queues. Slow API requests (>= 1 second), API 5xx responses, Redis/cache errors, worker failures, and DLQ failures produce structured JSON log events. Compose uses worker readiness for its health check.
- **Files created:** API structured logger, request metrics, and request logging middleware; worker structured logger, metrics registry, and observability HTTP server.
- **Files modified:** API app/startup, error and rate-limit middleware, health routes, Redis client, campaign/lead cache repositories; worker startup, email worker, Redis client, shutdown, DLQ recovery command; Compose, worker Dockerfile, root `.env.example`, `DOCKER.md`, and this progress file.
- **Verification performed:** API and worker TypeScript checks passed. Compose configuration validation passed. Updated images built and the isolated stack reached healthy status. API and worker readiness returned healthy; both metrics endpoints responded with Prometheus-format counters and queue counts. A simulated API-launched job produced one worker completion and a 1.054-second duration; its delivery was persisted. Sampled logs were JSON and did not contain the test recipient address or message body. The isolated test stack was stopped afterward without deleting its test volumes or touching pre-existing volumes.
- **Tests:** No unit or full backend test suites were run during Day 19; those are scheduled for Day 20 final integration.
- **Remaining tasks:** Day 20 full backend tests and integrated feature verification were completed. Hosted error-monitoring and metrics collection still need a deployment-specific sink/scraper configuration; the services emit structured stdout/stderr logs and internal metrics endpoints.
- **Next objectives:** Day 20 final integration, security/dependency review, and documentation update.

## Day 20 - Final integration (completed)

- **Topics completed:** Full backend test run; campaign-to-worker integration; migration verification; Docker Compose health; API, worker, retry, idempotency, DLQ, unsubscribe, analytics, and webhook checks; README and deployment documentation.
- **Dependency review:** Ran npm audit and applied semver-safe updates, then added narrow overrides to pin `effect@3.22.1` and `uuid@11.1.1` under Prisma 7 and Bull 4. Both API and worker `npm audit` now report zero vulnerabilities. The UUID override preserves Bull 4's `uuid.v4()` CommonJS call; API and worker integration/unit suites passed with it.
- **Files modified:** `README.md`, `DEVELOPMENT_PROGRESS.md`, API and worker package manifests and lockfiles. Existing Docker, observability, and application work was preserved.
- **Commands and verification:** API suite passed (61/61), worker suite passed (13/13), API and worker TypeScript checks passed. `prisma migrate deploy` reported no pending migrations. Rebuilt the final API, migration, and worker images; all npm install stages reported zero vulnerabilities. PostgreSQL, Redis, API, and worker were healthy; API and worker readiness and metrics endpoints passed.
- **Remaining issues:** Select a hosted metrics/log collection target and configure live Resend credentials and provider webhook settings before public deployment.
- **Next objectives:** Integrate the frontend and run end-to-end product checks, then configure the chosen monitoring sink and deploy with production secrets and backups.

## Frontend integration (in progress)

- **Completed:** Connected campaign creation and editing to API campaign and lead assignment routes; launch, pause, and resume use campaign lifecycle endpoints. Added lead CRUD, consent recording, CSV import, and search. Added authenticated, campaign-scoped API routes and UI for Bull job status, manual retry of failed jobs, and DLQ recovery. Corrected paginated lead response handling, preserved lifecycle statuses, and used account analytics for dashboard totals. Preview auth is opt-in through `VITE_ENABLE_PREVIEW_MODE`; logout calls the API and clears local state. Added truthful empty states for data the current API cannot provide.
- **Files modified:** API queue/controller/routes and app registration; frontend campaign, lead, and job services/types/hooks/pages, campaign wizard, dashboard and analytics views, route splitting, status badge, `frontend/.env.example`, README, and this progress file.
- **Commands executed:** `npm.cmd run build` (passed, TypeScript and Vite production build); `npm.cmd run lint` (passed with one react-hook-form watch compatibility warning); API `npx.cmd tsc --noEmit` (passed); Compose config validation; isolated Compose build and smoke run using `.env.example`.
- **Verification:** API signup, consented lead creation, campaign assignment and launch, Bull enqueue, worker processing, persisted delivery stats, account-scoped job listing, retry and DLQ list routes, and DLQ recovery all passed against isolated Compose project `outreachiq-frontend`. A recovered simulated job was delivered and persisted. No external email was sent. Test containers were stopped and isolated test volumes retained. Frontend build chunks split by route; largest generated chunk is 417 kB, with no chunk-size warning. API and frontend TypeScript/build checks passed; frontend lint completed with two warnings.
- **Remaining integration work:** Add backend activity/time-series analytics endpoints and perform browser-level UI checks. Production sender, monitoring, hosting, and backups must be configured before deployment.
- **Remaining integration work:** Connect or clearly defer job history, retry and DLQ management; add backend activity/time-series analytics endpoints; complete browser-level auth-to-campaign-to-worker checks against the local Compose stack; reduce initial bundle size; then configure production sender, monitoring, hosting, and backups before deployment.
