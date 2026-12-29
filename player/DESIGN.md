---
name: OB Player
description: A quiet Myanmar-first market desk for clear draw and wallet decisions.
colors:
  canvas: "#0a0f0d"
  surface: "#121916"
  surface-raised: "#18211d"
  primary: "#22c55e"
  primary-contrast: "#04130a"
  text: "#f1f7f3"
  muted: "#a9b8ae"
  border: "rgba(222, 239, 229, 0.14)"
  warning: "#f6b84e"
  danger: "#fb8a73"
typography:
  display:
    fontFamily: '"Noto Sans Myanmar", "Pyidaungsu", "Myanmar Text", Inter, "SF Pro Display", "Segoe UI", sans-serif'
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0em"
  body:
    fontFamily: '"Noto Sans Myanmar", "Pyidaungsu", "Myanmar Text", Inter, "SF Pro Text", "Segoe UI", sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: '"Noto Sans Myanmar", "Pyidaungsu", "Myanmar Text", Inter, "SF Pro Text", "Segoe UI", sans-serif'
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.35
  label-mono:
    fontFamily: '"Roboto Mono", "SF Mono", Consolas, "Liberation Mono", monospace'
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.25
rounded:
  sm: "0.25rem"
  md: "0.375rem"
  lg: "0.5rem"
  xl: "0.75rem"
  card: "1rem"
spacing:
  1: "0.25rem"
  2: "0.5rem"
  3: "0.75rem"
  4: "1rem"
  5: "1.25rem"
  6: "1.5rem"
  8: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-contrast}"
    rounded: "{rounded.md}"
    padding: "0 1rem"
    height: "2.75rem"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "0 1rem"
    height: "2.75rem"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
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

Green marks an available action or a verified live state. Neutral surfaces
carry the rest of the interface so financial values, draw status, and ticket
outcomes stay easy to compare. Product artwork is illustrative and must never
be mistaken for current market data.

**Key Characteristics:**

- Calm, structured, and service-oriented
- Myanmar-first with matching English coverage
- Green reserved for primary actions and meaningful status
- Data-led hierarchy with compact, verifiable details

## Colors

The palette uses quiet charcoal surfaces in dark mode and soft green-white
surfaces in light mode. The accent stays focused on action and status.

### Primary

- **Market Green** (`#22c55e`): Primary action and confirmed available state
  in dark mode. Light mode uses the matching semantic action token.
- **Action Contrast** (`#04130a`): Text and icons on the dark-mode primary
  action.

### Neutral

- **Desk Canvas** (`#0a0f0d`): Dark application canvas.
- **Desk Surface** (`#121916`): Dark card and navigation surface.
- **Raised Surface** (`#18211d`): Dark raised controls and selected surfaces.
- **Clear Text** (`#f1f7f3`): Main text on dark surfaces.
- **Quiet Text** (`#a9b8ae`): Secondary descriptions and supporting labels.
- **Fine Border** (`rgba(222, 239, 229, 0.14)`): Structural separation and
  control outlines.
- **Caution** (`#f6b84e`): Pending or time-sensitive states.
- **Unavailable** (`#fb8a73`): Errors and unavailable states.

**The State Color Rule.** Color alone never carries a financial, draw, or
request status; pair it with a label or icon.

## Typography

**Display / Body / Label-Mono Fonts:** Myanmar-capable Noto Sans Myanmar,
Pyidaungsu, and Myanmar Text lead the UI stack. Inter and system sans fallbacks
support English. Roboto Mono is reserved for measured values and identifiers.

### Hierarchy

- **Display** (700, 2.75rem, 1.1): Page-level brand and hero headings.
- **Title** (600–750, 1.125–1.375rem, 1.2): Page sections and workflow steps.
- **Body** (400–600, 0.875–1rem, 1.45–1.5): Instructions, content, and form labels.
- **Caption** (600–700, 0.75rem, 1.25): Supporting metadata and timestamps.
- **Label-Mono** (600, 0.75rem, 1.25): Numeric measurement and technical IDs.

Myanmar copy may need more vertical room than English. Let labels wrap before
truncating user-facing instructions; use tabular numerals for balances, odds,
stakes, and countdowns.

## Layout

Player is mobile-first. Core controls stay reachable at narrow widths, while
desktop expands the work area instead of stretching individual text measures.
The observed responsive steps are 640px, 768px, 1024px, and 1280px. Main
content uses a centered, capped container; data lists use full available width.

Spacing follows a quarter-rem base rhythm (0.25rem, 0.5rem, 0.75rem, 1rem,
1.25rem, 1.5rem, and 2rem). Keep related labels and values close, separate
workflow stages clearly, and allow Myanmar text to wrap without overlap.

## Elevation & Depth

Prefer tonal surface steps and a fine border over decorative glow. Shadows
should show physical separation, not simulate live activity. The base scale is
`0 1px 2px rgba(15, 23, 42, 0.06)` through `0 26px 72px rgba(15, 23, 42, 0.105)`
in light mode and uses soft black elevation in dark mode. Focus rings remain
visible and distinct from resting shadows.

**The Evidence Before Atmosphere Rule.** A surface is allowed to feel polished
only after its value, label, state, and recovery action are clear.

## Shapes

Controls use compact rounded corners (4–8px); cards use a 16px radius. Borders
are full and quiet. Pills are reserved for short categorical states, game type,
and compact filters. Avoid clipped labels and one-sided decorative stripes.

## Components

- **Buttons:** Compact, clear, and action-led. Primary uses Market Green;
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
- **Do** reserve green for primary action and meaningful live or selected state.
- **Do** keep balances, odds, dates, and ticket numbers easy to verify.
- **Do** provide Myanmar and English copy for each user-facing workflow.
- **Do** pair every color-coded status with words or an icon.

### Don't:

- **Don't** present decorative numbers, charts, or preview artwork as live data.
- **Don't** use casino-like glow, confetti, or slot-machine motion.
- **Don't** nest cards to create depth or place important copy in narrow columns.
- **Don't** hide the selected draw, stake, or resulting balance before submission.
- **Don't** rely on color alone for errors, open markets, or wallet outcomes.
