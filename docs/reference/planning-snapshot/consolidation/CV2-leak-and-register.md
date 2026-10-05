# CV2 - Branch-B Leak Sweep + Fix-Register Coverage Audit

Verifier: CV2 (consolidation swarm verification pass). Date: 2026-10-03.
Write scope: this file only. All audited files were read-only.
Context: ONE fused software named Lintel (single app). Branch-A (two-app REST) docs are superseded record. C01-C11 are the consolidation outputs; C07 must absorb the six verifier files from `DBMS-MERGED-PROJECT-BLUEPRINT/` (V1-V3) and `DBMS-MERGED-PROJECT-BLUEPRINT-V2/` (V1-V3).

Method:
- Read all 11 consolidation writer files (C01-C11), in full or in every range a search term touched; every quoted passage below was verified by reading its surrounding lines.
- Scripted case-insensitive grep over C01-C11 for the 12 requested terms: HMAC, outbox, inbox, service auth, /v1, DORMCARE_BASE_URL, stub, live-switch, cross-system, two systems, separate database, two app. Result: 351 unique hit lines (C01 12, C02 26, C03 111, C04 40, C05 13, C06 67, C07 7, C08 37, C09 27, C10 8, C11 3).
- Follow-up family grep for wire artifacts the terms imply: reconcile, seq, event_id/eventId, STALE_REJECTED, DUPLICATE_IGNORED, peer. This exposed the C05 cluster below; without it the sweep would have under-reported.
- Read all six verifier files in full; read C07 in full; script-counted C07's table rows and statuses.

Classification used in the sweep:
- LIVE-LEAK: presents a two-app/REST/HMAC/outbox/inbox/service-auth/cross-system (or its direct wire machinery: seq, stale, event-id replay, reconcile) as the live design, not as retired or remapped.
- MARKED: clearly carries a supersession/retirement/disposition label (DEAD, [RETIRED], "What dies", "What can go", "Replaced by", supersession note).
- CONTEXT-OK: the term is a historical citation, a legitimate surviving thing with the same name, or a correct post-fusion construction.

## 1. Leak sweep - LIVE-LEAK findings

### 1.1 Findings table

