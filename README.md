# OB

OB သည် betting operation ကို admin console နှင့် player app နှစ်ခုကနေ စီမံ/အသုံးပြုရန်ရေးထားသော TypeScript monorepo ဖြစ်သည်။ Backend ကို Bun + Hono + Drizzle + PostgreSQL ဖြင့်ရေးထားပြီး authentication အတွက် Better Auth ကိုသုံးထားသည်။ Frontend apps နှစ်ခုလုံးကို React + Vite + TanStack Router + TanStack Query + Tailwind CSS ဖြင့်တည်ဆောက်ထားသည်။

## လက်ရှိအခြေအနေ

Backend core flow အများစု ရှိပြီးသားဖြစ်သည်။

- App-scoped Better Auth session routes: `/api/console/auth/*`, `/api/player/auth/*`
- Player email verification and forgot/reset password email flow via Resend
- Admin profile နှင့် role control: `admin`, `operator`, `viewer`
- Draw lifecycle: create, list, close, result set, settle
- Wallet adjustment နှင့် ledger
- Wallet deposit/withdrawal request နှင့် admin review flow
- Bet placement, cancellation, list
- Global bet limit and per-number block/limit configuration
- Payment account management for wallet deposits
- Audit log
- Support chat
- Admin/player realtime refresh via SSE/WebSocket fallback
- Health/readiness checks: `/health`, `/health/db`, `/health/ready`
- Unit test အချို့နှင့် database integration test အချို့

Console side တွင် login, dashboard, users, draws, bets, wallets/request review, bet limits, ledger, audit, reports, risk, support screen များရှိသည်။ Player side တွင် login/signup, email verification, forgot/reset password, home, bet slip, draw results, my bets, wallet request, profile, support screen များရှိသည်။

## ဘယ်အပိုင်းကို ဆက်သွားသင့်လဲ

အကြံပြုရမည်ဆိုရင် အခုချက်ချင်း feature အသစ်ကြီးမထည့်ခင် money-flow test coverage, auth email smoke test, production deployment checklist ကိုပိုပြီးခိုင်အောင်လုပ်သင့်သည်။

1. **Money flow ကိုခိုင်အောင်လုပ်ရန်**
   - Wallet request approve/reject အတွက် integration tests ထပ်ထည့်ရန်။
   - Bet placement/cancel/settlement tests ကို edge cases ပိုဖုံးရန်။
   - Admin smoke flow ကို wallet request flow ပါအောင်တိုးရန်။

2. **Auth email flow ကိုစမ်းသပ်/ခိုင်မာအောင်လုပ်ရန်**
   - Resend verified domain, SPF/DKIM/DMARC setup ကို production မတင်ခင်စစ်ရန်။
   - Signup email verification, resend verification, forgot/reset password ကို staging မှာ smoke test လုပ်ရန်။
   - Console admin forgot password UI လို/မလို production policy ဆုံးဖြတ်ရန်။

3. **နောက်တစ်ဆင့်တွင် production hardening**
   - More integration tests
   - Environment/deployment docs
   - Database backup/restore runbook
   - Rate limits/session security review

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
RESEND_FROM_EMAIL=OB <onboarding@resend.dev>
UPLOADTHING_TOKEN=replace-if-wallet-proof-uploads-are-enabled
PORT=3000
```

Local testing အတွက် `RESEND_FROM_EMAIL=OB <onboarding@resend.dev>` သုံးနိုင်သည်။ Production တွင် Resend verified domain email, ဥပမာ `OB <no-reply@your-domain.com>`, ကိုသုံးပါ။

Better Auth secret ထုတ်ရန်:

```sh
cd server
bun run auth:secret
```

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
- Business logic should stay in `server/src/modules/<feature>/service.ts`.
- HTTP validation should stay near route registration.
- Reusable infrastructure belongs in `server/src/http`, `server/src/lib`, or `server/src/database` only when multiple modules use it.
- New admin features should write audit logs when they change operational data.

## Recommended Next Work

အနီးဆုံးအဆင့်အတွက် အကောင်းဆုံး path သည်:

1. Wallet request approve/reject integration tests ထပ်ထည့်ရန်။
2. Signup verification and forgot/reset password smoke test ထည့်ရန်။
3. Users/Bets/Ledger/Audit pagination/search/filter တိုးရန်။
4. Smoke flow ထဲတွင် player wallet request flow ထည့်ရန်။
5. Rate limiting, 2FA, payment reconciliation, monitoring/alerting ကို production policy အဖြစ်ဆုံးဖြတ်ရန်။

## Production Docs

- [Production checklist](docs/PRODUCTION_CHECKLIST.md)
- [Production runbook](docs/PRODUCTION_RUNBOOK.md)
