# Lintel Damage Flow Draft - for the 2026-10-10 presentation

Status: DRAFT for the 2026-10-10 presentation. Not frozen, not built.
Sources: C05-workflows.md flows F7, F8, F9, F13, F14 (fused internal mechanics,
fix wave 2026-10-02); C01-fused-schema.md section 3 (baseline home and lifecycle
placement); JOINT concept damage order REPORTED to CLOSED at JOINT:139.
Product: Lintel, one app, one PostgreSQL 16 database, one UI. All crossings below
are same-transaction module operations plus internal domain events. No HTTP, no
second database on any path.
ASCII only, hyphens only, no em dash by design. [INF] marks inferred or designed content.

## 1. End-to-end damage flow (GitHub renders this block)

One diagram: move-in baseline capture with existing-damage entries, through the
damage report lifecycle REPORTED to CLOSED, into the verified charge on the final
bill, plus the restriction and clearance loop.

```mermaid
flowchart TD
    A[New tenancy starts, TenancyStarted emitted] --> B[Move-in inspection opened for tenancy]
    B --> C[Condition records captured per room plus asset]
    C --> D[Baseline set linked to tenancy id]
    D --> E[Pre-move-in damage recorded as existing damage citing baseline]
    E --> F[Damage report filed as REPORTED]
    F --> G{Landlord verifies report}
    G -->|Tenant caused| H[Status VERIFIED with classification set]
    G -->|Existing damage| I[Excluded by baseline pointer, no charge]
    G -->|Normal wear or undetermined| J[Held, never charged until reclassified]
    H --> K[Status FOR REPAIR, repair row opened]
    K --> L{Serious unresolved issue}
    L -->|Yes| M[Space set RESTRICTED, assignment blocked with 409]
    L -->|No| N[Repair done, status REPAIRED with cost]
    M --> O[Repair completes, space cleared to AVAILABLE]
    O --> N
    N --> P[Status CLOSED after repair or authorized resolution]
    P --> Q[Verified charge posted as damage line on final bill]
    Q --> R[Deposit settlement apply or refund]
```

State vocabulary, frozen: REPORTED to VERIFIED to FOR REPAIR to REPAIRED to
CLOSED per JOINT:139. REPORTED wins over the proposal first-stage label per the
C05 DEF-1 fix. CLOSED from VERIFIED or FOR REPAIR is allowed only via the
authorized-resolution-without-repair path. Only tenant-caused rows may proceed
to charge, and only after verification records verified_by and verified_at.

Table homes per C01: baseline rows live in condition_record with tenancy_id FK
plus the move-in inspection_id as the baseline pointer; lifecycle state lives in
damage_report.status; repair facts live in repair; charge facts live in
verified_charge with exactly one kind damage bill_item on the kind final bill;
restriction state lives on room and bed_space restriction_state with restrict
and clear events appended to occupancy_history.

## 2. Talking points for the presentation

- One database carries the whole story: the move-in baseline, the damage report,
  the repair, the charge, and the final bill line are rows in one schema joined
  by real foreign keys, not messages between two systems.
- Existing damage is provable, not claimed: a report classified existing_damage
  must point at the prior condition_record baseline row; if it cannot point, it
  stays undetermined and is never charged.
- Only tenant-caused damage becomes money, and only after landlord verification:
  the verified_charge row carries inspection, amount, classification snapshot,
  verifier, and time, and posts exactly one damage line on the final bill.
- Serious damage protects the next tenant automatically: the space flips to
  RESTRICTED, assignment is rejected, and clearance flips it back with the full
  restrict and clear trail kept in occupancy_history.
- Normal wear is never charged and undetermined is never guessed; both paths
  are explicit states in the flow, which is what makes the charge path auditable.
- The deposit story closes the loop on one slide: sample hold 4000 with apply
  1500 and refund 2500 shows how a verified charge settles against the deposit.
- Open questions to name honestly: the serious threshold that triggers
  restriction, the baseline completeness bar, and which tenant moves out in the
  fused demo (working assumption TEN-1205-01 [INF]).
