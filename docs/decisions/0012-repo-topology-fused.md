# ADR 0012 - One repository and current documentation layers

Status: Accepted, inherited.
Recorded: 2026-10-13. Publication/independent PR review is pending.

## Context

The fused project needs an explicit repository-local decision trail. The frozen planning pack is source evidence and is never edited into the target implementation.

## Decision

Retain the committed numbered docs layers, contracts/ and db/. Frozen reference snapshots are read-only; live documents and the counted model express current decisions. Absorbs 0009 and replaces 0002 topology wording.

## Alternatives and consequences

Keep the prior topology/implicit conventions, or record the chosen design and its supersession. The chosen design gives one current authority with traceable requirements and reviewable paired documents. It still requires observed build/test/review evidence; it does not claim existing application code. For the detailed competing schema forms, see schema-rulings.md.

Sources: C07 K-11; C06 section 6.3; docs/reference/planning-snapshot/consolidation/C06-architecture.md; docs/00-pm/minutes/2026-10-13-continuation.md.
