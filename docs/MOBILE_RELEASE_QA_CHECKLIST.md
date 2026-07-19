# OB Android Player App — Release QA Checklist

Run this on a real Android phone using a non-production test player and an
operator/admin account. Record the date, build version, tester, and outcome
for every failed or blocked item.

## 1. Environment gate

- [ ] The installed app points to the intended HTTPS API origin.
- [ ] The API health endpoint responds and the player login endpoint is reachable.
- [ ] `BETTER_AUTH_URL`, `CORS_ORIGINS`, and `MOBILE_APP_SCHEME=ob://` match the deployed environment.
- [ ] `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are configured before testing email flows.
- [ ] Test payment accounts are enabled in the admin console; do not use real customer money during QA.

## 2. Authentication and deep links

- [ ] Email/password sign-in succeeds and opens Home.
- [ ] Invalid credentials show an understandable error without revealing account details.
- [ ] Google sign-in returns to the app and no sign-in screen remains over Home.
- [ ] New player registration requires name, a password of 8+ characters, age confirmation, and legal consent.
- [ ] Verification email opens the installed app at `ob://verify-email` and the verified account can sign in.
- [ ] Resend verification email works without exposing other users' information.
- [ ] Forgot-password email opens `ob://reset-password?token=...` in the installed app.
- [ ] Password reset rejects a missing/expired token, rejects mismatched passwords, and accepts a valid new password.
- [ ] After password reset, previous sessions are revoked as configured and the new password works.

## 3. Wallet and money integrity

- [ ] Available balance equals the player wallet balance shown by the admin console.
- [ ] A deposit request requires amount, valid payment account, sender details, six-digit reference, and receipt image.
- [ ] A withdrawal cannot exceed approved available balance.
- [ ] Submission creates one pending request; repeating a tap does not create duplicates.
- [ ] Pending request can be cancelled before operations review.
- [ ] Admin approval changes the balance only once and creates one wallet activity entry.
- [ ] Rejected/cancelled requests do not change the player wallet balance.
- [ ] Wallet activity labels and `Balance after` values match the ledger in the admin console.

## 4. Betting and results

- [ ] 2D direct/reverse/front/back/double/brake/round/even-odd methods expand to the expected exact numbers.
- [ ] 2D number limit feedback prevents over-limit selection before final submit.
- [ ] 3D accepts only three digits.
- [ ] The selected draw is open and the displayed close time matches admin configuration.
- [ ] A submitted ticket debits the player balance once and appears in My tickets.
- [ ] A pending ticket can be cancelled only while its draw remains open; the refund appears once.
- [ ] Settled result, winning payout, and lost ticket status agree with the admin settlement result.
- [ ] Recent results display result times, not betting close times.

## 5. Account, support, and legal

- [ ] Player can edit display name and sees the changed value after refresh/re-login.
- [ ] Password change requires the current password and leaves the current phone signed in.
- [ ] Active devices list distinguishes the current device; "Sign out other devices" leaves this device active.
- [ ] Support message creates one thread; an admin reply appears after refresh or within the 30-second in-app refresh interval.
- [ ] Terms and Privacy Policy can be opened from registration and display the controlled-use disclaimer.

## 6. Device resilience and presentation

- [ ] Light mode and dark mode text, inputs, cards, and action buttons are readable.
- [ ] Small Android screen: wallet balance badge, tabs, forms, message bubbles, and legal screens do not overflow.
- [ ] Rotate only if orientation support is intentionally enabled; this app is portrait-only by configuration.
- [ ] Offline mode shows a clear retryable error and does not erase a completed transaction.
- [ ] Kill and reopen the app: secure session persists when valid; expired session returns to sign-in.
- [ ] No secrets, database URLs, tokens, payment credentials, or stack traces appear in the app or logs.

## Release decision

- [ ] All required checks passed on the release candidate APK/AAB.
- [ ] Admin reconciliation for the test deposits/withdrawals is signed off.
- [ ] Security/operations owner reviewed the release notes and known limitations.
- [ ] Build version and Android `versionCode` are increased before publishing.

Do not mark the mobile application production-ready until every applicable item
has an evidenced pass or an explicitly accepted risk.
