"""Print the palette numbers used in palette-catalogue.md and write
../data/palette-contrast.json.

- HEX, RGB and CMYK for each role. CMYK is the plain HEX conversion
  (K = 1 - max(R, G, B)), the same formula guide.py uses. It is not an ICC
  or Pantone match; proof every colour in print.
- WCAG 2.x contrast (relative luminance) for main on tile, accent on tile,
  accent on main, secondary on tile, and the tile against the dark home
  screen used on the tournament boards (#1B1F24).
- The same three contrasts after a colour-vision-deficiency simulation
  (Machado, Oliveira and Fernandes 2009, severity 1.0, applied in linear
  RGB). This is a screening aid, not a substitute for testing with people.
Run: python3 palette_report.py
"""
import json, os
from paths import HERE

DARK_SCREEN = "#1B1F24"
MACHADO = {
    "protan": [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    "deutan": [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
    "tritan": [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
}


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def cmyk(h):
    r, g, b = [c / 255 for c in rgb(h)]
    k = 1 - max(r, g, b)
    if k >= 1:
        return (0, 0, 0, 100)
    return tuple(round(100 * v) for v in ((1 - r - k) / (1 - k), (1 - g - k) / (1 - k), (1 - b - k) / (1 - k), k))


def linear(h):
    return [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in (x / 255 for x in rgb(h))]


def lum_lin(c):
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def simulate(c, m):
    return [min(1, max(0, sum(m[i][j] * c[j] for j in range(3)))) for i in range(3)]


def ratio(la, lb):
    la, lb = max(la, lb), min(la, lb)
    return round((la + 0.05) / (lb + 0.05), 2)


def cr(a, b, m=None):
    ca, cb = linear(a), linear(b)
    if m:
        ca, cb = simulate(ca, m), simulate(cb, m)
    return ratio(lum_lin(ca), lum_lin(cb))


PAIRS = {"main_on_tile": ("main", "tile"), "acc_on_tile": ("acc", "tile"), "acc_on_main": ("acc", "main")}
out = []
for p in json.load(open(os.path.join(HERE, "palettes.json"))):
    row = {"id": p["id"], "name": p["name"], "roles": {}, "contrast": {}, "cvd": {}}
    for role in ("tile", "main", "acc", "sec"):
        row["roles"][role] = {"hex": p[role], "rgb": rgb(p[role]), "cmyk": cmyk(p[role])}
    for k, (a, b) in PAIRS.items():
        row["contrast"][k] = cr(p[a], p[b])
    row["contrast"]["sec_on_tile"] = cr(p["sec"], p["tile"])
    row["contrast"]["tile_on_dark_screen"] = cr(p["tile"], DARK_SCREEN)
    for kind, m in MACHADO.items():
        row["cvd"][kind] = {k: cr(p[a], p[b], m) for k, (a, b) in PAIRS.items()}
    out.append(row)
json.dump(out, open(os.path.join(HERE, "..", "data", "palette-contrast.json"), "w"), indent=1)
for r in out:
    c = r["contrast"]
    print(f"{r['id']:<10} main/tile {c['main_on_tile']:>5}  acc/tile {c['acc_on_tile']:>5}  acc/main {c['acc_on_main']:>5}  "
          f"sec/tile {c['sec_on_tile']:>5}  tile/dark {c['tile_on_dark_screen']:>5}  "
          + "  ".join(f"{k} {v['acc_on_tile']}/{v['acc_on_main']}" for k, v in r["cvd"].items()))
