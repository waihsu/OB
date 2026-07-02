# OB

OB သည် **2D draw operation** များအတွက် **Admin Console**, **Player App**, နှင့် **API server** ကို monorepo တစ်ခုတည်းအတွင်း စုစည်းတည်ဆောက်ထားသော production-style TypeScript project ဖြစ်သည်။

Backend တွင် **Bun**, **Hono**, **Drizzle ORM**, **PostgreSQL**, နှင့် **Better Auth** ကို အသုံးပြုထားပြီး authentication, RBAC, wallet workflow, draw lifecycle, settlement, audit log, realtime refresh, နှင့် email verification/reset password flow များကို module-based structure ဖြင့် ခွဲရေးထားသည်။

Frontend app နှစ်ခုလုံးကို **React**, **Vite**, **TanStack Router**, **TanStack Query**, နှင့် **Tailwind CSS** တို့ဖြင့် တည်ဆောက်ထားပြီး player-facing mobile experience နှင့် admin-facing operational dashboard ကို သီးသန့် app များအဖြစ် ခွဲထားသည်။

> Public demo/portfolio note: This repository is intended to demonstrate a production-style full-stack workflow. Before using it for any real-money or regulated betting operation, review local laws, security controls, payment compliance, age restrictions, audit requirements, and responsible-use policies.

## Live Demo

- Player App: https://player.hsuwai.space
- Admin Console: https://obadmin.hsuwai.space
- API Health: https://obapi.hsuwai.space/health

## Features

OB တွင် production-facing betting operation flow အတွက် အောက်ပါ core features များပါဝင်သည်။

- App-scoped Better Auth session routes: `/api/console/auth/*`, `/api/player/auth/*`
- Player email verification and forgot/reset password email flow via Resend
- Admin profile နှင့် role control: `admin`, `operator`, `viewer`
- Draw lifecycle: create, list, close, result set, settle
- Manual 3D draw lifecycle and 3-digit bet entry
- Wallet adjustment နှင့် ledger
- Wallet deposit/withdrawal request နှင့် admin review flow
- Bet placement, cancellation, list
- Global bet limit and per-number block/limit configuration
- Payment account management for wallet deposits
- Audit log
- Privacy policy and terms pages for player and console surfaces
- Daily report accounting controls, close sign-off, and CSV export
- Support chat
- Admin/player realtime refresh via SSE/WebSocket fallback
- Health/readiness checks: `/health`, `/health/db`, `/health/ready`
- Unit test အချို့နှင့် database integration test အချို့

Console side တွင် login, dashboard, users, draws, bets, wallets/request review, bet limits, ledger, audit, reports, risk, support screen များရှိသည်။ Player side တွင် login/signup, email verification, forgot/reset password, home, bet slip, draw results, my bets, wallet request, profile, support screen များရှိသည်။

## Project Structure

```txt
.
├── console/              # React admin console
├── player/               # React player app
├── server/               # Hono API server
├── shared/               # Apps/server ကြား shared TypeScript code
├── package.json          # Bun workspaces + Turbo scripts
├── turbo.json            # Monorepo task orchestration
└── tsconfig.json         # Root TypeScript aliases
```

Server structure:

```txt
server/src/
├── app.ts                # Hono app composition
├── index.ts              # Runtime entrypoint
├── config/               # Environment parsing
├── database/             # PostgreSQL, Drizzle schema, migrations
├── http/                 # Response/error/middleware helpers
├── lib/                  # Validation, auth adapter, ids, errors
└── modules/
    ├── admin/            # Profile, role, admin route composition
    ├── audit/            # Admin action logs
    ├── auth/             # Better Auth config/routes
    ├── bet/              # Bet placement/list/cancel
    ├── bet-limit/        # Bet amount caps/default odds
    ├── bet-number-limit/ # Per-number block/limit controls
    ├── draw/             # Draw lifecycle
    ├── health/           # Health checks
    ├── payment-account/  # Deposit receiver accounts
    ├── player/           # Player API/session helpers
    ├── realtime/         # Admin/player SSE events
    ├── report/           # Daily/operational reports
    ├── settlement/       # Draw settlement
    ├── support-chat/     # Player/admin support messages
    ├── upload/           # Wallet proof upload integration
    ├── wallet/           # Wallet and ledger
    └── wallet-request/   # Deposit/withdrawal requests
```

