# Lintel database audit, 2026-11-11

Status: audit and scratch experiments complete; recommendations await review and implementation. This report does not change an accepted ADR, the API contract, the database schema, or a gate outcome.

Basis: commit `d250ac9`, migrations 001-022, PostgreSQL 16.15, Node 22.21.1 for application execution. The user reports that the professor requests further database optimization. No numerical table limit is supplied.

Implementation follow-up: [ADR0039](../decisions/0039-database-integrity-and-rule-serialization.md) records the first integrity corrections in migrations 023-025 with [native/upgrade evidence](../../db/evidence/2026-11-11-integrity/README.md). Application lock adoption is a dependent change. The findings and measurements below retain their original 001-022 baseline; consolidations and the remaining optimization work are separate proposals.

**Assessment**

The strongest improvements are stricter financial integrity, consistent historical property ownership, locking allocation-rule versions during billing, scoped balance queries, and reliable database upgrades. A large reduction in table count is not supported by the current requirements. Most tables represent different facts or different moments in a workflow.

There is a credible consolidation to evaluate between `payment` and its optional one-to-one `payment_credit` extension. Other useful simplifications remove duplicated pointers or derived fields while retaining the tables. Reaching a substantially smaller schema requires an explicit scope change, especially to credit/refund or preventive-maintenance workflows. This audit does not assume that change.

The native inventory contains **37 tables, 326 table columns, 81 foreign keys, 115 indexes, 67 CHECK constraints, 50 non-internal triggers, and four views**. Three of the indexes enforce exclusion constraints. The Drizzle checker reports 38 explicit indexes; its count excludes constraint-created indexes. The domain/infrastructure split is 32/5. These counts come from [native inventory](audits/2026-11-11/inventory.json), [catalog](audits/2026-11-11/catalog.json), [mirror check](audits/2026-11-11/mirror-check.txt), and [document check](audits/2026-11-11/document-check.json).

**What executes in this audit**

| Check | Observed result | Boundary |
|---|---|---|
| Clean migration and core fixture | All 22 migrations apply on PG16; core seed commits | Disposable, labeled container with no network or published ports |
| Existing application suite | 282 tests pass across 45 files | Real Hono application and PG16 clone, Node 22.21.1 |
| Existing native suite | 51 tests run: 50 pass, one skips | The skip explicitly requires a direct `DATABASE_URL_UNPOOLED`; container-mode behavior tests execute |
| Fixture verification | Core 14 checks and care 26 checks pass, zero mismatches | The care scenario includes move-out and transfer |
| Drizzle/native comparison | Zero mismatches | Structural comparison; does not prove every trigger rule |
| Additional integrity probes | Six invalid financial/history states are accepted; two controls reject | Direct SQL as `lintel_app`, with every mutation probe rolled back |
| Rule-edit race | Both transactions commit; a posted allocation describes a different method from its captured inputs | Two-session SQL reproduces the relevant billing and rule-PATCH query order |
| Query experiments | Real read-route SQL is captured; five measurements follow one warm-up per query | Synthetic data, one query at a time, warm local tmpfs |
| Restore drill | All 37 table fingerprints match; 26 checks pass after restore | Same isolated cluster; restore plus verification/fingerprints takes 8.75 seconds |

Evidence and reproduction instructions are in the [audit evidence index](audits/2026-11-11/README.md). Passing existing tests and the additional failures are compatible: the new probes exercise states the existing checks do not cover.

The SQL role is trusted application infrastructure under the existing design. Direct-write findings establish database invariant gaps. They do not establish an HTTP authorization bypass or a demonstrated external exploit. The rule race follows actual route query ordering, but the new concurrency probe itself uses SQL rather than two HTTP clients.

**Prioritized findings**

P1 means address first in the optimization work; P2 means a worthwhile subsequent change; P3 means conditional simplification. These labels order this report and do not change the project's defect-severity definitions.

**F01. P1: credit and refund tables accept money that the source transactions do not support.**

Requirements: FR-003, FR-005, FR-007, FR-006; BR-PAY-06; ADR0021/0022.

