# 04 - Brand Pack - Merged RENTRACK + DORMCARE Product Brand

Status: DRAFT v1 (2026-10-02). Decides nothing. Proposes the decision path, the asset set, and the rules.
Scope: the brand layer only (strategy, name path, visual identity, usage). Product requirements live in file 06 (fused product brief). Screen-level application lives in file 13 (UI spec). This file feeds both; it does not replace either.
Non-goals (per master plan deliberately-skipped list, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:150-155`): no market analysis, no competitor analysis, no business case, no ROI, no go-to-market. This pack covers product identity for a graded academic build, not a commercial launch.

Sources of record: `DBMS-MERGED-PROJECT-MASTER-PLAN.md` (_locked stack, repo plan, conventions); `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` (ecosystem story, audience, demo numbers); `DBMS/Project/01-RENTRACK-Group4/14-Frontend-Plan.md` (frozen tokens, routes, print rules); `ALERTO/ALERTO-Brand/` precedent (asset architecture, mock-first rule, clearance pattern). Line cites use the files as read 2026-10-02.

Workspace precedent note: ALERTO keeps a local-only brand repo with SVG concepts, a static mock sheet, name-clearance research, and a risk posture page (`ALERTO/ALERTO-Brand/README.md:7-34`, `brand-risk-posture.md:1-47`). This pack mirrors the lean parts (five-asset set, mock-first sheet, one-page clearance log, local-first working files) and skips the enterprise parts (registry-probe audit, Nice-class filing memo, 30-plus draft exploration, formal review log). Reasons are listed in section 6.

Conventions: hyphens only, no em dashes, no emoji anywhere Carl or the team sees (master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:217-223`; root `AGENTS.md:117-124`). Kebab-case filenames. Every claim traces to a file or is marked [INFERENCE].

---

## 1. Brand strategy brief

### 1.1 Positioning

One-line positioning (candidate wording, adopts the joint concept defense statement at `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:280-282`):

- "One rental home for shared student condos: RENTRACK runs the money and the beds, DORMCARE keeps the rooms livable, and the two agree on every peso."

What the brand is:

- A single product roof over two defendable systems. RENTRACK is the landlord's operational and financial system; DORMCARE is the property-condition and maintenance system (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:21-27`).
- The proof of the merge is the integration, not the logo: move-out inspection flow plus maintenance restriction and clearance flow (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:182-200`; master plan section 1.3 integration model at `DBMS-MERGED-PROJECT-MASTER-PLAN.md:31`).

What the brand is not (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:263-270`):

- Not a public Airbnb-style marketplace. Not a hardware or IoT play. Not a legal arbiter of damage responsibility. Not a claim about which utility-sharing policy is fair. The system applies the landlord's configured policy and shows its work (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:94-96`).

Name-status rule (locks the ambiguity early):

- The ecosystem name is UNDECIDED as of this draft. The repo placeholder stays `RENTRACK-DORMCARE` per master plan D2 (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:49`) until the naming decision in section 2 lands.
- RENTRACK and DORMCARE survive as subsystem names regardless of the ecosystem pick. They already appear in the proposal record, the joint concept, the demo script, and the integration contract vocabulary (`inspection-requests`, `verified-charges`, `space-restrictions`, `space-clearances` per master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:31`). Renaming the subsystems would churn every doc and the contract; the ecosystem name is the only open pick. [INFERENCE: subsystem-name freeze is recommended, not yet team-approved.]

### 1.2 Audience

Primary: the small landlord or property administrator running 1 to 10 shared condo units (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:11` and `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:21-27`).

- Reads statements, not schemas. Needs the 1205 split (1100/1400/500) and the 5550 statement to be explainable line by line to a tenant (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:98-120`).
- Configures allocation rules per charge; the product must never lecture about fairness, only apply the rule transparently (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:80-96`).

Secondary: the student tenant.

- Sees statements, balances, and their own space only (frontend plan tenant role is statements-only nav, `14-Frontend-Plan.md:7` and `14-Frontend-Plan.md:11`).
- PH context that shapes tone: bed-space and shared-room arrangements are normal (2-bedroom units at 5 to 6 occupants, 3-bedroom at 6, rooms with and without AC - joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:49-55`); amounts are in integer centavos rendered as PHP with 2dp (`14-Frontend-Plan.md:37`); copy uses plain Philippine English, peso-first, no slang in product surfaces.

Tertiary: maintenance staff or inspector (DORMCARE side), plus the defense panel (Engr. Oquindo and panelists) as the grading audience.

- The panel cares about the database story: flexible occupancy, transparent allocation math, condition history across changing tenants, REST-only integration (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:280-286`).
- Out of scope as brand audiences: condo admins, regulators, investors, the general public. No public listing surface exists in scope (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:263-270`).

### 1.3 Ecosystem story (the narrative every surface repeats)

Three sentences, same order everywhere (deck, README, demo script, file 06):

