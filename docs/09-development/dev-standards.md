# Lintel Development Standards

Date: 2026-10-13. Status: authored baseline; G1 review pending. AGENTS.md and CONTRIBUTING.md remain the complete governance authority.

## Ready and implementation discipline

A task has a stable FR/NFR or operational reason, use case/alternate flows, affected entities, current contract and ADR references, one writer with allowed paths, an independent reviewer, and an observable acceptance check. Resolve a conflict through the ruling/change-log procedure; do not invent behavior in code. Application tasks wait for the applicable schema/contract review gate.

Bun/TypeScript and Web-standard Hono code must also run under Node22; no Bun-only API is assumed available on defense. Ledger, Upkeep and shared core pass one transaction handle across seams. Money uses integer centavos with decimal-boundary conversion only; no floating arithmetic. SQL is parameterized; scope and secondary-ID checks live in the same operation. Global locks follow the live catalog. Closed/posted/history rows are not overwritten, and applied migration fixes are new files.

Python scripts here validate/reference/render documents only; they do not replace the locked application stack. Validator tests are parser/consistency tests, not mocked PostgreSQL behavior tests. Application/database tests are authored before their implementation and run on real PostgreSQL16.

## Commands and paired changes

| Change | Same-change artifacts |
|---|---|
| Requirement or priority | PRD, RTM, use case, test specification, change log |
| Schema | DBML, dictionary, constraints/indexes, normalization, ADR/ruling, new migration when built |
| API | Dedicated contract PR: OpenAPI, Zod, examples/route/header checks, API prose, version and second reviewer |
| Auth/privacy | Role matrix, NFR/security doc, relevant tests and env template |
| Deployment | Runbook, env/ports/actual command output, recovery evidence |
| Document status | Layer README, docs index and gate/status evidence |

Verified authoring checks are listed in the runbook and evidence README. Run only the relevant set; repeat after a material fix. Future app build/database commands are published and probed by their implementation task, not guessed today.

## Done and review

No direct commits or pushes to main, no self-merge or self-approval. Every change lands through a PR with one approval from the CODEOWNERS path owner. Contract changes get a second reviewer; seam changes get a reviewer from each module. Carl merges, squash only; the branch is deleted after merge.

Name requirement IDs in PR traceability; update RTM and all paired documents. Capture observed model/contract/database/test output appropriate to the change. No claim of applied migrations, golden seed execution, tests or rehearsal without that output. Authoring consistency does not pass G2/G3. No scope entry without a swap and no dependency version bumps within 48 hours of defense. Preserve frozen reference files, keep memory/secrets/builds/dumps/caches untracked, and use LF.

Sources: ../../AGENTS.md; ../../CONTRIBUTING.md; [RACI](../00-pm/raci.md); [catalog](../02-data/constraints-index.md); [runbook](../08-operations/deployment-runbook.md).
