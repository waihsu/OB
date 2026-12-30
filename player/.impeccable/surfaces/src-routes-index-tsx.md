---
version: 1
slug: "src-routes-index-tsx"
primary_target: "src/routes/index.tsx"
related_targets: []
---

# Player authenticated product

## Scope
Redesign the Player web app routes and shared interaction system: Home, Bet, Wallet, Tickets, Draws, Support, Profile, authentication, and legal pages. Preserve all routes, API-backed values, validation, uploads, permissions, and transaction-confirmation behaviors.

## Mode
Operate. Players use the app on phones and desktop, primarily in Myanmar, to verify a draw, place a bet, review tickets, submit wallet requests, and contact their operator.

## Direction contract

**THESIS:** Make the next safe, verifiable player action obvious at every route. Refuse the casino dashboard convention of repeating the same draw and surrounding it with decorative metric cards.

**OWN-WORLD:** Quiet Market Desk, pinned by the user: neutral charcoal and green-white surfaces, one market green reserved for action and verified state, calm full-border surfaces, compact controls, Myanmar-capable sans typography, tabular financial and timing values. No glow, ornamental grids, or nested-card scaffolds.

**STORY:** On Home, players read the current draw once, then see their own ticket and result state. Bet presents market, number, stake, review, and confirmation in that order. Wallet shows amount and consequence before evidence and submission. History, support, profile, and authentication keep the same navigation and state vocabulary.

**FIRST VIEWPORT:** Shared 64px desktop top bar with labeled navigation and balance. On mobile, compact top bar and five-item labeled bottom navigation. Home leads with one full-width current-market panel and one primary Bet action; account summary and tickets follow without repeating the same draw. Workflow pages lead with title/context, then task surface and clear state or recovery.

**FORM:** seed: none (pinned) “Quiet Market Desk — အေးဆေးသန့်ရှင်း၊ ငွေနဲ့ draw data ကိုထင်ရှား၊ green ကို action/status မှာပဲသုံး”. Code-led implementation across existing React routes; no generated raster is needed for the product workflow.

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
