# Database audit evidence, 2026-11-11

Read the [audit report](../../database-audit-2026-11-11.md) first. This package contains research and scratch experiments rather than new production behavior, accepted schema decisions or formal gate evidence. Source commit: `d250ac9`; full commit and migration hashes are in inventory.json. The data documentation owner reviews this package; any later formal QA evidence follows the existing QA ownership and review process.

**Observed checks**

- [native-tests.txt](native-tests.txt): 51 run, 50 pass, one direct-URL adapter test skips explicitly. Container-backed database behavior tests execute.
- [app-tests.txt](app-tests.txt): 282 tests across 45 files pass against real PG16; application runs in the existing Node 22.21.1 runtime image.
- [fixture-verification.json](fixture-verification.json): core 14 and care 26 checks, zero mismatches.
- [mirror-check.txt](mirror-check.txt), [mirror-typecheck.txt](mirror-typecheck.txt): native/Drizzle comparison and TypeScript check pass.
- [document-check.json](document-check.json): document/model structural check passes. It does not execute database tests or validate every prose statement.
- [document-tests.txt](document-tests.txt): document/model checker and rendering-tool regressions; [runtime.json](runtime.json) records the isolated network mode and runtime image identities.
- [inventory.json](inventory.json), [catalog.json](catalog.json): native settings, indexes, FKs, triggers, function/grant inventory and source hashes.
- [integrity-probes.json](integrity-probes.json): eight transactional probes, each rolled back; six problematic states accepted, two rejection controls.
- [rule-race.json](rule-race.json): modeled billing/rule-PATCH concurrency order commits inconsistent method/input provenance.
- [recovery.json](recovery.json): scratch dump/restore, all 37 table fingerprints equal, 26 assertions pass.
- [captured-queries.json](captured-queries.json): real SQL captured from six successful read-route requests. Authentication secrets and session SQL are excluded.
- [benchmark-results.json](benchmark-results.json): plans, every measured execution, medians, rows and buffer counts. Includes failed candidates.
- [benchmark-chart.html](benchmark-chart.html): compact comparison of the two money-read experiments.
- [audit-validation.json](audit-validation.json): table coverage, local links, unchanged migration hashes and consistency of the cited observations, checked by `validate_audit.py`.

`candidate-*.sql` files are experiments, not approved migrations. `candidate-indexes.sql` contains three trial indexes. The index-only trial does not improve the bill reads. `candidate-bill_detail-lateral_scoped_candidate.sql` is the promising detail shape. The page's grouped candidate is promising only with `SET LOCAL jit=off` in its surrounding transaction in this experiment; the default-JIT version regresses substantially. The report records the limitations and required financial/scope regression matrix.

The benchmark uses warm tmpfs, one query at a time, one warm-up and five measured executions, `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON, TIMING OFF)`, as `lintel_app`. It measures the header SQL, not all SQL in an HTTP request. It is not a load test, a p95 result, or execution on the defense laptop. New scale data has 100 tenancies, 60 cycles per tenancy, rent/adjustment lines, partial payments and large synthetic session/audit sets. All schema guards stay enabled. New utility-allocation, credit and refund volume is not scaled. The original fixture and negative probes live in separate databases.

**Reproduction**

Prerequisites: Python 3, Docker access, Node 22 for the application, and a local `lintel:local` runtime image built by the repository's Dockerfile. Install the locked application/database dependencies. The original run uses the already-available runtime image; scripts do not mutate it.

Run from the repository root. Choose a new container name; never reuse a shared database. Every helper checks the scratch label before creating its audit clones. Clone names are fixed inside the new container, so a second full run needs a fresh container. No reset is implicit.

