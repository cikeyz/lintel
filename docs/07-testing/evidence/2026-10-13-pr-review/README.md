# Lintel PR3-PR5 Review Evidence

Date: 2026-10-13. Reviewer: repository agent acting on the user's instruction. Status: review findings corrected and technical checks pass; merge results are recorded in the linked PRs. This is a technical authoring review, not an independent human/module approval or a PostgreSQL/application acceptance run.

## Authority and scope

User instruction: "Review those three PRs and merge if all good. I am giving you admin rights for this turn."

This authorizes a one-turn admin merge exception for [PR3](https://github.com/cikeyz/Lintel/pull/3), [PR4](https://github.com/cikeyz/Lintel/pull/4), and [PR5](https://github.com/cikeyz/Lintel/pull/5) after successful review. The standing no-self-approval, CODEOWNERS, second/module review and squash rules remain in the repository. No approval by Alfonso, another member, or the instructor is recorded. GitHub reports admin/maintain/push permission; no branch rule or collaborator permission is weakened.

Reviewed source heads: PR3 `746baeb0332288005403fcd1db40f0cf0e70d60b`; PR4 initially `a1a5d42183022915c3e2fd1ef48374f0c9046dd7`, corrected at `309ba08`; PR5 initially `7e02f2d438ea488f61b072780ca27541f451438f`. The original main is `230d76c961470abde7ecadd31944acf5f9a9611f`. Updated PR heads receive final validation before merging; each merge uses its expected head SHA.

## Findings and disposition

| PR / finding | Evidence | Correction / verification |
|---|---|---|
| PR3 PM baseline | Continuation record reflects the postponed presentation; WBS, RACI, risks and unknown external answers remain explicit. | No material findings. Count/scoring/link checks repeat during review. |
| PR4 stale labels and whitespace | AGENTS still labels live v0.2 documents v0.1; DBML ruling range stops at30; full-base diff check finds extra EOF blank lines. | Correct status annotations/range and whitespace only. No schema field, reference, rule or standing governance change. |
| PR5 unpersisted restriction target | Generic SpaceRef accepts unit, but live triples/internal seam target room or bed. | RestrictionTarget allows room/bed only. Unit-wide blocks use those targets; clearance cannot erase unrelated target restrictions. |
| PR5 empty inspection inventory | CompleteInspection requires at least one condition although SR-14 covers the applicable registered asset set, which may be empty. | Allow empty wire checklist; scoped service must still check exact completeness/provenance and reject skipped or duplicate conditions. No SQL proof is inferred. |
| PR5 ambiguous dashboard selection | Dashboard DTO names one property, but its filter is optional. | DashboardQuery requires propertyCode; generator preserves query requiredness. Current grant scope remains mandatory. |
| PR5 undetected security/query/path drift | Removing operation authentication, changing required header definitions, deleting a query filter, or changing a required path parameter passes the old checker. | Compare session security, header definitions, query schema/parameters, path parameters, body requiredness and operation metadata. Negative regressions reproduce the gaps first. |
| PR5 case-ID ambiguity | Source-local contract IDs overlap planned application-case names. | CONTRACT-qualified IDs distinguish authoring regressions; prior source names remain documented historical aliases. Application cases stay unexecuted. |

Initial1.0.0 is corrected in its dedicated PR before its first merge, with matching YAML/Zod/manifest/prose/test changes. No endpoint is removed; all106 pairs and50 source pairs remain. There are now146 matching schemas. A1-A6, five charges/23 allocations,5550 statement and4000/1500/2500 deposit values are unchanged. Data-model changes stay in PR4; the PR5 dedicated diff changes no data schema or frozen source.

## Observed checks

- [Document tests](document-tests.txt): seven pass.
- [Document/model result](document-model.json):30 tables,293 columns,68 FKs,195 catalog entries,25 FRs and46.03 percent Must effort; no consistency errors. Database tests are not executed.
- [Regression-first output](contract-regressions-before.txt): six new cases fail against the original contract/checker while the original eleven pass. Names in this raw run are the source-local aliases retained in the case mapping.
- [Contract check](contract-check.json):146 schemas compile,106 pairs,5 charges/23 allocations/5 stored statement lines; errors empty.
- [Node22 tests](contract-tests-node22.txt): all17 pass. Final committed-tree output uses CONTRACT-qualified IDs.
- [TypeScript](typecheck.txt): strict noEmit succeeds; final recorded command runs the compiler under Node22.21.1.
- [PM/source-route/diagram/hygiene result](pm-diagram-hygiene.json):10 WBS groups/37 leaves/64.5 effort,12 single-accountable RACI rows,13 scored risks,7 parsed XML artifacts, all50 original method/path pairs preserved, and full-base whitespace/frozen/forbidden checks pass. The [review check](review-check.py) reproduces these dated authoring observations.

The [manifest](manifest.json) records source commit, exact commands, versions, code/input hashes and exit results. Contract code at `62ca0b6` passes the final Node22 check,17 tests and TypeScript compiler. Subsequent evidence/status and stack-integration commits do not alter those checked inputs. Captured text removes trailing whitespace and excess final blank lines for repository hygiene; assertion content and timing are preserved. GitHub has no workflow runs or existing reviews for these heads at review start; local checks are the observed evidence. No CI success is invented.

G1 freeze/sign-off, instructor rubric/deadline/reschedule, member acceptance, G2 clean-PG16 migrate/seed/verify, Hono/role/transaction behavior, actual uploads/notifications, and rehearsal remain separate pending work. A merged authoring PR does not mark RTM application cases Verified.
