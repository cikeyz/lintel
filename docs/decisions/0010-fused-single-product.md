# ADR 0010 - One application, database and UI

Status: Accepted, inherited 2026-10-02.
Recorded: 2026-10-13. Publication/independent PR review is pending.

## Context

The fused project needs an explicit repository-local decision trail. The frozen planning pack is source evidence and is never edited into the target implementation.

## Decision

One Hono API, one React SPA and one PostgreSQL16 schema contain Ledger and Upkeep with real FKs and same-transaction internal calls. No peer API, HMAC, inbox, sequence store, stub, live switch or reconcile bridge. Reminder-only outbox remains. Supersedes the two-app clauses in 0002/0003/0004.

## Alternatives and consequences

Keep the prior topology/implicit conventions, or record the chosen design and its supersession. The chosen design gives one current authority with traceable requirements and reviewable paired documents. It still requires observed build/test/review evidence; it does not claim existing application code. For the detailed competing schema forms, see schema-rulings.md.

Sources: C06 section 6.3; README Overview; docs/reference/planning-snapshot/consolidation/C06-architecture.md; docs/00-pm/minutes/2026-10-13-continuation.md.
