# 14 - Positioning-Fit Evaluation (16 deduped candidates)

Status: DRAFT evaluator output for the branding swarm, 2026-10-02. Writer agent, positioning-fit pass. This file decides nothing; it feeds the poll sheets and the name ADR.
Write scope: this file only. All other artifacts were read-only this session.
Product under evaluation: one fused web app for shared student condo management in the Philippines. Money side: occupancy, rent, utility billing, payments, statements. Care side: condition, damage, inspections, repairs, maintenance.
Sources read: `01-landscape.md`; `05-gen-fusion-compounds.md` through `10-gen-professional.md`; `11-swot.md`; `12-anti-cringe.md`; `13-linguistic-check.md`; `../DBMS-MERGED-PROJECT-BLUEPRINT-V2/05-naming-candidates.md`; `DBMS/Project/GROUP-LIST.md`.
Conventions: ASCII only, plain hyphens, no em dashes. No availability, domain, handle, repo, or trademark check was run in this session; every collision and availability statement is marked TO VERIFY. Nothing here claims a name is free, clear, or registrable.

## 0. Roster, dedupe, and screens

### 0.1 Roster rule

The 16 candidates below are the 16 highest final scores in `11-swot.md` (the rubric rescore of the top 3 per generation file plus the existing shortlist), carried in that order. `11-swot.md` had already merged the near-identical order pairs (UPALAGA over ALAGAUPA, UPAYOS over AYOSUPA), so no root family enters twice in near-identical form. This file adds no new spellings and drops nothing silently; every notable name outside the 16 holds its reason in section 5.

| # | Candidate | Source | 11 rank / final |
|---|---|---|---|
| 1 | UPAYOS | 06 #1; absorbs AYOSUPA (05 #14, 06 #3) via merge B | 1 / 88.0 |
| 2 | AYOS | 08 #1 | 2 / 88.0 |
| 3 | PAROLA | 07 #1 | 3 / 86.0 |
| 4 | LEASECARE | Existing shortlist #2 | 4 / 85.0 |
| 5 | KALUPA | 09 #1 | 5 / 85.0 |
| 6 | RENTCARE | Existing shortlist #1 | 6 / 84.0 |
| 7 | UPALAGA | 06 #2; absorbs ALAGAUPA (existing #3) via merge A | 7 / 83.0 |
| 8 | SETTLE | 08 #3; room form ROOMSETTLE (05 #4) judged in the same block | 8 / 81.0 |
| 9 | ALUPAY | 09 #2 | 9 / 81.0 |
| 10 | PUGAD | 07 #2 | 10 / 81.0 |
| 11 | UPAKEEP | 08 #2; second witness 05 #5 | 11 / 80.0 |
| 12 | RENTMEND | 05 #3 | 12 / 80.0 |
| 13 | LESEGA | 09 #3 | 13 / 80.0 |
| 14 | LEASETENDER | 05 #1 | 14 / 78.0 |
| 15 | ILAW | 07 #3 | 15 / 77.0 |
| 16 | KEY LEDGER | 10 #2; professional-family rep (Home Ledger, Casa Ledger, Katiwala folded) | 16 / 76.0 |

### 0.2 Dedupe decisions carried in

- AYOSUPA merged into UPAYOS. Same two roots, ayos-first order; it exists to test order, not to double the ayos vote (11 merge B; 12: ballot one, never both).
- ALAGAUPA merged into UPALAGA. Same two roots, upa-first order; billing root leads, one syllable shorter, the a-ga-u vowel junction is gone (11 merge A). 13 desk-passes both strings; ALAGAUPA stays available as the continuity variant if the group weighs familiarity over the order argument. Only one alaga form may ballot.
- SETTLE covers the settle family. 12 carries the room-first compound ROOMSETTLE as the family entry; both forms are judged in the SETTLE block and only one may ballot.
- RENTCARE and LEASECARE are both kept: rent versus lease is a genuine root choice for the poll, and 12 kept the same pair with a one-slot rule for the -CARE compound.
- RENTKEEP, CARETRACK, TENDANT, TIRALAGA, ROOMSETTLE as a separate entry, and the other not-carried names hold their reasons in section 5.

### 0.3 Screens used

