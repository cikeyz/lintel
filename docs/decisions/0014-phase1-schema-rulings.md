# ADR 0014 - Resolve Phase 1 schema and requirement conflicts

Status: Accepted for internal authoring, 2026-10-13 under CONT-03.
Recorded: 2026-10-13. Publication/independent PR review is pending.

## Context

The fused project needs an explicit repository-local decision trail. The frozen planning pack is source evidence and is never edited into the target implementation.

## Decision

Adopt SR-01..SR-31 in docs/02-data/schema-rulings.md and the paired PRD/RTM/model/dictionary/catalog. Final bills use cycle/tenancy/kind identity; deposit direction is by nonnegative kind; baseline/evidence and bed attribution are explicit; a canonical charge-to-line link replaces the circular backlink. Preserve money, history, scope and concurrency guards. Domain replay uses append-only audit metadata plus partial uniqueness. Independent G1/schema review and actual clean-PG16 evidence remain separate; this decision does not manufacture a passed gate.

## Alternatives and consequences

Keep the prior topology/implicit conventions, or record the chosen design and its supersession. The chosen design gives one current authority with traceable requirements and reviewable paired documents. It still requires observed build/test/review evidence; it does not claim existing application code. For the detailed competing schema forms, see schema-rulings.md.

Sources: User: Resolve that autonomously; continuation CONT-03; schema-rulings.md; docs/reference/planning-snapshot/consolidation/C06-architecture.md; docs/00-pm/minutes/2026-10-13-continuation.md.
