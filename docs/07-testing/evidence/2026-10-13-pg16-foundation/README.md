# PostgreSQL 16 Foundation Evidence - 2026-10-13

Candidate: feat/ck-pg16-data-foundation, based on main bad75b65805c258825c6462209d759affd0ad03c.
The manifest records source hashes rather than a self-referencing evidence
commit. The PR head contains those files. No graded/shared/demo database is used.

## Observations

- PostgreSQL16.15 on the pinned postgres image; owned no-network/no-port tmpfs container.
- Clean 001-014 apply: 30 tables, 293 columns, 68 FKs, 195 named catalog entries and 3 derived views.
- 28 native regressions pass, including real bill-lock and last-room-slot blocking, append-only privilege/trigger denial, transaction rollback, transfer, baseline and audited restriction/clear.
- 12 core and 23 combined care SQL assertions pass with zero mismatches. Q5 is the native two-session test; Q11 is care FK integrity.
- September occupancy4/4,1/1,1/1; electricity/AC6300; all charges9000; per-tenant core1100/1400/500; regular statement5550 with five stored nonzero lines.
- Final damage1500 is credited once. Hold4000 = apply1500 + refund2500; final balance0 and no duplicate payment. Transfer preserves two stays/one open; current core occupancy at2026-10-01 is five.
- Core and complete four-scenario replay preserve all 30 row counts/fingerprints.
- Drizzle inventory/types/keys/default presence/identity comparison has zero mismatches on Node22.21.1; strict TypeScript passes. Exact SQL-expression equivalence is not claimed.

Raw outputs and exact commands/runtime/source hashes are in manifest.json,
database-tests.txt, drizzle-check.json, clean-apply.json, verify-core.json,
verify-care.json, counts-*.json and fixture-run-log.json. The native suite's
reverse test proves 014 through001 leaves zero scratch tables. Role lintel_app
is cluster-scoped NOLOGIN infrastructure and survives that reverse.

## Corrections and proof boundaries

The initial empty-database metadata assertion fails before DDL exists. Native
regressions then expose NaN money, posted charge/rent insertion, and historical
capacity shrink; 011 corrects them. The posted-source regression exposes a
charge moving from a posted cycle into an open one. 012 is an applied authoring
checkpoint that accidentally replays earlier definitions; 013 supplies the
correct final guard and replacement reverse metadata. Applied files remain
immutable. The final clean chain and full reverse both pass. A seed replay
after transfer also fails before its broad selector is corrected to the
original fixture tenancies. Captured failing logs remain as regression evidence.

A final positive app-role payment probe exposes a missing bill-lock privilege.
014 grants UPDATE(bill_id) for FOR UPDATE while the append-only trigger still
rejects key updates and other columns stay permission-denied. The new native
case proves payment insertion plus both denied-mutation paths; the final clean
chain includes this correction.

This is a database foundation with synthetic SQL fixtures. It does not implement
the generic integer-centavo allocation engine, authenticated Hono role/scope
matrix, HTTP idempotency protocol, audit-body redaction, scheduler, reminder
worker, login, private uploads or React/UAT. Seed accounts carry non-login PHC
fixtures, not known passwords. Staff-helper tests inspect current database
grants; trusted services still bind identity and prelock the SR-10 order.

Formal G1/G2 freeze, human/module approvals, grading rubric and defense date
remain unrecorded. Scratch results do not mark those gates passed. The prior
admin merge exception is limited to PR3-PR5; this candidate uses normal review.

Reproduce with [database commands](../../../../db/README.md). Counts and money
are stage/as-of specific. Native tests use the core-only template before the
broader/move-out/transfer stages. Dumps, database files, credentials and real
tenant content are excluded from this evidence package.
