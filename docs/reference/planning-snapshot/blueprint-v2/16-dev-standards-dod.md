# 16 - Development Standards and Definition of Done (repo pack a coding agent reads before writing code)

Status: DRAFT 2026-10-02. Writer agent, V2 deep-planning swarm. Nothing in this file has been built; the repo does not exist yet (master plan `:4`).

Scope: the six documents that make up the development standards pack for the merged RENTRACK + DORMCARE repo: (1) coding standards, (2) development workflow, (3) commands reference, (4) environment guide, (5) definition of done for tasks and PRs, (6) artifact updates required in the same PR as specific changes. It consumes the locked stack, the build WBS, the repo runbook, the data build package, and the testing/QA record. It creates no code and authorizes no scaffold.

## 0. How to read this file

Short citations (all `path:line` against the workspace root, read 2026-10-02):

| Short | Full path |
|---|---|
| `MASTER:NN` | `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` |
| `B04` / `B05` / `B06` / `B07` / `B09` / `B11` / `B12` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/` reports `04-wp-requirements.md`, `05-wp-data-docs.md`, `06-wp-data-build.md`, `07-wp-contracts.md`, `09-wp-qa.md`, `11-wp-build-workstreams.md`, `12-repo-setup-runbook.md` |
| `V2-02` | `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/02-doc-architecture-v2.md` |
| `02-Arch`, `10-API`, `11-Mig`, `14-Front`, `15-Test`, `16-DevOps`, `17-Sched` | `DBMS/Project/01-RENTRACK-Group4/02-Architecture.md`, `10-API-Spec.md`, `11-Migrations-and-Seeds.md`, `14-Frontend-Plan.md`, `15-Testing-Plan.md`, `16-DevOps-Deploy.md`, `17-Schedule-Risks.md` |
| `CPD1-CONTRIB` | `CPD1/CONTRIBUTING.md` |
| `G1-CONTRIB` | `SPPQ/Projects/G1-OBE-Syllabus/CONTRIBUTING.md` |
| `WS-AGENTS` | workspace `AGENTS.md` |
| `CLAUDE` | `C:\Users\Carl\.claude\CLAUDE.md` (global agent contract) |

Notation:

- `[LOCKED]` - rule is fixed by a source line; do not relitigate in code review.
- `[TO-FILL-AT-SCAFFOLD]` - the rule exists but the concrete value (script name, config file, tool choice) is not on file; fill it when the scaffold lands and update this file in the same PR.
- `Inference:` - planning judgment by this agent, no source line. Confirm before treating as binding.
- `Not found:` - searched 2026-10-02, absent. Never treated as a fact.

Report-15 gap (stated, not filled): the task named blueprint report 15 (testing) in `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/`. That folder holds 01-14 plus V1-V3 only; no report 15 exists there at read time. Testing input for this file therefore comes from `B09` (QA work package: test plan, DB test matrix, evidence convention, exit criteria) and `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md` (the inherited RENTRACK plan, `15-Test:3`).

---

## 1. Coding standards

### 1.1 The locked stack these standards trace to

`[LOCKED]` MASTER `:30` (stack closed 2026-09-21) and `02-Arch:7-14`:

| Layer | Locked choice | Source |
|---|---|---|
| Runtime + language | Bun + TypeScript; Node 22 runs submit/defense | `02-Arch:7` |
| Backend framework | Hono, Web Standards only, no `bun:*` imports | `02-Arch:7` |
| Database | PostgreSQL 16; local plain PG16 is graded truth, Neon branch is demo face | `02-Arch:8`, `16-DevOps:11` |
| ORM | Drizzle + Drizzle Kit, migrations as SQL files | `02-Arch:9` |
| Frontend | React + Vite SPA static `dist/`, React Query (server), Zustand (UI only), React Hook Form + Zod, TanStack Table, Tailwind | `02-Arch:10-11`, `14-Front:7` |
| Contract | OpenAPI YAML (human authority) + Zod (runtime authority) | `02-Arch:12`, `10-API:3` |
| Auth | DB server sessions + argon2id (t=3, m=64 MiB, p=2/4); HMAC-SHA256 + timestamp + nonce between services | `02-Arch:13` |
| Money | TypeScript integer centavos, canonical; DB `NUMERIC(12,2)` | `02-Arch:14`, `B06:59` |
| Integration | Two apps, two databases, REST only, scalar cross-system refs, no shared tables | `MASTER:31`, `02-Arch:34` |

Out of stack, never introduce: Supabase Auth+RLS, Jev, Rust billing as canonical, StyleX (`02-Arch:8,11,15`; `16-DevOps:7`).

### 1.2 TypeScript rules

- `[LOCKED]` TS strict mode: `React 18, TS strict` (`14-Front:7`).
- `[LOCKED]` No `any`. Inferred types over annotation-for-annotation; no one-line casting wrappers; keep comments in sync with the code they describe (`CLAUDE:167,169,163`).
- `[LOCKED]` Dual-run rule: every `rentrack/api` + billing-core file must run under bun AND node >= 22. Forbidden in shipped code: `bun:*` imports, `Bun.*` APIs, `bun:test`. Web Standards only (`fetch`, `Request`/`Response`, `URL`, `TextEncoder`, `crypto.subtle`). Merge gate greps `from ["']bun:` and `Bun\.` clean (`16-DevOps:23`, restated `B06:406`).
- `[LOCKED]` No manual DTOs. The frontend generates API types from `contracts/openapi.yaml` and imports the contract Zod schemas; `manual DTOs banned` (`14-Front:7`; `10-API:7` "Code imports frozen YAML-generated types only").
- `[LOCKED]` Server state lives in React Query only, UI state in Zustand only; no server data in Zustand, no UI flags in Query; violating this is a review blocker (`14-Front:7`, `14-Front:27`).
- `[LOCKED]` Style, until a project config exists: 2-space indent (JS/TS/JSON/YAML), LF line endings, single quotes for JS/TS, double for JSON, omit semicolons in JS/TS unless the project adopts them, trailing commas in multi-line arrays/objects (`CLAUDE:176-178`). A project `.editorconfig`/prettier config wins when present (`CLAUDE:176`).
  - `[TO-FILL-AT-SCAFFOLD]` No `.editorconfig`, prettier, ESLint, Biome, or `tsconfig.json` exists anywhere in this workspace (searched 2026-10-02, only `node_modules` hits: Not found). Pick at scaffold, record the choice in this section, and mark `CLAUDE:176` as satisfied.
- `[LOCKED]` No em dashes in code comments or any agent-visible text; plain hyphens (`CLAUDE:179`, `WS-AGENTS:119`, `MASTER:219`).
- `[LOCKED]` Comments clarify how functions and modules are used, not every line; keep them current (`CLAUDE:163`).

### 1.3 Zod at every boundary

- `[LOCKED]` Two authorities: `contracts/openapi.yaml` is the human contract, `contracts/zod/` is the runtime authority (`02-Arch:12`, `10-API:3`, `B07:39`).
- `[LOCKED]` The server re-validates everything. The frontend's Zod resolver is UX only; the same schemas are imported, never re-declared: `schemas/ (re-export contract Zod, no forks)` (`14-Front:7`, `14-Front:49`).
- `[LOCKED]` Every mutating form uses React Hook Form + Zod resolver, validates `onBlur`, preserves values on 409, maps server field errors via `setError` (`14-Front:21`).
- `[LOCKED]` Schemas validate shape only. Business rules (Largest Remainder, zero-variance, capacity, overlap) live in billing-core and in DB constraints, never in Zod (`10-API:41`).
- `[LOCKED]` Schema file split under `contracts/zod/`: `common.ts`, `auth.ts`, `spaces.ts`, `tenancy.ts`, `billing.ts`, `payments.ts`, `integration.ts`, with `superRefine` for the one-level tenancy check and the room+fixed-sum charge check (`10-API:41`).
- `[LOCKED]` Zod set and YAML change together: `contracts/zod/` updates in the same commit as any `openapi.yaml` schema change (`V2-02:87`).
- `[LOCKED]` One runnable check guards the pair: `scripts/check-contract-drift.ts` with four assertions (structural JSON-Schema deep-equal, method+path coverage, golden fixture validates against both, header-name lock), run in CI and at G2 freeze (`B07:241-250`).
- `[LOCKED]` `/v1/` is additive only: optional fields, new endpoints, new enums with fallback. Never rename/remove/retype/tighten inside `/v1/`. Breaking change = `/v2/`, old contract frozen read-only one defense cycle (`10-API:7`).
- `[LOCKED]` Frozen string unions for scopes and methods. A sixth allocation method is a contract `/v2/` bump, never a frontend-only option (`14-Front:21`).

### 1.4 Drizzle, SQL, and migration patterns

- `[LOCKED]` Drizzle + Drizzle Kit with SQL migrations (`02-Arch:9`); deliverable D5 = `Drizzle-generated + hand SQL where needed, 001-00N ordered, rollback chain, comments` (`MASTER:98`).
- `[LOCKED]` SQL-first authoring: hand-write migration 001 (extension) and the gist/EXCLUDE/trigger objects, journaled by Drizzle Kit first; for 002-004 `author SQL, migrate DIRECT; TS schema mirrors after`. Record the SQL-first nuance in an ADR (`B06:398`, citing `11-Mig:11,13`).
- `[LOCKED]` Applied migrations are immutable. A fix to shipped DDL becomes a new migration, never an edit (`B06:404`).
- `[LOCKED]` `drizzle-kit push` is not authorized anywhere on file. Never push to shared branches (Neon main, gated demo branches); prefer migrate-from-clean even locally, and record the ban in `CONTRIBUTING.md` (`B06:403`).
- `[LOCKED]` Migrations, batch seeds, and verify run on the direct/unpooled connection string only, never pooled. App and demo traffic use pooled (`B06:399`, `16-DevOps:39`, `16-DevOps:15`).
  - `[TO-FILL-AT-SCAFFOLD]` Name conflict: master plan says `DATABASE_URL_UNPOOLED` (`MASTER:132`), project docs say `DATABASE_URL_DIRECT` (`16-DevOps:19`). One-line, one-commit decision at G1, then update DevOps + Migrations docs + `.env.example` in that same commit (`B12:505-512`).
- `[LOCKED]` Migration order is normative: 001 `btree_gist` first, 002 hierarchy, 003 tenancy ranges + EXCLUDE, 004 billing, 005 outbox+inbox+sessions, 006 audit; down-chain is strict reverse (`02-Arch:19`, `B06:94-212`). Every migration header carries its reverse one-liner (`B06:488`).
  - `[LOCKED]` Known V1-report defect to avoid: report 11 misplaced the EXCLUDE constraint into migration 001; it ships in 003 (`MASTER:332`, `V2-02:320`).
- `[LOCKED]` Data-model conventions, do not relitigate in code: `BIGINT GENERATED ALWAYS AS IDENTITY` PKs; external REST refs are scalar string codes (`TEXT UNIQUE NOT NULL`); enums as `TEXT + CHECK` (native Postgres enums deliberately skipped); money `NUMERIC(12,2)` with `CHECK >= 0`; timestamps `TIMESTAMPTZ` UTC stored, `created_at DEFAULT now()`; stay bounds `DATERANGE` with `'[)'` (`B06:50-78`, `MASTER:155`).
- `[LOCKED]` Balances are views (`SUM(items) - SUM(payments)`), never stored; history and `audit_log` are append-only; corrections are reversals or new rows (`02-Arch:34-36`, `B06:62-63`).
- `[LOCKED]` Capacity and restriction checks are booking-transaction checks, not CHECK constraints; the EXCLUDE constraint only rejects same-level overlapping stays at COMMIT (`B06:143`, `B06:264`).
- `[TO-FILL-AT-SCAFFOLD]` Room/unit EXCLUDE constraint names are not on file; name them at scaffold and record in the constraint catalog (`B06:521`).

### 1.5 Naming and file layout

- `[LOCKED]` Filenames: kebab-case, zero-padded numeric prefixes where order matters (`MASTER:220`).
- `[LOCKED]` Repo tree (pending D3): `docs/` layers, `contracts/`, `rentrack/{db,api,web,seeds}`, `dormcare/{db,api,web,seeds}`, `scripts/` (`MASTER:181-183`, `V2-02:209-232`). RENTRACK scaffold names map onto it: `01-db` -> `rentrack/db`, `02-contracts` -> `contracts/`, `03-api` -> `rentrack/api`, `04-web` -> `rentrack/web`, `05-seeds` -> `rentrack/seeds` (`B11:27`).
- `[LOCKED]` API package layout: Hono routes, billing-core, webhooks, outbox worker under `rentrack/api` (`02-Arch:21`).
- `[LOCKED]` Web file map: `src/routes/` (12 pages), `src/components/` (`OccupancyGrid`, `StatementTrace`, `StatusBadge`, `Money`, `Code`, `Tables`), `src/lib/api.ts`, `src/lib/queryKeys.ts`, `src/lib/format.ts`, `src/schemas/` (re-exports only), `src/store/ui.ts`, `src/styles/tokens.css` + `print.css`, `public/fixture/` (`14-Front:49`).
- `[LOCKED]` Tests co-locate with what they test: `*.test.ts` next to `billing-core` for unit tests (`15-Test:9`); API tests use Hono `app.request()` with no live server (`15-Test:13`).
- `[LOCKED]` Query-key convention `['domain','scope',params]`, mutations invalidate the domain plus `['dashboard','summary']` (`14-Front:15`).
- `[LOCKED]` IDs: `FR-NNN`, `NFR-<QUALITY>-NNN`, `UC-NN`, `TC-NNN` (child `TC-NNN-n`), stable, never recycled, test IDs embed the parent (`MASTER:211`, `V2-02:184-189`). Legacy `U-*`, `API-*`, `Q1-Q6` names stay as aliases; migration decided at G2 (`V2-02:187`).
- `[LOCKED]` DB object names: migration files `001_gist_first.sql` .. `006_audit.sql`; natural codes fixed (`U-1205`, `U-1205-BR1`, `TEN-1205-03`, `CYC-2026-09`, `CHG-EL-COMMON`) (`B06:94,111,130,153,180,194`, seed codes `B06:285-331`).
  - `[TO-FILL-AT-SCAFFOLD]` Tenant code format has three forms on file (`T-001` / `T-0001` / `T-01`); lock one before seeds (`B06:470`).
- `[LOCKED]` Money on the wire is integer centavos (`amountCentavos`), currency literal `PHP` only, never float; display formatting is `formatPHP` (`Intl` en-PH, 2dp) and never does math (`10-API:7`, `14-Front:7`, `14-Front:37`).

### 1.6 Invariants every code path must preserve

Each row is enforced by tests named in `15-Test:11,15,19`; see section 5.

| Invariant | Source |
|---|---|
| Integer centavos in code, `NUMERIC(12,2)` in DB, conversion only at write/read, never float | `B06:59-60`, `15-Test:7` |
| Largest Remainder with tiebreak `tenancy_id ASC`; `SUM(shares) = total_c` else ROLLBACK the whole batch | `B06:64`, `15-Test:11` (U-ZVAR-1) |
| Billing run is one ACID unit: `BEGIN`, `SELECT cycle FOR UPDATE`, snapshot, INSERT bill+items+allocations+outbox, `COMMIT` once; never hold a DB transaction across HTTP | `02-Arch:28`, `15-Test:7` |
| Payments: `SELECT bill FOR UPDATE`, insert, commit; unique `transaction_reference` | `02-Arch:29`, `B06:165` |
| Append-only history and audit; corrections by reversal or new row, never `UPDATE` of posted rows | `02-Arch:35-36`, `B06:63` |
| `Idempotency-Key` required on all writes; same key + same body replays the original (200), same key + different body = 422 `KEY_REUSE` | `10-API:7,45` |
| Inbound events: `inbox` `event_id` PK dedup; ordering `(spaceRef, seq, occurredAt)`, `last_seq` never backward, stale = 409 `STALE_REJECTED` | `10-API:45` |
| Overlap, capacity, and restriction enforced in-transaction; DB EXCLUDE rejects same-bed overlap at commit | `15-Test:15` (API-CAP-3, API-OVL-1), `B06:264` |
| DATERANGE `'[)'` convention; U-MID-2 fails first if it changes | `B06:71-72`, `15-Test:11` |

### 1.7 Error handling

- `[LOCKED]` Every error response is the `ErrorEnvelope` with a code from the frozen enum; `/v1/` responses use RFC 9457 `application/problem+json` (`10-API:7`, `MASTER:107`, `B07:406`).
- `[LOCKED]` Codes: `400 INVALID_INPUT`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, the 409 family (`CAPACITY_EXCEEDED`, `OVERLAP_REJECTED`, `SPACE_RESTRICTED`, `STALE_REJECTED`, `DUPLICATE_IGNORED` as HTTP 200 with original `resultId`), `422 UNPROCESSABLE` with `rule` field, `429 RATE_LIMITED` + `Retry-After`, `500 INTERNAL` (`10-API:37`).
- `[LOCKED]` 500 path: ROLLBACK, worker retry, never leak SQL, audit logged (`10-API:37`).
- `[LOCKED]` Frontend consumes 409/422 typed as `{code, message, field?, existingId?}` for `setError`/toast; 401 routes to `/login`; 403 routes to the out-of-scope page; no retry on 4xx (`14-Front:33`).
- `[LOCKED]` Every 409/422 renders the server reason verbatim plus a fix action; form values preserved (`14-Front:49`).
- `[LOCKED]` Rate-limit bursts return 429 with zero state change (`15-Test:15`, API-RL-1).

### 1.8 Secrets and configuration

- `[LOCKED]` `.env` is gitignored; `.env.example` carries placeholders only, with `!.env.example` negation after `.env.*` so the template stays tracked (`MASTER:68`, `B12:414-452`).
- `[LOCKED]` Never `*_SECRET` or `DATABASE_URL*` in the web bundle, Vite output, logs, or committed docs. Anything named `VITE_` is public build-time config (`16-DevOps:19`).
- `[LOCKED]` `SESSION_SECRET` is 32+ random bytes, rotated if screen-shared; per-service HMAC secrets with a key-id slot for rotation (`16-DevOps:19`, `B12:537-542`).
- `[LOCKED]` Secrets never move: no keys, tokens, or passwords into files, logs, commits, or reports (`CLAUDE:77`); never into memory files (`WS-AGENTS:66`).
- `[LOCKED]` Compensating controls, because secret scanning is paywalled on private repos (`MASTER:154`): `.gitignore` blocks plus a one-time key grep before first push and again before defense, output expected empty; a match is a stop-the-line finding, not a commit (`B12:941-963`, grep at `B12:959`).
- `[TO-FILL-AT-SCAFFOLD]` DORMCARE-side symmetric env names (`RENTRACK_HMAC_SECRET`, `RENTRACK_BASE_URL`, key ids) are proposed but not in any source; confirm at G2 and add to `.env.example` plus the integration rules doc in one commit (`B12:544-549,1172`).

### 1.9 Deliberately not in these standards (recorded so nobody re-litigates)

`[LOCKED]` Skipped on purpose (`MASTER:154`, `B12:370-375`): commitlint/husky, review-bot step (no bot config exists for this repo: Not found), `CHANGELOG.md` file (git tags/releases instead), `CODE_OF_CONDUCT` file, semantic document versioning (that belongs to CPD1), secret scanning (compensated above). Also out of scope: load testing, payment gateway, e-signature, RLS, native enums (`MASTER:155`).

---

## 2. Development workflow

### 2.1 Branch -> PR -> review -> squash merge

`[LOCKED]` The flow, from `MASTER:222` and the `CONTRIBUTING.md` skeleton `B12:329-336`:

1. Branch off a fresh `main`. Never commit directly to `main`, including the repo admin (`B12:994`).
2. One branch per small task, merged within 3 days; one artifact or one feature per PR (`G1-CONTRIB:44,62`).
3. Push, open a PR against `main` with the PR template (problem, then solution, traceability, verification) (`G1-CONTRIB:74`, template text `B12:573-603`).
4. Get one approval from the path owner in `CODEOWNERS`. No self-approval (`B12:331`).
5. Integration code (contract touched, or both `rentrack/` and `dormcare/` changed) needs one reviewer from each subgroup (`B12:332-333`, `MASTER:222`).
6. Carl merges, squash only, branch deleted after merge (`B12:334`, repo setting `allow_squash_merge=true` `B12:897-905`).
7. Pull `main` before starting anything new (`B12:335`).

`[LOCKED]` Branch prefixes and initials: `feat/`, `fix/`, `docs/`, `test/` with member initials appended (`ck`, `rl`, `xp`, `ap`, `me`, `vg`, `mj`, `lm`); optional scope on the PR title (`feat(billing): ...`) (`B12:307-320`). `refactor/` is allowed only if the team adds it (`B12:319-320`, precedent `CPD1-CONTRIB:45`).

`[LOCKED]` No direct pushes to `main` by convention, because branch protection is unavailable on free private repos (`MASTER:222`, risk RK5 `MASTER:284`). `B12:964-968` records contradictory live evidence (one private repo on this account accepted a rule), so at setup run the protection attempt with Carl's approval and take whichever path the response dictates; if it fails, the six-line convention rule ships verbatim in `CONTRIBUTING.md` section 5 (`B12:992-999`), and `main` stays clean seed at all times: only reviewed migrations and seeds merge, never rehearse dirty (`16-DevOps:15`).

`[LOCKED]` If a direct push happens: revert it through a PR, log the event, never rewrite history - no `reset --hard`, no `clean -fd`, no force-push to `main` (`B12:999`, `CLAUDE:74`).

### 2.2 One writer per folder

- `[LOCKED]` `CONTRIBUTING.md` must carry one-writer-per-folder (`MASTER:68`). The RENTRACK source rule: `01-db/` + `05-seeds/` Alferez; `02-contracts/` Ortiz; `03-api/` Patanao; `04-web/` Paulo; no two writers in one folder at once; handoff between sessions (`17-Sched:7`).
- `[LOCKED]` Merged-repo form: each path has exactly one authoring owner listed in `CODEOWNERS`; you write in your folder, everyone else reviews it. `contracts/` is single-owned by the repo admin (RK3 mitigation "one owner for contracts", `MASTER:284`); integration code spanning both subsystems gets one reviewer from each subgroup (`B12:300-305`).
- `[LOCKED]` CODEOWNERS routing as built in the runbook: `/rentrack/` Group 4, `/dormcare/` Group 5, `/contracts/` `@cikeyz`, `/docs/04-qa/` QA lead, governance files `@cikeyz`, catch-all `*` (`B12:744-775`). Owners for `docs/00-pm`, `01`, `02`, `03`, `05`, `06`, `decisions` are deferred to the P3 RACI (`B12:783`).
- `[LOCKED]` CODEOWNERS is review routing only until branch protection exists; mandatory code-owner approval requires the protection rule (`B12:785`).
- `[LOCKED]` Review is adversarial: command run plus observed result. "Looks fine" is not sign-off (`17-Sched:7`).
- Inference: reviewer pairs carry over - Pair A (data + money) Alferez<->Patanao, Pair B (contract + UI) Ortiz<->Paulo (`17-Sched:27`); the B2/DORMCARE pair split needs Group 5 planning (`B11:342-348`).

### 2.3 Draft PRs

- `[LOCKED]` Standing agent rule: real PRs, not drafts; rebase onto latest `main` before opening (`CLAUDE:201`).
- `[LOCKED]` This repo has no review bot, so the draft rationale ("drafts skip review bots") does not bite here (`B12:373`: no bot configuration exists, Not found).
- Inference (needs team accept): open PRs as ready-for-review by default; a draft PR is acceptable only as an early cross-subgroup preview on integration work, and it must be marked ready before any approval is requested. No source in this workspace mentions draft PRs at all (Not found across `.commandcode/plans/` and `DBMS/Project/`).

### 2.4 Commit and PR title conventions

- `[LOCKED]` Conventional commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`; active voice, present tense; the title states what the change does (`MASTER:221`, `CPD1-CONTRIB:51-66`, `B12:322-327`).
- `[LOCKED]` PR titles follow the same convention; optional scope for routing (`G1-CONTRIB:52,60`).
- `[LOCKED]` Commits inside the branch can be messy; squash-merge erases them, the PR title is what survives (`G1-CONTRIB:60`, `B12:326`).
- `[LOCKED]` Small, focused commits: a commit touching two things for different reasons should be two commits (`CPD1-CONTRIB:64`).
- `[LOCKED]` Evidence output pasted in the PR, not asserted (`B12:344-348`, template section `B12:590-593`).
- `[LOCKED]` No `CHANGELOG.md` line in the checklist; git tags/releases mark milestones (`MASTER:154`, `B12:372`).

### 2.5 Contract-freeze workflow

- `[LOCKED]` At G2 the YAML + Zod + stub are reviewed by both subgroups, then frozen (`MASTER:246-247`).
- `[LOCKED]` After freeze, contract changes only via a dedicated PR that names both subgroup reviewers and bumps the version, never inside a feature PR (`B12:338-342`, `V2-02:286`).
- `[LOCKED]` The issue template config routes contract edits away from feature issues: "Never open a feature issue for a contract edit" (`B12:733-736`).
- `[LOCKED]` Schema freeze rule for tests: names freeze with `rentrack/db` migrations + `contracts/openapi.yaml`, and `docs/04-qa/test-plan.md` updates in the same commit (`15-Test:7`, `B09:45,393`).

### 2.6 Working rules while coding (agent-facing)

- `[LOCKED]` No fabrication: every claim traces to a file, the IM, or a cited source (`MASTER:269`).
- `[LOCKED]` Counts are computed by script, never eyeballed (`MASTER:199`).
- `[LOCKED]` Check for a nested repo before any recursive script (`WS-AGENTS:27`).
- `[LOCKED]` Never create `MEMORY.md` or `JOURNAL.md` inside the repo; `AGENTS.md` is a repo-local pointer kept out of git via `.git/info/exclude` (`WS-AGENTS:69`, `MASTER:188`, `B12:159-169`).
- `[LOCKED]` Two failures on the same approach with the same error: change strategy or report the blocker, never retry a consent-blocked command (`CLAUDE:61`).
- `[LOCKED]` Agent touches MD and code files only; DOCX/PDF conversions only when asked (`MASTER:271`).

---

## 3. Commands reference (names sourced, invocation to be completed at scaffold)

Nothing below has been executed; the project is unscaffolded (`MASTER:4`). Script names in `16-DevOps:27` are planned package-script names; the exact `package.json` wiring, working-directory layout, and any missing scripts are `[TO-FILL-AT-SCAFFOLD]`.

| # | Purpose | Planned command | Source | Status |
|---|---|---|---|---|
| C1 | Install (CI and local, frozen) | `bun install --frozen-lockfile` | `16-DevOps:27`, `B06:406` | `[LOCKED]` |
| C2 | Package manager | Bun only, never npm/npx/yarn/pnpm (`bun add`, `bun run`, `bun test`, `bunx`) | `CLAUDE:126` | `[LOCKED]` |
| C3 | Migrate (up) | `bun run db:migrate` (drizzle-kit, direct/unpooled string) | `16-DevOps:27`, `B06:399` | name locked, wiring `[TO-FILL-AT-SCAFFOLD]` |
| C4 | Seed, order fixed | `bun run db:seed:1205` then `bun run db:seed:sec13` | `16-DevOps:27`, `B06:281` | name locked, wiring `[TO-FILL-AT-SCAFFOLD]` |
| C5 | Verify (acceptance SQL gate) | `bun run db:verify` (occupancy + money + history + replay + payments-serialize, all 5 checks) | `16-DevOps:27`, `B06:345,473` | name locked, SQL text `[TO-FILL-AT-SCAFFOLD]` (`scripts/verify.sql`, `MASTER:183`) |
| C6 | Reset (drop + recreate + migrate + verify) | reset script: drop, recreate, migrate 001-006, verify | `B06:414` | `[TO-FILL-AT-SCAFFOLD]` |
| C7 | Typecheck (api) | `tsc --noEmit` | `16-DevOps:27`, `B07:404` | `[LOCKED]`, needs `tsconfig.json` |
| C8 | Typecheck (web) | web typecheck script | `16-DevOps:27` | name in plan, `[TO-FILL-AT-SCAFFOLD]` |
| C9 | Unit tests | `bunx vitest run` (all `U-*` green) | `15-Test:29`, `B09:262` | `[LOCKED]` |
| C10 | API tests | Vitest + Hono `app.request()` against a disposable PG16 schema | `15-Test:13`, `B09:356` | `[LOCKED]`, harness `[TO-FILL-AT-SCAFFOLD]` (`B09:370-378`) |
| C11 | Fixture parity | `bun test fixture-parity` | `14-Front:41` | `[LOCKED]` |
| C12 | Build api | `tsc` emit, no bundler magic | `16-DevOps:27` | `[LOCKED]` |
| C13 | Build web | `vite build` -> `dist/`, Tailwind only | `16-DevOps:27` | `[LOCKED]` |
| C14 | Dev start | `bun ./src/index.ts` (dev) | `16-DevOps:27` | `[LOCKED]` |
| C15 | Defense start | `node ./dist/index.js` (Node 22), worker `node ./dist/worker.js` | `16-DevOps:27` | `[LOCKED]` |
| C16 | Health smoke | `GET /v1/health` -> 200 on the Node build | `16-DevOps:23,51` | `[LOCKED]` |
| C17 | Preview (static check) | web preview script against `dist/` | `16-DevOps:27` | name in plan, `[TO-FILL-AT-SCAFFOLD]` |
| C18 | Worker status / drain | status (unsent count, expect 0 pre-defense); drain (one-shot flush then stop) | `16-DevOps:27,31` | name in plan, `[TO-FILL-AT-SCAFFOLD]` |
| C19 | Dual-run gate | rg `from ["']bun:` and `Bun\.` must return nothing | `16-DevOps:23` | `[LOCKED]` |
| C20 | OpenAPI lint | lint tool on `contracts/openapi.yaml`, zero errors | `MASTER:298`, `B07:403` | `[TO-FILL-AT-SCAFFOLD]`: "tool not chosen - pick one at kickoff" (`B07:403`) |
| C21 | Contract drift | `bun scripts/check-contract-drift.ts` (4 assertions) | `B07:241-250` | `[LOCKED]` shape, script to be written |
| C22 | RTM check | `scripts/rtm-check.mjs` (dupes, orphans, coverage counts) | `V2-02:69` (from `B04:427`) | `[LOCKED]` shape, script to be written |
| C23 | Lint (JS/TS style) | ESLint / Prettier / Biome | - | Not found anywhere in the workspace; decide at scaffold or record as deliberately skipped |
| C24 | Secret grep | `git grep -I -nE "(ghp_...|github_pat_...|AKIA...|sk-...|postgres(ql)?://...)"`, expect no matches | `B12:959` | `[LOCKED]` |
| C25 | Post-push hygiene | `git ls-files` filter for `node_modules|dist|.env|MEMORY|JOURNAL|AGENTS|Thumbs.db` (expect empty) and `git ls-files --eol` for `i/crlf` (expect empty) | `B12:1080-1087` | `[LOCKED]` |
| C26 | Dump / restore | `pg_dump -Fc` to `backups/` (never pooled); `pg_restore -c` then re-run `db:verify` | `16-DevOps:35`, `B06:420-422` | `[LOCKED]` |

Inference: the merge gate for every PR is C1 + C7 + C9 + C19, extended with C5 for schema or seed PRs and C21 for contract PRs. Sources give the gate as "bun install --frozen-lockfile; typecheck + test" (`16-DevOps:23`) plus `db:verify` for data work (`B06:481-496`); the per-PR routing table is this agent's synthesis.

---

## 4. Environment guide

### 4.1 Topology (locked)

`[LOCKED]` `16-DevOps:11`:

- `local`: plain PG16.x on the dev machine, graded authority, migrations land here first.
- `neon-demo`: Neon PG16 project, one branch per rehearsal, demo face, never source of truth; pooled string for app traffic, direct string for migrations.
- `web-static`: Vite SPA `dist/`, any static host or `bun preview`, no SSR, no secrets in the bundle.
- `api`: Hono, one process HTTP plus a second process outbox worker (same image, different command).
- `dormcare-stub`: pre-staged HMAC fixtures, no live dependency during demo.

Dev path: static dist -> api (bun|node) -> local PG16. Defense path: static dist -> api (node 22) -> Neon demo branch pooled + worker same build (`16-DevOps:11`).

### 4.2 Environment variables (names locked, values placeholder)

`[LOCKED]` list from `16-DevOps:19` and the `.env.example` skeleton `B12:514-563`:

| Variable | Rule | Source |
|---|---|---|
| `DATABASE_URL` | pooled; app and demo traffic only, never migrations | `16-DevOps:19`, `B12:521` |
| `DATABASE_URL_DIRECT` (alias decision pending) | migrations, batch seeds, verify, `pg_dump` only | `16-DevOps:19`, `B12:523-526` |
| `TEST_DATABASE_URL` | disposable test database for the Vitest + real PG16 suite; named only in the master plan, not in any project doc | `MASTER:132`, `B12:510`, `B06:519` |
| `SESSION_SECRET` | 32+ random bytes, rotate if screen-shared; `openssl rand -hex 32` | `16-DevOps:19` |
| `DORMCARE_HMAC_SECRET`, `DORMCARE_HMAC_KEY_ID`, `DORMCARE_BASE_URL` | per-service secret, key-id slot, stub base URL | `B12:537-542` |
| `PORT` (3000), `NODE_ENV`, `OUTBOX_POLL_MS` (2000), `OUTBOX_BATCH` (20), `OUTBOX_MAX_ATTEMPTS` (8) | runtime knobs | `16-DevOps:19` |
| `VITE_API_BASE_URL`, `VITE_DEMO_UNIT` (1205) | build-time and public by definition | `16-DevOps:19`, `B12:558-562` |

`[LOCKED]` The defense machine carries its own `.env`, never shared; fresh `SESSION_SECRET` per new Neon branch if the prior one was screen-shared (`16-DevOps:17,19`).

`[TO-FILL-AT-SCAFFOLD]` `DATABASE_URL_UNPOOLED` vs `DATABASE_URL_DIRECT` naming decision at G1, one line one commit (`B12:1170`). DORMCARE-side symmetric names at G2 (`B12:1172`).

### 4.3 Branches, seeds, and warm compute

- `[LOCKED]` Git `main` is always clean seed: only reviewed migrations + seeds merge; never rehearse dirty on `main`. Neon main mirrors clean seed. Rehearsal branches `demo-YYYYMMDD-initials` from Neon main, deleted within 24h post-defense (`16-DevOps:15`, `B06:443-445`).
- `[LOCKED]` Fixed run order, never out of order: migrations 001-006 -> `db:seed:1205` -> `db:seed:sec13` -> `db:verify` green (`16-DevOps:15,27`, `B06:447`).
- `[LOCKED]` Warm-compute 5-minute rule: Neon suspends idle; at T-5min `GET /v1/health` plus one occupancy read on the demo branch, confirm < 500 ms, then a 60 s ping loop until start (`16-DevOps:39`, `B06:426`).
- `[LOCKED]` Dump gate: `pg_dump -Fc` within 1 h pre-defense, no dump no demo; restore path is `pg_restore -c` + `db:verify` re-gate with money gate (1100/1400/500, 5550, mismatch zero rows) (`16-DevOps:35`, `B06:420-422`).
- `[LOCKED]` Freeze: no `bun add` or version bumps within 48 h of defense; seed-data or copy fixes only (`16-DevOps:27`, `B06:430`).

### 4.4 Windows and OneDrive rules

`[LOCKED]` from `16-DevOps:43` (section 10), reconciled by `B12:1058-1088`:

1. Exclude `node_modules/`, `dist/`, `backups/`, `.env` from the repo (EPERM/EBUSY during install/build otherwise, mandatory).
2. LF for `*.ts`, `*.sql`, `*.yaml`, `*.md` via `.gitattributes`; CRLF breaks Drizzle checksums and OpenAPI diffs (`B12:469`).
3. Never run a live PostgreSQL data directory inside OneDrive (`pgdata/` is gitignored as belt-and-braces, `B12:429,1066`).
4. Short root path, Windows long paths on, max 3-level nesting for seeds/fixtures; `git config --local core.longpaths true` at scaffold (`B12:1067`).
5. Fixed ports: PG 5432, api 3000, preview 4173; kill the prior process instead of re-porting, especially on defense day (`16-DevOps:43`, `B12:1068`).
6. Antivirus/watch slowness: `vite build --no-cache` once, then restore (`B12:1069`).
7. No global installs on the defense machine; lockfile + `bunx`/`node` only (`B12:1070`).
8. EPERM/EBUSY on rename during normal work: retry once, then report; during deletes/bulk moves never force - skip and list (`CLAUDE:117` via `B12:1071`).
9. Check for a nested repo before any recursive script (`WS-AGENTS:27`, `B12:1072`).
10. Alternative if OneDrive friction wins: host the repo outside OneDrive, e.g. `C:\dev\rentrack` - Carl's call only, because D3 deliberately chose in-OneDrive for memory continuity (`16-DevOps:43`, `MASTER:50`, `B12:1073`).

`Not found` in any source, offered as labeled suggestions by the runbook, untested: pausing OneDrive sync during `bun install`/build, and `git config --local core.fsmonitor true` (needs a before/after measurement) (`B12:1075-1078`).

---

## 5. Definition of done

### 5.1 Task-level DoD

A task is done when all of the following hold. Each line is `[LOCKED]` with the cited source.

1. Code is pushed on a branch, and the PR exists (pushed commit is the minimum artifact) (`MASTER:223`).
2. Tests pass with captured output: `bunx vitest run` green, plus the API suite including 401/403/409/429 paths where the change touches routes (`15-Test:29` items 2-3).
3. Typecheck clean (`tsc --noEmit`) and the dual-run grep `bun:`/`Bun\.` clean (`16-DevOps:23`).
4. Where schema or seeds changed: migrations apply cleanly on a fresh PG16 with output captured, seeds re-run, `db:verify` green (Q1b/Q2/Q3/Q4b zero rows; Q1a/Q4a/Q5/Q6 exact) (`MASTER:297`, `15-Test:19,29` item 4).
5. No schema drift: applied DDL, `docs/02-data/data-dictionary.md`, `constraints-index.md`, and the ERD all match; entity count re-derived by script (`MASTER:199`, cross-check procedure `B05:136`).
6. Invariants in section 1.6 still hold for the touched path, with the named test green (mapping in `B09:317`).
7. Docs updated per the coupling matrix in section 6, in the same PR.
8. Evidence recorded: artifact inspected, exact command run, observed output pasted, verification level stated ("ran it and checked the output content", not "exit code 0") (`MASTER:299`, `B12:344-348`).

### 5.2 PR-level DoD checklist

`[LOCKED]` from the PR template checklist `B12:596-603` plus `B12:573-593`:

- [ ] Branch is fresh from `main`, named `feat/`, `fix/`, `docs/`, or `test/` with initials.
- [ ] PR title follows conventional commits; description opens with problem, then solution.
- [ ] Traceability filled: requirement ID (`FR-NNN` / `NFR-...` / `UC-NN` / `TC-NNN` or `none` for chore), RTM impact, subsystem, contract impact, docs updated (which file).
- [ ] Verification section contains observed output: test run, SQL result with row counts, rendered diagram link, or DDL applied on a clean PG16. Exit code 0 is not evidence.
- [ ] One approval from the path owner in `CODEOWNERS`; no self-approval.
- [ ] Integration PR: one reviewer from each subgroup.
- [ ] No `.env`, `node_modules/`, dumps, or memory files in the diff (`B12:601`).
- [ ] Ready for squash-merge; branch deleted after merge.
- [ ] Same-PR artifact coupling (section 6) satisfied.

### 5.3 Evidence rules

- `[LOCKED]` "Done means I can see it": pushed commit, rendered diagram, DDL applied on a clean PG16, seeds re-run, test output captured. Exit code 0 is not evidence; the observed output is (`MASTER:223`).
- `[LOCKED]` Evidence layout: `docs/04-qa/evidence/<YYYY-MM-DD>-<run-label>/` with `commit.txt`, `environment.txt`, `vitest-unit.txt`, `vitest-api.txt`, `db-verify.txt`, `sql/*.txt`, strict screenshot pairs `<test-id>-ui.png` + `<test-id>-db.png`, `uat/UAT-NN-status.md`, `defects.md`, plus `index.md` manifest (`B09:235-248,273-275`).
- `[LOCKED]` One assertion per acceptance claim; screenshots never count alone (`15-Test:7`).
- `[LOCKED]` Save raw output unedited; PASS/FAIL verdicts live in the manifest, never by editing a captured file (`B09:254-255`).
- `[LOCKED]` Prohibited: claiming done from exit code 0; screenshot-only proof; passing on a stale commit; hand-edited money or hand-edited raw outputs; secrets in any capture (`B09:277-283`).
- `[LOCKED]` Required at every exit: Q1a, Q1b, Q2, Q3, Q4a, Q4b, Q5, Q6 plus the A2 5550 check, raw output saved (`B09:257`, `15-Test:19`).
- `[LOCKED]` Reset between capture runs is snapshot restore or seed rerun only, never hand-edit money; any manual touch is logged as a defect even if the run recovers (`15-Test:23` M-5).

### 5.4 Defect closure and gate DoD

- `[LOCKED]` Severity S1 blocker / S2 high / S3 medium / S4 low; money is always S1; red A1-A6 is at least S2; a pass on a stale commit does not count; a defect closes only with a failing-test rerun plus the touched acceptance SQL (`15-Test:27`).
- `[LOCKED]` Exit criteria (frozen commit): the 8 inherited items (`15-Test:29`) plus merged additions 9-13 (DORMCARE flows green or waived in writing, cross-app suite green, all 15 UAT scenarios executed, RTM coverage reported by script, evidence manifest complete) (`B09:317-331`).
- `[LOCKED]` Any post-freeze change invalidates exit items 1-5; full re-run before the tag moves (`15-Test:29` item 7).
- `[LOCKED]` Gate-level DoD for data work: acceptance checks AC-D5.1-AC-D5.5 and AC-D6.1-AC-D6.7, each naming its evidence artifact (`B06:481-496`).
- `[LOCKED]` Repo-level DoD at setup: remote exists, first commits pushed, all 8 invited (gated on Carl), README renders, templates present, board seeded - observed via the GitHub UI, not assumed; plus the 29-item verification checklist V1-V29 (`MASTER:295`, `B12:1091-1151`).

---

## 6. Artifact updates required in the same PR

Rule basis: `CONTRIBUTING.md` must carry the coupled-file discipline (`MASTER:68`); the workspace precedent is explicit - CPD1 rejects a commit that updates one half of a coupled pair (`CPD1-CONTRIB:69-77`) and requires four reference targets updated in one commit (`CPD1-CONTRIB:84-91`); the RTM rule is "updated in the same commit as the change that caused them" (`B04:417-418`, restated `V2-02:68,284`); precedence order fixes the lower artifact in the same commit and logs it in the change log after G1 (`V2-02:163`).

`[LOCKED]` coupling matrix (each row = one PR discipline):

| If this changes | These must change in the same PR | Source |
|---|---|---|
| Schema (table, column, type, default, constraint, index) | (a) a NEW migration file, never an edit to an applied one; (b) `docs/02-data/data-dictionary.md`; (c) `docs/02-data/constraints-index.md`; (d) ERD source + renders (`erd.dbml`, `erd.md`, `exports/*.svg`); (e) Drizzle TS schema mirror; (f) affected seeds + row-count assertions; (g) `docs/04-qa/test-plan.md` if a frozen name moved; (h) golden `contracts/examples/1205-split.json` if billing shapes moved | (a) `B06:404`, `MASTER:98`; (b) `V2-02:81`; (c) `V2-02:83`; (d) `V2-02:77-80`; (e) `B06:398`; (f) `V2-02:96`; (g) `15-Test:7`; (h) `V2-02:90` |
| Entity merged, demoted, renamed, or cut | merge log row (9 fixed columns) + ERD + data dictionary + constraint catalog + seed counts + RTM entity list; count re-derived by script | `MASTER:199`, `B06:245`, `B05:86,136` |
| `contracts/openapi.yaml` schema changes | `contracts/zod/` mirror (same commit) + event catalog if an event moved + integration rules if HMAC/headers moved + drift check green (C21) + version bump | `V2-02:87`, `V2-02:88-89`, `B07:241-250`, `B12:338-342` |
| Contract behavior after G2 freeze | dedicated PR only, both subgroup reviewers, never inside a feature PR | `B12:338-342`, `V2-02:286` |
| Requirement text or MoSCoW | PRD edited first, RTM row updated in the same commit; use cases + diagram if an actor-facing flow was added/removed; the RTM never edits requirement text on its own | `B04:417-418`, `V2-02:65-68` |
| Test added, renamed, or retired | RTM test-ID column + `docs/04-qa/test-plan.md` catalog; IDs never reused; renames forbidden after freeze (new test = new ID) | `MASTER:211`, `B09:393`, `V2-02:188` |
| Billing math, allocation method, or golden number | golden `contracts/examples/1205-split.json` + `U-*` unit tests + Q1-Q6 expectations + `db:verify` output + frontend fixture (`public/fixture/`) parity | `V2-02:90`, `15-Test:11,19`, `14-Front:41` |
| Env var added, renamed, or aliased | `.env.example` + `docs/05-ops/deployment-runbook.md` + DevOps/Migrations docs; alias decision is explicitly a one-line one-commit fix | `V2-02:38,126`, `B12:512` |
| Route, page, or role visibility change | `docs/04-ui/page-map.md` and `role-visibility.md` (proposed files), plus the contract RBAC matrix if scopes changed | `V2-02:104-106` |
| Auth, scope, rate limit, header, audit, or secret rule | `docs/03-architecture/security-privacy.md` + contract headers + integration rules | `V2-02:94` |
| Damage workflow stage naming or the 4-event payloads | `docs/02-data/damage-integration-flow.md` + event catalog + status CHECK values in DORMCARE DDL | `V2-02:84`, `V2-02:88` |
| Topology, port, build command, backup, or rollback change | `docs/05-ops/deployment-runbook.md` | `V2-02:126` |
| Any scope change after G1 freeze | `docs/00-pm/change-log.md` entry BEFORE the baseline edit; nothing enters scope without a swap | `V2-02:285`, `MASTER:79` |
| A locked decision changes | new superseding ADR + `docs/decisions/README.md` log row; ADRs never edited in place | `MASTER:215`, `V2-02:40,283` |
| Deliverable added, closed, or date changed | `docs/README.md` status row; workspace side: `MEMORY.md` + `JOURNAL.md` + root `KANBAN.html` in the same turn | `V2-02:134`, `WS-AGENTS:53,58,124` |

`[LOCKED]` Enforcement: the PR template's "Docs updated: yes / no (which file)" field makes the coupling checkable per PR (`B12:588`), and section 5.2 blocks merge until it is filled. Post-freeze violations route through the change log first (`V2-02:285`).

Inference: the "if this changes" table is a synthesis. Each cell's rule is sourced, but no single source lists the whole matrix; confirm the combined list at G1 when `CONTRIBUTING.md` is reconciled against the P3 RACI (`V2-02:35`).

---

## 7. Locked-now vs to-fill-at-scaffold

### 7.1 Locked now (do not re-decide in code)

Stack (section 1.1), TS strict + no `any` + dual-run greps, Zod authority + drift check, SQL-first migrations + immutable applied files + no `drizzle-kit push`, direct-string-only migrations, money/time/enum conventions, kebab-case naming and the fixed repo tree, error envelope and code enum, secrets rules, branch/PR/squash flow, one writer per folder + CODEOWNERS routing, conventional commits, evidence rules, defect severity + closure rule, exit criteria, warm-compute and freeze gates, fixed ports, OneDrive mitigations, the section 6 coupling matrix.

### 7.2 To fill at scaffold (update this file in the same PR)

| # | Item | Why it is open | Source |
|---|---|---|---|
| S1 | Linter/formatter choice and config (ESLint/Prettier/Biome/`.editorconfig`) | none exists in the workspace | Not found (searched 2026-10-02) |
| S2 | `tsconfig.json` contents (strict flags, project layout) | no tsconfig exists | Not found |
| S3 | `package.json` script wiring for C3-C8, C12-C18 | script names are planned, not built | `16-DevOps:27`, `MASTER:4` |
| S4 | `DATABASE_URL_UNPOOLED` vs `DATABASE_URL_DIRECT` | naming conflict | `B12:1170` |
| S5 | `TEST_DATABASE_URL` wiring (disposable schema vs database) | named only in master plan | `B12:1171`, `B06:519` |
| S6 | OpenAPI lint tool | "tool not chosen - pick one at kickoff" | `B07:403` |
| S7 | Test harness plumbing (template DB clone / `search_path`) | recipe proposed, not built | `B09:370-378` |
| S8 | Room/unit EXCLUDE constraint names | not on file | `B06:521` |
| S9 | Tenant code format (`T-001` / `T-0001` / `T-01`) | three forms on file | `B06:470` |
| S10 | DORMCARE-side env names | proposed only | `B12:1172` |
| S11 | `services` registry + `service_nonce` DDL placement (005 or later) | noted, no DDL | `B06:520` |
| S12 | Branch protection vs six-line convention rule | contradictory live evidence | `B12:964-1001,1176` |
| S13 | Draft-PR exception (if any) | no source mentions draft PRs | Not found |
| S14 | DORMCARE-side standards mirroring (B2 stack assumed, not confirmed) | no Group 5 stack/plan on file | `B11:382`, `MASTER:288` |
| S15 | CI workflow contents (`.github/workflows/checks.yml`) | proposed 5-step workflow, not built | `V2-02:263` |

---

## 8. Open items and gaps

- Report 15 (testing) missing from the V1 blueprint folder; substituted `B09` + `15-Test` (stated in section 0).
- Course rubric and deadline unknown (D6/OQ-A), so all DoD here is project-internal, pending the prof's rubric (`MASTER:53,305`, `B09:30`).
- DORMCARE-side standards: every B2 item is `[INFERRED]` structure until Group 5 planning lands (`B11:193`, risk RK9 `MASTER:288`).
- `drizzle-kit push` ban, SQL-first authoring, and the per-PR command routing table (section 3 Inference) have no single authoritative doc; record them in `CONTRIBUTING.md` at scaffold so they stop being agent synthesis.
- V1 report 11 defect (EXCLUDE misplaced into migration 001) must be corrected when executing the build workstreams (`MASTER:332`).
- No ESLint/Prettier/tsc config, no CI, no bot: the standards above rely on reviewer discipline plus the evidence rule until S1/S2/S15 land.

## Source index

- Master plan: stack `:30-34`, catalog `:65-155`, tree `:163-189`, standards `:193-224`, gates `:227-261`, operating model `:265-272`, risks `:276-289`, DoD `:293-299`, blueprint layer `:323-333`.
- `B04` / `B05`: requirements report `:417-418` (RTM same-commit rule), `:427` (rtm-check script); data-docs report `:86,136` (count-by-script cross-checks).
- `B06`: locked conventions `:50-78`, migrations `:81-213`, Drizzle policy `:394-407`, reset/dump/warm/freeze `:410-437`, branch workflow `:439-451`, acceptance `:481-496`, open items `:515-533`.
- `B07`: C2 strategy `:214-250`, acceptance `:398-416`.
- `B09`: gaps `:24-31`, T1 `:35-83`, DB matrix `:87-181`, evidence `:229-289`, severity + exit `:293-335`, harness `:339-378`, RTM rules `:382-393+`.
- `B11`: build packages `:29-253`, integration `:256-307`, gates/cut list `:311-334`, ownership `:338-350`, acceptance `:354-370`.
- `B12`: environment probes `:66-82`, file builds `:173-880`, settings `:885-1012`, invites `:1015-1055`, OneDrive `:1058-1088`, verification `:1091-1157`, open items `:1161-1180`.
- `V2-02`: doc map `:23-157`, precedence `:161-176`, naming `:180-200`, CI stance `:259-263`, lifecycle `:277-290`.
- RENTRACK: `02-Arch:7-36`, `10-API:3-49`, `14-Front:7-53`, `15-Test:3-29`, `16-DevOps:7-51`, `17-Sched:3-31`.
- Precedents: `CPD1-CONTRIB:36-135`, `G1-CONTRIB:42-91`, `WS-AGENTS:27,66,69,117-124`, `CLAUDE:61,74,77,126,167-179,196-204`.
