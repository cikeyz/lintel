# 10 - Work Packages: Ops + Presentations (O1, O2, X1, X2)

Version: v0.1 (draft for Carl). Date: 2026-10-02.
Parent authority: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (MASTER-PLAN). If this file and the master plan disagree, the master plan wins.
Scope: granular execution packages for O1 (deployment + runbook), O2 (user manual + demo guide), X1 (Oct 3 re-presentation deck v2), X2 (final defense deck + demo script).
Audience: the Phase 0/P1 swarm writers plus Carl. One writer per file; subagents return text only (MASTER-PLAN:268).
Ground truth: nothing is built yet by design (MASTER-PLAN:4). These packages plan documents and decks only, not code.

Citation aliases (paths relative to `D:\OneDrive\Documents\University\4th-Year\1st-Sem`):

- MASTER-PLAN = `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md`
- 16-DevOps = `DBMS/Project/01-RENTRACK-Group4/16-DevOps-Deploy.md`
- 06-Demo = `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md`
- 14-Frontend = `DBMS/Project/01-RENTRACK-Group4/14-Frontend-Plan.md`
- 17-Schedule = `DBMS/Project/01-RENTRACK-Group4/17-Schedule-Risks.md`
- 18-Merge = `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md`
- 11-Migrations = `DBMS/Project/01-RENTRACK-Group4/11-Migrations-and-Seeds.md`
- 15-Testing = `DBMS/Project/01-RENTRACK-Group4/15-Testing-Plan.md`
- 01-PRD = `DBMS/Project/01-RENTRACK-Group4/01-PRD.md`
- README = `DBMS/Project/README.md`
- KANBAN = `KANBAN.html`
- G5-Proposal = `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md`
- Joint-Concept = `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md`
- IM7 = `DBMS/Course-Materials/IM/MDs/07_Module-7_Introduction-Distributed-Databases.md`
- DBMS-MEMORY = `DBMS/MEMORY.md`

"Not found" always means: searched in the sources above, absent, not estimated. Deck slide counts and slide order are proposals unless a source names them.

---

## 0. Package summary

| WP | Artifact | Repo target | Phase | Tier | Proposed driver | Planning estimate |
|---|---|---|---|---|---|---|
| O1 | Deployment + runbook | `docs/05-ops/deployment-runbook.md` (MASTER-PLAN:177) | P1 (MASTER-PLAN:240) | 1 (MASTER-PLAN:132) | Ortiz (integration owner, 17-Schedule:27), co-reader Patanao | 8-10h draft + 2h drill |
| O2 | User manual + demo guide | `docs/05-ops/user-manual.md` (MASTER-PLAN:177) | P2 (MASTER-PLAN:133), finalized P5 (MASTER-PLAN:259) | 1 | Paulo (web owner, 17-Schedule:27), co-reader Ortiz | 12-14h |
| X1 | Oct 3 re-presentation deck v2 | `docs/06-presentations/2026-10-03-representation/` (MASTER-PLAN:178) | P0 (MASTER-PLAN:235) | 1 (MASTER-PLAN:139) | Carl with Group 5 (MASTER-PLAN:235) | 4h Sat block |
| X2 | Final defense deck + demo script | `docs/06-presentations/final-defense/` (MASTER-PLAN:178) | P4/P5 (MASTER-PLAN:140) | 1 | All hands; Ortiz owns demo (17-Schedule:23,27) | 14-18h |

Cross-cutting rule: every acceptance check below ends with evidence saved per the T3 convention (MASTER-PLAN:126) and the "done" standard: artifact inspected, command run, observed output, verification level (MASTER-PLAN:299). Exit code 0 alone is not evidence.

---

## 1. X1 required-show ledger (source-exact, no extrapolation)

What each source actually mandates for the Oct 3 re-presentation:

- KANBAN card `dbms-oct3-present` (KANBAN:592-595), note at KANBAN:594: "carry the entity optimization and the damage-integration flow." That is the card's full requirement.
- KANBAN card `dbms-erd-merged` (KANBAN:588-591), note at KANBAN:590: "merge RENTRACK's 16 entities down; integrate pre-move-in damages into DORMCARE's contract + system flows. Rebuild the ERD for the merged project."
- KANBAN card `dbms-repo` (KANBAN:596-598): "Carl: set up the repo now. Build scaffold (01-db through 06-docs) follows the optimized ERD."
- MASTER-PLAN X1 row (MASTER-PLAN:139): must contain "deduped DORMCARE content, entity optimization story + merge log highlights, pre-move-in damage integration flow, repo link, doc baseline".
- MASTER-PLAN Phase 0 (MASTER-PLAN:236): deliverables carried are "optimized ERD story, pre-move-in damage flow, live repo, documentation baseline plan".

Therefore the deck must carry exactly five content items: (1) entity optimization story + merge log highlights, (2) deduped DORMCARE content, (3) pre-move-in damage integration flow, (4) repo link, (5) doc baseline. Note for accuracy: the KANBAN card alone names items 1 and 3; items 2, 4, 5 come from MASTER-PLAN:139,236 (and README:38-40 for the dedupe).

---

## 2. O1 - Deployment + runbook

### 2.1 Package card

- Deliverable: `deployment-runbook.md` in the future repo at `docs/05-ops/` (MASTER-PLAN:177).
- Source of record: 16-DevOps entire (51 lines), plus DORMCARE integration ops from 18-Merge (13-19, 23-27, 35-39) and dump/reset ops from 11-Migrations (31-35).
- Phase: written in P1 (MASTER-PLAN:240); re-verified at every gate; exercised in P6 (17-Schedule:23).
- Priorities: topology, environment model, env vars, warm-compute, backup/restore, rollback L1-L5 are the named must-haves (MASTER-PLAN:132).

### 2.2 Runbook section list (RS1-RS13)

Each section states content, source, and a per-section acceptance check.

RS1. Purpose, scope, and out-of-scope.
- Content: in scope = environments, branch rule, env vars, dual-run rule, build commands, outbox runbook, backup/restore, warm-compute, Windows/OneDrive mitigations, rollback; out = DORMCARE ops (REST peer), Supabase Auth+RLS, Jev, Rust billing (16-DevOps:7).
- Acceptance: scope list matches 16-DevOps:7 verbatim in meaning; every out-of-scope item appears once.

RS2. Topology.
- Content: local plain PG16.x graded authority, migrations land here first; neon-demo PG16 project (one branch per rehearsal, never source of truth; pooled string for app, direct string for migrations); web-static Vite SPA `04-web/dist`, no SSR, no secrets in bundle; api Hono one image two processes (HTTP + outbox worker); dormcare-stub with pre-staged HMAC fixtures, no live dependency during demo; dev chain static dist -> api (bun|node) -> local PG16; defense chain static dist -> api (node 22) -> neon demo branch pooled + worker same build (16-DevOps:11).
- Acceptance: a reader can redraw the two chains (dev, defense) from the section alone; each box names its port/host from RS3.

RS3. Hosts, ports, and fixed-port rule.
- Content: fixed ports PG 5432, api 3000, preview 4173; kill prior node/bun, never re-port on defense day; pin PG16 minor in `.env.example` comment (16-DevOps:43).
- Acceptance: `Get-NetTCPConnection`/`netstat` proof captured that nothing else holds 5432/3000/4173 on the defense machine at T-60.

