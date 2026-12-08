"""Turn Aditya's generated images (00 ASSETS/generated) into web assets in site/img.
Usage, from the project folder:
  python3 -I build/tools/gen_assets.py "00 ASSETS/generated" site/img <preview.png>
The preview sheet shows every cut-out on a dark checker, to eyeball the edges.
Not on the site yet, so not processed: jharokha_balcony, flowers_white, vintage_car, texture_lilac, frame_carved."""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

G, OUT, PREVIEW = sys.argv[1], sys.argv[2], sys.argv[3]
src = lambda f: Image.open(os.path.join(G, f)).convert("RGB")
done = []

def save(im, name, q=80):
    p = os.path.join(OUT, name)
    im.save(p, "WEBP", quality=q, method=6)
    done.append((name, im))
    print("%-22s %4dx%-4d %4d KB" % (name, im.width, im.height, os.path.getsize(p) // 1024))

def white_key(im, lo=236, spread=16, open_px=5, grow=3, feather=.8):
    """Make big plain-white areas transparent. Small white specks (highlights) survive the morphological opening."""
    a = np.asarray(im).astype(np.int16)
    mn, mx = a.min(2), a.max(2)
    m = Image.fromarray((((mn >= lo) & ((mx - mn) <= spread)) * 255).astype(np.uint8))
    m = m.filter(ImageFilter.MinFilter(open_px)).filter(ImageFilter.MaxFilter(open_px))
    if grow: m = m.filter(ImageFilter.MaxFilter(grow))           # eat the whitish fringe
    out = im.convert("RGBA"); out.putalpha(ImageOps.invert(m).filter(ImageFilter.GaussianBlur(feather)))
    return out

def crop_alpha(im, pad=4, thr=8):
    a = np.asarray(im.split()[3]); ys, xs = np.where(a > thr)
    return im.crop((max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + pad + 1), min(im.height, ys.max() + pad + 1)))

def fit(im, w=None, h=None):
    if w and im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    if h and im.height > h: im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    return im

# 1. sky (photo-like dusk), plus the colours the scene's fog and clear colour should use
sky = src("sky_dusk.png"); save(sky, "sky.webp", 80)
s = np.asarray(sky).astype(float)
print("  sky bottom avg #%02x%02x%02x" % tuple(s[-40:].reshape(-1, 3).mean(0).astype(int)),
      " sky top avg #%02x%02x%02x" % tuple(s[:30].reshape(-1, 3).mean(0).astype(int)))

# 2. sky lantern: black background -> alpha, soft halo baked behind it
im = src("lantern_single.png").crop((322 - 40, 124 - 30, 942 + 40, 1069 + 30))
a = np.asarray(im).astype(float)
alpha = np.clip((a.max(2) - 10) / 70, 0, 1)
rgb = np.clip(a / np.maximum(alpha, 1e-3)[..., None], 0, 255)
lan = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), "RGBA")
W, H = lan.size
halo = Image.new("RGBA", (W, H), (0, 0, 0, 0)); hp = halo.load()
cx, cy, R = W / 2, H * .62, max(W, H) * .62
yy, xx = np.mgrid[0:H, 0:W]
d = np.sqrt(((xx - cx) / R) ** 2 + ((yy - cy) / (R * 1.05)) ** 2)
ha = np.clip(1 - d, 0, 1) ** 2.2 * 150
halo = Image.fromarray(np.dstack([np.full((H, W), 255), np.full((H, W), 170), np.full((H, W), 80), ha]).astype(np.uint8), "RGBA")
halo.alpha_composite(lan)
save(fit(halo, w=256), "lantern.webp", 82)

# 3. distant palace skyline: white -> alpha (keeps the haze as see-through orange)
im = src("palace_skyline.png"); a = np.asarray(im).astype(float)
al = np.clip((255 - a).max(2) / 255 * 1.25, 0, 1)
rgb = np.clip((a - 255 * (1 - al[..., None])) / np.maximum(al, 1e-3)[..., None], 0, 255)
sk = crop_alpha(Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), "RGBA"), thr=14)
save(fit(sk, w=1600), "skyline.webp", 80)

# 4. palace gate: background, doorway and see-through pavilions -> alpha; stop at the base (row 1080)
g = white_key(src("palace_gate.png")).crop((0, 0, 1448, 1080))
save(g, "gate.webp", 84)

# 5. carved door leaf (shaped as the RIGHT leaf of an arched door; the left leaf is its mirror)
dr = crop_alpha(white_key(src("gate_door_left.png"), lo=238), pad=0)
print("  door crop", dr.size)
save(fit(dr, w=640), "door.webp", 82)

# 6. courtyard seen through the gate: everything above the painted carpet (it starts at row ~1045)
save(src("courtyard_inside.png").crop((0, 0, 941, 1044)), "courtyard.webp", 82)

# 7. royal elephant (faces left)
el_src = src("elephant_royal.png")
el = white_key(el_src, lo=238, spread=14)
# the studio floor under the feet (white with a warm grey shadow) -> a see-through brown shadow.
# floor = light pixels in the bottom band that connect to the bottom edge; a dark contact line keeps the toenails out,
# and the opening breaks any thin bridge into them.
ea = np.asarray(el).astype(float); rgb0 = np.asarray(el_src).astype(float)
H, W = rgb0.shape[:2]
mn = rgb0.min(2); lum = rgb0 @ np.array([.3, .59, .11])
band = int(.93 * H)
cand = np.zeros((H, W), np.uint8); cand[band:][mn[band:] >= 105] = 255
m = Image.fromarray(cand).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
for x in range(2, W, 40):
    if m.getpixel((x, H - 3)) == 255: ImageDraw.floodfill(m, (x, H - 3), 128)
