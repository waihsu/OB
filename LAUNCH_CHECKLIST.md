# Launch Checklist

Use this checklist before every public demo or production launch. Do not paste real secrets into this file, tickets, screenshots, or commit messages.

## 1. Scope And Compliance

- [ ] Confirm whether this is a portfolio demo, controlled demo, or real-money production launch.
- [ ] Confirm betting/payment use is legal for the target users and location.
- [ ] Prepare terms, privacy policy, age restriction, payment rules, withdrawal rules, and responsible-use policy before any real-money launch.
- [ ] Review the in-app privacy policy and terms templates before public use.
- [ ] Keep demo/admin accounts separate from private operator accounts.

## 2. Source And Quality Gates

Run from the repository root:

```sh
bun run lint
bun run type-check
bun run test
bun run --cwd server test:integration
bun run --cwd server load:test
bun run build
```

Expected result:

- [ ] Lint passes.
- [ ] Type-check passes.
- [ ] Unit tests pass.
- [ ] Integration tests pass against a dedicated test database whose URL includes `test`.
- [ ] Read baseline passes against staging or a production-like local server, and the recommended request-worker result is recorded.
- [ ] Authenticated dashboard/bet/wallet load testing has passed against a separate staging database before making a real-user capacity claim.
- [ ] Production build passes for `server`, `player`, `console`, and `shared`.

## 3. Database Migration And Backup

Before deploy:

```sh
cd server
bun run db:migrate
bun run check:ops
```

Confirm:

- [ ] Production `DATABASE_URL` points to the correct database.
- [ ] Latest migrations are applied, including `rate_limit_buckets` and `daily_report_signoffs`.
- [ ] `bun run check:ops` returns `"ok": true`.
- [ ] `pg_dump` and `pg_restore` are installed and available on PATH for backup/restore scripts.
- [ ] A fresh backup has been created and restore has been tested on a non-production database.

Backup command:

```sh
cd server
bun run db:backup
```

Restore drill, non-production only:

```sh
cd server
RESTORE_CONFIRM=1 BACKUP_FILE=/path/to/ob-backup.dump bun run db:restore
```

PowerShell:

```powershell
cd server
$env:RESTORE_CONFIRM="1"; $env:BACKUP_FILE="/path/to/ob-backup.dump"; bun run db:restore
```

## 4. Server Production Environment

Confirm these are set in production secret storage, not committed `.env` files:

- [ ] `DATABASE_URL`
- [ ] `BETTER_AUTH_SECRET`
- [ ] `BETTER_AUTH_URL`
- [ ] `CORS_ORIGINS`
- [ ] `PLAYER_APP_URL`
- [ ] `CONSOLE_APP_URL`
- [ ] `GOOGLE_CLIENT_ID`
- [ ] `GOOGLE_CLIENT_SECRET`
- [ ] `RESEND_API_KEY`
- [ ] `RESEND_FROM_EMAIL`
- [ ] `UPLOADTHING_TOKEN`
- [ ] `HEALTH_CHECK_TOKEN`

Confirm server production vars:

- [ ] `NODE_ENV=production`
- [ ] `RATE_LIMIT_ENABLED=true`
- [ ] `RATE_LIMIT_STORE=database`
- [ ] `BETTER_AUTH_URL` is not localhost.
- [ ] `CORS_ORIGINS` contains only real production origins.
- [ ] `PLAYER_APP_URL` and `CONSOLE_APP_URL` are production URLs.

## 5. Frontend Production Environment

Player app:

- [ ] `VITE_SERVER_URL` points to the production API origin.
- [ ] `VITE_ENABLE_GOOGLE_LOGIN=true` only if Google OAuth is configured on the server.
- [ ] `VITE_ENABLE_DEMO_LOGIN=false` for real-money production; public portfolio demos may set it to `true` only with demo-only accounts.

Console app:

- [ ] `VITE_SERVER_URL` points to the production API origin.
- [ ] `VITE_ENABLE_DEMO_LOGIN=false` for real-money production; public portfolio demos may set it to `true` only with demo-only accounts.

## 6. Google OAuth

Google Cloud Console:

- [ ] Authorized redirect URI is `${BETTER_AUTH_URL}/api/player/auth/callback/google`.
- [ ] Authorized JavaScript origins include the player app origin.
- [ ] OAuth consent screen is configured for the expected user audience.

Smoke test:

