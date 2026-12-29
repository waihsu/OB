# OB Handover Guide

This guide is for a buyer or operator taking over the project.

## Included Apps

- Player app: mobile-first player experience.
- Admin console: operators, reports, wallet review, draws, bets, support, audit.
- API server: auth, wallet, ledger, draw, bet, reports, realtime, health checks.

## Before First Real Use

1. Configure production secrets in hosting secret storage, not in `.env` files.
2. Apply database migrations.
3. Promote the first real admin.
4. Run the operational readiness check.
5. Run the staging smoke flow.
6. Run the load test and record the result.
7. Create a database backup and test restore on a non-production database.

## Core Commands

Install:

```sh
bun install
```

Build all apps:

```sh
bun run build
```

Apply migrations:

```sh
cd server
bun run db:migrate
```

Promote admin:

```sh
cd server
ADMIN_EMAIL=admin@example.com bun run admin:promote
```

PowerShell:

```powershell
cd server
$env:ADMIN_EMAIL="admin@example.com"; bun run admin:promote
```

Readiness check:

```sh
cd server
bun run check:ops
```

Smoke test:

```sh
cd server
SMOKE_CONFIRM=1 bun run smoke:admin-flow
```

Load test:

```sh
cd server
bun run load:test
```

Backup:

```sh
cd server
bun run db:backup
```

Restore drill:

```sh
cd server
RESTORE_CONFIRM=restore@neondb:ob-backup.dump BACKUP_FILE=/path/to/ob-backup.dump bun run db:restore
```

## Load Test Meaning

The load test reports requests per second, p50/p95/p99 latency, error rate, and a recommended read-request worker level. It does not represent real betting-user capacity because it only exercises health endpoints. The default pass criteria are:

- p95 latency at or below 1000ms.
- error rate at or below 1%.

The default model sends about one request per concurrent user per second. Local tests from one machine can hit single-IP rate limits before the app itself is saturated, so record whether rate limits were enabled, disabled, or raised for the test.

The result is valid only for the tested environment. Re-run it after changing hosting, database plan, database pool size, rate limits, or major API logic.

## Included Controls

- Role-based admin access.
- Player auth, email verification, password reset, Google login support.
- Wallet ledger rows for balance changes.
- Wallet request review flow.
- Audit logs for important admin actions.
- Daily report sign-off and CSV export.
- Database-backed rate limiting.
- Backup and guarded restore scripts.
- Health, database health, and readiness endpoints.

## Not Included Unless Added Later

- Admin 2FA.
- Automatic KPay/WavePay settlement verification.
- KYC, AML, and age verification.
- Region-specific legal review.
- Dedicated incident response team or managed operations contract.