RS4. Environments and branch rule (Neon + git).
- Content: git main always clean seed; only reviewed migrations + seeds merge; never rehearse dirty on main; Neon main mirrors clean seed; rehearsal branches `demo-YYYYMMDD-initials` from Neon main, deleted within 24h post-defense; flow: git demo branch + Neon branch from main -> migrate -> seed 1205 then sec13 -> rehearse -> pg_dump pre-defense -> demo -> delete branch -> merge fixes to main via PR; seed order 001-006, seed_unit1205, seed_demo_sec13, never out of order; acceptance queries (06-Demo sec 4) gate every demo-eligible branch (16-DevOps:15, 11-Migrations:31).
- Acceptance: dry-run the branch lifecycle on a scratch branch; capture the branch names, the deletion timestamp, and the PR number of the one fix merged back.

RS5. Env vars and secrets policy (exact set in 2.3).
- Content: names only; gitignored `.env`; `.env.example` placeholders only; the defense machine has its own `.env`; rotation rule: fresh SESSION_SECRET per new Neon branch if the prior one was screen-shared (16-DevOps:17-19).
- Acceptance: `rg` over the repo finds zero committed `*_SECRET` or `DATABASE_URL*` values outside `.env.example` placeholders; `git check-ignore .env` exits 0.

RS6. Build and run command catalog + serve order.
- Content: `bun install --frozen-lockfile`; db `db:migrate` (drizzle-kit, DIRECT string), `db:seed:1205`, `db:seed:sec13`, `db:verify`; api typecheck `tsc --noEmit`, test, build `tsc` emit (no bundler magic), start defense `node ./dist/index.js`; web typecheck, build (vite -> dist, Tailwind only), preview; worker same image second command `node ./dist/worker.js`, status (unsent count, expect 0 pre-defense), drain (one-shot rehearsal flush then stop); defense serve order: migrate -> seed 1205 -> seed sec13 -> verify green -> build api -> build web -> start api (node) -> start worker (node) -> open static dist; freeze: no `bun add` or version bumps within 48h of defense, seed-data or copy fixes only (16-DevOps:27).
- Acceptance: every command in RS6 executed once on a clean PG16 with raw output saved; the serve order script runs end to end without manual steps.

RS7. Bun + Node dual-run rule.
- Content: every `03-api` + billing-core file runs under bun AND node >= 22; submit/defense runtime is Node 22; forbidden in shipped code: `bun:*` imports, `Bun.*` APIs, `bun:test`; Web Standards only (fetch, Request/Response, URL, TextEncoder, crypto.subtle); argon2id needs a pure-JS/WASM fallback on Node 22 (t=3, m=64MiB, p=2/4); merge + pre-defense gate: bun install frozen, typecheck + test, `node v22.x`, `node ./dist/index.js` smoke `GET /v1/health` 200, `rg 'from ["'\'']bun:'` and `Bun\.` clean (16-DevOps:23).
- Acceptance: P6 both-runtime matrix green (17-Schedule:23 risk 2); captured `node --version` and health JSON.

RS8. Outbox worker runbook.
- Content: billing COMMITs outbox rows in-tx; worker sends outside-tx; never hold a tx across HTTP; loop: SELECT FOR UPDATE SKIP LOCKED LIMIT batch WHERE next_attempt_at <= now() AND attempts < max ORDER BY created_at -> POST with event_id idempotency key -> 2xx sent; failure attempts++ with backoff 5s/30s/2m/10m/30m/1h/2h/4h + 10% jitter; exhaust moves to outbox_dead + alert log; defense prestage: worker STOPPED during scripted Run 1/2 clicks, RUNNING only for the one live retry line; pre-staged charge + restriction/clearance means the demo never blocks on network; say aloud: double run zero dupes (event_id dedup), stale seq 409, retry 200 original (16-DevOps:31).
- Acceptance: drain rehearsal shows unsent count 0 before stop; one forced dead-letter observed and logged; live retry line rehearsed with worker running.

RS9. Warm-compute 5-minute rule (detail in 2.4).
- Acceptance: T-5 read under 500ms captured twice on two separate rehearsals.

RS10. Backup and restore (detail in 2.5).
- Acceptance: dump file exists with date+branch name; restore into a scratch DB passes `db:verify`; post-restore money gate returns zero mismatch rows.

RS11. Rollback L1-L5 (detail in 2.6).
- Acceptance: each level has one rehearsal entry: level fired (or table-top walkthrough), command sequence used, observed time, result. L4 target ~5 minutes per 16-DevOps:47.

RS12. Windows/OneDrive mitigations.
- Content: repo outside OneDrive sync (e.g. `C:\dev\rentrack`) OR exclude `node_modules/`, `04-web/dist/`, `03-api/dist/`, `backups/` (mandatory, EPERM/EBUSY during install/build otherwise); short root, Windows long paths on, max 3-level nesting for seeds/fixtures; LF for `*.ts`, `*.sql`, `*.yaml`, `*.md` via `.gitattributes` (`* text=auto eol=lf`; CRLF breaks Drizzle checksums and OpenAPI diffs); fixed ports; AV/watch slowness: `vite build --no-cache` once then restore; no global installs on defense machine; lockfile bunx/node only (16-DevOps:43).
- Acceptance: `.gitattributes` present and `git ls-files --eol` shows lf for the listed extensions; the exclusion list matches the repo `.gitignore`.

RS13. DORMCARE integration operations (stub and live-switch).
- Content: stub is a Hono test double, same stack, separate port, in-memory, never touches RENTRACK Postgres (18-Merge:23); pre-staged demo pair: one verified charge + one restriction/clearance pair, emitted on cue (18-Merge:23); live-switch is env-only, two vars: `DORMCARE_BASE_URL` stub-localhost -> Group 5 URL, `DORMCARE_HMAC_SECRET` stub -> shared out of band (18-Merge:25); live-switch checklist: signed YAML checklist + verbatim scopes/codes; three sample staging events accepted end to end; replay same eventId 200 DUPLICATE_IGNORED with bill unchanged, older seq 409 STALE_REJECTED; reconcile dry run; rollback ready by reverting the two vars (18-Merge:27); never-shared-DB fence restated (18-Merge:31); reconcile jobs: pre-assignment status pull, nightly seq/occurredAt compare, higher seq wins, audit + dashboard alert (18-Merge:35); escalation ladder if Group 5 stays silent (18-Merge:39).
- Acceptance: stub rehearsal completes Run 2 with Group 5 unreachable (17-Schedule:35 risk 4 check); live-switch dry run blocked only by the signed checklist item, captured as such.

Appendices the runbook should carry: env var table (2.3), port table, command cheat sheet, incident log template, pre-defense checklist RS-A (verbatim from 16-DevOps:51), and the one-page defense run sheet (17-Schedule:35 risk 8 mitigation names a printed run sheet).

### 2.3 Exact env var set (16-DevOps:19)

API variables, in the source's order:

- `DATABASE_URL` - pooled string in demo / local dev; the only secret in this group.
- `DATABASE_URL_DIRECT` - migrations + batch seeds only.
- `SESSION_SECRET` - 32 bytes or more, random.
- `DORMCARE_HMAC_SECRET` - service auth shared secret (stub, then Group 5 out of band).
- `DORMCARE_BASE_URL` - stub demo localhost, peer URL later.
- `PORT` - default 3000.
- `NODE_ENV` - `production` on defense.
- `OUTBOX_POLL_MS` - 2000.
- `OUTBOX_BATCH` - 20.
- `OUTBOX_MAX_ATTEMPTS` - 8.

