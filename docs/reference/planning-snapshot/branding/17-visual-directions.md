# 17 - Visual Directions (lo-fi), Token Plug-In, Rename Runbook, Oct 3 Placeholder Rules

Status: DRAFT synthesis output, 2026-10-02. Synthesis agent, branding swarm.
Write scope: this file only. Every other file was read-only.
Poll package note: `15-shortlist-and-poll.md` was probed twice and is absent (written in parallel), so per the task this file falls back to `11-swot.md` and `14-positioning-fit.md` for the top-name set. If the poll file lands later, its slate supersedes the slate named here; the directions themselves are name-agnostic and survive any winner.
Product: one fused software for shared student condo management in the Philippines. Name decided by an 8-member poll (`DBMS-MERGED-PROJECT-BLUEPRINT-V2/04-brand-pack.md:135`).
Conventions: ASCII only, plain hyphens, no em dashes, no emoji. No pixel specs, no dimensions: every direction is described in words for the later mock-first sheet (`04-brand-pack.md:163`).
Probed facts in this session (not assumed): `git remote -v` in the repo is empty (no remote yet); `git log` shows one commit, `beb6c98 chore: initialize repository skeleton`; a repo-wide grep for `[BRAND-NAME]` returns 5 matches in 3 files (`README.md`, `docs/README.md`, `docs/06-brand/README.md`); `AGENTS.md` and `CONTRIBUTING.md` carry no brand placeholder.

---

## 1. Three lo-fi visual identity directions for the shortlist

Form-level pick for the poll: three classic identity forms, described block by block. Each form hosts the same name-meaning motifs, so the poll can judge the form before any pixel is drawn. The story motifs already speced in `04-brand-pack.md:165-167` (occupancy grid, split share, condition check) are symbol content and slot into any of the three forms; they are not repeated as separate directions here.

Top-name set for motif coverage (from `14-positioning-fit.md:237` Tier 1 plus the example slate at `:243`): UPAYOS, KALUPA, UPAKEEP, RENTMEND, LEASETENDER, AYOS, LEASECARE or RENTCARE, PUGAD. PAROLA and ILAW are Tier 3 (`14-positioning-fit.md:241`) and get no motif work.

Shared rules for all three directions (from `04-brand-pack.md:169` and `:200`): single flat shape set, survives the 16px favicon test, semantic color only (status hues never decorative), no gradients, no shadows, no stock icons, works in monochrome, and the mark carries at most one status hue at a time.

### Direction A: Typographic wordmark

