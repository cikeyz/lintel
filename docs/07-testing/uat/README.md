# UAT draft pack

Date: 2026-10-19. Status: DRAFT for review by the QA lead, who owns docs/07-testing/. Nothing here is executed, reviewed or signed off, and nothing here changes the existing [test plan](../test-plan.md), [test cases](../test-cases.md) or [UAT scenarios](../uat-scripts.md).

| File | What it holds |
|---|---|
| [uat-plan.md](uat-plan.md) | Scope, roles, environment, entry and exit criteria, defect severity, log and summary templates |
| [uat-e2e-scripts.md](uat-e2e-scripts.md) | 17 role-based end-to-end scenarios; each step has an ID, precondition, steps, expected result, linked requirement and test-case IDs, and blank Actual, Pass, Tester and Date cells |
| [traceability-proposal.md](traceability-proposal.md) | Requirements to UAT steps, generated; a proposal, not an edit to the RTM |
| [check_uat_draft.py](check_uat_draft.py) | Checks the scripts against the live registers and regenerates the proposal |

The defense demo run sheet that draws on these steps is in [docs/presentations/final-defense/demo-run-sheet.md](../../presentations/final-defense/demo-run-sheet.md).

## Check

From the repository root (Python 3.12, no dependencies):

```sh
python docs/07-testing/uat/check_uat_draft.py          # report coverage and errors
python docs/07-testing/uat/check_uat_draft.py --write  # also regenerate traceability-proposal.md
```

The check fails when a live BR, a PRD FR or an AC-A/AC-D criterion has no step, when a step cites an ID that is not live or not known, when a linked test case does not appear in the testing docs, or when any result cell is filled. It executes no test.
