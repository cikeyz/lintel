# Maintenance task overdue on the Asia/Manila calendar date (ADR0036) - evidence

Date: 2026-10-21. Decided by Hark under delegation from CK (ADR0036). Node 22,
PostgreSQL 16.15 (local PGDG build, not the CI container), server TimeZone
Etc/UTC. Each part lands in its own PR; the local CI comment on each PR head
is the record of the CI run.

## Contract 1.16.0

Finding: on main b3c1f40, wire-rules.md (Rulings applied in 1.11.0, Task
reads) publishes that a task's overdue is "pending and due before the database
current_date", and the 1.15.0 Agreement sentence keeps maintenance task
overdue on the database current_date, while the bill status, the past-due rule
and the billing-run guard use `(now() AT TIME ZONE 'Asia/Manila')::date`.

Change: wire-rules.md "Rulings applied in 1.16.0" publishes the task overdue
on the Asia/Manila date (pending and due_date before it; due today not
overdue, due yesterday overdue at every hour; done or cancelled never
overdue) and that current stays keep current_date (ADR0036 D5); the 1.11.0
Task reads and 1.15.0 Agreement sentences are corrected. No path, field,
schema, enum value or Problem code changes, so the generated web contract
types are unchanged. No migration: no view, function or trigger derives the
task flag, so migration 023 is not used.

| File | What it shows |
|---|---|
| [contract-red-before.txt](contract-red-before.txt) | the 1.16.0 contract tests added on head 8fb119b before the contract change (contract 1.15.0): TC-NFR-API-001-CONTRACT-19 fails (`expected '1.15.0' to be '1.16.0'`), 51 pass; TC-FR-014-CONTRACT-04 passes before and after because it pins the unchanged wire shape |

After the change the contract suite passes 52 of 52 with 154 schemas and 112
method/path pairs (local CI comment on the PR).