- Shape language: the name itself is the mark. No container, no badge ring, no enclosing shape. Structure comes from weight contrast inside the string: one half of the name heavier or marked with a thin underline bar, the other half lighter, so the fusion reads as two roots in one word (the two-root lockup idea from `14-positioning-fit.md:125`). A single geometric accent is allowed and only one: a short baseline rule, a small square terminal, or a check stroke on one letter.
- Type style: the same sans the product already uses. Inter with system-ui fallback, weight 700, wide tracking, no display face (`04-brand-pack.md:191`). Caps or title case decided at mock time; the wordmark never introduces a second font family, so docs, deck, and UI share one font with no license or webfont fetch (`04-brand-pack.md:191`).
- Color behavior: the wordmark renders in the ink token on light and the mapped inverse ink on dark, with the brand token allowed on exactly one element (the underline bar or the marked root). Print reduces it to black type (`04-brand-pack.md:187`). No fill panels behind the type, so it drops onto README headers, statement print headers, and slide covers unchanged.
- Icon motif ideas by name meaning:
  - UPAYOS: split-weight lockup, `UPA` heavy plus `AYOS` light (or the reverse; order is the poll's call per `11-swot.md:56`), with the accent stroke shaped as the checkmark-over-ledger-line device already named at `14-positioning-fit.md:77`.
  - AYOS: the single checkmark device as the terminal accent on the final letter (`14-positioning-fit.md:85`); the whole direction reduces to one word plus one tick, the strongest 16px story in the roster.
  - KALUPA: heavy `KAL` plus light `UPA`, with the accent as a thin soil line under the word (the soil-line base from `14-positioning-fit.md:109`); the hidden lupa interior stays a text story, not a drawn one.
  - UPAKEEP: the upa root highlighted inside the running word (root-highlight device, `14-positioning-fit.md:157`): one weight change, nothing else, which is exactly the parse the ballot gloss teaches.
  - RENTMEND: heavy `RENT` plus light `MEND`, accent as a short stitch mark (two crossing strokes) on the junction (`14-positioning-fit.md:165`).
  - LEASETENDER: heavy `LEASE` plus light `TENDER`; no drawn device needed, the double meaning carries in type (11 letters, so the wordmark stays single-line).
  - LEASECARE / RENTCARE: split-weight only; these names are generic by verdict (`14-positioning-fit.md:103`, `:119`) so the direction leans on weight contrast rather than a symbol.
  - PUGAD: heavy `PUGAD` with the accent as a small nest-curve underline (nest-with-eggs device flattened to a line, `14-positioning-fit.md:149`).
- Best when: the poll rewards pronounceability and string distinctiveness, and the team wants zero drawing work before the mock sheet.

### Direction B: Badge or crest

- Shape language: one enclosing container with straight-sided geometry, not a rounded pill: a shield with a flat top, a square seal, or a hexagonal plate. Inside, a two-part split that mirrors the product's two modules (money half, care half), divided by a single vertical or diagonal rule. The container edge doubles as the ledger line or unit outline, so the badge holds meaning without extra ornament. No heraldic clutter: no ribbons, no laurels, no eagle-style flourishes; the ALERTO-style lean posture (`04-brand-pack.md:9`) applies.
- Type style: the name set in the same Inter family, weight 700, wide tracking (`04-brand-pack.md:191`), placed either on a baseline bar inside the badge's lower band or directly under the badge in the combination lockup. Subtitle or descriptor text (the interim descriptor, `04-brand-pack.md:223`) sits below in the existing docs scale, muted token, never inside the badge.
- Color behavior: badge outline in ink (or inverse ink on dark), interior transparent or paper. At most one status hue fills one interior cell (the brand-pack rule at `04-brand-pack.md:200`). On dark surfaces the outline flips to the mapped inverse and the interior stays unfilled, so the same SVG works on both. Print: the whole badge flattens to black outline plus black type (`04-brand-pack.md:187`).
- Icon motif ideas by name meaning:
  - UPAYOS: interior splits into a ledger-line half (thin horizontal rules) and a checkmark half; the check overlaps the dividing rule so the coin's two roots touch (checkmark-over-ledger device, `14-positioning-fit.md:77`).
  - KALUPA: two hands or two roof slopes meeting over a unit outline, sitting on a soil-line band at the badge base (hands-over-unit with soil-line base, `14-positioning-fit.md:109`); the hands abstract to two curved strokes only.
  - UPAKEEP: badge holds a single key-shape or bracket shape around the word, with the `upa` segment boxed (root-highlight inside a frame, `14-positioning-fit.md:157`).
  - RENTMEND: unit-door outline inside the badge with a stitch cross on the door line (stitch-or-patch over a unit door, `14-positioning-fit.md:165`).
  - LEASETENDER: caretaker-hand stroke plus a small offer-slip rectangle, two elements max (caretaker-hand plus offer-slip, `14-positioning-fit.md:181`).
  - LEASECARE: contract sheet corner plus keyhole in the split halves (contract-and-keyhole device, `14-positioning-fit.md:101`).
  - RENTCARE: ledger grid half plus house gable half (ledger-plus-house, `14-positioning-fit.md:117`).
  - PUGAD: nest arc with two egg shapes, each egg carrying one ledger tick (nest with ledger-lined eggs, `14-positioning-fit.md:149`).
- Costs stated up front: the badge is the busiest form at 16px, so the reduced favicon version drops to the container plus the single interior glyph; badges also read slightly institutional, which the panel may like or dislike. This is the direction most likely to need one extra mock iteration.

### Direction C: Monogram or symbol

- Shape language: one compact glyph, no text inside the mark. Built from the name's first letter as a geometric skeleton (the C4 requirement: favicon-legible at 16px as first letter or simple glyph, `04-brand-pack.md:107`), or from a two-letter ligature where the roots split (`UA`, `KP`). The letter skeleton is drawn on a plain grid: straight segments, one curve maximum, uniform stroke weight. The wordmark then sits beside or below it in the standard combination lockup (`04-brand-pack.md:157`).
- Type style: identical to A and B (Inter, 700, wide tracking, same family, `04-brand-pack.md:191`); in this direction type is strictly secondary, appearing only in the combination mark, docs headers, and the deck cover.
- Color behavior: symbol in ink or brand token (one or the other, never both inside the glyph), inverse on dark, black in print (`04-brand-pack.md:187`). Status hues appear in the symbol only through the story-motif cell (for example one restricted cell in the occupancy-grid version), per `04-brand-pack.md:200`.
- Icon motif ideas by name meaning (each is a single glyph, no scene):
  - UPAYOS: the letter U whose right stem terminates in a check stroke (checkmark-over-ledger flattened into the letterform).
  - AYOS: the A whose crossbar extends into a check mark; simplest glyph in the roster.
  - KALUPA: the K whose lower leg becomes a soil line, with the arms reading as shelter slopes (kalinga shelter over ground, roots from `14-positioning-fit.md:107`).
  - UPAKEEP: the U with an interior tick, or a U nested in a bracket, teaching the upa parse visually (`14-positioning-fit.md:157`).
  - RENTMEND: the R whose bowl carries a stitch cross (two short diagonals), the mend verb as one glyph (`14-positioning-fit.md:165`).
  - LEASETENDER / LEASECARE / RENTCARE: the initial letter L, L, R respectively carrying a keyhole, ledger rule, or house-gable cut into its counter; each keeps one interior cut only.
  - PUGAD: the P bowl restated as a nest arc cradling two dots (eggs as ledger marks, `14-positioning-fit.md:149`).
- Best when: the poll favors short names (AYOS, UPAYOS, KALUPA are 4 to 6 letters, `14-positioning-fit.md:54-58`) and the team wants one asset that works as favicon, sidebar collapsed icon, and diagram isotype (`04-brand-pack.md:155-157`).

### How the three directions ship

One static HTML sheet, all three directions, each shown as logomark plus combination plus 16/32/48px favicon row, on both the light paper token and the dark surface token, one-line story note each (`04-brand-pack.md:163`). No direction is picked here: the pick is Carl's from passing options after the sheet is reviewed (`04-brand-pack.md:145`).

---

## 2. How the chosen name plugs into the existing tokens and dark theme (no redesign)

The name is a display string, not a token. Nothing in the frozen palette changes to accommodate it. The plug path, in order:

1. Six slots, and only six. The product name, short mark, and logo asset land in the `[BRAND]` plug points already marked in `13-ui-ux-spec.md:424-431`: sidebar header, login page title, document title and favicon, print statement header line, offline fixture banner prefix, seed banner label. Everywhere else the name appears only as prose (README, docs titles, deck). No new slot is created for the name.
2. Frozen light tokens stay frozen. ink `#111827`, paper `#FFFFFF`, wash, line, brand `#1D4ED8`, brand-ink `#1E3A8A` and the five status pairs (`13-ui-ux-spec.md:385`) are unchanged; new color requires a Decisions-log entry (`04-brand-pack.md:175`). The wordmark renders in the ink token; the one optional accent element uses the brand token. No new hue enters the palette for the brand.
3. Type is already correct. The wordmark uses the product's own Inter/system-ui family at weight 700 with wide tracking (`04-brand-pack.md:191`), so docs, deck, and UI share one face with no webfont fetch for the offline static dist. No display font, no type scale change (`04-brand-pack.md:192`).
4. Dark theme: same names, mapped values. The dark proposal in `13-ui-ux-spec.md:389-401` is a hue-parity table: ink maps to `#F3F4F6`, paper to `#111827`, brand to `#3B82F6`, and each status pair gets a dark pairing. The mark and wordmark flip with those same mappings: wordmark takes mapped ink, the accent takes mapped brand. That table still needs its Decisions-log entry and an explicit supersession of "dark deferred" (`13-ui-ux-spec.md:387`, `:486`); until that entry exists, the safe surfaces are the brand mock sheet and deck dark slides, which use the sheet surfaces base `#121212`, raised `#161616`, border `#2A2A2A` (`04-brand-pack.md:183`). Either way the mark passes on both backgrounds because the sheet requirement already forces it (`04-brand-pack.md:163`, `:184`).
5. Status rules ride along untouched: status color always paired with a text label, never color alone (`13-ui-ux-spec.md:403`); on dark, status renders as text plus outline chip, never filled pastel (`04-brand-pack.md:185`). The brand mark uses at most one status hue at a time (`04-brand-pack.md:200`).
6. Print stays black. Print layer is frozen: black-on-white, 11pt, and the brand reduces to the black wordmark plus the trace box (`04-brand-pack.md:187`, `13-ui-ux-spec.md:403`). No color brand elements on print.
7. What the name never touches: migration filenames, OpenAPI paths, event names, database identifiers, `.env` keys, contract titles as wire paths (`04-brand-pack.md:228`), subsystem names RENTRACK and DORMCARE (`04-brand-pack.md:35`), and requirement IDs. Rename cheapness is criterion C6: if a contract path or migration file lands on the rename list, the rename is malformed (`04-brand-pack.md:109`).

Net effect: after the name locks, only display strings and committed SVG assets change. The palette, type scale, chip vocabulary, print rules, and route structure are already correct for any winner.

---

## 3. Post-lock rename runbook (numbered)

Preconditions: the poll has closed, Carl's call is recorded, and the name ADR exists. Order matters: record first, rename second, so no doc is ever edited in anticipation of an undecided name (`04-brand-pack.md:139`). Paths below are probed against the current skeleton at `DBMS/Project/04-Joint-Project/` (one commit, no remote).

1. Record the decision.
   - Write the name ADR into `DBMS/Project/04-Joint-Project/docs/decisions/` (numbered, immutable, superseded only by a newer ADR per `DBMS-MERGED-PROJECT-MASTER-PLAN.md:213-215` as cited in `04-brand-pack.md:139`).
   - Write the planned brand record `DBMS/Project/04-Joint-Project/docs/06-brand/brand-decision.md`: chosen name, why it won, what it replaced, and this rename checklist as executed (`docs/06-brand/README.md:4-5`).
   - Update the poll record `.commandcode/plans/DBMS-MERGED-PROJECT-BRANDING/15-shortlist-and-poll.md` with the ballot result and who voted (absent at the time of writing; created by the parallel writer).
   - Update `docs/README.md` status index when `brand-decision.md` lands (`AGENTS.md` repo constitution, Progress and Memory).

2. Decide the local folder question explicitly (do not rename by reflex).
   - The local repo root is `D:\OneDrive\Documents\University\4th-Year\1st-Sem\DBMS\Project\04-Joint-Project`, the D3 choice (`12-repo-setup-runbook.md:90`, `:132`, `:177`). Its name is a numbered workspace convention and carries no brand token.
   - Recommended: keep the local folder name; the brand lives in display strings and the GitHub slug only. Renaming the folder would touch `README.md:88` (layout block line `04-Joint-Project/  <- repository root`), `12-repo-setup-runbook.md:90`, `:132`, `:180`, and every stored path in agent memory files. If Carl orders the folder rename anyway, do it as one move, then run a repo-wide grep for `04-Joint-Project` in `.commandcode/plans/` and fix the three runbook lines above.

3. Git remote later (there is nothing to rename yet).
   - Probed: `git remote -v` is empty; the repo has one local commit. There is no GitHub repo to rename today.
   - When the remote is created, create it under the final name directly (GitHub slug follows the ADR, `04-brand-pack.md:227`). Precedent slug shape: `cikeyz/RENTRACK-DORMCARE` (`DBMS-MERGED-PROJECT-MASTER-PLAN.md:49`).
   - If a remote already exists by rename time: rename on GitHub, then `git remote set-url origin <new-url>` locally; `12-repo-setup-runbook.md:738` already flags that any URL embedding the D2 name gets updated then.
   - The planned `.github/ISSUE_TEMPLATE/config.yml` contact-link URL (`12-repo-setup-runbook.md:734`) does not exist in the skeleton yet; if it lands before the rename, it goes on the fix list.

4. README title and body (`DBMS/Project/04-Joint-Project/README.md`).
   - Line 1: `<h1 align="center">[BRAND-NAME]</h1>` becomes the chosen name.
   - Line 4: `<strong>Fused Shared-Condominium Management System</strong> (interim title)` becomes the permanent descriptor or drops the parenthetical.
   - Lines 57-58: the `[BRAND-NAME]` placeholder paragraph in Status is replaced with the ADR pointer.
   - Lines 154-155: the Working title notice in Academic Context is replaced or removed.
   - Verification: repo-wide grep for `[BRAND-NAME]` returns 0 matches (today it returns exactly 5 across 3 files).

5. Docs references (the other two placeholder files).
   - `DBMS/Project/04-Joint-Project/docs/README.md:25-26`: "The README title carries the `[BRAND-NAME]` placeholder until the brand decision lands in `06-brand/`." becomes a past-tense statement pointing at `docs/06-brand/brand-decision.md`.
   - `DBMS/Project/04-Joint-Project/docs/06-brand/README.md:8-10`: same placeholder sentence, same fix.
   - Then walk the planned-doc stubs once for stale interim phrasing: `docs/00-pm/README.md` through `docs/09-development/README.md`, `docs/decisions/README.md`, `docs/presentations/README.md`, `contracts/README.md`, `db/README.md`. These carry no `[BRAND-NAME]` today (probed); this step is a read-through for interim wording only, and edits happen only where a line actually names the old interim title.

6. `AGENTS.md` (repo constitution).
   - Probed: no `[BRAND-NAME]` and no interim title inside `AGENTS.md`. Expected change: none required by the rename itself.
   - One check: rule 13 forbids identifier churn, so the name edit must not "fix" identifiers along the way; rule 9 keeps the historical record untouched. If a future edit adds brand-dependent prose to `AGENTS.md`, it cites the ADR.

7. Deck and presentations.
   - Deck source and export live at the planned `DBMS/Project/04-Joint-Project/docs/presentations/2026-10-03-representation/` (`docs/presentations/README.md:4-5`) and later `final-defense/`.
   - If the Oct 3 deck was already presented under the interim identity, its frozen snapshot is history: keep it, and regenerate any deck built after the lock from the new name (`04-brand-pack.md:221-222`).

8. Historical submitted documents never get renamed. This rule is absolute.
   - `DBMS/Project/01-RENTRACK-Group4/`, `DBMS/Project/02-DORMCARE-Group5/`, `DBMS/Project/03-Joint-Concept/` stay outside the repo and are never edited by it (`README.md:104-105`; repo `AGENTS.md` rule 9 at `:99-100`).
   - `CPD1/` (archive of record) and `CPM/Assignments/01-DP1-Project-Plan/` (frozen submission snapshots) keep their filenames and their in-document names, per the workspace ALERTO-hub rule pattern: originals stay.
   - Inside the repo: subsystem names RENTRACK and DORMCARE survive as module and folder names (`04-brand-pack.md:35`), and contract paths, migrations, event names, database identifiers, requirement IDs are never renamed (`04-brand-pack.md:228`, `04-brand-pack.md:109`).
   - The rename changes display strings and the repo slug only. Anything else on the list means the rename step stops and reports back.

9. Close-out verification (one pass, evidence not exit codes).
   - Grep `[BRAND-NAME]` repo-wide: 0 hits.
   - Grep the interim descriptor string: 0 hits outside historical folders.
   - `git status` clean, one PR through CODEOWNERS (no direct push to `main`, repo `AGENTS.md` rule 8).
   - Open `README.md`, `docs/README.md`, `docs/06-brand/brand-decision.md`, and the deck cover: observed new name in each.

---

## 4. What to prepare for the Oct 3 deck if the poll has not closed (placeholder discipline)

Rule one: no doc is edited in anticipation of an undecided name (`04-brand-pack.md:139`). The Oct 3 re-presentation is the earliest the name can be floated, not the deadline for picking it (`04-brand-pack.md:137`). Prepare the deck so that either outcome is a small edit:

1. Cover, one form only. Use the existing interim descriptor already in `README.md:4` ("Fused Shared-Condominium Management System") as the visible title, or float 2 to 3 finalists in a title footnote marked "working identity" (`04-brand-pack.md:137`, `:221`). Never print the raw token `[BRAND-NAME]` on a projected slide: the panel sees either the interim descriptor or real candidate names, never the placeholder syntax.
2. Footnote text, prepared both ways. If the poll is open: "Working identity: name poll in progress, decision via ADR before scope freeze G1" (`04-brand-pack.md:137`). If the poll closed the night before: drop the footnote, put the winner in the title. One line swap, not a redesign.
3. Ask the panel the open question, do not decide it on stage. OQ-2 is exactly this: is the "working identity" footnote acceptable on the v2 deck (`04-brand-pack.md:308`); OQ-1 asks whether the panel wants any say in the name (`04-brand-pack.md:307`). Both are Carl's Oct 3 items.
4. No final lockup rendered before the pick. Direction mocks may be shown as three clearly-labeled options (Section 1 sheet), because mocks-before-implementation is the standing rule (`04-brand-pack.md:163`); a single "chosen" logo shown on the cover would pre-decide both the poll and Carl's visual call (`04-brand-pack.md:145`).
5. Consistency sweep before export: cover, section headers, footers, demo script, and the identity slide use the identical string. Subsystem names RENTRACK and DORMCARE keep their module labels (`04-brand-pack.md:35`), so nothing else in the deck changes when the name lands.
6. Identity slide budget: one slide maximum (lockup or options, tagline only if chosen, the three-sentence ecosystem story from `04-brand-pack.md:58-62`), then brand disappears except footers (`04-brand-pack.md:222`). Demo numbers render in product tokens, not deck recolorings (`04-brand-pack.md:222`).
7. If the poll closes before print: land the ADR first (runbook step 1), then edit the deck source under `docs/presentations/`, then export. The Oct 3 folder snapshot from the open-poll version is kept as history, never renamed (`04-brand-pack.md:221-222`).
8. Degenerate case: if the poll stalls entirely, the deck still ships with the interim descriptor and the footnote; the name decision moves to Phase 1 before gate G1, which is already the recommended timing (`04-brand-pack.md:137`). Nothing in the Oct 3 deck depends on the name being final.

---

## Sources read (all read-only)

- `.commandcode/plans/DBMS-MERGED-PROJECT-BRANDING/11-swot.md` (ranked pool, per-name visual notes)
- `.commandcode/plans/DBMS-MERGED-PROJECT-BRANDING/14-positioning-fit.md` (tiers, example slate, motifs)
- `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/04-brand-pack.md` (asset set, directions, tokens, usage, rename criteria)
- `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT-V2/13-ui-ux-spec.md` (design rules, dark mapping, `[BRAND]` plug slots)
- `.commandcode/plans/DBMS-MERGED-PROJECT-MASTER-PLAN.md:49` (D2 repo name)
- `.commandcode/plans/DBMS-MERGED-PROJECT-BLUEPRINT/12-repo-setup-runbook.md:58,90,132,177,180,728-738` (paths, slug URL)
- `DBMS/Project/04-Joint-Project/README.md`, `AGENTS.md`, `docs/README.md`, `docs/06-brand/README.md`, `docs/presentations/README.md` (exact placeholder lines)
- Probes: `git remote -v` (empty), `git log --oneline -5` (one commit `beb6c98`), grep `BRAND-NAME` (5 matches, 3 files), grep `RENTRACK-DORMCARE|interim` (README only), `Test-Path` on `15-shortlist-and-poll.md` (absent, twice)

(End of file)