## Requirements

- Bun
- PostgreSQL
- Node-compatible shell environment

Launch/deploy မတိုင်ခင် root ထဲက [`LAUNCH_CHECKLIST.md`](./LAUNCH_CHECKLIST.md) ကို follow လုပ်ပါ။

## Installation

```sh
bun install
```

Server အတွက် environment variables လိုသည်။ `server/.env.example` ကို copy လုပ်ပြီး `server/.env` ဖိုင်တစ်ခုဆောက်ပါ။ အနည်းဆုံး အောက်ပါ values များထည့်ပါ။

```env
DATABASE_URL=postgres://postgres:postgres@localhost:5432/ob
BETTER_AUTH_SECRET=replace-with-at-least-32-characters
BETTER_AUTH_URL=http://localhost:3000
CORS_ORIGINS=http://localhost:5173,http://localhost:5174,http://localhost:3000
PLAYER_APP_URL=http://localhost:5173
CONSOLE_APP_URL=http://localhost:5174
RESEND_API_KEY=replace-with-resend-api-key
RESEND_FROM_EMAIL=OB <no-reply@mail.hsuwai.space>
UPLOADTHING_TOKEN=replace-if-wallet-proof-uploads-are-enabled
PORT=3000
```

Production email အတွက် Resend တွင် verified ဖြစ်ထားသော `mail.hsuwai.space` domain ကိုသုံးပါ။ Recommended sender value သည် `RESEND_FROM_EMAIL=OB <no-reply@mail.hsuwai.space>` ဖြစ်သည်။

Player Google login ကိုဖွင့်လိုပါက Google OAuth client တစ်ခုဆောက်ပြီး server runtime တွင် `GOOGLE_CLIENT_ID` နှင့် `GOOGLE_CLIENT_SECRET` ထည့်ပါ။ Google Console တွင် authorized redirect URI ကို `${BETTER_AUTH_URL}/api/player/auth/callback/google` အဖြစ်ထည့်ပြီး player app env တွင် `VITE_ENABLE_GOOGLE_LOGIN=true` ထားပါ။

Better Auth secret ထုတ်ရန်:

```sh
cd server
bun run auth:secret
```

## Authentication And Email

Console နှင့် player app သည် Better Auth scope ခွဲထားသည်။ Cookie prefix မတူသောကြောင့် console session နှင့် player session မရောပါ။

- Console auth: `/api/console/auth/*`
- Player auth: `/api/player/auth/*`
- Legacy/server CLI compatibility: `/api/auth/*`

Player signup flow:

1. Player creates an account.
2. Server sends a verification email through Resend.
3. Player verifies the email from the link.
4. Verified players can sign in and use protected player pages.

Forgot password flow:

1. Player requests a reset link from the login page.
2. Server sends a short-lived reset link through Resend.
3. Player sets a new password from `/reset-password`.
4. Existing sessions are revoked after password reset.

Production email requirements:

- Verify the sending domain in Resend.
- Configure SPF, DKIM, and DMARC DNS records.
- Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in the API runtime.
- Set `PLAYER_APP_URL`, `CONSOLE_APP_URL`, `BETTER_AUTH_URL`, and `CORS_ORIGINS` to public HTTPS origins.

## Database

Migration generate/apply:

```sh
cd server
bun run db:generate
bun run db:migrate
```

Better Auth schema ကိုပြန် generate လုပ်ရန်လိုပါက:

```sh
cd server
bun run auth:generate
```

Drizzle Studio ဖွင့်ရန်:

```sh
cd server
bun run db:studio
```

## Development