1. Positioning fit: does the name honestly cover the money side and the care side without misdescribing or underselling either? Verdicts: Both named (each side has its own root), Both bridged (one side arrives through a lawful double meaning plus one line), Partial (one side named, the other implied only), Metaphor only (neither side named; the pitch carries both), Misleading (a live reading points at the wrong category).
2. Collision screen: against the 37 names surveyed in `01-landscape.md` (26 global, 11 Philippine) and the 12 rows of `GROUP-LIST.md` (11 titled). Exact matches and near matches are both listed; every result is TO VERIFY, not a clearance.
3. Extensibility: module naming later ("<name> Billing" / "<name> Care"), tagline, logo survivability.
4. Practical fit: PascalCase repo form, deck title form (`NAME: A Shared-Unit Rental, Billing, and Property Care Management System`, from V2 section 1), spoken in class, typed in a URL. The 12-character ceiling is from V2 criterion 2.
5. Tiers: Tier 1 lead-ready for the poll; Tier 2 backup (one material cost or a named gate); Tier 3 not viable as positioned. Tiers weigh the five screens above, not the raw 11 score; a high scorer can sit in Tier 2 when its weakness is material (AYOS), and a prior-killed name sits in Tier 3 (PAROLA).

## 1. Master table

| # | Candidate | Positioning | Collision (exact / near) | Extensible | Practical | Tier |
|---|---|---|---|---|---|---|
| 1 | UPAYOS | Both named | None / upa root vs UPPA (S23) | Yes, clean | Upayos, 6 chars, one stress check | 1 |
| 2 | AYOS | Partial: money implied | None / common-word density to verify | Yes, clean | Ayos, 4 chars, handle contested | 2 |
| 3 | PAROLA | Metaphor only; payroll misdirect | None / local and place uses to verify | Yes, metaphor-bound | Parola, 6 chars, wit weaker aloud (13 C18) | 3 |
| 4 | LEASECARE | Both named | None / lease stem vs Leasely (S8) | Yes; -Care repeats | Leasecare, 9 chars, clean | 2 |
| 5 | KALUPA | Both named, stitched | None / upa root vs UPPA | Yes, clean | Kalupa, 6 chars, clean | 1 |
| 6 | RENTCARE | Both named, literal | None / rent lane (7 surveyed names) | Yes; -Care repeats | Rentcare, 8 chars, vendor feel | 2 |
| 7 | UPALAGA | Both named | None / upa root vs UPPA; ALAGAUPA sibling | Yes, clean | Upalaga, 7 chars, 4 syllables | 2 |
| 8 | SETTLE | Partial: care implied | None / peer acronym SET echo | Awkward with Care module | Settle, 6 chars, common word | 2 |
| 9 | ALUPAY | Both named, imbalanced | None / upa root vs UPPA; -pay space | Yes, clean | Alupay, 6 chars, clean | 2 |
| 10 | PUGAD | Partial-bridged: money idiomatic | None / pet-shop and den readings | Yes, clean | Pugad, 5 chars, clean | 2 |
| 11 | UPAKEEP | Both named, fused | None / upa root vs UPPA; upkeep word-space | Yes, clean | Upakeep, 7 chars, booth read-aloud | 1 |
| 12 | RENTMEND | Both named; occupancy implied | None / rent lane; Property Meld metaphor neighbor | Yes, clean | Rentmend, 8 chars, clean | 1 |
| 13 | LESEGA | Both bridged: care fragment | None / lease stem vs Leasely; -ega suffix | Yes, clean | Lesega, 6 chars, clean | 2 |
| 14 | LEASETENDER | Both named, double meaning | None / lease stem vs Leasely | Yes; 11 chars | Leasetender, 11 chars, inside ceiling | 1 |
| 15 | ILAW | Partial; utility misread cold | None / electricity space to verify | Yes, clean | Ilaw, 4 chars, handle contested | 3 |
| 16 | KEY LEDGER | Partial: care implied | None / key and ledger word-space | Three-word modules clumsy | KeyLedger, 9 chars, two words | 2 |

## 2. Candidate evaluations

### 1. UPAYOS (oo-pa-yos)

- Positioning: Both named. upa is the money root (rent, bills, the statement side); ayos is the care root (fixed, in order, repaired) and doubles as "settled" for accounts. The pitch "upa on the ledger, ayos on the walls" maps one-to-one to the two modules. No misleading reading found in Tagalog; the near-neighbor paayos (to have something repaired) is on-message (06). Undersell risk: occupancy is implied by rent, not named, which is acceptable since rent implies tenancy.
- Collisions: no exact match in the 37 surveyed names and no peer-title match. Near only: the shared upa root with UPPA (S23); `01-landscape.md` section 7 already lists the upa lane as a check-procedure item, not a collision. Handle, domain, and repo availability TO VERIFY.
- Extensibility: "UPAYOS Billing" and "UPAYOS Care" read naturally; 11's checkmark-over-ledger device survives 16px. Tagline: "Upa on the ledger, ayos on the walls."
- Practical: repo `Upayos` (6 chars, under the ceiling); deck title fits; spoken oo-pa-yos, stress on the last syllable (11), with the u-PAY-os misread flagged in 06 and the final -s noted as fine in Filipino (13); URL clean. All TO VERIFY.
- Tier 1. The only candidate that names both modules in six letters with no hostile second reading; its single failure mode (stress) is settleable with one read-aloud.

