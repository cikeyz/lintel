# 13 - UI/UX Spec: the fused RENTRACK + DORMCARE product

Version: v0.1 (draft). Date: 2026-10-02.
Parent authority: `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/` (V2 swarm). Sibling authority: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (MASTER-PLAN); if this file and the master plan disagree, the master plan wins.
Scope: UI/UX documentation for one fused product (one new brand, one web shell) covering both modules: the 12 inherited RENTRACK routes plus the DORMCARE screens. This file plans documentation and drawing instructions only. It does not write code, does not reopen frozen contracts, and does not decide the brand name.
Audience: the V2 swarm writers, later UI implementers, and whoever draws the wireframes.

## 0. How to read this file

Provenance tags, applied to every spec item:

- `[R]` RENTRACK-inherited. Carried from an existing source with `file:line` citation. Do not redesign without a decision entry.
- `[D]` DORMCARE-needed. Required by Group 5 material or the joint concept, cited. No screen exists for it today.
- `[F]` new-fused. A design decision for the merged single-brand product. Not stated in any source; it is this file's proposal and needs ratification where noted.
- `[I]` inference. A reasonable derivation from sources, not written anywhere. Flagged so it can be checked.
- `[BRAND]` plug point where brand tokens land. Values come from V2 `04-brand-pack.md` and `05-naming-candidates.md` (written in parallel; not read here, not depended on). This file only marks where they plug in.

"Source-exact" rule: anything tagged `[R]` or `[D]` cites a line. Anything tagged `[F]` or `[I]` says so in place. Nothing here invents API paths, roles, or statuses that sources do not carry unless explicitly tagged `[F]` or `[I]`.

Citation aliases (paths relative to `D:\OneDrive\Documents\University\4th-Year\1st-Sem`):

- 14-Frontend = `DBMS/Project/01-RENTRACK-Group4/14-Frontend-Plan.md`
- 01-PRD = `DBMS/Project/01-RENTRACK-Group4/01-PRD.md`
- 18-Merge = `DBMS/Project/01-RENTRACK-Group4/18-Merge-Readiness.md`
- 06-Demo = `DBMS/Project/01-RENTRACK-Group4/06-Demo-Plan.md`
- Joint-Concept = `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md`
- G5-Proposal = `DBMS/Project/02-DORMCARE-Group5/Group-5-DORMCARE-Proposal.md`
- 10-WP-Ops = `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/10-wp-ops-presentations.md`
- MASTER-PLAN = `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md`
- CLAUDE = `C:\Users\Carl\.claude\CLAUDE.md` (standing design constraints)

Scope fence, stated once: the fused product is one UI shell with both modules (the task this file answers). Whether the backend is one service or two systems over REST stays with the architecture and contracts work packages; this file does not reopen the never-shared-DB fence (18-Merge:31) or the REST-only integration (Joint-Concept:184).

## 1. Role model and access

### 1.1 What the sources fix `[R]`

- Roles are exactly `landlord | admin | tenant` (14-Frontend:7, 14-Frontend:11 `/users`).
- Tenant nav is statements-only (14-Frontend:7); tenant lands on the statements list with collapsed nav (14-Frontend:11).
- Per-property scope is enforced server-side; frontend hiding is UX, not security (14-Frontend:7).
- Route guards: `RequireRole` / `RequireScope` components (14-Frontend:49).
- Users screen rules: role enum, landlord needs propertyScope, tenant needs tenantId, deactivate-not-delete, 409 last-admin, one-time reset token (14-Frontend:11).
- User definitions: landlord/admin primary, admin adds overrides + audit + user management, tenant read-only own statements (01-PRD:11-13).
- DORMCARE's primary user is "landlord / maintenance administrator" (Joint-Concept:26).

### 1.2 Mapping the maintenance side `[F]`

There is no `maintenance` role in the frozen enum. Two options, one recommendation:

1. Recommended `[F]`: maintenance-side work (damage intake, inspection, repair, charge verification, restriction) is performed by `landlord` and `admin` accounts inside the DORMCARE module. No contract change. "Maintenance administrator" from Joint-Concept:26 maps to `admin`.
2. Alternative `[F]`: add a `maintenance` role. This changes the role enum, `userSchema`, `/users` behavior, and nav guards (14-Frontend:11, 14-Frontend:17), so it is a contract change and needs a decision entry. Not assumed anywhere in this file.

Per-screen roles in section 3 use option 1.

### 1.3 Conflicts found (surface, do not paper over)

- C1: tenant damage intake vs statements-only nav. Joint-Concept:141 says "Tenant or landlord submits a structured damage/issue report"; 14-Frontend:7 says tenant nav is statements-only. Proposal `[F]`: tenants keep statements-only financial nav and gain exactly one extra affordance, a damage report submit form (create-only, own unit, no edit, no status control). Ratify or reject at the brand/requirements pass.
- C2: no tenant master-data screen exists. The 12 routes (14-Frontend:11) contain no tenant CRUD; `/tenancy` reads a tenants query (14-Frontend:17) but nothing creates a tenant record. Not found in any source read here. Flagged as a gap: either tenants are seed-only `[I]`, or a `/tenants` screen is a `[F]` addition. Do not invent it silently.
- C3: clearance permission. Sources say restriction arrives from DORMCARE and clearance restores AVAILABLE (Joint-Concept:196-200); no source names who clicks clearance inside RENTRACK. Proposal `[F]`: clearance is applied by the ingest event, and the RENTRACK-side screen is read-only status plus manual reconcile (admin, already on `/inbox`, 14-Frontend:11). No manual "force AVAILABLE" button.

## 2. User flows (Mermaid)

Rendering notes: plain `flowchart TD`, quoted labels, no `#` characters, no parentheses outside quotes. If a renderer chokes, the text is authoritative, not the picture.

### 2.1 Landlord/admin: onboarding `[R]` paths, `[F]` sequence view