Root ကနေ server + console + player ကိုတပြိုင်နက် run ရန်:

```sh
bun run dev
```

ခွဲ run ရန်:

```sh
bun run dev:server
bun run dev:console
bun run dev:player
```

Direct folder ကနေ run ချင်ပါက:

```sh
cd server
bun run dev
```

```sh
cd console
bun run dev
```

```sh
cd player
bun run dev
```

Default URLs:

- Server: `http://localhost:3000`
- Player: `http://localhost:5173`
- Console: `http://localhost:5174` or the next free Vite port

## Admin Setup

ပထမဆုံး admin user ကို Better Auth route မှတဆင့် sign up/sign in လုပ်ပြီးနောက် admin role သို့ promote လုပ်ပါ။

```sh
cd server
ADMIN_EMAIL=admin@example.com bun run admin:promote
```

PowerShell:

```powershell
cd server
$env:ADMIN_EMAIL="admin@example.com"; bun run admin:promote
```

Admin route များအားလုံးသည် active profile လိုအပ်သည်။ Role အဆင့်သည် `admin > operator > viewer` ဖြစ်သည်။

Controlled demo setup အတွက် `cd server && bun run seed` သုံးနိုင်သည်။ Seed script သည်:

- `SEED_ADMIN_EMAIL` ကို active `admin` အဖြစ်ပြင်/ဖန်တီးသည်။
- `demo.admin@mail.hsuwai.space` ကို read-only `viewer` အဖြစ်ပြင်/ဖန်တီးသည်။
- `demo.player@mail.hsuwai.space` ကို verified player account အဖြစ်ပြင်/ဖန်တီးသည်။

Production တွင် seed မ run ခင် `SEED_ADMIN_PASSWORD`, `DEMO_ADMIN_PASSWORD`, `DEMO_PLAYER_PASSWORD` ကို strong values ဖြင့်သတ်မှတ်ထားရမည်။

Frontend demo credential hints are controlled by public Vite variables:

```env
VITE_ENABLE_DEMO_LOGIN=true
VITE_DEMO_PLAYER_EMAIL=demo.player@mail.hsuwai.space
VITE_DEMO_PLAYER_PASSWORD=replace-with-demo-player-password
VITE_DEMO_ADMIN_EMAIL=demo.admin@mail.hsuwai.space
VITE_DEMO_ADMIN_PASSWORD=replace-with-demo-admin-password
```

Set `VITE_ENABLE_DEMO_LOGIN=true` only for local, controlled, or public portfolio demo builds. Public demo credentials are bundled into the frontend, so the demo admin account must remain read-only (`viewer` role), demo passwords must not be reused for private/admin accounts, and real-money production builds should disable demo login.

## API Summary

Public/system:

- `GET /health`
- `GET /health/db`
- `GET /health/ready`
- `GET|POST /api/console/auth/*`
- `GET|POST /api/player/auth/*`

Player auth includes:

- Signup email verification
- Resend verification email
- Forgot password email
- Reset password by token

Admin profile:

- `GET /admin/me` - `viewer`
- `GET /admin/profiles` - `admin`
- `GET /admin/users` - `admin`
- `POST /admin/users` - `admin`
- `PUT /admin/profiles/:userId` - `admin`

Draw:

- `GET /admin/draws` - `viewer`
- `POST /admin/draws` - `operator`
- `POST /admin/draws/:id/close` - `operator`
- `POST /admin/draws/:id/result` - `operator`
- `POST /admin/draws/:id/settle` - `operator`

Bet:

- `GET /admin/bets` - `viewer`
- `POST /admin/bets` - `operator`
- `POST /admin/bets/:id/cancel` - `operator`

Wallet and ledger:

- `POST /admin/wallets/:userId/adjust` - `operator`
- `GET /admin/ledger` - `viewer`
- `GET /admin/wallet-requests` - `viewer`
- `POST /admin/wallet-requests/:id/review` - `operator`

Bet limits:

