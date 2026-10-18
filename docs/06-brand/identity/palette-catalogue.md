# Lintel palette catalogue

Status: exploration, 2026-10-18. No palette has been chosen, and the app's tokens in [design-language.md](../../04-ui/design-language.md) are unchanged (they still use the locked Slate and Brick palette from the [brand guide](../brand-guide.md)). Narra & Gold (with Q) and Narra Evergreen (with X and P) are the palettes of the three finalists; see the [tournament report](tournament.md).

Ten palettes were proposed for the round 4 marks under three lenses: consumer apps, trust and longevity, and local materials. Each has four roles that map onto the mark drawing in `source/marks.py`:

- Tile: the icon background (`M.S`).
- Main: the light main shape (`M.P`).
- Accent: the one spot colour (`M.B`).
- Secondary: a mid-tone used by a few marks (`M.D`).

The colour study PDF is [pdf/Lintel-Colour-Study.pdf](pdf/Lintel-Colour-Study.pdf) (18 pages). The palette values live in `source/palettes.json`.

How the numbers were made:

- Contrast is WCAG 2.x contrast from relative luminance, computed by `source/palette_report.py`, which also writes [data/palette-contrast.json](data/palette-contrast.json). The same numbers appear per mark and palette pair in [data/combos.csv](data/combos.csv).
- Thresholds used in the tournament brief: main on tile at least 4.5:1, and the accent at least 3:1 against whatever it touches (WCAG 1.4.11 for graphics). A mark only needs the accent pairs it actually uses: X puts the accent on the main shape, P puts it against both.
- CMYK is the plain conversion from HEX (K = 1 minus the largest of R, G, B). There is no ICC profile or Pantone match yet, so every colour needs a printed proof before a print run.
- The dark home screen is #1B1F24, the background used on the tournament boards. Tile-on-dark-screen contrast says how visible the icon edge is; there is no pass mark.
- Colour-vision rows are a simulation (Machado, Oliveira and Fernandes 2009, severity 1.0). They are a screening aid, not a test with colour-blind people.
- The dark-screen and colour-vision notes quote the tournament judges where they raised the point. Those judges were AI subagents role-playing lenses, so their notes are a structured AI critique, not user research.

## Summary