```mermaid
flowchart TD
  A["/login: email + password, min 8"] --> B{"Session role from GET /v1/me"}
  B -->|"tenant"| C["Statements list, collapsed nav"]
  B -->|"landlord or admin"| D["/ Dashboard"]
  D --> E["Seed banner shows active demo seed if any"]
  D --> F["Reconcile warning if lastReconcileAt older than 24h"]
  F --> G["/spaces: create Property, then Unit with code like U-1205"]
  G --> H["Room: capacity 1..6, hasAc flag"]
  H --> I["Bed space: status AVAILABLE only on create"]
  I --> J["Tenancy baseline: rates configured"]
  J --> K["/tenancy assign: level enum exactly one id, moveIn, expectedMoveOut, rateId, deposit"]
  K --> L{"409 or 422 from server"}
  L -->|"OVERLAP or CAPACITY or RESTRICTED with fix links"| K
  L -->|"created 201"| M["/occupancy shows the space filled, staleTime 10s in demo"]
```

Sources: routes and behaviors 14-Frontend:11; schemas and error map 14-Frontend:17; tenant landing 14-Frontend:11; seed banner and reconcile warning 14-Frontend:11, 14-Frontend:17. Sequence order is `[F]` (no source prescribes an onboarding order).

### 2.2 Landlord/admin: occupancy board `[R]`

```mermaid
flowchart TD
  A["Dashboard or nav opens /occupancy"] --> B["Unit rows: active over capacity, vacant display, restricted badge"]
  B --> C{"groupBy toggle: unit or room"}
  C --> D["Expand unit: room rows with live counts"]
  D --> E["Expand room: bed space rows, active tenant or Empty"]
  E --> F{"Restricted space?"}
  F -->|"yes"| G["Red hatch plus reason tooltip, read-only join, no status edit"]
  F -->|"vacant"| H["Assign link jumps to /tenancy with highlightSpace set"]
  H --> I{"Assign attempt"}
  I -->|"409 SPACE_RESTRICTED"| J["Inline block: server reason verbatim plus fix action, values preserved"]
  I -->|"201"| K["Counts refresh"]
  G --> L["Restriction arrives from /inbox ingest, never typed by hand"]
```

Sources: grid and highlightSpace 14-Frontend:11, 14-Frontend:17; columns 14-Frontend:25; RESTRICTED is inbox-only (status-to-RESTRICTED disabled in CRUD) 14-Frontend:11; 409 fix-action rule 14-Frontend:49.

### 2.3 Landlord/admin: billing run `[R]`

```mermaid
flowchart TD
  A["/billing step 1: charges with scope and method"] --> B["Add charge: cycle, scope, roomId iff room-shared, method, totalCentavos"]
  B --> C{"Fixed split or percent allocation?"}
  C -->|"yes"| D["Live sum must equal total or 100 percent, submit blocked until exact"]
  D --> B
  C -->|"no"| E["Save charge"]
  E --> F["Step 2: wizard opens, auto Idempotency-Key minted per open, reused on retry"]
  F --> G["Run pressed"]
  G --> H{"Second run or double click"}
  H -->|"same key"| I["Original result returned, zero new rows, dupes skipped noted"]
  H -->|"first run"| J["Result table: tenant, space, rent, utilities, total, status, statement link"]
  I --> J
  J --> K{"SUM of allocations equals charge total"}
  K -->|"yes"| L["Zero-variance badge, A1 proof 1100 / 1400 / 500"]
  K -->|"no"| M["Run rejected server-side, ROLLBACK, error shown"]
  L --> N["Open any statement link"]
```

Sources: wizard, idempotency, badge, A1 split 14-Frontend:11; runSchema and fixed-split validation 14-Frontend:17, 14-Frontend:21; A3 proof 01-PRD:48, 06-Demo:23; demo Run 1 step D1.2 10-WP-Ops:473-480.

### 2.4 Landlord/admin and tenant: statements `[R]`

```mermaid
flowchart TD
  A["Billing result, Payments, History, or nav"] --> B["Statements list for cycle"]
  B --> C["Open /statements/:tenancyId/:cycleId"]
  C --> D["Header: property, codes, tenant, cycle dates, statement No, generated at"]
  D --> E["Lines table: label, scope chip, rule name, basis, right-aligned amount"]
  E --> F["Expand a line: allocation inputs and params"]
  F --> G{"Verified charge line present?"}
  G -->|"yes"| H["Individual line with evidence ref"]
  G -->|"no"| I["Standard lines only"]
  H --> J["Footer: previous balance, total due"]
  I --> J
  J --> K{"SUM lines equals total"}
  K -->|"no"| L["MISMATCH-do-not-print banner"]
  K -->|"yes"| M["Print button, ?print=1, black on white, one statement per page"]
  J --> N["Immutable: no edit affordances, tenant tamper gets 403 plus notice"]
```

Sources: route and trace 14-Frontend:11; detail payload and 403 notice 14-Frontend:17; print and mismatch guard 14-Frontend:45; A2 01-PRD:49; golden trace 4000+500+600+200+250+0 01-PRD:49, 10-WP-Ops:478.

### 2.5 Landlord/admin: payments `[R]`

```mermaid
flowchart TD
  A["/payments: bills with derived due, paid, balance, state"] --> B{"Bill state"}
  B -->|"unpaid or partial"| C["Record payment drawer"]
  B -->|"paid"| D["Read-only row"]
  B -->|"future due, not overdue"| E["Muted unpaid state with text label"]
  C --> F["billId, amount up to remaining, method cash or transfer or ewallet, txn ref min 6, paidAt"]
  F --> G{"Txn ref already exists"}
  G -->|"409 DUPLICATE_TXN"| H["Link to the existing payment, no second row"]
  G -->|"ok"| I["POST under SELECT FOR UPDATE"]
  I --> J["State badge re-renders with text label, never color alone"]
  J --> K["History payments tab gains an append-only row"]
```

Sources: route and derived states 14-Frontend:11, 14-Frontend:17; column list 14-Frontend:25; status color rule 14-Frontend:37; FR3 01-PRD:28.

### 2.6 Maintenance side: damage intake `[D]`

