# ADR 0001: Scheduled draw lifecycle and read-only queries

- Status: Accepted
- Date: 2026-07-26

## Context

The draw list query previously ensured the Thai Stock daily schedule and
closed expired draws. That made `GET /admin/draws` mutate database state. More
admin refreshes therefore meant more lifecycle work, and the correctness of a
market could depend on a read request arriving at the right time.

Cloudflare Cron executes at least once, so scheduled operations also need to
be safe when retried or duplicated.

## Decision

- `draw/queries.ts` contains `listDraws` and is side-effect free.
- `draw/lifecycle.ts` owns the scheduled orchestration: close expired draws,
  sync the Thai Stock source, then settle resulted draws.
- The Worker Cron invokes that lifecycle every five minutes.
- Placing or cancelling a bet checks `draw.status` and `draw.closeAt` inside
  its transaction. It does not close unrelated draws as a side effect.

## Consequences

- A stale open draw can remain visibly open for up to the Cron interval, but
  it cannot accept a late bet because the command validates `closeAt`.
- The lifecycle commands use conditional updates and settlement idempotency,
  making Cron retries safe.
- Market lifecycle observability is available through `draw.lifecycle.*`
  structured log events.

## Alternatives considered

- Keep mutations inside list APIs: rejected because GET is no longer safe to
  cache, retry, or scale independently.
- Run a separate Worker now: deferred. The current lifecycle is small and
  already isolated in one module; a dedicated Worker or Queue can be added if
  CPU, latency, or operational isolation requires it.
