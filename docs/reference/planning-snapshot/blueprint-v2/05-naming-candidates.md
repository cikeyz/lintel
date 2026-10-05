# 05 - Naming Candidates Brief (RENTRACK + DORMCARE fused product)

Status: DRAFT for Carl + Groups 4 and 5. Written 2026-10-02 by the naming writer agent.
Scope: one product name for the merged ecosystem. The two subsystems keep their working names (`RENTRACK`, `DORMCARE`) as app/folder names per the master plan repo tree; this brief only names the whole.
Sources read: `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md` (D2 repo naming, phase 0 timing), `DBMS/Project/03-Joint-Concept/RENTRACK_DORMCARE_Shared_Condo_Rental_Concept.md` (positioning, sections 4, 14, 15), `DBMS/Project/README.md`, `DBMS/Project/GROUP-LIST.md`.
No availability, domain, or legal checks were run. Every availability question below is marked "to verify".

---

## 1. Naming criteria

A name passes if it holds all of these:

1. **Meaning fusion.** It must suggest both halves of the ecosystem: rental / occupancy / billing (RENTRACK side) AND property condition / maintenance (DORMCARE side). A name that only says "rent" or only says "care" fails criterion 1.
2. **Short.** Target 7-10 characters; hard ceiling 12. Repo names, handles, and PPT titles all read better short.
3. **Pronounceable in a Filipino context.** Open syllables, no dense consonant clusters, no awkward letter pairs. Read it aloud in a defense: if the panel stumbles, it fails.
4. **Plain ASCII.** No emoji, no unicode, no accents, no hyphen-dependent puns. Lowercase handle form and PascalCase repo form must both be clean.
5. **Works in three slots.** GitHub org/repo name (precedent: PascalCase like `RENTRACK-DORMCARE`, `CPD1-ALERTO`), an `@handle`, and a PPT title line with a colon subtitle after it.
6. **No clash with class peers.** Checked against `GROUP-LIST.md`: other groups already use CLAIM, SET, F.I.N.D.I.T, STaR, BARRIO. Avoid acronym-shaped names that read like another group's title.
7. **Rebrand-safe.** The submitted proposal titles in `GROUP-LIST.md` and the `01-RENTRACK-Group4/`, `02-DORMCARE-Group5/` folders are the historical record and never get renamed. The product name applies to the new repo, deck v2, and new docs only.

