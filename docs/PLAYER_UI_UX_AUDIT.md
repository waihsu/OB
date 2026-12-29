# Player UI/UX audit

Review method: UI UX Pro Max checklist and route/component source review.
This is a source-level workflow pass; browser screenshots and real-device checks
are still required before calling the redesign complete.

## Route review

| Route | Main job | Source review | Notes |
| --- | --- | --- | --- |
| `/` | Understand current draws, balance, and recent activity | Reviewed | Dashboard has explicit loading/error/retry state. Check hierarchy and repeated draw summaries in browser. |
| `/draws` | See current and past results | Reviewed | Filtered grouped results and empty/error states are explicit. Verify Burmese date wrapping and dense result rows at narrow widths. |
| `/bet` | Select draw, choose numbers, set stake, review and submit | Reviewed | Desktop uses a sticky slip and mobile has progress cues. Validate the full flow at 375px, especially selection-to-review transitions. |
| `/bets` | Review tickets and cancellation eligibility | Reviewed | Filters and ticket history are clear. Wallet ledger is also shown below ticket history, mixing two jobs and making the page long; consider separating it into a clearly labeled view or moving it under Wallet after browser review. |
| `/wallet` | Request deposit/withdrawal and track requests | Reviewed | Request form and request history are the two primary jobs. Verify mobile order, stale balance behavior, and error messaging when request history fails. |
| `/profile` | Review account, balance, and security status | Reviewed | Summary and security information are grouped. Check that quick links do not duplicate the dedicated details/security pages. |
| `/profile/details` | Update player details | Reviewed | Save action and load error/retry are explicit. Verify field labels and validation feedback on mobile. |
| `/profile/security` | Change password and review sessions | Reviewed | Password form and session management share one page; browser review should confirm the sections remain easy to distinguish on mobile. |
| `/support` | Read and send support messages | Reviewed | Thread and composer have accessible labels and loading/error/empty states. Check long message wrapping and keyboard behavior in browser. |
| `/about` | Understand the product and how to use core flows | Added | Added a short 2D/3D ticket guide, wallet request guidance, and a direct Support link in Burmese and English. |
| `/login` | Sign in | Reviewed | Source includes error handling, disabled submit state, and responsive form structure. Verify narrow-screen spacing and keyboard flow. |
| `/signup` | Create player account | Reviewed | Verify field count, error placement, and the complete registration path in browser. |
| `/forgot-password` | Request a password reset | Reviewed | Verify confirmation/error state and narrow layout in browser. |
| `/reset-password` | Set a new password | Reviewed | Missing-token and mismatch errors are handled. Verify expired-token state and success path. |
| `/verify-email` | Verify or resend email | Reviewed | Status/error paths are represented. Verify mobile flow and resend feedback. |
| `/terms`, `/privacy` | Read legal information | Reviewed | Single-column reading layout. Verify line length, Burmese wrapping, and footer navigation. |

## First simplification targets

1. `/bets`: separate ticket actions from wallet ledger history so players can
   find cancellation and ticket status without scanning an unrelated list.
2. `/wallet`: keep request creation and request history visually distinct, with
   a useful balance and clear state when one query fails.
3. `/bet`: validate the number-selection and slip review path at mobile width;
   avoid exposing secondary options before the primary bet is ready.
4. `/profile/security`: confirm password and session actions are grouped without
   making the page feel like one long undifferentiated form.

## Navigation change

- Replaced the desktop primary Support item with About.
- Added a persistent Help icon in the header that opens Support directly.
- Kept About and Support available in the profile menu so mobile users can reach
  both without adding another crowded bottom-navigation item.

## Verification still required

- Capture authenticated pages at 1440px, 768px, and 375px and review each route.
- Exercise bet placement, cancellation, wallet requests, profile saves, and
  support send flows in the browser.
- Check keyboard focus, confirmation dialogs, empty/error/loading states, and
  Burmese text wrapping on real viewport sizes.