Web build-time variables, safe to expose (Vite `VITE_` prefix only):

- `VITE_API_BASE_URL`.
- `VITE_DEMO_UNIT` - default 1205.

Never `*_SECRET` or `DATABASE_URL*` in `04-web`, Vite output, logs, or committed docs (16-DevOps:19). Rotation: fresh `SESSION_SECRET` per new Neon branch if the prior one was screen-shared (16-DevOps:19). `.env.example` carries placeholders only and `.env` is gitignored (16-DevOps:17).

Acceptance for the env section: a reader can populate a fresh `.env` from `.env.example` alone; no real value ever appears in the repo, runbook, logs, or the deck (16-DevOps:19).

### 2.4 Warm-compute rule (16-DevOps:39)

- Neon suspends idle; a cold start costs demo seconds.
- At T-5 minutes: `GET /v1/health` plus one occupancy read on the demo branch.
- Confirm the read is under 500ms; then a 60s ping loop until the start.
- Batch work, seeds, and verify run on the DIRECT (session) string; demo traffic uses the pooled string; never migrate over pooled.
- Reinforced at 11-Migrations:31 (warm T-5min, 60s ping loop) and 15-Testing:23 (M-1 pre-flight: warm 5min early, batch on direct/session).

### 2.5 Backup/restore (16-DevOps:35, 11-Migrations:35)

- Dump within 1 hour pre-defense; "no dump no demo."
- `pg_dump -Fc` for local AND Neon direct (never pooled) into `backups/` (gitignored, maximum 3 files, date + branch names).
- Restore: `pg_restore -c` then re-gate with `db:verify`.
- Keep the defense-day dump until grades post; delete rehearsal dumps together with their branches.
- Post-restore money gate: mismatch query zero rows, 1205 split 1100/1400/500, statement 5550.

### 2.6 Rollback L1-L5 (16-DevOps:47)

- L1 seed bad: `pg_restore` the pre-defense dump on the same branch + verify, under 2 minutes.
- L2 migration bad: down one version on the demo branch only + restore + re-migrate known-good; never touch local truth or Neon main mid-defense.
- L3 api build bad: kill dist, restart prior `dist.backup-YYYYMMDD` + known-good web dist (USB/second folder), re-warm 60s.
- L4 Neon branch bad: abandon it, fresh `demo-*-b` from main, migrate + seed + verify (about 5 minutes), switch URLs, re-warm, delete the broken branch.
- L5 no network: local PG16 truth with the identical seed, `VITE_API_BASE_URL` to localhost, unchanged script, state the fallback aloud.
- Post-incident: log the fired level in the group chat, merge only the fix to main, delete `demo-*` branches except the kept dump record.

### 2.7 O1 acceptance checks (package level)

1. Every command and flag in the runbook was executed as written on a clean PG16; raw outputs saved (MASTER-PLAN:299).
2. The env var list matches 2.3 exactly; `rg` proves no secrets committed (16-DevOps:19).
3. A second team member outside the driver pair can follow RS6 serve order from a cold start to a green `db:verify` without asking questions.
4. L1-L5 each carry a rehearsal or table-top record with a measured time; L4 target about 5 minutes (16-DevOps:47).
5. The pre-defense checklist (16-DevOps:51) is copied verbatim as RS-A and each line is checkable (yes/no), not descriptive.
6. The runbook is re-verified at every gate G1-G4; a stale command statement is a defect (15-Testing:27 rule 7 analog: post-freeze change invalidates evidence).

### 2.8 O1 effort estimate (planning)

- RS drafting: 4h.
- Command verification on a clean PG16: 2h.
- Backup/restore + rollback drill records: 1.5h.
- Env var / secrets audit: 0.5h.
- Checklist + incident templates: 1h.
- Review (cross pair): 1h.
- Total: about 9h core, plus 0.5h inside each P6 rehearsal for the L5 network-off drill (17-Schedule:35 risk 8).

### 2.9 O1 dependencies and risks

- Depends on: B1 migrations/seeds/scripts existing for real command verification (MASTER-PLAN:146); the DORMCARE stub for RS13 live-switch rehearsal (MASTER-PLAN:147).
- Can draft fully against 16-DevOps/18-Merge before the scaffold exists; mark "unverified against scripts" until P2.
- Risks: runbook drift from scripts (mitigation: RS6 executed as written, never copy-pasted from memory); OneDrive/Windows locks (16-DevOps:43); Neon cold start (MASTER-PLAN:287 RK8).

---

## 3. O2 - User manual + demo guide

### 3.1 Package card

- Deliverable: `user-manual.md` in the future repo at `docs/05-ops/` (MASTER-PLAN:177).
- Must contain: landlord flows, demo script, seed reset, offline fixture, print statement (MASTER-PLAN:133).
- Source basis: 14-Frontend routes and UX rules, 06-Demo script and seeds, 16-DevOps commands.
- Phase: TOC + skeleton in P2; filled as the web builds in P4; finalized P5 delivery (MASTER-PLAN:133, 259).

### 3.2 Manual TOC (UM1-UM20)

UM1. About this manual.
- Audience (landlord/admin first, tenant second), version and date, how to report issues, where the demo guide lives.
- Source: MASTER-PLAN:133; roles from 01-PRD:9-13.

UM2. System overview in plain terms.
- The two-system ecosystem: RENTRACK financial + occupancy, DORMCARE condition + maintenance, REST integration; what the user does where.
- Source: Joint-Concept:19-26, 184; README:11.

UM3. Getting started and login.
- URL(s), public `/login` behavior, role redirect, rate limit (429 cooldown no-retry), session cookie notes; password minimum 8.
- Source: 14-Frontend:11, 17.

UM4. Roles and permissions.
- Landlord, admin, tenant; per-property scope server-side; tenant statements-only nav; frontend hiding is UX not security.
- Source: 14-Frontend:7, 11; 01-PRD:9-13.

UM5. Dashboard.
- Occupancy %, collection %, overdue, restricted, pending inbox; seed banner; reconcile warning (24h).
- Source: 14-Frontend:11 (route list) and data needs line 17.

UM6. Spaces: properties, units, rooms, beds.
- CRUD walkthrough; capacity rules (unit 1..12, room 1..6, bed AVAILABLE-only on create); RESTRICTED is inbox-only, disabled in CRUD with note; delete soft-blocked when active stays exist (409 + count).
- Source: 14-Frontend:11, 19-21.

UM7. Occupancy grid.
- Unit + room live counts (4/6-style), vacancy + RESTRICTED flags and tooltip, client-derived vacant display.
- Source: 14-Frontend:11; proof A4 01-PRD:51.

UM8. Tenancy: assign, transfer, close.
- Forms and fields; overlap/capacity/restriction errors inline with values preserved; transfer closes old row and opens new; close triggers move-out inspection by default (outbox row).
- Source: 14-Frontend:11, 19-21; 01-PRD:27.

UM9. Billing: charges and the run wizard.
- Scope + method setup, fixed-split validation, run with auto Idempotency-Key, double-click safe, zero-variance badge, A1 split 1100/1400/500.
- Source: 14-Frontend:11; 01-PRD:48.