Working title format once a name locks: `NAME: A Shared-Unit Rental, Billing, and Property Care Management System` (subtitle adapts the joint concept paper's own wording).

---

## 2. Candidate names (18)

Scoring scale 1-5 per column, total out of 20.
- **Meaning fit** - how well it carries both halves of criterion 1.
- **Memorability** - short, sayable, sticks after one hearing.
- **Uniqueness** - judgment of collision risk with existing products; this is an impression, not a search result.
- **Handle plausibility** - shape of the string as a repo/handle (length, ASCII, parseability). **Availability is "to verify" for every row; no handles, orgs, or domains were checked.**

| # | Candidate | One-line rationale | Meaning | Memo | Uniq | Handle | Total |
|---|---|---|---|---|---|---|---|
| 1 | RENTCARE | "rent" (billing/occupancy) + "care" (condition/maintenance); clearest literal fusion | 5 | 5 | 3 | 5 | 18 |
| 2 | LEASECARE | "lease" covers the tenancy/billing contract, "care" covers the property side | 5 | 4 | 4 | 5 | 18 |
| 3 | ALAGAUPA | Filipino "alaga" (care) + "upa" (rent); both halves in one native word pair | 5 | 4 | 5 | 4 | 18 |
| 4 | RENTKEEP | "rent" plus "keep" as custody of the property and its records | 4 | 4 | 4 | 5 | 17 |
| 5 | CARETRACK | "care" (DORMCARE) + "track" (RENTRACK); reuses both legacies | 4 | 4 | 3 | 5 | 16 |
| 6 | UNITCARE | the shared condo "unit" is the common object both systems touch; "care" is DORMCARE | 4 | 4 | 3 | 5 | 16 |
| 7 | CARELEASE | same two roots as LEASECARE, reordered for a softer opening sound | 5 | 3 | 4 | 4 | 16 |
| 8 | RENTGUARD | "rent" plus "guard", echoing restriction/clearance protection of spaces | 4 | 4 | 3 | 5 | 16 |
| 9 | SPACEKEEP | rental "space" (occupancy grain) + "keep" (condition custody) | 3 | 4 | 4 | 5 | 16 |
| 10 | UPATRACK | Filipino "upa" (rent) + "track", a Filipino echo of the RENTRACK name | 4 | 3 | 5 | 4 | 16 |
| 11 | OCCUCARE | "occupancy" + "care"; strong on occupancy, silent on billing | 4 | 3 | 4 | 4 | 15 |
| 12 | TRACKCARE | reversed CARETRACK; "track" carries records, "care" carries condition | 4 | 4 | 3 | 4 | 15 |
| 13 | CONDOCARE | fits the condominium setting but says nothing about billing | 3 | 3 | 2 | 5 | 13 |
| 14 | ROOMGUARD | room-level restriction/clearance angle; billing absent | 3 | 3 | 3 | 4 | 13 |
| 15 | DOMICARE | "domicile" + "care"; property side clear, billing absent | 3 | 4 | 2 | 5 | 14 |
| 16 | UNITGUARD | unit protection angle; reads more security than billing | 3 | 3 | 4 | 4 | 14 |
| 17 | SPACESYNC | stresses the REST integration between the two systems, not the two domains | 3 | 3 | 3 | 5 | 14 |
| 18 | SPACEREADY | describes restriction/clearance readiness; weakest on billing | 3 | 3 | 4 | 4 | 14 |

Note on uniqueness: rows 1, 5, 13, 15 score low only because compound names of this shape commonly exist in other markets. That is a judgment, not a lookup. **All availability (GitHub handle/org, repo name, social handles, domains) is "to verify" and was not checked.**

---

## 3. Shortlist of 5

### LEASECARE (18/20)
- Pros: strongest two-sided meaning with a professional ring; "lease" already implies rent, deposit, billing cycle, and move-out, which is exactly the RENTRACK domain; reads cleanly as `LEASECARE` repo and `@leasecare`; subtitle-ready.
- Cons: slightly formal for a student PPT; "care" half still carries most of DORMCARE's old weight; availability "to verify".

### RENTCARE (18/20)
- Pros: the most literal fusion, instantly understood by the panel; shortest strong option; naturally covers rent + condition in two syllables.
- Cons: closest to the two existing names, so it may read as a lazy mash-up rather than a new brand; generic-word compound, collision risk higher (availability "to verify"); sounds a little like a property-management vendor, not a student system.

### ALAGAUPA (18/20)
- Pros: only candidate that is native Filipino; both halves of the fusion in one coined word; highest uniqueness score; memorable to a Filipino panel.
- Cons: spelling and syllable flow need a test read-aloud (alaga + upa runs four syllables, "upa" attached may parse oddly); non-English names can confuse English-only handle conventions; group buy-in needed since it changes how the project is introduced.

### RENTKEEP (17/20)
- Pros: "keep" covers both custody of records (append-only history, audit log) and keeping the property in shape; short and very handle-friendly; less generic than RENTCARE.
- Cons: "keep" does not read as "billing" without explanation; slightly storage-flavored (sounds like a locker service); availability "to verify".

### CARETRACK (16/20)
- Pros: inherits a syllable from each legacy name (CARE from DORMCARE, TRACK from RENTRACK), so both groups see themselves in it; reads as "tracking care", which is literally what the integrated ERD does.
- Cons: "track" leans toward RENTRACK's records story more than billing; compound of two very common words, so uniqueness is middling; availability "to verify".

---

## 4. Decision process proposal

- **Decider:** Carl proposes the final pick; both groups confirm. Rationale: the name lands in the shared repo, the Oct 3 deck, and both subgroups' titles, so a Carl-only pick invites drift. Minimum bar: Carl plus one agreed delegate from Group 4 and one from Group 5 (4 people can decide in a chat thread; all 8 can vote as a fallback).
- **When:** decide **before** the Oct 3 class if a Friday-evening sync can happen; otherwise decide **at** the Oct 3 session, before the deck v2 title slide is finalized. The master plan's Phase 0 has the deck exported Sat morning, so the name must be locked by Saturday morning at the latest.
- **Method:** circulate this shortlist (section 3), each of the 4 deciders picks a first and a second choice, highest combined preference wins; tie broken by Carl.
- **Fallback if the decision slips:** the repo keeps the interim name `RENTRACK-DORMCARE` already proposed in master plan D2. Treat the product name as a later cosmetic rename (repo rename + README title + deck cover), record the slip in the change log, and set a hard follow-up date at the next class. No other artifact depends on the name before then.
- **Record:** one line in the change log (`docs/00-pm/`) plus a DBMS JOURNAL entry naming the chosen word, deciders, and date.

---

## 5. What NOT to do before the name locks

- Do **not** rename the repo (`RENTRACK-DORMCARE` interim stands), README title, or deck files.
- Do **not** rename or move `DBMS/Project/01-RENTRACK-Group4/`, `02-DORMCARE-Group5/`, or `03-Joint-Concept/` - they are the submitted historical record.
- Do **not** edit the proposal titles already submitted in `GROUP-LIST.md` or the Group 4/5 proposal documents.
- Do **not** run a workspace-wide find/replace of RENTRACK or DORMCARE; the subsystem names survive inside the repo as `rentrack/` and `dormcare/` folders per the master plan tree.
- Do **not** claim a GitHub handle, org, repo name, social handle, or domain is free - no availability check was run; every one is "to verify".
- Do **not** claim legal or trademark clearance. This is a classroom project name; no clearance search was performed.
- Do **not** introduce emoji, unicode, or accented spellings into any name variant or title slide.
