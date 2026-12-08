"""Lighter copies of the 3D entrance's biggest pictures, for phones and tablets.

    python3 -I build/tools/phone_tex.py

Reads site/img/<name>.webp and writes site/img/m/<name>.webp at the width below. js/entrance.js loads these on a
touch screen, so the scene is there sooner on a slow (3G) network. The widths keep every picture sharp at the size a
phone ever shows it (a 7-inch screen at 2x included); the courtyard, which fills the whole screen at the end of the
walk, stays full size. Run it again after any of the big pictures changes.
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IMG = os.path.join(ROOT, "site", "img")
WIDTH = {"gate": 1100, "door": 420, "toran": 900, "skyline": 900, "elephant": 560}

os.makedirs(os.path.join(IMG, "m"), exist_ok=True)
total = [0, 0]
for name, w in WIDTH.items():
    src, out = os.path.join(IMG, name + ".webp"), os.path.join(IMG, "m", name + ".webp")
    im = Image.open(src)
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(out, "WEBP", quality=80, alpha_quality=85, method=6)
    a, b = os.path.getsize(src), os.path.getsize(out)
    total[0] += a; total[1] += b
    print("img/m/%-14s %4dx%-4d %4d KB  (full size %4d KB)" % (name + ".webp", im.width, im.height, b // 1024, a // 1024))
print("phones download %d KB instead of %d KB for these" % (total[1] // 1024, total[0] // 1024))