| Palette | Lens | Main on tile | Accent on tile | Accent on main | Tile on dark screen | Tournament |
|---|---|---|---|---|---|---|
| [Current: Slate & Brick](#current) | Baseline | 9.43 | 2.51 | 3.77 | 1.59 | Eliminated in round 1 |
| [Patina](#patina) | Consumer apps | 10.26 | 3.23 | 3.18 | 1.46 | Eliminated in the final |
| [Narra Evergreen](#evergreen) | Trust and longevity | 11.0 | 3.2 | 3.44 | 1.35 | Finalist (X and P) |
| [Treasury Ink](#treasury) | Trust and longevity | 13.0 | 3.23 | 4.03 | 1.17 | Eliminated in the final |
| [Graphite Signal](#graphite) | Trust and longevity | 13.22 | 3.21 | 4.11 | 1.12 | Eliminated in round 1 |
| [Narra at Capiz](#capiz) | Local materials | 13.15 | 3.54 | 3.72 | 1.09 | Eliminated in round 1 |
| [Pintura](#pintura) | Local materials | 14.41 | 3.53 | 4.08 | 1.02 | Eliminated in round 1 |
| [Palayan](#palayan) | Local materials | 13.25 | 4.13 | 3.21 | 1.14 | Eliminated in round 2 |
| [Narra & Gold](#narragold) | Consumer apps | 10.25 | 3.25 | 3.16 | 1.46 | Finalist (Q) |
| [Gumamela](#gumamela) | Consumer apps | 6.8 | 1.05 | 7.15 | 2.3 | Eliminated in round 1 |

## Palettes

<a id="current"></a>

### Current: Slate & Brick (`current`)

Lens: Baseline. The palette the deck was built in. Calm, architectural, a little corporate.

| Role | HEX | RGB | CMYK |
|---|---|---|---|
| Tile | #2F4156 | 47 65 86 | 45 24 0 66 |
| Main | #F6F3EE | 246 243 238 | 0 1 3 4 |
| Accent | #C2603F | 194 96 63 | 0 51 68 24 |
| Secondary | #4A5D72 | 74 93 114 | 35 18 0 55 |

| Pair | Contrast | Threshold |
|---|---|---|
| Main on tile | 9.43:1 (pass) | 4.5:1 |
| Accent on tile | 2.51:1 (fail) | 3:1 |
| Accent on main | 3.77:1 (pass) | 3:1 |
| Secondary on tile | 1.54:1 | none (mid-tone fill) |
| Tile on the dark home screen (#1B1F24) | 1.59:1 | none (edge visibility) |

Fails: accent on tile.

- Fits (palette author's view): O, X.
- Risks: Slate sits in the dark-navy cluster with GCash, Maya and BDO, and brick is in Shopee's orange family. Brick on slate is 2.51:1, under the 3:1 floor.
- Dark home screen: the slate tile is 1.59:1 against the board's dark screen, so its edge holds better than most.
- Colour vision: brick on slate is 2.51:1 before any simulation and drops to about 2.0:1 under protanopia. Brick cannot carry a main shape.

<details><summary>Simulated colour vision (contrast after simulation)</summary>

| Simulation | Main on tile | Accent on tile | Accent on main |
|---|---|---|---|
| protan | 9.07 | 2.0 | 4.54 |
| deutan | 9.67 | 2.85 | 3.39 |
| tritan | 9.36 | 2.47 | 3.79 |

</details>

Tournament: Eliminated in tournament round 1 (0 Borda points: no judge ranked it in their top 6). It is still the live app palette (see design-language.md); the tournament did not change the app.

<a id="patina"></a>

### Patina (`patina`)

Lens: Consumer apps. Verdigris and copper: the weathered metal on old doors and lintels. Teal reads as trustworthy without joining the blue wall on a Filipino home screen.

| Role | HEX | RGB | CMYK |
|---|---|---|---|
| Tile | #10413E | 16 65 62 | 75 0 5 75 |
| Main | #F7F3EA | 247 243 234 | 0 2 5 3 |
| Accent | #DB6633 | 219 102 51 | 0 53 77 14 |
| Secondary | #2C6A64 | 44 106 100 | 58 0 6 58 |

| Pair | Contrast | Threshold |
|---|---|---|
| Main on tile | 10.26:1 (pass) | 4.5:1 |
| Accent on tile | 3.23:1 (pass) | 3:1 |
| Accent on main | 3.18:1 (pass) | 3:1 |
| Secondary on tile | 1.81:1 | none (mid-tone fill) |
| Tile on the dark home screen (#1B1F24) | 1.46:1 | none (edge visibility) |

All three pairs pass.

- Fits (palette author's view): O, X, P.
- Risks: Thin accent margins (3.18 and 3.23), so the hexes must be locked. Keep the paper off-white and the type sans so it never drifts to the cream and terracotta cliché.
- Dark home screen: the teal tile is 1.46:1, one of the better edges in the set (the round 3 operations judge called patina and narra tiles the best on dark screens).
- Colour vision: the round 3 operations judge noted the copper L separates from cream by luminance as well as hue (3.18:1), so it stays legible under deuteranopia. The simulation agrees for deuteranopia (accent on main 2.82:1, close to the floor) but shows the copper-on-teal contrast falling to about 2.5:1 under protanopia, so the accent must not touch the tile alone.
- The founder and tenant lenses both flagged copper #DB6633 as close to Shopee and Lazada orange; a slightly darker copper was suggested if Patina returns.

<details><summary>Simulated colour vision (contrast after simulation)</summary>

| Simulation | Main on tile | Accent on tile | Accent on main |
|---|---|---|---|
| protan | 9.72 | 2.46 | 3.96 |
| deutan | 10.65 | 3.77 | 2.82 |
| tritan | 10.11 | 3.15 | 3.2 |

</details>

Tournament: Advanced from round 1 (13 points). X-patina reached the final and scored 25, tied with P-evergreen; it lost the tiebreak on final-three votes (2 against 3) and finished fourth. The brand guide draft is built on Patina, so that draft is superseded.

<a id="evergreen"></a>

### Narra Evergreen (`evergreen`)

Lens: Trust and longevity. Evergreen, capiz white and brass hardware. It looks like a lobby plaque or a building directory before it looks like software.

| Role | HEX | RGB | CMYK |
|---|---|---|---|
| Tile | #173B34 | 23 59 52 | 61 0 12 77 |
| Main | #F2F3EE | 242 243 238 | 0 0 2 5 |
| Accent | #A87A22 | 168 122 34 | 0 27 80 34 |
| Secondary | #4E6B63 | 78 107 99 | 27 0 7 58 |

| Pair | Contrast | Threshold |
|---|---|---|
| Main on tile | 11.0:1 (pass) | 4.5:1 |
| Accent on tile | 3.2:1 (pass) | 3:1 |
| Accent on main | 3.44:1 (pass) | 3:1 |
| Secondary on tile | 2.11:1 | none (mid-tone fill) |
| Tile on the dark home screen (#1B1F24) | 1.35:1 | none (edge visibility) |

All three pairs pass.

- Fits (palette author's view): O, X.
- Risks: The brand green sits near a paid-status green, and brass sits near warning amber. Brass is never used for text (3.44:1 on light).
- Dark home screen: the green tile is 1.35:1, so its edge nearly disappears; the judges agreed X-evergreen needs a #4E6B63 keyline (the palette's secondary) on dark screens.
- Colour vision: brass is a mid-luminance accent, so it keeps roughly 3:1 or better under deuteranopia and tritanopia. Under protanopia brass on the green tile falls to about 2.8:1, so brass should sit on the light main shape (as it does in X), not straight on the tile.
- Brass is never used for text (3.44:1 on light). The tenant lens felt brass on dark green can read a bit like an overdue warning, and the market lens noted green and brass can edge toward hotel or resort.

<details><summary>Simulated colour vision (contrast after simulation)</summary>

| Simulation | Main on tile | Accent on tile | Accent on main |
|---|---|---|---|
| protan | 10.6 | 2.8 | 3.79 |
| deutan | 11.28 | 3.47 | 3.25 |
| tritan | 11.01 | 3.16 | 3.48 |

</details>

Tournament: Top palette in round 1 (23 points). Finalist twice: X-evergreen (second, 28) and P-evergreen (third, 25).

<a id="treasury"></a>

### Treasury Ink (`treasury`)

Lens: Trust and longevity. Navy, paper and teal, like cheques and security printing. The safest money look in the set.

| Role | HEX | RGB | CMYK |
|---|---|---|---|
| Tile | #1B2B45 | 27 43 69 | 61 38 0 73 |
| Main | #F5F5F1 | 245 245 241 | 0 0 2 4 |
| Accent | #2B8580 | 43 133 128 | 68 0 4 48 |
| Secondary | #5E6E84 | 94 110 132 | 29 17 0 48 |

| Pair | Contrast | Threshold |
|---|---|---|
| Main on tile | 13.0:1 (pass) | 4.5:1 |
| Accent on tile | 3.23:1 (pass) | 3:1 |
| Accent on main | 4.03:1 (pass) | 3:1 |
| Secondary on tile | 2.73:1 | none (mid-tone fill) |
| Tile on the dark home screen (#1B1F24) | 1.17:1 | none (edge visibility) |

All three pairs pass.

- Fits (palette author's view): X, P.
- Risks: Navy joins GCash, BDO and Maya on the home screen. Competent, but the least memorable.
- Dark home screen: the navy tile is about 1.17:1, so it nearly vanishes. The legibility and landlord lenses asked for a #5E6E84 rim if Treasury Ink is used.
- Colour vision: the round 1 legibility judge rated teal safe for all three colour-blind types; the simulation keeps every accent pair at or above 3.1:1 under protanopia, deuteranopia and tritanopia.
- Navy joins the GCash, Maya and BDO cluster on a Filipino home screen, which several lenses saw as the main cost.

<details><summary>Simulated colour vision (contrast after simulation)</summary>

| Simulation | Main on tile | Accent on tile | Accent on main |
|---|---|---|---|
| protan | 12.58 | 3.39 | 3.71 |
| deutan | 13.27 | 3.11 | 4.27 |
| tritan | 12.88 | 3.27 | 3.93 |

</details>

Tournament: Advanced from round 1 (18 points). P-treasury (21) and X-treasury (13) reached the final and were eliminated there; O-treasury and Q-treasury went out in round 3.

<a id="graphite"></a>

### Graphite Signal (`graphite`)

Lens: Trust and longevity. Graphite, concrete and cobalt, the language of building signs and work orders. The clearest for screens.

| Role | HEX | RGB | CMYK |
|---|---|---|---|
| Tile | #24282D | 36 40 45 | 20 11 0 82 |
| Main | #F2F2EF | 242 242 239 | 0 0 1 5 |
| Accent | #3572D8 | 53 114 216 | 75 47 0 15 |
| Secondary | #646A72 | 100 106 114 | 12 7 0 55 |

| Pair | Contrast | Threshold |
|---|---|---|
| Main on tile | 13.22:1 (pass) | 4.5:1 |
| Accent on tile | 3.21:1 (pass) | 3:1 |
| Accent on main | 4.11:1 (pass) | 3:1 |
| Secondary on tile | 2.72:1 | none (mid-tone fill) |
| Tile on the dark home screen (#1B1F24) | 1.12:1 | none (edge visibility) |

All three pairs pass.

- Fits (palette author's view): P, X.
- Risks: Blue is the most common software accent. On O, a blue dot on a speech bubble reads as an unread notification.
- Dark home screen: 1.12:1, the tile edge disappears.
- Colour vision: cobalt on graphite drops just under 3:1 under deuteranopia (2.98:1).
- Blue is the most common software accent; a blue dot on O reads as an unread notification.

<details><summary>Simulated colour vision (contrast after simulation)</summary>

| Simulation | Main on tile | Accent on tile | Accent on main |
|---|---|---|---|
| protan | 13.11 | 3.6 | 3.64 |
| deutan | 13.28 | 2.98 | 4.46 |
| tritan | 13.2 | 3.61 | 3.66 |

</details>

Tournament: Eliminated in round 1 (7 points).

<a id="capiz"></a>

### Narra at Capiz (`capiz`)

Lens: Local materials. A dark narra window frame holding cool capiz panes, with the dyed magenta strip of a Basey banig mat. No local brand owns it.

| Role | HEX | RGB | CMYK |
|---|---|---|---|
| Tile | #3E1C13 | 62 28 19 | 0 55 69 76 |
| Main | #EEEFE8 | 238 239 232 | 0 0 3 6 |
| Accent | #D2457C | 210 69 124 | 0 67 41 18 |
| Secondary | #7C3E2A | 124 62 42 | 0 50 66 51 |

| Pair | Contrast | Threshold |
|---|---|---|
| Main on tile | 13.15:1 (pass) | 4.5:1 |
| Accent on tile | 3.54:1 (pass) | 3:1 |
| Accent on main | 3.72:1 (pass) | 3:1 |
| Secondary on tile | 1.87:1 | none (mid-tone fill) |
| Tile on the dark home screen (#1B1F24) | 1.09:1 | none (edge visibility) |

All three pairs pass.

- Fits (palette author's view): K, O, J, Z.
- Risks: Brown and pink can read as chocolate and strawberry, and the magenta sits near an error pink in the app.
- Dark home screen: 1.09:1, the tile edge disappears.
- Colour vision: magenta on narra falls to about 2.9:1 under protanopia.

<details><summary>Simulated colour vision (contrast after simulation)</summary>

| Simulation | Main on tile | Accent on tile | Accent on main |
|---|---|---|---|
| protan | 13.89 | 2.93 | 4.75 |
| deutan | 12.7 | 3.91 | 3.25 |
| tritan | 13.16 | 3.57 | 3.69 |

</details>

Tournament: Eliminated in round 1 (10 points).

<a id="pintura"></a>

### Pintura (`pintura`)

Lens: Local materials. Jeepney signboard enamel and sari-sari sponsor red, with sachet yellow #F2B705 kept for the dark tile only. Loud, street, unmistakably Manila.

| Role | HEX | RGB | CMYK |
|---|---|---|---|
| Tile | #1E2124 | 30 33 36 | 17 8 0 86 |
| Main | #F2F2EE | 242 242 238 | 0 0 2 5 |
| Accent | #D93A26 | 217 58 38 | 0 73 82 15 |
| Secondary | #3A3F45 | 58 63 69 | 16 9 0 73 |

| Pair | Contrast | Threshold |
|---|---|---|
| Main on tile | 14.41:1 (pass) | 4.5:1 |
| Accent on tile | 3.53:1 (pass) | 3:1 |
| Accent on main | 4.08:1 (pass) | 3:1 |
| Secondary on tile | 1.52:1 | none (mid-tone fill) |
| Tile on the dark home screen (#1B1F24) | 1.02:1 | none (edge visibility) |

All three pairs pass.

- Fits (palette author's view): S, X, R, T.
- Risks: Red, yellow and black is the Jollibee and hazard-sign code, and red clashes with overdue-bill warnings.
- Dark home screen: 1.02:1, the tile vanishes (legibility judge).
- Colour vision: the legibility judge noted protanopes see the red accent darker; the simulation drops red on charcoal from 3.53:1 to about 2.5:1 under protanopia.
- Red also collides with overdue-bill warnings in the app.

<details><summary>Simulated colour vision (contrast after simulation)</summary>

| Simulation | Main on tile | Accent on tile | Accent on main |
|---|---|---|---|
| protan | 14.33 | 2.52 | 5.69 |
| deutan | 14.46 | 4.2 | 3.44 |
| tritan | 14.39 | 3.64 | 3.95 |

</details>

Tournament: Eliminated in round 1 (1 point).

<a id="palayan"></a>

### Palayan (`palayan`)

Lens: Local materials. Terrace loam, sampaguita white and ripening palay ochre from the Ifugao rice terraces.

| Role | HEX | RGB | CMYK |
|---|---|---|---|
| Tile | #262B1F | 38 43 31 | 12 0 28 83 |
| Main | #F5F5EE | 245 245 238 | 0 0 3 4 |
| Accent | #B87D16 | 184 125 22 | 0 32 88 28 |
| Secondary | #5F6A45 | 95 106 69 | 10 0 35 58 |

| Pair | Contrast | Threshold |
|---|---|---|
| Main on tile | 13.25:1 (pass) | 4.5:1 |
| Accent on tile | 4.13:1 (pass) | 3:1 |
| Accent on main | 3.21:1 (pass) | 3:1 |
| Secondary on tile | 2.51:1 | none (mid-tone fill) |
| Tile on the dark home screen (#1B1F24) | 1.14:1 | none (edge visibility) |

All three pairs pass.

- Fits (palette author's view): U, L, V, Z.
- Risks: Can look military khaki or like a coffee brand. Ochre sits next to warning amber, and its accent on light is only 3.21:1.
- Dark home screen: 1.14:1; the loam tile disappears (legibility and market lenses).
- Colour vision: the best accent on the tile in the set (4.13:1), and it stays at or above 3.0:1 in every simulation, but the ochre fold drops out of a one-bit threshold.

<details><summary>Simulated colour vision (contrast after simulation)</summary>

| Simulation | Main on tile | Accent on tile | Accent on main |
|---|---|---|---|
| protan | 13.2 | 3.67 | 3.6 |
| deutan | 13.28 | 4.43 | 3.0 |
| tritan | 13.26 | 4.09 | 3.24 |

</details>

Tournament: Advanced from round 1 (16 points); eliminated in round 2 (best pairing P-palayan, 7 points, outside the top 12).

<a id="narragold"></a>

### Narra & Gold (`narragold`)

Lens: Consumer apps. Warm narra wood and old gold. A free lane on the home screen, homely rather than corporate.

| Role | HEX | RGB | CMYK |
|---|---|---|---|
| Tile | #5C2D1F | 92 45 31 | 0 51 66 64 |
| Main | #F7F3EA | 247 243 234 | 0 2 5 3 |
| Accent | #B57F12 | 181 127 18 | 0 30 90 29 |
| Secondary | #7E4A38 | 126 74 56 | 0 41 56 51 |

| Pair | Contrast | Threshold |
|---|---|---|
| Main on tile | 10.25:1 (pass) | 4.5:1 |
| Accent on tile | 3.25:1 (pass) | 3:1 |
| Accent on main | 3.16:1 (pass) | 3:1 |
| Secondary on tile | 1.58:1 | none (mid-tone fill) |
| Tile on the dark home screen (#1B1F24) | 1.46:1 | none (edge visibility) |

All three pairs pass.

- Fits (palette author's view): O, X, P.
- Risks: Brown can look dated or muddy at icon size and can suggest a coffee brand.
- Dark home screen: the narra tile is 1.46:1 and holds its edge (round 3 people judge), and the cream main shape stands out.
- Colour vision: gold keeps about 3.2:1 on the tile in every simulation, but gold on cream is 3.16:1 to begin with and about 2.97:1 under deuteranopia. That is why the judges asked for a darker gold on Q.
- Brown can read as a café or coffee brand (round 3 operations lens) and can look muddy at icon size.

<details><summary>Simulated colour vision (contrast after simulation)</summary>

| Simulation | Main on tile | Accent on tile | Accent on main |
|---|---|---|---|
| protan | 11.2 | 3.21 | 3.49 |
| deutan | 9.71 | 3.27 | 2.97 |
| tritan | 10.27 | 3.22 | 3.19 |

</details>

Tournament: Advanced from round 1 (17 points). Finalist: Q-narragold won the final (29). X-narragold reached the final (16, seventh); R-narragold and P-narragold went out in round 3.

<a id="gumamela"></a>

### Gumamela (`gumamela`)

Lens: Consumer apps. Hibiscus red with a lagoon-teal accent. The friendliest and most youthful option, the wildcard.

| Role | HEX | RGB | CMYK |
|---|---|---|---|
| Tile | #A61F48 | 166 31 72 | 0 81 57 35 |
| Main | #FAF8F3 | 250 248 243 | 0 1 3 2 |
| Accent | #0E5E5A | 14 94 90 | 85 0 4 63 |
| Secondary | #C5486E | 197 72 110 | 0 63 44 23 |

| Pair | Contrast | Threshold |
|---|---|---|
| Main on tile | 6.8:1 (pass) | 4.5:1 |
| Accent on tile | 1.05:1 (fail) | 3:1 |
| Accent on main | 7.15:1 (pass) | 3:1 |
| Secondary on tile | 1.55:1 | none (mid-tone fill) |
| Tile on the dark home screen (#1B1F24) | 2.3:1 | none (edge visibility) |

Fails: accent on tile.

- Fits (palette author's view): O, X.
- Risks: Its accent fails on the tile (1.05:1), so P would need redrawing. Closest to BPI red at icon size, and the least serious about money.
- Dark home screen: 2.3:1, the best tile edge in the set.
- Colour vision: the teal accent sits on hibiscus red at 1.05:1. Teal and crimson have nearly the same luminance, so they separate by hue alone, the classic red-green confusion, and they disappear in greyscale and on thermal paper.

<details><summary>Simulated colour vision (contrast after simulation)</summary>

| Simulation | Main on tile | Accent on tile | Accent on main |
|---|---|---|---|
| protan | 8.89 | 1.34 | 6.63 |
| deutan | 5.88 | 1.28 | 7.53 |
| tritan | 6.53 | 1.06 | 6.92 |

</details>

Tournament: Eliminated in round 1 (0 points). The legibility judge cut it outright for its 1.05:1 accent on the tile.