1. One condo unit holds many rental arrangements at once: solo studios, shared studios, private rooms, shared rooms, bed spaces (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:13-15`).
2. RENTRACK answers "who owes what": occupancy, recurring rent, configured utility splits, payments, statements (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:28-32`).
3. DORMCARE answers "is the space fit and who pays for damage": condition records, the REPORTED to CLOSED workflow, verified charges back to RENTRACK, restriction and clearance on spaces (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:123-145` and `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:186-200`).

Demo anchor (shared with file 06 and the demo script): Unit 1205, six occupants, 4/6 occupied example, the 3000/2400/900 split into 1100/1400/500, the 5550 statement, one move-out inspection with a verified charge, one restricted-then-cleared space (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:66`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:98-120`, `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:276-278`).

### 1.4 Voice and tone

Base rule (workspace standing rule, root `AGENTS.md:117-124`): direct, concrete, shared evidence only. Minimal copy. Information-dense.

Product voice (three traits, each with a test):

- Plain: short sentences, landlord vocabulary ("rent", "share", "balance", "damage", "repair"), no synonym rotation. Test: a first-year student can read any label aloud without stumbling.
- Accountable: every number shows its basis (rule name plus inputs, e.g. "3000/6" per frontend plan `14-Frontend-Plan.md:25`); every status pairs color with a text label, never color alone (frontend plan `14-Frontend-Plan.md:37`). Test: any peso figure on screen answers "how was this derived" within one expand or tooltip.
- Calm about conflict: damage and overdue states are stated, not dramatized. "Tenant-caused" becomes chargeable only after landlord verification under the rental agreement (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:147-154`); the UI says "Verified charge" and cites the evidence reference, never "Tenant damaged". Test: no blame verbs (damage as verb, owe as accusation) in tenant-visible surfaces.

Tone shifts by surface (same voice, different weight):

