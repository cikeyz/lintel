# 12 - Anti-Cringe Red Team: The Fire the Candidates Must Survive

Status: DRAFT adversarial review, 2026-10-02. Decides nothing. Every candidate below stays on the table unless a later poll or Carl removes it; this file only records where each one bleeds.
Scope: one fused web software for shared student condo management in the Philippines (rental/billing + property care). Audience of 8 students polling under direction "good not tacky, witty not cringe". Readers who must not cringe: a small landlord reading a peso statement, a student tenant reading a bill, a professor at defense.
Read first: files 05 through 10 (generation top-5s), `02-naming-playbook.md` (cringe checklist items 1-10, principles P1-P10), `03-filipino-naming-notes.md` (screening method, trap catalog, cold-read protocol), `../DBMS-MERGED-PROJECT-BLUEPRINT-V2/05-naming-candidates.md` (existing shortlist of 5).
Rules honored: ASCII only, hyphens only, no em dashes. No availability, domain, handle, or trademark check was run this session; every collision note is a judgment marked "to verify", never a search result. No slang search or speaker test was run; every Filipino second-reading below is either sourced to file 03 or marked [SPEAKER-CHECK].

Verdicts: KILL (do not ballot), KEEP (ballot-ready after stated minor fix), KEEP-WITH-FIX (ballot only if the stated fix passes first).
Severity: fatal (structural, no fix repairs it), major (ballot-blocker until a named test passes), minor (note it, carry a subtitle or screen).
Fairness rule, enforced throughout: unfamiliarity is never a finding. A coined word nobody has seen (KALUPA, UPAYOS) loses nothing for being new; it is judged on say-and-spell, cold-claim, and register only.

---

## 1. The 16 brought into the fire (selection and dedupe)

Drawn from the six generation top-5s plus the existing shortlist, deduped so no root family gets two ballots:

| # | Candidate | Source |
|---|---|---|
| 1 | RENTCARE | Existing shortlist, literal baseline |
| 2 | LEASECARE | Existing shortlist |
| 3 | ALAGAUPA | Existing shortlist, Filipino baseline |
| 4 | UPAYOS | File 06 rank 1 (27/30) |
| 5 | AYOSUPA | Files 05 and 06 overlap (care-first order of the same roots) |
| 6 | UPAKEEP | Files 05 and 08 overlap (08 rank 2, 27/30) |
| 7 | AYOS (bare) | File 08 rank 1 (28/30) |
| 8 | LEASETENDER | File 05 rank 1 |
| 9 | RENTMEND | File 05 rank 3 |
| 10 | ROOMSETTLE | File 05 rank 4; also carries bare SETTLE (file 08 rank 3) |
| 11 | KALUPA | File 09 rank 1 (28/30) |
| 12 | ALUPAY | File 09 rank 2 (27/30) |
| 13 | TENDANT | File 09 rank 5, wittiest construction claim |
| 14 | PAROLA | File 07 rank 1 (28/30) |
| 15 | PUGAD | File 07 rank 2 (26/30) |
| 16 | Key Ledger | File 10 rank 2; sole professional-direction rep (covers Home Ledger, Casa Ledger, Katiwala, Unit Steward by family) |

Dedupe decisions, stated so nobody re-adds them quietly:
- UPALAGA folds into entry 3 (same roots as ALAGAUPA, billing-first order; ballot at most one alaga-order).
- Bare SETTLE folds into entry 10 (same verb, same dispute-first risk; ballot at most one settle-name).
- Home Ledger, Casa Ledger, Katiwala, Unit Steward fold into entry 16 (one professional rep is enough; see pre-screen notes for what each cost).
- RENTKEEP and CARETRACK (existing shortlist) do not get entries; see pre-screen kills.

---

## 2. The fire, candidate by candidate

