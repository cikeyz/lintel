## Problem

What is wrong or missing, in one or two sentences.

## Solution

What this PR changes, in one or two sentences.

## Traceability

- Requirement ID: FR-NNN / NFR-XXX-NNN / UC-NN / TC-NNN (or `none` for chore)
- RTM impact: new row / updated row / no change
- Module: Lintel Ledger / Lintel Upkeep / shared / contracts / docs
- Contract impact: none / `contracts/openapi.yaml` touched (needs a second
  reviewer and a version bump)
- Docs updated: yes / no (which file)

## Verification (done means it can be seen)

Paste the observed output: test run, SQL result with row counts, rendered
diagram link, migrations applied on a clean PostgreSQL 16. Exit code 0 is not
evidence.

## Checklist

- [ ] Branch is fresh from `main` and named `feat/`, `fix/`, `docs/`, or `test/`
- [ ] PR title follows conventional commits
- [ ] One approval from the path owner in `.github/CODEOWNERS` (no self-approval)
- [ ] Contract PR: second reviewer plus version bump
- [ ] No `.env`, `node_modules/`, dumps, or memory files in the diff
- [ ] CHANGELOG.md line added under Unreleased (or `none` for a chore with no user-visible change)
- [ ] CI is green on the PR head
- [ ] Ready for squash-merge, branch deleted after merge
