# ADR 0011 - Lintel product and module names

Status: Accepted, inherited 2026-10-02.
Recorded: 2026-10-13. Publication/independent PR review is pending.

## Context

The fused project needs an explicit repository-local decision trail. The frozen planning pack is source evidence and is never edited into the target implementation.

## Decision

Product Lintel; modules Lintel Ledger and Lintel Upkeep. Code paths stay generic rent/care/core; brand does not change wire identifiers.

## Alternatives and consequences

Keep the prior topology/implicit conventions, or record the chosen design and its supersession. The chosen design gives one current authority with traceable requirements and reviewable paired documents. It still requires observed build/test/review evidence; it does not claim existing application code. For the detailed competing schema forms, see schema-rulings.md.

Sources: docs/06-brand/brand-guide.md; C06 section 6.3; docs/reference/planning-snapshot/consolidation/C06-architecture.md; docs/00-pm/minutes/2026-10-13-continuation.md.
