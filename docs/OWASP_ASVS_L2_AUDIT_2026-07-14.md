# OWASP ASVS L2 Security Audit

**Assessment date:** 2026-07-14  
**Scope:** `console`, `player`, `server`, Cloudflare Worker/Pages configuration.  
**Method:** source and configuration review plus existing automated-test review. No active scan or attack was run against production.

## Verdict

**Do not claim ASVS L2 compliance yet.** The code has useful security controls, but the two high-priority findings below must be remediated and verified before a financial production launch.

## Findings requiring remediation

| ID | Severity | ASVS area | Finding | Evidence | Required remediation |
|---|---|---|---|---|---|
| OB-ASVS-01 | Critical | V6 Authentication | Password hashes use one fast HMAC-SHA-256 operation derived from the application secret. This is not a password-hashing/KDF algorithm and is vulnerable to efficient offline guessing if the credential database is exposed. | `server/src/modules/auth/password.ts` | Migrate to Argon2id (preferred) or scrypt with a unique random salt and production-grade cost parameters. Support legacy-hash verification only long enough to rehash users at next login; then remove it. Force password reset for privileged users after release. |
| OB-ASVS-02 | High | V5 Validation / V12 Files | The wallet-request API accepts a player-supplied `paymentProofUrl` string without proving it was produced by the authenticated UploadThing upload flow. A player can submit an arbitrary URL for an admin to open. | `server/src/modules/wallet-request/routes.ts`, `server/src/modules/wallet-request/service.ts` | Store and validate an UploadThing key issued for the authenticated user, allow only the expected UploadThing host/key pattern, and reject arbitrary URLs. Keep proof files private or use short-lived signed viewing URLs. |
| OB-ASVS-03 | High | V6 Authentication | The admin console has no MFA and does not require verified email. The console can approve wallets, settle draws, and create treasury entries. | `server/src/modules/auth/auth.ts` | Require MFA for all admin accounts; require email verification (or use invite-only provisioning) before activation. Re-authenticate for treasury adjustment, payment-account changes, and privileged role changes. |
| OB-ASVS-04 | High | V1 Architecture / V8 Data Protection | Privileged financial actions are single-person actions. Treasury adjustment, owner capital, payment-account configuration, draw result, and settlement do not require a second approver or a value threshold. | `server/src/modules/treasury/routes.ts`, `server/src/modules/draw/routes.ts`, `server/src/modules/settlement/routes.ts` | Add maker-checker approval for high-risk actions, require reason/reference, set amount thresholds, and alert the owner on privileged actions. |
| OB-ASVS-05 | Medium | V14 Configuration | In-app rate limits are configured, but Cloudflare WAF/rate-limit rules are only documented; their live dashboard configuration was not verifiable from source. | `docs/CLOUDFLARE_DEPLOYMENT.md`, `server/wrangler.jsonc` | Confirm and evidence Cloudflare WAF/rate-limit rules for auth, upload, player writes, and admin writes. Enable Cloudflare Bot protection appropriate to the plan. |
| OB-ASVS-06 | Medium | V10 Business Logic | The full integration suite cannot currently run because the dedicated test database is missing `treasury_reconciliations`. This blocks repeatable verification of the current financial controls. | `server/src/test/integration-setup.ts`; test failure observed during audit | Reset/fix the dedicated test database, run its migrations, and make all integration tests required in CI. |

## Controls observed in source review

| ASVS area | Status | Evidence |
|---|---|---|
| V1 / V4 Access control | Partial pass | Admin APIs use `requirePermission`; active profile and role are loaded server-side in `server/src/modules/admin/middleware.ts`. Treasury permissions are admin-only in `server/src/modules/admin/permissions.ts`. Manual role-bypass testing is still required. |
| V2 / V5 Input validation | Partial pass | Zod validates positive integer money amounts, draw numbers, pagination, request sizes, and allowed upload media types in route modules. All high-risk routes still require negative/overflow/fuzz tests. |
| V3 Session management | Partial pass | Separate console/player cookie prefixes, server-side session lookup, session caps, password-reset session revocation, and player session revocation are implemented in `server/src/modules/auth/*`. Cookie attributes and logout invalidation need browser-level verification. |
| V4 API authorization | Partial pass | Player routes derive user identity from the session rather than client-supplied user IDs. Admin write routes use permission middleware. Test every route with viewer, operator, admin, and unauthenticated accounts. |
| V7 Error handling | Pass in code review | Unknown errors are converted to a generic 500 response in `server/src/lib/errors.ts`; request IDs are returned and details are only supplied for application validation errors. |
| V8 Data protection | Partial pass | Production CORS uses an explicit origin allow-list; DB TLS is configured to verify certificates. Payment proof storage privacy was not demonstrated. |
| V9 Communications | Partial pass | HTTPS/HSTS and restrictive API/Page security headers are configured in `server/src/http/middleware/security-headers.ts` and `console/public/_headers`. Validate headers on live domains. |
| V10 Business logic | Strong partial pass | Bet placement checks cut-off twice, uses transactions and advisory locks; settlement and wallet approvals have idempotency/concurrency tests; audit logs are written. The test DB issue prevents a complete repeatable result. |
| V11 Files | Partial pass | Upload endpoint restricts type and size and requires a player session. Proof URL ownership/host validation is missing (OB-ASVS-02). |
| V13 Logging | Partial pass | Audit logs exist for wallet, draw, settlement, treasury, and profile actions. Confirm Cloudflare log retention, access control, and alerting outside source review. |
| V14 Configuration | Partial pass | CSP, HSTS, nosniff, DENY frame protection, CORS allow-list, production env validation, database-backed rate limits, and protected health endpoints are configured. Live Cloudflare WAF, DNS, access policy, and secret rotation require manual evidence. |

## Required manual verification before launch

Perform these only with authorized test accounts, preferably in staging.

1. **Authorization matrix:** Call every admin write endpoint as viewer, operator, admin, and unauthenticated. Only intended roles must receive success; all others must receive 401/403.
2. **Session test:** Login, copy a protected API request, logout, replay it, and confirm it fails. Test session limit and password-reset revocation.
3. **Financial idempotency:** Replay wallet approval, settlement, bet placement, and treasury-entry requests. Balances, ledger rows, and treasury rows must change once only.
4. **Cutoff bypass:** Replay a bet request after its draw closes. It must be rejected even when bypassing the UI.
5. **CSV safety:** Export notes beginning with `=`, `+`, `-`, and `@`; Excel must render text, not execute a formula. Confirm Burmese text is readable and exports include all filtered pages.
6. **Proof upload:** Attempt to submit a non-UploadThing URL, another player's URL, an oversized file, and a wrong MIME type. All must be rejected after OB-ASVS-02 is fixed.
7. **Cloudflare:** Capture evidence of HTTPS redirect, HSTS, CSP, CORS preflight, WAF/rate-limit rules, bot protection, and restricted dashboard access.
8. **Operations:** Verify backup restore to an isolated database and ensure only authorized staff can access production database credentials and Cloudflare tokens.

## Evidence to retain

- Completed authorization matrix with request IDs and outcomes.
- CI log showing type-check, unit tests, integration tests, and migrations passed.
- Screenshot/export of Cloudflare WAF and rate-limit policies.
- Backup/restore drill date, operator, and outcome.
- Monthly privileged-user access review.
- Daily reconciliation and daily-report sign-off records.

## Retest gate

The next audit should begin only after OB-ASVS-01 through OB-ASVS-03 are remediated. The system may be described as **"ASVS L2 assessment in progress"** until all required findings and manual checks have evidence. It must not be described as ASVS-compliant before then.
