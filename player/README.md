# OB Player

React/Vite player-facing betting app.

Current screens:

- Sign in/sign up session guard
- Home bet slip with open draws and recent results
- Draw results
- My bets and wallet ledger
- Wallet deposit/withdrawal requests

Run locally:

```sh
bun run dev
```

Default URL: `http://localhost:5173`

Set `VITE_SERVER_URL` if the API is not running at `http://localhost:3000`. Set `VITE_ENABLE_GOOGLE_LOGIN=true` only after the server has Google OAuth credentials configured.
