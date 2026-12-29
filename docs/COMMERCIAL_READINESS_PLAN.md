# OB Commercial Readiness Plan

Status: planning baseline — implementation must follow approved decisions in
this document.
Owner: product owner/operator.
Scope: a deploy-per-client 2D/3D draw platform with a player web app,
operations console, API, and Android player app.

> This is a product and engineering plan, not legal, tax, payments, or gaming
> compliance advice. A launch involving real money requires qualified advice
> for the exact operating jurisdiction before any public rollout.

## 1. Product boundary

OB must be sold as an **operator platform**, not merely as a player UI.
Each client deployment owns its own:

- database and backups;
- player/console/API domains;
- operators and access roles;
- payment accounts and reconciliation process;
- draw schedule and result-source policy;
- branding, support contact, terms, privacy notice, and responsible-use policy.

The server is the sole authority for balance, stake, draw state, limits,
result, and settlement. No client may calculate, alter, or fabricate these
values.

## 2. Decisions that block all financial launch work

The product owner must decide and record these before a client goes live.

| Decision | Required answer | Why it blocks launch |
| --- | --- | --- |
| Operating jurisdiction | Country/region and legal entity | Rules differ for betting, payments, age, privacy, tax, and advertising |
| Product permission | Is real-money activity permitted, licensed, or prohibited? | Determines whether the service may be offered at all |
| Player eligibility | Minimum age, geography, identity checks, excluded users | Prevents ineligible participation |
| Money model | Manual wallet reconciliation, licensed provider, or demo credits only | Defines deposit/withdrawal controls |
| Result authority | Approved source per game and fallback source | Determines who can declare a result |
| Dispute policy | Cutoff, cancellation, wrong-result, refund, payout-dispute policy | Defines operator and customer recovery |
| Support owner | Hours, language, escalation owner, response target | Prevents abandoned money disputes |
| Client responsibility | Who owns data, support, payment accounts, and incident response? | Required for deploy-per-client operation |

Until these are resolved, the product can be developed and tested with
non-production data but must not be represented as real-money ready.

## 3. Operating model: per-client deployment

### Required isolation

Each client receives a separate environment. Do not share a database, payment
account, Better Auth secret, storage token, or admin users between clients.

```text
Client A: player A + console A + API A + DB A + backups A
Client B: player B + console B + API B + DB B + backups B
```

### Configuration contract

Before deployment, a client configuration package must contain:

- organisation/display name, logo, accent, support contact;
- approved player and console origins;
- API/database credentials stored only as deployment secrets;
- operational timezone (currently Myanmar time for 2D schedules);
- game types, odds, limits, schedule, result authority;
- payment methods and accounts;
- initial administrators and least-privilege operators;
- data retention, backup, and incident contacts.

No secret is placed in a frontend build, documentation screenshot, chat, or
source repository.

## 4. Draw lifecycle policy

Draw automation must differ by source. The lifecycle must be understandable
and auditable, rather than hidden in cron jobs.

### States

```text
draft -> open -> closed -> result_pending_review -> resulted -> settled
                         \-> cancelled
```

- `draft`: scheduled but unavailable to players.
- `open`: bets accepted until the authoritative close instant.
- `closed`: betting is off; result is awaited.
- `result_pending_review`: a source/operator proposed a result; no wallet
  movement has happened.
- `resulted`: authorised operator has confirmed the result.
- `settled`: tickets finalised and winning wallet credits posted.
- `cancelled`: no result will be settled; a defined refund policy applies.

### Source policy

| Action | Thai/generated 2D | Manual 2D / 3D |
| --- | --- | --- |
| Create schedule | automated schedule sync | authorised operator/recurring scheduler |
| Close | automatic at cutoff | automatic at close time |
| Result intake | external source proposes result | operator enters result |
| Result verification | authorised operator confirms | second authorised operator/admin confirms |
| Settlement | confirmation required | confirmation required |
| Emergency override | admin + reason + audit | admin + reason + audit |

### Non-negotiable controls

- The betting API independently rejects a stake at or after `closeAt`, even if
  a background job is delayed.
- A normal operator cannot close a future draw before its close time.
- Emergency close/cancel is admin-only, requires a reason, and is auditable.
- A source sync cannot overwrite a confirmed/settled result.
- Result correction after settlement is not a normal edit; it is a separate,
  approved financial correction process.
- Settlement must show a preview: result, winning/losing ticket counts, total
  payout, and affected wallet credits before confirmation.
- Auto-settlement is disabled by default. If a client explicitly enables it,
  the configuration, approval owner, monitoring, and rollback procedure must
  be documented.

## 5. Money and wallet controls

### Ledger rules

- Wallet balance is a derived operational value; immutable ledger entries are
  the financial record.
- Every bet debit, refund, deposit approval, withdrawal approval, settlement
  credit, and manual correction has a reference, actor, timestamp, and audit
  record.
- Operators never alter wallet balances directly in SQL.
- Idempotency is mandatory for all player and operator money-writing requests.

### Deposit/withdrawal workflow

```text
Player request -> evidence/reference -> duplicate check -> operator review
-> approve/reject with reason -> wallet/treasury entry -> player notification
```

Required controls:

- configurable minimum/maximum values and daily thresholds;
- duplicate reference detection and evidence review;
- clear pending, approved, rejected, and cancelled states;
- rejection reasons visible to the player;
- two-person review threshold for large amounts;
- withdrawal recipient verification and change-history;
- reconciliation against actual payment-account statements;
- no payment account or sensitive evidence in general logs.