| ID | Passage | Class | Severity | Evidence (counter-rule) | Fix |
|---|---|---|---|---|---|
| L-01 | C05-workflows.md:273-275. F2.6: "Stale restriction (sequence at or below stored, or older occurredAt ...) is rejected 409 STALE_REJECTED" as live assignment behavior. | LIVE-LEAK | major | C03:273 wire ordering DEAD, replaced by state-machine preconditions; C05:63-67 adaptation rule does not cover stored seq. | Rewrite as state precondition: restrict only from clear/available or idempotent re-apply, else 409 SPACE_RESTRICTED; drop seq/occurredAt. |
| L-02 | C05-workflows.md:368-371. Billing internal rule: "post-commit handlers (reminders, inspection requests) run only after COMMIT"; source note cites the input's outbox worker. | LIVE-LEAK | minor | C03:240 + C03:258 make inspection open same-tx with tenancy close; only reminders/notifications are post-commit (C03:275). | Fix handler list to reminders/notifications only; inspection open is same tx. |
| L-03 | C05-workflows.md:385. F3.5 SQL proof: "the event inbox `event_id` must all be zero rows". | LIVE-LEAK | minor | C01:101 and C02:239 delete inbox; C02:477 says the probe applies only if inbox is retained (default deleted). | Drop the inbox leg; keep bill_item and allocation dup groups (C08:64). |
| L-04 | C05-workflows.md:1328-1331. F13.3: "Space tracks restriction state plus reason plus timestamp plus ordering sequence per space". | LIVE-LEAK | major | C03:206/291/385: last_seq store DEAD; C01:750 drops last_dormcare_seq. | Remove the stored sequence; track state + reason + timestamp only. |
| L-05 | C05-workflows.md:1337-1346. F13.4: SpaceRestricted/SpaceCleared "with ... event id, sequence, occurred-at"; clearance "needs a strictly greater sequence than stored". | LIVE-LEAK | major | C03:168 eventId/seq/occurredAt die with the wire; C03:273 state preconditions replace the greater-than rule. | Carry space ref + reason only; clearance precondition = state is RESTRICTED. |
| L-06 | C05-workflows.md:1354-1364. F13.5: ALT-7b nightly availability reconcile ("higher sequence wins"); ERR-7a stale/duplicate seq 409 STALE_REJECTED; ERR-7b equal-sequence rejection; ERR-7c event-id replay 200 DUPLICATE_IGNORED. | LIVE-LEAK | major | C03:183/210/291 reconcile DEAD (direct row read replaces it); C03:273 seq DEAD; C08:73 idempotency is mutation-level, not eventId. | Replace with: no reconcile job; state preconditions; user Idempotency-Key semantics (same key same body = replay). |
| L-07 | C05-workflows.md:1366-1376. F13.5: ERR-7e wrong-module credential 403 SCOPE_DENIED; ERR-7g reconcile job as the lost-clearance mitigation; ERR-7h "clearance is event-only" 409. | LIVE-LEAK | major | C03:306 SCOPE_DENIED DEAD (no service scopes); C03:183 reconcile DEAD; C03:405 admin override + M2 clearance operation replace webhook-only wording. | Module permission denial = 403 FORBIDDEN/FORBIDDEN_ROLE; drop reconcile; align with C03:405. |
| L-08 | C05-workflows.md:1386. F13.6: "Higher sequence wins on reconcile". | LIVE-LEAK | major | Same as L-06. | Delete the postcondition. |
| L-09 | C05-workflows.md:1392-1395. F13.7 state diagram guards on seq ("seq greater than stored", "stale or duplicate seq, 409 STALE_REJECTED"). | LIVE-LEAK | major | Same as L-06. | Redraw guards as state preconditions: AVAILABLE -> RESTRICTED; RESTRICTED -> AVAILABLE; else 409. |
| L-10 | C05-workflows.md:1443-1448. F14.3 handoff "carries ... event id, sequence, occurred-at, idempotency key" as live fields. | LIVE-LEAK | major | C03:168 + C03:408: eventId/seq/occurredAt DEAD; C03:226 internal signature carries inspectionId/amount/classification/verifiedBy/evidenceIds. | Trim the carried-field list to the C03:226 signature plus the user Idempotency-Key. |
| L-11 | C05-workflows.md:1480-1485. F14.5: stale verifiedAt 409 STALE_REJECTED "exception to the per-space sequence rule"; "same event id retried returns 200 DUPLICATE_IGNORED". | LIVE-LEAK | major | C03:274 staleness MODIFIED to one-open-verification-per-inspection (superseding writes a new row); C08:73 event-id replay replaced. | Adopt the C03:274 rule; replay via mutation Idempotency-Key. |
| L-12 | C05-workflows.md:1501-1508. F14.6: "one event log row with status processed"; failed handoffs "write a refusal or dedup record". | LIVE-LEAK | minor | No event-log or dedup table exists in the fused schema (C01 section 1 lists 25 domain + 5 infra tables); C03:408 maps wire fields to audit rows and history. | Recast to audit row + state guard; drop the dedup record. |
| L-13 | C05-workflows.md:1526-1533. F14.8 diagram: emits "ChargeApproved ... plus eventId"; "replay eventId -> 200 DUPLICATE_IGNORED". | LIVE-LEAK | major | C03:168/408 + C08:73 as above. | Emit in-process call + audit row; replay uses Idempotency-Key. |
| L-14 | C05-workflows.md:1570. Scheduled jobs: "Availability reconcile ... nightly compare ... last sequence ... higher sequence wins, with audit row and dashboard alert" as a live job. | LIVE-LEAK | major | C03:183 reconcile DEAD; C03:291 direct row read; C06:451/594 reconcile and its alert surface die with the wire. | Delete the row; if an integrity check is wanted, propose it as a new item with an owner, not the wire reconcile. |
| L-15 | C05-workflows.md:1582. Cross-cutting rule: "event-log `event_id` PK" as idempotency mechanism. | LIVE-LEAK | minor | Same as L-12; C08:73 mutation-level UQs. | Replace with the named DB UQs (C08:73). |
| L-16 | C05-workflows.md:1599-1602. Cross-cutting rule: "Ordering survives internally: store last sequence per space; reject stale ... 409 STALE_REJECTED". | LIVE-LEAK | major | C03:273/385, C04:212/435, C08:74: seq/stale retire. | Rewrite as state-machine preconditions only. |
| L-17 | C02-data-build.md:238. Migration 005 text keeps outbox "topic CHECK inspection_request/reminder" although the same cell says inspection requests are internal. | LIVE-LEAK | minor | C01:99 ruling: topic CHECK reduced to `reminder`; inspection_request topic deleted with the wire. | Write the reduced CHECK (`reminder` only) into 005, or delete the topic list and say "narrowed per C01 FLAG-17". |
| L-18 | C07-fix-register.md:123. B-08 fix-back: "add 'view integration ops' capability row: landlord read, reconcile admin-only" presents a reconcile action as a live capability. | LIVE-LEAK | minor | C03:183 admin reconcile trigger DEAD; C03:415 "reconcile gone"; C06:451 reconcile removed. | Fix-back text: landlord read; admin manages the notification outbox/alerts; no reconcile capability. |
| L-19 | C09-implementation.md:157. B1-WEB-10 maps `/inbox` to "the internal ops view with landlord read / reconcile admin-only", propagating L-18. | LIVE-LEAK | minor | Same as L-18. | Same fix; align with the corrected B-08 row. |
| L-20 | C11-ui-brand.md:129. Copy catalog keeps "recheck / seed / reconcile badges" as KEEP. | LIVE-LEAK | minor | C03:183/415 and C06:451: reconcile job gone; a reconcile badge would be dead UI. | Drop the reconcile badge or mark it retired with the reconcile job; recheck/seed badges stand. |

