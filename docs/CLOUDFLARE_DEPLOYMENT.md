# Cloudflare Deployment

This setup uses Cloudflare Pages for the two Vite frontends and Cloudflare Workers for the API server.

## Target Architecture

- Player app: Cloudflare Pages project `ob-player`
- Admin console: Cloudflare Pages project `ob-console`
- API server: Cloudflare Worker project `ob-api`
- Database: PostgreSQL reachable from Cloudflare Workers
- Uploads: UploadThing, configured by `UPLOADTHING_TOKEN`

Example public origins:

```txt
https://ob-player.pages.dev
https://ob-console.pages.dev
https://ob-api.hsuwai.workers.dev
```

Routing:

- `ob-api.hsuwai.workers.dev/*` is routed to the API Worker.
- `ob-player.pages.dev` stays attached to the player Pages project.
- `ob-console.pages.dev` stays attached to the admin Pages project.

Do not route `ob-player.pages.dev/*` or `ob-console.pages.dev/*` to the API Worker, or the Worker will take over the frontend pages. The browser apps call the API through `VITE_SERVER_URL=https://ob-api.hsuwai.workers.dev`.

## API Worker

The API Worker config lives at:

```txt
server/wrangler.jsonc
```

The Worker uses `nodejs_compat` because the backend uses Node-compatible packages such as `pg` and Better Auth dependencies.

For local Worker development, create `server/.dev.vars` from `server/.dev.vars.example`.

For production, set secrets with Wrangler:

```sh
cd server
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

Recommended production values:

```env
NODE_ENV=production
APP_NAME=OB
DATABASE_URL=postgres://...
DATABASE_POOL_MAX=10
DATABASE_CONNECTION_TIMEOUT_MS=5000
DATABASE_IDLE_TIMEOUT_MS=30000
PGSSLMODE=require
BETTER_AUTH_SECRET=replace-with-a-fresh-32-plus-character-secret
BETTER_AUTH_URL=https://ob-api.hsuwai.workers.dev
CORS_ORIGINS=https://ob-player.pages.dev,https://ob-console.pages.dev,https://ob-api.hsuwai.workers.dev
PLAYER_APP_URL=https://ob-player.pages.dev
CONSOLE_APP_URL=https://ob-console.pages.dev
RESEND_API_KEY=...
RESEND_FROM_EMAIL=OB <no-reply@mail.hsuwai.space>
UPLOADTHING_TOKEN=...
HEALTH_CHECK_TOKEN=replace-with-a-random-health-check-token
RATE_LIMIT_ENABLED=true
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_GLOBAL_MAX=600
RATE_LIMIT_AUTH_MAX=20
RATE_LIMIT_UPLOAD_MAX=30
RATE_LIMIT_PLAYER_WRITE_MAX=120
RATE_LIMIT_ADMIN_WRITE_MAX=120
```

Apply migrations from a trusted machine that can reach the production database:

```sh
bun install
bun run --cwd server db:migrate
```

Preview locally with Wrangler:

```sh
bun run --cwd server dev:worker
```

Deploy the API Worker:

```sh
bun run deploy:server:worker
```

After deployment:

```sh
curl -f https://ob-api.hsuwai.workers.dev/health/ready \
  -H "x-health-check-token: <HEALTH_CHECK_TOKEN>"
```

Run the operational readiness check against the same production env when possible:

```sh
bun run check:ops
```

## Cloudflare Pages

Both frontends have `wrangler.jsonc`:

- `player/wrangler.jsonc`
- `console/wrangler.jsonc`

Before building either frontend, set the public API origin:

```sh
VITE_SERVER_URL=https://ob-api.hsuwai.workers.dev
```

PowerShell:

```powershell
$env:VITE_SERVER_URL="https://ob-api.hsuwai.workers.dev"
```

Deploy the player app:

```sh
bun run deploy:player:pages
```

Deploy the admin console:

```sh
bun run deploy:console:pages
```

The repository deploy scripts publish both Pages projects with `--branch production`.
Keep the Cloudflare Pages production branch for both `ob-player` and `ob-console`
set to `production` so manual deploys and dashboard deploys behave the same way.
The default project URLs are `https://ob-player.pages.dev` and
`https://ob-console.pages.dev`; the Worker URL is
`https://ob-api.hsuwai.workers.dev`. GitHub Actions uses the Worker URL as the
default `VITE_SERVER_URL`, so the production variable is optional unless you
intentionally want to override it.

