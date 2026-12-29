# OB API Server

The API is a Hono application that runs locally with Bun and in production as the `ob-api` Cloudflare Worker. It owns authentication, roles, draws, bets, game-specific limits, wallets, settlement, reporting, support chat, audit logs, and realtime events.

## Local Development

```sh
bun install
Copy-Item .env.example .env
bun run db:migrate
bun run dev
```

The local API listens on `http://localhost:3000` by default. Keep `DATABASE_URL`, `BETTER_AUTH_SECRET`, application origins, and rate-limit settings in `server/.env`; use [.env.example](.env.example) as the complete variable reference.

Production uses a restricted database role. Set `DATABASE_RUNTIME_ROLE` to the same username embedded in the Worker `DATABASE_URL`; the runtime rejects an owner-role URL when the two do not match. Keep `DATABASE_OWNER_URL` only on a trusted maintenance machine: Drizzle migrations, backups, restores, and runtime-role provisioning prefer it when present. Never set `DATABASE_OWNER_URL` in the deployed Worker.

Generate a local auth secret with:

```sh
bun run auth:secret
```

## Core Commands

| Task | Command |
| --- | --- |
| Type-check | `bun run type-check` |
| Unit tests | `bun run test` |
| Integration tests | `bun run test:integration` |
| Generate migration | `bun run db:generate` |
| Apply migration | `bun run db:migrate` |
| Verify runtime DB permissions | `bun run db:verify-runtime-role` |
| Operational readiness | `bun run check:ops` |
| Create or reset the production administrator | `bun run bootstrap:admin` |
| Promote first admin | `ADMIN_EMAIL=admin@example.com bun run admin:promote` |
| Local Worker preview | `bun run dev:worker` |
| Deploy Worker | `bun run deploy:worker` |
| Backup database | `bun run db:backup` |

## Load Testing

`bun run load:test` exercises only the read-only health endpoints. Its result is a
**read-request worker baseline**, not a real betting-user capacity figure. Use a
separate staging database and test accounts before testing authenticated dashboard,
bet, or wallet workflows.

The script refuses the production API by default. A deliberate, read-only
production baseline requires an explicit flag:

```powershell
$env:LOAD_TEST_BASE_URL="https://ob-api.hsuwai.workers.dev"
$env:LOAD_TEST_ALLOW_PRODUCTION="true"
bun run load:test
```

The 2026-07-12 production baseline passed 100 request workers at approximately
92 requests/second with 0% errors and 380 ms p95. This must not be interpreted
as 100 concurrent betting users.

PowerShell example for first-admin promotion:

```powershell
$env:ADMIN_EMAIL="admin@example.com"; bun run admin:promote
```

## Database And Tests

Drizzle migrations are stored in `drizzle/` and are the source of truth for database evolution. Always apply migrations from a trusted machine against the intended database.

```sh
bun run db:migrate
```

Integration tests and test migrations reset tables, so they are disabled by
default. They must use an isolated database whose name ends in `_test` or
`-test`. Localhost is required unless a separate, isolated remote test database
is deliberately approved.

```powershell
$env:TEST_DATABASE_URL="postgres://postgres:postgres@localhost:5432/ob_test"
$env:RUN_INTEGRATION_TESTS="true"
$env:ALLOW_DESTRUCTIVE_TEST_DATABASE="true"
bun run db:migrate:test
bun run test:integration
```

Never point `TEST_DATABASE_URL` at the application database, and never put the
test confirmations in a shared or production environment file. A remote test
database additionally requires `ALLOW_REMOTE_INTEGRATION_TESTS=true`.

For a controlled security drill, use a short-lived, schema-only Neon branch:

1. Copy `security-test.env.example` to the ignored `security-test.env` file.
2. In that branch, create a fresh database named `ob_security_test` owned by
   `neondb_owner`. Do not use the schema-only clone's `neondb` database.
3. Paste only the new database's owner connection string into
   `TEST_DATABASE_URL`.
4. Run `bun --env-file=security-test.env run db:migrate:test`, then
   `bun run test:security`.

This command deliberately truncates the test branch before and after every
case. It refuses the production target. Do not place a production URL in the
file.

`db:push` is blocked in production and also requires explicit confirmation for
remote development branches. Generate and review a migration, take a backup,
apply it with `db:migrate`, re-sync the runtime permissions, then deploy the
matching Worker.

## Production Runtime Database Role

The Worker should use a dedicated login role rather than the database owner.
`bun run db:provision-runtime-role` grants the application only `SELECT`,
`INSERT`, and `UPDATE` across application tables, plus narrowly required
`DELETE` access for sessions, verification records, player push tokens, and
expired rate-limit buckets. It explicitly excludes Drizzle's migration ledger.
It does not grant schema creation, `TRUNCATE`, database ownership, or role
management.

For Neon, create the login role and password in the Neon Console. From a
trusted maintenance machine, keep `DATABASE_URL` set to `ob_runtime` and
`DATABASE_OWNER_URL` set to the owner connection. Then run:

