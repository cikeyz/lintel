# C11 - UI Spec v2 for Lintel: palette, type, voice, navigation

Status: DRAFT 2026-10-02. Writer agent, consolidation swarm. Write scope: this file only; everything else read-only.
Updated 2026-10-02 (fix wave): Option B locked (Lintel Ledger / Lintel Upkeep); reconcile badge dropped; module naming resolved and removed from the to-decide register; notification-outbox rows marked internal; mono ID list de-wired for fusion. Updated 2026-10-03 (RV1 RV-D11b): to-decide items 7 and 8 repointed from stale C07 line numbers (C07:124/116/123, which now hold B-03/A-15/B-02) to the correct C07 row IDs.

Context: ONE fused software named Lintel, single app, single UI (D9 = B, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:361`; Lintel locked, `18-lintel-decided.md:3`). The brand guide is the brand authority (`DBMS/Project/04-Joint-Project/docs/06-brand/brand-guide.md`, locked 2026-10-02, guide:3).

Slot note [flag to coordinator]: `C07-fix-register.md:7` maps UI/UX consolidation to C06 and C11 to build/implementation. This file was requested as `C11-ui-brand.md` and follows that instruction. Rename or re-slot if the target map is authoritative.

Numbering note: the task named `16-taglines.md` under `DBMS-MERGED-PROJECT-BLUEPRINT-V2/`; the file on disk is `DBMS-MERGED-PROJECT-BRANDING/16-taglines.md` (probed 2026-10-02). Cited below by its real path.

## 0. How to read

Provenance tags, inherited from `13-ui-ux-spec.md:10-16`:

- `[R]` RENTRACK-inherited, carries `file:line`.
- `[D]` DORMCARE-needed, cited.
- `[F]` new-fused proposal, needs ratification.
- `[INF]` inference, not written in any source. This is the tag this file adds, per task instruction.
- `[TO-DECIDE]` open question, named explicitly, no default smuggled in.
- `[CALC]` computed in this session (script), method stated in place.

Superseded input: `13-ui-ux-spec.md` (V2 branch-A planning) is superseded input, cited throughout as the thing being revised, not as live authority. Its screen inventory, wireframe blocks, and validation rules survive (section 5); its token table and dark-first proposal do not (section 1).

Citation aliases (paths relative to `D:\OneDrive\Documents\University\4th-Year\1st-Sem`):

- 13 = `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/13-ui-ux-spec.md`
- 16 = `.commandcode/plans/DBMS-MERGED-PROJECT-BRANDING/16-taglines.md`
- 18 = `.commandcode/plans/DBMS-MERGED-PROJECT-BRANDING/18-lintel-decided.md`
- C07 = `.commandcode/plans/DBMS-MERGED-PROJECT-CONSOLIDATION/C07-fix-register.md`
- guide = `DBMS/Project/04-Joint-Project/docs/06-brand/brand-guide.md`
- 14-Frontend = `DBMS/Project/01-RENTRACK-Group4/14-Frontend-Plan.md`

## 1. Palette applied to the documented screens

### 1.1 Stance: light-first, dark mode explicitly open

The brand guide is a light palette: off-white plaster is the page and card background (guide:28). The old spec proposed dark as the primary theme (13:387-401), which contradicts both the frozen note "theme light defense-only, dark deferred" (14-Frontend:29) and the open conflict C07:119 (B-04: two specs, opposite dark stances, one decision entry required).

Proposal `[F]`: **light-first**. The plaster background is the product theme; the old dark table (13:389-401) is retired here, not carried.

`[TO-DECIDE]` **Dark mode is not decided by this file.** It stays open pending the decision entry that 14-Frontend:35 requires for any new color, per 13:486 and C07:119. Nothing in this file bans a dark theme later; nothing in it builds one.

### 1.2 Hex to use map

Guide rows: guide:25 (Primary, slate), guide:26 (Secondary, concrete), guide:27 (Accent, terracotta), guide:28 (Background, plaster), guide:29 (Success, sage), guide:30 (Warning, amber).

| Hex | Role (guide) | Applies to (documented screens) |
|---|---|---|
| #2F4156 | Headers, navigation, wordmark (guide:25) | Sidebar shell and top bar (W1-B1, 13:319); page headers (W1-B2, 13:320); table header fills replacing `wash` (14-Frontend:37); login title area (slot 2, 13:427); wordmark text (slot 1, 13:426); primary body text candidate (see 1.4) |
| #C2603F | Key actions (guide:27) | Primary action buttons across all screens: "Run billing" (W2-B4, 13:337), "Verify and send charge" (W3-B7, 13:358), assign/submit/save drawers (13:409), print button (W2-B11, 13:347), active nav marker, focus ring candidate `[INF]` |
| #F6F3EE | Page and card backgrounds (guide:28) | App background (replaces paper #FFFFFF, 14-Frontend:37); drawers, empty-state rows, statement screen background |
| #C8C3BA | Borders, dividers, secondary surfaces (guide:26) | 1px line borders (14-Frontend:37); row dividers; secondary surface fills (summary strip W1-B3, toolbar W1-B4); table header background alternative `[INF]` |
| #6B8F71 | Paid, available, cleared (guide:29) | Status pairs `ok`: AVAILABLE, paid, APPLIED, SENT, ACKED, cleared-after-restriction (14-Frontend:37); zero-variance badge (W2-B5, 13:338) `[INF]` |
| #D9A441 | Overdue, restricted, needs review (guide:30) | Status pairs `warn`: overdue bills (13:281), RESTRICTED spaces (W1-B8, 13:326), PENDING notification-outbox rows (13:295), STALE_REJECTED `[TO-DECIDE, see 1.3]`, overdue maintenance tasks (13:304), recheck badge over 15min (13:420) `[INF]` |

Task mapping note: the slate/terracotta split is the guide's logo direction - slate structure, terracotta beam hero and key actions (guide:25-27, 45); adopted. Applied `[INF]`: slate owns chrome (header, nav, wordmark), terracotta owns interactive emphasis (buttons, links, focus). `[TO-DECIDE]` remains only for control-level token application: guide:25 lists "primary buttons" under slate, so confirm the primary-button mapping before tokens lock.

### 1.3 Conflicts with the frozen inherited tokens

Every row below needs a Decisions-log entry (14-Frontend:35: new color requires one). Each is a real conflict, not a restyling.

1. RESTRICTED is red in the frozen map (`bad` #B91C1C, 14-Frontend:37) and the wireframes say "red hatch" (W1-B8 13:326, W4-B6 13:369, flow 13:95). The guide puts restricted under amber (guide:30). Proposal `[F]`: restricted renders amber (fill or hatch in #D9A441 with slate reason text), keeping the text label rule (14-Frontend:37). Red hatch wording is amended, not preserved.
2. Overdue: frozen map sends overdue to `bad` red (14-Frontend:37); guide:30 sends it to amber. Proposal `[F]`: amber, matching guide:30.
3. STALE_REJECTED: unresolved before this file (13:463 documents amber-vs-bad tension). Amber now fits "needs review" (guide:30) `[INF]`, but the choice stays `[TO-DECIDE]`.
4. Links and focus: the frozen `brand` #1D4ED8 and focus ring (14-Frontend:37) are blue, and blue is not in the Lintel palette. `[TO-DECIDE]`: slate links with terracotta focus ring is the proposal `[INF]`.
5. Info token (DUPLICATE_IGNORED, clearance, info chips, 14-Frontend:37): no Lintel hue covers "info". `[TO-DECIDE]`.
6. Muted text (unpaid future-due, 14-Frontend:37): no Lintel hex is a muted text color; #C8C3BA is a surface color and reads at 1.58:1 on plaster `[CALC]`, unusable as text. `[TO-DECIDE]`.
7. Error / destructive (409 `bad` states, 13:454-467): the guide has no red. `[TO-DECIDE]`: either a derived brick red in the terracotta family or terracotta itself for destructive emphasis; do not invent a hex silently.
8. Ink (body text #111827, 14-Frontend:37): no text hex in the guide. Slate at 9.43:1 on plaster `[CALC]` is the natural candidate `[INF]`, still `[TO-DECIDE]` because it doubles as chrome.

Not conflicted, carried as-is: status color never alone (14-Frontend:37); print black-on-white 11pt regardless of theme (14-Frontend:45, 13:403); formatPHP Intl en-PH 2dp, right-aligned, never floats (14-Frontend:37); mono for codes/refs/txn (14-Frontend:37); radius, 1px borders (14-Frontend:37).

### 1.4 Contrast checks `[CALC]`

Method: WCAG 2.x relative luminance and contrast-ratio formulas, computed by script in this session against plaster #F6F3EE (or as noted). Reproducible; not lifted from any source.

| Pair | Ratio | Reading |
|---|---|---|
| slate #2F4156 on plaster | 9.43:1 | passes AA normal text |
| white on slate | 10.44:1 | passes; safe for nav/top-bar labels |
| terracotta #C2603F on plaster | 3.77:1 | fails AA normal text (4.5), passes large text and UI components (3.0) |
| white on terracotta | 4.17:1 | fails AA normal text; button labels need large/bold text or a darker shade `[TO-DECIDE]` |
| sage #6B8F71 on plaster | 3.28:1 | fails AA normal text; use as chip fill with dark text, or darken for text `[TO-DECIDE]` |
| amber #D9A441 on plaster | 2.03:1 | fails all text thresholds; amber must be a fill/hatch, never body text `[TO-DECIDE]` |
| concrete #C8C3BA on plaster | 1.58:1 | fine for decorative dividers; fails the 3:1 non-text floor for input borders that carry meaning `[TO-DECIDE]` |

Rule proposal `[F]`: status hues appear as fills, swatches, and chips with slate or white text and an always-visible text label (the label rule already exists, 14-Frontend:37). This resolves amber and sage without new hexes.

## 2. Typography

Source: guide:36-41.

- Family: Manrope, DM Sans, or Work Sans for headings (guide:38); body stays in the same family, one family total (guide:39). `[TO-DECIDE]` which of the three; the guide lists options and does not pick (guide:38, restated 18:25). Whichever is picked must be probed for tabular-figure support before lock `[INF]`; this file claims no font feature it has not probed.
- Numbers and billing tables: a font with clear tabular figures, because statements are number-heavy (guide:40). Concrete rule `[F]`: `font-variant-numeric: tabular-nums` on every money column and statement line amount. This inherits rather than replaces: tabular-nums already required at 14-Frontend:37, 13:344 (statement lines), 13:410 (density rule).
- Wordmark: sturdy sans, lowercase or sentence case, no decorative type (guide:41, guide:45). Renders as `lintel` in the sidebar header slot (slot 1, 13:426) and above the login form (slot 2, 13:427) `[INF]`.
- Superseded: `font-sans Inter system-ui` (14-Frontend:37, restated 13:385) yields to the guide family. Type scale, sizes, and pixel values stay out of scope (13:315, 13:475).
- Carried `[INF]`: mono stack for codes, record refs, txn refs, spaceRefs (13:410, 14-Frontend:37). Functional, not brand; the guide is silent on mono (guide:36-41).
- Tagline placement: at most once, on the login or about line (16:125). The guide carries four taglines (guide:16-19); pick is a brand-owner call `[TO-DECIDE]`.

## 3. Voice applied to the copy catalog

### 3.1 Rules in force

- Guide voice table (guide:49-54): plain and steady, example "Optimize your occupancy workflow" -> "See who is in which room." (guide:51); specific and human, example "Overdue payment detected" -> "Rent is 5 days late for Room 2." (guide:52); short sentences, no jargon (guide:53); warm but not chatty (guide:54).
- Background (16-taglines.md, name-agnostic section): plain / accountable / calm tests (16:106-109); landlord UI terse and action-first, tenant UI slightly warmer (16:112-113); empty and error states specific and fix-linked with error vocabulary kept verbatim (16:114); money without alarm (16:119); damage without alarm (16:121). Where 16 cites the old brand pack, the brand pack is superseded input; the guide governs.
- Hard limits that voice may not override: server 409 reasons shown verbatim plus a fix action (13:417, 14-Frontend:49); typed error codes drive setError/toast (13:417); no em dashes, no emoji, no color-alone status, no blame verbs, no fairness or legal claims (13:378, 16:123).
- Out of scope: notifications, email, push (13:480), so no notification copy is written here.

### 3.2 Copy catalog before and after

Inherited strings with their cites; changes are `[F]` unless marked KEEP.

| Surface | Old string (cite) | Applied copy | Note |
|---|---|---|---|
| Empty, spaces | "No units for this property yet. Create units under Spaces." (13:415) | KEEP | already plain, absent-plus-action (13:415 rule) |
| Empty, damage | "No damage reports. Submit a report when something breaks." (13:415) | KEEP | warm but not chatty (guide:54) |
| Empty, restrictions | "No restricted spaces." (13:415, 13:370) | KEEP | specific, no alarm |
| Empty, statements | "No statements for this cycle yet." (13:415) | KEEP | |
| Empty, billing cycle | "No charges for this cycle yet." (W2-B6, 13:339) | "No charges for this cycle yet. Add a charge to run billing." `[F]` | adds the one action the pattern requires (13:415) |
| Empty, repairs queue | "FOR REPAIR queue empty" (13:296) | "Nothing in repair now. Verified damage lands here." `[F]` | plain, names the next stage (guide:53, 16:121) |
| Empty, inspections | "no inspections yet" (13:295) | "No inspections recorded. The move-out checklist creates the first one." `[F]` | absent plus action |
| Loading (all) | "Loading rows..." (13:416, 13:327) | KEEP | static text, no shimmer (13:416) |
| Dashboard tiles | tile copy `[F]` (13:304) | "3 statements past due, oldest 5 days." `[F]` | specific and human (guide:52), count plus age instead of a status alarm `[INF]` |
| Billing live-sum | "Sum 1,234.00 of 1,234.00" (W2-B3, 13:336) | KEEP plus one clause: "Submit unlocks when these match." `[F]` | shows basis and next step (16:114) |
| 409 duplicate txn | link to existing payment (13:461) | "Not recorded: this transaction reference already exists. Open the existing payment." `[F]` | fact, reason, one action; code text stays verbatim (13:417) |
| Bill state, past due | derived state label (13:281) | "past due" label KEPT; the human sentence ("Rent is 5 days late for Room 2.", guide:52) belongs on the detail view where a room is in scope `[INF]` | aggregate rows cannot name a room without lying |
| Offline banner | "OFFLINE FIXTURE MODE" (13:418) | KEEP verbatim (14-Frontend:41), brand prefix slot (13:418) | frozen |
| Statement guard | "MISMATCH-do-not-print" (13:419) | KEEP verbatim (14-Frontend:45) | frozen |
| Recheck / seed badges | (13:420) | KEEP | reconcile badge retired with the reconcile job; internal consistency is enforced by transactions and the worker |

Guide example 1 ("Optimize your occupancy workflow" -> "See who is in which room.", guide:51) has no matching string in the old catalog: the old spec bans hero and marketing copy outright (13:407) and no such line was found `[INF]`. The rule applies prospectively to login copy, page subtitles, and any deck-to-UI carry-over.

### 3.3 State rules under voice

- Empty: what is absent plus the one action that creates it (13:415), in short sentences (guide:53).
- Loading: static text only (13:416).
- Error: verbatim server reason plus fix action, values preserved (13:417); our wrapper sentence is calm, no alarm adjectives (16:119).
- Tenant surfaces: slightly warmer, same facts, no tagline inside transactional screens (16:113, 16:125).
- Damage surfaces: fixed stage names REPORTED / VERIFIED / FOR REPAIR / REPAIRED / CLOSED (13:352), "verified charge" phrasing, no blame verbs (16:121).

## 4. Module naming and navigation

Source: guide:56-65. Locked 2026-10-02: Option B - Lintel Ledger (rental/billing) and Lintel Upkeep (care) (guide:65); K-04 closed.

### 4.1 Where module names land

The shell has three sidebar groups (13:303). Group labels are the only navigation text that changes:

| Sidebar group | Contents (13:303) | Label (locked, Option B; guide:63-65) |
|---|---|---|
| Money module | Dashboard, Occupancy, Spaces, Tenancy, Billing, Statements, Payments, History | Lintel Ledger |
| Care module | Assets, Damage, Inspections, Repairs, Maintenance, Verified Charges, Restrictions | Lintel Upkeep |
| Ops | Inbox, Audit, Users | unchanged |

Other touch points, all presentation-only `[INF]`:

- Sidebar header wordmark: `lintel` (slot 1, 13:426); module names are group headers under one wordmark, never a second logo (guide:45, guide:71).
- Restriction board source label currently "DORMCARE" (W4-B2, 13:365): becomes Lintel Upkeep (locked) `[F]`.
- Dashboard tile groupings (13:304) and tenant nav (13:305) carry no module name today; add none `[INF]`.
- Print statement header (slot 4, 13:429), document title and favicon (slot 3, 13:428), offline banner prefix (slot 5, 13:430), seed banner label (slot 6, 13:431): these carry the product name Lintel, not a module name.

### 4.2 What naming does not touch

Routes stay flat under `/app` with sidebar grouping by module, no nested prefix (13:268). Roles and guards unchanged (13:38-41). Query keys and column lists unchanged (13:272-287). No contract, schema, or event change follows from a label `[INF]`. Names are locked (Option B, guide:65): Lintel Ledger and Lintel Upkeep; K-04 closed.

### 4.3 Trade-off recorded

- Option B was picked (guide:65): Lintel Ledger and Lintel Upkeep read as two halves of one product, which fits D9 = B (MASTER-PLAN.md:361); the accepted cost is that nav labels decouple from legacy documents that still say RENTRACK / DORMCARE `[INF]`.
- Tension recorded: the superseded brand-pack voice section said RENTRACK and DORMCARE survive as subsystem labels in nav (16:104); the guide's Lintel-prefixed names win (guide:60-65). Under the lock (18:3), 16:104 stays background only `[INF]`.

## 5. What of the old UI spec survives unchanged

### 5.1 Survives as written (cite preserved)

| Item | Cite | Note |
|---|---|---|
| Screen inventory, 12 inherited routes | 13:272-287 | structure frozen (13:311) |
| DORMCARE screen set, 7 new plus optional `/tenants` | 13:289-311 | route proposals unchanged |
| Route namespace, flat `/app` with sidebar grouping | 13:268 | |
| Role model, guards, C1 / C2 / C3 conflicts | 13:34-59 | all three still open, plus C07:116 (B-01), C07:124 (B-09), C07:123 (B-08) |
| User flows, sections 2.1 to 2.10 | 13:61-260 | two color phrases amended, see 5.2 |
| Wireframe block structure W1 to W4 | 13:317-370 | block order and content survive; color-bearing blocks amended, see 5.2 |
| Density and layout rules | 13:405-411 | information-dense, tables carry the load, drawers for forms |
| Standing constraints | 13:374-381 | no decorative cards, no animations, no em dashes, pick-first mocks |
| Empty-state row rule, loading static text, error handling, offline banner, statement guard, badges | 13:413-420 | strings re-voiced per 3.2, rules unchanged |
| Validation catalog, inherited and DORMCARE forms | 13:437-450 | Hook Form plus Zod, onBlur, values preserved, server authority |
| Error code to UI treatment table | 13:452-469 | except the STALE row's color, which is `[TO-DECIDE]` (1.3) |
| Brand plug-in slot list (6 slots) | 13:422-431 | list survives; contents now fill with Lintel; `[BRAND]` token sweep owed per C07:193 (BR3-08) |
| Print rules | 14-Frontend:45 via 13:403 | black-on-white, 11pt, one statement per page |
| formatPHP, mono codes, tabular-nums, never floats | 14-Frontend:37 | |
| Deliberately-skipped list | 13:471-482 | except the dark-theme line, see 5.2 |

### 5.2 Amended under Lintel (small, explicit)

| Old item | Cite | Amendment |
|---|---|---|
| Token table, light and dark | 13:385-403 | replaced by section 1.2; the dark column (13:389-401) is retired |
| Dark as primary theme | 13:387, 13:477 | superseded by light-first (1.1); dark mode `[TO-DECIDE]` |
| `font-sans Inter` | 13:385 | replaced by the guide family (section 2) |
| Sidebar group labels RENTRACK / DORMCARE module | 13:303 | replaced per section 4.1 |
| "Red hatch" restricted marker | 13:95, 13:326, 13:369 | amber treatment per 1.3 |
| "Amber warning" in flow 2.9 | 13:237 | consistent with amber, keep |
| Token pairings in W3-B8 | 13:359 | Lintel tokens; STALE pairing `[TO-DECIDE]` |
| Empty and tile copy strings | 13:304, 13:339, 13:415 | re-voiced per 3.2 |
| A3 proof cite | 13:126 | corrects to `01-PRD:50`; `01-PRD:48` is A1 (verified 01-PRD:48-50; C07:125 B-10) |

## 6. To-decide register

1. Dark mode: light-first proposed; the dark question stays open and needs its decision entry (14-Frontend:29, 14-Frontend:35, 13:486, C07:119).
2. Font pick: Manrope, DM Sans, or Work Sans (guide:38, 18:25), then probe tabular figures before lock.
3. Missing hues: ink, muted text, info, link/focus, error or destructive (1.3 items 4 to 8).
4. Primary action color (control-level application only; the hero split is adopted per 1.2): slate per guide:25 vs terracotta per the task mapping.
5. STALE_REJECTED pairing: amber or bad (13:463).
6. Contrast handling: amber and sage as fills only; white-on-terracotta at 4.17:1 (1.4).
7. Carried open items: C1 tenant damage intake (13:57, C07 B-09), C2 tenant master screen (13:58), C3 clearance (13:59, C07 B-01), /inbox capability row (C07 B-08; corrected: landlord read, no reconcile capability). C07 cites are row IDs, not line numbers (the old C07:124/116/123 pointed at B-03/A-15/B-02 after the fix-wave renumber).
8. File slot: RESOLVED 2026-10-02 by the C07:7 target-map rebuild, which now assigns `C11-ui-brand.md` the UI spec, palette, type, voice, navigation, and brand slot and `C06-architecture.md` architecture/ADR/security/deployment. No C06 UI/UX slot conflict remains; no decision needed.

## 7. Limits and not-founds

- The brand guide carries no dark values, no error red, no link or focus treatment, no disabled state, no chart colors, no type scale, and no icon guidance (guide:21-45, entire file read). Nothing was invented to fill those gaps; each is `[TO-DECIDE]`.
- No pixel, spacing, grid, or breakpoint work was done, per task scope and 13:475.
- Contrast ratios in 1.4 are this session's computation, not a source claim.
- `16-taglines.md` cites the superseded brand pack throughout (16:5); only its name-agnostic voice section (16:100-125) was used, and as background under the guide.
- No availability, domain, or trademark claim is made anywhere here (guide:70, 18:33).