For Git-connected Cloudflare Pages projects, set these build settings in Cloudflare:

```txt
Build command: bun run build
Build output directory: dist
Root directory: player
Custom domain: ob-player.pages.dev
Environment variable: VITE_SERVER_URL=https://ob-api.hsuwai.workers.dev
```

For the console project:

```txt
Build command: bun run build
Build output directory: dist
Root directory: console
Custom domain: ob-console.pages.dev
Environment variable: VITE_SERVER_URL=https://ob-api.hsuwai.workers.dev
```

The tracked `_redirects` files keep TanStack Router routes working on refresh. The tracked `_headers` files add baseline browser security headers and long-lived cache headers for hashed assets.

## GitHub Actions CI/CD

The repository includes `.github/workflows/deploy.yml`.

On every push to `main`, the workflow:

1. Installs dependencies with Bun.
2. Runs lint, type-check, tests, and production builds.
3. Applies database migrations.
4. Deploys the API Worker.
5. Deploys the player and console Pages projects.

Create a GitHub environment named `production`, then add these repository or environment secrets:

```txt
CLOUDFLARE_API_TOKEN
CLOUDFLARE_ACCOUNT_ID
DATABASE_URL
VITE_DEMO_PLAYER_PASSWORD
VITE_DEMO_ADMIN_PASSWORD
```

Recommended GitHub variables:

```txt
VITE_SERVER_URL=https://ob-api.hsuwai.workers.dev
VITE_ENABLE_DEMO_LOGIN=true
VITE_DEMO_PLAYER_EMAIL=demo.player@example.com
VITE_DEMO_ADMIN_EMAIL=demo.admin@example.com
VITE_ENABLE_GOOGLE_LOGIN=false
```

The API Worker runtime secrets still need to be set in Cloudflare with `wrangler secret put`.
The GitHub workflow uses `DATABASE_URL` only for migrations and uses the Cloudflare API token only for deployment.

## Final Verification

Run these before switching real users over:

```sh
bun run lint
bun run type-check
bun run test
bun run build
curl -f https://ob-api.hsuwai.workers.dev/health/ready \
  -H "x-health-check-token: <HEALTH_CHECK_TOKEN>"
```

Then verify the browser apps:

- Player login and wallet page can call `https://ob-api.hsuwai.workers.dev`.
- Console login can call `/api/console/auth/*` on the API origin.
- Wallet proof upload returns a usable UploadThing URL.
- SSE realtime status connects from both frontends.

## Cloudflare WAF Rules

The API has a best-effort in-app rate limiter, but Cloudflare edge rules should be the main production protection.

Recommended WAF/rate-limit rules:

- Challenge or rate limit `ob-api.hsuwai.workers.dev/api/*auth*` by IP.
- Rate limit `ob-api.hsuwai.workers.dev/api/uploadthing*`.
- Rate limit write-heavy player routes: `ob-api.hsuwai.workers.dev/player/bets*` and `ob-api.hsuwai.workers.dev/player/wallet-requests*`.
- Protect admin write routes under `ob-api.hsuwai.workers.dev/admin/*` with stricter IP, country, or managed challenge rules.
- Keep `GET /health` public, but call `/health/db` and `/health/ready` only with `x-health-check-token`.

## Common Failures

- Login works locally but fails on Pages: `BETTER_AUTH_URL` or `CORS_ORIGINS` still points to localhost.
- Direct refresh on `/wallet` or `/audit` returns 404: `_redirects` is missing from the built Pages artifact.
- Wallet proof upload fails: `UPLOADTHING_TOKEN` is missing on the API server or the player session cookie is not being sent to the API origin.
- SSE stays disconnected: confirm `/player/events` and `/admin/events` are reachable through the API Worker hostname.

## Alternative: Cloudflare Tunnel

If you later decide to run the Bun server on a VM instead of Workers, keep using `deploy/cloudflared/config.example.yml` as the starting point and expose `http://127.0.0.1:3000` through `cloudflared`.
