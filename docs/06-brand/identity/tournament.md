# Logo x palette tournament (2026-10-18)

Status: complete. Result: three finalists for CK to choose from. CK has not chosen a logo or a palette.

**Read this first.** Every advocate and every judge in this tournament was an AI subagent role-playing a point of view (a tenant, a landlord, a brand director, a legibility engineer, a market and founder lens, and so on). The tournament is a structured AI critique. It is not user research, it is not a human design review, and nobody on the team or among real tenants or landlords has signed off on it. Its job is to narrow 260 options to a short list that a person then judges.

Source: the tournament workspace (brief, advocate statements, judge ballots, boards). The ballots are kept here as rankings in [data/tournament-ballots.json](data/tournament-ballots.json), and `source/tally.py` recomputes every score below from them. The advocates' statements and the judges' prose notes are summarised on this page rather than committed.

## The final three

![The final three: Q Due-day door with Narra & Gold, X Door hanger with Narra Evergreen, P Receipt L with Narra Evergreen](assets/tournament/final-three.png)

| Place | Combination | Final score | Why the judges sent it (summarised) |
|---|---|---|---|
| 1 | **Q Due-day door x Narra & Gold** | 29 | The only finalist whose picture tells the name's story: a gold header (the lintel) over a wooden door on a rent-day page. Brown is a colour lane no major Philippine app owns (not GCash or Maya blue, Shopee or Lazada orange, Grab green). Three of five final judges put it in their final three. |
| 2 | **X Door hanger x Narra Evergreen** | 28 | The most ownable object in the field: a real tag a bedspacer hangs on a handle, with the L built in, which is the opposite of the abstract marks CK rejected. One evergreen ink ties the tile, wordmark and reverse together; it looks established rather than playful. |
| 3 | **P Receipt L x Narra Evergreen** | 25 | A genuinely different third option: a bold letter L made of a receipt that stays an L at 16 px and prints as a clean one-bit L on a thermal slip, with no pi-like posts and beam, in a trust green rather than GCash navy. |

P-evergreen and X-patina both scored 25. The tie was broken by final-three votes, 3 against 2, so P-evergreen took third place.

Board for each finalist (icon at 256, 64, 32 and 16 px, on a dark home screen, lockup on white, reverse on the tile, swatches):

![Q Due-day door with Narra & Gold board](assets/tournament/boards/Q-narragold.png)

![X Door hanger with Narra Evergreen board](assets/tournament/boards/X-evergreen.png)

![P Receipt L with Narra Evergreen board](assets/tournament/boards/P-evergreen.png)

### Refinements the judges agreed on

These are the changes the final-round advocates committed to and the judges repeated. None has been made yet.

| Mark | Refinement | Why |
|---|---|---|
| Q | Widen the door to about 40 percent of the page; drop the knob at 32 px and below; darken the gold; optionally a tile-colour hairline under the gold band so the gold only touches brown. | At 16 px the door becomes a sliver and the mark reads as a generic calendar. Gold on cream is 3.16:1, just over the 3:1 floor. |
| X | A dedicated 16 px cut with a heavier L and a smaller hole; a 1 px #4E6B63 keyline for dark screens. | At 16 px the L shrinks to a speck and the tag becomes a pale pill with a hole. The evergreen tile is 1.35:1 against a dark home screen, so its edge nearly vanishes. |
| P | A simpler cut for 16 to 32 px that drops the print lines and torn edge and enlarges the brass fold; a hairline tile edge for dark screens; a rounder, warmer fold. | The lines and teeth disappear below 32 px, and several lenses felt the receipt makes the app look like "the collector" rather than home. |

### Risks the judges named

- Q: reads as a calendar or booking app first; brown can read as a café or coffee brand (round 3 operations lens).
- X: in the Philippines a door hanger often means a hotel "Do Not Disturb" tag, which says short stay (landlord and market lenses). The brand lens called the 16 px cut and keyline must-ship items.
- P: colder and more transactional than X or Q; to a tenant it can look like a bill collector.

## Method

- Contestants: the 26 round 4 marks (A to Z, see the [logo catalogue](logo-catalogue.md)) and the 10 palettes (see the [palette catalogue](palette-catalogue.md)). Every mark was rendered in every palette: 260 boards. Each board shows the icon at 256, 64, 32 and 16 px, on a dark home screen, the lockup on white and the reverse on the tile, with swatches. `source/boards.py` regenerates all 260 boards and [data/combos.csv](data/combos.csv) (also as [JSON](data/combos.json)) lists each combination's contrast ratios.
- Brief given to every agent: recognisable at 16 to 32 px; distinct on a Filipino home screen; warm without being childish; trustworthy for rent money; a home and rental story without generic real-estate imagery; not abstract; contrast (main on tile at least 4.5:1, accent at least 3:1 against what it touches); works in one colour for thermal receipts. Agents were told to judge what was on screen, to name their real weakness, and not to invent facts about competitors or users.
- Format: advocates argued for one contestant each, judges ranked through one lens each, and every round was scored by Borda count (in a ranking of n, first place gets n points and last place 1).
- Agents: 114 in total. Round 1: 36 advocates and 5 judges. Round 2: 40 advocates and 5 judges. Round 3: 12 advocates and 3 judges. Final: 8 advocates and 5 judges.

| Round | Judge lenses |
|---|---|
| 1 | brand identity director, landlord, accessibility and icon legibility, market (founder taste and the Philippine market), tenant (a 20-year-old bedspace renter in Sampaloc) |
| 2 | brand, landlord, legibility, market, tenant |
| 3 | brand, operations, people |
| Final | brand, founder, landlord, legibility, tenant |

