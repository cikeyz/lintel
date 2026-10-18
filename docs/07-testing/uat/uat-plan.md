# Lintel UAT Plan (draft)

Date: 2026-10-19. Status: DRAFT for review by the QA lead; not executed, not approved. This plan proposes how user acceptance testing runs on the fused Lintel prototype. It adds to the QA lead's [test plan](../test-plan.md) and [UAT scenarios](../uat-scripts.md) and changes neither. Where this draft and those files disagree, those files win.

## 1. Purpose

UAT confirms that each role can complete its real work end to end in the browser and through the API on synthetic demo data, and that what a user sees matches the requirement text. It is the user-facing layer above the executed PG16, application and web regressions listed in [test-cases.md](../test-cases.md). Passing those regressions does not pass UAT, and passing UAT does not mark an RTM row Verified until the run is recorded under [evidence/](../evidence/README.md).

## 2. Scope

In scope: every functional requirement FR-001..FR-025 in the [PRD](../../01-requirements/prd.md), the A1-A6 and AC-D1..AC-D6 acceptance criteria, every live business rule in the [register](../../01-requirements/business-rules.md), and the user-visible NFRs (session, CSRF, rate limits, headers, error clarity, tenant navigation, print, display). The areas are:

| Area | Requirements | Scenarios |
|---|---|---|
| Properties, units, rooms, bed spaces, occupancy | FR-001, FR-002 | UAT-D-03 |
| Tenancy open and close, transfer | FR-002, FR-007, FR-020 | UAT-D-04, UAT-D-08 |
| Billing cycles, charges and bills | FR-003, FR-004, FR-005 | UAT-D-05 |
| Payments, overpayment credit (ADR0021) | FR-003, FR-005 | UAT-D-06 |
| Statements | FR-005 | UAT-D-07 |
| Deposit settlement and credit refund (ADR0022) | FR-007 | UAT-D-11 |
| Inspections and verified damage charge (ADR0023, ADR0024) | FR-012, FR-018, FR-021 | UAT-D-08, UAT-D-10 |
| Damage workflow, classification, repairs | FR-010, FR-011, FR-015 | UAT-D-09 |
| Restriction and clearance | FR-019, FR-022, FR-023 | UAT-D-12 |
| Assets, maintenance, recurring detection, dashboard | FR-009, FR-013, FR-014, FR-016 | UAT-D-13 |
| Audit and history | FR-006 | UAT-D-14 |
| Password, session, users and grants | FR-008, FR-017 | UAT-D-01, UAT-D-02 |
| Scope and idempotency across roles | FR-008, FR-024 | UAT-D-15 |
| Overdue reminders | FR-025 | UAT-D-16 |
| Environment and continuity | NFR-AVAIL, NFR-COMP | UAT-D-17 |

Out of scope: performance targets (NFR-PERF, measured by the test plan), dual-runtime checks, the PRD non-goals (section 4.2) and deferred items (section 4.3), and any real tenant data.

Known build gaps at origin/main 76b76fc (from app/README.md and web/README.md): the billing engine and POST /v1/billing/runs, transfer, the restriction and clearance writes, maintenance schedule and task writes, evidence upload and the reminder worker are not built. Steps that need them are marked Not built in the scripts and are recorded Blocked with the observed answer. Several built behaviors have no web screen yet (tenancy assign and close, deposit settlement, damage filing, audit log, users and grants, dashboard); those steps use the API driver.

## 3. Roles

The PRD names three account roles; Admin and Staff are one role (PRD section 3). Maintenance is a responsibility of landlord and admin, not a fourth role.

| UAT role | Account role | Does in UAT | Never does |
|---|---|---|---|
| Landlord | landlord, granted PROP-001 | Spaces, tenancies, cycles and charges, payments, close, inspections, damage verification and charge, deposits and refunds, assets | Reads or writes any ungranted property; reads the audit log; manages users |
| Staff (admin) | admin | Everything a landlord does on any property, users and grants, audit log, restriction override | Self-approves anything outside the app; edits history |
| Tenant | tenant, linked to one tenant record | Reads own statements and refunds, files own damage reports, changes own password | Sees staff screens; pays on behalf; verifies damage; sees another tenant's data |
| System worker | internal, no login | Session cleanup, reminders (not built) | Acts as a user |
| Operator | none in the app; runs commands on the disposable demo database | Starts the environment, runs db/cli.py verify, read-only or append-only probes with psql | Touches any non-demo database |

Testers: at least two people, so the race steps (UAT-D-04-06, UAT-D-06-04, UAT-D-10-03, UAT-D-15-04) have two simultaneous senders. One tester per role profile; the person who wrote a step does not sign its result alone.