```mermaid
flowchart TD
  A["Tenant or landlord spots an issue"] --> B["/damage new report form"]
  B --> C["Fields: unit, room or common area, asset, issue category, description, date, photo optional"]
  C --> D["Submit, zodResolver on blur, values preserved on error"]
  D --> E["Status REPORTED"]
  E --> F["List row: status chip with text label, spaceRef, occurredAt"]
  F --> G{"Submitted by tenant?"}
  G -->|"yes"| H["Read-only for tenant, waits for landlord or admin"]
  G -->|"no"| H
  H --> I["Landlord or admin opens detail, status chain visible"]
```

Sources: workflow and fields Joint-Concept:139-145; submit actor Joint-Concept:141 and G5-Proposal:67; correct first stage name REPORTED Joint-Concept:139 (the "(DORMCARE)" label in G5-Proposal:58 is a known defect, 10-WP-Ops:367-369); form pattern (Hook Form plus Zod on every mutating form) 14-Frontend:7.

### 2.7 Maintenance side: inspection `[D]` + `[R]` trigger

```mermaid
flowchart TD
  A["Move-in: /tenancy assign completes"] --> B["Move-in condition checklist by room/space and assigned assets, photos optional"]
  B --> C["Baseline stored and linked to the tenancy reference"]
  D["Move-out: /tenancy close with triggerInspection default true"] --> E["Outbox row: inspection.requested OUT"]
  E --> F["/inbox shows PENDING, then SENT, then ACKED with eventId and seq"]
  F --> G["/inspections record opened by landlord or admin"]
  G --> H["Compare baseline vs final condition for the assigned space"]
  H --> I{"Chargeable damage found"}
  I -->|"no"| J["Inspection closed, classification recorded, no charge"]
  I -->|"yes"| K["Continue to charge verification"]
```

Sources: move-in/out records Joint-Concept:156-164 and G5-Proposal:109-119; closeSchema triggerInspection 14-Frontend:17; outbox to inbox 14-Frontend:11; OUT endpoint 18-Merge:13; move-out integration steps Joint-Concept:188-192; demo Run 2 step D2.2 10-WP-Ops:495-498.

### 2.8 Maintenance side: repair `[D]`

```mermaid
flowchart TD
  A["Report verified or inspection confirms damage"] --> B["Status FOR REPAIR"]
  B --> C["Create repair record: action, vendor or staff, cost, dates"]
  C --> D["Work performed"]
  D --> E["Status REPAIRED, repair saved, asset condition history appended"]
  E --> F{"Repair or authorized resolution complete"}
  F -->|"yes"| G["Status CLOSED, never delete prior records"]
  F -->|"no"| H["Case stays open, dashboards count it"]
  G --> I{"Space usable again"}
  I -->|"no"| J["Restriction stays until a clearance arrives"]
  I -->|"yes"| K["Clearance path in 2.10"]
```

Sources: status chain and close rule Joint-Concept:139-145; repair cost recording Joint-Concept:144; history without deletion Joint-Concept:133; G5-Proposal:70-71.

### 2.9 Maintenance side: charge verification `[D]`

```mermaid
flowchart TD
  A["Damage report or inspection result ready to verify"] --> B{"Damage classification"}
  B -->|"Normal wear"| C["Record classification, no charge"]
  B -->|"Existing damage"| C
  B -->|"Undetermined"| D["Requires inspection before responsibility is recorded"]
  D --> G
  B -->|"Tenant-caused"| E["Verification form: amountCentavos, evidence, verifiedBy, verifiedAt"]
  E --> F{"Amount and evidence valid"}
  F -->|"invalid"| H["Inline error, values preserved, no silent zero"]
  F -->|"valid"| I["Emit charge.verified with eventId and seq over HMAC"]
  H --> E
  I --> J["RENTRACK /inbox applies: APPLIED, or DUPLICATE_IGNORED, or STALE_REJECTED"]
  J -->|"APPLIED"| K["Exactly one line appended to the final statement"]
  J -->|"DUPLICATE_IGNORED"| L["Bill unchanged, info token plus text label"]
  J -->|"STALE_REJECTED"| M["Amber warning with stored-vs-incoming seq shown"]
  K --> N["Statement shows the verified charge as its own line with evidence ref"]
```

Sources: classification table Joint-Concept:147-154; tenant-caused only for charges and IN endpoint fields 18-Merge:15; ingest statuses and stale display 14-Frontend:11, 14-Frontend:17; one line with evidence 10-WP-Ops:500; A5 01-PRD:52.

### 2.10 Maintenance side: restriction and clearance `[D]` + `[R]`

```mermaid
flowchart TD
  A["Serious unresolved issue recorded in DORMCARE"] --> B["Emit space.restricted: spaceRef triple, reason, eventId, seq"]
  B --> C["RENTRACK /inbox applies restriction in one tx plus audit"]
  C --> D["Space shows RESTRICTED on /occupancy and /restrictions, red hatch plus reason"]
  D --> E{"Assign attempt into the space"}
  E --> F["409 SPACE_RESTRICTED, server reason verbatim plus fix action, form values kept"]
  F --> G["Space stays out of available-spaces results"]
  H["Repair CLOSED or authorized resolution"] --> I["Emit space.cleared with a higher seq"]
  I --> J["RENTRACK applies clearance"]
  J --> K["Status AVAILABLE"]
  K --> L["Assignment now succeeds, 201"]
  L --> M["History and audit rows append-only, close never in place"]
```

Sources: restriction example steps Joint-Concept:194-200; IN endpoint 18-Merge:15; A5 01-PRD:52; proof line "Restriction blocks booking 409, clearance restores 201" 06-Demo:25, 10-WP-Ops:520; demo Run 2 step D2.4 10-WP-Ops:503-506.

## 3. Screen inventory

### 3.1 How to read

One row per screen. Columns: route `[F]` route names for new screens are proposals; purpose; roles; key states (empty, loading, error, plus screen-specific); data needs (query keys for `[R]` screens per the `['domain','scope',params]` convention at 14-Frontend:15; entities for `[D]` screens, contract not yet written). Demo-critical affordances come from 14-Frontend:53 and 10-WP-Ops section 5.