```sh
npm ci --prefix db --ignore-scripts
npm ci --prefix app --ignore-scripts
npm ci --prefix contracts --ignore-scripts

export LINTEL_TEST_CONTAINER=lintel-audit-repro
export LINTEL_TEST_DATABASE=lintel_test_core
docker --host=unix:///var/run/docker.sock run --detach \
  --name "$LINTEL_TEST_CONTAINER" --label lintel.task=g2-foundation \
  --network none --tmpfs /var/lib/postgresql/data \
  --env POSTGRES_HOST_AUTH_METHOD=trust \
  postgres@sha256:ca0bd484cb98bf4b24eb1010e73fb3fcbd6714d240fbc1a10eea5b7dbecb641d
docker --host=unix:///var/run/docker.sock exec "$LINTEL_TEST_CONTAINER" pg_isready -U postgres
```

Continue after readiness reports accepting connections:

```sh
docker --host=unix:///var/run/docker.sock exec "$LINTEL_TEST_CONTAINER" createdb -U postgres "$LINTEL_TEST_DATABASE"
python3 db/cli.py migrate
python3 db/cli.py seed 001_core1205
python3 -m unittest discover -s db/tests -v
python3 docs/02-data/audits/2026-11-11/run_audit.py inventory
python3 docs/02-data/audits/2026-11-11/run_audit.py integrity
python3 docs/02-data/audits/2026-11-11/run_audit.py fixtures
python3 docs/02-data/audits/2026-11-11/run_audit.py recovery
```

The mirror checker invokes `python` by name. On the original executor only `python3` exists, so a temporary PATH shim supplies that name; Docker also needs an existing passwordless sudo route on that executor. Neither shim changes repository implementation or operating-system configuration. A normally configured development machine can run the documented mirror commands directly:

```sh
npm --prefix db run check
npm --prefix db run typecheck
python3 scripts/check_baseline.py
```

Application tests use the same isolated PostgreSQL network namespace, so no database port is published. The bind mount supplies the current checkout and its installed dependencies:

```sh
docker --host=unix:///var/run/docker.sock run --rm \
  --network "container:$LINTEL_TEST_CONTAINER" \
  --user "$(id -u):$(id -g)" --entrypoint node \
  --mount "type=bind,src=$PWD,dst=/srv/audit" --workdir /srv/audit/app \
  --env TEST_DATABASE_URL=postgresql://postgres@127.0.0.1/lintel_test_core \
  lintel:local node_modules/vitest/vitest.mjs run
```

Create and load the scale database without disabling any constraints or triggers:

```sh
python3 - <<'PY'
from pathlib import Path
import sys
sys.path.insert(0, 'db')
import pg
pg.scratch_container()
pg.sql('CREATE DATABASE lintel_test_audit_scale TEMPLATE lintel_test_core;', 'postgres')
r = pg.execute(Path('docs/02-data/audits/2026-11-11/scale.sql').read_text(),
               'lintel_test_audit_scale', timeout=600)
if r.returncode:
    raise RuntimeError(r.stderr)
PY

docker --host=unix:///var/run/docker.sock run --rm \
  --network "container:$LINTEL_TEST_CONTAINER" \
  --user "$(id -u):$(id -g)" --entrypoint node \
  --mount "type=bind,src=$PWD,dst=/srv/audit" --workdir /srv/audit/app \
  --env AUDIT_DATABASE_URL=postgresql://postgres@127.0.0.1/lintel_test_audit_scale \
  lintel:local node_modules/tsx/dist/cli.mjs \
  ../docs/02-data/audits/2026-11-11/capture_queries.mts

python3 docs/02-data/audits/2026-11-11/benchmark.py
python3 docs/02-data/audits/2026-11-11/rule_race.py
```

The benchmark removes/recreates only its own three trial indexes in the owned scale database. The race helper clones that database before its setup changes. Recovery restores only to a fresh database and keeps its dump bytes in process memory. No shared deployment, live private data, connection credentials or external service is used.

After saving the required outputs, stop and remove only the owned scratch container. Its PG data is temporary; the files in this package retain the observations. A fresh reproduction overwrites generated evidence in this package, so preserve the original package when comparing a later run.

**Implementation boundary**

The accepted ADRs, SQL migrations, application code, contract, test expectations and RTM remain unchanged by this audit. Native/HTTP regression tests for the recommendations belong in their implementation PRs. Source changes that cross contract or path ownership follow the existing repository review rules.
