---
name: dbms-activity
description: Use when starting, drafting, reviewing, or submitting a CMPE 401 DBMS activity. Versioned iteration protocol (direct verify, Pass 1 parallel multi-agent critique, Pass 2 consolidation, Pass 3 final check), BOHS naming and submission chain, activity types from essay to coding/SQL. For course content see dbms-knowledge.
---

# DBMS Activity (CMPE 401)

> Note: if this skill did not auto-load (some harnesses skip nested skills), read it and the sibling `dbms-knowledge` skill manually before working in DBMS; `DBMS/AGENTS.md` carries the same context.

The activity lifecycle for **Database Management Systems** under Engr. Florinda Hortal Oquindo. Same discipline that produced a flat 1.0 in her BOHS course. Follow the steps in order.

## Lifecycle

1. **Confirm the task**: lesson/activity number, activity type, due context. Ask Carl if unclear.
2. **Scaffold** `Activities/Activity-{NN:02d}-{Type}/`. The brief header goes into the working MD.
3. **Produce v1**: the first complete output in the working MD, IM-first per `dbms-knowledge`.
4. **Direct verification** of v1: check against the actual activity instructions, sourcing rules, and any citation requirement. Fixes become v2.
5. **Pass 1: parallel critique and iteration** (below). Each round writes a NEW version; never overwrite.
6. **Pass 2: consolidation** into the canonical working MD.
7. **Pass 3: final check** on the consolidated output.
8. **Notify Carl** for review. No conversions or submissions unless he asks.

## Versioning: never overwrite

- Versions live in `_archives/versions/v{N}.md`, full standalone copies including the brief header.
- `_archives/VERSION-LOG.md` tracks every version: number, score, key changes, stop signals.
- Older versions are never mutated. Each iteration writes a new file.
- The canonical working MD `Activity-{NN:02d}-{Type}.md` receives the consolidated final (Pass 2 result) plus a `## Review Log` section.

## Pass 1: parallel critique and iteration

1. **Spawn critics in parallel**, all at once, pointed at the current version with absolute `file:///` paths:
   - **Hermes subagents** (`delegate_task`): strict-professor POV (Oquindo grading), domain-expert POV (DB accuracy), writing-quality POV (human-sounding, no AI slop), citation-checker POV. Add code-reviewer POV for coding activities, visual/structure POV for slides.
   - **External agents** via the `antigravity-cli` skill: `agy -p '<critique prompt>' --model <slug>` with the file URL, explicitly requesting parallel subagents and re-verification of every claimed finding (verified practice: name file groups, demand re-verify, absolute paths only; see `external-reviewer-loop` skill).
   - **Any other harness CLI** available (codex, claude-code, opencode) as additional breadth.
2. **Collect findings**, integrate fixes into a NEW version file `v{N+1}`, and re-run critics on that version. Keep versions separate.
3. **Stop condition**: every critic scores the version 95-99% (or 100% = "best") on the rubric, OR all subagents and agents agree the work is done. Below that, keep iterating.
4. Record each version's scores and the stop signal in `VERSION-LOG.md`.

## Pass 2: consolidation

1. **Spawn subagents** to review ALL versions side by side: pick the best iteration, and list the strengths and weaknesses of each.
2. **Consolidate** into the final output in the canonical working MD, merging best elements across versions when the reviewers justify it.
3. Log the consolidation rationale in the `## Review Log` section.

## Pass 3: final check

1. One final verification pass on the consolidated output: every fact accurate, every link and citation present and correct, output inline with the actual activity instructions (re-read the instruction text, not from memory).
2. If findings appear: fix into `v{N+1}`, re-run Pass 2 consolidation, and re-run this check once. Then notify Carl.

## Activity types vary (BOHS lesson: not only essays)

| Type | Shape | Points of view | Artifacts |
|------|-------|----------------|-----------|
| Essay | Structured prose with citations | professor, domain, writing, citation | md; docx/PDF on request |
| Objective (T/F, ID, enumeration) | Answers + verbatim justification | professor, domain | md with item-level IM quotes |
| Slides / presentation | Outline + per-slide key points | professor, visual/structure | md; html/pptx on request |
| Coding / SQL | Runnable code + explanation | professor, domain, code-reviewer | md + `.sql`/`.py` sources + executed output |

## Coding and SQL activities (anticipate: DBMS is code-centric)

- Draft code lives beside the MD in the activity folder (`Activity-{NN:02d}-{Type}.sql` or `.py`).
- Direct verification for code means **EXECUTE it against a real engine** (sqlite3, PostgreSQL, MySQL, whichever matches the lesson), not eyeballing. Capture the actual output as proof.
- SQL dialect matters: prefer the engine the lesson uses; note where dialect deviates from the standard (ISO/IEC 9075).
- The code-reviewer POV checks correctness, dialect conformity, injection/security, and readability.

## Submission chain and the only-touch-MDs rule

- The agent touches MDs (and code files) only. Never edit, regenerate, or reformat docx/pdf files unprompted.
- Artifact convention when conversions happen on request: `Activity-{NN:02d}-{Type}.docx` from the template, verified to render. Submission copies follow Carl's `ORTIZ_ACTIVITY-XX` naming (observed on his submitted A2/A3, 2026-09-14); he renames his submission copies himself.
- Submission document template: `Activities/Activity-02-Essay/Activity-02-Essay.docx` (Carl's established format - name block, EB Garamond, bold questions, indented answers; see agent memory `dbms-a2-submission-template`). Legacy essay template: `DBMS/_templates/Activity-Template-Essay.docx` (origin in `_templates/README.md`).

## Cross-reference

For course knowledge, sourcing order, or answer rules, see the `dbms-knowledge` skill.