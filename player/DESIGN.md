---
name: OB Player
description: A quiet Myanmar-first market desk for clear draw and wallet decisions.
colors:
  canvas: "#0F0E22"
  surface: "#1A1934"
  surface-raised: "#22213F"
  brand: "#2D2A8F"
  primary: "#FFB81C"
  primary-contrast: "#14132B"
  text: "#F3F4F8"
  muted: "#B4B3CC"
  border: "#2F2E52"
  live: "#5FD39B"
  warning: "#FFC864"
  danger: "#FF9A8F"
typography:
  display:
    fontFamily: '"Noto Sans Myanmar", "Pyidaungsu", "Myanmar Text", Inter, "SF Pro Display", "Segoe UI", sans-serif'
    fontSize: "2.35rem–3rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0em"
  body:
    fontFamily: '"Noto Sans Myanmar", "Pyidaungsu", "Myanmar Text", Inter, "SF Pro Text", "Segoe UI", sans-serif'
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.65
  caption:
    fontFamily: '"Noto Sans Myanmar", "Pyidaungsu", "Myanmar Text", Inter, "SF Pro Text", "Segoe UI", sans-serif'
    fontSize: "0.78125rem–0.8125rem"
    fontWeight: 500
    lineHeight: 1.6
  label-mono:
    fontFamily: '"Space Grotesk", "Noto Sans Myanmar", sans-serif'
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.5
rounded:
  control: "14px"
  card: "22px"
  sheet: "32px"
spacing:
  0: "0"
  1: "0.25rem"
  2: "0.5rem"
  3: "0.75rem"
  4: "1rem"
  5: "1.25rem"
  6: "1.5rem"
  7: "1.75rem"
  8: "2rem"
  9: "2.25rem"
  10: "2.5rem"
  12: "3rem"
  16: "4rem"
elevation:
  flat: "none"
  card: "var(--shadow-xs)"
  raised: "var(--shadow-sm)"
  overlay: "var(--shadow-md)"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-contrast}"
    rounded: "{rounded.control}"
    padding: "0 1rem"
    height: "2.75rem"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "0 1rem"
    height: "2.75rem"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "0 0.75rem"
    height: "3rem"
  market-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: "clamp(1.25rem, 2.5vw, 2rem)"
---

# Design System: OB Player

## Overview

**Creative North Star: “Quiet Market Desk”**

OB Player presents draw timing, ticket details, and wallet decisions with the
calm clarity of a well-run service counter. The interface gives current state
and the next useful action room to breathe. Myanmar is the default reading
experience; English remains a complete, deliberate choice.

Gold marks primary actions and selected controls. Indigo defines the brand and
neutral surfaces; green marks verified positive or live states. Product
artwork is illustrative and must never be mistaken for current market data.

**Key Characteristics:**

- Calm, structured, and service-oriented
- Myanmar-first with matching English coverage
- Indigo brand with gold actions and green verified status
- Data-led hierarchy with compact, verifiable details

## Colors

The palette uses indigo surfaces in dark mode and cool neutral surfaces in
light mode. Gold is reserved for primary actions and selection; green marks
verified live and positive states.

### Primary

- **Brand Indigo** (`#2D2A8F`): Brand, focus, and supporting emphasis.
- **Action Gold** (`#FFB81C`): Primary action and selected control in both
  themes.
- **Action Contrast** (`#14132B`): Text and icons on the gold action.

### Neutral

- **Desk Canvas** (`#0F0E22`): Dark application canvas.
- **Desk Surface** (`#1A1934`): Dark card and navigation surface.
- **Raised Surface** (`#22213F`): Dark raised controls and selected surfaces.
- **Clear Text** (`#F3F4F8`): Main text on dark surfaces.
- **Quiet Text** (`#B4B3CC`): Secondary descriptions and supporting labels.
- **Fine Border** (`#2F2E52`): Structural separation and
  control outlines.
- **Caution** (`#FFC864` dark / `#855300` light): Pending or time-sensitive states.
- **Unavailable** (`#FF9A8F` dark / `#B42318` light): Errors and unavailable states.
- **Light surfaces** (`#F3F4F8`, `#FFFFFF`, `#F7F7FB`) and dark surfaces
  (`#0F0E22`, `#1A1934`, `#22213F`) share the same semantic roles.