- [ ] Player can click Continue with Google.
- [ ] Google returns to the player app.
- [ ] Player session is created.
- [ ] Console admin login is still email/password only.

## 7. Email And Uploads

Email:

- [ ] Resend domain is verified.
- [ ] `RESEND_FROM_EMAIL` uses a verified sender/domain.
- [ ] Player signup verification email is delivered.
- [ ] Forgot password email is delivered.
- [ ] Reset password invalidates old sessions.

Uploads:

- [ ] `UPLOADTHING_TOKEN` is configured.
- [ ] `UPLOADTHING_CALLBACK_URL` points to the production API callback.
- [ ] Player deposit proof upload succeeds.
- [ ] Uploaded proof URL is visible to admin review flow.

## 8. Production Smoke Test

API:

- [ ] `GET /health` returns healthy.
- [ ] `GET /health/db` returns healthy.
- [ ] Protected readiness endpoint works only with the configured health token.

Player:

- [ ] Email signup creates a player wallet with zero balance.
- [ ] Email verification works.
- [ ] Email login works.
- [ ] Google login works, if enabled.
- [ ] Player can view open draws.
- [ ] Player can place a valid bet.
- [ ] Player cannot place a bet above wallet balance.
- [ ] Player cannot bet on blocked numbers.
- [ ] Player can create a deposit request with proof.
- [ ] Player can create a withdrawal request only with sufficient balance.
- [ ] Support chat can send and display messages.

Console:

- [ ] Admin/operator/viewer roles behave correctly.
- [ ] Admin can create a player with a strong password.
- [ ] Operator can create and close a draw.
- [ ] Operator can set result and settle a draw.
- [ ] Wallet credit/debit creates correct ledger rows.
- [ ] Batch bet ledger rows show sequential `balanceAfter` values.
- [ ] Admin can approve/reject wallet requests.
- [ ] Admin can update global bet limits.
- [ ] Admin can block or cap a specific number.
- [ ] Audit log records key admin actions.
- [ ] Admin can sign off a daily report once, and the signed snapshot appears in reports/audit.
- [ ] Staging smoke flow prints daily report sign-off details.

## 9. Security Review

- [ ] No real secrets are committed.
- [ ] `.env`, `.dev.vars`, backups, dumps, private keys, and local logs are ignored by Git.
- [ ] Demo credential hints are disabled for real-money production builds, or limited to demo-only accounts for public portfolio demos.
- [ ] Demo console account remains read-only if demo mode is ever enabled.
- [ ] `BETTER_AUTH_SECRET` is at least 32 characters and unique for production.
- [ ] Any secret shown in chat, screenshots, commits, logs, or tickets has been rotated.
- [ ] Admin accounts use strong unique passwords.
- [ ] Old test/demo accounts are removed or locked before real launch.

## 10. Deploy

Suggested order:

1. Run quality gates.
2. Create database backup.
3. Apply database migrations.
4. Deploy API server.
5. Deploy player app.
6. Deploy console app.
7. Run production smoke test.
8. Monitor logs, errors, and database health.

Commands:

```sh
bun run build
bun run --cwd server db:migrate
bun run --cwd server deploy:worker
bun run deploy:player:pages
bun run deploy:console:pages
```

## 11. Rollback Plan

- [ ] Know the previous API deployment/version.
- [ ] Know the previous player and console deployments.
- [ ] Keep the latest database backup available.
- [ ] Document whether the latest migration is backward compatible.
- [ ] If rollback is required, stop new writes first if data consistency is at risk.

## 12. Post-Launch Monitoring

First hour:

- [ ] Watch API logs and error rate.
- [ ] Watch database connection pool usage.
- [ ] Watch auth failures and Google OAuth callback errors.
- [ ] Watch wallet request creation/review flow.
- [ ] Watch bet placement and settlement errors.
- [ ] Confirm backup schedule is active.

First day:

- [ ] Review audit logs.
- [ ] Review unusual wallet/bet activity.
- [ ] Review rate-limit bucket volume.
- [ ] Confirm email deliverability.
- [ ] Confirm support messages are reachable by admins.

## 13. Handover

- [ ] Share [`docs/HANDOVER_GUIDE.md`](docs/HANDOVER_GUIDE.md) with the buyer/operator.
- [ ] Share the latest load-test result and the exact hosting/database environment used for the test.
- [ ] Confirm skipped items are explicitly accepted: admin 2FA, automatic payment verification, KYC/AML/age verification, and region-specific legal review.