```powershell
$env:RUNTIME_DB_ROLE_CONFIRM="ob_runtime@your_database_name"
$env:RUNTIME_DB_ROLE_APPLY="1"
bun run db:provision-runtime-role
bun run db:verify-runtime-role
```

Re-run both commands after every migration, because a migration can introduce a
new table. The Worker uses only the `ob_runtime` connection string. Keep the
owner URL only on the trusted maintenance machine for approved migrations,
backups, and incident recovery. The restricted role still needs to update
legitimate financial rows, so it reduces blast radius but does not replace
credential rotation, backups, or application authorization.

## Production Administrator

`bun run seed` is intentionally development-only. It creates demo accounts and refuses to run when `NODE_ENV=production`.
It also refuses every remote database target, even if a local `.env` accidentally
sets `NODE_ENV=development`.

Use `bun run bootstrap:admin` to create or reset exactly one production administrator. It never creates demo accounts, does not alter an existing wallet balance, and requires an explicit email confirmation. Set the variables in the uncommitted `server/.env` file or a one-time terminal session—never in Git:

```powershell
$env:BOOTSTRAP_ADMIN_NAME="Admin"
$env:BOOTSTRAP_ADMIN_EMAIL="admin@example.com"
$env:BOOTSTRAP_ADMIN_PASSWORD="use-a-new-strong-password"
$env:BOOTSTRAP_ADMIN_CONFIRM="admin@example.com"
$env:BOOTSTRAP_KPAY_ACCOUNT_NAME="OB KPay"
$env:BOOTSTRAP_KPAY_PHONE="09xxxxxxxxx"
$env:BOOTSTRAP_WAVEPAY_ACCOUNT_NAME="OB WavePay"
$env:BOOTSTRAP_WAVEPAY_PHONE="09xxxxxxxxx"
bun run bootstrap:admin
Remove-Item Env:BOOTSTRAP_ADMIN_NAME,Env:BOOTSTRAP_ADMIN_EMAIL,Env:BOOTSTRAP_ADMIN_PASSWORD,Env:BOOTSTRAP_ADMIN_CONFIRM,Env:BOOTSTRAP_KPAY_ACCOUNT_NAME,Env:BOOTSTRAP_KPAY_PHONE,Env:BOOTSTRAP_WAVEPAY_ACCOUNT_NAME,Env:BOOTSTRAP_WAVEPAY_PHONE
```

The bootstrap command creates or updates the administrator and two player-facing
payment accounts (`KPay` and `WavePay`). Their labels and player instructions can
be customized with the matching `BOOTSTRAP_*_LABEL` and `BOOTSTRAP_*_INSTRUCTIONS`
variables in `.env`. It does not print account names or phone numbers.

Before running it, verify `server/.env` targets the same production database configured as the Worker's `DATABASE_URL` secret.

## API Boundaries

- Console auth: `/api/console/auth/*`
- Player auth: `/api/player/auth/*`
- Console operations: `/admin/*`
- Player product API: `/player/*`
- Health: `/health`, `/health/db`, `/health/ready`

Route modules in `src/modules/*/routes.ts` are the API source of truth. This keeps this README from becoming an outdated endpoint catalog.

Important current routes include:

| Area | Examples |
| --- | --- |
| Player bootstrap | `GET /player/me`, `GET /player/dashboard` |
| Bets | `POST /player/bets`, `POST /player/bets/batch`, `POST /admin/bets/:id/cancel` |
| Limits | `GET|PUT /admin/bet-limits/active/:gameType`, `GET /player/bet-limits/active/:gameType` |
| Support | `GET /player/support-chat`, `POST /player/support-chat/messages`, `POST /admin/support-chat/threads/:id/close`, `POST /admin/support-chat/threads/:id/reopen` |
| Realtime | `GET /player/events`, `GET /admin/events` |

The legacy active-limit endpoints without `:gameType` remain mapped to 2D for backward compatibility. New UI code must call the game-specific routes.

## Operational Invariants

- The server resolves a draw's game type and applies the active 2D or 3D limit; clients do not submit authoritative odds.
- Current fallback defaults are 2D `x80` and 3D `x500`. Saving a limit in Console creates the audited configuration for that specific game.
- Role ranking is `admin > operator > viewer`; permissions are checked at routes and actions are written to audit logs.
- Wallet and bet writes use validated, server-side business logic. Do not edit balances directly in SQL during normal operation.
- Closed support threads reject new messages. Reopening is refused when the player already has another open support thread.

## Production Worker

The Worker configuration is [wrangler.jsonc](wrangler.jsonc). Runtime secrets belong in Cloudflare, never in Git:

```sh
wrangler secret put DATABASE_URL
wrangler secret put BETTER_AUTH_SECRET
wrangler secret put RESEND_API_KEY
wrangler secret put RESEND_FROM_EMAIL
wrangler secret put UPLOADTHING_TOKEN
wrangler secret put HEALTH_CHECK_TOKEN
```

Run `bun run check:ops` before release and verify the protected readiness endpoint after deployment. The full release, backup, restore, and incident procedures are in [../docs/PRODUCTION_RUNBOOK.md](../docs/PRODUCTION_RUNBOOK.md).
