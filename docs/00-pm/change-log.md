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
| 2026-10-13 | Continuation: October 10 presentation does not occur because of a schedule conflict; user reports instruction to continue | Schedule | G0 stays deferred; independent Phase 1 authoring proceeds; rubric, deadline, reschedule and access preference remain unconfirmed | authorized by user; see minutes/2026-10-13-continuation.md | Carl |
| 2026-10-13 | PM foundation: charter, WBS/schedule, RACI, risks, templates and current status | Baseline | Names current accountability without inventing care assignments; publishes provisional effort and dependency plan; no business feature added | authored for review | Carl |
| 2026-10-13 | Design resolution: reconcile existing open requirements/schema questions and complete the G1 authoring pack | Baseline | Dedicated design change publishes rulings and paired PRD/RTM/model/catalog updates before any migrations; API authoring uses its own contract change | autonomous resolution authorized by user; review gates retained | Carl |

| 2026-10-13 | Live schema and G1 authoring rulings SR-01..SR-32; current model, FR/NFR/BR trace, ADRs, diagrams, security/UI/QA/runbook | Baseline | Represents existing final-statement/individual-charge requirements; adds missing provenance/public-code fields and durable replay design; no table-count increase, business threshold, fourth role or applied migration | resolved for authoring under CONT-03; independent review and G2 execution pending | Carl |

| 2026-10-13 | Schema scope refinement SR-33 and ADR0016: tenant registration property anchor | Baseline | Scopes the existing registry before its first tenancy; adds one FK/column without a new table or behavior; paired artifacts and render inventory updated | autonomous internal resolution; independent review pending | Carl |

| 2026-10-13 | SR-34 and ADR0017: damage-source CHECK, once-billed allocation UQ, and no legacy damage utility type | Baseline | Strengthens the already-selected verified-damage/no-duplicated-money rules without a new table or feature; schema review scope remains separate from API authoring | autonomous internal resolution; G2 enforcement proof pending | Carl |

| 2026-10-13 | Dedicated initial API contract1.0.0 and ADR0018: OpenAPI, matching Zod,106-pair inventory, golden fixture and regression checks | Contract | Completes existing Ledger/Upkeep/security/configuration requirements before routes; model remains on its dedicated schema branch; no implemented or frozen wire claim | autonomous authoring authorized; second/module reviews and G2 freeze pending | Carl |

| 2026-10-17 | API contract 1.1.0: one 409 code DUPLICATE_RESOURCE naming the clashing field; password policy rejection is 400 INVALID_INPUT with a policy reason against the bundled SecLists top-10,000 list; admin reset revokes target sessions when the reset is issued; renewal rotation after 60 minutes sends Set-Cookie on the next authenticated response and the client re-reads the CSRF token from GET /v1/auth/me | Contract | Resolves the duplicate-409, policy-list, reset-revocation and rotation-delivery gaps recorded in app/README.md; adds no path, field, table or business threshold; implementation follows in separate app PRs | CK's ruling on 2026-10-17; second/module reviews and G2 freeze pending | Carl |

| 2026-10-17 | ADR0020: rulings for the open application gaps (derived unit/bed availability, Asia/Manila inclusive history dates, billing run = cycle posting, previous balance from earlier bills of the tenancy, overpayment 409 ALREADY_PAID with BR-PAY-06 credit forward deferred, DUPLICATE_RESOURCE on room/bed create and space patches, MaintenanceQuery without tenancyCode, nullable VerifiedCharge billNumber, immutable property code, password/session details and two published rate values in NFR-SEC-005) | Baseline | Unblocks the remaining read routes, space writes, payment create and the password/session adjustments; defers BR-PAY-06 credit forward (no documented credit store); removes tenancyCode from three maintenance queries; adds no table | Accepted 2026-10-17, decided by Hark under delegation from CK; no independent review recorded | Carl |
| 2026-10-17 | ADR0021: an overpayment becomes credit on the same tenancy's next bill (BR-PAY-06), superseding ADR0020 D5's 409 ALREADY_PAID answer; a duplicate transactionReference stays 409 DUPLICATE_RESOURCE, checked first | Baseline | Needs migration 015 (payment_credit, credit_application, two v_bill_paid columns), contract 1.3.0 (201 on overpayment, credit figures on Payment and Statement) and the app/rent change; credit left at tenancy close and the deposit interplay stay open items | Accepted 2026-10-17, decided by CK; design by Hark from the existing documents; no independent review recorded | Carl |
| 2026-10-17 | Contract 1.3.0 for ADR0021 | Contract | POST /v1/payments overpayment 201 with credit; required creditForwardedCentavos on Payment and creditAppliedCentavos/creditForwardedCentavos on Statement; no path or Problem code removed | Dedicated contract PR; no second reviewer recorded | Carl |
| 2026-10-17 | ADR0022: leftover overpayment credit at move-out is refunded to the tenant, never forfeited; at tenancy close open credit is first offset against the same tenancy's unpaid bills (oldest first), the deposit settlement then runs against what is still owed, and credit left when the settled pool is marked becomes a refund owed (owed then paid, payout recorded by staff with a transaction reference) | Baseline | Resolves two ADR0021 open items; needs migration 016 (credit_refund, credit_refund_part, credit_refund_payout, v_credit_refund, close-time offset), contract 1.4.0 (refund read, payout write, Statement.creditRefundOwedCentavos) and the app/rent and web changes; credit across tenancies, partial payout and a refund deadline stay open items | Accepted 2026-10-17, decided by CK; legal basis researched by Hark (Civil Code Arts. 22, 1278, 1279, 1290, 2154; RA 9653 Secs. 5 to 7; NHSB Resolution No. 2024-01); not legal advice; no independent review recorded | Carl |
| 2026-10-17 | Contract 1.5.0: a tenant reads the credit refunds of its own stays (owed and paid, with the payout reference and date) on GET /v1/tenancies/{id}/credit-refunds; scope property_or_self; the payout stays staff only | Contract | Applies the security matrix row "Read statements/balance: tenant, own tenancy only" to ADR0022 refunds so a paid refund no longer disappears from the tenant's view; no path, field, schema or Problem code added or removed; app/rent and web follow in separate PRs | Requested by CK 2026-10-17; dedicated contract PR; no second reviewer recorded | Carl |

