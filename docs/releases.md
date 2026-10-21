# Release history

The catalog assigns semantic versions to real development milestones on `main`. Development dates come from the original commits (Asia/Manila); publication dates come from GitHub. Tags are annotated, sit on the exact source commits, and are never moved. No commit history is rewritten.

| Version | Development date | Milestone | Source | Changes |
|---|---|---|---|---|
| [v0.16.0](https://github.com/cikeyz/lintel/releases/tag/v0.16.0) | 2026-10-21 | Billing figures, guards and tenant receipts | the squash-merge commit of #118 (see the [`v0.16.0` tag](https://github.com/cikeyz/lintel/tree/v0.16.0)) | #90 to #118 |
| [v0.15.0](https://github.com/cikeyz/lintel/releases/tag/v0.15.0) | 2026-10-19 | Billing run, maintenance and payment receipts | [`58cfdff`](https://github.com/cikeyz/lintel/commit/58cfdffaba2dc654fc2da1990381556814874aa2) | #79 to #89 |
| [v0.14.0](https://github.com/cikeyz/lintel/releases/tag/v0.14.0) | 2026-10-19 | Tenancy transfer and deployable demo | [`a1ad8ab`](https://github.com/cikeyz/lintel/commit/a1ad8abeb85bc5fd79adb4a7fc89270f03dba8f8) | #65 to #78 |
| [v0.13.0](https://github.com/cikeyz/lintel/releases/tag/v0.13.0) | 2026-10-17 | Inspections and damage charges | [`2d329a5`](https://github.com/cikeyz/lintel/commit/2d329a51811e79f02f55291a723a15ada4bb44f7) | #55 to #64 |
| [v0.12.0](https://github.com/cikeyz/lintel/releases/tag/v0.12.0) | 2026-10-17 | Frontend and credit | [`c0c7a6b`](https://github.com/cikeyz/lintel/commit/c0c7a6b66d620888ad8a9f2ffedad01ce62edba0) | #40 to #54 |
| [v0.11.0](https://github.com/cikeyz/lintel/releases/tag/v0.11.0) | 2026-10-17 | ADR0020 rulings, contract 1.2.0, Ledger and Upkeep workflows | [`3c7cf38`](https://github.com/cikeyz/lintel/commit/3c7cf385e721865deb2227a489e4f78dd95d4a1f) | #23 to #38 |
| [v0.10.0](https://github.com/cikeyz/lintel/releases/tag/v0.10.0) | 2026-10-17 | Contract 1.1.0, account flows, Ledger and first Upkeep reads | [`328d091`](https://github.com/cikeyz/lintel/commit/328d0919bed1c42ce14ea08a2abe3d1955060f9e) | #13 to #22 |
| [v0.9.0](https://github.com/cikeyz/lintel/releases/tag/v0.9.0) | 2026-10-17 | Ledger property reads | [`0cd9df6`](https://github.com/cikeyz/lintel/commit/0cd9df644c2e66e34dc450158b0c846e0891f69b) | #12 |
| [v0.8.0](https://github.com/cikeyz/lintel/releases/tag/v0.8.0) | 2026-10-17 | Account administration and session cleanup | [`0aa417f`](https://github.com/cikeyz/lintel/commit/0aa417f3b9a85d0bdcc8bd5a4303ef88a0aa6917) | #10, #11 |
| [v0.7.1](https://github.com/cikeyz/lintel/releases/tag/v0.7.1) | 2026-10-17 | Database URL adapter fix | [`659e062`](https://github.com/cikeyz/lintel/commit/659e062e096f64b1ecda84086049139193155886) | #8, #9 |
| [v0.7.0](https://github.com/cikeyz/lintel/releases/tag/v0.7.0) | 2026-10-17 | Hono application foundation | [`c173982`](https://github.com/cikeyz/lintel/commit/c173982294d295a7b4628e1a6da46609aed5c38e) | #7 (closed; the squash commit was pushed to main by the repository admin) |
| [v0.6.0](https://github.com/cikeyz/lintel/releases/tag/v0.6.0) | 2026-10-17 | PostgreSQL 16 foundation | [`8a5c89d`](https://github.com/cikeyz/lintel/commit/8a5c89d2e11acab2920218f5895a250ca13666aa) | #6 (closed; the squash commit was pushed to main by the repository admin) |
| [v0.5.0](https://github.com/cikeyz/lintel/releases/tag/v0.5.0) | 2026-10-13 | v1 API contract | [`bad75b6`](https://github.com/cikeyz/lintel/commit/bad75b65805c258825c6462209d759affd0ad03c) | #5 |
| [v0.4.0](https://github.com/cikeyz/lintel/releases/tag/v0.4.0) | 2026-10-13 | Schema design and review pack | [`571df91`](https://github.com/cikeyz/lintel/commit/571df91324f4c8bdbbebd5468a756fbb94425d78) | #4 |
| [v0.3.0](https://github.com/cikeyz/lintel/releases/tag/v0.3.0) | 2026-10-13 | PM foundation | [`e768159`](https://github.com/cikeyz/lintel/commit/e768159dc5827114660c8596e788cf720da76c6a) | #3 |
| [v0.2.0](https://github.com/cikeyz/lintel/releases/tag/v0.2.0) | 2026-10-05 | Phase 1 document baseline | [`230d76c`](https://github.com/cikeyz/lintel/commit/230d76c961470abde7ecadd31944acf5f9a9611f) | #1, #2 |
| [v0.1.0](https://github.com/cikeyz/lintel/releases/tag/v0.1.0) | 2026-10-03 | Repository and brand foundation | [`c27ddca`](https://github.com/cikeyz/lintel/commit/c27ddcae8f60e60eb3de27aceae82cbbae3d5f1c) | beb6c98, ebc88ff, 541f425, c27ddca (direct commits before the PR workflow) |

The application package version in `app/package.json` stays 0.1.0 and the contract version is 1.16.0 since the ADR0036 maintenance task overdue on the Asia/Manila date of 2026-10-21 (1.15.0 for the ADR0035 bill status on the Asia/Manila date, 1.14.0 for the ADR0034 tenant payment read, 1.13.0 for the ADR0033 statement address and stay space, 1.12.0 for the ADR0032 billing run guards and reversal, 1.11.0 for the ADR0031 maintenance task edit, cancel and reopen, 1.10.0 for the ADR0030 dashboard billing figures, 1.9.0 for the ADR0029 payment OR number, method and statement names, 1.8.0 for the ADR0025 tenancy transfer, 1.7.0 for the ADR0024 inspection perform write, 1.6.0 for the ADR0023 verified-charge write, 1.5.0 for the tenant credit refund read, 1.4.0 for ADR0022, 1.3.0 for ADR0021, 1.2.0 for ADR0020); the catalog version labels repository milestones and does not change either file. No release publishes a runtime package. Versions before 1.0 describe a developing prototype and do not imply a passed G1/G2 gate, independent review, or deployment.

## Publication

Tag a new version on the squash-merged `main` commit that completes a milestone, add its CHANGELOG section in the same or the next documentation PR, and publish the GitHub Release with the title `vX.Y.Z - Short name`. Repository hygiene and documentation-only changes stay under Unreleased until the next milestone tag.