- `GET /admin/bet-limits/active` - `viewer`
- `PUT /admin/bet-limits/active` - `admin`
- `GET /admin/bet-number-limits` - `viewer`
- `POST /admin/bet-number-limits` - `admin`
- `DELETE /admin/bet-number-limits/:id` - `admin`

Realtime:

- `GET /admin/events` - `viewer`
- `GET /admin/ws` - `viewer`

Player:

- `GET /player/me`
- `GET /player/draws`
- `GET /player/bets`
- `POST /player/bets`
- `POST /player/bets/:id/cancel`
- `GET /player/ledger`
- `GET /player/bet-limits/active`
- `GET /player/wallet-requests`
- `POST /player/wallet-requests`
- `POST /player/wallet-requests/:id/cancel`
- `GET /player/events`
- `GET /player/ws`

Support:

- `GET /player/support/conversations`
- `POST /player/support/conversations`
- `GET /admin/support/conversations` - `viewer`
- `POST /admin/support/conversations/:id/messages` - `operator`

Audit:

- `GET /admin/audit` - `viewer`

Reports:

- `GET /admin/reports/daily` - `viewer`
- `GET /admin/reports/daily/signoff` - `viewer`
- `POST /admin/reports/daily/signoff` - `admin`

Response format:

```json
{
  "ok": true,
  "data": {},
  "requestId": "..."
}
```

Error format:

```json
{
  "ok": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Readable message"
  },
  "requestId": "..."
}
```

## Tests

Unit tests:

```sh
bun run test
```

Server integration tests အတွက် test database URL ထဲတွင် `test` ပါရမည်။

```sh
cd server
TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/ob_test bun run test:integration
```

PowerShell:

```powershell
cd server
$env:TEST_DATABASE_URL="postgres://postgres:postgres@localhost:5432/ob_test"; bun run test:integration
```

Integration test မပြေးခင် test database ကို migrate လုပ်ရန်:

```powershell
cd server
$env:DATABASE_URL="postgres://postgres:postgres@localhost:5432/ob_test"; bun run db:migrate
```

## Useful Commands

```sh
bun run build
bun run build:server
bun run build:console
bun run build:player
bun run type-check
bun run test
```

Server-only commands:

```sh
cd server
bun run admin:promote
bun run smoke:admin-flow
bun run load:test
bun run db:generate
bun run db:migrate
bun run db:backup
bun run db:restore
bun run check:ops
```

Smoke flow:

```sh
cd server
SMOKE_CONFIRM=1 bun run smoke:admin-flow
```

PowerShell:

```powershell
cd server
$env:SMOKE_CONFIRM="1"; bun run smoke:admin-flow
```

## Development Notes

- Amounts are stored as integer minor units.
- Odds are integer multipliers.
- Thai 2D weekend days in Myanmar time do not auto-create active draw results; weekend rows without bets are cancelled.
- Open/closed draws must keep `result` empty until an official two-digit result is synced or manually entered.
- Business logic should stay in `server/src/modules/<feature>/service.ts`.
- HTTP validation should stay near route registration.
- Reusable infrastructure belongs in `server/src/http`, `server/src/lib`, or `server/src/database` only when multiple modules use it.
- New admin features should write audit logs when they change operational data.

## Public Repository Safety

Before making this repository public:

- Keep `.env`, `.dev.vars`, database backups, dump files, Cloudflare config secrets, private keys, and local logs out of Git.
- Use `.env.example` files for placeholders only.
- Rotate any secret that was ever committed, pasted into an issue, or shared in screenshots.
- Keep production secrets in Cloudflare/hosting secret storage, not in source files.
- If public demo credentials are enabled, use demo-only accounts and keep the console demo account read-only.

## Production And Operations

- [Production checklist](docs/PRODUCTION_CHECKLIST.md)
- [Production runbook](docs/PRODUCTION_RUNBOOK.md)
- [Handover guide](docs/HANDOVER_GUIDE.md)
- [Cloudflare deployment guide](docs/CLOUDFLARE_DEPLOYMENT.md)
