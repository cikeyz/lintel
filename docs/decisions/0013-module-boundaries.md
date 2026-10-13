# ADR 0013 - Internal ownership and transaction seams

Status: Accepted for internal authoring under CONT-03.
Recorded: 2026-10-13. Publication/independent PR review is pending.

## Context

The fused project needs an explicit repository-local decision trail. The frozen planning pack is source evidence and is never edited into the target implementation.

## Decision

Ledger owns money/tenancy, Upkeep owns condition/restriction, and shared core coordinates auth/audit/seams. Proposed app/rent, app/care, app/core become implementation paths when scaffolded; no code exists yet. Pass the current transaction handle across seams, with one migration/seed/contract owner. Actual path writers follow accepted task cards, not presumed member availability.

## Alternatives and consequences

Keep the prior topology/implicit conventions, or record the chosen design and its supersession. The chosen design gives one current authority with traceable requirements and reviewable paired documents. It still requires observed build/test/review evidence; it does not claim existing application code. For the detailed competing schema forms, see schema-rulings.md.

Sources: C06 section 6.3; C09 section 2.3; raci.md; docs/reference/planning-snapshot/consolidation/C06-architecture.md; docs/00-pm/minutes/2026-10-13-continuation.md.
