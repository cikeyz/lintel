# A1-09 - Language and Hygiene Review (Phase A, reviewer 9 of 13)

Status: review complete, 2026-10-03. Write scope: this file only; all sources read-only.
Lens: writing rules and hygiene (ASCII, dashes, quotes, line endings, status lines,
headings and numbering, terminology, secrets, forbidden files, placeholder markers).
Clock at run: 2026-10-03 10:08 +08:00 (Asia/Manila).

Targets: the six Phase 1 docs named by DBMS/JOURNAL.md 2026-10-03 (PRD, use cases,
RTM, data dictionary, normalization, constraints index) = commit fd147b4, plus a skim
of docs/presentations/2026-10-10-representation/deck-source.md.

- docs/01-requirements/prd.md
- docs/01-requirements/rtm.md
- docs/01-requirements/use-cases.md
- docs/02-data/constraints-index.md
- docs/02-data/data-dictionary.md
- docs/02-data/normalization.md
- (skim) docs/presentations/2026-10-10-representation/deck-source.md

## 1. Method

Script `phase1_language_check.py` (byte scan for non-ASCII, U+2014/U+2013, smart
quotes, NBSP/BOM/ellipsis, CR, double hyphen; status-line extraction with date
parse; heading level/duplicate/sequence logic; placeholder and secret regex;
per-file terminology counts), then an independent PowerShell byte re-scan, then
`Select-String` context greps for every flagged term. Sources of fact for the
reschedule: DBMS/JOURNAL.md top entry, DBMS/MEMORY.md Key Dates, deck-source.md:3.
Naming lock read from .commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/
C04-modules-ownership.md:398,419. Commit file list from `git show fd147b4`.

## 2. Script results

