# OB

> **Educational project only.** This is a personal prototype created for learning, experimentation, and portfolio purposes. It is not intended for real-money, production, betting, gambling, financial, or regulated use.

## Educational Purpose

This project is created and published for educational, experimentation, and portfolio purposes only.

It is a personal prototype built to practice and demonstrate full-stack application development, system architecture, authentication, authorization, database design, wallet and ledger modeling, API development, audit logging, and deployment workflows.

This project is not operated as a real-money service and is not intended for production betting, gambling, financial transactions, or regulated business use. It was not created for any specific customer, organization, or commercial operation.

Any accounts, URLs, configuration values, payment flows, and example data included in this repository are for local development and demonstration only. Do not use this project with real money, real payment accounts, real personal information, or production traffic without proper legal, security, privacy, and compliance reviews.


OB is a Bun monorepo for a 2D/3D draw product. It contains a player-facing web app, an operations console, and a Cloudflare-hosted API.

> This repository is a product and engineering demonstration. Do not use it for real-money or regulated betting without legal review, age/identity controls, payment compliance, responsible-use controls, and an independent security review.

> **Private proprietary software.** This repository is not open source. See
> [LICENSE](LICENSE) before copying, using, or distributing any part of it.

## Live Services

| Surface | URL |
| --- | --- |
| Player app | https://ob-player.pages.dev |
| Operations console | https://ob-console.pages.dev |
| API health | https://ob-api.hsuwai.workers.dev/health |

## What Is Included

- 2D and 3D draw creation, result entry, settlement, cancellation, and player bet placement.
- Game-specific active bet limits. The current code defaults to 2D `x80` and 3D `x500`; Console administrators can store separate values for each game.
- Wallet balances, immutable ledger entries, deposit/withdrawal requests, payment accounts, and operational review actions.
- Player and console auth scopes, role-based console access (`admin`, `operator`, `viewer`), audit logs, email verification, password reset, and optional Google sign-in.
- Player support chat with close/reopen controls, realtime refresh, and an operator support workspace.
- Player mobile flows for home, bets, tickets, wallet, results, profile/security, and support.
- Cloudflare Worker API, Cloudflare Pages frontends, Neon/PostgreSQL through Drizzle, and Wrangler deployment scripts.

## Architecture

```txt
ob-player.pages.dev   -> Cloudflare Pages (player/)
ob-console.pages.dev  -> Cloudflare Pages (console/)
ob-api.hsuwai.workers.dev    -> Cloudflare Worker (server/)
                              |
                              +-> PostgreSQL / Neon
                              +-> Better Auth, Resend, UploadThing
```

```txt
.
├── player/      React + Vite player application
├── console/     React + Vite operations console
├── server/      Hono API, Drizzle schema/migrations, Worker entrypoint
├── shared/      Shared TypeScript types and validation helpers
├── docs/        Deployment, production, and handover documents
└── .github/     CI/CD workflow for main
```

## Requirements

- Bun `1.2.4` (the pinned package manager version)
- PostgreSQL-compatible database for local development or a configured Neon database
- Cloudflare account and Wrangler auth for production deployment

## Local Setup

1. Install workspace dependencies.

   ```sh
   bun install
   ```

2. Copy and fill the environment templates. Never commit the resulting `.env` files.

   ```sh
   Copy-Item server/.env.example server/.env
   Copy-Item player/.env.example player/.env
   Copy-Item console/.env.example console/.env
   ```

   On macOS/Linux, use `cp` instead of `Copy-Item`.

3. Create the local database schema.

   ```sh
   bun run --cwd server db:migrate
   ```

4. Run all applications.

   ```sh
   bun run dev
   ```

   Default local addresses are API `http://localhost:3000`, player `http://localhost:5173`, and console `http://localhost:5174`.

For environment variables, see [`server/.env.example`](server/.env.example), [`player/.env.example`](player/.env.example), and [`console/.env.example`](console/.env.example). Production frontend builds require `VITE_SERVER_URL` to point to the public API origin.

## Everyday Commands

| Task | Command |
| --- | --- |
| Run all apps | `bun run dev` |
| Run player only | `bun run dev:player` |
| Run console only | `bun run dev:console` |
| Run API only | `bun run dev:server` |
| Lint | `bun run lint` |
| Type-check | `bun run type-check` |
| Unit tests | `bun run test` |
| Build everything | `bun run build` |
| Generate a migration | `bun run --cwd server db:generate` |
| Apply migrations | `bun run --cwd server db:migrate` |
| Run integration tests | `bun run --cwd server test:integration` |

Integration tests require a separate migrated `TEST_DATABASE_URL` containing `test` in its database name. See [server/README.md](server/README.md#tests) for the safe setup.

## Operations Rules Worth Knowing

- The server, not the browser, chooses a draw's game type and applies its configured odds/limits.
- Amounts are stored as integer minor units. Odds are integer multipliers.
- Wallet writes, bet lifecycle changes, limit updates, and support state changes are audited.
- A closed support conversation is read-only. An administrator can reopen it only when the player has no other open support case.
- The player app creates a new open conversation when a player writes after their previous one was closed.
- Database migrations must be applied before deploying server code that relies on them. The current 2D/3D limit migration is backward-compatible with the legacy 2D limit route.

## Deployment

The GitHub Actions workflow runs on pushes to `main`: it lints, type-checks, tests, builds, applies migrations, deploys the Worker, then deploys both Pages apps. Configure the required GitHub production environment secrets before relying on this path.

For a deliberate manual release, use this order:

```sh
bun run lint
bun run type-check
bun run test
bun run build
bun run --cwd server db:migrate
bun run deploy:server:worker
bun run deploy:player:pages
bun run deploy:console:pages
```

The Pages scripts publish the `production` branch deployment. For Cloudflare secrets, custom domains, health checks, WAF guidance, rollback, and CI variables, read [docs/CLOUDFLARE_DEPLOYMENT.md](docs/CLOUDFLARE_DEPLOYMENT.md) and [docs/PRODUCTION_RUNBOOK.md](docs/PRODUCTION_RUNBOOK.md).

## Further Documentation

- [Server API and operations](server/README.md)
- [Player application](player/README.md)
- [Console application](console/README.md)
- [Production checklist](LAUNCH_CHECKLIST.md)
- [Production runbook](docs/PRODUCTION_RUNBOOK.md)
- [Handover guide](docs/HANDOVER_GUIDE.md)
- [Security policy](SECURITY.md)
- [Proprietary license](LICENSE)