### 1. RENTCARE
Attack:
- Forced-fusion smell (P2): "rent" plus "care" stapled with the seam showing. File 05 itself concedes it may read as a lazy mash-up rather than a brand. It survives P2 only because the staple needs no explainer, which is a low bar passed by accident.
- Over-cleverness: none, and that is the other charge. Zero wit in a poll whose brief asks for wit; it wins no vote on charm, only on clarity.
- Sound-alikes: none found. Spells clean, says clean.
- Demographic read: landlord trusts it (says rent and care plainly next to peso amounts); students find it boring, not cringe; professor tolerates it but may ask why the team did not try harder.
- Checklist: hits P6-adjacent genericism (dictionary-word compound, highest collision class in the set, to verify) and nothing else.
Verdict: KEEP-WITH-FIX. Severity: minor. Fix: run the web/handle screen before the poll, not after; ballot at most one of RENTCARE / LEASECARE / CARETRACK so the safe vote does not split three ways.

### 2. LEASECARE
Attack:
- Same P2 staple as RENTCARE with one root swapped. "Lease" buys real coverage (contract, deposit, billing cycle, move-out) that "rent" only implies, so the RENTRACK half is stronger here and the name is honest about it.
- Register misfit: formal-flat for student voters. File 05 flags it as slightly formal for a student PPT; in an 8-student poll, formal-flat loses to anything with a pulse unless the subtitle warms it.
- Sound-alikes: none found. LEES-CARE reads clean tired-and-fast.
- Demographic read: landlord trusts it most of the -CARE family (lease is landlord vocabulary); students shrug; professor respects it.
- Checklist: same P6 genericism as RENTCARE (to verify), nothing else.
Verdict: KEEP-WITH-FIX. Severity: minor. Fix: identical to RENTCARE (pre-poll screen; ballot only one -CARE compound). If both survive screening, the poll picks the money root (rent vs lease), not two slots.

### 3. ALAGAUPA
Attack:
- Mouthfeel (P4): five spoken syllables against eight written characters. The written string is short; the spoken string is long, and criterion 3 of the naming brief is a read-aloud test. File 03 section 4.4 states this plainly.
- Seam risk: the a-ga-u vowel junction re-splits unaided into ala plus gaupa, and an English-trained reader glues "gau" into the "gauge" vowel (file 03 section 1, analysis not a measured result). The intended split needs the reader to already know both roots.
- Register (playbook 2.5 extra gate): "alaga" names the cared-for charge as well as the act (file 03 section 2.1, sourced). On a billing surface, tenants read as the alaga next to peso amounts, which casts them as wards or pets. Describing the unit as alaga is fine; the name cannot choose which one the reader hears.
- Cross-language: the upa Bisaya claim in file 03 is single-blog-sourced [SPEAKER-CHECK]. Not a finding, but the check must run before ballot because every upa-name inherits it.
- Demographic read: students love it (familiar, warm, already seen); landlord sees warmth, needs one beat to parse; professor asks about the seam, fairly.
Verdict: KEEP-WITH-FIX. Severity: major. Fix: run the file 03 cold-read protocol (one Tagalog-first, one Cebuano-first, one English-first reader; read aloud, transcribe from memory, state meaning) before it ballots. Converged split plus no negative volunteered meaning, or it drops to UPAYOS/UPALAGA order. The beloved baseline must earn its slot like everything else.

### 4. UPAYOS
Attack:
- Stress wobble: an English-influenced reader splits AY as "pay" and says u-PAY-os instead of oo-pa-yos (file 06). One read-aloud settles it; the Tagalog syllabification is natural, the English one is a cold-read artifact.
- Slang load: colloquial "ayos!" (cool, all good) gives the voice its wink and simultaneously risks an unserious read on a statement. Both directions are real; neither is fatal.
- Sound-alikes: visual near-neighbor "paayos" (have something repaired) is on-message, not harmful. No hostile second reading found in Tagalog.
- Demographic read: landlord reads workmanlike honesty ("ayos ang singil"); students grin ("ayos!"); professor gets the native double meaning (repaired AND settled) with no footnote.
- Checklist: short-coin collision risk only (six letters collide easily, to verify).
Verdict: KEEP. Severity: minor. Fix: one say-and-spell pass plus availability screen. Cleanest fused coin in the fire.