UM10. Statements and the 5550 trace.
- Rule per line, 4000+500+600+200+250+0, verified charge as an individual line with evidence ref, immutability, print button.
- Source: 14-Frontend:11, 45; 01-PRD:49.

UM11. Payments.
- Multiple payments per bill, transaction reference unique, derived states (paid/partial/unpaid/overdue).
- Source: 14-Frontend:11, 25; 01-PRD:28.

UM12. History and CSV export.
- Occupancy/billing/payment append-only tabs, URL-synced filters, transferred-group highlight, CSV of filtered rows.
- Source: 14-Frontend:11, 25; 01-PRD:31.

UM13. DORMCARE inbox (integration operations for users).
- Outbox PENDING/SENT/ACKED, inbox APPLIED/DUPLICATE_IGNORED/STALE_REJECTED, eventId/seq/status, raw JSON toggle, admin reconcile trigger.
- Source: 14-Frontend:11; 18-Merge:13-19.

UM14. Audit log (admin).
- Cursor pagination, before/after diff, no edit affordances.
- Source: 14-Frontend:11; 01-PRD:10.

UM15. User management (admin).
- Roles, scope requirements, deactivate-not-delete, last-admin 409, one-time reset token.
- Source: 14-Frontend:11.

UM16. Demo guide: the two runs.
- Copy of the X2 demo script (section 5.3, 5.4): Run 1 unit 1205 grid + split + 5550; Run 2 sec13 units + move-out charge + restriction/clearance; say-aloud proof lines; timings.
- Source: 06-Demo:17-27; 17-Schedule:39.

UM17. Seed reset and environment operations.
- Reset-first: truncate + reseed + re-run billing per 11-Migrations:27; or snapshot restore; never hand-edit money (15-Testing:23 M-5); the exact commands from 16-DevOps:27.
- Source: 16-DevOps:27, 11-Migrations:21-27.

UM18. Offline fixture mode.
- Trigger (health fails twice or `?fixture=1`), banner, writes disabled, grids/statements render from fixture, replay-in-live note; fixture parity test.
- Source: 14-Frontend:39-41.

UM19. Printing a statement.
- `?print=1`, black-on-white 11pt, one statement per print, totals match screen, MISMATCH-do-not-print guard.
- Source: 14-Frontend:45.

UM20. Troubleshooting and glossary.
- Common: 401 -> login, 403 -> out of scope, 409 codes (OVERLAP/CAPACITY/RESTRICTED/SPACE_RESTRICTED), 429, offline mode; glossary of codes (U-1205, TEN-, CHG-, CYC-, eventId/seq).
- Source: 14-Frontend:33; 18-Merge:15.

Optional appendix: "What each role cannot do" one-pager for the panel (UX hiding vs server enforcement).

### 3.3 O2 acceptance checks

1. Coverage: every route in 14-Frontend:11 has a chapter or a named appendix; a checklist mapping routes -> UM chapters is saved.
2. Non-author walkthrough: one teammate who did not write it completes assign -> billing run -> statement -> payment -> transfer/close using the manual alone; path and elapsed time recorded (UAT style, MASTER-PLAN:125 T2).
3. Demo guide reproduces the rehearsed M-2/M-3 steps (15-Testing:23) and the spoken script lands 55-65s (17-Schedule:23).
4. Seed reset section, run verbatim on a scratch DB, returns the demo state; any manual touch is logged as a defect (15-Testing:23 M-5).
5. Offline fixture and print sections produce the A1/A2 numbers (1100/1400/500, 5550); fixture parity test passes (14-Frontend:39-41).
6. No secrets, no real URLs to private hosts, no internal HMAC details beyond what the UI shows; review against 16-DevOps:19.
7. Screenshots are from the frozen demo commit, not earlier builds; each figure has a caption with the commit hash or tag.

### 3.4 O2 effort estimate (planning)

- UM1-UM15 drafting (landlord flows): 6h.
- Screenshots + verification against the built UI: 2h.
- UM16 demo guide (shared with X2 script): 2h.
- UM17-UM20 reset/offline/print/troubleshooting: 1.5h.
- Cross-check walkthrough + fixes: 2h.
- Total: about 13.5h, spread P2-P5; final freeze pass 1h at G4.

### 3.5 O2 dependencies and risks

- Depends on B1/B2 UI being real; screenshots cannot be produced before P4.
- Risk: UI text drift between manual and app; mitigation: final pass taken from the frozen demo commit (15-Testing:27 exit rule 7).
- Risk: the manual claims behavior the server rejects (e.g. restricted-space editing); mitigation: every claim cites a route or acceptance query, and the walkthrough probes 409 paths.

---

## 4. X1 - Oct 3 re-presentation deck v2

### 4.1 Package card

- Deliverable: deck v2 + committed export under `docs/06-presentations/2026-10-03-representation/` (MASTER-PLAN:178).
- Timing: assembled Sat morning with Group 5; dedupe, stage-naming fix, entity optimization, damage flow, repo link (MASTER-PLAN:235); present in the Sat window 4:30-6:00 PM or 6:00-9:00 PM (MASTER-PLAN:18, DBMS-MEMORY:13).
- Inputs required by Fri evening: ERD v1 merged draft + merge log first pass, damage integration flow v1 (MASTER-PLAN:234), repo skeleton with README + docs skeleton (MASTER-PLAN:234).
- Honesty rule: docs shown as skeleton, "in progress" where true; no fabricated entity counts; the count is script-derived, never eyeballed (MASTER-PLAN:199, 234).
- Slide count below is a proposal (no source fixes a slide count for X1; not found).

### 4.2 Slide-by-slide outline (proposal, 15 slides)

X1-S1. Title.
- Merged project working name (pending D2/rename, MASTER-PLAN:49), Group 4 + Group 5 members (README:9-10), date Oct 3, 2026, course block.
- Acceptance: all 8 names spelled as README:9-10.

X1-S2. What happened since Sep 26 / agenda.
- Acceptance at the Sep 26 meeting, merge allowed; new deliverables: combined ERD optimization, repo setup, re-presentation (README:3; MASTER-PLAN:15-18).
- Acceptance: three bullets match README:3.

X1-S3. The ecosystem on one slide.
- RENTRACK (financial, occupancy) + DORMCARE (condition, damage, maintenance), two apps, two databases, REST only, scalar refs (Joint-Concept:19-26, 184; MASTER-PLAN:31).
- Acceptance: one diagram; the "no shared DB" line is explicit (18-Merge:31).

X1-S4. Entity optimization story, part 1: the brief and the method.
- The request: merge RENTRACK's 16 entities down; no target count was given (KANBAN:590; MASTER-PLAN:23).
- Method: candidates evaluated with the merge log; no merge justified only by the target count; every relationship's cardinality and participation must survive; requirement trace per merged entity; infra tables excluded from the graded ERD but present in the DDL (MASTER-PLAN:199, 38; D4 at MASTER-PLAN:51).
- Acceptance: states the process, not a number; if a count is shown it is labeled "current draft, script-derived".