### 2. AYOS (ah-YOS)

- Positioning: Partial. ayos names the care side (pinaayos = had it repaired) and account order (ayos ang singil); the rent/occupancy side is not in the word and arrives through the tagline. It does not mislead; it undersells the money half, which is the larger subsystem.
- Collisions: no exact match in the 37; no peer match. The risk is common-word density outside the surveyed set (to verify), the hardest shape in the roster to own (12).
- Extensibility: "AYOS Billing" and "AYOS Care" read naturally; single checkmark device is the strongest 16px mark in the roster; tagline: "Ayos ang upa, ayos ang unit."
- Practical: repo `Ayos` (4 chars); deck title fits; spoken ah-YOS, stress on the second syllable; the handle and slug are likely contested (common word) TO VERIFY.
- Tier 2. Top score, two material gates: four-letter everyday-adjective ownability (12 major; availability screen is decisive) and money-half thinness. Keep as the fallback lead; if its screen fails, UPAYOS is the standing replacement (12).

### 3. PAROLA (pa-RO-la)

- Positioning: Metaphor only, and the money bridge misdirects. The lighthouse story covers guidance and warning; neither module is named cold. The payroll wink aims at wages, not rent (12: a joke pointing at the wrong ledger), and 13 C18 notes the echo is approximate and works better in print than aloud. For a product whose money side is rent and utility splits, this misdescribes the category rather than merely decorating it.
- Collisions: no exact match in the 37; local business and place-name uses (including the Tondo-first hearing flagged in 12) TO VERIFY. No peer match.
- Extensibility: module forms would need metaphor phrasing; the lighthouse icon is strong but maritime; tagline: "The parola over your shared home."
- Practical: repo `Parola` (6 chars); spoken pa-RO-la is clean; the problem is the claim, not the pronunciation.
- Tier 3. Positioning failure plus the 12 kill; no fix short of re-pitching the brand on a different story. 11 scored it 86.0; this file tiers it on the task's honesty lens, and states the conflict in section 6.

### 4. LEASECARE (LEES-kair)

- Positioning: Both named. Lease covers the contract, deposits, cycles, and move-out (the RENTRACK half strongly); care covers condition and maintenance. Honest, no overclaim. Cost: it reads as a generic property vendor, not a student system, which undersells the project identity rather than either module.
- Collisions: no exact match in the 37; the lease stem is the near neighbor of Leasely (S8), and `01-landscape.md` section 7 lists LEASECARE/CARELEASE versus Leasely as a check item. No peer match.
- Extensibility: "LeaseCare Billing" works, but "LeaseCare Care" repeats the word; use "LeaseCare Ops" as the money module if needed. Contract-and-keyhole device (11); tagline: "A lease kept whole, a unit kept livable."
- Practical: repo `Leasecare` (9 chars); deck title fits; spoken LEES-kair, clean in all four slots; handle TO VERIFY.
- Tier 2. Positioning is solid but differentiation is weak (11 fatal weakness: genericness; 12: formal-flat). Backup, and at most one -CARE compound on any ballot.

### 5. KALUPA (ka-LOO-pa)

- Positioning: Both named, stitched. kalinga (care) plus upa (rent); the lu stitch is arbitrary until taught once, and the contiguous lupa (soil, land) interior is a benign property echo (09, 13). The standard one-line gloss names both halves; no hostile reading found in Tagalog, and the ballot sheet already carries the meaning sentence (04-rubric section 7).
- Collisions: no exact match in the 37; no peer match; the upa root shares the UPPA neighborhood only. TO VERIFY.
- Extensibility: "KALUPA Billing" and "KALUPA Care" are clean; 11's hands-over-unit device with the soil-line base; tagline: "Kalinga for the room, upa for the bill."
- Practical: repo `Kalupa` (6 chars); deck title fits; spoken ka-LOO-pa, three open syllables; coined string likely cleaner to register than common words, but TO VERIFY.
- Tier 1. Both modules present, sayable, and differentiated; the first-hearing opacity of kalinga is exactly what the ballot meaning line is for (11 fatal weakness noted, mitigated by the fixed poll format).

