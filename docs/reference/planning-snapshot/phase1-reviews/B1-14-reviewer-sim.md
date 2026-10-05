# B1-14 - Simulated Teammate Review - Lintel PR #1 (Phase B reviewer 14 of 14)

Meta:
- Repo: cikeyz/Lintel, local `DBMS/Project/04-Joint-Project`
- PR: #1, OPEN, `feat/phase-1-core-docs` -> `main`, HEAD `0024eae`, +2900/-27, 12 files
- Read: PR description, `CONTRIBUTING.md`, `AGENTS.md`, `.github/pull_request_template.md`, `.github/CODEOWNERS`, the six Phase 1 docs, `change-log.md`, and the modified `erd-draft.md` / `erd.dbml` / `damage-flow-draft.md` / `deck-source.md`
- Role simulated: one of the seven teammate reviewers (not the path owner); CODEOWNERS routes `docs/` to @cikeyz, so this approval is the non-self approval CONTRIBUTING section 5.2 requires

## Review note (as it would be posted)

Approving with comments. I read the six docs end to end and reran the PR's own checks: the count scripts reproduce (dictionary 25/5/3, constraints 168/7/40, RTM 43 rows, erd 25/5/30) and the ASCII / em-dash scan is clean. Nothing I found blocks the Phase 1 baseline. Two items are asks before merge, both PR-body only: use the repo PR template (traceability block) and paste the observed outputs instead of instructions. The rest are in-place line fixes or pre-G1 items already marked open.

## Inline comments (12)

1. PR body (no file line; template `.github/pull_request_template.md:9-22`) - The body does not use the template: there is no Traceability block (Requirement ID, RTM impact, Module, Contract impact, Docs updated), and the Verification section tells the reviewer what to run rather than pasting what was observed. `CONTRIBUTING.md:80-81` requires the template; `AGENTS.md:149-150` (DoD 1) requires requirement IDs in the traceability block; `CONTRIBUTING.md:100-104` wants the observed output pasted. The outputs below are mine; copy them in.

2. `CONTRIBUTING.md:17` - Still says the RTM is "to be created in Phase 1"; `AGENTS.md:20` was updated to "exists (v0.1 draft)" and this PR adds the file. `AGENTS.md:7` calls a divergence between these two files a defect; fix the line in this PR.

3. `docs/presentations/README.md:4` - Still names `2026-10-03-representation/`; this PR renames the folder to `2026-10-10-representation/`. Update the index so it does not point at a path that no longer exists.

4. `docs/01-requirements/README.md:4` (same issue in `docs/02-data/README.md:3-14`) - Both files still frame now-landed documents as "Planned documents" (prd, use-cases, rtm; data-dictionary, normalization, constraints-index). Move the landed ones to present tense with the v0.1 status, mirroring the AGENTS.md table; keep only the genuinely unbuilt items (use-case-diagram.drawio, erd.md, merge-log.md) as planned.

5. `prd.md:6` - The TODO says the change-log stub lands later and "until then the pointer is forward-only"; this PR adds `docs/00-pm/change-log.md`, so the sentence is stale on arrival. Drop the TODO or mark it landed.

6. `use-cases.md:110-112` (also `:146`) - UC-02 writes and dispatches the outbox reminder as settled main-flow behavior, but FR-025 is [CANDIDATE] in-or-out at G1 (`prd.md:38`, `prd.md:66`) and OD-9 keeps the outbox's fate open (`data-dictionary.md:916`). Mark the step candidate or gate it on RQ-12 so the flow does not pre-commit scope.

7. `data-dictionary.md:284-285` - The item_key vocabulary includes `prev-balance` (and `adj:<n>`), but the bill_item.kind CHECK is (rent, utility, damage, adjustment). The carry-over line required by FR-005 has no stated kind; map `prev-balance` to a kind (adjustment?) or extend the enum, and carry the mapping into the CHECK.

