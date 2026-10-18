"""Download the OFL fonts from the Google Fonts repository and cut the static
instances the generators expect, into source/fonts/ (ignored by git).

Sources (SIL Open Font License 1.1):
  Figtree   https://github.com/google/fonts/tree/main/ofl/figtree
  Work Sans https://github.com/google/fonts/tree/main/ofl/worksans
  Archivo   https://github.com/google/fonts/tree/main/ofl/archivo
"""
import os
import urllib.request
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from paths import FONT_DIR

RAW = "https://github.com/google/fonts/raw/main/ofl/"
VARIABLE = {
    "Figtree.ttf": "figtree/Figtree%5Bwght%5D.ttf",
    "worksans.ttf": "worksans/WorkSans%5Bwght%5D.ttf",
    "archivo.ttf": "archivo/Archivo%5Bwdth,wght%5D.ttf",
}
STATIC = {
    "figtree-400.ttf": ("Figtree.ttf", {"wght": 400}),
    "figtree-600.ttf": ("Figtree.ttf", {"wght": 600}),
    "figtree-750.ttf": ("Figtree.ttf", {"wght": 750}),
    "archivo-700-84.ttf": ("archivo.ttf", {"wght": 700, "wdth": 84}),
}

os.makedirs(FONT_DIR, exist_ok=True)
for name, path in VARIABLE.items():
    target = os.path.join(FONT_DIR, name)
    if not os.path.exists(target):
        urllib.request.urlretrieve(RAW + path, target)
    print("variable", target)
for name, (source, axes) in STATIC.items():
    target = os.path.join(FONT_DIR, name)
    font = instancer.instantiateVariableFont(TTFont(os.path.join(FONT_DIR, source)), axes)
    font.save(target)
    print("static", target, axes)