### 6. RENTCARE (RENT-kair)

- Positioning: Both named, literal. rent (billing and occupancy) plus care (condition); the most instantly understood fusion; no misdirection. Cost: it reads as a vendor mash-up (11, 12), which undersells the student-system identity rather than either module.
- Collisions: no exact match in the 37. Near: the rent-prefix lane is crowded with seven surveyed names (Rent Manager S1, RentRedi S2, Rentec Direct S1, Rentmo S20, RentFlow PH S19, RentCircle S21, Rentably S10), and `01-landscape.md` section 4.5 flags that saturation; -care compounds were not seen in the survey (white space 1). No peer match.
- Extensibility: "RentCare Billing" works; "RentCare Care" repeats, so "RentCare Ops" is the money module if needed. Ledger-plus-house device; tagline: "Collect the rent, care for the rooms."
- Practical: repo `Rentcare` (8 chars); deck title fits; spoken RENT-kair, clean; generic-word slug competition likely TO VERIFY.
- Tier 2. Honest but generic; 11 fatal weakness is ownability and 12 notes the mash-up read. Backup; one -CARE slot only.

### 7. UPALAGA (oo-pa-la-GA)

- Positioning: Both named. upa plus alaga; the billing-first order leads with the larger subsystem, and 13 desk-passes the string with a consonant seam (cleaner than ALAGAUPA's ga-u junction). The one verified semantic risk in this lane is the alaga ward/pet reading (S27, S28, S30; 12): on a bill, tenants can read as wards or pets. The name does not misdescribe the modules; it risks misdescribing the care relationship, which the cold-read protocol must settle.
- Collisions: no exact match in the 37; near only the upa root versus UPPA (S23) and the ALAGAUPA sibling (same roots, folded). No peer match.
- Extensibility: "UPALAGA Billing" and "UPALAGA Care" are clean; 11's two-root lockup (upa bold, laga light); tagline: "The rent you bill and the care you do."
- Practical: repo `Upalaga` (7 chars); deck title fits; spoken oo-pa-la-GA, four open syllables; handle TO VERIFY. Upalaga versus AlagauPA continuity is an order choice, not a second ballot slot.
- Tier 2. Solid fusion held back by the pet/ward gate and four-syllable plainness; ballot only after the file 03 cold-read protocol passes (12). If the group prefers the familiar form, ALAGAUPA may substitute, one form only.

### 8. SETTLE (SET-tel)

- Positioning: Partial. settle carries three true readings: pay up (money), settle in (move-in), settle a dispute (the calm end of a repair). Billing is explicit; the condition/maintenance side is the aftermath of repair rather than condition itself. Common word raises collision pressure, not misdirection.
- Collisions: no exact match in the 37; `01-landscape.md` white space 5 records the settlement-verb lane as empty. The only peer echo is the soft one of SET, the Smart Expense Tracker acronym (GROUP-LIST row 2); a one-line note at the poll table covers it. Dispute-first reading flagged in 05 and 12.
- Extensibility: "SETTLE Billing" works; "SETTLE Care" reads awkwardly, which is why 12 carries the room-first compound ROOMSETTLE (10 chars) as the family entry; closing-loop device fits both. Tagline: "Move in, pay up, all settled."
- Practical: repo `Settle` (6 chars); deck title fits; spoken SET-tel; clean in all slots; handle likely contested TO VERIFY. If the family advances, weigh bare SETTLE (shorter, 11 rank 8) against ROOMSETTLE (grounds the care object, 12 form) and ballot one.
- Tier 2. Three-way meaning but care-soft and common-word ownability unresolved; the room form remains the stronger positioning shape.

### 9. ALUPAY (ah-loo-PAY)

- Positioning: Both named, imbalanced. alaga (care) plus upa (rent) with an English pay tail; the money half is loud, the care half is one soft syllable, and each hearing ends on "pay", dragging the name toward a payments app (11 fatal weakness: category drag). Honest roots, but it under-positions care.
- Collisions: no exact match in the 37; near only the upa root versus UPPA (S23); the -pay space is wallet-adjacent territory (GCash and Maya are feature-level rails in `01-landscape.md` section 5.3, not surveyed names). No peer match.
- Extensibility: "ALUPAY Billing" and "ALUPAY Care" are clean; coin-tail wordmark; tagline: "Care, rent, and pay, packed into six letters."
- Practical: repo `Alupay` (6 chars); deck title fits; spoken ah-loo-PAY, clean cold read (12); handle TO VERIFY.
- Tier 2. Instantly legible, category-drag risk; backup with the subtitle carrying care explicitly (12).

### 10. PUGAD (poo-GAD)

- Positioning: Partial-bridged. pugad names the home/nest (care side and occupancy); the money half rides on the English nest-egg idiom, which is language-gated (12), so a Filipino-first listener gets nest without the money echo. Pet-shop and den readings attach cold. Warm and honest; billing depends on the subtitle every time.
- Collisions: no exact match in the 37; pet-shop and den readings are semantic, not name collisions; small local brand density TO VERIFY; the Pugad Lawin historical echo should be tested on the panel (07). No peer match.
- Extensibility: "PUGAD Billing" and "PUGAD Care" are clean; nest-with-eggs device reads at 16px; tagline: "One pugad, every egg accounted for."
- Practical: repo `Pugad` (5 chars); deck title fits; spoken poo-GAD; clean in all slots; handle TO VERIFY.
- Tier 2. The warmest name in the metaphor set with the weakest money half; gate on the cold-claim test (12) before it ballots as more than a mascot.

### 11. UPAKEEP (oo-pa-KEEP)

- Positioning: Both named, literally fused. upa (rent) plus keep/upkeep (maintenance); the parse must be taught once, and a listener who misses upa hears plain "upkeep", which still means the care half (graceful degradation, 12), so the failure mode is losing the money half cold, not hearing something wrong. No misdirection.
- Collisions: no exact match in the 37; near only the upa root versus UPPA and the common English word "upkeep", which lives in maintenance-product space outside this survey (11, 12 flag it) TO VERIFY. No peer match.
- Extensibility: "UPAKEEP Billing" and "UPAKEEP Care" are clean; highlighted upa-root device; tagline: "Upa plus upkeep, in one word."
- Practical: repo `Upakeep` (7 chars); deck title fits; spoken oo-pa-KEEP; the booth read-aloud is mandatory at ballot time (12); handle TO VERIFY.
- Tier 1 with the named read-aloud. If the room refuses the parse, it slides to Tier 2 and UPAYOS carries the bilingual lane.

### 12. RENTMEND (RENT-mend)

- Positioning: Both named (rent plus mend); occupancy is implied rather than named. Money explicit; the mend arc (report, verify, repair, close) is the whole care module in one verb. Cost: "mend" is tailoring vocabulary first (12), and mending-service names exist elsewhere TO VERIFY; the subtitle carries occupancy/tracking (11 fatal weakness: half a fusion).
- Collisions: no exact match in the 37; near: the rent-prefix lane above, and Property Meld (S5) as the fuse/repair metaphor neighbor in the same category, which is a positioning neighborhood, not a string collision. No peer match. Poll at most one mend-name.
- Extensibility: "RENTMEND Billing" and "RENTMEND Care" are clean; stitch-or-patch device over a unit door (11); tagline: "Collect the rent, mend the room."
- Practical: repo `Rentmend` (8 chars); deck title fits; spoken RENT-mend, blunt and clean; handle TO VERIFY.
- Tier 1. Both modules named with the bluntest repair signal in the roster; occupancy rides on the subtitle and the demo's Unit 1205 anchor.

### 13. LESEGA (leh-SEH-ga)

- Positioning: Both bridged. lease covers contract, deposit, and cycle (money); the care half is the -ega fragment of alaga, which shows only after telling (11), and cold readers may suspect a pharma-style suffix (09). Honest roots, but care is the least visible module in the roster.
- Collisions: no exact match in the 37; near: the lease stem versus Leasely (S8), the -ega suffix suspicion, and a provisional "lese" joker reading (11, unconfirmed). No peer match.
- Extensibility: "LESEGA Billing" and "LESEGA Care" are clean; quiet place-name wordmark (11); tagline: "The lease is looked after, and so is the unit."
- Practical: repo `Lesega` (6 chars); deck title fits; spoken leh-SEH-ga, all open syllables; handle TO VERIFY.
- Tier 2. Calm professional coin held back by the hidden care root and the suffix suspicion; backup behind LEASETENDER in the professional register.

### 14. LEASETENDER (LEES-ten-der)

- Positioning: Both named with a double meaning on each: lease (money, contract) and tender (one who tends plus a formal offer). 05 calls it the only true double on both halves; no misdirection found. Cost: 11 characters and one explainer line for the noun "tender" (05, 11).
- Collisions: no exact match in the 37; near only the lease stem versus Leasely (S8). No peer match.
- Extensibility: "LEASETENDER Billing" and "LEASETENDER Care" are clean; caretaker-hand-plus-offer-slip device (11); tagline: "Tends the lease, and tenders the bill with proof."
- Practical: repo `Leasetender` (11 chars, inside the 12 ceiling but over the 7-10 target); deck title fits; spoken LEES-ten-der; typed URL clean; handle TO VERIFY. The ballot gloss is mandatory (12).
- Tier 1. The most complete meaning story and the defense-safe lead; length and the tender gloss are costs the ballot sheet already covers.

### 15. ILAW (ee-LAW)

- Positioning: Partial and misleading at cold hearing. ilaw is light, "ilaw ng tahanan", and also the electricity the demo splits: it ties strongly to one utility line (money) and to visibility of records; the care side is warmth by poetry only. The dominant cold read is an electric company or bulb brand (11 fatal weakness; 12 pre-screen kill), which misdescribes the product rather than merely underselling a half.
- Collisions: no exact match in the 37; electricity-space name density TO VERIFY; the mother-epithet handling caution is real (07, 13). No peer match.
- Extensibility: "ILAW Billing" and "ILAW Care" are clean; filament-as-ledger-line device (11); tagline: "Light on every peso, light on every room."
- Practical: repo `Ilaw` (4 chars); deck title fits; spoken ee-LAW; clean in slots; handle contested TO VERIFY.
- Tier 3. The utility shadow dominates the cold read and the care half is thin; this file aligns with 12's pre-screen kill on register grounds, while noting 11 scored it 77.0 (section 6).

### 16. KEY LEDGER (KEE LEH-jer)

- Positioning: Partial. key covers occupancy, handover, and access; ledger covers money and history; care is implied by key-holding and by what the ledger logs, never stated (11). Honest but care-light, and the two-word shape is the longest slug in the roster.
- Collisions: no exact match in the 37; the far-category noise around "key" (locksmith, password manager) and "ledger" (crypto-hardware mindshare, 10 and 12) is TO VERIFY; no peer match.
- Extensibility: three-word forms are clumsy ("Key Ledger Billing"); better module split is Keys (occupancy) and Ledger (money), keeping the fused wordmark; key-with-ledger-teeth device (11); tagline: "Every key has a ledger."
- Practical: repo `KeyLedger` (9 chars fused); deck title fits; spoken KEE LEH-jer; two-word slug and search noise are the costs; handle TO VERIFY. If it fails its search screen, 12 names Home Ledger as the word fallback inside the same family.
- Tier 2. The sharpest professional option, helpfully differentiated by wit, but care-implied and sitting in two crowded word spaces; backup for the landlord-trust slot.

## 3. Collision roll-up

### 3.1 Exact collisions

None, for any of the 16 candidates, against either screen:
- 37 surveyed names (26 global in `01-landscape.md` section 1, 11 Philippine in section 2): zero exact matches.
- 11 titled peer proposals in `DBMS/Project/GROUP-LIST.md` (rows 1-12, row 12 untitled): zero exact matches.
- Every availability, handle, domain, repo, and clearance question remains TO VERIFY. This screen is desk-level name comparison only; no search, handle, domain, or IPOPHL check was run in this file or in this session.

### 3.2 Near collisions and neighborhoods (all check-procedure items, none confirmed)

| Candidate(s) | Nearest name | Where | Relation | Status |
|---|---|---|---|---|
| UPAYOS, UPALAGA, UPAKEEP, ALUPAY (upa names) | UPPA | `01-landscape.md` section 2 (S23) | Shared upa root, different string | Check item, already flagged in section 7 |
| RENTCARE, RENTMEND | Rent Manager, RentRedi, Rentec Direct, Rentmo, RentFlow PH, RentCircle, Rentably | `01-landscape.md` sections 1-2 | Rent-prefix lane, 7 surveyed users | Crowded lane (section 4.5); no exact |
| RENTMEND | Property Meld | `01-landscape.md` section 1 (S5) | Fuse/repair metaphor in same category | Positioning neighborhood, not a string collision |
| LEASECARE, LESEGA, LEASETENDER | Leasely | `01-landscape.md` section 1 (S8) | Lease/lese stem | Check item (section 7: LEASECARE vs Leasely) |
| UPAKEEP | "upkeep" (common English word) | 11 entry 11, 12 entry 6 | Word-space, maintenance software | TO VERIFY |
| KEY LEDGER | "Ledger", "Key" (common product words) | 10 and 12 flags | Crypto-hardware and locksmith/password noise | TO VERIFY |
| ILAW | "Ilaw" (electricity/utility space) | 11 entry 15 | Common word, wrong-category gravity | TO VERIFY |
| PAROLA | local business and place uses (Tondo-first warning) | 12 entry 14 | Sound and place reading | TO VERIFY |
| PUGAD, AYOS, SETTLE | none surveyed | Common-word density | Ownability, not collision | TO VERIFY |
| SETTLE (and the settle family) | none surveyed; peer acronym SET | `01-landscape.md` white space 5; GROUP-LIST row 2 | Acronym echo only, not a name match | Note at the poll table |
| TENDANT (not carried) | TenantCloud, TurboTenant | `01-landscape.md` sections 1-2 | Tenant stem | Note only; name is out (section 5) |

### 3.3 BARRIO, the double collision

BARRIO is the one name in these two screens that collides on both: it is a live Philippine product (barriosoft.com, S18) and the title of peer Group 10's proposal (GROUP-LIST row 10, "BARRIO - Barangay Automated Reporting and Response for Issues & Operations"). No candidate in this roster uses BARRIO or a close variant, but it is the standing precedent that any local noun must clear the market screen and the classroom screen at once (landscape sections 5.4 and 7; V2 criterion 6). If a future shortlist revives a local noun, it inherits both checks, and the classroom half is not negotiable.

### 3.4 Peer screen notes

- No roster name matches CLAIM, SET, F.I.N.D.I.T, STaR, BARRIO, Ticket Queuing, Internship/OJT, Lost-and-Found, or the Centralized Task-Management title.
- RENTCARE/LEASECARE share the care root with DORMCARE (GROUP-LIST row 5) and RENTMEND/RENTCARE share the rent root with RENTRACK (row 4). Both peer titles are this project team's own legacy subsystem proposals, so this is deliberate continuity, not a clash. New artifacts must still not present the merged product as simply RENTRACK or DORMCARE; those names survive as internal app/folder names only (V2 sections 1 and 5).

## 4. Tier roll-up and ballot hygiene

Tier 1, lead-ready (5): UPAYOS, KALUPA, UPAKEEP (with booth read-aloud), RENTMEND, LEASETENDER. All name both modules, survive their slots, and carry at most one cheap gate.

Tier 2, backup (9): AYOS (ownability screen and money-half thinness), LEASECARE (generic register), RENTCARE (generic mash-up), UPALAGA (pet/ward cold-read gate), SETTLE (care-soft, common word), ALUPAY (fintech drag), PUGAD (money half idiomatic, cold-claim gate), LESEGA (hidden care fragment, suffix suspicion), KEY LEDGER (care implied, crowded words).

Tier 3, not viable as positioned (2): PAROLA (names neither module; payroll joke misdescribes the money side; 12 kill), ILAW (cold read lands on an electric company; care half thin; 12 pre-screen kill).

Ballot hygiene (from the generators' own vote-split warnings, enforced here): one form per near-identical family on any single ballot. ayos-order: UPAYOS (AYOSUPA folded); alaga-order: UPALAGA or ALAGAUPA, never both; -CARE compound: RENTCARE or LEASECARE, not both; settle: SETTLE or ROOMSETTLE, not both; mend: RENTMEND only; tender: LEASETENDER only; keep: UPAKEEP only; ledger: KEY LEDGER only; metaphor: at most PUGAD from this roster (PAROLA and ILAW are Tier 3). A clean example slate of eight for the poll, drawn only from Tier 1 and Tier 2 and respecting one-per-family: UPAYOS, KALUPA, UPAKEEP, LEASETENDER, RENTMEND, AYOS, LEASECARE (or RENTCARE), PUGAD. That slate is a suggestion for field construction, not a ranking and not a decision.

## 5. Names not carried, with reasons

Existing shortlist (V2 file):
- ALAGAUPA: same roots as UPALAGA, care-first order, 5 syllables, ga-u junction; continuity variant only (11 merge A; 13 desk-passes both).
- RENTKEEP: 11 rank 18, billing invisible without explanation, storage flavor; pre-screened by 12 (keep vote consolidates behind UPAKEEP).
- CARETRACK: 11 rank 20, weakest legacy money half, two common words; pre-screened by 12.

File 05 (fusion compounds):
- AYOSUPA: order twin of UPAYOS, folded (11 merge B).
- ROOMSETTLE, SETTLEIN: settle family; SETTLE block covers the verb; SETTLEIN's verb-phrase shape reads as an instruction in the repo slot.
- RENTKEEPER, LEASEKEEP, ROOMKEEP: keep-family duplicates of UPAKEEP/RENTKEEP; one keep-name only (05 vote-split warning).
- LEASEMEND, UNITMEND, DORMMEND, RENTTEND: mend/tend family duplicates; DORMMEND also narrows the setting to dormitories (05).
- TENANTEND, UNITENDER, ROOMTENDER, UPAALAGA, BEDTALLY: family duplicates or partial coverage; UPAALAGA is the same roots as ALAGAUPA reversed (05 marks all three groups).

File 06 (Filipino):
- TIRALAGA: 11 rank 21 (57.0); 12 pre-screen fatal (transcription knockout versus "talaga" plus the tira-leftovers reading); 13 keeps it conditional on the same tests, which this file does not spend a poll slot on.
- KALINGAUPA, SILONGUPA, LINGAPUPA, ARUGAUPA, LINISUPA, ALAGATIRA: below the top two in their own file or overlapping the upa lane; 13's CLEAR/CAVEAT list covers them if the team ever reopens the Filipino field.
- TAHANAYOS, BAHAYALAGA, TALAUPA, HUSAYUPA, UPATIRA, BAHAYUPA, SILONGAYOS, SAMAHALAGA: billing-silent or care-silent cold (fail C1 without a tagline); SAMAHALAGA is rejected outright in 13 for the sama+halaga parse.

File 07 (metaphors):
- NESTLEDGER, NESTEGG, NESTKEEP, ROOST, KEEPER, STEWARD, HOUSEKEEP, HARBOR, TULAY, TANGLAW, BUBONG, KUBO, HALIGI, ANGKLA, HARDIN: metaphor depth or common-word cost; 12 pre-screened NESTLEDGER; none outranks PAROLA, PUGAD, or ILAW inside its own file, and PAROLA/ILAW are Tier 3 here.

File 08 (operational):
- TEND, KEEP, ORDERLY, TIDY, ALAGA, BANTAY, TALLY, MEND, LEDGER, SINGIL, KUMPUNI: below the file's top three, or family duplicates (KEEP vs UPAKEEP, MEND vs RENTMEND, ALAGA vs UPALAGA, LEDGER vs KEY LEDGER), or single-module verbs.

File 09 (coined):
- TENDANT: 12 kill (the tenant/tend pun dies when spoken; phone test resolves to "tenant"; money half absent). This file agrees.
- TENDERA, SALUPA, KALIGA, ALAGUP, UPALIN, UPAGA, SEGAUPA, ARUGA, TENUGA, KUSTODIA, GASTOKA, SEWALAGA, LINGUPA, ALUGO: below KALUPA/ALUPAY/LESEGA in their own file; several are single-module (care-only or billing-only).

File 10 (professional):
- HOME LEDGER, CASA LEDGER, KATIWALA, UNIT STEWARD, CASA KEEPER, CASA CURA, BAHAY LEDGER, TAHANAN LEDGER, HOME STEWARD, KALINGA LEDGER, UNIT LEDGER, STEWARD, CURA, PAMANA, QUARTERS, CUSTODIA, HEARTH LEDGER, ESTATE LEDGER: care implied or ledger-crowded; 12 folds this family into KEY LEDGER as the professional representative; 11 ranks CASA LEDGER 17, HOME LEDGER 19, and the rest below its pool.

## 6. Limits, open checks, and conflicts to reconcile

- No availability, handle, domain, GitHub, npm, or IPOPHL check was run for any candidate in this file; every such question is TO VERIFY under `04-brand-pack.md` section 2.3. Nothing here is a clearance claim.
- No read-aloud was run in this session. Spoken columns are paper judgments from 11, 12, and 13; the file 03 cold-read protocol (Tagalog-first, Cebuano-first, Ilocano-first readers) and the say-and-spell tests are still outstanding for the finalists, and the upa-in-Cebuano question (13, item 8.1) hangs over every upa name.
- Tiering is this file's judgment on the five task screens; the poll and Carl's confirmation decide (11 section 8; 04-rubric section 7).
- Stated conflicts so the lead can reconcile rather than discover: 11 scored PAROLA 86.0 and ILAW 77.0 as pollable, and 13 desk-passes the Filipino CLEARs including ALAGAUPA and SILONGUPA; this file tiers PAROLA and ILAW Tier 3 on positioning and register grounds, aligning with 12's kills. 11 keeps UPALAGA over ALAGAUPA; 12 keeps ALAGAUPA as the entry and 13 calls it the continuity anchor; this file carries UPALAGA as the family form with ALAGAUPA as the one-substitution variant, per the rule that only one alaga order ballots.
- One decision-mechanics mismatch is still open from `01-landscape.md` section 7: the brief says an 8-member team poll decides; V2 file 04 section 2.4 records Carl as final decider. The real method belongs in the name ADR; this file does not touch it.