LIVE-LEAK count: 20 passages. One major cluster (C05 F2/F3/F13/F14 + scheduled jobs + cross-cutting rules, L-01 through L-16: 16 passages), one schema-text leak (L-17), and three reconcile-capability residues (L-18 to L-20). All other hits across C01-C11 classify as MARKED or CONTEXT-OK.

### 1.2 Correctly-marked hits by file (line references)

- C01-fused-schema.md: 14, 99-101, 237 (FR7 internal), 652-653/693/709/724 (outbox kept slimmed; infra), 750 (FLAG-17 ruling), 774 (OD-9 open). All MARKED. C01:69 "INGEST-equivalent" writer legend: CONTEXT-OK (explicit equivalent rename).
- C02-data-build.md: 76, 118, 122, 139, 194, 229 (conditional outbox insert), 232-246 (fused 005 text with V1 fixes), 261 (historical stub cite), 477, 581, 618, 640, 642, 689, 702, 731. All MARKED except 238 (L-17). C02:165/175 keep outbox in 005 for notifications: CONTEXT-OK per C01 keep ruling.
- C03-contracts.md: 9-11 (D9 statement), 62, 124 (change note), 156-169 (dropped endpoints, each with replacement), 173-216 (dead inventory, unresolved-rows, gap), 236-247 (event table under replacement), 272-291 (survivor/dead tables), 305-310 (error enum with DEAD column), 330-334, 358, 375-393 (supersession table), 399-437, 443-478 (conflict register), 499 (acceptance grep). 111 hit lines, all MARKED. Surviving internal `/v1` paths: CONTEXT-OK.
- C04-modules-ownership.md: 55, 128-136 (wire tables retirement, see consistency note XC-2 on outbox), 154 (old seam endpoints -> internal; decision flagged [D]), 166 (ops routes), 202 (seq becomes ordinary ordering), 212 ("what can go" list), 299 (wire artifacts row; see residual note), 303, 314, 334, 365, 379, 422-441 (moot table), 434-437. All MARKED.
- C05-workflows.md: 11-13 (fusion statement), 63-67 (adaptation rule), 220 ("REST peer" as input term), 342 (outbox in billing tx header; notifications outbox is live per C01:99 - CONTEXT), 354 (outbox rows replaced - MARKED), 371 (source note), 429-430 (diagram note), 850-851 (two-app gap closes internally - MARKED), 1315 ("where the input splits truth between two apps" - MARKED), 1446-1448 (HMAC/wire not applicable - MARKED; but the field list around it leaks, L-10), 1565 (adapted note), 1568-1569 ("boundary only in the two-app design" - MARKED), 1573-1574 (adapted note), 1595-1598 (auth collapsed - MARKED). The C05 leak cluster lives in F2.6, F3.5, F13, F14, the jobs table, and the cross-cutting rules (L-01 to L-16).
- C06-architecture.md: 48, 59-67, 91, 127, 267 (ip_hash HMAC keep, unrelated primitive - CONTEXT), 273-274, 310, 319 (repo "stub" folder, different word sense - CONTEXT), 326-347, 379-395, 402-415, 445-456, 481, 488, 508, 515, 522-541, 551, 562-571, 579, 594, 599. All MARKED; see XC-1/XC-3 for contradictions and the overstated self-claim.
- C07-fix-register.md: 4, 16 (K-01), 60, 117, 218. MARKED; 123 contains L-18.
- C08-requirements.md: 5, 38-64 (all [RETIRED]/[REMAP] with replacements), 68-105 (remap table), 137-145 (invariants kept with notes), 189-192, 250-284 (NFR deltas), 332-336 (FR table; outbox kept for notifications). All MARKED.
- C09-implementation.md: 41, 52, 89 (wire artifacts retire), 136 (EPIC-11 retired), 139-151 (disposition table), 285 ("no events, no HMAC"), 351-352, 367, 448, 557, 588, 596, 610, 639-644. All MARKED; 157 contains L-19.
- C10-phase0.md: 10, 14, 36, 76, 84 (do not claim outbox/inbox tables), 93 ("no events, no HMAC"), 138, 154, 173. All MARKED.
- C11-ui-brand.md: 21-22 (superseded input), 54 (PENDING outbox rows; notifications outbox is live - CONTEXT), 97 (eventIds mono - residual term, see 1.4), 129 contains L-20; 153 (Inbox nav; retained as internal ops view per C09:157 and C07 B-08 - CONTEXT), 158, 170, 179-189, 217 (open /inbox item). Otherwise MARKED/CONTEXT.