X1-S5. Entity optimization story, part 2: before -> after map.
- Before: RENTRACK 16 graded entities + infra listed separately (MASTER-PLAN:38); DORMCARE 14 entities per their slide 11 (MASTER-PLAN:39; G5-Proposal:154-169).
- After: filled from the Friday merge log; if not final, show the evaluated candidate list (deposit/settlement, rate, utility charge/allocation rule/allocation, billing cycle, occupancy history, property level) and say "decided at G1" (MASTER-PLAN:51 D4).
- Acceptance: numbers on the slide match the committed merge log output; no orphan entities (MASTER-PLAN:296).

X1-S6. Merge log highlights (2-3 rows).
- One row per chosen merge: from -> to, technique, reason, requirements preserved, keys/cardinalities preserved, risk, decided by/date, verification (MASTER-PLAN:199).
- Acceptance: each row cites its merge log line; rows chosen from the actual log, not invented; if the log is thin Friday, show only what exists.

X1-S7. Combined ERD v1.
- Chen conceptual for class + crow's foot logical matching the DDL as two views of the same model; never mixed notation; title, date, legend, source link (MASTER-PLAN:197).
- Acceptance: renders as committed SVG; every entity on the slide appears in the data dictionary plan; legend present.

X1-S8. DORMCARE content, deduped: Damage Classification (one slide only).
- Keep exactly one Damage Classification table with the four rows: Normal Wear, Existing Damage, Tenant-Caused Damage, Undetermined (G5-Proposal:79-84).
- The submitted deck has this table twice, slides 6 and 7, identical; README:38-40 records the defect; DBMS-MEMORY:21 flags dedupe for any v2; MASTER-PLAN:139 requires "deduped DORMCARE content".
- Fix: v2 contains the table once; the freed slot may carry the damage-integration flow slide, or is dropped (editorial choice, not a source requirement).
- Acceptance: exactly one occurrence of the classification table in the deck source; no other slide duplicates it.

X1-S9. DORMCARE workflow stage naming fix.
- Correct chain: REPORTED -> VERIFIED -> FOR REPAIR -> REPAIRED -> CLOSED (Joint-Concept:139).
- The submitted deck labels the first stage "(DORMCARE)" (G5-Proposal:58) with a note acknowledging the wording (G5-Proposal:65); MASTER-PLAN:34 lists this as a known defect to fix in merged docs.
- Acceptance: the rendered chain uses REPORTED; "(DORMCARE)" as a stage label appears nowhere.

X1-S10. Pre-move-in damage integration flow (the core new content).
- Move-in: condition checklist by room/space and assigned assets, optional photos, creates the baseline (G5-Proposal:109-113; Joint-Concept:160-164).
- Linkage: baseline captured on the asset/space at tenancy start, linked to the tenancy reference; RENTRACK stores the tenancy; the integration carries baseline references so move-out comparison and verified charges exclude pre-existing damage (MASTER-PLAN:52 D5 recommendation).
- Move-out: RENTRACK sends the inspection request, DORMCARE compares baseline vs final, landlord verifies, verified charge returns and lands on the final statement (Joint-Concept:188-192; 18-Merge:13-15).
- Restriction/clearance: unresolved issue -> restriction blocks re-assignment (409), clearance restores AVAILABLE (201) (Joint-Concept:194-200; 01-PRD:52 A5).
- Open item to surface honestly: the phrase "into DORMCARE's contract" is ambiguous; two readings (tenancy-object baseline vs integration contract), decide at Oct 3 (MASTER-PLAN:24, 306 OQ-B).
- Acceptance: one flow diagram, numbered steps; baseline -> comparison -> charge -> restriction/clearance path visible; the D5/D6 ask is on the slide.

X1-S11. Integration mechanics in one slide (story level).
- Four events: inspection.requested out; charge.verified, space.restricted, space.cleared in (18-Merge:19); HMAC-SHA256 timestamp.nonce.rawBody, 5-minute skew, per-service secret; eventId dedup, monotonic seq per spaceRef, stale 409; one tx + audit per ingest (18-Merge:17).
- Acceptance: the four event names and three lines (HMAC, dedup, stale) are on the slide; no deeper internals.

X1-S12. Repo link and what is inside.
- URL: pending D2 name/owner (MASTER-PLAN:49); repo created Fri evening per Phase 0 (MASTER-PLAN:234); foundation files R1-R3 and the docs skeleton (MASTER-PLAN:67-69, 163-189).
- Carry: live URL + QR if pushed; otherwise the exact planned path + creation status stated aloud; the dbms-repo card says "set up the repo now" (KANBAN:596-598).
- Private repo caveat: prof access is optional and gated (D7, MASTER-PLAN:54; OQ-E, MASTER-PLAN:309); if no invite is sent, carry screenshots of README, templates, and the docs tree.
- Acceptance: the URL opens on the presentation machine while logged in; a screenshot pack exists for logged-out/prof viewing.

X1-S13. Documentation baseline.
- The docs tree: 00-pm, 01-requirements, 02-data, 03-architecture, 04-qa, 05-ops, 06-presentations, decisions, contracts, plus rentrack/, dormcare/, scripts/ (MASTER-PLAN:163-183).
- What exists now (v0.5 skeleton: README, foundation files, charter/PRD draft, ERD v1, damage flow v1) versus what lands in P1-P5; the 18 RENTRACK docs remain source material and are not repo artifacts (MASTER-PLAN:187, 234).
- Acceptance: every tree item labeled "present today" or "planned"; no claim that unwritten docs exist.

X1-S14. Roadmap and the ask.
- Phases P1-P5 and gates G1-G5 in one timeline (MASTER-PLAN:238-261); today's asks to the prof: confirmed deadline and rubric (D6, MASTER-PLAN:53), the "contract" reading (D5/OQ-B, MASTER-PLAN:24, 306), whether repo access or a PDF walkthrough is preferred (OQ-E, MASTER-PLAN:309).
- Acceptance: the three asks appear as questions, not claims.

X1-S15. Closing.
- Thank you, contact, repo link repeated; next touchpoint after G1.
- Acceptance: none beyond consistency.

### 4.3 DORMCARE dedupe fix - exact instruction

- Defect, verified: `G5-Proposal` slides 6 and 7 are identical "Damage Classification" tables (G5-Proposal:75-101); README:38-40 confirms the duplication is in the submitted deck and says to dedupe if a v2 deck is pushed; DBMS-MEMORY:21 repeats it.
- Fix: X1 carries the four-row table exactly once (Normal Wear / Existing Damage / Tenant-Caused Damage / Undetermined, G5-Proposal:79-84). Do not alter the row wording in v2 beyond formatting; the submitted record stays untouched.
- Companion fix in the same pass: stage naming "(DORMCARE)" -> "REPORTED" (4.2 X1-S9; MASTER-PLAN:34; Joint-Concept:139).
- Verification command/probe: count occurrences of the table heading in the v2 deck source and PDF; expected exactly 1; count occurrences of the literal "(DORMCARE) -->" in the workflow slide; expected 0.

### 4.4 X1 acceptance checks (package level)

