# Production Runbook

This runbook covers the operational path for OB after local/demo usage.

## Deploy

1. Install dependencies.

```sh
bun install
```

2. Configure `server/.env` from `server/.env.example`.

3. Configure the player and console build environment.

```sh
VITE_SERVER_URL=https://ob-api.hsuwai.workers.dev
```

4. Build shared/server/clients.

```sh
bun run build
```

5. Apply database migrations.

```sh
cd server
bun run db:migrate
```

6. Start the server process.

```sh
bun run src/index.ts
```

7. Check readiness.

```sh
curl -f http://localhost:3000/health/ready \
  -H "x-health-check-token: <HEALTH_CHECK_TOKEN>"
```

For Cloudflare Pages and Cloudflare Workers deployment, see [Cloudflare deployment](CLOUDFLARE_DEPLOYMENT.md).

## Operational Readiness Check

Run this before every production deploy and after changing environment variables.

```sh
bun run check:ops
```

The command fails on missing required env, unreachable database, unsafe production auth/CORS settings, or missing production-critical tables such as `rate_limit_buckets` and `daily_report_signoffs`. It warns if PostgreSQL client tools are not installed.

Run integration tests with a disposable migrated database before release:

```sh
TEST_DATABASE_URL=postgres://localhost:5432/ob_test \
RUN_INTEGRATION_TESTS=true \
ALLOW_DESTRUCTIVE_TEST_DATABASE=true \
bun run --cwd server db:migrate:test

TEST_DATABASE_URL=postgres://localhost:5432/ob_test \
RUN_INTEGRATION_TESTS=true \
ALLOW_DESTRUCTIVE_TEST_DATABASE=true \
bun run --cwd server test:integration
```

Do not set those confirmations in a production environment. Remote test
databases require one more deliberate confirmation:
`ALLOW_REMOTE_INTEGRATION_TESTS=true`.

## Backups

Create a compressed custom-format PostgreSQL backup:

```sh
cd server
bun run db:backup
```

Optional backup directory:

```sh
BACKUP_DIR=/var/backups/ob bun run db:backup
```

PowerShell:

```powershell
$env:BACKUP_DIR="D:\backups\ob"; bun run db:backup
```

The script uses `pg_dump`, so PostgreSQL client tools must be installed on the host.

## Restore

Restore is destructive and is blocked unless explicitly confirmed.

Staging or local:

```sh
cd server
RESTORE_CONFIRM=restore@neondb:ob-backup.dump BACKUP_FILE=/path/to/ob-backup.dump bun run db:restore
```

PowerShell:

```powershell
$env:RESTORE_CONFIRM="restore@neondb:ob-backup.dump"; $env:BACKUP_FILE="D:\backups\ob\ob-backup.dump"; bun run db:restore
```

Production requires an additional incident-only confirmation:

```sh
RESTORE_CONFIRM=restore@neondb:ob-backup.dump RESTORE_ALLOW_PRODUCTION=1 BACKUP_FILE=/path/to/ob-backup.dump bun run db:restore
```

After restore:

```sh
bun run db:migrate
bun run check:ops
```

## Smoke Test

Run this against staging after migrations and before promoting a release.

```sh
cd server
SMOKE_CONFIRM=1 bun run smoke:admin-flow
```

The smoke flow exercises admin promotion assumptions, wallet request approval, bet placement, result entry, settlement, daily report sign-off, and sign-off audit logging.

## Load Test

Run this against staging or a local production-like server after migrations and smoke tests.

```sh
cd server
bun run load:test
```

PowerShell with custom settings:

```powershell
$env:LOAD_TEST_BASE_URL="http://localhost:3000"
$env:LOAD_TEST_CONCURRENCY_LEVELS="10,25,50,100,150,200"
$env:LOAD_TEST_DURATION_SECONDS="10"
$env:LOAD_TEST_REQUEST_INTERVAL_MS="1000"
$env:LOAD_TEST_MAX_P95_MS="1000"
$env:LOAD_TEST_MAX_ERROR_RATE_PERCENT="1"
bun run load:test
```

The script reports requests per second, p50/p95/p99 latency, error rate, and a recommended **read-request worker** level. The default model assumes each worker makes about one request per second. It only uses `/health` and protected `/health/db`, so its result is not a real active-player or betting capacity claim.

The script refuses `https://ob-api.hsuwai.workers.dev` unless the run is deliberately opted in:

```powershell
$env:LOAD_TEST_BASE_URL="https://ob-api.hsuwai.workers.dev"
$env:LOAD_TEST_ALLOW_PRODUCTION="true"
bun run load:test
```

The 2026-07-12 production read baseline passed 100 request workers at approximately 92 requests/second, with 0% errors and 380 ms p95. Run authenticated dashboard, bet, and wallet load tests only against a separate staging database with disposable test accounts.

For local single-machine capacity tests, many concurrent users all appear as one IP address. If the goal is raw app/database capacity rather than rate-limit behavior, run the temporary test server with high test-only rate limits or `RATE_LIMIT_ENABLED=false`, and keep production rate limits enabled for real deployment.

Treat the result as an environment-specific capacity check, not a permanent production guarantee. Re-run it after changing hosting, database size, pooling, rate limits, or heavy business logic.

## Rollback

1. Stop the new server process.
2. Start the previous application build.
3. Check `GET /health/ready`.
4. If database migration rollback is required, restore the pre-deploy backup into a non-production database first and verify it.
5. Restore production only during an approved incident using the guarded restore command.

## Incident Checks

- If users cannot log in, verify the app-specific auth routes:
  - Console: `/api/console/auth/*`
  - Player: `/api/player/auth/*`
- If list pages are slow, check database CPU, index usage, and `/health/ready` pool stats.
- If settlement or cancellation was retried, verify ledger entries and audit logs before doing manual wallet adjustments.
- If daily close sign-off fails, verify `daily_report_signoffs`, report audit logs, and whether the report date was already signed.
- If backup fails, verify `pg_dump` is installed and `DATABASE_URL` points to the intended database.

## Suspected Database Credential Exposure

Treat a copied connection string as exposed. Do not wait for attribution before
containing access.

1. Pause non-essential production writes and create a backup or a read-only
   forensic branch if the recovery window still permits it.
2. Rotate the database password in Neon. Do not paste the new URL into tickets,
   chat, Git, screenshots, or commands that print it.
3. Update the local, uncommitted `server/.env` only on the trusted operator
   machine.
4. Set the new value interactively as the Worker's `DATABASE_URL` secret:

   ```sh
   cd server
   bunx wrangler secret put DATABASE_URL --config wrangler.jsonc
   ```

5. Deploy the Worker, then check `/health/ready` with the health-check token.
6. Change the passwords for affected administrator accounts and invalidate
   sessions if auth credentials might also have been exposed.
7. Record the incident time window, backup/restore decision, and the rotated
   credential identifiers in a private incident record. Never record secret
   values.

After immediate containment, move the Worker to a dedicated runtime database
role with `bun run db:provision-runtime-role`. Keep the owner connection for
migrations and incident maintenance only; the running Worker should not have
schema or `TRUNCATE` privileges.

Cloudflare Worker logs cannot show direct PostgreSQL connections. A missing API
write in Worker logs therefore narrows an incident to database-console access,
direct database credentials, or an approved maintenance command; it does not
identify the actor by itself.