| 2026-10-17 | API contract 1.2.0 for ADR0020: MaintenanceQuery (propertyCode, assetCode) replaces CareQuery on GET /v1/maintenance-schedules, /v1/maintenance-tasks and /v1/recurring-maintenance; VerifiedCharge.billNumber nullable until billed; wire rules for overpayment 409 ALREADY_PAID, DUPLICATE_RESOURCE on room/bed create and space edits, immutable property code, derived availability, history dates, billing runs and previous balance | Contract | Removes the tenancyCode filter from three maintenance reads and relaxes one response field; adds one query schema; no path, table or Problem code removed; implementation follows in separate app PRs | Accepted 2026-10-17, decided by Hark under delegation from CK; second/module reviews not recorded | Carl |


## Parking lot

| Item | Disposition | Owner / next dependency |
|---|---|---|
| Instructor rubric, deadline, reschedule, repository access and entity-trim target | Await actual answers; do not substitute planning assumptions. | Carl, normal course coordination |
| Group 5 internal writers and availability | Keep Carl accountable; name one writer/reviewer per task before Ready. | Carl with Group 5 |
| Deferred product features | Retain PRD section 4.3; any addition needs equal-work swap and stable trace IDs. | Carl, change request |

## Technical review and admin merge record

| Date | Change | Type | Impact | Approval | Owner |
|---|---|---|---|---|---|
| 2026-10-13 | Review and admin merge of PR3-PR5 authorized for this turn | Governance exception / authoring corrections | Agent records technical review, fixes restriction/checklist/dashboard/drift and case-ID issues in dedicated API scope, and preserves reviewed trees while integrating squashed prerequisites; standing review rules remain unchanged | User explicitly authorizes admin merge after successful checks; no independent human approval or gate sign-off claimed | Carl |


## Database continuation record

| Date | Change | Type | Impact | Decision | Owner |
|---|---|---|---|---|---|
| 2026-10-13 | Proposed PG16 foundation and ADR0019 after merged technical review | Implementation of existing D5/D6/T3 scope | 001-014, unchanged 30-table model, Drizzle mirror, four deterministic seed scenarios and observed SQL/race/reverse evidence; finite-money/posted-source/current-capacity corrections use new forward files | User instructs continuation; formal G1/G2 sign-off and new PR review remain required; prior admin exception is not extended | Carl |
| 2026-10-13 | Deterministic seed selector correction after transfer | Fixture correctness | Targets only the original named tenancies; rerunning all scenarios preserves 30 table-row fingerprints and adds no duplicate billing facts | Existing FR-002/003 fixture scope; no new requirement or product capability | Carl |
| 2026-10-17 | ADR0023: the verified-charge write (POST /v1/inspections/{inspectionCode}/verified-charge) is specified: one charge per inspection linked to every sent report (new append-only verified_charge_report), 400 on a differing tenancyCode, 422 for each guard refusal and a missing final bill, 409 DUPLICATE_RESOURCE naming inspectionCode for a second charge, resultId the inspectionCode, evidenceRefs stored as given, amount 1 to 10,000,000 centavos | Baseline | Unblocks the B3 seam route; needs migration 017, contract 1.6.0 (amount bound, refusal answers, reportCodes read wording) and the app route; supersedes ADR0020 D8 in part; no new requirement ID (FR-018, FR-021, FR-024) | Decided by Hark under delegation from CK 2026-10-17; no independent review recorded | Carl |
| 2026-10-17 | Contract 1.6.0: ADR0023 verified-charge write semantics on the existing POST and GET /v1/inspections/{inspectionCode}/verified-charge; PostVerifiedCharge.amountCentavos bounded to 10,000,000 | Contract | Publishes the refusal order and codes, the duplicate answer, resultId and the reportCodes read over the join table; no path, field, schema or Problem code added or removed; the route follows in its own PR | Decided by Hark under delegation from CK 2026-10-17 (ADR0023); dedicated contract PR; no second reviewer recorded | Carl |
