# ADR 0008 - Care baseline linked to tenancy

Status: Accepted for internal authoring under CONT-03.
Recorded: 2026-10-13. Publication/independent PR review is pending.

## Context

The fused project needs an explicit repository-local decision trail. The frozen planning pack is source evidence and is never edited into the target implementation.

## Decision

The performed move-in inspection and its append-only asset observations form the tenancy baseline. Existing damage has a real prior-condition FK; missing baseline means undetermined, never automatic tenant fault. Instructor terminology confirmation remains external.

## Alternatives and consequences

Keep the prior topology/implicit conventions, or record the chosen design and its supersession. The chosen design gives one current authority with traceable requirements and reviewable paired documents. It still requires observed build/test/review evidence; it does not claim existing application code. For the detailed competing schema forms, see schema-rulings.md.

Sources: SR-14; PRD FR-012; C06 section 6.5; docs/reference/planning-snapshot/consolidation/C06-architecture.md; docs/00-pm/minutes/2026-10-13-continuation.md.