Route namespace `[I]`: the 12 inherited routes live under `/app` (14-Frontend:11). DORMCARE screens are proposed as flat siblings under `/app` (for example `/app/assets`) with sidebar grouping by module, not a nested prefix. Simplest thing that works; change it if the build WP prefers otherwise.

### 3.2 Inherited RENTRACK screens `[R]` (12 routes, unchanged in structure)

| Route | Purpose | Roles | Key states (empty, loading, error) | Data needs (14-Frontend:17 unless noted) |
|---|---|---|---|---|
| `/login` | Auth, role redirect, rate limited | public | empty: form at rest; loading: submit pending, button disabled; error: 429 cooldown with no-retry message, invalid credentials | POST /v1/sessions; `['me']` GET /v1/me drives nav |
| `/` Dashboard | Occupancy %, collection %, overdue, restricted, pending inbox; demo Run 1/2 entry; seed banner; reconcile 24h warning | landlord, admin (tenant redirected to statements) | empty: no property in scope; loading: tiles pending; error: query failure with retry; plus offline fixture banner | `['dashboard','summary',{propertyId}]`, `['cycles','latest']`, `['inbox','pending']`, `['seeds','active']` |
| `/occupancy` | Grid of units, rooms, beds with live counts, vacancy and RESTRICTED flags (A4 proof) | landlord, admin | empty: property has no units; loading: rows pending (10s staleTime in demo); error: 409/422 links back with highlightSpace | `['occupancy','units',{propertyId}]`, `['occupancy','rooms',{unitCode}]`; vacant is client-derived for display only |
| `/spaces` | Units/Rooms/Beds CRUD (FR1) | landlord, admin scoped | empty: first-run property setup; loading: per-row pending; error: server CHECK/FK via setError, 409 delete soft-block with active count, status-to-RESTRICTED disabled with note | properties/units/rooms/beds queries; unitSchema, roomSchema, bedSchema |
| `/tenancy` | Assign, transfer, close (FR2) | landlord, admin | empty: no tenants or no spaces; loading: available-spaces pending, stale recheck badge over 15min; error: 409 OVERLAP/CAPACITY/RESTRICTED inline with fix links, values preserved | tenants, active tenancy, detail, rates, available-spaces (DORMCARE pre-reconciled); assignSchema, transferSchema, closeSchema |
| `/billing` | Charges setup plus run wizard (FR3/FR4) | landlord, admin | empty: cycle with no charges; loading: run in flight, button disabled; error: fixed-split sum mismatch blocks submit, run rejection with server reason, offline mode disables mutations | cycles, charges, allocation-rules catalog; chargeSchema, runSchema |
| `/statements/:tenancyId/:cycleId` (plus list index) | Statement detail, immutable, print (FR5, A2) | landlord, admin; tenant own only | empty: no statement for cycle; loading: lines pending; error: 403 tamper notice, MISMATCH-do-not-print banner | list plus detail payload; golden 1205 trace block always for the demo tenant |
| `/payments` | Record payments, derived bill states | landlord, admin | empty: no bills; loading: drawer submit pending; error: 409 DUPLICATE_TXN links existing, amount over remaining warns client, enforced server-side | bills with derived state, payments; paymentSchema |
| `/history` | Occupancy, billing, payments append-only tabs, CSV export (FR6) | landlord, admin | empty: per tab; loading: query pending; error: filter with no rows shows the empty row, not an error | three read-only queries; URL-synced filters |
| `/inbox` | Integration ops: outbox and ingest statuses, raw JSON, reconcile | landlord, admin; reconcile admin-only | empty: no events; loading: rows pending; error: STALE_REJECTED amber with stored-vs-incoming seq, unknown status renders as text chip | outbox + inbox + restricted-spaces queries; reconcile mutation (no body) |
| `/audit` | Before/after diff, cursor pages, no edit affordances | admin | empty: no rows; loading: page pending; error: cursor exhausted shows end marker | cursor query {at,actor,action,entity,entityId,before,after} |
| `/users` | User management | admin | empty: none; loading: save pending; error: 409 last-admin, tenantId/propertyScope conditional requirement errors | users + properties; userSchema |

Inherited cross-cutting states for every screen: 401 redirects to `/login`, 403 renders the out-of-scope page, query retry once with no 4xx retry, offline fixture mode shows its banner and disables writes with a tooltip (14-Frontend:33, 14-Frontend:41).

### 3.3 DORMCARE-needed screens `[D]` (new; routes `[F]`)

| Route `[F]` | Purpose (source) | Roles (section 1.2) | Key states (empty, loading, error) | Data needs (entities; contract `[I]` to be written) |
|---|---|---|---|---|
| `/app/assets` | Register assets per unit/room/common area, current plus historical condition, repair history never deleted (Joint-Concept:128-133; G5-Proposal:45-47) | landlord, admin | empty: no assets registered; loading: list pending; error: 403 out-of-scope for tenant | Property Asset, Condition Record, Repair History (Joint-Concept:221-222, 232); query keys to be added to the contracts WP |
| `/app/damage` (list, new, `:reportId`) | Structured report intake plus status tracking REPORTED to VERIFIED to FOR REPAIR to REPAIRED to CLOSED (Joint-Concept:139-145) | landlord, admin; tenant create-only if C1 ratified | empty: "no reports" copy; loading: detail pending; error: field validation on category/date, 403 on tenant edit attempt | Damage Report, Issue Category, Damage Classification (Joint-Concept:223, 228-229) |
| `/app/inspections` (list, `:id`) | Move-in checklist baseline, move-out comparison, inspection request handling (Joint-Concept:156-164; 18-Merge:13) | landlord, admin | empty: no inspections yet; loading: comparison pending; error: request still PENDING shows outbox state, 409 stale on replay | Inspection, baseline references linked to tenancy (MASTER-PLAN D5 reading, cited at 10-WP-Ops:373) |
| `/app/repairs` | Repair action and cost per report, work order states (Joint-Concept:144; G5-Proposal:70) | landlord, admin | empty: FOR REPAIR queue empty; loading: save pending; error: cost missing or negative, cannot close before REPAIRED | Repair, Repair History (Joint-Concept:225, 232) |
| `/app/maintenance` | Recurring schedules, auto-generated tasks, overdue flags, 3-in-6-month recurrence flag per asset plus issue category (Joint-Concept:166-180; G5-Proposal:129) | landlord, admin | empty: no schedules configured; loading: task list pending; error: schedule interval invalid, overdue rendered as text chip with color, never color alone | Maintenance Schedule, Maintenance Task (Joint-Concept:226-227) |
| `/app/verified-charges` (queue plus form) | Verify tenant-caused damage, set amount and evidence, emit charge.verified (Joint-Concept:164; 18-Merge:15) | landlord, admin | empty: nothing pending verification; loading: emit in flight; error: classification not tenant-caused blocks charge, amount validation, emit failure offers retry with same eventId | Verified Charge (Joint-Concept:230), evidence refs |
| `/app/restrictions` (board) | Live RESTRICTED spaces with reason, eventId, seq, occurredAt; clearance history (Joint-Concept:194-200; 18-Merge:15) | landlord, admin read; clearance applied by event per C3 | empty: no restrictions; loading: status pull pending; error: seq conflict shown as stale warning, no manual force | Restriction/Clearance (Joint-Concept:231), spaceRef triple |

