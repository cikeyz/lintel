# Brand generator scripts

These scripts draw every Lintel logo concept and build the brand PDFs, boards and catalogue images in this folder. They are exploration tools, not part of the app. Output goes to `source/out/` (ignored by git) unless a script says it writes into `../assets` or `../data`.

| Script | What it builds | Inputs |
|---|---|---|
| `marks.py` | Every mark A to Z as SVG: icon, reverse icon and lockup (`out/marks/`). The other scripts import it. Palette constants: `M.S` tile, `M.P` main, `M.B` accent, `M.D` secondary. | `fonts/figtree-750.ttf` |
| `deck.py` | The 41-page A to Z exploration deck (`out/Lintel-Logo-Exploration-A-to-Z.pdf`). | `meta.json`, Figtree static fonts |
| `colour.py` | The 18-page colour study (`out/Lintel-Colour-Study.pdf`). | `palettes.json`, Figtree static fonts |
| `guide.py` | The 25-page brand guidelines draft (`out/Lintel-Brand-Guidelines-DRAFT.pdf`). Built on O Door bubble and Patina, both superseded; re-skin it by changing the palette block and mark at the top of the file. | Figtree and Work Sans (variable), Archivo through fontconfig |
| `boards.py` | One board per mark x palette (260 PNGs in `out/boards/`) and `out/combos.json`, the tournament inputs. | `palettes.json`, `marks.py` |
| `export_assets.py` | The catalogue images in `../assets/marks/` and `../assets/finalists/`, and `../data/combos.json` and `../data/combos.csv`. | `palettes.json`, `marks.py` |
| `palette_report.py` | Palette HEX, RGB, CMYK, WCAG contrast and simulated colour-vision contrast; writes `../data/palette-contrast.json`. | `palettes.json` |
| `tally.py` | Recomputes the tournament scores from `../data/tournament-ballots.json`. | the ballots file |
| `fonts.py` | Downloads the fonts and cuts the static instances into `fonts/`. | network access to GitHub |
| `paths.py` | Shared repo-relative paths. `LINTEL_FONT_DIR` and `LINTEL_BRAND_OUT` override the font and output folders. | none |

## Rebuild

Requirements: Python 3.12, `cairosvg`, `fonttools` and `Pillow` (pip), and for the PDFs `pdfunite` (poppler-utils) and Ghostscript (`gs`).

```
cd docs/06-brand/identity/source
pip install cairosvg fonttools pillow
python3 fonts.py              # fonts into source/fonts/ (not committed)
python3 marks.py              # SVGs into out/marks/
python3 export_assets.py      # catalogue images and data
python3 palette_report.py     # palette numbers
python3 tally.py              # tournament scores
python3 boards.py             # 260 boards (about 10 seconds)
```

The PDFs set their text with SVG `<text>` elements, so cairosvg needs the families installed where fontconfig can find them (Figtree, Work Sans and Archivo). On Linux:

```
mkdir -p ~/.local/share/fonts
cp fonts/Figtree.ttf fonts/worksans.ttf fonts/archivo.ttf ~/.local/share/fonts/
fc-cache -f
python3 deck.py
python3 colour.py
python3 guide.py
```

Checked on 2026-10-18 with fonts from `fonts.py`: `marks.py` reproduced all 78 original SVGs byte for byte, `boards.py` reproduced all 260 contrast rows and the boards spot-checked pixel for pixel, and the three PDFs rebuilt with the same page counts (41, 18, 25) and identical extracted text; sampled guide pages matched pixel for pixel.

## Fonts

The fonts are not committed. All three are under the SIL Open Font License 1.1 and come from the Google Fonts repository:

- Figtree: https://github.com/google/fonts/tree/main/ofl/figtree (logo wordmark and marketing)
- Work Sans: https://github.com/google/fonts/tree/main/ofl/worksans (body, tables, forms, tabular numbers)
- Archivo: https://github.com/google/fonts/tree/main/ofl/archivo (app page titles)

`fonts.py` saves the variable files as `Figtree.ttf`, `worksans.ttf` and `archivo.ttf`, and cuts `figtree-400.ttf`, `figtree-600.ttf`, `figtree-750.ttf` and `archivo-700-84.ttf` with the fontTools instancer.
