# OB Player App

The player app is a mobile-first React/Vite application for draw status, 2D/3D bet placement, wallet requests, ticket history, support chat, and account security.

## Product Areas

- Home: live market state, current draw data, countdowns, results, and the primary bet action.
- Bet: selected-draw slip, 2D/3D number validation, game-specific limits, batch selection, and submission feedback.
- Wallet: balance, deposit/withdrawal requests, payment instructions, and transaction history.
- Tickets and results: active/settled ticket states and result scanning.
- Support: one player conversation at a time, quick replies, message states, and a fixed mobile chat workspace.
- Profile: account details, password/session security, wallet shortcut, and a desktop profile-action menu. Mobile navigation uses the bottom Profile tab instead.

## Run Locally

```sh
bun install
Copy-Item .env.example .env
bun run dev
```

Open `http://localhost:5173`.

`VITE_SERVER_URL` is required for production builds and should point to the public API origin. Local development falls back to `http://localhost:3000` when it is not set.

Useful optional variables are documented in [.env.example](.env.example):

- `VITE_ENABLE_GOOGLE_LOGIN` enables the player Google auth UI only when the server is configured for Google OAuth.
- `VITE_ENABLE_DEMO_LOGIN` is for controlled demos only. Any credentials exposed through `VITE_*` are bundled into the browser and must never be real operator credentials.

## Commands

```sh
bun run type-check
bun run lint
bun run build
bun run preview
bun run deploy:pages
```

`deploy:pages` builds `dist/` and deploys the Cloudflare Pages `ob-player` project on the `production` branch. Use the root release flow when the API or database changes too.

## Implementation Notes

- API access lives in `src/entities/operations` and `src/shared/api`.
- Query keys and realtime invalidation keep player views synchronized after writes.
- The server is authoritative for wallet balances, draw game type, odds, bet limits, and support-thread state.
- Do not add a second mobile profile menu: the fixed bottom Profile tab is the mobile navigation pattern.

For deployment configuration and security headers/redirects, see [../docs/CLOUDFLARE_DEPLOYMENT.md](../docs/CLOUDFLARE_DEPLOYMENT.md).