### 3.4 New-fused touches on inherited screens `[F]`

- Sidebar becomes one shell with three groups: RENTRACK module (Dashboard, Occupancy, Spaces, Tenancy, Billing, Statements, Payments, History), DORMCARE module (Assets, Damage, Inspections, Repairs, Maintenance, Verified Charges, Restrictions), Ops (Inbox, Audit, Users). Sidebar collapsed state persists (14-Frontend:29).
- Dashboard gains DORMCARE tiles: pending damage reports, overdue maintenance tasks. Restricted count and pending inbox already exist (14-Frontend:11). Tile copy `[F]`.
- Tenant nav (if C1 ratified): statements list plus damage submit. Everything else stays hidden and server-enforced (14-Frontend:7).
- `/occupancy` and `/tenancy` already consume restriction truth; no structural change, they just display reasons produced by DORMCARE events (14-Frontend:11, 14-Frontend:17).
- Demo Run 1/Run 2 entries on the dashboard stay as inherited (14-Frontend:11); they drive the screens speced in section 2.

### 3.5 Route count

12 inherited `[R]` + 7 DORMCARE `[D]` + 1 optional `/tenants` gap screen `[F]` (C2) = 19 or 20 routes. The 12 are frozen in structure (14-Frontend:11); the new ones are proposals until the build WP accepts them.

## 4. Wireframe specifications (key screens only)

Drawing instructions, block by block, top to bottom. No pixel dimensions, no spacing values, no font sizes: those are decided when the wireframes are drawn, using the tokens in section 5. Only four screens are specified; every other screen reuses the patterns below.

### 4.1 W1: Occupancy board (`/occupancy`) `[R]`

- W1-B1 Shell. Left sidebar (module groups from 3.4, collapse toggle), top bar with property selector, user menu with role label. `[R]` shell pieces: sidebarCollapsed, activePropertyId (14-Frontend:29). `[BRAND]` product name sits in the sidebar header.
- W1-B2 Page header. Title "Occupancy", one-line legend: AVAILABLE, OCCUPIED, RESTRICTED with swatch plus text label (never color alone, 14-Frontend:37).
- W1-B3 Summary strip. Three readouts: occupancy % (from dashboard summary), active over capacity, restricted count. Dense inline figures, no cards. `[R]` data 14-Frontend:17.
- W1-B4 Toolbar. groupBy toggle (unit or room), showRestrictedOnly checkbox, search input, stale badge when fetchedAt is over 15 minutes (pattern from spaces.available, 14-Frontend:33). View state lives in `occupancyView`, not server data (14-Frontend:29).
- W1-B5 Unit rows. One row per unit: unitCode (mono), floor, capacity, active, vacant (client-derived display only), restricted badge with count. Click toggles expansion.
- W1-B6 Room rows (expanded). roomCode, hasAc badge, capacity, active, status. Click toggles bed expansion.
- W1-B7 Bed space rows. spaceCode, roomCode, status chip with text label, active tenant or "Empty". Vacant rows carry an assign action that routes to `/tenancy` and sets highlightSpace.
- W1-B8 Restricted marker. Red hatch treatment plus reason tooltip quoting the DORMCARE reason verbatim. No status dropdown, no edit affordance: RESTRICTED is inbox-only (14-Frontend:11).
- W1-B9 States. Empty: single empty-state row per W-patterns (5.4). Loading: static "Loading rows..." text, no shimmer (CLAUDE:192). Error: server reason verbatim plus a link back when the error came from tenancy (14-Frontend:17). Offline: fixture banner from the shell, mutations disabled (14-Frontend:41).
- Demo note: the 4/6 master-vacancy moment and the six-occupant billing snapshot cannot both be shown at once; the demo orders them (10-WP-Ops:469).

### 4.2 W2: Billing run plus statement (`/billing`, `/statements/...`) `[R]`

Billing run:

- W2-B1 Step header. Two steps: 1 Charges, 2 Run. Current step highlighted with brand focus token; completed steps show a check glyph plus text. Wizard state (step, idempotencyKey per open, lastRunId) in `billingWizard` (14-Frontend:29).
- W2-B2 Charges table. Columns: label, scope chip, room (only when room scope), method, total PHP, allocation count, actions (14-Frontend:25).
- W2-B3 Charge form (drawer). cycleId, scope enum, roomId required iff room scope, method (5 frozen values), totalCentavos. Fixed-split subform: row per tenant or share, live-sum line (example copy `[F]`: "Sum 1,234.00 of 1,234.00"), submit disabled until exact (14-Frontend:17, 14-Frontend:21).
- W2-B4 Run panel. Cycle selector, "Run billing" button, idempotency key shown as mono caption (auto per wizard open, reused on retry), pending state disables the button (double-click safe, 14-Frontend:11).
- W2-B5 Result table. Columns: tenant, space, rent, utilities, total, status, statement link (14-Frontend:25). Above it: zero-variance badge, dupes-skipped note on rerun, A1 split summary 1100 / 1400 / 500 (14-Frontend:11, 01-PRD:48).
- W2-B6 States. Empty cycle: "No charges for this cycle yet." Loading: run button shows static pending text. Error: server rejection verbatim with ROLLBACK note; offline fixture disables run with tooltip (14-Frontend:41).

