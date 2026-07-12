# OB Operations Console

The console is the operator-facing React/Vite application for managing draws, bets, player wallets, limits, reports, audit history, risk views, and support conversations.

## Operator Workflows

- Dashboard and draw lifecycle: create, close, result entry, and settlement.
- Bets and limits: search bets, cancel eligible bets, configure separate 2D/3D limits, and manage per-number controls.
- Wallets and ledger: review deposit/withdrawal requests, make audited adjustments, and inspect ledger entries.
- Reports and audit: daily reporting, sign-off, CSV export, activity history, and risk review.
- Support desk: filter/search player conversations, reply, close, reopen a closed thread when no newer open case exists, and open the player profile context.

Roles are enforced by the API: `admin` manages configuration and profiles, `operator` performs day-to-day operational writes, and `viewer` is read-only.

## Run Locally

```sh
bun install
Copy-Item .env.example .env
bun run dev
```

Open `http://localhost:5174`.

`VITE_SERVER_URL` is required for production builds and must be the public API origin. See [.env.example](.env.example) for controlled demo-login variables. Never expose a privileged operator account through `VITE_*` variables.

## Commands

```sh
bun run type-check
bun run lint
bun run build
bun run preview
bun run deploy:pages
```

`deploy:pages` publishes the `ob-console` Cloudflare Pages project on the `production` branch. Use the root release process for coordinated API/database changes.

## Safety Notes

- Console UI state is not the authority for money, odds, settlement, or support lifecycle rules; the server validates every write.
- Do not use manual SQL updates for normal wallet, bet, limit, or support operations. Use the console so audit records are created.
- A legacy 2D bet-limit route remains supported by the API, but new console code must use the explicit 2D/3D game selector.

See [../server/README.md](../server/README.md) for server rules and [../docs/PRODUCTION_RUNBOOK.md](../docs/PRODUCTION_RUNBOOK.md) for release and incident procedures.
