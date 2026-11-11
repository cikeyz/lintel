# Database

The single PostgreSQL 16 foundation contains 37 tables, 326 columns, 81 foreign
keys and four SQL-owned views (migration 015 added payment_credit and
credit_application for ADR0021 credit forward; migration 016 added
credit_refund, credit_refund_part, credit_refund_payout and v_credit_refund for
the ADR0022 refund of leftover credit at move-out; migration 017 added
verified_charge_report, the reports one verified charge charges, for the
ADR0023 verified-charge write; migration 018 makes a tenancy transfer record paired
transfer_out/transfer_in history instead of move_out/assign, for the ADR0025
transfer, with no table change; migration 019 adds payment.official_receipt_number and payment.payment_method with their CHECKs and the guard_payment_receipt trigger, which refuses an OR number already recorded at the same property, for ADR0029; migration 020 adds maintenance_task.cancelled_at and cancel_reason, status cancelled, ck_maintenance_task_cancel and the replaced lintel_guard_task that lets a done or cancelled task return to pending, for ADR0031; migration 021 adds billing_run_reversal and the guard_billing_run_reversal trigger, which refuses the reversal of a cycle that is not posted or whose regular bills carry a payment, credit application or deposit settlement, for ADR0032; migration 022 replaces v_bill_paid so its derived status turns overdue on the Asia/Manila calendar date of the read, (now() AT TIME ZONE 'Asia/Manila')::date, instead of the session's current_date, with the same columns, money and grants, for ADR0035). Ordered SQL is authoritative; schema.ts is a
checked Drizzle mirror. The [execution record](../docs/07-testing/evidence/2026-10-13-pg16-foundation/README.md)
records the scratch build. Formal G1/G2 sign-off and application flows remain pending.

## ADR0039/0040 integrity protections (migrations 023-026)

The dedicated schema change adds a private NOLOGIN ledger writer, a deferred
reversal-offset check, immutable identity parent legs, bill property agreement
and allocation configuration locks without changing table/column/FK counts.
The new migrations refuse preexisting unsupported credit/refund lineage or
conflicting ancestry instead of rewriting stored history. The native tests,
clean/forward-upgrade and golden evidence live in
[evidence/2026-11-11-integrity](evidence/2026-11-11-integrity/README.md).

Only the existing credit-entry triggers can write internal credit/refund
source/use rows. Application payment, close, statement and payout interfaces
retain their behavior. Allocation-rule callers must adopt the configuration
lock function from 025 before planning or taking rule row locks; that app change
is a dependent PR. Migration 026 rejects rule DELETE and identity/scope UPDATE
at the app privilege boundary before row locking. The app can update only
rule_name, method, params, is_active and updated_at; explicit rule row locks
still require the configuration lock first. See [ADR0040](../docs/decisions/0040-allocation-rule-write-entry.md)
and its [deadlock regression evidence](evidence/2026-11-11-rule-write-boundary/README.md).
Apply 023-026 before deploying those new callers. The
[simplification proposal](../docs/02-data/schema-simplification-proposal.md)
is proposed separately; no table is folded or optional feature removed here.

## Commands

Run from the repository root with Python 3 and psql 16. Supply the direct
DATABASE_URL_UNPOOLED through the environment; never print or commit it. The
adapter splits the postgres:// or postgresql:// URL into libpq environment
variables (host list, port, user, password, database and the supported TLS and
connection query parameters) and clears inherited PG target variables; an
unsupported query parameter is rejected without echoing the URL.

```sh
python db/cli.py migrate
python db/cli.py seed 001_core1205
python db/cli.py seed 002_extra_demo
python db/cli.py verify --stage core
python db/cli.py counts
python db/cli.py seed 003_move_out
python db/cli.py seed 004_transfer
python db/cli.py verify --stage care
```

Migrate checks the server major version and requires an empty public schema.
It applies each file transactionally and never resets or resumes an existing
database. There is no undocumented migration-ledger table. Record file hashes
and the applied position outside the domain schema. If an initial apply fails,
investigate before retrying on a new disposable target. For an established
database, apply only the reviewed next forward SQL file through direct psql;
the whole-chain command is not an incremental deployment runner.

The four fixture scenarios are ordered. Core and extra provide the September
snapshot; move-out and transfer provide the care/history snapshot. All four
can rerun after transfer with unchanged table-row fingerprints. That proves
seed replay, not billing-engine, HTTP-key or scheduler execution. Seed accounts
use synthetic non-login PHC strings; these SQL fixtures do not prove authentication.

The verification files run read-only. Core reports 14 assertions (the 13th is the
BR-PAY-06 credit-consumption check, the 14th the ADR0022 refund check); care
reports the core set plus 12 care assertions (the 12th is the ADR0023 charged-report link check). A missing assertion or mismatch gives a
nonzero exit. Q5 is a two-session test rather than a static SQL query. Q11
means care FK integrity; the scheduled-task assertion has its own FR-014 label.

## Disposable Docker rehearsal

The native behavior suite uses an isolated Linux Docker container with no
network and no published ports. Its label and scratch-name checks protect the
creation/drop/reverse operations. In the managed executor, clear external
Docker endpoint/TLS selectors while preserving its proxy and credentials:

```sh
docker_local() {
  env -u DOCKER_HOST -u DOCKER_CONTEXT -u DOCKER_TLS -u DOCKER_TLS_VERIFY \
    -u DOCKER_CERT_PATH docker --host=unix:///var/run/docker.sock "$@"
}
docker_local run --detach --name lintel-g2-pg16 \
  --label lintel.task=g2-foundation --network none \
  --tmpfs /var/lib/postgresql/data \
  --env POSTGRES_HOST_AUTH_METHOD=trust \
  postgres@sha256:ca0bd484cb98bf4b24eb1010e73fb3fcbd6714d240fbc1a10eea5b7dbecb641d
docker_local exec lintel-g2-pg16 pg_isready -U postgres
docker_local exec lintel-g2-pg16 createdb -U postgres lintel_test_core
export LINTEL_TEST_CONTAINER=lintel-g2-pg16
export LINTEL_TEST_DATABASE=lintel_test_core
python db/cli.py migrate
python db/cli.py seed 001_core1205
python -m unittest discover -s db/tests -v
```

Wait for pg_isready to report accepting connections before createdb. Use a new
container/database name if one already exists. Run the suite while the template
contains only core1205; each test clones and drops its own scratch database.
Then run the extra/core verification and move-out/transfer/care commands above.
The suite consumes explicit reverse headers in descending order, on a clone
only. Migration 013 carries the correction to 012's reverse metadata; no applied
file is rewritten. The cluster-scoped NOLOGIN lintel_app role survives reversal.
Never rehearse down on the graded database or an existing shared/demo target.

## Drizzle mirror

```sh
npm --prefix db ci --ignore-scripts
npm --prefix db run typecheck
npm --prefix db run check
```

Node 22.21.1 is the captured verification runtime. The mirror checker compares
column types/nullability, default presence, identities, key columns/actions,
and constraint/index inventory against native PostgreSQL metadata. It checks
the three hand-SQL exclusions and the check_transfer_pair and check_reversal_offsets constraint triggers
(migration 018) separately. It does not prove expression
equivalence, every index predicate or trigger semantics. The native regressions
exercise selected behavior. No drizzle-kit push/generate command is used to
replace the reviewed SQL chain.

The app database role is trusted server infrastructure, not an end-user SQL
interface. SQL staff helpers inspect current grants; future Hono services must
bind the authenticated actor, enforce read/write property scope, redact audit
payloads and acquire the SR-10 lock order before mutations. These scripts do not
implement the billing engine, scheduler, routes, UI, login or email delivery.

Migration 014 grants UPDATE(bill_id) only to enable PostgreSQL bill row locking.
The append-only statement trigger still rejects every bill update, including a
no-op key update; other bill columns remain permission-denied. The positive
app-role payment and both mutation-denial paths have native regression evidence.
This avoids privileged definer functions and lets future services prelock the
bill in SR-10 order while preserving the immutable ledger behavior.