Statement:

- W2-B7 Header block. Property name plus codes, tenant, cycle dates, statement No, generated-at. `[BRAND]` product name slot in the print header.
- W2-B8 Lines table. Columns: item, scope chip, rule name, basis (for example 3000/6), amount right-aligned tabular-nums. Row expand reveals allocation inputs and params (14-Frontend:25).
- W2-B9 Golden trace block. Always present for the demo tenant: 4000 + 500 + 600 + 200 + 250 + 0 = 5550 with rule per line (01-PRD:49; 14-Frontend:11).
- W2-B10 Verified charge line. Individual line with evidence ref when the tenancy has one (14-Frontend:11, 18-Merge:15).
- W2-B11 Footer. Previous balance, total due, print button. If SUM(lines) != total, replace the footer action with the MISMATCH-do-not-print banner (14-Frontend:45).
- W2-B12 States. Empty: no statement for cycle. Loading: static text. Error: 403 tamper notice for tenants (14-Frontend:17). Immutable: no edit controls anywhere (14-Frontend:11).

### 4.3 W3: Damage report plus verification (`/app/damage`, `/app/verified-charges`) `[D]`

- W3-B1 List header. Title, status filter chips (REPORTED, VERIFIED, FOR REPAIR, REPAIRED, CLOSED) each chip carries its text label, plus issue-category filter. Status chain source: Joint-Concept:139.
- W3-B2 Report rows. occurredAt, spaceRef (unit/room/common), asset, issue category, classification, reporter, status chip, detail link. Mono for codes (14-Frontend:37).
- W3-B3 Intake form. Fields in source order: unit, room or common area, asset, issue category, description, date, optional photo evidence (Joint-Concept:142). Submit uses the shared form contract: Hook Form plus Zod, onBlur validation, values preserved on 409 (14-Frontend:7, 14-Frontend:21).
- W3-B4 Detail header. Report id, spaceRef, status chain rendered as five labeled steps with the current step emphasized; text labels always (never color alone).
- W3-B5 Description and evidence block. Description text, photo thumbnails as plain bordered images, upload state text. No lightbox animations.
- W3-B6 Classification block. Four values exactly: Normal wear, Existing damage, Tenant-caused damage, Undetermined, each with its meaning line from the source table (Joint-Concept:149-154). Undetermined shows "Requires inspection before responsibility is recorded."
- W3-B7 Verification panel (landlord/admin only). Shown only for tenant-caused classification (18-Merge:15). Fields: amountCentavos, evidence refs, verifiedBy, verifiedAt (auto), then "Verify and send charge" which emits charge.verified with a stable eventId.
- W3-B8 Emit result. Three outcomes rendered as status rows: APPLIED (ok token), DUPLICATE_IGNORED (info token, bill unchanged note), STALE_REJECTED (stored vs incoming seq shown; token choice deferred to the 6.3 tension note). Statuses from 14-Frontend:11; token pairings from 14-Frontend:37.
- W3-B9 States. Empty list: "No damage reports." plus the create action (tenant or landlord). Loading: static text per section. Error: field errors inline via setError; emit failure offers "Retry" that reuses the same eventId (idempotency pattern from 14-Frontend:17). Tenant viewing: read-only, no verification panel (C1).

### 4.4 W4: Restriction and clearance (`/app/restrictions` plus blocks on `/occupancy`, `/tenancy`) `[D]`

- W4-B1 Board header. Title, counts: restricted now, cleared in last 30 days. Filter by property.
- W4-B2 Restricted rows. spaceRef triple (unit, room, space), reason (verbatim), eventId (mono, truncated with expand), seq, occurredAt, source label DORMCARE, current state chip.
- W4-B3 Space detail panel. Current status, restriction timeline (restricted at, seq, reason; cleared at, seq when applicable), link to the asset or damage report behind it when known `[I]` (join not specified in sources).
- W4-B4 Clearance display. Clearance arrives as an event; the board shows it as history. No manual force-Available button (decision C3).
- W4-B5 Assignment block (on `/tenancy`). Attempting to assign into a restricted space renders the server 409 SPACE_RESTRICTED reason verbatim with a fix action linking to the restriction detail, and the form keeps every entered value (14-Frontend:17, 14-Frontend:49).
- W4-B6 Occupancy echo. The same space shows the red hatch plus reason tooltip on the grid (W1-B8), so the restriction is visible from both modules without navigation.
- W4-B7 States. Empty: "No restricted spaces." Loading: static text. Error: seq conflict shows as stale warning with both seq values (pattern from 14-Frontend:17 STALE display); audit rows append regardless (18-Merge:15, one tx plus audit).

## 5. Design rules

### 5.1 Standing constraints (apply everywhere) `[R]` workspace law

- Information-dense; no decorative card or pill chrome; no light-gray subtitle lines above sections; minimal copy (CLAUDE:191).
- No continuously repainting CSS animations: no pulse, shimmer, blur, or spinners; they peg CPU on high-refresh displays (CLAUDE:192). Loading states are static text.
- No em dashes in any copy, agent-facing or teammate-facing (CLAUDE:23, CLAUDE:179; workspace AGENTS.md:119).
- Before any real component work on a non-trivial screen, static mocks get built, published, and picked first (CLAUDE:190). This file's wireframe blocks are the input to those mocks.

Reconciliation note `[I]`: the frozen token list includes a card radius (14-Frontend:37). Radius stays for functional containers (drawer, tooltip, badge); the ban is on decorative card grids wrapping rows. Rows live in tables with 1px line borders.

### 5.2 Tokens

