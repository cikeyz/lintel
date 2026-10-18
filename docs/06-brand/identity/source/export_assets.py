"""Export the catalogue images in ../assets/ and the combination table in ../data/.

- assets/marks/<L>.svg and <L>.png: every mark A to Z as drawn in round 4
  (Slate & Brick, the palette of the A to Z deck), PNG at 128 px; the
  wordmark and badge concepts (F J N S W Y) also get <L>-lockup, 400 px wide.
- assets/finalists/: the three finalist combinations, icon and lockup, in
  their tournament palettes (SVG, icon PNG at 256 px, lockup PNG 480 px wide).
- data/combos.json and data/combos.csv: all 260 mark x palette combinations
  with their WCAG contrast ratios (same numbers boards.py writes).
Run: python3 export_assets.py
"""
import csv, html, json, os
import cairosvg
import marks as M
from paths import HERE

ROOT = os.path.normpath(os.path.join(HERE, ".."))
PAL = {p["id"]: p for p in json.load(open(os.path.join(HERE, "palettes.json")))}
CON = {c[0]: c for c in M.CONCEPTS}
FINALISTS = [("Q", "narragold"), ("X", "evergreen"), ("P", "evergreen")]


def setpal(p):
    M.S, M.P, M.B, M.D = p["tile"], p["main"], p["acc"], p["sec"]


def lum(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def cr(a, b):
    a, b = sorted([lum(a), lum(b)], reverse=True)
    return (a + 0.05) / (b + 0.05)


def lockup(letter):
    wm = M.primary_wordmark(letter, M.S, M.B, True)
    if wm:
        return wm
    if letter in "NS":
        return M.wm_plain(M.S)
    return M.lockup(CON[letter][1](), ink=M.S)


def write(path, svg, width):
    open(path + ".svg", "w").write(svg)
    cairosvg.svg2png(bytestring=svg.encode(), write_to=path + ".png", output_width=width)


marks_dir = os.path.join(ROOT, "assets", "marks")
fin_dir = os.path.join(ROOT, "assets", "finalists")
os.makedirs(marks_dir, exist_ok=True)
os.makedirs(fin_dir, exist_ok=True)

setpal(PAL["current"])
for letter, fn, name, *_ in M.CONCEPTS:
    write(os.path.join(marks_dir, letter), M.svgdoc(fn(), title=f"Lintel {letter} {name}"), 128)
    if CON[letter][4] != "icon":  # wordmark and badge concepts: the lockup is the idea
        body, w = lockup(letter)
        write(os.path.join(marks_dir, f"{letter}-lockup"), M.svgdoc(body, w, 256, title=f"Lintel {letter} lockup"), 400)

for letter, pid in FINALISTS:
    setpal(PAL[pid])
    name = CON[letter][2]
    base = os.path.join(fin_dir, f"{letter}-{pid}")
    write(base + "-icon", M.svgdoc(CON[letter][1](), title=html.escape(f"Lintel {letter} {name}, {PAL[pid]['name']}")), 256)
    body, w = lockup(letter)
    write(base + "-lockup", M.svgdoc(body, w, 256, title=html.escape(f"Lintel {letter} lockup, {PAL[pid]['name']}")), 480)

rows = []
for p in PAL.values():
    for letter, c in CON.items():
        rows.append({"id": f"{letter}-{p['id']}", "logo": letter, "logo_name": c[2], "palette_id": p["id"],
                     "palette": p["name"], "main_on_tile": round(cr(p["main"], p["tile"]), 2),
                     "acc_on_tile": round(cr(p["acc"], p["tile"]), 2), "acc_on_main": round(cr(p["acc"], p["main"]), 2)})
data = os.path.join(ROOT, "data")
json.dump({r["id"]: {k: v for k, v in r.items() if k != "id"} for r in rows},
          open(os.path.join(data, "combos.json"), "w"), indent=1)
with open(os.path.join(data, "combos.csv"), "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator="\n")
    w.writeheader()
    w.writerows(rows)
print("marks", len(M.CONCEPTS), "finalists", len(FINALISTS), "combos", len(rows))