## Round 1: 26 marks and 10 palettes

Each judge ranked a top 10 of marks and a top 6 of palettes and could name outright cuts. The top 8 marks and top 5 palettes advanced.

| Mark | Points | | Palette | Points |
|---|---|---|---|---|
| X Door hanger | 42 | | Narra Evergreen | 23 |
| Q Due-day door | 39 | | Treasury Ink | 18 |
| O Door bubble | 37 | | Narra & Gold | 17 |
| P Receipt L | 36 | | Palayan | 16 |
| R Hanging shingle | 27 | | Patina | 13 |
| G Lights on | 26 | | Narra at Capiz (out) | 10 |
| I Room plate | 24 | | Graphite Signal (out) | 7 |
| F Door-dot wordmark | 15 | | Pintura (out) | 1 |

Out in round 1: marks V (8), J (5), Y (5), L (4), H (2), M (2), E (1), K (1), U (1), and A, B, C, D, N, S, T, W and Z with no points; palettes Current Slate & Brick and Gumamela with no points.

What decided it, in short: wordmark-in-a-tile marks (N, S) and marks that carry their meaning in thin strokes or a small accent (M, W, Y, Z, F) failed at 16 px and in one colour. Several marks read as a different category: E as a sale tag, T as a shop, G as the log-out icon, O as a chat app. Navy palettes were trusted but lost on the home screen beside GCash, Maya and BDO; Gumamela's accent was invisible on its tile (1.05:1).

## Round 2: 40 combinations

The 8 marks x 5 palettes were argued pair by pair, and each judge ranked a top 12. The top 12 advanced.

| Combination | Points | | Combination | Points |
|---|---|---|---|---|
| X-evergreen | 38 | | X-treasury | 26 |
| P-evergreen | 33 | | R-narragold | 25 |
| Q-evergreen | 32 | | P-treasury | 24 |
| X-patina | 30 | | Q-treasury | 19 |
| X-narragold | 28 | | P-narragold | 14 |
| Q-narragold | 27 | | O-treasury | 12 |

Out in round 2: every pairing of G, I and F, every Palayan pairing (best P-palayan, 7), and the other O and R pairings. The next three were I-treasury (10), G-patina (9) and Q-patina (8). In the judges' notes, Palayan's near-black tile disappeared on dark screens and I-treasury read as "L in a box" with little door meaning.

## Round 3: group stage

The 12 were seeded into four groups of three; three judges ranked each group and two advanced from each.

| Group | Advanced | Out |
|---|---|---|
| A | X-evergreen 8, P-treasury 6 | R-narragold 4 |
| B | P-evergreen 7, X-treasury 6 | Q-treasury 5 |
| C | Q-narragold 7, Q-evergreen 6 | P-narragold 5 |
| D | X-patina 8, X-narragold 7 | O-treasury 3 |

Why the cuts (judge notes, summarised): R-narragold's bracket dies below 32 px and it reads "For Rent"; Q-treasury says "calendar app" first and goes blank in one colour; P-narragold's brown made a rent statement look like a café; O-treasury's navy nearly vanishes on a dark screen and the bubble reads as support chat.

## Final: 8 to 3

Each judge ranked all 8 and named a final three.

| Combination | Borda | Final-three votes | Result |
|---|---|---|---|
| Q-narragold | 29 | 3 | Finalist |
| X-evergreen | 28 | 2 | Finalist |
| P-evergreen | 25 | 3 | Finalist (tiebreak) |
| X-patina | 25 | 2 | Out on the tiebreak |
| Q-evergreen | 23 | 2 | Out |
| P-treasury | 21 | 2 | Out |
| X-narragold | 16 | 0 | Out |
| X-treasury | 13 | 1 | Out |

The judges split along their lenses. The founder and tenant lenses ranked X-patina first; the landlord and legibility lenses ranked P-treasury first (best numbers, most receipt-proof, but navy fades on a dark screen at about 1.17:1); the brand lens ranked X-evergreen first. Q-narragold was second for three of the five, which is how it topped the Borda count.

![All eight finalist boards](assets/tournament/finals.png)

The other five finalist boards: [X-patina](assets/tournament/boards/X-patina.png), [Q-evergreen](assets/tournament/boards/Q-evergreen.png), [P-treasury](assets/tournament/boards/P-treasury.png), [X-narragold](assets/tournament/boards/X-narragold.png), [X-treasury](assets/tournament/boards/X-treasury.png).

## All 260 combinations

Every mark (rows A to Z) in every palette (columns), as the judges saw it in round 1:

![All 26 marks in all 10 palettes](assets/tournament/grid.png)

Only the eight finalist boards are committed. The other 252 can be rebuilt with `source/boards.py` (see [source/README.md](source/README.md)).

## Limits

- No human review: the advocates and judges were AI subagents. Treat the scores as an ordered short list, not evidence of what tenants or landlords prefer.
- The boards are static renders. Nobody tested the marks on a real phone home screen, in a real app folder, or on real thermal paper.
- The colour-vision and one-bit notes come from the judges' reading of the boards plus the simulation in the palette catalogue, not from people with colour-vision deficiency.
- The finalists still need a visual check against Lamudi's September 2026 mark, MyTown and the main chat apps, and the name still needs domain, app store and trademark checks (an open watch-out in the [brand guide](../brand-guide.md)).