Inherited, frozen `[R]` (14-Frontend:35-37): ink #111827, paper #FFFFFF, wash #F3F4F6, line #E5E7EB, brand #1D4ED8, brand-ink #1E3A8A; status pairs ok #15803D on #DCFCE7, warn #B45309 on #FEF3C7, muted #4B5563 on wash, bad #B91C1C on #FEE2E2, info #1D4ED8 on #DBEAFE; font-sans Inter system-ui; mono for codes/refs/txn; radius 0.5rem cards and 0.375rem inputs; 1px line borders; 2px brand focus ring; tables text-sm, headers text-xs uppercase muted; formatPHP Intl en-PH 2dp, tabular-nums, right-aligned peso columns, never floats.

Dark theme `[F]`: 14-Frontend:29 records "theme light defense-only, dark deferred", and 14-Frontend:35 requires a Decisions-log entry for any new color. This spec proposes dark as the primary product theme for the fused brand, so it needs that decision entry before implementation. Proposed mapping (proposal only, hue-parity with the inherited palette, all values subject to the decision entry):

| Token | Light (frozen) | Dark proposal `[F]` |
|---|---|---|
| ink (primary text) | #111827 | #F3F4F6 |
| paper (app background) | #FFFFFF | #111827 |
| wash (subtle fill, table header) | #F3F4F6 | #1F2937 |
| line (1px borders) | #E5E7EB | #374151 |
| brand (links, focus) | #1D4ED8 | #3B82F6 |
| brand-ink (brand text on tint) | #1E3A8A | #BFDBFE |
| ok | #15803D on #DCFCE7 | #4ADE80 on #064E3B |
| warn | #B45309 on #FEF3C7 | #FBBF24 on #78350F |
| muted | #4B5563 on wash | #9CA3AF on #1F2937 |
| bad | #B91C1C on #FEE2E2 | #F87171 on #7F1D1D |
| info | #1D4ED8 on #DBEAFE | #60A5FA on #1E3A8A |

Rules carried across themes: status color is always paired with a text label, never color alone (14-Frontend:37); status text contrast meets WCAG AA `[F]`; print stays black-on-white 11pt regardless of theme (14-Frontend:45); formatPHP, mono codes, tabular-nums, borders, radius, and focus ring are theme-independent (14-Frontend:37). No arbitrary values outside print CSS (14-Frontend:35).

### 5.3 Density and layout rules `[F]`, grounded in 5.1 and 14-Frontend:25

- One screen = header, optional summary strip, toolbar, primary table or grid, detail drawer. No hero sections, no marketing blocks.
- Tables carry the load: sticky sortable headers, data-testid per column, server pagination except statement lines (client-side) (14-Frontend:25, 14-Frontend:7).
- Drawers for create/edit detail; inline errors next to fields; no full-page modal for a four-field form.
- Codes, eventIds, txn refs, spaceRefs render in mono; money right-aligned in tabular-nums.
- Chips and badges are rectangles with radius, text label always visible. No pill clouds.

### 5.4 Empty, loading, error, and offline copy rules `[R]` rules plus `[F]` strings

- Every table renders an empty-state row, never a blank body (14-Frontend:25). Empty copy pattern `[F]`: what is absent, plus the one action that creates it. Proposed strings: "No units for this property yet. Create units under Spaces." / "No damage reports. Submit a report when something breaks." / "No restricted spaces." / "No statements for this cycle yet." All proposed, none sourced.
- Loading copy `[F]`: static text ("Loading rows..."), tied to the no-animation rule (CLAUDE:192). No shimmer, no skeleton pulse, no spinner components.
- Error copy `[R]`: server 409 reason shown verbatim plus a fix action (14-Frontend:49); typed `{code, message, field?, existingId?}` drives setError or toast (14-Frontend:33); 401 redirects to /login; 403 renders the out-of-scope page; 429 shows cooldown with no-retry (14-Frontend:33, 14-Frontend:17). Field errors never wipe entered values (14-Frontend:21).
- Offline copy `[R]`: banner text "OFFLINE FIXTURE MODE", writes disabled with tooltip, replay-in-live note (14-Frontend:41). `[BRAND]` prefix slot if the brand pack names the product in the banner.
- Statement guard copy `[R]`: "MISMATCH-do-not-print" replaces the print action (14-Frontend:45).
- Badge copy `[R]`: recheck badge when available-spaces is over 15 minutes stale (14-Frontend:17); seed banner, reconcile 24h warning (14-Frontend:11).

### 5.5 Brand plug-in points `[BRAND]`

Values come from V2 `04-brand-pack.md` and `05-naming-candidates.md`; deliberately not read here, per the swarm instruction to mark slots without depending on them (13-ui-ux-spec section 0). The product name, short mark, and any logo asset land in exactly these slots, and nowhere else:

1. Sidebar header in the app shell (all screens).
2. Login page title above the form.
3. Document title and favicon (static dist, 14-Frontend:7).
4. Print statement header line (14-Frontend:45 header block).
5. Offline fixture banner prefix (14-Frontend:41).
6. Seed banner label on the dashboard (14-Frontend:11).

Naming context: the repo-name decision D2 still proposes `RENTRACK-DORMCARE` with a rename if the merged product gets a name (MASTER-PLAN:49). Until the brand pack lands, all copy in this file uses "the fused product" and does not pick a name.

## 6. Validation and error-message rules

### 6.1 Inherited catalog (frozen, apply to every form) `[R]`

- Every mutating form uses React Hook Form plus the Zod resolver, with server re-validation as the single authority; the frontend imports the same schemas from `02-contracts/zod-schemas`, no forks (14-Frontend:7).
- Validation runs onBlur; values are preserved on 409; server field errors map through setError (14-Frontend:21).
- Shared schemas: centavosSchema (integer >= 0, max 9999999999), codeSchema per level, staySchema (moveIn <= expectedMoveOut, no moveIn past cycle end) (14-Frontend:21).
- Method and scope unions are frozen strings; a sixth method is a contract `/v2/` bump, never a frontend-only option (14-Frontend:21).
- Fixed-split subform live-sums and blocks submit until exact (client and server) (14-Frontend:21, 14-Frontend:17).
- Per-form schemas as documented: unitSchema, roomSchema, bedSchema, assignSchema, transferSchema, closeSchema, chargeSchema, runSchema, paymentSchema, userSchema (14-Frontend:17).