1. All five required items are present: entity optimization story + merge log highlights, deduped DORMCARE content, damage-integration flow, repo link, doc baseline (MASTER-PLAN:139, 236; ledger in section 1).
2. Dedupe verification: exactly one Damage Classification table; zero "(DORMCARE)" stage labels (4.3 probe).
3. Entity numbers: on-slide counts equal the merge log's script-derived count; if not final, the slide says so (MASTER-PLAN:199).
4. Damage flow: baseline -> comparison -> verified charge -> restriction/clearance reads in order and matches Joint-Concept:188-200 + the D5 wording (MASTER-PLAN:52).
5. Repo: URL probed live; screenshot pack present; invite state respects D7 (no invite sent without Carl's go, MASTER-PLAN:271).
6. Doc baseline: tree matches MASTER-PLAN:164-183; presence labels honest.
7. Export: PDF exists in the presentation folder and on USB; rehearsal timing fits the class window (MASTER-PLAN:18).
8. Meta: no em dashes, no emoji, hyphens only (MASTER-PLAN:219).

### 4.5 X1 effort estimate and schedule fit

- Fri evening inputs (owned by the ERD/damage-flow WPs, not this one): ERD v1 + merge log, damage flow v1, repo skeleton (MASTER-PLAN:234).
- Sat morning: deck assembly with Group 5, 2h; Group 5 content merge + dedupe/stage fixes, 1h; rehearsal + PDF export + checklist, 1h. Total 4h.
- If the ERD v1 slips: do not fabricate; present method + candidates + "count pending script" (MASTER-PLAN:234 honesty rule) and keep S5-S7 honest.

---

## 5. X2 - Final defense deck + demo script

### 5.1 Package card

- Deliverable: final deck + demo script under `docs/06-presentations/final-defense/` (MASTER-PLAN:178), plus the spoken 60-second script (17-Schedule:39).
- Must contain: architecture, ERD, normalization, live demo runs 1+2, Q&A prep including the Module 7 distributed tie-in (MASTER-PLAN:140).
- Timing: deck solid by G4 demo freeze (17-Schedule:23); finalize in P5 delivery week (MASTER-PLAN:259).
- Slide count below is a proposal (no source fixes a count; not found).

### 5.2 Deck outline (proposal, 22 slides)

X2-S1. Title: merged ecosystem, both groups, course, date.
X2-S2. Problem and setting, condensed (Joint-Concept:15-19).
X2-S3. Two-system ecosystem and user roles (Joint-Concept:19-26; 01-PRD:9-13).
X2-S4. Architecture: C4 context + container diagrams, local vs Neon deployment (MASTER-PLAN:116 A1; 16-DevOps:11).
X2-S5. Data model: combined ERD (conceptual + logical views), entity count, merge log summary (MASTER-PLAN:197-199).
X2-S6. Normalization: FD set, candidate keys, 3NF/BCNF walkthrough per cluster, denormalization entries with revisit triggers (MASTER-PLAN:205-207).
X2-S7. Constraints and index plan: EXCLUDE gist on bed stay, UQ guards (cycle/tenancy/item, charge/tenancy, payment txn-ref), one-level tenancy CHECK (11-Migrations:13-17; MASTER-PLAN:97 D4).
X2-S8. Billing math: integer centavos, Largest Remainder, tiebreak tenancy_id ASC; 1205 and 5550 proofs (01-PRD:48-49; 17-Schedule:43 item 2).
X2-S9. Integration contract: four events, HMAC canonical string, idempotency, seq/stale, reconcile (18-Merge:13-19, 35).
X2-S10. Pre-move-in damage integration flow (reuse X1-S10; Joint-Concept:158-200).
X2-S11. Security and privacy: sessions + argon2id, RBAC per-property predicate, OWASP checklist, STRIDE-lite, RA 10173 notes (MASTER-PLAN:118 A3; 13 via 17-Schedule:43 item 8).
X2-S12. QA and evidence: test plan results, UAT scripts, acceptance query outputs Q1-Q6 with captured raw output (MASTER-PLAN:124-126; 15-Testing:19).
X2-S13. Demo intro and house rules: offline fallback exists, worker state, what the audience will see (16-DevOps:31; 14-Frontend:39-41).
X2-S14. Demo Run 1 banner (unit 1205).
X2-S15. Demo Run 2 banner (sec13 + move-out).
X2-S16. Distributed systems mapping: the IM Module 7 tie-in, condensed (section 5.6 Q11-Q13).
X2-S17. Limitations and non-goals: the section 11 fence (Joint-Concept:263-270; 01-PRD:42-44).
X2-S18. Roadmap and future enhancements (Joint-Concept:254-261; MASTER-PLAN:155).
X2-S19. Lessons learned and what changed after Oct 3 (pending the Oct 3 session).
X2-S20. Team roles and contributions one-liner (17-Schedule:27 ownership).
X2-S21. Thank you.
X2-S22. Q&A backup slides: 1205 trace expanded, event catalog table, rollback L1-L5, entity merge log detail (as reserve slides).

### 5.3 Demo Run 1 - unit 1205 grid + billing split + statement 5550

Seed: `seed_unit1205` (06-Demo:17; 11-Migrations:23). Expected numbers are fixed.

Step D1.1: Open the occupancy grid.
- Show unit + room counts, master vacancy moment (4/6-style) with the room-level view.
- Source: 06-Demo:17, 30; 14-Frontend:11 A4 proof.
- Caveat (internal): the illustrative 4/6 master-vacancy display cannot coexist with the six-occupant billing snapshot; order the moment (vacancy shown on the pre-assignment moment or another unit) and assert Q1a at 6 immediately before billing (11-Migrations:33; 15-Testing:23 M-6).
- Say aloud: occupancy is shown at unit and room level, capacity enforced at commit.

Step D1.2: Run the billing cycle.
- Billing run wizard: select cycle CYC-2026-09, charges present, run with the auto Idempotency-Key (14-Frontend:11, 17).
- Show: split result for unit 1205 - master 1100, Bed2 1400, Bed3 500 (01-PRD:48; 18-Merge:7).
- Say aloud: every statement line derives from a stored rule (06-Demo:23).

Step D1.3: Open statement for TEN-1205-01.
- Show the 5550 trace: 4000 + 500 + 600 + 200 + 250 + 0 = 5550 with rule per line, expandable (01-PRD:49; 14-Frontend:11; 17-Schedule:43 item 6).
- Say aloud: rule + params per allocation row; money in integer centavos.

Step D1.4: Run the cycle a second time.
- Show zero dupes: newly inserted rows 0, DUPLICATE_IGNORED, counts unchanged (01-PRD:50 A3; 15-Testing:11 U-DUP-1).
- Say aloud: same key returns the original result; unique constraints are the guard.

Timing: Run 1 is part of the two-rehearsal rule; the combined demo must land under 10 minutes, and the 60-second script at 55-65s (17-Schedule:23).

### 5.4 Demo Run 2 - sec13 units + move-out verified charge + restriction/clearance

Seed: `seed_demo_sec13` (06-Demo:19; 11-Migrations:25). Pre-stage both DORMCARE events so the demo never stalls (18-Merge:23).

Step D2.1: Show the four remaining units and run one cycle.
- U-STU-SOLO, U-STU-SHRD, U-2BR-05, U-2BR-06; common + room AC charges; one mid-cycle move-in proves occupancy-day vs equal (06-Demo:19; 11-Migrations:25).
- Say aloud: occupancy-day weights days-present/total-days; denominator is actives only (17-Schedule:43 item 5).

Step D2.2: Close a tenancy (move-out).
- Use the tenancy close flow with "trigger inspection" on; show the outbox row (inspection request) in the inbox page (01-PRD:52 A5; 14-Frontend:11, 53).
- Say aloud: RENTRACK sends inspection.requested; the peer returns charge.verified.

Step D2.3: Verified charge lands on the final statement.
- Show the individual line with evidence ref on the final statement of the moving-out tenant; exactly one item; audit row exists (18-Merge:15; 15-Testing:15 API-MO-2, 19 Q6).
- Pre-staged stub example: one verified charge, e.g. TEN-1205-03 75000c missing asset (18-Merge:23); the exact charge identity is a seed decision to lock, not a source mandate.

Step D2.4: Restriction blocks, clearance restores.
- Attempt assignment into the restricted space -> 409 SPACE_RESTRICTED (01-PRD:52 A5; 15-Testing:15 API-RES-1).
- Then clearance -> 201 AVAILABLE; assignment succeeds (API-RES-2).
- Say aloud: restriction 409, clearance 201 (06-Demo:25).

Step D2.5: History shows the move.
- Moved tenant returns 2+ rows ordered by move_in; exactly one open row (06-Demo:31, 33; 15-Testing:19 Q4).
- Say aloud: append-only history, close-never-in-place.

Step D2.6: One live retry line (worker running only here).
- Fire one outbox retry to show 200 original on replay, stale seq 409 (16-DevOps:31).
- Say aloud: double run zero dupes, stale 409, retry 200 original.

### 5.5 Say-aloud proof lines (06-Demo:23-27)

1. Every statement line derives from a stored rule.
2. Double run yields zero dupes.
3. Restriction blocks booking (409), clearance restores (201).
4. History preserved after transfer (2+ rows for the moved tenant).

### 5.6 Q&A prep list (14 items; Module 7 tie-in at Q11-Q13)

Q1-Q10 are the existing ten from 17-Schedule:43, with the answer spine and source pointer:

1. Why not one shared DB? Spine: independent defensibility, REST only, scalar refs, frozen /v1 types; shared DB couples failure and grading (17-Schedule:43 item 1; Joint-Concept:184; 18-Merge:31).
2. Do allocations sum exactly? Spine: integer centavos, Largest Remainder, tiebreak id ASC, NUMERIC(12,2); zero-variance same tx or ROLLBACK; 120500c/6 = two 20084c + four 20083c (17-Schedule:43 item 2; 15-Testing:11 U-REM-2).
3. Double-run safety? Spine: UQ(cycle,tenancy,item) + Idempotency-Key; retry returns original; A3 counts rows (17-Schedule:43 item 3; 15-Testing:11 U-DUP-1).
4. Capacity and double-booking? Spine: live count vs capacity; EXCLUDE gist bed+stay; A4 probes both (17-Schedule:43 item 4; 11-Migrations:15).
5. Mid-cycle move-ins? Spine: occupancy-day weights days present over total days, actives-only denominator, vacant/restricted bill nothing (17-Schedule:43 item 5; 15-Testing:11 U-MID-1, U-VAC-1).
6. Walk the 5550? Spine: 4000 + 500 (3000/6) + 600 (2400/4) + 200 + 250 + 0, rule + params per row (17-Schedule:43 item 6; 01-PRD:49).
7. Trust a DORMCARE event? Spine: HMAC ts.nonce.body, 5-minute skew, per-service secret, event_id dedup, seq monotonic per space, stale 409, one tx + audit, reconcile poll (17-Schedule:43 item 7; 18-Merge:17, 35).
8. Who sees what? Spine: sessions + argon2id; per-property predicate in tx; tenants own statement only; login + ingest rate limits (17-Schedule:43 item 8; 01-PRD:33).
9. What if Bun fails on defense day? Spine: Web-Standards-only lock, no bun:* imports, Node 22 verified P6, SQL-file migrations, full offline path (17-Schedule:43 item 9; 16-DevOps:23).
10. What did you deliberately leave out? Spine: marketplace, IoT, auto legal fault, fairness claims, AI, replacing condo admin; Supabase/RLS, Rust, StyleX only if decisions reopen (17-Schedule:43 item 10; Joint-Concept:263-270).

Q11. "Is this a distributed database? Where is the distribution?" (IM Module 7 tie-in)
- Answer spine: Module 7 defines a distributed database as data stored across multiple physical locations, able to work as a unified system (IM7:6). Our data lives in two separate PostgreSQL databases on separate hosts: RENTRACK owns rental/occupancy/billing; DORMCARE owns condition/damage/maintenance; integration is REST with scalar references and no shared tables (Joint-Concept:184; 18-Merge:31). So the data is distributed across two autonomous nodes and unified at the application level, but this is not a distributed DBMS: there is no fragmentation of a single schema (contrast IM7:38), no physical table replication (contrast the replication concept at IM7:54), and no global transaction manager or distributed query planner (contrast objectives IM7:12-17). Each node runs local ACID transactions (billing run, payment FOR UPDATE, per-ingest tx; 01-PRD:37; 15-Testing:7) and cross-system consistency is event-driven.
- If pressed on Spanner (IM7:25-27): Spanner delivers global consistency with synchronized time and a global transaction layer; putting that in scope would be far beyond a student prototype and would couple the two grades; our trade is explicit - choose independence and partition tolerance per node, then converge.

Q12. "How do you handle concurrency and failure across the two systems?" (Module 7 tie-in)
- Answer spine: inside each system, real ACID semantics: billing one transaction with ROLLBACK on variance, payments SELECT FOR UPDATE, each ingest one tx + audit (15-Testing:7; 01-PRD:37). Across systems, no 2PC: at-least-once delivery plus idempotent apply; inbox event_id primary key is the dedup proof; replay returns 200 DUPLICATE_IGNORED; older seq or occurredAt returns 409 STALE_REJECTED; monotonic seq per spaceRef; outbox with exponential backoff 5s to 4h plus jitter, dead-letter on exhaust; reconcile nightly and pre-assignment to catch missed webhooks (18-Merge:17, 35; 16-DevOps:31). That is eventual consistency between the nodes, with each node's local state always consistent.
- Map to curriculum: this is Module 7's "concurrency control and transaction management" (IM7:14-15) plus the locking example (IM7:44), implemented with optimistic dedup and ordering rather than distributed locks.

Q13. "Module 7 also covers fragmentation, replication, and distributed query processing. Which of those did you use?"
- Answer spine: functional decomposition, which is a vertical split at the domain level (one node per bounded context), not a fragmentation of one schema (contrast horizontal/vertical fragmentation, IM7:38); replication is logical: each system publishes only the facts the peer needs via events, while remaining the authority for its own data (Joint-Concept:184); queries stay local, so there is no distributed query processing or cross-system join (contrast IM7:16; 18-Merge:31). Security and reliability objectives (IM7:17) are covered by HMAC service auth, replay protection, audit logging, rate limits, retries, and reconciliation (18-Merge:17; 17-Schedule:43 item 7).

Q14. Two follow-up asks that will recur (prepare both):
- "Whose baseline is the pre-move-in damage?" Spine per D5: DORMCARE captures the move-in baseline on the asset/space at tenancy start, linked to the tenancy reference; RENTRACK stores the tenancy; the integration carries baseline references so pre-existing damage is excluded from verified charges; confirm with the prof (MASTER-PLAN:52, 24).
- "When is the final deadline and what is the rubric?" Spine: not on file; D6/OQ-A; we will map deliverables to the confirmed rubric immediately (MASTER-PLAN:25, 53, 305). If the prof confirms Module 2 (ER 20 / schema 15 / SQL 15 / docs 10) and Module 8 (use case diagram), show the mapping (MASTER-PLAN:53).

Drill method (17-Schedule:43): answer cold from the doc once, then closed-book twice, rotating the fielder per question; final gate is the full-team P6 rehearsal with each member answering a module they did not own (17-Schedule:27).

### 5.7 X2 acceptance checks

1. Deck covers every must-contain item (MASTER-PLAN:140): architecture, ERD, normalization, live demo runs 1+2, Q&A prep with the Module 7 tie-in.
2. A1-A6 all green on the frozen demo commit at G4, with named evidence per 15-Testing:27 exit criteria.
3. Two consecutive full rehearsals (Run 1 + Run 2) with no manual DB fixes; combined under 10 minutes (17-Schedule:23; 15-Testing:23 M-7).
4. The 60-second spoken script lands 55-65s (17-Schedule:23, 39).
5. Q&A drill completed: cold once, closed-book twice, rotating fielder; everyone owns at least one non-owned module (17-Schedule:43, 27).
6. Offline path demonstrated: network-off rehearsal or L5 walkthrough recorded (17-Schedule:35 risk 8; 16-DevOps:47).
7. Backup artifacts on hand: pre-defense dump within 1h, prior dist copies, seeded local fallback (16-DevOps:35, 47, 51).
8. Deck export PDF + USB + emailed copy; backup clicker/laptop plan.

### 5.8 X2 effort estimate (planning)

- Deck build (22 slides, evidence insertion): 6h.
- Demo script writing (runs 1+2 + say-aloud lines + timings): 2h.
- Rehearsals: 2 x 1.5h.
- Q&A drills: 2h.
- Freeze verification + evidence pack assembly: 1h.
- Export/fallback assets (PDF, USB, screenshots): 1h.
- Total: about 15-16h, spread P4-P5, shared with O2 UM16.

### 5.9 X2 dependencies and risks

- Depends on O1 (runbook commands, rollback), O2 (demo guide), B1-B3 (working apps), G4 freeze (17-Schedule:23).
- Risks: S1/S2 bugs open late (mitigation: freeze discipline, 15-Testing:25, 27); demo seed drift (mitigation: reset-first, M-5); venue network (mitigation: offline first, printed run sheet, hotspot, 17-Schedule:35 risk 8); worker/retry flakiness (mitigation: worker stopped except the one retry line, 16-DevOps:31).

---

## 6. Presentation-day checklist (shared; X1 and X2 variants noted)

T-1 day:
1. Freeze the deck/script commit; tag or record the hash.
2. Export PDF; copy to laptop, USB, and email to self (X1 and X2).
3. X2 only: rebuild dist; migrate clean DB; load both seeds; pg_dump snapshot + rehearse reset once; sync HMAC clocks; offline fixture loads with network off; zero open S1/S2 (15-Testing:23 M-1).
4. Print the one-page run sheet (17-Schedule:35 risk 8).
5. Charge laptop(s), pack charger and projector adapter; confirm the class room.
6. X1 only: screenshot pack of repo (README, templates, docs tree) in case the prof cannot open the private repo (MASTER-PLAN:54, 309); confirm invite policy with Carl; no invite sends without his go (MASTER-PLAN:271).
7. Capture any pre-class prof communication in writing; do not rely on memory (evidence gap lesson, MASTER-PLAN:22).

T-60 minutes:
1. Venue network check; hotspot fallback ready.
2. Ports free: 5432, 3000, 4173 (16-DevOps:43).
3. X2 only: dump within 1h, restore-tested; worker drained to zero then stopped; rollback copies present (prior dists, dump, seeded local fallback) (16-DevOps:35, 47, 51).
4. Open the first demo screen and dry-click the first step; close debug tools; projector resolution check; browser zoom set.
5. Assign roles: driver, narrator, timekeeper, Q&A fielder (17-Schedule:27, 43).

T-5 minutes:
1. Warm-compute rule: GET /v1/health + one occupancy read on the demo branch, under 500ms, then the 60s ping loop (16-DevOps:39).
2. Re-state the fallback line and who calls it.

During:
1. Say-aloud proof lines on cue (06-Demo:23-27).
2. Do not debug live; if a step fails, announce and drop to the next rollback level or L5 (16-DevOps:47).
3. Timekeeper enforces the 55-65s 60-second script and the under-10-minute demo (17-Schedule:23).
4. X1 only: the three asks (deadline/rubric, contract reading, repo access) are asked before closing (MASTER-PLAN:305-309).

After:
1. Capture the prof's feedback in writing the same session; log it to DBMS JOURNAL and MEMORY; this is the fix for the missing Sep 26 transcript (MASTER-PLAN:22).
2. X2 only: keep the defense-day dump until grades post; delete demo branches within 24h; merge only the fix to main via PR (16-DevOps:35, 15).
3. Log any fired rollback level in the group chat.

---

## 7. Effort and critical path summary

| WP | Estimate | Hard dependency | Gate |
|---|---|---|---|
| O1 | 9h core + drill time | B1 scripts, B3 stub | G1 drafted, G4 exercised |
| O2 | 13.5h | B1/B2 UI, X2 script | G4 frozen, G5 delivered |
| X1 | 4h Sat block | Fri ERD v1 + merge log, D7 flow, repo skeleton | G0 re-presentation |
| X2 | 15-16h | O1, O2, B1-B3, G4 freeze | G5 submission |

Critical path for Oct 3: Fri evening ERD v1 + merge log + damage flow v1 + repo skeleton -> Sat morning deck v2 -> rehearsal + export -> present. Everything else in this file serves P1-P5.

---

## 8. Open items and decisions this WP depends on

- D2/D3/D7 repo name, location, visibility, invites: repo link slide and screenshots depend on these (MASTER-PLAN:49-54).
- D5 "pre-move-in damages into DORMCARE's contract": the damage-flow slide presents the recommended reading and the question (MASTER-PLAN:24, 52).
- D6 deadline and rubric: affects X2 timing and the deliverable mapping (MASTER-PLAN:53, 261).
- OQ1-OQ8 in `09-Data-Dictionary.md`: may surface in Q&A; the merge team owns them in Phase 1 (MASTER-PLAN:311).
- DORMCARE-side merged planning docs do not exist yet; X1 uses their submitted deck + joint concept only (MASTER-PLAN:288, 310).

---

## 9. Not-found register

- No exact X1 or X2 slide count, template, or visual theme on file; outlines here are proposals.
- No calendar deadline or final rubric on file; D6/OQ-A pending (MASTER-PLAN:25, 261, 305).
- The KANBAN card for Oct 3 does not itself mention repo link or doc baseline; these are mandated by MASTER-PLAN:139, 236 (see section 1).
- No user manual or runbook draft exists anywhere in `DBMS/`; no prior version to diff against.
- No raw transcript, recording, or note of the Sep 26 session; its feedback is Carl's recap only (MASTER-PLAN:22).
- No DORMCARE-side build/test/ops docs; their material is the 14-slide proposal only (README:35; MASTER-PLAN:288).
- No source states an entity reduction target count; the process is the requirement (MASTER-PLAN:23, 51).
- The blueprint directory `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/` was empty when this was written (no sibling WP files); the master plan sits one level up at `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md`, so cross-WP naming may need a reconciliation pass.
