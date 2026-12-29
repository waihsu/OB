# Admin UI/UX audit

Review method: UI UX Pro Max UX checklist, route and component source review,
product terminology / workflow checks, plus authenticated browser captures of
all operational routes at 1440px, 768px, and 375px.

## Page review

| Route | Main job | Source review | Findings / changes |
| --- | --- | --- | --- |
| `/` Dashboard | See operational queues and financial health | Reviewed | Put the action queue directly below the status summary; avoid showing an empty queue as clear when source data failed to load. |
| `/draws` | Create, close, enter results, and settle draws | Reviewed | Removed the redundant “Visible” metric; the list and pagination already expose the visible rows. |
| `/bets` | Enter and inspect bets | Reviewed | Removed the second KPI summary that repeated the same counts; labels now identify filtered-page values. |
| `/wallets` | Review requests, adjust balances, and inspect ledger | Reviewed | Removed repeated credit/debit totals; moved payment setup to a direct Settings link instead of a tab that only redirected. |
| `/users` | Create accounts and manage user access | Browser reviewed | Collapsed account creation by default; mobile and tablet use user cards with copy ID, verify, access controls, and quick links; desktop keeps the full table. |
| `/users/$userId` | Inspect one player account | Reviewed | User ID has a copy action; account and activity context stay grouped. |
| `/ledger` | Trace wallet movements | Reviewed | Removed a second set of entry/credit/debit values that duplicated the summary. |
| `/reports` | Review a daily report and close the day | Reviewed | Moved sign-off below the report and treasury review so the approval action follows its evidence; localized the summary values and labels. |
| `/risk` | Inspect unusual bet and wallet patterns | Browser reviewed | Removed the repeated total signal count, added repeated-user count, and replaced a misleading “0 withdrawals” warning with general review guidance. Summary typography scales down on narrow screens. |
| `/support` | Find a conversation and reply | Browser reviewed | Two-pane layout applies below 1536px; player context appears at wider desktop sizes. Empty chat state hides the inactive composer. |
| `/settings` | Configure payment accounts and wallet limits | Reviewed | Marked currency, timezone, and language as reference defaults rather than editable settings. |
| `/audit` | Trace admin and system actions | Reviewed | Removed summary values duplicated in a second metrics row. |
| `/bet-limits` | Set 2D/3D stake and number limits | Reviewed | Mode-specific per-number input is in place; removed repeated limit values and kept the unique payout exposure note. |
| `/login` | Sign in to the console | Source reviewed | Prevented duplicate submits, disabled fields during request, added busy feedback, and made network errors recoverable inline. Narrow-screen visual review remains pending. |
| `/terms`, `/privacy` | Read legal information | Source reviewed | Confirmed readable single-column content and clear route links; content is explicitly marked as an operational template needing review before public launch. Narrow-screen visual review remains pending. |

## Myanmar copy pass

- Shortened the Admin navigation groups and page labels while preserving
  Myanmar as the default language.
- Trimmed repeated dashboard helper text and status wording; operational
  meaning and English-language mode remain intact.
- In Draws and Bet limits, removed redundant eyebrow labels. In Reports,
  removed the header description repeated by the report summary. Shortened
  operational copy in Bets, Reports, and 2D/3D limits while preserving limits,
  validation, and approval guidance.
- In Users, Wallets, and Support, removed repeated eyebrow headings, reduced
  page-scope filler, and shortened table/form labels. Moved cancellation-fee
  guidance beside its field so it no longer competes with wallet-limit setup.
- Continue the same concise-copy pass on page-specific forms and tables after
  browser review confirms which labels actually wrap or crowd the layout.

## Browser verification

- Authenticated browser capture completed for 12 operational routes at 1440px,
  768px, and 375px (36 screenshots under `/tmp/ob-admin-ui-qa/screens`).
- No browser page errors or failed HTTP responses were recorded during capture.
- Every captured route stayed within the viewport width at all three sizes.
- Mobile Users, Support, and Risk layouts were visually reviewed and adjusted.
- Mobile Dashboard and Reports metric grids now use two columns; screenshots
  confirmed reduced vertical scrolling while preserving the metric labels.
- Keyboard check on the authenticated Bets page confirmed the cancel dialog
  receives focus, Tab stays within it, Escape closes it, and focus returns to
  the button that opened it. The same focus utility is used by wallet confirm
  dialogs and payment proof preview.

## Remaining visual review

- Exercise loading, empty, and API error states intentionally; the capture used
  local demo data available at review time.
- Treasury forms and history remain vertically stacked on mobile so their
  labels and controls stay readable; review whether those sections should gain
  progressive disclosure after task testing with operators.
- Run the same keyboard flow on wallet approval/rejection, manual adjustment,
  and payment proof preview before calling the interaction review complete.