### 6.2 DORMCARE forms `[F]`, built on the same catalog

- Use the identical pattern: Hook Form plus Zod, onBlur, values preserved, server authority (14-Frontend:7 applied to new screens). Schemas do not exist yet; they belong in the contracts WP alongside the event catalog (18-Merge:19). No schema is invented in this file.
- Field requirements that sources do state, to be encoded: damage report fields unit, room or common area, asset, issue category, description, date, optional photo (Joint-Concept:142); classification enum exactly the four values (Joint-Concept:149-154); verified charge requires classification tenant-caused, amountCentavos >= 0, verifiedBy, verifiedAt, evidence ids, eventId, seq (18-Merge:15); restriction requires the spaceRef triple, reason, eventId, seq, occurredAt (18-Merge:15).
- Idempotency rule for emits: retries reuse the same eventId; the server answer (APPLIED, DUPLICATE_IGNORED, STALE_REJECTED) is displayed, never re-derived client-side (18-Merge:17).

### 6.3 Error code to UI treatment `[R]`

| Code | Treatment | Source |
|---|---|---|
| 401 | Redirect to /login | 14-Frontend:33 |
| 403 | Out-of-scope page; tenant tamper on statement shows 403 plus notice | 14-Frontend:33, 14-Frontend:17 |
| 409 OVERLAP / CAPACITY / RESTRICTED (tenancy) | Inline under the field, server message verbatim, fix link, values kept | 14-Frontend:17, 14-Frontend:49 |
| 409 SPACE_RESTRICTED (assignment) | Block with reason plus link to restriction detail | 01-PRD:52, 14-Frontend:11 |
| 409 delete soft-block (spaces) | Show server count of active stays, no deletion | 14-Frontend:11 |
| 409 DUPLICATE_TXN | Link to the existing payment row | 14-Frontend:17 |
| 409 last-admin (users) | Block with verbatim reason | 14-Frontend:11 |
| 409 STALE_REJECTED (ingest) | Text chip plus stored vs incoming seq. Source tension, not resolved here: 14-Frontend:17 says amber, the token table at 14-Frontend:37 maps STALE to the bad pair. Pick one in the decision entry for 5.2 | 14-Frontend:11, 14-Frontend:17, 14-Frontend:37 |
| 422 field error | setError on the field, values preserved | 14-Frontend:21, 14-Frontend:33 |
| 429 | Cooldown message, no retry offered | 14-Frontend:17 |
| DUPLICATE_IGNORED (200) | Info token plus "bill unchanged" note | 14-Frontend:11 |
| SUM mismatch (statement) | MISMATCH-do-not-print banner, print hidden | 14-Frontend:45 |

Toast rules `[R]`: toasts live in the UI store with kind and message (14-Frontend:29); server reasons stay verbatim inside them (14-Frontend:49).

## 7. Deliberately skipped

- High-fidelity mockups, polished visual comps, and final artwork. This file delivers block-by-block wireframe specs only; mocks happen later under the pick-first rule (CLAUDE:190), after the brand pack lands.
- All animations and motion design: no page transitions, no skeleton shimmer, no spinners, no pulse (CLAUDE:192). Loading is static text.
- Pixel specs: no dimensions, grids, breakpoints, or type scale here; those belong to the drawing and implementation passes.
- Responsive and mobile layouts `[I]`: the demo targets a projector and a static dist (14-Frontend:7, 14-Frontend:41), so the spec is desktop-first; no source requires mobile, and none was found.
- A theme toggle `[F]`: dark is proposed as the single primary theme; a light/dark switch and the persisted theme flag stay deferred beyond what 14-Frontend:29 already carries. Print is always light (14-Frontend:45).
- Icon library, illustration set, onboarding coach marks, empty-state mascots: decorative, banned by 5.1.
- Public-facing pages: no vacancy listings, marketplace, or marketing site (Joint-Concept:265-270; 01-PRD:42-44).
- Notification systems, push, email templates, chat: not in any source (not found).
- Drag-and-drop interactions on the occupancy board `[I]`: the source specifies a grid with counts, not a drag surface (14-Frontend:11).

## 8. Open decisions this file depends on

1. Brand name and tokens: V2 `04-brand-pack.md` and `05-naming-candidates.md`; slots listed in 5.5. Repo name D2 still open (MASTER-PLAN:49).
2. Dark theme: decision-log entry required (14-Frontend:35) and explicit supersession of "dark deferred" (14-Frontend:29).
3. C1: tenant damage intake vs statements-only nav (Joint-Concept:141 vs 14-Frontend:7).
4. C2: tenant master-data screen gap, or seed-only tenants (14-Frontend:11, 14-Frontend:17).
5. C3: clearance stays event-applied and read-only in RENTRACK.
6. Maintenance role: reuse landlord/admin (recommended) or extend the role enum with a contract change (section 1.2).
7. Backend shape for the fused UI: one API or two peers behind one shell; owned by the architecture and contracts WPs (18-Merge:31 not reopened here).
8. DORMCARE query keys, schemas, and OpenAPI paths: to be written in the contracts WP; nothing exists yet for these screens (not found in the sources read here).

## 9. Not-found register

- No DORMCARE UI document, route list, or frontend plan exists anywhere under `DBMS/Project/02-DORMCARE-Group5/`; their material is the 14-slide proposal (G5-Proposal entire).
- No dark-theme token values on file in any source; the table in 5.2 is a proposal.
- No screen for tenant CRUD in the 12-route list (14-Frontend:11).
- No dedicated maintenance role in any role enum (14-Frontend:7, 14-Frontend:11).
- No accessibility audit, no design-system doc, no icon or typography spec beyond the token line (14-Frontend:37).
- No mobile or responsive requirement stated anywhere in the sources read for this file.
- V2 `04-brand-pack.md` and `05-naming-candidates.md` exist on disk but were deliberately not read: the swarm instruction is to mark plug points without depending on them. Slots are marked, never filled.
