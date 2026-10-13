# ADR 0006 - Local PostgreSQL truth and Neon demo face

Status: Accepted, inherited.
Recorded: 2026-10-13. Publication/independent PR review is pending.

## Context

The fused project needs an explicit repository-local decision trail. The frozen planning pack is source evidence and is never edited into the target implementation.

## Decision

Local PostgreSQL16 is the graded database. Neon is a demo copy, with direct connections for migrations/seeds/dump and pooled app traffic. Local recovery remains part of defense evidence.

## Alternatives and consequences

Keep the prior topology/implicit conventions, or record the chosen design and its supersession. The chosen design gives one current authority with traceable requirements and reviewable paired documents. It still requires observed build/test/review evidence; it does not claim existing application code. For the detailed competing schema forms, see schema-rulings.md.

Sources: C06 section 5 and 6.5; docs/reference/planning-snapshot/consolidation/C06-architecture.md; docs/00-pm/minutes/2026-10-13-continuation.md.
