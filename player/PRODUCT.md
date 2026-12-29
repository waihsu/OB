# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary commercial customers are draw operators and shops that need software to serve players. The player web app is the customer-facing surface where their players check draw information, place and track tickets, manage wallet requests, and contact support. The initial audience is Myanmar-first, with Myanmar language as the default and English available.

## Product Purpose

OB is intended to be a market-ready software product for draw operators, combining an operator console with a player-facing app. This player app helps players understand the current draw, submit 2D or 3D bets, track tickets and results, manage deposit and withdrawal requests, and get account support. Success means players can complete and verify these tasks clearly while operators can provide the service through the connected OB platform.

## Positioning

The product joins live draw context, player betting, wallet request workflows, ticket history, and operator support in one connected experience. The API is the authoritative source for player balances, draw state, odds, limits, settlement, and results.

## Operating Context

Players use a mobile-first web app, commonly in Myanmar local time and in either Myanmar or English. Core journeys include choosing an open draw and submitting a bet, reviewing a deposit or withdrawal request, checking ticket outcomes, and contacting operator support. The app connects to the OB API and reflects server-backed state; it is not an independent source of financial or draw truth.

## Capabilities and Constraints

- Email and password sign-in, account verification, password recovery, profile and session security, and optional Google sign-in when configured.
- Current draw and result information, 2D and 3D bet placement, game-specific limits, ticket history, and result tracking.
- Wallet balance display, deposit and withdrawal requests, payment instructions, proof uploads, and transaction history.
- Player support chat with quick replies and conversation state.
- Myanmar and English UI, with Myanmar as the fallback language.
- The server remains authoritative for authentication, wallet balances, draw type and state, odds, bet limits, settlement, results, and support-thread state. UI work must not add competing client-side financial calculations or mock authoritative data.
- Preserve loading, empty, error, disabled, confirmation, and recovery states in player workflows. Keep essential tasks usable on narrow mobile screens and with accessible controls.
- Intended to support real-money bets and wallet operations. Country-by-country availability, licensing, age and identity controls, payment-provider requirements, responsible-use controls, legal terms, and launch readiness remain undecided and require confirmation before launch.

## Brand Commitments

The product name is OB. The existing player app supports Myanmar and English, defaults to Myanmar, and includes a logo asset at `src/assets/logo.webp`. No binding voice guide or other confirmed brand assets are documented.

## Evidence on Hand

- Existing player app routes, workflows, and components under `src/`.
- Product workflow and implementation direction in `../docs/PRODUCT_DESIGN_DIRECTION.md`.
- English and Myanmar UI strings under `src/i18n/resources/`.
- Existing logo asset at `src/assets/logo.webp`.
- No real-customer research, customer testimonials, or verified commercial outcome evidence is documented. Do not invent these.

## Product Principles

1. Show the current draw, its status, and the next useful player action clearly.
2. Make balances, timing, odds, ticket status, and transaction outcomes easy to verify.
3. Treat server responses as the authority for all financial and draw state.
4. Support Myanmar-first use while keeping English available.
5. Prevent costly mistakes by presenting the selected draw, numbers, stake, total, and consequences before submission.

## Accessibility & Inclusion

Support Myanmar and English content, narrow mobile viewports, keyboard-visible focus, reduced motion, and readable status information that does not rely on color alone. Legal accessibility and age eligibility requirements are undecided and must be confirmed for each launch market.
