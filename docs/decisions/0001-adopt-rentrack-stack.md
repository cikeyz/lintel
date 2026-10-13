# ADR 0001 - Adopt the project stack

Status: Accepted, inherited.
Recorded: 2026-10-13. Publication/independent PR review is pending.

## Context

The fused project needs an explicit repository-local decision trail. The frozen planning pack is source evidence and is never edited into the target implementation.

## Decision

Bun/TypeScript, Hono, PostgreSQL16, Drizzle, React/Vite, React Query, Zustand, Tailwind and Vitest are inherited choices. Node22 is the submission/defense runtime. The old two-app/HMAC clauses are superseded by 0010.

## Alternatives and consequences

Keep the prior topology/implicit conventions, or record the chosen design and its supersession. The chosen design gives one current authority with traceable requirements and reviewable paired documents. It still requires observed build/test/review evidence; it does not claim existing application code. For the detailed competing schema forms, see schema-rulings.md.

Sources: C06 section 6.5; README Stack; docs/reference/planning-snapshot/consolidation/C06-architecture.md; docs/00-pm/minutes/2026-10-13-continuation.md.