| Check | Result |
|---|---|
| Non-ASCII bytes | 0 in all 7 files (independent byte scan) |
| Em dash U+2014, en dash U+2013, other dash-likes | 0 in all 7 |
| Smart quotes, guillemets, NBSP, BOM, ellipsis | 0 in all 7 |
| CR bytes / line endings | 0 CR in all 7 (pure LF); every file ends with newline |
| Double hyphen `--` | 7 hits, all data-dictionary.md:698,702,706,707,708,729,746 inside ```sql fences (SQL line comments, not em-dash remnants) |
| Status line present (line 3) | 7 of 7 |
| Status line dated correctly | 5 of 6 plus deck; exceptions L-05, L-01 |
| Heading level skips | 0 |
| Duplicate heading titles | 0 |
| Numbering sequences | sane: prd 1-10 (4.1-4.3, 5.1-5.3, 7.1-7.2); rtm 1-6; use-cases UC-01..UC-06; constraints 1-6 (2.1-2.3); data-dictionary T01-T25, V1-V3, I01-I05 (matches its own count script at data-dictionary.md:20-27); normalization 0-11; deck slides 1-10 |
| Secrets | 0 real hits. data-dictionary.md:839 `password_hash` is a schema field spec (Argon2id p=1,m=65536,t=3), not a credential. Email/phone regex: 0 hits. deck-source.md:267,412 name the private repo URL, no tokens. |
| Private content | No personal filesystem paths (C:\Users: 0). deck roster :56-57 and owner line :4 are intended team-facing text. |
| Forbidden files | Repo scan found none: no `.env` (only `.env.example`), no `target/`, `managed_components/`, `.legacy-references/`, `procurement/`, `*.pem/*.key`. docs/ inventory is planned files only (.md, erd.dbml, 06-brand/Lintel-Brand-Guide.xlsx). |
| TODO-class markers | 0 TODO/FIXME/XXX/TBA/lorem/??? anywhere in the 7 files. |
| Terminology: tenancy | Consistent. No lease/leasing/rental-agreement drift (0 hits). `occupant` is a domain term (occupant-period attribution), used alongside tenant, not instead of it. |
| Terminology: rental space | Consistent. prd.md:22 uses the canonical prose form; "Rental Unit" appears only as the T02 table title (data-dictionary.md:64) and cluster label (normalization.md:46), both identifier-bound. |
| Terminology: Lintel Ledger / Lintel Upkeep | Correct as display names everywhere except the bare `care module` variants, L-11. RENTRACK/DORMCARE in the six appear only as source keys and counts (constraints-index.md:10-19, normalization.md:5, data-dictionary.md:11), which is correct citation use. |

## 3. Findings table

| ID | Severity | File:line | Finding and fix |
|---|---|---|---|
| L-01 | major | docs/02-data/normalization.md:3 | Status claims "Presented 2026-10-03", but DBMS/JOURNAL.md (top entry) and deck-source.md:3 record the Oct 3 presentation as cancelled and rescheduled to Sat Oct 10; today's classes start 16:30 and it is 10:08 at review time, so nothing was presented. False status event in a graded doc. Fix: "for the 2026-10-10 presentation" or drop the claim. |
| L-02 | major | docs/presentations/2026-10-10-representation/deck-source.md:54 | On-slide title text dates the deck "October 3, 2026" while status :3, the folder name, and the checklist :374 all say Oct 10 (Saturday 4:30 PM). Wrong date printed on the deliverable. Fix: "October 10, 2026". |
| L-03 | major | docs/presentations/2026-10-10-representation/deck-source.md:12 vs :124, :128, :133, :139, :140, :345, :346, :348 | Assembler rule says old names appear "only in the title slide formerly line and nowhere else", but Slide 4 on-slide text carries "RENTRACK's 16 entities" (:124) and "RENTRACK-side cut" (:128), and notes/Q&A repeat RENTRACK/DORMCARE at :133, :139, :140, :345, :346, :348. Rule and content contradict; the file also declares on-slide blocks copy-paste exact (:10). Fix: either narrow the rule to "say the names once on slide 1; historical-source references allowed on slides 4-5 and Q&A" or scrub the names from on-slide text. |
| L-04 | minor | docs/presentations/2026-10-10-representation/deck-source.md:1 | H1 still reads "October 3 Re-presentation Deck Source" against folder 2026-10-10 and status :3. Fix: "October 10 Re-presentation". |
| L-05 | minor | docs/02-data/data-dictionary.md:3 | Status line "v0.1 draft." carries no date; all five sibling docs date their status line 2026-10-03. This file's dates sit at :5 (lock 2026-10-02) and :6-7 (as read 2026-10-03), not on the status line. Fix: "Status: v0.1 draft, 2026-10-03." |
| L-06 | minor | docs/01-requirements/prd.md:8 vs :59-:89 | Legend at :8 declares `[S] [D] [CANDIDATE] [REMAP] [RETIRED] [REWRITE]` but omits `[Kept]`, which the FR list uses on roughly 20 rows. Fix: add `[Kept]` to the legend. |
| L-07 | minor | docs/01-requirements/rtm.md:17 vs :56-:60 | Marker key explains only `candidate` and `frozen anchor`; rows use `[REMAP]` (:56-59) and `[REWRITE]` (:60), declared only in prd.md:8, a different file. Fix: extend the rtm marker key. |
| L-08 | minor | docs/02-data/constraints-index.md:25-29 vs :259 | Conventions declare `[INF]` and `[CANDIDATE]` only; `[GAP]` is used once at :259 and never defined. Fix: add `[GAP]` to the conventions line. |
| L-09 | minor | docs/02-data/normalization.md:192 | "integer centavos. Floor each share, distribute leftover cents" mixes `cents` into the centavos convention (prd.md:80,94; constraints-index.md:340; data-dictionary.md:178 all say centavos). Fix: "leftover centavos". |
| L-10 | minor | docs/02-data/normalization.md:300 | "the composite verified-charge UQ" hyphenates the term in prose; the space form `verified charge` is used everywhere else (prd.md:80, rtm.md:54, use-cases.md:201). Fix: "verified charge UQ" or spell the constraint name. |
| L-11 | minor | docs/01-requirements/prd.md:79; docs/02-data/constraints-index.md:339,351; docs/02-data/data-dictionary.md:101 | Bare `care module` (and `care suite` at constraints-index.md:339) where the locked display name is Lintel Upkeep. C04:398 "repo and planning docs now use Lintel Ledger / Lintel Upkeep"; C04:419 allows generic rent/care/core only for code identifiers (acknowledged at prd.md:16). Fix: "Lintel Upkeep" in prose, keep `care` only for identifiers. |
| L-12 | minor | docs/01-requirements/prd.md:93,123-124,159-169; rtm.md:6,8; use-cases.md:10,13; constraints-index.md:20-23; normalization.md:39-40 | Five of six docs cite `.commandcode/plans/...` paths that exist only in Carl's local workspace: unresolvable for teammates reading the private repo, and they expose internal workspace structure. No secrets in them. Only other repo citation is AGENTS.md:167. Fix: leave as provenance if the team guide explains, or add the cited line text inline. |

## 4. Placeholder inventory (each marker found, judged)

- `[CANDIDATE]`: prd.md:8, rtm.md:3,17, use-cases.md:15, constraints-index.md:26 - all declared, frozen at G1. Intentional.
- `[INF]`: use-cases.md:15, constraints-index.md:26, data-dictionary.md:7, normalization.md:12 - all declared. Intentional.
- `[S]` / `[D]`: declared prd.md:8, used prd.md:55,119. Intentional.
- `[REMAP]`, `[RETIRED]`, `[REWRITE]`: declared prd.md:8, used prd.md:65,85-89. Intentional in prd; undeclared in rtm (L-07).
- `[Kept]`: used prd.md:59-89, undeclared (L-06).
- `[GAP]`: used constraints-index.md:259, undeclared (L-08).
- `TBD`: rtm.md:5 plus the Owner column - declared at rtm.md:5 ("Owners are TBD at G1"). Not a leftover.
- prd.md:6 change-log pointer marked "planned Phase 1 file, not yet landed" - declared open state, not a dangling ref presented as real.
- deck-source.md:375-383 unchecked `- [ ]` checklist items - live pre-assembly checklist. Intentional.
- Word "placeholder" appears only descriptively: prd.md:8 (legend), deck-source.md:284, deck-source.md:377.
- Verdict: no unresolved TODO-class placeholder markers in the seven files.

## 5. Out-of-scope observations (not counted above)

- docs/02-data/erd-draft.md:3 and damage-flow-draft.md:3 still say "for the 2026-10-03
  presentation" - stale after the reschedule, but these are Phase 0 presentation docs,
  not among the six.
- docs/01-requirements/README.md and docs/02-data/README.md have no status line; the
  02-data README lists planned `erd.md` and `exports/` that do not exist (actual:
  erd-draft.md). READMEs are not review targets here.

## 6. Verdict

CONDITIONAL GO.

- Blockers: 0. ASCII, dash, quote, and LF checks pass on all 7 files; zero secrets,
  zero forbidden files, zero unresolved TODO-class markers, headings and numbering sane.
- Majors: 3 (L-01 false status event in normalization; L-02 wrong date on the deck
  title slide; L-03 deck legacy-name rule contradicted by its own on-slide text).
  Fix these before the Phase 1 PR and before the Oct 10 deck assembly.
- Minors: 9 (L-04 to L-12), all cheap one-line fixes; L-11 and L-12 are judgment
  calls worth one team sentence each rather than silent edits.

Verification level: ran it and checked the output content (script output read in
full, every finding re-confirmed with a context grep or byte scan before listing).
