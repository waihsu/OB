To install dependencies:
```sh
bun install
```

Create `server/.env` from `server/.env.example` and set `DATABASE_URL` plus a real `BETTER_AUTH_SECRET`.

To generate a Better Auth secret:
```sh
bun run auth:secret
```

To generate Better Auth Drizzle schema and create/apply PostgreSQL migrations:
```sh
bun run auth:generate
bun run db:generate
bun run db:migrate
```

After the first admin signs up through Better Auth, promote that user manually when needed:
```sh
ADMIN_EMAIL=admin@example.com bun run admin:promote
```
PowerShell:
```powershell
$env:ADMIN_EMAIL="admin@example.com"; bun run admin:promote
```

For local development or controlled demo setup, seed the standard accounts:
```sh
bun run seed
```

The seed script is idempotent. It creates or updates:

- `SEED_ADMIN_EMAIL` as the active `admin` account.
- `demo.admin@mail.hsuwai.space` as an active read-only `viewer`.
- `demo.player@mail.hsuwai.space` as a verified player account with demo wallet balance.

For production or public demos, set explicit passwords before running the seed. The script refuses missing passwords when `NODE_ENV=production`.

```powershell
$env:SEED_ADMIN_PASSWORD="strong-admin-password"
$env:DEMO_ADMIN_PASSWORD="strong-demo-admin-password"
$env:DEMO_PLAYER_PASSWORD="strong-demo-player-password"
bun run seed
```

To run:
```sh
bun run dev
```

open http://localhost:3000

To run tests:
```sh
bun run test
```

To run database integration tests, point them at a dedicated test database whose URL includes `test`:
```sh
TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/ob_test bun run test:integration
```
PowerShell:
```powershell
$env:TEST_DATABASE_URL="postgres://postgres:postgres@localhost:5432/ob_test"; bun run test:integration
```

Run migrations against that test database before the first integration test run:
```powershell
$env:DATABASE_URL="postgres://postgres:postgres@localhost:5432/ob_test"; bun run db:migrate
```

To insert and run one end-to-end admin smoke flow against the configured database:
```sh
SMOKE_CONFIRM=1 bun run smoke:admin-flow
```
PowerShell:
```powershell
$env:SMOKE_CONFIRM="1"; bun run smoke:admin-flow
```

To run a lightweight API capacity check against the configured server:
```sh
bun run load:test
```
PowerShell with custom levels:
```powershell
$env:LOAD_TEST_CONCURRENCY_LEVELS="10,25,50,100,150,200"; bun run load:test
```

Auth routes are app-scoped so console and player sessions do not share cookies:

- Console: `/api/console/auth/*`
- Player: `/api/player/auth/*`
- Legacy CLI compatibility: `/api/auth/*`

Operational readiness:

```sh
bun run check:ops
```

For production, keep `RATE_LIMIT_ENABLED=true`, set `RATE_LIMIT_STORE=database`, and run migrations so the `rate_limit_buckets` table exists before deploy. Local development can keep `RATE_LIMIT_STORE=memory`.

Cloudflare Worker deployment:

```sh
bun run dev:worker
bun run deploy:worker
```

Set production Worker secrets with Wrangler before deploy:

```sh
wrangler secret put DATABASE_URL
wrangler secret put BETTER_AUTH_SECRET
wrangler secret put BETTER_AUTH_URL
wrangler secret put CORS_ORIGINS
wrangler secret put PLAYER_APP_URL
wrangler secret put CONSOLE_APP_URL
wrangler secret put RESEND_API_KEY
wrangler secret put RESEND_FROM_EMAIL
wrangler secret put UPLOADTHING_TOKEN
wrangler secret put HEALTH_CHECK_TOKEN
```

Database backup:

```sh
bun run db:backup
```

Database restore is destructive and requires confirmation:

```sh
RESTORE_CONFIRM=1 BACKUP_FILE=/path/to/ob-backup.dump bun run db:restore
```

## Backend structure

```txt
src/
  app.ts                 # Hono app composition
  index.ts               # runtime entrypoint and lifecycle hooks
  config/                # environment parsing and typed config
  database/              # Drizzle/PostgreSQL clients, schema, health helpers
    schema/              # Drizzle schema files generated from Better Auth and app modules
  http/middleware/       # reusable HTTP middleware
  lib/                   # integration-facing adapters and shared app libraries
    auth.ts              # Better Auth CLI compatibility export
  lifecycle/             # process startup/shutdown wiring
  modules/
    admin/               # role/status management and admin route composition
    auth/                # Better Auth config and auth routes
    audit/               # immutable admin action logs
    bet/                 # bet placement, listing, cancellation
    bet-limit/           # active bet limit configuration
    draw/                # draw lifecycle and manual result entry
    health/              # health/readiness routes
    player/              # player-facing API and realtime events
    realtime/            # admin realtime events
    root/                # small public/root routes
    settlement/          # idempotent draw settlement
    wallet/              # wallet adjustments and ledger reads
    wallet-request/      # deposit/withdrawal request workflow
```

For new features, create `src/modules/<feature>/` and keep its route registration, service logic, repository/database access, and validation schemas together inside that module. Shared infrastructure belongs outside modules only when multiple modules truly reuse it.

## Admin API

All `/admin/*` routes require an active profile. Roles are ranked `admin > operator > viewer`.

- `GET /admin/profiles`, `PUT /admin/profiles/:userId` require `admin`.
- `GET /admin/users`, `POST /admin/users` require `admin`.
- `POST /admin/draws`, `POST /admin/draws/:id/close`, `POST /admin/draws/:id/result`, `POST /admin/draws/:id/settle` require `operator`.
- `POST /admin/wallets/:userId/adjust`, `POST /admin/bets`, `POST /admin/bets/:id/cancel` require `operator`.
- `POST /admin/wallet-requests/:id/review` requires `operator`.
- `PUT /admin/bet-limits/active` requires `admin`.
- `GET /admin/draws`, `GET /admin/bets`, `GET /admin/ledger`, `GET /admin/audit`, `GET /admin/wallet-requests`, `GET /admin/bet-limits/active`, `GET /admin/events` require `viewer`.

Player routes are mounted at `/player/*` and require a Better Auth session without an inactive/suspended admin profile restriction.

Amounts are stored as integer minor units. Odds are integer multipliers.
