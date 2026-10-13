# ADR 0004 - Database sessions and argon2id

Status: Accepted, inherited user half.
Recorded: 2026-10-13. Publication/independent PR review is pending.

## Context

The fused project needs an explicit repository-local decision trail. The frozen planning pack is source evidence and is never edited into the target implementation.

## Decision

Use database sessions and fixed argon2id m=65536 KiB, t=3, p=1. Production cookie is __Host-rt_session; current scope and CSRF rules apply. The service-HMAC half retires with 0010.

## Alternatives and consequences

Keep the prior topology/implicit conventions, or record the chosen design and its supersession. The chosen design gives one current authority with traceable requirements and reviewable paired documents. It still requires observed build/test/review evidence; it does not claim existing application code. For the detailed competing schema forms, see schema-rulings.md.

Sources: C03 section 4.2; C06 section 6.5; PRD section 6; docs/reference/planning-snapshot/consolidation/C06-architecture.md; docs/00-pm/minutes/2026-10-13-continuation.md.