The constraints on `payment_credit`, `credit_application`, `credit_refund`, and `credit_refund_part` check positive finite amounts and referenced-row existence. They do not collectively enforce source tenancy, available credit, refund funding, or close/settlement eligibility. `lintel_app` has INSERT privileges on these tables. Most invariants live in the functions that normally write them, while the tables accept other writes.

Observed, with the normal table grants and triggers enabled:

- A PHP 1 payment accepts a fabricated PHP 999,999 credit assigned to another tenancy.
- A legitimate PHP 1 credit accepts a PHP 99,999 application to another tenancy's bill. Remaining credit becomes PHP -99,998 and the target bill balance becomes negative.
- An active tenancy accepts a PHP 99,999 refund with no funding parts, and an authorized staff payout makes it read `paid`.

Source: [migration 015](../../db/migrations/015_credit_forward.sql), [migration 016](../../db/migrations/016_credit_refund.sql); proof: probes 01-03 in [integrity-probes.json](audits/2026-11-11/integrity-probes.json).

Recommendation: make the write boundary explicit and enforce it. Either guard every permitted direct write with concurrency-safe triggers and commit-time reconciliation, or route mutations through narrowly privileged database functions and remove unnecessary direct DML. Validate credit provenance and tenancy, prevent combined applications/refund parts from consuming more than the credit, reconcile refund amount to its parts, and validate refund eligibility. Cross-row sums require transaction-aware enforcement rather than a CHECK that reads another table. [PostgreSQL constraint guidance](https://www.postgresql.org/docs/16/ddl-constraints.html) explains that distinction.

Do not simply revoke INSERT: the existing trigger functions execute with invoker privileges and need those rights. A permission change must preserve the legitimate payment, bill-line, close and settlement paths. Any definer function requires a restricted owner, search path and EXECUTE grants. Add direct-write and concurrent-consumption regressions before changing implementation.

**F02. P1: billing can pin inputs from one allocation method and publish another method.**

Requirements: FR-004, FR-005, FR-006; SR-07; INV-ALLOC-002.

The billing route reads rules into its plan without holding a lock on those rule rows. Rule PATCH locks its own rule and refuses changes only when a committed posted allocation consumes it. The allocation insert guard validates matching scope and active rule identity, but does not prove that the method/parameters still match the already-calculated share inputs.

The two-session probe reads `equal` for a planned charge, pauses before inserting shares, and lets a rule edit change the method to `occupancy_day`. Both transactions commit. The cycle reads `posted`; the allocation has `occupant_count=1`, NULL day fields and amount 100, while its referenced rule now says `occupancy_day`. Zero-variance money checks still pass.

Source: [billing run](../../app/rent/billing-run-routes.ts), [rule PATCH](../../app/rent/rate-rule-routes.ts), `lintel_guard_allocation`/`lintel_guard_rule` in [migration 004](../../db/migrations/004_billing.sql). Proof: [rule-race.json](audits/2026-11-11/rule-race.json).

Recommendation: acquire compatible locks on the selected rule versions before planning and hold them through posting, in deterministic ID order. Re-read a version after any lock wait. Revalidate exactly-one-match before posting; rule creation and matching-set changes need the same serialization policy, since row locks alone do not prevent a new matching row. Consider making rule versions immutable after selection and replacing edits with new versions. Preserve the existing lock-order discipline and test both competing transaction orders. [PostgreSQL row-lock documentation](https://www.postgresql.org/docs/16/explicit-locking.html) supports shared locks for preventing concurrent edits while allowing readers.

**F03. P1: current space ancestry can change the property of retained business records.**

Requirements: FR-001, FR-002, FR-005, FR-006, FR-008.

The property used by many financial reads is resolved through tenancy -> bed/room/unit. The database allows a referenced `rental_unit.property_id` to change. A probe moves U-1205 to a new property: its existing bill still belongs to the original cycle property, the current tenancy-space join resolves the new property, and its occupancy snapshot retains the original property. The same retained facts now resolve under different property contexts.

A separate probe inserts a bill whose cycle belongs to one property and whose tenancy belongs to another. All individual FKs are valid, so the database accepts it.

Source: [space schema](../../db/migrations/002_spaces.sql), [tenancy guards](../../db/migrations/003_tenancy.sql), [bill FKs](../../db/migrations/004_billing.sql), [tenancy property joins](../../app/rent/tenancy-routes.ts). Proof: probes 04-05 in [integrity-probes.json](audits/2026-11-11/integrity-probes.json).

Recommendation: enforce the ancestry semantics already assumed by the application. Prevent changes to referenced parent legs that would relocate retained stays, bills, inspections or assets. Audit `room.unit_id`, `bed_space.room_id` and asset ancestry with the same approach; the new executed reparenting probe specifically covers unit -> property. Add an insert guard for bill-cycle/tenancy property agreement. Relocation semantics, if needed, require an explicit design rather than silently repointing old rows. A redundant property column is not automatically necessary to implement these guards.

**F04. P1: the reversal marker does not itself prove that the financial reversal exists.**

Requirements: FR-003, FR-005, FR-006; ADR0032.

The HTTP reversal writes negating adjustment lines and the marker in one transaction. The database guard on `billing_run_reversal` checks the cycle, staff and absence of money movement, but permits the marker alone. In the core fixture, a direct marker insert succeeds while PHP 33,000 of bill balances remains. A reader can therefore see a reversed cycle with unchanged money.

Source: [migration 021](../../db/migrations/021_billing_run_reversal.sql), [reversal route](../../app/rent/billing-run-routes.ts). Proof: probe 08 in [integrity-probes.json](audits/2026-11-11/integrity-probes.json).

Recommendation: enforce the marker and its financial result through one controlled write operation or a deferred constraint trigger. Validate the expected per-bill offsets, preserve original lines, and retain the restriction on prior payments/credits/deposit applications. Keep the append-only marker unless a reviewed replacement preserves its audit semantics.

**F05. P2: balance queries do substantially more work than the requested result needs.**

Requirements: FR-003, FR-005, FR-006, FR-016; NFR-PERF-001/002 provide existing acceptance context.

`v_bill_paid` correctly aggregates each money source independently, avoiding joined-SUM fanout. That correctness is valuable. Its global aggregates become expensive when a small requested result is joined to the view and when previous balances invoke the same view for every returned header. The statement list also uses the money view for its total count even when the filters do not depend on money.

The captured page plan executes the previous-balance subplan 25 times; source aggregation nodes return about 6,000 groups on repeated executions. The dashboard separately reads all property balances and calculates latest-cycle billed/collected with separate correlated view aggregates.

Source: [statement routes](../../app/rent/statement-routes.ts), [dashboard routes](../../app/care/dashboard-routes.ts), [current money view](../../db/migrations/022_bill_status_manila_date.sql). Exact route SQL and plans: [capture](audits/2026-11-11/captured-queries.json), [benchmark results](audits/2026-11-11/benchmark-results.json).

Workload: 6,006 bills, 18,029 items, 6,000 payments, 106 tenancies, 50,001 sessions and 50,106 audit rows. It contains 100 added tenancies with 60 monthly bills each, valid synthetic rent/adjustment lines, and ordinary partial payments. It is deliberately sparse in credits, refunds and new utility allocations. All normal constraints and triggers remain enabled during loading. The targeted negative integrity probes use a separate clone.

| Query experiment | Current SQL median | Candidate median | Decision |
|---|---:|---:|---|
| Bill detail header | 45.355 ms | 2.165 ms | Scoped per-bill aggregation is promising; about 21x faster in this run |
| Bill page header, 25 rows | 138.292 ms | 24.733 ms | Scoped grouped aggregation plus transaction-local `jit=off` is promising; about 5.6x faster |
| Actor-filtered audit page | 0.821 ms | 0.317 ms | Matching composite index helps this shape, with a small absolute saving |
| Session cleanup due-row selection | 0.068 ms | 0.069 ms | Additional partial index has no observed benefit here |

Full standalone comparison: [benchmark chart](audits/2026-11-11/benchmark-chart.html). All times above are PostgreSQL execution time, not HTTP response time, p95 latency or a defense-machine acceptance result. Measurements use one warm-up and five measured executions, no concurrent load, and warm tmpfs storage. [EXPLAIN documentation](https://www.postgresql.org/docs/16/using-explain.html) describes the timing boundaries.

The failed experiments matter: adding the three trial indexes leaves bill-detail/page times essentially unchanged. A scoped LATERAL page rewrite takes 210.594 ms; a grouped version with default JIT takes 2,641.594 ms. Its plan estimates cross JIT compilation/optimization thresholds. Disabling JIT only for that candidate transaction brings the grouped version to 24.733 ms. [PostgreSQL JIT guidance](https://www.postgresql.org/docs/16/jit-decision.html) explains why estimated costs affect compilation. This is evidence for a bounded query-specific experiment, not a recommendation to disable JIT globally.

Recommendation:

- Resolve the authorized bill first for detail reads, then calculate the required bill/tenancy money. Keep each money source independently aggregated.
- For plain list filters, page authorized bill identities first and calculate selected headers plus the earlier bills required for previous balances. Balance/status filters need money evaluation before pagination.
- Calculate previous balances once per relevant tenancy, with a correctly ordered window or a pre-aggregated history set. Preserve ordering by `(issue_date, bill_id)` and all regular/final/credit semantics.
- Keep count queries on headers when filters allow it; retain money joins when a status/balance predicate actually requires them.
- Combine latest-cycle dashboard aggregates and scope input rows before aggregating.

The candidate detail/page SQL returns exactly the same ordered rows as the originals on this workload. It is an experiment, not a second authoritative money implementation. Before shipping, consolidate the money formula in one maintainable query builder/view/function and cover credit forward, refund, deposit, adjustment, reversed runs, tenant scope and mixed space grains. An extra materialized balance table is not justified by these results.

**F06. P2: improve index selection by query shape and remove duplication cautiously.**

Requirements: FR-001/002/004/006/008/012/014, depending on the query.

The catalog lists 41 FKs without an unfiltered index beginning with their referencing column. This is a screening result, not a list of 41 missing indexes: partial indexes and exclusion indexes support some of those paths, and many actor FKs are rarely queried. PostgreSQL does not automatically create referencing-side FK indexes. [Official constraint documentation](https://www.postgresql.org/docs/16/ddl-constraints.html) explains this behavior.

| Candidate | Reason and qualification |
|---|---|
| `condition_record(inspection_id, asset_id)` | Inspection completeness/duplicate checks filter by inspection. Existing condition index begins with asset. Needs a checklist/history-heavy benchmark before implementation. |
| `allocation_rule(property_id, scope, utility_type, unit_id) WHERE is_active` | Matching-rule lookups repeatedly filter by property, active flag and scope. NULL wildcard predicates complicate optimal column order; measure representative rule sets. |
| `utility_allocation(allocation_rule_id, charge_id)` | Rule-consumption checks start with the selected rule; current natural key begins with charge. Measure mutation/check paths before adding. |
| `bill(tenancy_id, issue_date, bill_id)` | Matches prior-bill ordering and credit consumption. Trial index alone does not fix global view work. Evaluate together with the chosen query rewrite. |
| `audit_log(actor_id, created_at, id)` | Matches the actor-only filter and page ordering. Existing actor index begins with `actor_type`, which this route does not filter. The measured page improves, while its count does not materially improve in this unvacuumed workload. |
| Parent/property indexes on tenant/rate/access/report paths | Choose from the exact filter and join plans; prioritize frequently executed scope reads rather than every FK. |

Three apparent overlapping B-tree indexes deserve review: `ix_room_unit_id` alongside `uq_room_unit_label`, `ix_bed_space_room_id` alongside `uq_bed_space_room_label`, and `ix_inspection_tenancy_id` alongside `uq_inspection_tenancy_kind`. Their leading columns overlap, but narrower indexes can still have a cache/size advantage. No production usage statistics or measured write savings support dropping them yet.

Do not drop UNIQUE, exclusion, or idempotency indexes to save space. Do not infer that the tenancy B-tree indexes are redundant merely because partial GiST exclusions mention the same columns. [Partial-index predicates](https://www.postgresql.org/docs/16/indexes-partial.html) affect which queries can use them. For a populated deployment, plan index-build locking separately; `CREATE INDEX CONCURRENTLY` cannot run inside the transaction-wrapped migration pattern. [CREATE INDEX](https://www.postgresql.org/docs/16/sql-createindex.html) documents the operational restrictions.

**F07. P1 for deployment: the migration startup step treats any nonempty public schema as ready.**

Requirements: NFR-MAIN-002, NFR-MAIN-005, NFR-AVAIL-006; ADR0005/0019/0026.

`db/pg.py` correctly refuses to run the initial chain over an existing database. `docker/migrate.sh` tests only whether public tables exist and returns success when they do. It does not establish that migrations 001-022, with the expected hashes, are present. The runbook documents manual application of the reviewed next file, but startup cannot detect an old or partially applied database.

Source: [adapter](../../db/pg.py), [container migration step](../../docker/migrate.sh), [runbook](../08-operations/deployment-runbook.md).

Recommendation: add an explicit applied-version/checksum manifest, a reviewed forward-only upgrade command, and a startup compatibility check that fails on an incompatible schema. Follow the current requirement to record migration position outside the domain schema; an in-database migration ledger needs an explicit decision. Rehearse an upgrade from the previously released state as well as a clean install. Preserve immutable shipped migration files and keep migration ownership separate from the application login.

**F08. P2: the normalization explanation needs correction and a current dependency review.**

Requirements: FR-004/005/006; academic normalization deliverable; SR-07/22.

The live normalization document still describes the original 25-domain-table inventory. It retains outdated bill natural-key/provenance descriptions and does not analyze the added credit/refund/report-link/reversal tables. More substantively, its allocation section says that if `charge_id -> allocation_rule_id` holds, the per-share copy is controlled redundancy and therefore not a 2NF violation. Under the documented candidate key `(charge_id, tenancy_id)`, that FD is a dependency on part of a candidate key. Calling it provenance does not change the formal dependency.

Source: [normalization](normalization.md), [current bill key and table inventory](data-dictionary.md), [schema rulings](schema-rulings.md).

Recommendation: state the intended FDs against the current stored relations and identify deliberate denormalization honestly. If exactly one selected rule belongs to one charge, evaluate storing the authoritative selected rule/version at charge grain and letting allocations reference it through the charge. Preserve the selection-at-posting lifecycle and immutable historical inputs; this requires a superseding design decision rather than silently contradicting the current ruling. Some snapshot redundancy is justified, but it should be documented as such.

**F09. P3: remove duplicated representations before combining different entities.**

Requirements: FR-003/005/007/018/021; ADR0021/0022/0023.

- `verified_charge.report_id` duplicates position 1 of `verified_charge_report`. Migration 017 deliberately retains it for old guards/readers and maintains both with a trigger. A single canonical association can simplify that synchronization. Charge/link/post ordering needs redesign because current AFTER INSERT posting occurs before a later application insert could supply all links. Keep the multi-report association table.
- `verified_charge.state` moves from `ready` to `billed` in the insert transaction through the posting trigger; the current workflow has no committed waiting-for-billing phase. Evaluate deriving the visible posting state from the canonical bill-item link. `classification_snapshot` also has one permitted value, but may intentionally document verification provenance. Removing it is a design choice, not an automatic storage fix.
- `deposit_settlement.status` is written by the route as a function of its kind. Review whether it should be derived or more tightly constrained instead of independently stored. Preserve the four financial event kinds.
- `payment_credit` is an optional one-to-one extension keyed by `payment_id`. Folding its immutable initial credit amount into `payment` can save one table. It also requires rewriting credit FKs, triggers, queries and source-credit validation. Credit cannot simply be recomputed from today's bill balance because later adjustments and consumption change that balance.
- `maintenance_task.asset_id` duplicates its schedule's asset only when a schedule exists. Ad hoc tasks have no schedule and still require an asset. This column is not globally redundant.

Source: [dictionary T15/T23/T26-T31](data-dictionary.md), [migration 009](../../db/migrations/009_damage.sql), [migration 017](../../db/migrations/017_verified_charge_report.sql), [deposit route](../../app/rent/deposit-adjustment-routes.ts), [maintenance guard](../../db/migrations/020_task_cancel_reopen.sql).

Folding refund and payout into one mutable row removes the distinction between money owed and the later payout, and changes the append-only model. Combining a schedule with its generated task occurrences, a bill with its lines/payments, or an inspection with its per-asset records collapses distinct one-to-many facts. Those are not first-choice simplifications.

**F10. P2/P3: make operating costs visible before tuning configuration.**

Requirements: FR-006/008/025; NFR-AVAIL, NFR-PERF, NFR-SEC, NFR-PRIV.

The inspected cluster has autovacuum enabled, no preloaded `pg_stat_statements`, and no statement/lock timeout. The application pool specifies a maximum of 10 connections but no explicit acquisition/query timeout. Session authentication updates the live row on every authenticated read. Cleanup closes expired rows without deleting them, so session storage grows with logins and rotations. Audit/idempotency rows and reminders also accumulate.

Source: [observed settings](audits/2026-11-11/inventory.json), [pool](../../app/core/db.ts), [session authentication](../../app/core/session.ts), [cleanup](../../app/core/session-cleanup.ts), [outbox schema](../../db/migrations/005_identity.sql), [idempotency](../../app/core/idempotency.ts).

Recommendations:

- Collect normalized query-call counts, total/mean execution time, shared reads/hits, temporary writes, lock waits and relation/index sizes. `pg_stat_statements` requires server setup and database extension installation; it is not enabled by adding an application query alone. [Official module documentation](https://www.postgresql.org/docs/16/pgstatstatements.html).
- Set a connection and timeout budget across the app, worker, migrations and monitoring. Choose actual limits from the existing response/recovery expectations and observed lock behavior; this report does not invent a new request threshold.
- Keep autovacuum and statistics collection enabled. Monitor dead tuples and vacuum/analyze timestamps on sessions, and visibility-map coverage for index-only reads. No production bloat measurement supports a bloat claim or a global memory/autovacuum retune. [Routine vacuuming](https://www.postgresql.org/docs/16/routine-vacuuming.html).
- Evaluate throttling session-touch writes only after testing idle expiry, renewal and revocation semantics. The current session selection benchmark is already cheap; the extra trial partial index adds no benefit in that test.
- Establish explicit session/outbox lifecycle and audit/idempotency retention decisions under the existing privacy/history rules. Do not add arbitrary retention periods or purge append-only business/audit history as a performance shortcut.
- Use a non-owner, non-superuser application login with only the intended role membership. The demo's `postgres` login is explicitly demo infrastructure; startup `role=lintel_app` alone is not a substitute for a restricted login account in a real deployment.
- Defer partitioning, materialized balance storage, alternate databases and a generic financial-event table until representative workload evidence justifies their additional design and operational complexity.

The billing implementation also performs allocation and bill-line writes in nested application loops. It remains transactional and meets existing functional tests. Batch the writes only after measuring a representative full run; preserve per-row guards, deterministic allocation and all-or-nothing posting. This audit does not claim that the course's five-second defense-laptop billing target is passed or failed.

**F11. P2 operational follow-through: restore works in scratch, but the real recovery gate remains.**

Requirements: NFR-AVAIL-004/006.

A custom-format dump of the complete synthetic fixture restores into an empty database with `--single-transaction --exit-on-error`. All 37 table fingerprints match; all 26 post-restore checks pass. The archive is 231,282 bytes and stays in process memory. Restore itself takes 0.334 seconds; restore plus verification and fingerprint comparison takes 8.75 seconds. [Recovery evidence](audits/2026-11-11/recovery.json); [pg_restore options](https://www.postgresql.org/docs/16/app-pgrestore.html).

Recommendation: rehearse the same verification on the actual defense machine and actual deployment backup path. Test required roles/privileges and private evidence storage too. This same-cluster tmpfs drill does not establish cross-host recovery, Neon recovery, backup scheduling, blob recovery, or the formal G4 gate. Preserve the currently required golden-money verification after recovery.

**F12. P2/P3: reconcile documentation and unused lifecycle claims.**

Requirements: FR-002/006/014/025; NFR-MAIN; academic deliverables.

The current structural checker passes, while prose still states earlier inventories and implementation status: `db/README.md` says 324 columns, the native catalog has 326; schema-rulings and normalization retain 25 domain tables; PRD module ranges omit the added table ownership; the runbook still describes portions of an earlier chain/implementation state. The initial merge log also predates the later tables. These documents cannot serve as a current optimization argument without reconciliation.

`tenancy.status` includes `cancelled`, and procedural overlap checks ignore cancelled rows. The exclusion constraints still include them. A cancelled stay therefore blocks a replacement stay on that space in probe 06. The current HTTP surface has no tenancy-cancellation flow, so this is an unresolved lifecycle design inconsistency rather than a demonstrated existing user-flow regression. Decide the cancellation semantics before altering exclusion predicates.

Source: [database README](../../db/README.md), [rulings](schema-rulings.md), [normalization](normalization.md), [PRD](../01-requirements/prd.md), [merge log](merge-log.md), [tenancy exclusions](../../db/migrations/003_tenancy.sql); proof: [probe 06](audits/2026-11-11/integrity-probes.json).

Reminder delivery remains unbuilt in the current application inventory, but billing writes reminder queue rows and FR-025 remains in scope. Removing `outbox` requires a scope decision. Preventive schedules/tasks implement FR-014 and retain history; merging their tables does not defer that feature. The adviser can help decide whether those capabilities belong in the course scope, while preserving the graded rental/damage seam and fixed acceptance examples.

**Disposition of every table**

This is a review of the current design. A keep disposition does not certify that all of the table's invariants are correct. The suggestions below preserve the requirement set unless they explicitly call for a scope decision.

| Table | Requirement anchors | One row represents | Disposition / optimization |
|---|---|---|---|
| property | FR-001, FR-008 | Property and authorization root | Keep; protect historical parent relationships |
| rental_unit | FR-001, FR-002 | Unit inside a property | Keep; guard reparenting; optimize scoped occupancy reads |
| room | FR-001, FR-019 | Room, capacity and restriction state | Keep; retain its distinct capacity/restriction grain |
| bed_space | FR-001, FR-002 | Rentable bed position in a room | Keep; preserve bed exclusions and room ancestry |
| tenant | FR-002, FR-008 | Person who may have successive stays | Keep; identity is independent of a stay and login |
| rental_rate | FR-002, FR-003 | Versioned rent terms for one space | Keep; pin old terms; examine scope/space indexes |
| tenancy | FR-002, FR-006 | One stay at one space and rate | Keep; resolve cancellation semantics; retain range guards |
| billing_cycle | FR-003, FR-004 | Property billing period and run lock | Keep; preserve run identity and posting transaction |
| bill | FR-003, FR-005 | Regular/final statement header | Keep; enforce cycle/tenancy property agreement |
| bill_item | FR-003, FR-005, FR-021 | Charge or audited adjustment on a bill | Keep; retain unique provenance links and derived totals |
| utility_charge | FR-004 | Source charge before division | Keep; evaluate authoritative selected rule at this grain |
| allocation_rule | FR-004, FR-006 | Reusable/versioned split configuration | Keep; fix locking/versioning race and matching-rule access |
| utility_allocation | FR-004, FR-005 | One tenancy's share and calculation inputs | Keep; preserve exact sums and immutable provenance |
| payment | FR-003, FR-006 | Receipt of money against a bill | Keep; optional credit-extension consolidation candidate |
| deposit_settlement | FR-002, FR-007 | Hold/apply/refund/settlement event | Keep; review derivable status; retain separate deposit pool |
| occupancy_history | FR-002, FR-006, FR-019 | Assignment/transfer/restriction event snapshot | Keep; stays alone cannot reproduce restrict/clear events |
| property_asset | FR-009, FR-012 | Physical asset at a space | Keep; occupancy bed position and physical bed are different facts |
| issue_category | FR-010, FR-013 | Issue category and descriptive metadata | Keep; supports recurrence and its existing lookup API |
| inspection | FR-012, FR-020 | Move-in/out inspection workflow | Keep; header has many condition records |
| condition_record | FR-009, FR-012 | Asset condition observation | Keep; evaluate inspection-led index and preserve baseline history |
| damage_report | FR-010, FR-011, FR-019 | Report, classification and resolution workflow | Keep; preserve verification and scope checks |
| repair | FR-015, FR-016 | Repair action/cost against a report | Keep; reports may have multiple repair actions |
| verified_charge | FR-018, FR-021 | Authorized financial damage decision | Keep; review duplicated first report and derived posting state |
| maintenance_schedule | FR-014 | Recurring maintenance definition | Keep if FR-014 stays; distinct from occurrences |
| maintenance_task | FR-014, FR-016 | Scheduled or ad hoc task occurrence | Keep if FR-014 stays; preserve completed/cancelled history |
| payment_credit | FR-003, FR-005 | Initial excess of one payment | Evaluate folding into payment; fix provenance/consumption guards first |
| credit_application | FR-003, FR-005 | Consumption of credit by a bill | Keep; one credit can fund several bills in several steps |
| credit_refund | FR-003, FR-007 | Refund owed after close/settlement | Keep; enforce eligibility and funding parts |
| credit_refund_part | FR-003, FR-007 | Source-credit portion funding a refund | Keep; preserve provenance and cap total consumption |
| credit_refund_payout | FR-007, FR-006 | Later payment of an owed refund | Keep for append-only owed/paid distinction |
| verified_charge_report | FR-018, FR-021 | Report included in a verified charge | Keep; canonical association for multiple reports |
| billing_run_reversal | FR-006, FR-003 | Who reversed a run, when and why | Keep; make marker and offsets inseparable |
| app_user | FR-008, FR-017 | Login, role and credential state | Keep; staff and tenant identity models differ |
| user_property_access | FR-008 | Staff grant on a property | Keep; many-to-many authorization association |
| sessions | FR-008 | Login/rotation session | Keep; monitor touch writes and retained-row growth |
| outbox | FR-025 | Deduplicated reminder delivery work | Keep while FR-025 remains; delivery implementation is separate |
| audit_log | FR-006, FR-008, FR-024 | Audit event and durable domain replay fact | Keep; preserve partial replay uniqueness and redaction |

Inventory source: [dictionary](data-dictionary.md), [RTM](../01-requirements/rtm.md), [native catalog](audits/2026-11-11/catalog.json). Later table anchors are also recorded in migrations 015-017/021 and their ADRs. The evidence validator checks that this table covers the complete native inventory exactly once.

**Implementation sequence**

| Work package | Concrete change and acceptance evidence | Dependencies / review |
|---|---|---|
| 1. Financial invariants | Regressions for probes 01-03/08, same-tenancy provenance, simultaneous consumption, funded refunds and marker/offset reconciliation | Dedicated DB change; preserve existing receipt/credit/deposit flows and immutable migrations |
| 2. Rule-version consistency | Regression for both rule-edit/billing orders, selected-version locks and matching-set consistency | DB plus application transaction policy; record any superseded ADR |
| 3. Historical ancestry | Reject conflicting bills and historical reparenting, verify scoped reads across all space grains | Dedicated schema guards; preserve existing public fields |
| 4. Safe upgrades | Applied-position/checksum manifest, compatibility refusal and old-release-to-current rehearsal | Separate from feature work; direct migration connection and reviewed ownership |
| 5. Query work | One canonical scoped money implementation; compare complete DTOs and plans on golden and mixed financial scenarios | API shape can remain stable; benchmark detail, filtered lists, counts and dashboard independently |
| 6. Index changes | Add only indexes supported by workload plans; measure write/size cost; decide overlapping indexes from observed usage | Dedicated database PR; plan populated-database build locks |
| 7. Simplification | Decide payment-credit folding, canonical report association and derived state fields | Superseding ADR and dictionary/model/catalog/mirror updates; no fabricated table target |
| 8. Operations and explanation | Query/lock/size visibility, connection budget, actual-host restore, updated normalization and table ownership | Retention/scope decisions remain explicit; formal gates require their own evidence/reviews |

For each implementation, write requirement-qualified regressions first, use a new forward migration, and update the dictionary, constraint catalog, DBML, Drizzle mirror and affected trace rows together. Preserve A1-A6 and run real PG16 checks. Any API field/code/scope change remains a dedicated versioned contract PR under the repository rules. This audit branch contains analysis and experimental artifacts only; it does not claim implementation or independent approval.