### 5. AYOSUPA
Attack:
- Same two roots as UPAYOS, care-first. The four-syllable cost buys nothing UPAYOS does not already say shorter, so this entry exists to test order, not to double the ayos vote.
- SUPA substring: harmless in Tagalog, unchecked in Ilocano and Bisaya (file 06) [SPEAKER-CHECK]. An English ear may also hear "souper"/"super" clipping; not hostile, but note it and listen in the cold read.
- Demographic read: near-identical to UPAYOS, marginally softer opening sound (file 05's CARELEASE logic applied to Filipino roots).
- Checklist: nothing beyond the SUPA check and short-coin collision (to verify).
Verdict: KEEP-WITH-FIX. Severity: minor. Fix: slang read on SUPA before lock; ballot UPAYOS or AYOSUPA, never both. Poll picks the order it likes, then the loser stays dead.

### 6. UPAKEEP
Attack:
- Spelling lesson: the coined parse (upa plus keep) must be taught once against the real word "upkeep" (file 08). Say it aloud in the poll before voting or the first hearing resolves to English "upkeep" and the Filipino half never lands.
- That misparse is benign, which saves it: "upkeep" means maintenance, so even the listener who misses "upa" hears the care half correctly. A pun that degrades gracefully instead of collapsing passes playbook 2.1 by ear.
- "Keep" storage echo (locker-service flavor, per file 05 on RENTKEEP) rides along; the upa half offsets it toward money.
- Demographic read: landlord hears upkeep-duty, trusts it; students hear the Taglish wink; professor gets bilingual fusion with a one-breath story ("upa plus upkeep, in one word").
Verdict: KEEP. Severity: minor. Fix: mandatory read-aloud at ballot time; subtitle carries explicit billing so "upkeep" does not lean maintenance-only.

### 7. AYOS (bare)
Attack:
- Ownability (P6, the teeth of this file): a four-letter everyday adjective is the hardest shape in the fire to own. Common-word single terms collide everywhere (to verify), and a classroom build that picks an unscreenable word renames later at maximum embarrassment cost.
- C1 thinness: "ayos" covers repaired and settled-by-extension, but billing arrives by implication only. The subtitle does real load-bearing work here, more than for any other survivor candidate.
- Register: slang "ayos!" praise reads informal for a defense title unless the deck frames it as precision ("in order") rather than vibes ("cool").
- Demographic read: students adore it (poll-ability 5, shortest fuse to a vote); landlord accepts it on a statement ("ayos" next to an amount reads "in order"); professor asks whether the team named a product or an interjection, fairly.
Verdict: KEEP-WITH-FIX. Severity: major. Fix: earliest availability screen of any candidate; if the screen fails, UPAYOS is the standing fallback and this entry converts to a tagline, not a name. Top scorer does not mean most ballotable.

### 8. LEASETENDER
Attack:
- Length: 11 characters, inside the 12 ceiling but over the 7-10 target, longest in the fire alongside the metaphor picks. Every handle, slug, and title slide pays the tax.
- Explanation cost: "tender" as noun (formal bid offer) needs one line on first hearing (file 05 admits it). The line exists ("tends the lease, and tenders the bill with proof"), so P5 passes, but barely, and only if the gloss prints on the ballot.
- Double-meaning audit: caretaker-tender plus paperwork-tender is the only true double on both halves in the fire. No hostile second reading found in English or Filipino. "Tender" as adjective (gentle) is benign.
- Demographic read: landlord and professor love it (contract language, professional ring); students find it the driest wit in the fire. Formal without being stiff.
Verdict: KEEP. Severity: minor. Fix: ballot gloss mandatory; subtitle warm. The defense-safe pick that still has a pulse.

### 9. RENTMEND
Attack:
- Category fit (P7): "mend" is tailoring vocabulary first (clothing repair, darning). A landlord tool named RENTMEND risks the sewing-shop read on cold hearing; the repair signal is strong but aimed at the wrong trade until the subtitle corrects it.
- C1 partial: rent anchors billing, mend covers the repair arc, occupancy rides on implication. The subtitle must name tracking or the demo's Unit 1205 anchor does.
- Sound: RENT-MEND is blunt, two stressed beats, survives tired-and-fast. No hostile readings found.
- Demographic read: landlord gets it instantly; students find it plain-charming; professor nods at the repair signal keep/guard names lack.
Verdict: KEEP. Severity: minor. Fix: subtitle carries occupancy/tracking; screen for mending-service collision (to verify). Shortest complete fusion in the fire.

### 10. ROOMSETTLE
Attack:
- Dispute-first reading: "settle" can frame every tenancy as an argument waiting to close (file 05). On a tenant-visible bill, "settle up" sits one step from the pay-up verbs the brand pack bans in tenant surfaces; the defense is that "all settled" is a calm closed state, not an accusation. Both readings are live, so the title slide must frame the move-in meaning ("settle in") first, deliberately.
- Triple meaning (pay up, resolve, move in) borders on P5 semicolon territory: one verb doing three jobs needs the pitch line ("settle in, settle up, all settled") printed with it, or voters hear only the job they fear.
- Sound and spelling: clean, 10 letters, no clusters, no second-language traps found.
- Demographic read: landlord hears closed books (trust); students hear move-in warmth; professor hears the calm-conflict verb the brand voice wants, provided the deck frames it.
Verdict: KEEP-WITH-FIX. Severity: minor. Fix: frame move-in meaning on the title slide; use "settled" as state, never "settle up!" as imperative, in all copy.

### 11. KALUPA
Attack:
- Opaque root: "kalinga" needs one beat to hear inside the coin on first encounter (file 09 admits it). The wit is retrospective (obvious forever once pointed out), which means the ballot gloss does the pointing and P5's one-breath story ("kalinga for the room, upa for the bill") must print beside it.
- "Lupa" inside: soil/land. Benign and arguably on-message for property (the logo gets a soil-and-unit story free, per file 09), but listen in the cold read for schoolyard flattening to "dirt". No vulgarity found; this is a tone check, not a trap.
- Kalinga province/people association: positive (caring), not unfortunate (file 06). Coined shape means no region is disadvantaged (file 03 section 5.4 framing); unfamiliarity costs it nothing under this file's fairness rule.
- Demographic read: students enjoy saying it (three open syllables); landlord needs one intro, then it sticks; professor recognizes the ALERTO register (short, vowel-friendly, domain-relevant) and asks for the backronym, which should exist before defense.
Verdict: KEEP. Severity: minor. Fix: native slang read per file 03 step 8; availability screen; draft the backronym answer before the poll, not after.

### 12. ALUPAY
Attack:
- Fintech gravity (P7): the "-pay" tail drags the name into the wallet-brand category (GCash/PayMaya-saturated market). It promises payments while the product is rental operations plus property care; the care half is one soft syllable against a money tail everyone hears first. C1 imbalance, stated plainly.
- Ear test: ah-LOO-pay reads as one word cold, so the pun does not need spelling (passes 2.1). The cost is category, not construction.
- Sound-alikes: none hostile found. Spells after hearing with no clusters.
- Demographic read: students vote for it fastest (every member instantly parses "pay"); landlord trusts it; professor raises the fintech-clone eyebrow and asks where the care half lives, fairly.
Verdict: KEEP-WITH-FIX. Severity: minor. Fix: subtitle must carry the care half explicitly; screen the crowded -pay space early (to verify). Instantly legible, at the cost of one eyebrow.

### 13. TENDANT
Attack:
- By-ear failure (playbook 2.1, the line itself): the tenant/tend fusion only exists written down. Spoken, it resolves to "tenant" with a swallowed vowel, so the wit requires the team in the room with a slide. That is performing for the namer, not inviting the audience in (P10).
- Phone-test collision (P1): dictate it to someone who never saw it and they will spell T-E-N-A-N-T, the wrong word. A name that loses to its own root on every phone call leaks goodwill forever.
- Register: "attendant" family echo (service staff, not system). English-only with zero Filipino root for a Manila panel (file 09 admits it); stress wobbles toward a French TON-dahn read.
- Demographic read: students smirk once, then misspell it; landlord hears a staffing agency; professor asks why the product is named after the renter instead of the system.
Verdict: KILL. Severity: major. Reason: structural, not cosmetic. No subtitle, gloss, or story repairs a pun that dies the moment it is spoken. The cleverest construction in the fire is also the least sayable.

### 14. PAROLA
Attack:
- Wrong-domain central joke: the parola/payroll near-homophone is the entire wit claim, and payroll means salaries, not rent. Checklist item 9 fires cleanly: the name promises a money system the product does not keep. A joke pointing at the wrong ledger is worse than no joke.
- Cold-claim distance: unaided, a listener gets a lighthouse (maritime, coast-guard image for a Cubao condotel tool) and must be walked to condo management in two sentences. That is P5 failing twice over.
- Place-name collision: Manila listeners may first hear the Tondo place name before any lighthouse or payroll reading [SPEAKER-CHECK in the cold read; if the room hears Tondo first, the maritime story never launches].
- Spanish pass is clean (parola, word/speech, harmless), which is the only check it clears without help.
- Demographic read: students laugh at the payroll wink (the laugh is the trap); landlord wonders why the rent tool is named after wages or a lighthouse; professor asks what any of it has to do with billing, and there is no good one-breath answer.
Verdict: KILL. Severity: major. Reason: highest wit score in the set spent on a pun that misdescribes the product. Charm aimed at the wrong ledger.

### 15. PUGAD
Attack:
- Pet-shop gravity: "pugad" (nest) reads animal shelter or bird shop on cold hearing (file 07 admits it); "den/hangout" sense (tambayan) is charming for students but unserious next to peso amounts until the subtitle intervenes.
- English-dependent money half: the nest-egg echo needs an English-idiom listener. A Filipino-first hearer gets nest with no egg, so half the fusion is a language-gated bonus, not a cold claim.
- Pugad Lawin echo: likely a plus with a Filipino panel, but test it; history in a product name reads as either resonance or presumption, and the room decides, not the proposer.
- Register gate (playbook 2.5): run the native-speaker billing-document check. Warm on a slide is not the same as trustworthy on a statement.
- Demographic read: students find it cutest in the fire (a mild warning, not an asset); landlord needs the subtitle to take it seriously; professor asks for the nest-egg gloss, which is one semicolon past one breath.
Verdict: KEEP-WITH-FIX. Severity: minor. Fix: cold-claim test (nest-egg unaided or it ballots as nest-only with billing in the subtitle); billing-document register check; availability screen (short common word, to verify).

### 16. Key Ledger
Attack:
- Search collision (P6): "Ledger" is dominated by crypto-hardware mindshare and "key" by locksmiths and password managers (file 10 admits both). The screen here is not routine; expect noise and budget verification week accordingly (to verify).
- Two-word weight: nine letters plus a space, fused handle KeyLedger, longest slug shape in the fire. Says nothing in one breath that the handle preserves.
- Wit audit: keys-for-occupancy plus ledger-for-money is honest fusion, but dry. It wins no student vote on charm; it wins the landlord-trust vote unopposed, which is a real constituency, not a consolation.
- Sound-alikes: none hostile. Reads clean in English and Pinoy English alike.
- Demographic read: landlord trusts it most in the fire (this is its whole campaign); students yawn politely; professor finds it respectable and slightly corporate.
Verdict: KEEP-WITH-FIX. Severity: minor. Fix: heaviest pre-poll search screen in the set; if the crypto noise drowns it, Home Ledger is the fallback word, not a second ballot slot.

---

## 3. Pre-screen kills (did not reach the fire, stated briefly so they stay dead)

- TIRALAGA (file 06 rank 3): fails the C2 say-and-spell knockout its own file prescribes. It sounds almost exactly like everyday "talaga" (really), so transcription fails, plus "tira" carries the leftovers/second-hand sense. Two independent fatal readings; no order-swapping rescues it.
- RENTKEEP (existing shortlist): storage/locker flavor with billing-by-explanation; the keep-vote consolidates behind UPAKEEP, which says the same custody story with a money root inside it.
- CARETRACK / TRACKCARE (existing): two common words, inherits nothing RENTCARE and LEASECARE do not already cover; ballots as a third -CARE/-TRACK slot only to split the safe vote.
- NESTLEDGER (file 07 rank 5): first-hearing parse "nestled-ger" is the hardest read-aloud in its set; a fusion nobody can say cold is not a fusion.
- ILAW (file 07): electric-company read plus the "ilaw ng tahanan" mother-phrase caution (file 07); short common word with collision stacked on register risk.
- Home Ledger, Casa Ledger, Katiwala, Unit Steward (file 10): covered by the Key Ledger verdict; Katiwala additionally carries church/co-op register plus four syllables, Casa Ledger the furniture/realtor crowd, Home Ledger the least personality per its own file.

---

## 4. The kill list

1. TENDANT (major): pun dies when spoken; phone-test loses to its own root "tenant".
2. PAROLA (major): central joke points at the wrong ledger (payroll, not rent); cold listener gets lighthouse-or-Tondo.
3. TIRALAGA (pre-screen, fatal): transcription knockout against "talaga" plus the leftovers reading.

---

## 5. Survivors of the fire (no major or fatal finding)

Twelve, ballot-eligible after their minor fixes: RENTCARE, LEASECARE, UPAYOS, AYOSUPA, UPAKEEP, LEASETENDER, RENTMEND, ROOMSETTLE, KALUPA, ALUPAY, PUGAD, Key Ledger.
Two await a major-gated test before they may join the ballot: ALAGAUPA (cold-read protocol) and AYOS (availability screen, UPAYOS as fallback).

---

## 6. Calibration note

The line sat where the playbook said it would, not where the scores pointed. The three top scorers split three fates: UPAYOS and KALUPA survived because their wit works by ear with no hostile second reading in either language, while AYOS drew a major on ownability because a four-letter everyday adjective cannot be screened into safety, and PAROLA died because its celebrated payroll echo describes salaries instead of rent. Nothing died for being unfamiliar (coined entries faced only say-and-spell and register tests) and nothing died for being boring (both -CARE baselines survived with a screen-and-consolidate fix). Kills were reserved for structural failures: a pun that needs its spelling, a joke aimed at the wrong ledger, a transcription that resolves to another word. Majors went to beloved names that must earn the ballot through a live reader or a live search. In practice the fire favored names whose cleverness degrades gracefully (UPAKEEP heard as "upkeep" still means maintenance; KALUPA unheard still sounds like a word) and punished names whose cleverness collapses without the team in the room.

---

## 7. Open checks ledger (verbatim handoffs to the verifier)

1. Cold-read protocol (file 03 section 5.5, three reader types) outstanding for: ALAGAUPA, KALUPA, AYOSUPA (SUPA substring), PUGAD (nest-egg unaided), UPAKEEP (upkeep parse).
2. upa Bisaya sense: single-blog claim unresolved; ask a speaker, do not trust the blog either way. Gates every upa-name (entries 3-6).
3. Availability/web/handle screens outstanding for all 16; earliest for AYOS and Key Ledger (crypto noise), latest for nobody.
4. No slang-search, social search, domain, or IPOPHL glance was run for any entry. Uniqueness notes above are impressions only.

(End of file)
