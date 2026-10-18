"""Repo-relative paths shared by the brand generator scripts.

Fonts are not committed. Put the static font files in source/fonts/ (see
README.md) or point LINTEL_FONT_DIR at another folder. Build output goes to
source/out/ unless LINTEL_BRAND_OUT names another folder. Both folders are
ignored by git.
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
FONT_DIR = os.environ.get("LINTEL_FONT_DIR", os.path.join(HERE, "fonts"))
OUT = os.environ.get("LINTEL_BRAND_OUT", os.path.join(HERE, "out"))


def out_dir(*parts):
    path = os.path.join(OUT, *parts)
    os.makedirs(path, exist_ok=True)
    return path


def font(name):
    path = os.path.join(FONT_DIR, name)
    if not os.path.exists(path):
        raise SystemExit(f"missing font {path}: run fonts.py or see README.md")
    return path