### 1.3 Cross-file consistency findings (not branch-B leaks, but defects)

| ID | Finding | Severity | Evidence | Fix |
|---|---|---|---|---|
| XC-1 | Outbox fate contradiction: C06 declares the outbox deleted ("no outbox", "deleted from the plan", alert surface "dies with the outbox") while C01 rules it KEPT slimmed for reminders, and C02/C03/C08/C09 build it into 005 and FR-025. | major | C06:185, 310, 415, 451, 515, 594 vs C01:99, 693, 709, 750, 774; C02:165, 232-238, 581; C03:255, 275, 383, 490; C08:75, 336; C09:601 | C06 correct to "wire outbox/inbox deleted; notifications outbox retained per C01 FLAG-17/OD-9"; then migration 005 and worker scope agree. |
| XC-2 | C04 retires `outbox` with the wire tables "pending an ADR" and says single-app session auth "must be designed fresh"; C01 keeps outbox and C06 keeps sessions + argon2id. | minor | C04:130-133, 436 vs C01:99, C06:404-410 | Update C04 to the C01/C06 rulings; the ADR now exists (0010/0013). |
| XC-3 | C06's self-verification overstates: "zero mentions ... outside explicitly historical notes" and "only occurrences are explicitly historical" are false as written (live ip_hash HMAC keep at 267; forward-looking removal deltas at 488, 508, 515, 525, 538, 540-541, 594). Script counts: HMAC 30, nonce 11, stub 13, outbox 23, inbox 13, reconcile 9, DORMCARE_BASE_URL 5. | minor | C06:267, 488, 508, 515, 525, 538-541, 551, 594, 599 | Reword the acceptance check: "zero live usage; removal-context mentions only", or add an allowlist of removal/delta lines. |
| XC-4 | C04:299 labels live ID formats as "(wire artifacts)"; C04:314/318 treat INSP- and EV- as live care formats, and C04:303 keeps EV-STUB-01 as a golden seed. | minor | C04:299, 303, 314, 318 | Relabel the row "human codes / golden evidence IDs". |
| XC-5 | C02:731 still lists "whether the outbox survives at all" as open while C01 has ruled KEEP (OD-9 recommends keep). | minor | C02:731 vs C01:750, 774 | Point the open item at the C01 ruling or close it. |

## 2. Fix-register audit (C07)

### 2.1 Sampled 20 findings across the six verifier files

