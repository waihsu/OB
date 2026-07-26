# ADR 0002: Pragmatic CQRS boundaries

- Status: Accepted
- Date: 2026-07-26

## Context

Money operations require transactions, idempotency, audit records, and strict
invariants. Dashboards, lists, and reports need fast, side-effect-free reads.
Using full CQRS with event sourcing and separately persisted projections would
add operational complexity before the product needs it.

## Decision

Use pragmatic CQRS within each feature module:

- **Commands** change state and own transaction, authorization, idempotency,
  audit, and domain invariants.
- **Queries** only read state and never publish a business mutation or update
  the database.
- **Lifecycle** services run scheduled/process work outside request reads.
- Read models may use aggregate SQL and parallel independent queries. They do
  not require a separate event store at this stage.

New large features should prefer `commands.ts`, `queries.ts`, `lifecycle.ts`,
and focused domain helpers over adding unrelated responsibilities to one
`service.ts`.

## Consequences

- The codebase gains clear boundaries without duplicating every database
  model or operating a projection pipeline.
- Full CQRS/event sourcing remains an option if reporting volume or domain
  replay/audit requirements justify the extra infrastructure later.