- Landlord/admin surfaces: terse, tabular, action-first ("Run billing", "Verify charge", "Clear space").
- Tenant surfaces: slightly warmer, same facts ("Your share", "How this was computed", "Payable to").
- Docs and deck: academic plain, IM-first terminology for graded artifacts (Chen versus crow's foot, 1NF to BCNF - master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:195-208`).
- Error and empty states: specific and fix-linked, values preserved on 409 (frontend plan `14-Frontend-Plan.md:11`, `14-Frontend-Plan.md:17`). The existing error vocabulary (OVERLAP, CAPACITY, RESTRICTED, STALE, DUPLICATE) is product copy too; keep it verbatim and add a fix link rather than rewording.

Banned in product surfaces: em dashes, emoji, color-alone status, blame verbs toward tenants, fairness claims about allocation methods, legal-responsibility claims about damage (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:263-270`).

### 1.5 Tagline options (candidates, none selected)

Selection rule: the fused product brief (file 06) adopts at most one; the deck may carry it under the ecosystem name; the UI carries it at most once (login or README-style about line), never inside transactional screens. Shortlist cap: these six, then cut to three before any mock. [INFERENCE: caps are proposed to bound debate, not sourced.]

- T1: "Who owes what, and the room to prove it." (Fuses billing exactness with condition evidence.)
- T2: "Every bed, every bill, every mark on the wall." (Occupancy plus billing plus condition in one breath.)
- T3: "Shared rooms. Settled accounts." (Shortest; landlord-facing.)
- T4: "Rent math you can show your tenants." (Transparency promise tied to the per-line rule display.)
- T5: "Move in clean, move out clear." (Condition-baseline story; pairs with the pre-move-in damage flow, master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:100`.)
- T6: "Dalawang sistema, isang pananagutan." (Filipino-language option for the Oct 3 deck only; [INFERENCE: include one Filipino option because the panel and tenants are PH-based, but keep product surfaces in plain Philippine English. Team to confirm whether any Filipino copy is wanted at all.])

Tagline acceptance: 12 words or fewer (T6 excepted), no fairness or legal claims, speakable in one breath during the demo, survives without the logo next to it.

---

## 2. Naming decision framework (no pick made here)

Decision status: OPEN. This section is the procedure, not the verdict. The file that records the verdict is the ADR for the ecosystem name (master plan ADR practice at `DBMS-MERGED-PROJECT-MASTER-PLAN.md:213-215`) plus the repo rename step in the repo setup runbook (blueprint file 12, `DBMS-MERGED-PROJECT-BLUEPRINT/12-repo-setup-runbook.md`).

### 2.1 Criteria (all must pass; C1 to C3 are knockout)

- C1 Fused meaning (knockout): the name must read as the whole ecosystem, not one half. Fails if a new listener assumes it covers only billing or only maintenance. Test: say it to one Group 4 and one Group 5 member cold; both must claim it.
- C2 Pronounceability (knockout): sayable in one breath by a Filipino speaker on first sight; spellable after hearing once. Fails on consonant clusters with no vowel path, silent letters, or tone-dependent readings. Test: panel-style read-aloud by two people outside the team.
- C3 PH classroom safety (knockout): no active Philippine product, campus system, or DOST-funded project with the same or confusable name in the rental, dormitory, or property-tech space; no vulgar or joke reading in Filipino or common campus slang. Test: the light collision screen in 2.3, plus one native-speaker slang read.
- C4 ASCII and handle fitness: plain ASCII, no diacritics; 4 to 12 characters preferred ([INFERENCE: bound proposed from repo-name and package-name ergonomics]); lowercase GitHub repo slug available under the chosen owner; no npm package squat on the exact name if a shared-contracts package is ever published ([INFERENCE: npm matters only because the stack is Bun plus TypeScript with shared Zod schemas, master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:30`]); favicon-legible at 16px (first letter or simple glyph reads, per ALERTO favicon practice in `ALERTO/ALERTO-Brand/concepts/branding-mocks.html:66-73`).
- C5 Collision margin: exact-match search clean on GitHub, npm, and the PH web for software uses; no IPOPHL e-Gazette identical mark in software classes found by a manual portal check. Depth stops at a one-page log (section 2.3); full registry-probe audit is explicitly out of scope (see section 6).
- C6 Rename cheapness: adopting it must not touch the database schema, the OpenAPI paths, the contract event names, or the subsystem names. It changes display strings (README title block, deck cover, UI header lockup, docs footers) and the repo slug only. Test: list every file the rename touches before approving; if `contracts/openapi.yaml` paths or migration files appear on the list, the proposal is malformed.
- C7 Subsystem coexistence: must sit above RENTRACK and DORMCARE without demoting either (lockup pattern "ECOSYSTEM: RENTRACK + DORMCARE" stays valid). Fails if it reads as a replacement for one half.

Scoring: C1 to C3 are pass or fail (one fail kills the candidate). C4 to C7 score 0 to 2 each (0 fails, 1 acceptable with a noted cost, 2 clean). Advance only candidates with C1 to C3 passed and C4 to C7 totaling 6 or more. [INFERENCE: thresholds are proposed; the team ratifies or edits them at the naming session.]

### 2.2 Patterns to prefer and avoid (guidance, not candidates)

- Prefer: fused compounds (rent plus care roots), space-first nouns (unit, room, bed, space, stay), ledger verbs (track, tally, settle, clear). Short, flat stress, vowel-terminated where natural for Filipino pronounceability.
- Avoid: solo-half roots standing alone (rent-only or care-only readings fail C1); Airbnb-echo names (scope conflict with joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:263-270`); legal-weight nouns (ledger is fine, escrow/arbitrate/deed are not); AI-suffixed names (no AI exists in scope, joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:263-270`); clever spellings that break the spell-after-hearing test (C2).
- No candidate names are listed in this file. Candidates enter through the shortlist sheet (2.4), so no stale favorite hardens into a default.

### 2.3 Check procedure (ordered, cheapest first; stop at first knockout fail)

1. Say-and-spell test (C2): two readers, one hearing-only transcription. Cost: minutes. Evidence: names of testers plus pass or fail each.
2. Cold-claim test (C1): one member per group hears it with no context and states what it covers. Evidence: their one-line paraphrases, quoted.
3. Slang read (C3 part 1): one native speaker checks Filipino and campus-slang readings. Evidence: pass or fail plus the reading that was checked.
4. Web screen (C3 part 2, C5): exact-match queries on web search, GitHub search, and npm for the bare name; record the top results or "no software use found". No automation needed; a dated manual pass is the evidence. [INFERENCE: manual pass is sufficient because this is a graded prototype with a private repo, not a commercial filing; mirrors the ALERTO academic-use posture at `ALERTO/ALERTO-Brand/name-clearance.md:11-15`.]
5. Domain and handle probe (C4): candidate repo slug under the chosen owner (master plan D2, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:49`); check the slug pattern and the bare-name social handle only if the team wants a demo page later (deferred by default).
6. IPOPHL glance (C5, manual, only for the finalist): one interactive lookup of the finalist in the IPOPHL e-Gazette or portal, recorded with date and result. This is the ALERTO errand pattern (`ALERTO/ALERTO-Brand/brand-risk-posture.md:27-36`) reduced to a single finalist check: no bot work (the portals are bot-walled per `ALERTO/ALERTO-Brand/name-clearance.md:40-62`), no class-by-class memo unless commercialization is ever planned.
7. Rename blast-radius list (C6): enumerate every file and surface the rename touches; confirm contract paths, migrations, and subsystem names are absent from the list.
8. Lockup trial (C7): render "CANDIDATE: RENTRACK + DORMCARE" in the wordmark direction from section 3 and confirm neither half looks demoted.

Each step records: date, who ran it, result, evidence link or quoted result. Steps 1 to 3 may run in the naming session itself; steps 4 to 8 are one short homework pass by the brand owner (section 5).

### 2.4 Shortlist and decision mechanics

- Intake: each of the 8 members (group list at `DBMS/Project/GROUP-LIST.md:6-7`) may submit up to 2 names; cap the sheet at 10 rows. Duplicates merge on sight.
- Sheet columns: candidate, proposer, C1, C2, C3, C4 (0-2), C5 (0-2), C6 (0-2), C7 (0-2), total, knockout notes, check evidence links, status (in, out with reason, finalist).
- Forum: the Oct 3 re-presentation window is the earliest the name can be floated, not the deadline for picking it; the pick needs the shortlist plus steps 1 to 3 done live, which the Phase 0 sprint cannot guarantee (master plan Phase 0 scope warning at `DBMS-MERGED-PROJECT-MASTER-PLAN.md:229-236`). Recommended: float 2 to 3 finalists on the Oct 3 deck's title footnote as "working identity", decide in Phase 1 before the scope freeze gate G1 (master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:238-243`). [INFERENCE: timing recommendation balances the D2 rename note against Phase 0 overload.]
- Decider: Carl holds the final call on the name (repo name is a [CARL] decision per master plan D2 at `DBMS-MERGED-PROJECT-MASTER-PLAN.md:49`; visual final call precedent sits with Carl per `ALERTO/ALERTO-Brand/README.md:24-26`). Team shortlists, Carl picks from the passing set or sends it back with reasons.
- Record: ADR (numbered, immutable, supersede-by-new-ADR per master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:213-215`) plus the rename executed through the repo runbook. Placeholder references (`RENTRACK-DORMCARE`) stay valid in every doc until the ADR lands; no doc is edited in anticipation of a name.

### 2.5 Explicit non-decisions in this file

- No ecosystem name is proposed, ranked, or eliminated here.
- No tagline is selected here (options only, section 1.5).
- No logo direction is picked here (directions to produce, section 3.2; pick stays with Carl after the mock review, ALERTO precedent `ALERTO/ALERTO-Brand/README.md:24-26`).

---

## 3. Visual identity spec

### 3.1 Asset set (mirrors the ALERTO five, trimmed to what ships)

ALERTO requires all five assets, not just a logo (`ALERTO/ALERTO-Brand/README.md:14-22`): logomark, wordmark, combination mark, letterform or favicon, isotype. Adopt the same five definitions, with a student-scope shipping floor:

- Must ship for the graded build: combination mark (deck cover, README title block, login header), favicon or letterform (browser tab, app icon slot), wordmark (docs headers, print statement header line).
- Ship if cheap: logomark alone (dashboard sidebar collapsed state, diagram plates), isotype (ERD and architecture diagram footers, slide footers).
- Definitions stay ALERTO's: logomark is the symbol alone with no text; wordmark is the name alone set in type; combination is symbol plus wordmark locked together; letterform or favicon is the single reduced glyph for 16px tab use; isotype is the simplified repeatable mark for diagrams and small-scale use.

Format rules: committed SVG as source of truth (ALERTO precedent: `concept-a-grid.svg`, `concept-b-signal.svg`, `concept-c-monogram.svg` listed at `ALERTO/ALERTO-Brand/README.md:7-13`); inline SVG in the mock sheet; PNG exports only for favicon slots and slide embedding where SVG is unsupported. Every committed asset carries title, date, and a source link back to the mock sheet it was picked from (diagram-source rule pattern from master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:195-199`).

### 3.2 Logo directions to produce (three, mock-first, none picked)

Mock-first rule (ALERTO precedent, `ALERTO/ALERTO-Brand/README.md:24-26`): static mocks get published as one HTML sheet and reviewed before anything is implemented; the strongest direction gets evolved rather than replaced. Sheet requirements: one page, all three directions, each shown as logomark plus combination plus 16/32/48px favicon row (ALERTO sheet pattern at `ALERTO/ALERTO-Brand/concepts/branding-mocks.html:32-36` and `ALERTO/ALERTO-Brand/concepts/branding-mocks.html:66-73`), each rendered on both the light paper token and the dark surface token from section 3.3, with one-line story notes per direction.

- Direction A (occupancy grid): the space hierarchy as a small cell field (unit, room, bed) with one cell marked RESTRICTED in the bad token. Story: flexible occupancy plus restriction at a glance (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:57-66`; frontend occupancy grid `14-Frontend-Plan.md:11`).
- Direction B (split share): one charge bar dividing into per-tenant shares (the 3000-into-6 story). Story: transparent allocation math, the project's main technical focus (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:78-96`).
- Direction C (condition check): a room or asset outline carrying a verification tick that doubles as a roof or door line. Story: move-in baseline versus move-out comparison with verified charges (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:156-164`).

Direction constraints (all three): single SVG grid, readable at 16px (cell counts and ticks must survive reduction; ALERTO notes the same survival test at `ALERTO/ALERTO-Brand/concepts/branding-mocks.html:75-79`); semantic color only (status tokens from section 3.3, never decorative hue); no gradients, no shadows, no stock icons; must work in monochrome (print statement header prints black-on-white per `14-Frontend-Plan.md:45`).

[INFERENCE: the three directions are proposed from the project's three visual stories (occupancy, split math, condition verification). The team may swap one direction before mocking, but cap at three so the review stays decidable.]

### 3.3 Color system (extends the frozen tokens, does not reopen them)

Base layer: the RENTRACK tokens are frozen; new color or spacing needs a Decisions-log entry and no arbitrary values are allowed outside print CSS (`14-Frontend-Plan.md:35-37`). The frozen set, quoted exactly:

- ink `#111827`, paper `#FFFFFF`, wash `#F3F4F6`, line `#E5E7EB`, brand `#1D4ED8`, brand-ink `#1E3A8A`.
- Status (always paired with text label, never color alone): ok `#15803D` on `#DCFCE7`; warn `#B45309` on `#FEF3C7`; muted `#4B5563` on wash; bad `#B91C1C` on `#FEE2E2`; info `#1D4ED8` on `#DBEAFE`.
- Money: `formatPHP` Intl en-PH 2dp display only; all math server-side centavos (`14-Frontend-Plan.md:37`).

Dark-surface extension (needed by the logo sheet and any demo-projectionant surfaces; [INFERENCE: no dark theme exists in the RENTRACK tokens - the frontend plan pins theme to light defense-only with dark deferred at `14-Frontend-Plan.md:29`, so every value below is a proposal requiring its own Decisions-log entry per the token rule, not a restatement]):

- Proposed surfaces: base `#121212`, raised `#161616`, border `#2A2A2A` (values observed in the ALERTO mock sheet at `ALERTO/ALERTO-Brand/concepts/branding-mocks.html:8-22`, reused here for sheet consistency, not adopted as product theme).
- Rule: dark surfaces apply to the brand mock sheet and the deck's dark slides only. Product UI stays on the frozen light tokens until file 13 proposes otherwise through the Decisions log. The logo must pass on both backgrounds (section 3.2 sheet requirement) precisely because the product and the presentation live in different themes.
- Status-on-dark: status hues keep their light-token meanings; on dark surfaces they render as text plus outline chip, never filled pastel (pastel fills from `14-Frontend-Plan.md:37` fail contrast on `#121212`). Exact dark chip values are file 13's job; this pack only constrains the semantics (hue meaning fixed, label always present, contrast checked).

Print layer (frozen at `14-Frontend-Plan.md:45`): black-on-white, 11pt, 1px black table borders, thead repeat, no-break rows, bold double-top-border footer total. Brand on print reduces to the wordmark in black plus the trace box (4000+500+600+200+250+0=5550 with rule per line). No color brand elements on print.

### 3.4 Typography

- UI sans: Inter with system-ui fallback; mono for codes, refs, txn ids, and right-aligned tabular-nums peso tables (`14-Frontend-Plan.md:37`). Brand wordmark is set in the same sans family (no display face): weight 700, wide tracking, matching the ALERTO sheet's wordmark treatment (`ALERTO/ALERTO-Brand/concepts/branding-mocks.html:75-79`). [INFERENCE: same-family wordmark is proposed so docs, deck, and UI never need a font license or webfont fetch for offline demo (static dist rule at `14-Frontend-Plan.md:41`).]
- Scale follows the product tables: table body text-sm, headers text-xs uppercase muted, cards radius 0.5rem, inputs 0.375rem, 1px line borders, 2px brand focus ring (`14-Frontend-Plan.md:37`). Docs and deck reuse the same scale tokens where the medium allows; no separate brand type scale.
- Peso rendering: `formatPHP` everywhere with a figure; words-form total on the printed statement footer only (`14-Frontend-Plan.md:45`).

### 3.5 Iconography rules

- Status chips reuse the five status tokens with their text labels (AVAILABLE, paid, PENDING, overdue, RESTRICTED, STALE_REJECTED, DUPLICATE_IGNORED, clearance) per the frontend column and badge inventory (`14-Frontend-Plan.md:25`, `14-Frontend-Plan.md:37`). No new status glyph without a contract or workflow state behind it.
- Scope chips (unit-shared, room-shared, individual) follow the charge-scope table (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:82-86`); one glyph each, defined once in file 13, reused in statements, billing wizard, and docs diagrams.
- Damage-workflow glyphs follow the fixed stage names REPORTED to VERIFIED to FOR REPAIR to REPAIRED to CLOSED (joint concept `RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md:137-145`; master plan notes the DORMCARE deck mislabels the first stage at `DBMS-MERGED-PROJECT-MASTER-PLAN.md:34`, so the icon set keys off the joint-concept names, not the deck).
- Brand mark and status color never mix: the logo uses at most one status hue at a time (Direction A uses bad for the restricted cell only); product status always uses the full token pair. Decorative illustration is out of scope; iconography budget goes to chips, workflow glyphs, and the five brand assets.

---

## 4. Brand usage rules

### 4.1 Product UI (file 13 implements; this pack constrains)

- Header lockup: combination mark at one size, left of the ecosystem name, subsystems named in text on first-level nav ("RENTRACK" billing side, "DORMCARE" condition side). No tagline inside the app shell. Tenant statements-only nav keeps the lockup but collapses subsystem labels (frontend tenant nav rule at `14-Frontend-Plan.md:11`).
- Favicon: letterform asset in the tab; offline fixture mode keeps the same favicon and adds the frozen OFFLINE FIXTURE MODE banner with writes disabled (frontend offline rule at `14-Frontend-Plan.md:41`). Brand never overrides the fixture banner.
- Statements and print: screen statement carries the rule-expandable lines with the verified-charge evidence ref (`14-Frontend-Plan.md:11`); print carries the black wordmark plus trace box (`14-Frontend-Plan.md:45`). The SUM-lines-versus-total mismatch guard (`14-Frontend-Plan.md:45`) outranks brand: MISMATCH state prints nothing branded.
- Prohibited in UI: logo inside data tables, status color repurposed for brand decoration, new hues for ad-hoc badges, tagline on transactional screens.

### 4.2 Docs (repo `docs/`)

- Title block pattern (per the README precedent style required at master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:66-69`): combination mark or wordmark, doc title, status line, date. Same block on the charter, PRD, ERD package, and runbook so the merged set reads as one project.
- Diagram plates: isotype plus title plus date plus legend plus source-file link on every ERD and architecture render (extends the diagram-source rule at master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:195-199`).
- No emoji in repo docs (master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:217-223`). Brand introduces no emoji, no ASCII art logos, no banner GIFs.

### 4.3 Deck (Oct 3 v2 and final defense)

- Oct 3 v2 (master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:139`): cover carries the placeholder or finalist lockup with a "working identity" footnote if the name is still open (section 2.4); dedupe the DORMCARE slides 6/7 and fix the workflow stage naming (master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:34`) before any brand is applied to those slides.
- Final defense deck: one identity slide (lockup, tagline if chosen, ecosystem story in three sentences from section 1.3), then brand disappears except footers. Demo numbers (1205 split, 5550 trace) render in product tokens, not deck-styled recolorings.
- Full formal title on any off-campus or grant-facing material (ALERTO posture precedent at `ALERTO/ALERTO-Brand/brand-risk-posture.md:17`): ecosystem name plus the one-line descriptor, never the bare name alone.

### 4.4 Repo (naming, metadata, and what not to brand)

- Repo slug follows the name ADR (section 2.4); until then the `RENTRACK-DORMCARE` placeholder stands (master plan D2, `DBMS-MERGED-PROJECT-MASTER-PLAN.md:49`). Package names, import paths, and contract titles use the slug; display strings use the ecosystem name. The two stay in sync through the rename blast-radius list (C6), not by convention drift.
- Never branded: migration filenames, OpenAPI paths, event names, database identifiers, `.env` keys, secrets. Brand lives in display strings and committed SVG assets only.
- Repo settings carry no brand dependency: squash-merge, labels, milestones, board, Dependabot (master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:66-69`) work identically under the placeholder or the final name.

---

## 5. Where the brand pack lives and how it feeds files 06 and 13

### 5.1 Placement (workspace versus repo)

- This plan file (`04-brand-pack.md` in `DBMS-MERGED-PROJECT-BLUEPRINT-V2`) is the decision record and the spec. It stays in the workspace plans folder alongside the other blueprint files; it is not copied into the repo.
- Working files (explorations, rejected candidates, check screenshots, mock drafts) stay in the workspace, not the repo: proposed path `DBMS/Project/03-Joint-Concept/` sibling or a new `DBMS/Project/04-Joint-Project/` staging area outside git, mirroring how ALERTO-Brand stays local and unpublished (`ALERTO/ALERTO-Brand/README.md:32-34`). [INFERENCE: exact workspace staging path depends on the D3 location decision (master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:50`); the principle (working files out of git) holds under either topology.]
- Shipped brand (final assets plus the one-page clearance log plus the usage rules distilled from section 4) commits to the repo once: proposed path `docs/06-brand/` with `brand.md` (usage rules), `assets/` (final SVGs plus favicon PNGs), `clearance.md` (one-page log), and `mocks/` (the picked mock sheet as reviewed). Follows the repo docs numbering after `docs/05-ops/` (repo tree at master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:163-184`, which currently ends at `05-ops`; brand becomes `06-brand` and presentations shift accordingly). Only the final set commits; explorations never enter git (ALERTO drafts precedent: 32 explorations stay local, `ALERTO/ALERTO-Brand/README.md:7-13`).
- Agent context inside the repo follows the ALERTO pointer pattern (repo-local `AGENTS.md` kept out of git via `.git/info/exclude`, master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:50` and `DBMS-MERGED-PROJECT-MASTER-PLAN.md:188`); no MEMORY or JOURNAL files inside the repo (master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:188`).

### 5.2 Feed into file 06 (fused product brief)

File 06 takes, verbatim or by reference (no re-derivation):

- Positioning one-liner and ecosystem story (sections 1.1, 1.3) as the brief's identity block.
- Audience definitions (section 1.2) as the brief's persona seed (landlord primary, tenant secondary, maintenance tertiary), with the joint-concept citations carried over.
- Tagline pick (at most one from section 1.5) once decided; until then file 06 carries the placeholder line and points back here.
- Name ADR pointer once decided; until then file 06 uses `RENTRACK-DORMCARE` and the "working identity" footnote rule from section 2.4.
- Voice and tone (section 1.4) as the brief's copy constraints for all product writing.

File 06 owns: problem statement, goals, personas in full, numbered requirements, acceptance criteria, non-goals. If file 06 needs a brand fact not present here, the gap returns to this pack as a revision, not as a file-06 invention (single-source rule).

### 5.3 Feed into file 13 (UI spec)

File 13 takes, as frozen inputs:

- Asset set and format rules (section 3.1): which assets ship, SVG source of truth, favicon sizes.
- Chosen logo direction only (section 3.2 pick, post-review); the two losing directions are archived in the workspace, not carried into file 13.
- Color constraints (section 3.3): frozen light tokens quoted, dark-surface scope limit, status-never-alone rule, print reduction. New dark chip values, if any, are proposed in file 13 through the Decisions log (token rule at `14-Frontend-Plan.md:35-37`), not smuggled in as brand.
- Typography and iconography rules (sections 3.4, 3.5): family, mono usage, chip vocabularies keyed to contract and workflow states.
- UI usage rules (section 4.1): lockup placement, tenant-nav reduction, fixture-banner precedence, mismatch-guard precedence.

File 13 owns: routes, components, query keys, validation catalog, exact chip values on every surface. Brand questions arising during file 13 (e.g. a missing glyph) return here as revisions.

### 5.4 Owner

- Brand owner: one named person from the 8 (eat the coordination cost in one head). Recommended: a Group 4 member (RENTRACK side holds the frozen tokens and the frontend plan) paired with one Group 5 reviewer for the DORMCARE-facing checks (workflow glyph names, restriction states). [INFERENCE: pairing is proposed; the master plan assigns per-subgroup CODEOWNERS paths (master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:66-69`) but names no brand owner.]
- Final calls: ecosystem name and logo direction are Carl's pick from passing options (name per master plan D2 [CARL] at `DBMS-MERGED-PROJECT-MASTER-PLAN.md:49`; visual per ALERTO precedent `ALERTO/ALERTO-Brand/README.md:24-26`). Nothing ships outward (repo invite, public page, grant material) without Carl's go (master plan operating model at `DBMS-MERGED-PROJECT-MASTER-PLAN.md:265-272`).
- Prof-facing brand questions for Oct 3: whether the panel wants any say on the ecosystem name, and whether the "working identity" footnote approach is acceptable on the v2 deck.

### 5.5 Acceptance checks (all must pass before the brand is called done)

- A1 Strategy: sections 1.1 to 1.4 trace line-by-line to the joint concept and frontend plan cites above; every [INFERENCE] in this pack is either ratified or replaced with a source.
- A2 Name: shortlist sheet exists with 10 or fewer rows; every surviving candidate passes C1 to C3 with quoted evidence; the finalist completes steps 4 to 8 of section 2.3 with dated entries; the ADR is numbered and merged; the rename blast-radius list contains no contract path, migration, or subsystem-name change (C6).
- A3 Visuals: mock sheet published as one static HTML file with three directions, each in logomark plus combination plus 16/32/48px favicons on both light and dark surfaces with story notes; Carl's pick recorded with reasons; the five (or floor three, section 3.1) final assets committed as SVG under `docs/06-brand/assets/` with title, date, and source link.
- A4 Tokens: no product token value changed by brand files; any dark-surface value carries its Decisions-log entry (token rule `14-Frontend-Plan.md:35-37`); status-never-alone holds on every mocked surface; print mock renders black-only.
- A5 Usage: header lockup, favicon, fixture-banner precedence, statement trace box, and mismatch-guard precedence all demonstrable in file 13's spec or the built UI; docs title block and diagram plates present on the charter, PRD, ERD, and runbook.
- A6 Placement: working files absent from git (`git status` clean of explorations; `.gitignore` covers local brand scratch); shipped set present at `docs/06-brand/`; files 06 and 13 reference this pack instead of restating it; no doc edited in anticipation of an undecided name.
- Verification level per the workspace rule (master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:293-299`): each check names the artifact inspected and the observed output, not an exit code.

---

## 6. What is mirrored from ALERTO and what is skipped (with reasons)

Mirrored (lean parts):

- Five-asset architecture with definitions (`ALERTO/ALERTO-Brand/README.md:14-22`), reduced to a shipping floor of three for the graded build (section 3.1).
- Mock-first static HTML sheet reviewed before implementation; strongest direction evolved, not replaced (`ALERTO/ALERTO-Brand/README.md:24-26`).
- Favicon-at-16px survival as a first-class test (`ALERTO/ALERTO-Brand/concepts/branding-mocks.html:66-73`).
- One-page clearance log with academic-use posture: non-commercial thesis work, defense, and academic publication do not trigger infringement (ALERTO verdict at `ALERTO/ALERTO-Brand/name-clearance.md:11-15` and section 5A lines 85-91); full title leads on any off-campus material (posture rule at `ALERTO/ALERTO-Brand/brand-risk-posture.md:17`).
- Working files local-only until decided (`ALERTO/ALERTO-Brand/README.md:32-34`); final visual call with Carl (`ALERTO/ALERTO-Brand/README.md:24-26`).
- Commercial-use tripwire: if the project ever moves past the classroom toward a public listing, store release, or paid deployment, the posture flips to a pivot-or-clearance pass first (ALERTO section 5C at `ALERTO/ALERTO-Brand/name-clearance.md:106-114`; standing rule at `ALERTO/ALERTO-Brand/brand-risk-posture.md:14-18`). For this DBMS build the tripwire is documented and parked; no filing work is scoped.

Skipped (enterprise parts) with reasons:

- Registry-probe technical audit (IPOPHL/WIPO/USPTO/EUIPO bot-wall analysis at `ALERTO/ALERTO-Brand/name-clearance.md:38-62`): disproportionate for a private student repo with no filing intent. Replaced by the manual finalist glance (section 2.3 step 6).
- Collision-findings table across global marks and Nice-class mapping (`ALERTO/ALERTO-Brand/name-clearance.md:19-35`, sections 4 to 5B): same reason. One-page log or it did not happen.
- 30-plus draft exploration (`ALERTO/ALERTO-Brand/README.md:7-13` drafts) and four-variant mock sheet depth: capped at three directions and one sheet (sections 3.2, A3) because Phase 0 has about 1.5 days and the decision forum is Phase 1 (master plan `DBMS-MERGED-PROJECT-MASTER-PLAN.md:229-236`).
- Formal review log and risk-posture page bureaucracy (`ALERTO/ALERTO-Brand/brand-risk-posture.md:42-47`): the ADR plus the shortlist sheet's status column carry the same decisions with less surface. Revisit only if the commercial tripwire ever fires.

---

## 7. Open questions (for Oct 3 or Phase 1, with owners)

- OQ-1 Name forum: does the panel want any say on the ecosystem name, or is it team-internal. [Carl, at Oct 3.]
- OQ-2 "Working identity" footnote: acceptable on the v2 deck if the name is still open. [Carl plus Group 5 deck owner, Oct 3 morning.]
- OQ-3 Dark surfaces: is any dark product surface actually wanted, or does dark stay deck-and-sheet-only. [Team, Phase 1; file 13 proposes, Decisions log records.]
- OQ-4 Filipino tagline: wanted at all, deck-only, or dropped. [Team, Phase 1.]
- OQ-5 Brand owner and Group 5 reviewer: named persons and date. [Carl, Phase 0.]
- OQ-6 `docs/06-brand/` numbering: confirm against the repo tree once file 12 (repo runbook) finalizes numbering, since the master-plan tree currently ends at `05-ops` (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:163-184`). [Whoever authors file 12 plus this pack's owner, Phase 1.]

## 8. Traceability and inference log

- Every section cites its precedent inline as `file:line`. Big five: master plan (stack, repo, conventions, phases, gates), joint concept (story, audience, flows, demo numbers), frontend plan (tokens, routes, print, offline), ALERTO-Brand README plus clearance plus posture (asset set, mock-first, academic posture, tripwire), GROUP-LIST (membership).
- [INFERENCE] items in this pack: subsystem-name freeze recommendation (1.1); shortlist and threshold numbers (1.5, 2.1, 2.4); manual-screen sufficiency rationale (2.3); Oct 3 float plus Phase 1 decide timing (2.4); the three logo directions (3.2); all dark-surface values and scope limit (3.3); same-family wordmark rationale (3.4); workspace staging path principle (5.1); brand-owner pairing proposal (5.4). Each is marked where it appears and needs ratification under acceptance check A1.
- No canvas, domain, registry, or package-availability fact is asserted in this file; all such facts enter later through the section 2.3 procedure with dated evidence. No name, tagline, or logo is selected here by design.