| # | Verifier ID | Finding (short) | C07 row | C07 disposition | Verdict |
|---|---|---|---|---|---|
| 1 | V2-erd F01 (V2-erd-adversarial.md:11) | "Firm keep" contradicts own UNDECIDED table | E-01 | APPLY->C03 reword or reject M04/M05/M06 | Present, right disposition |
| 2 | V2-erd F12 (:22) | M02 Space generalization breaks three guards | E-03 | APPLY->C03 mark rejected unless replacement guards | Present, right |
| 3 | V2-erd F24 (:34) | Citations outside read set UNVERIFIED | E-24 | APPLY->C07 note limits; second pass | Present, right |
| 4 | V2-erd F26 (:36) | Missed Property Reference + Unit/Room collapse candidate | E-26 | SUPERSEDED-BY-D9B | Present; D9=B does supersede the cross-DB reference candidate |
| 5 | V1-source 11.1 (:129) | EXCLUDE misplaced into migration 001 | V1-01 | APPLY->C11 move to 003 | Present, right |
| 6 | V1-source 11.3 (:131) | Display labels presented as schema values | V1-03 | APPLY->C11/C03 stored sets; bridge rows SUPERSEDED-BY-D9B | Present, right |
| 7 | V1-source 6.5 (:87) | Phantom F17 truncation | V1-05 | APPLY->C11 remove phantom item | Present, right |
| 8 | V1-source 2.4 (:50) | OQ-F cited as MASTER:309, actual 310 | V1-07 | APPLY->C03 correct cite | Present, right |
| 9 | V3-realism R1 (:30) | Four verification steps assert unproducible observations | R-01 | APPLY->C11 four concrete fixes | Present, right |
| 10 | V3-realism P1 (:58) | Contradictory deadlines in Carl message | P-01 | APPLY->C01 one deadline per deliverable | Present, right |
| 11 | V3-realism P5 (:62) | 1-hour repo block understates runbook scope | P-05 | APPLY->C01/C11 state agent-assisted scope | Present, right |
| 12 | V1-gap F01 (:16) | REG file plan superseded; numbering collides | G-01 | APPLY->C07/C11 remap; reserve 18+ | Present, right |
| 13 | V1-gap F08 (:23) | REG vs ARCH observability/CI contradiction | G-08 | APPLY->C05 reconcile stance | Present, right |
| 14 | V1-gap F03 (:18) | Genuinely open gaps have no V2 file | G-03 | APPLY->C03/C05/C11 author under 18+ or SKIP | Present, right (but see M-01/M-02 for two rows it omits) |
| 15 | V2-agentic R-01 (:21) | AGENTS.md commit-vs-exclude unresolved | A-01 | ALREADY-FIXED (Carl ruled commit; fix-backs listed) | Present; correct given MASTER:363 |
| 16 | V2-agentic R-05 (:25) | BR-to-INV mapping missing | A-05 | APPLY->C03 publish 28-row map; reconcile at G1 | Present, right |
| 17 | V2-agentic R-15 (:35) | TASK-014 mixes DB probe with API alias | A-15 | APPLY->C11 reword check | Present, right |
| 18 | V3-brand F-01 (:21) | Clearance override three-way split | B-01 | APPLY->C03/C06, Carl picks (a) or (b) | Present, right |
| 19 | V3-brand F-02 (:22) | One shell vs two-UI topology | B-02 | SUPERSEDED-BY-D9B one shell + fix-back | Present, right |
| 20 | V3-brand F-08 (:28) | /inbox access disagreement | B-08 | SUPERSEDED-BY-D9B in substance + fix-back | Present; note the fix-back itself carries L-18 (reconcile admin-only residue) |

### 2.2 Full coverage sweep of the six files

- V2-erd-adversarial.md F01-F26: all 26 have rows E-01..E-26; C07 cites F01-F26 lines 11-36 in order and the row content matches each F-finding (spot-verified content for every mapping; E-03/E-04/E-05 correctly map F12/F13/F14).
- V1-gap-audit.md F01-F14: all have rows G-01..G-14 citing lines 16-29 in order.
- V2-agentic-review.md R-01..R-15: all have rows A-01..A-15 citing lines 21-35 in order.
- V3-brand-fusion-consistency.md F-01..F-15: all have rows B-01..B-15 citing lines 21-35 in order.
- V3-realism.md R1-R9 and P1-P9: all have rows R-01..R-09 and P-01..P-09 citing lines 30-38 and 58-66 in order.
- V1-source-fidelity.md flagged items: all absorbed as V1-01..V1-14 plus X-05 (unverifiable sibling claim) and X-06 (secondhand syllabus cite); the mandatory-check confirmations map to X-01 and the other verified registers to X-02..X-04. No refuted/flagged item was left without a row.

Result: every ID-numbered finding in the six verifier files is represented in C07. No finding is silently dropped.

### 2.3 Missing items and cite defects

