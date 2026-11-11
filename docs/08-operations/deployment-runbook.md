# Lintel Deployment and Recovery Runbook

Date: 2026-10-13. Status: database commands exercised on isolated PG16; application deployment and formal gates pending. Source: ADR0006/0019, NFR-AVAIL, SR-24/30 and frozen C06 section5.

## Environments and variable truth

| Variable | Purpose |
|---|---|
| DATABASE_URL | Local or pooled demo application DML |
| DATABASE_URL_UNPOOLED | Direct migrations, seeds, verification and dump/restore; canonical name |
| TEST_DATABASE_URL | Separate disposable PG16 tests |
| APP_PORT | Planned API port 3000; canonical name |
| APP_ORIGIN | Exact same-origin value for the Origin check; https in production |
| NODE_ENV | Production enables Secure cookie/browser policy |
| SESSION_SECRET / IP_HASH_SALT | Env-only secret inputs; placeholders in template |
| EVIDENCE_ROOT | Private local blob root; never served as an open static directory |

PG 5432, API 3000 and preview 4173 stay fixed on defense day. The Node22 defense/runtime and Bun development choices are targets; current executor Node is not proof of Node22 compatibility. No runtime command is asserted available until its script exists and is probed.

## Command catalog and first build

Current verified authoring commands: `python scripts/check_baseline.py`, `python -m unittest discover -s scripts -p 'test_check_baseline.py' -v`, and `python scripts/render_models.py` when Graphviz dot is installed. The dedicated contract folder supplies npm --prefix contracts run check and npm --prefix contracts test for authored wire shapes/drift; no server starts.

The proposed G2 foundation supplies [verified database commands](../../db/README.md) and SQL Scripts. Required order: btree_gist001, hierarchy002, tenancy003, billing/views004, citext+identity/session/outbox005 and deferred created_by FK, audit006, care007-010 and late verified-charge link, then corrective011-014. The initial command is python db/cli.py migrate on an empty public schema only. It refuses existing tables and never resets or resumes; record the applied position and migration hashes outside the domain schema. An established database receives only its reviewed next forward file through direct psql.

Load 001_core1205, run the native suite against that isolated template, then load 002_extra_demo and run python db/cli.py verify --stage core. Load 003_move_out and 004_transfer, then verify --stage care. Counts/fingerprints before and after replay prove fixture stability. Q5 and last-slot tests capture actual session blocking; the reverse test runs only on an owned clone. Migration013 repairs012 reverse metadata without editing the applied checkpoint. See [captured execution](../07-testing/evidence/2026-10-13-pg16-foundation/README.md). Never execute stale C02 inline forward-FKs or run migrations over a pooled connection.

The Docker rehearsal has no network or published ports and uses synthetic non-login accounts. This does not configure the application DATABASE_URL, prove login, or deploy to the graded/demo database. Trusted server services still bind identity/property scope and prelock SR-10 rows; full audit redaction and worker execution remain to be implemented.

The application foundation supplies [app commands](../../app/README.md), probed on Node 22 with native PostgreSQL 16 in the [app foundation evidence](../07-testing/evidence/2026-10-17-app-foundation/README.md): npm ci --prefix app --ignore-scripts, npm --prefix app run typecheck, npm --prefix app test with TEST_DATABASE_URL naming a migrated core-seeded disposable database (the suite clones and drops its own copy), and npm --prefix app start with DATABASE_URL, SESSION_SECRET, IP_HASH_SALT and APP_ORIGIN set. Start binds 127.0.0.1 on APP_PORT and connects as lintel_app. The worker runs with npm --prefix app run worker (DATABASE_URL required; session cleanup every 5 minutes) or npm --prefix app run worker -- --once for one pass, probed in the [session cleanup evidence](../07-testing/evidence/2026-10-17-session-cleanup/README.md). Worker reminder delivery and a production TLS deployment remain pending their implementation cards; the developer updates this catalog with actual paths and observed output in the same change.

## Container build and demo stack (ADR0026)

The [deployment design](../03-architecture/deployment.md) describes the image and the Compose services. Commands, run from the repository root with Docker and Compose v2:

