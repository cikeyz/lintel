# ADR0019 - PostgreSQL 16 Foundation and Evidence Boundaries

Status: accepted for internal implementation under the continuation instruction,
2026-10-13. Dedicated data review, human/module sign-off and G2 freeze remain pending.

Context: PR3-PR5 publish the technically reviewed requirements, schema and initial
HTTP contract. The user instructs continuation and autonomous resolution. A
database foundation can now be proposed and exercised on isolated PG16 without
inventing a formal gate decision or changing the 30-table contract.

Decision: apply ordered SQL on a fresh disposable PG16, retain an explicit
Drizzle mirror, and publish deterministic fixture/verification commands. Native
tests use real cloned databases. The initial runner requires an empty public
schema and records hashes in the evidence manifest instead of introducing an
undocumented ledger table. Established deployments apply only reviewed next
forward files over the direct connection.

Migrations 011-013 strengthen the existing finite-money, posted-fact and capacity
rules without changing fields or keys. PostgreSQL NaN is not valid money; posted
charges cannot enter or leave a posted cycle; positive regular rent cannot be
added after posting. Capacity shrink considers current occupants after departure.
Line creation shares the cycle/bill lock order with posting. Migration 012's
authoring checkpoint replays earlier definitions; 013 corrects the final source
guard and supplies replacement reverse metadata for 012. Applied files remain
immutable, including the checkpoint. The reverse rehearsal uses the repair
metadata rather than silently editing history.

Alternatives: introduce a migration-tracking relation without a dictionary/ERD
decision, infer SQL behavior from document tests, or rewrite an applied file.
These conflict with the current model or evidence/history rules.

Consequences: the database candidate and golden facts are reproducible and
reviewable. Fixture replay does not implement billing generation or scheduled
work. SQL helpers do not implement authenticated HTTP scope or audit redaction.
Synthetic non-login accounts do not prove argon2id hashing or session handling.
Q4a transfer, Q5 real lock contention, care posting and reverse execution have
separate observed proof. G1/G2 sign-off, Hono/React execution and two defense
rehearsals remain separate work.

Sources: AGENTS.md; ADR0005/0007/0014/0017; schema-rulings.md SR-10/17/24/26/28/34;
PRD A1-A6; continuation minutes and current execution evidence.

Migration 014 grants UPDATE(bill_id) only to enable PostgreSQL bill row locking.
The append-only statement trigger still rejects every bill update, including a
no-op key update; other bill columns remain permission-denied. The positive
app-role payment and both mutation-denial paths have native regression evidence.
This avoids privileged definer functions and lets future services prelock the
bill in SR-10 order while preserving the immutable ledger behavior.
