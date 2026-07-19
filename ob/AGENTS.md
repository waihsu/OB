# OB Android App — Agent Guide

## Platform and source of truth

- This is the Android-first Expo Router client for the OB player product.
- Use the exact Expo SDK 57 documentation at https://docs.expo.dev/versions/v57.0.0/ before adding or changing Expo/native APIs.
- Routes live in `src/app/`; reusable UI is in `src/components/`; app-only hooks and services belong under `src/`.
- The Android application ID is `space.hsuwai.ob`. Do not change it after a store or internal build is distributed.
- iOS is deliberately out of scope until explicitly requested.

## Commands

```sh
bun install
bun run start
bun run android
bun run lint
```

Use `bunx expo install <package>` for Expo or React Native packages so their versions stay compatible with Expo SDK 57. Do not add native dependencies with arbitrary versions.

## API and financial safety

- `EXPO_PUBLIC_API_URL` is the only API base URL allowed in the mobile client. It is public configuration, never a secret.
- A physical Android device cannot use `127.0.0.1` to reach the developer machine. Use a LAN HTTPS URL for development or the production API URL for real-device testing.
- The server is authoritative for authentication, wallet balances, odds, draw state, settlement, payment requests, and results. Never calculate or persist a competing financial state in the app.
- Do not embed database URLs, Cloudflare secrets, Better Auth secrets, SMS keys, payment credentials, or private operator information in the app, app config, commits, or logs.

## Authentication

- Keep the existing player email/password and optional Google sign-in model. Phone authentication is not in scope unless explicitly approved.
- Native Better Auth sessions must use the Expo client plugin with `expo-secure-store`; do not copy browser-cookie storage from the web player app.
- Server trusted origins must contain only the production deep-link scheme (`ob://`) for production. Development-only `exp://` origins must never be deployed to production.
- Protect routes until the session is loaded. Clear local session data on logout and on an unauthorized API response.

## UX and quality

- Use safe-area-aware layouts, accessible labels, large touch targets, loading/empty/error states, and dark/light theme support.
- Never present a decorative/animated value as an actual live result. The live API response remains the only displayed authoritative result.
- Test login, logout, cold start, Android back navigation, network failure, and a real-device API request before a release.

## Build and release

- Use the profiles in `eas.json`: `development`, `preview`, and `production`.
- Increment Android build numbers through EAS remote versioning; do not reuse a version code already distributed.
- Run lint and a production Android build before submitting to Play Console.
- Do not run a production release or submit to Google Play without explicit user authorization.