## 4. Environment

- Demo environment: the containerised demo and its seed being prepared separately on the demo branch. Use it as delivered and take the exact accounts, codes and start commands from its README once merged. This plan names no branch commit and assumes nothing about it beyond the core seed facts below.
- Data: synthetic only. The core 1205 seed (PROP-001, U-1205 with BR1 four beds, BR2 one, BR3 one, TEN-1205-01..06, CYC-2026-09, BILL-TEN-1205-01 at 5550), the extra demo seed (U-2101..U-2104, the recurring plumbing group, TASK-EXTRA-01) and the move-out and transfer seeds, as described in the [seed catalog](../../02-data/seed-catalog.md). Steps that need live state (a 5550 unpaid bill, a stay ready for move-out, a stay with open credit, a restricted space, an overdue bill) take it from the demo seed or from earlier steps, as each step's precondition says.
- Accounts: one admin, one landlord granted PROP-001, one tenant linked to a core tenant, plus disposable accounts for lockout and session-limit steps. Passwords are handed over out of band and are never written in any document, ticket or chat log.
- Clock: the core occupancy is read as of 2026-09-15 and the recurring and overdue seed reads as of 2026-09-30 (seed catalog). Record the actual clock (Asia/Manila) in each run, since overdue status and history date filters depend on it.
- Browsers: latest Edge and Chrome on the defense laptop, one Firefox check (NFR-COMP-001); a 1280x720 window for the display step.
- Database: PostgreSQL 16 local to the demo environment. psql steps run only there.
- Reset: reset to the clean seed between full runs. Scenarios are ordered so later steps reuse state from earlier ones; a scenario run alone sets up its own preconditions.

## 5. Entry criteria

All must hold before a run starts; the test lead records each one in the run folder.

1. CI is green on the commit under test, and that commit is recorded.
2. The demo environment starts from clean and UAT-D-17-01 shows health ok and both verify stages passing.
3. The demo accounts exist and each tester has signed in once with the role they test.
4. The demo seed provides the live-state preconditions listed in section 4, or the run plan says which earlier step creates each.
5. A run folder exists under evidence/ following the [evidence convention](../evidence/README.md).
6. The QA lead has accepted this draft, or the subset of steps in the run.

## 6. Exit criteria

1. Every step in the run has Actual, Pass (Pass, Fail or Blocked), Tester and Date filled by the tester who ran it.
2. No open S1 or S2 defect (test plan severity, section 7). Any open S3 has an owner and an impact note.
3. Every Blocked step names the missing route or data and the answer observed.
4. A1 (1100/1400/500), A2 (5550) and A6 (zero mismatches) are observed in the run, not quoted.
5. The run folder holds the commit, the commands, the clock, the observed output and before and after counts for every write step.
6. The QA lead signs the run summary. This draft records no sign-off.

## 7. Defect severity

This draft uses the test plan's scale unchanged, so defects from UAT and from the regressions sort together.

| Severity | Meaning (test plan wording) | UAT examples |
|---|---|---|
| S1 | Wrong money, data loss, scope leak, missing auth | A statement total that is not the sum of its lines; a tenant seeing another tenant's bill; a payment lost under concurrency |
| S2 | Acceptance failure, contract drift or incomplete rollback | A1 or A2 not reproduced; a refusal that writes a partial row; a response shape that differs from contracts/openapi.yaml |
| S3 | Off-script degradation with owner and impact | A refusal without the server reason or a fix; a table that scrolls at 1280 px |
| S4 | Cosmetic | Spacing, wording, alignment |

A closed defect has its failing step rerun and passing, with the rerun in the run folder.

## 8. Defect log template

| Defect ID | Step ID | Severity | Summary | Found by | Date | Owner | Status | Rerun step and date |
|---|---|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |  |  |

## 9. Run summary template

| Field | Value |
|---|---|
| Commit under test |  |
| Demo environment version |  |
| Clock (Asia/Manila) |  |
| Steps run / Pass / Fail / Blocked |  |
| Open S1 / S2 / S3 / S4 |  |
| Evidence folder |  |
| Test lead |  |
| QA lead sign-off and date |  |

## 10. Deliverables

- [UAT end-to-end scripts](uat-e2e-scripts.md): 17 role-based scenarios.
- [Traceability proposal](traceability-proposal.md): requirements to steps, generated by check_uat_draft.py.
- [Defense demo run sheet](../../presentations/final-defense/demo-run-sheet.md): the 10 to 12 minute demo, drawn from the built steps.
