# OB Product Design Direction

Status: approved working direction for the player web redesign.
Scope: player web first; the console and Android client will align after the
player patterns are proven. This document does not change betting, wallet,
authentication, or API behaviour.

## Product premise

OB is a Myanmar-first live 2D/3D draw product. Its interface must feel like a
clear, reliable service for viewing a market, placing a ticket, and tracking a
wallet transaction. It is not a casino interface and must never make simulated
or decorative data look like an authoritative market result.

The API remains authoritative for balances, odds, draw state, limits,
settlement, and results.

## Experience principles

1. **One clear next action.** An open market always presents a single primary
   action: place a bet. A closed market presents the next useful action:
   results or the next opening.
2. **Trust before excitement.** Money, timing, odds, and ticket status are
   legible before decoration. Live status must state its source and refresh
   state.
3. **Myanmar first, English available.** New player sessions default to
   Myanmar. English is a deliberate user preference. UI-owned copy must be
   translated; server-owned draw names are treated as domain content and need
   an explicit naming policy rather than an accidental UI fallback.
4. **Mobile is a primary surface.** Every essential operation works at 320px
   width with reachable controls, safe-area spacing, and no desktop-only
   information.
5. **Prevent expensive mistakes.** Bet and wallet flows show the selected
   market, numbers, stake, total, available balance, and irreversible effect
   before submission.
6. **Calm, not gamified.** No slot-machine animation, celebratory effects for
   ordinary actions, faux live graphics, or ornamental data walls.

## Information architecture

### Player navigation

| Priority | Destination | User intent |
| --- | --- | --- |
| Primary | Home | See the next actionable market and account state |
| Primary | Bet | Choose a market, numbers, and stake |
| Primary | Wallet | Deposit, withdraw, and inspect money movement |
| Primary | Tickets | Inspect pending and completed tickets |
| Secondary | Results | Inspect confirmed draw results |
| Secondary | Support | Ask for help with an account or transaction |
| Account | Profile | Details, security, sessions, language, theme |

Desktop exposes primary and secondary destinations in the header. Mobile uses
five destinations: Home, Bet, Wallet, Tickets, Profile. Results and Support
remain reachable from Home/Profile context, not hidden behind a visual-only
interaction.

### Home hierarchy

1. **Current market** — game type, status, authoritative result/live value,
   time until close, and one primary CTA.
2. **Market context** — source/updated time, odds, limits, and open/closed
   explanation. This is progressive disclosure, not hero decoration.
3. **Your activity** — pending tickets first when relevant, then account and
   wallet summary.
4. **Today** — market schedule and confirmed results.

The home page is not a general-purpose dashboard. A section appears only when
it helps the player decide, act, or verify.

## Visual direction

### Character

Professional dark financial utility: indigo surfaces, high-contrast text, a
restrained gold action colour, and cool neutral supporting tones.
The live market is distinguished with status and data hierarchy, not a glowing
backdrop.

### Colour roles

| Role | Meaning | Rule |
| --- | --- | --- |
| Canvas | Application background | Deep neutral; never carries a gradient by default |
| Surface | Cards, sheets, navigation | Two elevation levels only |
| Brand / indigo | Brand, focus, and supporting emphasis | Keep brand color distinct from action state |
| Action / gold | Primary action and selected control | Never use for neutral labels |
| Live | Freshness/connected state | Text plus dot/icon, never colour alone |
| Warning | Pending/review/limited action | Amber with explanatory copy |
| Danger | Rejected, failed, destructive | Red with recovery guidance |
| Muted | Supporting labels and metadata | Meets readable contrast against its surface |

### Typography

- Noto Sans Myanmar is the product default, with Pyidaungsu, Myanmar Text,
  and system sans fallbacks.
- Body and caption line heights stay between 1.6 and 1.65 to give Myanmar
  stacked marks room; headings use 1.5 and market display values use 1.3.
- Use tabular figures for balance, time, odds, and results.
- Page titles explain location; hero titles do not repeat the current number.
- One display scale only for the market result/countdown. Normal content uses
  a compact, readable scale.

### Layout

- Spacing uses a fixed 4px-based scale.
- Cards are functional containers, not default decoration.
- Radius has three semantic values: control, card, sheet.
- Flat, card, raised, and overlay elevation tokens share a quiet default; use
  shadows only where they show real layer separation.
- Light and dark modes share semantic color roles with theme-specific values.
- Every screen has a content-width rule and a narrow-mobile rule.

## Component contracts

| Component | Required states |
| --- | --- |
| Button | default, hover, active, focus-visible, disabled, loading, destructive |
| Status badge | live, open, pending, settled, won, lost, cancelled, rejected |
| Field | default, focus, filled, invalid, disabled, helper/error text |
| Section | title, optional action, loading, empty, error, populated |
| Money row | label, amount, status, date/time, reference, optional next action |
| Confirmation | summary, authoritative values, clear consequence, cancel/confirm |
| Drawer/dialog | labelled, focus-managed, Escape close where safe, loading/error state |

No new component may rely on broad selector overrides or `!important` to
define its normal appearance.

## Critical user journeys

### Place a bet

1. Select an open draw.
2. Select numbers and immediately see limits or restrictions.
3. Enter a stake and see total stake, odds, and available balance.
4. Review a concise, immutable summary.
5. Submit once, show a receipt and updated wallet/ticket state.

### Deposit or withdraw

1. Choose request type.
2. Enter amount with minimum/available-balance guidance.
3. Select payment method and provide the exact required details.
4. Review recipient/sender/reference information.
5. Submit, then show a persistent pending timeline with review outcome and
   recovery/support path.

### Result verification

1. See the confirmed result and draw time.
2. See each ticket's outcome and payout.
3. Link wallet movement to the settled ticket where applicable.

## Implementation boundaries

- Do not change API contracts or financial calculations for visual work.
- Do not introduce client-side mock balances, results, or market states.
- Do not remove existing accessibility labels, loading, error, or empty states
  while replacing presentation.
- New player primitives are introduced alongside legacy styles; legacy rules
  are removed only after their consumers migrate.
- Console and Expo reuse semantic rules and content terminology, but may use
  platform-appropriate components.

## Acceptance criteria for the first implementation slice

The first slice is the player application shell and Home page. It is complete
only when:

- a player can identify the current draw, market status, closing time, and
  primary action in five seconds;
- a closed/no-market state explains what happens next;
- Burmese UI copy is complete for all UI-owned text in the slice;
- 320px, 375px, 768px, 1024px, and 1440px layouts have no overlap, clipped
  essential content, or inaccessible fixed navigation;
- keyboard focus and reduced motion work;
- loading, error, and empty states use the same page hierarchy;
- type-check, lint, and production build pass.
