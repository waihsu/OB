# Production Checklist

Use this before promoting OB beyond demo usage.

## Required Before Go-Live

- Run PostgreSQL on a managed or monitored host.
- Apply all migrations with `bun run db:migrate`.
- Confirm `bun run check:ops` sees `rate_limit_buckets` and `daily_report_signoffs`.
- Set `NODE_ENV=production`.
- Generate a fresh `BETTER_AUTH_SECRET` with `bun run auth:secret`.
- Set `BETTER_AUTH_URL=https://ob-api.hsuwai.workers.dev`.
- Set `CORS_ORIGINS=https://ob-player.pages.dev,https://ob-console.pages.dev,https://ob-api.hsuwai.workers.dev`.
- Set `PLAYER_APP_URL=https://ob-player.pages.dev` and `CONSOLE_APP_URL=https://ob-console.pages.dev`.
- Configure Resend with a verified sending domain, then set `RESEND_API_KEY` and `RESEND_FROM_EMAIL`.
- Set `UPLOADTHING_TOKEN` if wallet proof uploads are enabled.
- Set `HEALTH_CHECK_TOKEN` and use it for `/health/db` and `/health/ready`.
- Review the app rate limit defaults in `server/wrangler.jsonc`.
- Configure Cloudflare WAF/rate-limit rules for auth, upload, player write, and admin write endpoints.
- Set `PGSSLMODE=require` or the value required by the database host.
- Build the player and console with `VITE_SERVER_URL` set to the public API origin.
- For Cloudflare Pages, configure the same `VITE_SERVER_URL` as a Pages build environment variable for both player and console.
- For Cloudflare Workers, deploy the API from `server/wrangler.jsonc` and keep the Worker hostname in `BETTER_AUTH_URL`.
- Configure Pages custom domains:
  - `ob-player.pages.dev` for the player app.
  - `ob-console.pages.dev` for the admin console.
- Confirm console auth uses `/api/console/auth/*`.
- Confirm player auth uses `/api/player/auth/*`.
- Promote the first real admin with `bun run admin:promote`, or run `bun run seed` only after setting strong seed passwords for the real admin and demo accounts.
- Never run `bun run seed` in production with default development passwords.
- `bun run seed` must remain local-only; use `bootstrap:admin` for the approved
  production administrator and never use demo data to repair production.
- Run `bun run check:ops` from the repo root.
- Run `db:migrate:test` and `test:integration` only against a disposable local
  test database, with `RUN_INTEGRATION_TESTS=true` and
  `ALLOW_DESTRUCTIVE_TEST_DATABASE=true` set for that terminal session.
- Run `SMOKE_CONFIRM=1 bun run smoke:admin-flow` against a staging database first; confirm the output includes daily report sign-off details.
- Run `bun run load:test` from `server` against staging or a production-like local server, and record the recommended read-request worker result. Use an isolated staging database for authenticated bet and wallet load tests.
- Configure database backups and test restore on a non-production database.
- Set a database history/snapshot retention policy that is longer than the time
  needed to detect an incident; a short history window is not a backup.
- Keep production and test database credentials separate. Rotate a production
  database credential immediately if it appears in a chat, screenshot, log, or
  source file.

## Operational Minimums

- Health endpoint: `GET /health`
- Database health endpoint: `GET /health/db`
- Readiness endpoint: `GET /health/ready`
- Backup command: `cd server && bun run db:backup`
- Restore command: `cd server && RESTORE_CONFIRM=restore@<database>:<backup-file> BACKUP_FILE=... bun run db:restore`
- Production restore also requires `RESTORE_ALLOW_PRODUCTION=1`.
- Daily close sign-off is stored in `daily_report_signoffs` and should have a matching `report.daily.signoff` audit log.

## Security Review

- Admin users should use unique accounts.
- Viewer/operator/admin roles should be assigned by least privilege.
- Wallet request approval/rejection should be done through the console, not direct database writes.
- Manual wallet credit/debit should be restricted to trusted operators.
- Audit log should be reviewed for manual balance changes and settlement actions.
- Daily report sign-off should be reviewed after each business day close.
- Public client builds must not contain backend secrets.

## Performance Review

- Load test command: `cd server && bun run load:test`
- Keep list API calls paginated.
- Watch `/health/ready` pool stats:
  - `waitingCount > 0` means requests are waiting for DB connections.
  - `totalCount` near `DATABASE_POOL_MAX` for long periods means the DB or query load needs attention.
- Keep indexes in sync with new list filters.
- Run integration tests after changing wallet, bet, draw, settlement, or ledger logic.
- Re-run the load test after changing hosting, database pool size, rate limit settings, or heavy API logic.

## Not Production Ready Until These Are Decided

- Real payment provider integration or manual payment reconciliation policy.
- Rate limiting and IP/device monitoring strategy.
- Admin 2FA or stronger account protection.
- Database backup retention policy.
- Incident owner and restore approval process.
- Legal/compliance requirements for the operating region.