| ID | Missing/defective item | Evidence | Impact | Fix |
|---|---|---|---|---|
| M-01 | V1-gap G27 state machines (PARTIAL, target missing) has no C07 row. | V1-gap-audit.md:54; no C07 row (grep G27, "behavior-models", "state machine" = zero). | The author/verify decision for full tenancy/bill/maintenance state machines is unowned. | Add a G-row (APPLY->C03/C09: verify 11/12 contain the catalog or author 20-behavior-models.md). |
| M-02 | V1-gap G28 sequences (PARTIAL, target missing) has no C07 row. | V1-gap-audit.md:55. | Sequence-spec work (billing run, payment, transfer, move-out E2E) unowned. | Add a G-row alongside M-01. |
| M-03 | V1-gap G34 backlog verification (FILLED-BY-V2; verify 17 against WBS) has no disposition row. | V1-gap-audit.md:57; C07 mentions G34 only inside G-10's shared-fate list (C07:86). | The verification task (not authoring) is not tracked. | Add a G-row: verify 17-implementation-plan-spec against WBS + cut list. |
| M-04 | V1-gap G41 coding-standards verification (FILLED-BY-V2; verify 16 contains a checkable style contract) has no disposition row. | V1-gap-audit.md:61. | Same class as M-03. | Add a G-row: verify 16-dev-standards-dod.md style contract. |
| M-05 | Two C07 citations are off by one: V1-08 cites V1-source-fidelity.md:102 (finding at :103); V1-09 cites :103 (finding at :104). | C07:65-66 vs V1-source-fidelity.md:103-104. | Finding content is right; anchor lines point one row early (8.1 and 8.2 instead of 8.2 and 8.3). | Correct to :103 and :104. |
| M-06 | The counts line has no ALREADY-FIXED bucket although A-01's disposition is ALREADY-FIXED (its status column reads OPEN). | C07:96, 223. | No numeric error (counts are by status); labeling could mislead. | Note "ALREADY-FIXED: 1 (A-01, counted in OPEN status)" or add the bucket. |

### 2.4 Script-count of C07 rows vs claimed counts

Command: parsed every `^\| (K|E|V1|G|A|B|R|P|BR1|BR2|BR3|X)-[0-9]+ \|` row of C07 and tallied the final pipe-field.

Observed: 154 data rows total. OPEN 108, MOOT 32, VERIFIED 8, REJECTED 3, SUPERSEDED 3.
Claimed (C07:223): OPEN 108, SUPERSEDED 3 (E-26, B-02, B-07), MOOT 32, VERIFIED 8, REJECTED 3 (X-07, X-08, X-09).
Result: exact match, including the named IDs. The only nuance is M-06 above (A-01's ALREADY-FIXED disposition sits inside the OPEN count because the count is by status column).

### 2.5 Register coverage verdict

Coverage is high and the counts are exact. All 88 ID-numbered findings across the six verifier files (26 + 14 + 15 + 15 + 18) plus V1-source's flagged checks have rows with appropriate dispositions; supersession calls (E-26, B-02, B-07) and rejections (X-07..X-09) check out against D9=B and the ruling record. Four V1-gap corrected-disposition items (G27, G28, G34, G41) are missing as rows, and two cites are off by one (V1-08, V1-09). One absorbed fix-back (B-08) itself carries a stale wire remnant (L-18). Verdict: PASS WITH GAPS - no dropped ID-numbered finding; add four rows and fix two line cites before the register is called complete.

## 3. Summary

- Branch-B leak count: 20 live-leak passages. 16 form one connected wire-machinery cluster in C05-workflows.md (seq/stale/event-id/DUPLICATE_IGNORED/SCOPE_DENIED/reconcile presented as the live internal design, contradicting C03:168/273/291/408, C04:212/435, C08:73-74). Four are isolated: the 005 outbox topic CHECK (C02:238), and three reconcile-capability residues (C07:123, C09:157, C11:129). All other hits (331 unique lines reviewed) are correctly marked superseded/retired/remapped or context-valid.
- Fix-register: all ID'd findings absorbed; counts exact (154 rows; OPEN 108, SUPERSEDED 3, MOOT 32, VERIFIED 8, REJECTED 3);
- Gaps: V1-gap G27/G28/G34/G41 rows missing; C07 V1-08/V1-09 cites off by one; B-08 fix-back carries a stale reconcile clause.
- Cross-file consistency: the C06-vs-C01 outbox-fate contradiction (XC-1) is the most consequential non-leak defect; C06's self-verification claim is overstated (XC-3).

(End of file.)
