# ADR 0003: Best-effort realtime invalidation

- Status: Accepted
- Date: 2026-07-26

## Context

After a successful command, connected players should refresh affected read
models. The database write must not be rolled back merely because a Durable
Object websocket broadcast is temporarily unavailable.

## Decision

`publishPlayerResources` is intentionally non-blocking. In a Worker request it
uses `ExecutionContext.waitUntil`; outside that context it is fire-and-forget.
Delivery failures are logged as `realtime.publish_failed` with structured error
data. Realtime events are invalidations, not the source of truth: clients
refetch on reconnect, focus, and their normal stale-time policy.

## Consequences

- A missed realtime event can delay a UI refresh but cannot lose or corrupt a
  wallet, bet, draw, or ledger mutation.
- There is no automatic retry queue yet because an invalidation can be safely
  recovered by the next client refetch. If product requirements demand
  guaranteed delivery (for example a legal notification), use a persisted
  outbox plus Queue/Workflow rather than this channel.
