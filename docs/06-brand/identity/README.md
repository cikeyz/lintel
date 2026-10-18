# Lintel visual identity: logo and colour exploration

Status: **exploration, not decided.** As of 2026-10-18 the work has narrowed to three logo and palette finalists, and CK has not picked one. Nothing here changes the app: the web tokens in [design-language.md](../../04-ui/design-language.md) still use the locked Slate and Brick palette from the [brand guide](../brand-guide.md).

The three finalists, from a tournament judged by AI subagents (a structured AI critique, not user research or a human review):

| Place | Mark | Palette | Score |
|---|---|---|---|
| 1 | Q Due-day door: a calendar page whose header (the lintel) sits over a little door | Narra & Gold | 29 |
| 2 | X Door hanger: the tag on a door handle, with the L built in | Narra Evergreen | 28 |
| 3 | P Receipt L: a receipt folded at a right angle into an L | Narra Evergreen | 25 |

![The final three](assets/tournament/final-three.png)

The [brand guidelines PDF](pdf/Lintel-Brand-Guidelines-DRAFT.pdf) is a **draft built on a superseded mark and palette** (O Door bubble with Patina). Its structure, type system and rules carry over; its logo and colours do not.

## Contents

| Document | What it holds |
|---|---|
| [logo-catalogue.md](logo-catalogue.md) | Every mark A to Z: idea, meaning, strengths, risks, critique scores and status, with images and SVGs. Also the earlier rounds and Vince Gonzaga's concepts. |
| [palette-catalogue.md](palette-catalogue.md) | All 10 palettes: HEX, RGB and CMYK per role, WCAG contrast with pass or fail, dark home screen and colour-vision notes, and tournament status. |
| [tournament.md](tournament.md) | The 2026-10-18 tournament: method, each round's scores and cuts, the final three, agreed refinements and limits. |
| [source/README.md](source/README.md) | The generator scripts and how to rebuild every image and PDF. |
| [data/](data/) | [combos.csv](data/combos.csv) and [combos.json](data/combos.json) (all 260 mark x palette combinations with contrast ratios), [palette-contrast.json](data/palette-contrast.json), [tournament-ballots.json](data/tournament-ballots.json) (judge rankings). |
| [assets/](assets/) | Mark SVGs and PNGs, finalist renders, earlier concept sheets and tournament images. |

PDFs (each built by a script in `source/`):

| File | Pages | What it is |
|---|---|---|
| [Lintel-Logo-Exploration-A-to-Z.pdf](pdf/Lintel-Logo-Exploration-A-to-Z.pdf) | 41 | Round 4 deck: brief, research, all 26 marks with idea, meaning and risks, the design team's shortlist (O, X, P) and next steps. Exploration; predates the tournament. |
| [Lintel-Colour-Study.pdf](pdf/Lintel-Colour-Study.pdf) | 18 | The ten palettes with stories, contrast and mark previews. Exploration; no palette chosen. |
| [Lintel-Brand-Guidelines-DRAFT.pdf](pdf/Lintel-Brand-Guidelines-DRAFT.pdf) | 25 | Draft guidelines on O Door bubble and Patina, both superseded. Draft tagline "Every door in the building, in order." and descriptor "Rent, bills and repairs for shared condominiums." Typography: Figtree for the logo and marketing, Work Sans for body, tables, forms and tabular numbers, Archivo 700 for app page titles. Buttons use the dark tile colour, not the accent, because white on copper is 3.5:1. CMYK values are plain HEX conversions with no Pantone match, so print proofing is still required. Not approved. |

## Credits

- Vince Gonzaga drew the original three concepts that started this work (see the [logo catalogue](logo-catalogue.md#before-round-4)). Marks A and C develop Vince's first two concepts; the third, a post-and-beam doorway, was rejected by CK because it reads as the pi symbol.
- Rounds 1 to 4, the colour study, the guide draft and the tournament were produced by Hark (AI) for CK. The round 4 critique and the tournament judges were AI as well; no human reviewer has scored any of it.

## Timeline

| Date | Step | Outcome |
|---|---|---|
| 2026-10-02 | Name and brand guide locked | Lintel; Slate and Brick palette; logo direction left open ([brand guide](../brand-guide.md)). |
| 2026-10-17 | Vince Gonzaga's concepts | Arched door with an L counter, arched door with a curl, post-and-beam. The post-and-beam concept is rejected because it reads as pi. |
| 2026-10-17 | Round 1: A Doorway L, B Swing, C Shared arch | Rejected by CK as too abstract. |
| 2026-10-18 | Round 2: D Lit windows, E Room key tag, F Door-dot wordmark | Friendlier and colour-first; CK asked for more. |
| 2026-10-18 | Round 3: G Lights on, H Stacked units, I Room plate | A window-dot J was dropped (read as an app grid). |
| 2026-10-18 | Round 4: all 26 marks A to Z on one system | Deck, independent critique and a shortlist of O, X and P. |
| 2026-10-18 | Colour study | Ten palettes in three lenses. |
| 2026-10-18 | Brand guidelines draft | Built on O and Patina. |
| 2026-10-18 | Tournament: 26 marks x 10 palettes, 114 AI agents | Final three: Q x Narra & Gold, X x Narra Evergreen, P x Narra Evergreen. O and Patina did not make the final three, which supersedes the guide draft. |
| Pending | CK picks one finalist (or asks for a combination) | Not started. |

The locked brand guide describes the logo as "a horizontal bar resting on two short vertical posts (a doorway outline, like the Greek letter Pi)". CK has since rejected that direction (see Vince Gonzaga's concept 3 in the logo catalogue). The brand guide is left as locked; this note records the change until a brand decision document replaces it.

## Next steps

1. CK picks one finalist, or names two to combine.
2. Refine the chosen mark: the judges' agreed refinements in [tournament.md](tournament.md#refinements-the-judges-agreed-on), optical corrections, one corner rule and one stroke weight.
3. Draw a true 16 px master (and a 32 px cut) by hand rather than scaling the 256 px drawing.
4. Make one-colour, thermal-receipt (one-bit) and reverse versions, and check them printed.
5. Check the mark beside Lamudi, MyTown and the main chat and wallet apps on a real home screen, and run the open domain, app store and trademark checks.
6. Re-skin the brand guidelines on the chosen mark and palette (`source/guide.py` is parametric). Drop the tracked all-caps labels in its mockups, which the UI rules ban.
7. Update the colour section of [design-language.md](../../04-ui/design-language.md) and `web/src/styles/tokens.css` in their own PR, with contrast evidence.
8. Export the kit: SVG and PNG in colour, one colour and reverse; iOS and Android app icons; favicon; clear-space and minimum-size rules. Record it in the planned `logo-usage.md`.
