# Lintel Risk Register

Version: 0.1. Date: 2026-10-13. Owner: Carl Kristian Ortiz.
Status: current planning assessment, not a team-confirmed probability forecast.

Likelihood and impact are scored 1-5. Exposure = likelihood x impact: Low 1-6, Medium 7-14, High 15-25. Scores are explicit planning judgments. Re-score at each G0-G5 review and when a trigger fires. Engineering decisions live in the ruling table; risks summarize delivery consequences.

| ID | Risk | Prob | Impact | Owner | Mitigation | Contingency | Status |
|---|---|---|---|---|---|---|---|
| RK1 | Presentation rescheduling delays answer capture. | 4 | 3 | Carl | Trigger: the Oct 10 presentation is postponed. Continue authorized docs and preserve the questions. | Record a new date when supplied; use the existing draft deck. | Open |
| RK2 | Trim or baseline interpretation differs from instructor expectations. | 3 | 5 | Carl | Keep requirement-preserving merge rationale; do not invent a count target or photo threshold. | Use the documented Property/Space alternatives only through a reviewed replacement design. | Open |
| RK3 | Modules drift on schema or contract. | 3 | 4 | Carl | One model, one contract owner; dedicated PRs; drift check and module reviews. Trigger: contradictory field or enum. | Stop the affected task and record a ruling before implementation. | Mitigated, review pending |
| RK4 | OneDrive locks or line endings interfere with work. | 2 | 3 | Carl | LF attributes; keep build and PG data outside synced source. Trigger: lock or CRLF-only diff. | Retry once; use a separate local checkout without rewriting history. | Open |
| RK5 | A direct push or self-merge damages main. | 2 | 4 | Carl | PR-only workflow, explicit independent review, no force pushes. Trigger: unexpected main commit. | Revert through a reviewed PR; preserve history. | Open |
| RK6 | Midterm or schedule conflicts reduce availability. | 4 | 4 | Carl | Source-backed review pairs; one writer per task; written handoff. Trigger: a missed dependency. | Reassign the task explicitly and recompute the relative schedule. | Open |
| RK7 | Scope expands without equal work leaving. | 3 | 4 | Carl | Append-only change log; Must ceiling; explicit Won't list. Trigger: a new behavior without an ID. | Park the addition until a swap is approved. | Open |
| RK8 | Neon cold start or venue network breaks the demo. | 3 | 4 | Alfonso | Local PG16 fallback; warm compute; dump within one hour of defense. Trigger: failed health or network-off rehearsal. | Serve the captured local build and verify the restored golden data. | Open |
| RK9 | Care task ownership and availability remain unspecified. | 4 | 4 | Carl | Carl is current accountable owner; identify one Group 5 writer and reviewer before Ready. | Re-sequence independent work; do not label membership as an accepted assignment. | Open |
| RK10 | Unknown rubric or deadline misdirects effort. | 4 | 5 | Carl | Confirm through normal course coordination; retain a relative schedule and requirement evidence. Trigger: new professor instructions. | Map actual criteria to deliverables and log scope/schedule adjustments. | Open |
| RK11 | Bun-specific behavior fails under Node on defense. | 2 | 4 | Xian | Web-standard Hono code; pin tooling; run Node 22 compatibility before freeze. | Use the verified Node build and captured commands. | Open |
| RK12 | Double runs, rounding, or race bugs alter money/occupancy. | 3 | 5 | Rey | A1-A6 and real-PG16 concurrency checks. Trigger: any mismatch or partial write. | Roll back the transaction; fix through new migration/PR and repeat evidence. | Open |
| RK13 | Auth scope or evidence access leaks tenant data. | 3 | 5 | Carl | Scope inside SQL; tenant self-scope; deny evidence outside property; redacted audit. | Disable the affected path until the role matrix and leak probes pass. | Open |

## Review log

2026-10-13: seed RK1-RK10 from the master plan, adapted to the fused architecture and the reported postponement. Add RK11-RK13 from the documented runtime, correctness, and authorization risks. No remote settings, deployment, or probability result is claimed as observed.

Sources: ../reference/planning-snapshot/DBMS-MERGED-PROJECT-MASTER-PLAN.md section 8; ../01-requirements/prd.md sections 6-9; ../reference/planning-snapshot/consolidation/C06-architecture.md sections 5 and 7; minutes/2026-10-13-continuation.md.
