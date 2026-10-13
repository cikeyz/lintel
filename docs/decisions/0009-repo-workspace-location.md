# ADR 0009 - Earlier workspace repository location

Status: Absorbed by 0012.
Recorded: 2026-10-13. Publication/independent PR review is pending.

## Context

The fused project needs an explicit repository-local decision trail. The frozen planning pack is source evidence and is never edited into the target implementation.

## Decision

The original Windows/OneDrive path is historical provenance. The repository is portable; the current execution checkout is /workspace/Lintel. PG data, private evidence, builds, dumps and secrets stay outside tracked source.

## Alternatives and consequences

Keep the prior topology/implicit conventions, or record the chosen design and its supersession. The chosen design gives one current authority with traceable requirements and reviewable paired documents. It still requires observed build/test/review evidence; it does not claim existing application code. For the detailed competing schema forms, see schema-rulings.md.

Sources: C06 section 6.5; gitignore; runtime checkout; docs/reference/planning-snapshot/consolidation/C06-architecture.md; docs/00-pm/minutes/2026-10-13-continuation.md.