For digital deposits, the player must provide the transfer reference required
by the selected payment method and upload proof before submitting. An in-person
cash deposit is a separate manual flow: the player must hand cash to the shop,
and the request stays pending until an operator confirms receipt. The UI must
make this exception explicit so cash cannot be mistaken for a digital transfer.

### Settlement and corrections

- Settlement is transactional and idempotent.
- A payout preview is required before the commit action.
- A completed settlement can only be corrected via a dedicated correction case
  with reason, approver, affected ledger rows, player notification, and audit.
- Daily operations must reconcile: wallet liability, pending requests, payout
  total, payment accounts, and treasury balances.

## 6. People, permissions, and accountability

| Role | Allowed responsibility | Must not do alone |
| --- | --- | --- |
| Viewer | Read operations/audit/report data | Change draws, money, limits, users |
| Operator | Routine draw, wallet, support actions | High-value approval, emergency override, role change |
| Admin | Access management, policy configuration, emergency override | Unlogged financial correction |
| Owner/compliance approver | Daily sign-off, exceptions, incidents | Bypass audit trail |

Before launch add:

- MFA or equivalent strong account protection for console users;
- active-session/device review and forced logout;
- dual approval thresholds for high-risk money/draw actions;
- an operator action reason field for emergency/manual exceptions;
- audit review and daily sign-off process.

## 7. Player product requirements

### Core journeys

1. Onboard and verify account.
2. View an open market and its close time.
3. Choose numbers, stake, review, and receive a ticket receipt.
4. Understand pending/resulted/settled ticket state.
5. Deposit or withdraw with a transparent request timeline.
6. View wallet movements linked to ticket/request references.
7. Ask support and retain the conversation history.

### Trust requirements

- Myanmar-first UI; English is a user preference.
- Every financial action has clear amount, status, time, reference, and next
  action.
- The UI does not imply that decorative/live values are official results.
- No bet is submitted without a review of market, selected numbers, stake per
  number, total stake, available balance, and applicable limits.
- Loading, network failure, stale data, market closed, insufficient balance,
  and rejected-payment states explain recovery.
- Responsible-use controls, self-exclusion, spend/time limits, and support
  escalation are product requirements once jurisdictional rules are decided.

## 8. Security, privacy, and resilience

### Security minimum

- Rotate any credential ever exposed in a chat, screenshot, log, or commit.
- Production uses restricted database roles, TLS, rate limits, CORS allowlists,
  secure cookies, security headers, and monitored auth/write endpoints.
- Independent security testing precedes financial launch.
- Dependencies, worker configuration, secrets, access roles, and upload rules
  are reviewed on every release.

### Resilience minimum

- Tested backup and restore for each client database.
- Restore owner, approval path, recovery target, and backup retention recorded.
- Health/readiness monitoring and alerts for API, database pool, cron failure,
  source-feed failure, payment-review backlog, and settlement failure.
- Incident runbooks for wrong result, duplicate payment, source outage, data
  loss, credential exposure, and unauthorised operator activity.

## 9. Engineering delivery phases

### Phase A — policy and data model (blocker)

- Approve the decisions in section 2.
- Add draw source/policy and `result_pending_review` state.
- Add emergency action reason and approval metadata.
- Disable default auto-settlement and block premature manual close.
- Add settlement preview endpoint and tests.

**Exit:** lifecycle state transitions, permissions, and financial side effects
are fully specified and integration-tested.

### Phase B — operations safety

- Rebuild Console Draw Operations around lifecycle queues, not raw tables.
- Build settlement preview/confirmation and high-risk action dialogs.
- Add wallet reconciliation queue, duplicate review, threshold approvals, and
  daily close sign-off.
- Add admin account hardening and audit drill-down.

**Exit:** an operator can complete a day without direct database access and
every money/draw exception is attributable.

### Phase C — player trust flows

- Finish simplified Bet flow and immutable receipt.
- Build wallet request timeline and linked ledger history.
- Finish tickets/results/support/profile states.
- Apply the approved player design system across web and Android.

**Exit:** a first-time player can complete each journey without relying on an
operator to interpret the UI.

### Phase D — white-label delivery

- Create an environment configuration checklist and deployment automation.
- Document client onboarding, branding, payment setup, administrator bootstrap,
  monitoring, backup, and handover.
- Validate a clean client deployment from zero.

**Exit:** a second isolated client instance can be provisioned repeatably.

### Phase E — assurance and launch

- Run unit, integration, security-boundary, and end-to-end journey tests.
- Load-test isolated staging.
- Complete accessibility and responsive QA.
- Run backup/restore and incident exercises.
- Complete legal/compliance and independent security review.

**Exit:** signed release checklist for one named client deployment.

## 10. Immediate next implementation order

1. Freeze new cosmetic player UI work.
2. Implement Phase A draw-lifecycle safety controls.
3. Add integration tests for premature close, result review, settlement preview,
   double settlement, cancellation/refund, and source outage.
4. Rebuild the Console draw queue around approved lifecycle transitions.
5. Only then continue wallet/player UI work against the final business rules.

## 11. Current known blockers

- Phase A has added the `result_pending_review` state, blocked premature manual
  closing, and requires a different operator to confirm a manually proposed result.
- Scheduled settlement is disabled for controlled release; a settlement remains
  an explicit operator action after result confirmation.
- Console settlement now has a read-only preview of the confirmed result,
  pending/winning/losing ticket counts, and payout total before the commit action.
- `0022_dapper_wrecker.sql` is now a no-op because it duplicated objects from
  earlier migrations. A clean-database migration run is still required to confirm
  the complete migration chain.
- Client-specific legal/payment/responsible-use requirements are undecided.
- Existing working tree and database migration history require cleanup before
  a controlled commercial release process.
