# OB Android Player App

The Android-first Expo Router client for OB players. It connects to the existing
OB API and must treat server responses as authoritative for authentication,
wallet balances, bets, draws, and results.

## Requirements

- Bun
- Android Studio emulator or a physical Android device
- An `.env` file copied from `.env.example`

## Local development

```sh
bun install
Copy-Item .env.example .env
bun run start
```

Use `bun run android` to open an Android emulator. For a physical device, do
not point `EXPO_PUBLIC_API_URL` at `127.0.0.1`; use a reachable HTTPS API URL.

## Project structure

```txt
src/app/          Expo Router routes
src/components/   Reusable mobile UI
src/hooks/        App hooks
assets/           Icons, splash assets, and images
```

## Android identity and builds

- Application ID: `space.hsuwai.ob`
- Build profiles: `development`, `preview`, and `production` in `eas.json`
- Production builds and Play Store submission require explicit release approval.

Read [AGENTS.md](AGENTS.md) before changing Expo APIs, authentication, API
boundaries, or build configuration.