**The State Color Rule.** Color alone never carries a financial, draw, or
request status; pair it with a label or icon.

## Typography

**Display / Body / Label-Mono Fonts:** Myanmar-capable Noto Sans Myanmar,
Pyidaungsu, and Myanmar Text lead the UI stack. Inter and system sans fallbacks
support English. Roboto Mono is reserved for measured values and identifiers.

### Hierarchy

- **Display** (700, 2.35–3rem, 1.3): Page-level and market headings.
- **Title** (600–750, 1.125–1.5rem, 1.5): Page sections and workflow steps.
- **Body** (400–600, 0.875–1rem, 1.6–1.65): Instructions, content, and form labels.
- **Caption** (600–700, 0.78–0.8125rem, 1.6): Supporting metadata and timestamps.
- **Label-Mono** (600, 0.75rem, 1.5): Numeric measurement and technical IDs.

Myanmar copy may need more vertical room than English. The 1.6–1.65 body and
caption line-height range and 1.5 title line-height keep stacked marks clear.
Let labels wrap before
truncating user-facing instructions; use tabular numerals for balances, odds,
stakes, and countdowns.

## Layout

Player is mobile-first. Core controls stay reachable at narrow widths, while
desktop expands the work area instead of stretching individual text measures.
The observed responsive steps are 640px, 768px, 1024px, and 1280px. Main
content uses a centered, capped container; data lists use full available width.

Spacing follows a 4px base rhythm from 0.25rem through 4rem. Keep related labels and values close, separate
workflow stages clearly, and allow Myanmar text to wrap without overlap.

## Elevation & Depth

Prefer tonal surface steps and a fine border over decorative glow. Shadows
should show physical separation, not simulate live activity. The base scale is
the existing flat/card/raised/overlay semantic tokens. The current player
surface uses flat borders and tonal separation; shadows stay off unless a
specific overlay needs elevation. Focus rings remain visible and distinct
from resting surfaces.

**The Evidence Before Atmosphere Rule.** A surface is allowed to feel polished
only after its value, label, state, and recovery action are clear.

## Shapes

Controls use a 14px radius, cards 22px, and sheets 32px. Borders
are full and quiet. Pills are reserved for short categorical states, game type,
and compact filters. Avoid clipped labels and one-sided decorative stripes.

## Components

- **Buttons:** Compact, clear, and action-led. Primary uses Action Gold;
  outline uses the card surface and a full border. Standard buttons are at
  least 44px high; hover changes color without moving the layout. Keep keyboard
  focus visible; disabled controls reduce emphasis and do not move.
- **Inputs:** Quiet surface, full border, readable label, and a distinct focus
  ring. Validation and network errors sit next to the field or action that
  needs recovery.
- **Navigation:** A restrained horizontal desktop rail and a reachable mobile
  destination bar. Selected state uses a solid semantic accent and a label.
- **Cards:** Neutral surface with a full border. The current market may lead
  the page, but cards do not contain decorative cards for depth.
- **Market card:** Shows source state, the draw value or an explicit unavailable
  state, close timing, and one next action. Never substitute illustrative
  artwork for API-backed values.
- **Wallet wizard:** Keeps request type, amount, and resulting balance visible
  before advancing. Active quick amounts use a solid accent without a halo.
- **Status chip:** Uses a short text label and a semantic tone; status remains
  understandable in monochrome.

## Do's and Don'ts

### Do:

- **Do** use the semantic light and dark tokens for application surfaces.
- **Do** reserve gold for primary actions and green for verified live/positive states.
- **Do** keep balances, odds, dates, and ticket numbers easy to verify.
- **Do** provide Myanmar and English copy for each user-facing workflow.
- **Do** pair every color-coded status with words or an icon.

### Don't:

- **Don't** present decorative numbers, charts, or preview artwork as live data.
- **Don't** use casino-like glow, confetti, or slot-machine motion.
- **Don't** nest cards to create depth or place important copy in narrow columns.
- **Don't** hide the selected draw, stake, or resulting balance before submission.
- **Don't** rely on color alone for errors, open markets, or wallet outcomes.