floor = np.asarray(m) == 128
floor = (np.asarray(Image.fromarray((floor * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0) & (cand > 0)
ea[floor, :3] = (38, 24, 12)
ea[floor, 3] = np.clip(np.clip((250 - lum[floor]) / 250, 0, 1) ** .8 * 255 * 1.4, 0, 190)
el = crop_alpha(Image.fromarray(ea.astype(np.uint8)), pad=2)
save(fit(el, h=900), "elephant.webp", 82)

# 8. marigold toran: key out the warm cream wall it was photographed on
im = src("marigold_toran.png"); a = np.asarray(im).astype(float)
bg = np.array([251, 214, 152.])
dist = np.sqrt(((a - bg) ** 2).sum(2))
al = np.clip((dist - 22) / 48, 0, 1)
tor = Image.fromarray(np.dstack([a, al * 255]).astype(np.uint8), "RGBA")
save(fit(crop_alpha(tor, thr=40), w=1600), "toran.webp", 80)

# 9. petals: cut out every petal, keep the 4 biggest marigold + 4 biggest rose petals in a 4x2 atlas
im = src("petals.png"); cut = white_key(im, lo=232, spread=22, open_px=3, grow=3, feather=.6)
mask = Image.fromarray(((np.asarray(cut.split()[3]) > 128) * 255).astype(np.uint8))
lab = mask.copy(); comps = []; label = 1
while True:
    arr = np.asarray(lab); pts = np.argwhere(arr == 255)
    if not len(pts) or label > 250: break
    y, x = pts[0]; ImageDraw.floodfill(lab, (int(x), int(y)), label)
    arr = np.asarray(lab); ys, xs = np.where(arr == label)
    if len(ys) > 2000:
        rgb = np.asarray(im)[ys, xs].mean(0)
        comps.append((len(ys), (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1), "rose" if rgb[1] < 90 else "marigold"))
    label += 1
roses = sorted([c for c in comps if c[2] == "rose"], reverse=True)[:4]
golds = sorted([c for c in comps if c[2] == "marigold"], reverse=True)[:4]
print("  petals found:", len(comps), "rose", len([c for c in comps if c[2] == "rose"]))
atlas = Image.new("RGBA", (512, 256), (0, 0, 0, 0))
for i, (_, box, _) in enumerate(golds + roses):
    p = cut.crop(box); p.thumbnail((112, 112), Image.LANCZOS)
    atlas.alpha_composite(p, ((i % 4) * 128 + (128 - p.width) // 2, (i // 4) * 128 + (128 - p.height) // 2))
save(atlas, "petals.webp", 85)

# 10. Ganesh line art: white lines on teal -> gold lines on transparent
im = src("ganesh_emblem.png"); a = np.asarray(im).astype(float)
al = np.clip((a[..., 0] - 30) / 170, 0, 1)
H, W = al.shape
t = np.linspace(0, 1, H)[:, None]
gold = np.dstack([np.full((H, W), 246) - 30 * t, np.full((H, W), 214) - 60 * t, np.full((H, W), 128) - 70 * t + 0 * al])
gan = crop_alpha(Image.fromarray(np.dstack([gold, al * 255]).astype(np.uint8), "RGBA"), pad=6, thr=30)
save(fit(gan, w=340), "ganesh_gold.webp", 82)   # shown at most 116 px wide (348 px on a 3x phone); on the first screen, so kept light

# 11. event paintings + closing night palace (varmala and pheras only once Aditya has made them)
for f in ["event_engagement", "event_cocktail", "event_haldi", "event_varmala", "event_pheras"]:
    if f in ("event_varmala", "event_pheras") and not os.path.exists(os.path.join(G, f + ".png")):
        print("%-22s not made yet, card keeps its canopy" % (f + ".png")); continue
    save(fit(src(f + ".png"), w=720), f + ".webp", 80)
save(src("palace_night.png"), "palace_night.webp", 78)

# preview sheet: every cut-out on a dark checker, to eyeball edges
cells = [im for n, im in done if im.mode == "RGBA"]
names = [n for n, im in done if im.mode == "RGBA"]
cw, ch = 300, 300
sheet = Image.new("RGB", (cw * 4, ch * ((len(cells) + 3) // 4)), (40, 60, 90))
dr_ = ImageDraw.Draw(sheet)
for i in range(0, sheet.width, 20):
    for j in range(0, sheet.height, 20):
        if (i // 20 + j // 20) % 2: dr_.rectangle([i, j, i + 19, j + 19], fill=(70, 90, 120))
for i, (n, c) in enumerate(zip(names, cells)):
    c = c.copy(); c.thumbnail((cw - 10, ch - 24))
    sheet.paste(c, ((i % 4) * cw + 5, (i // 4) * ch + 20), c)
    dr_.text(((i % 4) * cw + 6, (i // 4) * ch + 4), n, fill=(255, 255, 255))
sheet.save(PREVIEW)
print("preview", PREVIEW)