| Purpose | Command |
|---|---|
| Local demo: build, migrate an empty database, load the fictional demo seed, start worker and app | `docker compose up --build`, then open http://localhost:3000 |
| Empty system instead of the demo data | `LINTEL_DEMO_SEED=0 docker compose up --build` |
| Stop, keeping the database | `docker compose down` |
| Stop and delete the demo database | `docker compose down --volumes` |
| Smoke test a running stack | `bash docker/smoke.sh http://localhost:3000` |
| Runtime image only | `docker build -t lintel .` |
| Migration image only | `docker build --target migrate -t lintel-migrate .` |

The migrate step applies the chain only to an empty public schema and otherwise exits 0 without writing; it never resets a database. The demo seed refuses a database that already holds any property, so it never mixes with the graded fixtures, and skips a database that already holds the demo data. Production runs the runtime image with NODE_ENV=production, an https APP_ORIGIN behind TLS, DATABASE_URL (a login that can assume lintel_app) and SESSION_SECRET and IP_HASH_SALT from a secret store; the entrypoint refuses to start without the two secrets. The authoring executor has no Docker; the CI docker job is the build and smoke evidence (ADR0026 D6), and the [docker demo evidence](../07-testing/evidence/2026-10-19-docker-demo/README.md) records the non-container rehearsal of the same steps.

## Backup, restore and rollback

### ADR0039 database integrity deployment order

For an established database at 022, apply the reviewed forward files 023_ledger_write_boundary.sql, 024_stable_property_ancestry.sql, 025_allocation_configuration_lock.sql and 026_rule_write_privileges.sql through the direct migration connection before deploying the application configuration-lock caller. The initial whole-chain migrate command still accepts empty schemas only; docker/migrate.sh skips nonempty public schemas and does not prove that this upgrade is installed. Never assume the application login owns migrations or the private ledger writer.

Migrations 023/024 fail with SQLSTATE 55000 on unsupported existing credit/refund lineage or conflicting ancestry. Preserve those facts and investigate an explicit corrective plan; the migrations do not delete or silently rewrite them. The private writer must be isolated NOLOGIN infrastructure with no lintel_app membership. Its four fixed-search-path credit triggers retain the canonical transaction/lock behavior. Rehearse the 022-to-025 upgrade and verify the golden money before switching the app; [captured native/upgrade evidence](../../db/evidence/2026-11-11-integrity/README.md) records a scratch run. Automated applied-version tracking remains a separate audit follow-up.

ADR0040 adds 026's rule-entry permission boundary. Confirm lintel_app has no allocation_rule DELETE/table-wide UPDATE and has column UPDATE only on rule_name, method, params, is_active and updated_at. This rejects forbidden deletion/key changes before locks; it does not replace the configuration-before-row order for explicit locking callers. Rehearse the full 022-to-026 upgrade using the [review-fix evidence](../../db/evidence/2026-11-11-rule-write-boundary/README.md). Keep 001-025 source files immutable.

Before defense, capture a direct-connection PostgreSQL custom-format dump within one hour. Keep at most three synthetic demo backups in ignored storage. The G4 rehearsal restores to a disposable local PG16 target and reruns Q1a/Q2/Q3 with exact golden values and zero mismatches; inherited recovery target is under two minutes. Save timing and output, not credentials or dumps in git.

Rollback levels: L1 stop/restart a verified process; L2 revert the reviewed application release; L3 restore a verified synthetic demo snapshot on a scratch/demo copy; L4 apply a corrective forward migration after review; L5 switch the demo to the identical local PG16 fallback and correct public UI base URL. Never down-migrate the graded local truth or Neon main to improvise recovery; no destructive command targets an existing database in this document.

## Defense and project-close checklist

Confirm course instructions and date first. Warm demo compute five minutes before defense; check health plus occupancy. Run the verified seed/SQL set, verify no pending/dead reminder state is hidden, and rehearse one full network-off run. Show the labeled read-only offline fixture only when appropriate; it is not a live SQL run. Two consecutive clean rehearsals and zero S1/S2 remain required.

After grade/project closure, record the closure decision, preserve the required sanitized evidence package, then remove synthetic private blob and backup copies from their untracked roots. No assumed statutory retention period or deletion of append-only application history is introduced.

See [deployment design](../03-architecture/deployment.md), [seed catalog](../02-data/seed-catalog.md), and [test plan](../07-testing/test-plan.md).