8. `data-dictionary.md:581` - The T21 note says non-repair closures require a "resolution-kind value on this row", but the field table above (`:563-579`) has no resolution column and no value list. FR-010 and AC-D1 close on "authorized resolution"; give it a storage home or restate where the citation lives.

9. `normalization.md:239` and `normalization.md:347` - Both verdicts read "in 3NF" unconditionally while sections 4 and 6 say the 2NF holds are conditional on two candidate C07 rulings (rule uniformity; charge-tenancy equality). Append "(conditional pending C07)" so the strongest claim matches the walkthrough.

10. `constraints-index.md:179` - ck_deposit_settlement_amount stays OPEN because "sign by kind" is undefined; T15 repeats it with no per-kind signs (`data-dictionary.md:419`). Write the sign for each kind (hold, apply, settlement, refund) so one CHECK text can be drafted; the 4000/1500/2500 sample is all positive and cannot disambiguate.

11. `constraints-index.md:273` - The citext GAP is a hard clean-migrate blocker for AC-1, and its tracking path is "register row to be added in C07 by the parallel fixer", a workspace file that repo teammates and the professor cannot see. File a repo issue (or confirm the C07 row) so the blocker lives where the work happens.

12. `erd-draft.md:170` (also `:360`) - The legend marks BED_SPACE weak because it "has no independent business key", but the same PR gives it a global UNIQUE `space_code` (`constraints-index.md:97`; `data-dictionary.md:125`). Define what counts as a business key here (display codes excluded), or drop the double box; a panel will ask which key makes it weak.

## Questions no artifact answers

1. Citation resolvability outside this machine. Every source key (C01, C02, C04, C08, 04SPEC, 08BR...) resolves only under the local workspace root, stated at `prd.md:160`, and `AGENTS.md:170-177` labels those pointers "academic workspace only". No artifact says whether the consolidation set gets mirrored into the repo before G1, or how a teammate who clones Lintel, or the professor at defense, resolves `C01:735` or `04SPEC:88`. Which file records that decision?

2. The final-bill creator. `deck-source.md:26-28` already admits no fused workflow or requirement step says who creates the `kind=final` bill that the damage line and deposit settlement depend on. This is a requirement gap, not a typo: which owner writes the step and its RTM row, and does it land before seed authoring?

## Honest read: would I merge?

Yes, after the two PR-body items in comment 1, and I would not hold the branch for the rest. The docs verify against their own scripts, every gap I found is either a one-line fix or already marked open with an owner, and the v0.1/candidate labeling is consistent enough that merging gives the team a usable baseline for the Oct 10 prep. I would squash per CONTRIBUTING section 5.4 and delete the branch. Request-changes would be defensible only on the missing traceability block; since that is a PR-description edit, approval with that ask is the proportionate call.

## Observed evidence (read-only checks I ran)

- `gh pr view 1` (repo cwd): OPEN, base `main`, head `0024eae`, +2900/-27, 12 files, reviews empty.
- `git status --porcelain` at the repo: empty (clean at 0024eae), so the line citations above match the PR HEAD.
- data-dictionary count script (`docs/02-data/data-dictionary.md`): 25 / 5 / 3, matches the PR claim.
- RTM row count: 43 rows, 25 FR rows, matches the PR claim.
- constraints-index count script (section 6, run as written): `catalog=168 mechanisms=7 index_rows=40`, matches.
- erd count script (`erd-draft.md` + `erd.dbml`): 25 / 5 / 30, matches.
- ASCII scan over the six docs: 0 non-ASCII characters and 0 em dashes per file.
- Read-only only: no repo file, PR, or remote was modified by this review.

## Limits

- Simulated teammate perspective: I could not verify the workspace-side registers (C07/C01) that several open items route through; the PR body's "16 queued items" claim is not checkable from repo artifacts.
- The six docs were reviewed as v0.1 drafts against the repo's own rules, not as a full academic grading pass.
