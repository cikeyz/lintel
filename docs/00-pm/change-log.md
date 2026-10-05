# Change Log - Lintel

Status: starter, 2026-10-03. Owner: Carl (PM administers; both subgroups submit requests). The log becomes mandatory at the G1 scope freeze; pre-freeze decisions can be recorded now.
Source: `docs/reference/planning-snapshot/blueprint/03-wp-pm-foundation.md` section 10; swap rule from `docs/reference/planning-snapshot/DBMS-MERGED-PROJECT-MASTER-PLAN.md:79`.

Purpose: the single record of scope, baseline, and schedule changes. One row per change, written before the baseline edit lands. Nothing changes quietly.

Rules:
- One row anyway: every change gets a row, even when it looks small, obvious, or already agreed. No baseline edit without an entry; a change with no row is out of process.
- Nothing enters scope without a swap: new scope swaps out equal work, and the MoSCoW Must ceiling and the Won't list stay intact.
- Rows are append-only: a closed row is never edited; a correction is a new row that supersedes it.

| Date | Item | Type | Impact | Decision | Owner |
|---|---|---|---|---|---|
| 2026-10-03 | Phase 1 core docs PR: PRD, use cases, RTM, data dictionary, normalization, constraints index (commit `fb0db09`, 13 files, branch `feat/phase-1-core-docs`) | Baseline | Adds the Phase 1 requirements and data baseline; every item stays `[CANDIDATE]` until the G1 freeze | pending review | Carl |
| 2026-10-03 | Presentation moved: the Oct 3 showing rescheduled to Sat Oct 10, 4:30 PM | Schedule | Deck assembly, the G0 gate, and presentation status lines move to the Oct 10 showing | rescheduled | Carl |
