# ADR 0007 - Exact integer-centavo billing

Status: Accepted, inherited.
Recorded: 2026-10-13. Publication/independent PR review is pending.

## Context

The fused project needs an explicit repository-local decision trail. The frozen planning pack is source evidence and is never edited into the target implementation.

## Decision

Use integer centavos in code/wire and NUMERIC(12,2) only at the DB boundary. Largest Remainder breaks ties by tenancy_id ASC; each charge sums exactly or the batch rolls back. A1-A6 are preserved.

## Alternatives and consequences

Keep the prior topology/implicit conventions, or record the chosen design and its supersession. The chosen design gives one current authority with traceable requirements and reviewable paired documents. It still requires observed build/test/review evidence; it does not claim existing application code. For the detailed competing schema forms, see schema-rulings.md.

Sources: PRD A1-A6; C06 section 6.5; docs/reference/planning-snapshot/consolidation/C06-architecture.md; docs/00-pm/minutes/2026-10-13-continuation.md.
