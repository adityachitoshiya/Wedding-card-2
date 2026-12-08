"""Turn the colourful museum pictures gold, so the whole invite keeps one theme (midnight navy + gold + ivory).
Usage, from the project folder:
  python3 -I build/tools/gild.py "00 ASSETS/cutouts/web" site/img
Cut-outs (peacock, flowers) become gold duotones; the chintz strip becomes gold thread (zari) on a see-through ground."""
import sys, os
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
# shadow -> highlight: dark bronze, bronze, antique gold, light gold, pale gold
STOPS = [(0, (40, 26, 8)), (.3, (110, 74, 26)), (.55, (184, 138, 60)), (.78, (232, 196, 118)), (1, (255, 242, 204))]


def ramp(t):
    xs = [s for s, _ in STOPS]
    return np.stack([np.interp(t, xs, [c[i] for _, c in STOPS]) for i in range(3)], -1)


def lum(rgb):
    return rgb @ np.array([.3, .59, .11]) / 255


def save(im, name, alpha_quality=100):
    p = os.path.join(OUT, name)
    im.save(p, "WEBP", quality=84, alpha_quality=alpha_quality, method=6)
    print("%-26s %4dx%-4d %4d KB" % (name, im.width, im.height, os.path.getsize(p) // 1024))


def gild(name, out):
    a = np.asarray(Image.open(os.path.join(SRC, name)).convert("RGBA")).astype(float)
    L = lum(a[..., :3])
    lo, hi = np.percentile(L[a[..., 3] > 128], [2, 98])              # stretch the tones of the picture itself
    t = np.clip((L - lo) / max(hi - lo, 1e-3), 0, 1)
    save(Image.fromarray(np.dstack([ramp(t), a[..., 3]]).astype(np.uint8)), out)


for n, o in [("peacock_wolf.webp", "peacock_gold.webp"),
             ("flower_dianthus.webp", "flower_dianthus_gold.webp"),
             ("flower_geranium.webp", "flower_geranium_gold.webp")]:
    gild(n, o)

# chintz strip -> zari: the darker the motif, the denser the gold thread. The cream cloth, its faint weave and the
# strip's worn top and bottom edges become fully see-through: half-see-through they read as a grey box on the velvet.
a = np.asarray(Image.open(os.path.join(SRC, "chintz_band.webp")).convert("RGB")).astype(float)
L = lum(a)
bg, dk = np.percentile(L, 88), np.percentile(L, 6)
d = np.clip((bg - .03 - L) / max(bg - .03 - dk, 1e-3), 0, 1)        # 0 = cloth, 1 = darkest motif
k = np.clip((d - .32) / .4, 0, 1); k = k * k * (3 - 2 * k)          # smooth step: weave and stains -> 0, motif -> 1
band = Image.fromarray(np.dstack([ramp(.6 + .4 * d), 255 * k]).astype(np.uint8))
band = band.crop((0, 6, band.width - 48, band.height - 6))           # the worn edges and a stain at the right end
band = band.resize((round(band.width * 88 / band.height), 88), Image.LANCZOS)   # shown 46 px tall: 88 px is plenty
save(band, "zari_band.webp", alpha_quality=70)
