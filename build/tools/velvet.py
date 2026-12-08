"""Midnight velvet: one seamless navy tile behind every section (site/img/velvet.webp).
It replaces a live SVG noise layer blended with soft-light, which phones had to re-blend while scrolling.
The noise is made in the frequency domain, so the tile repeats without seams.
Usage, from the project folder:
  python3 -I build/tools/velvet.py site/img/velvet.webp [preview.png]"""
import sys
import numpy as np
from PIL import Image

OUT = sys.argv[1]
N = 1024                                             # big tile, so the clouds don't visibly repeat

def mottle(beta, cutoff, seed):
    """Periodic fractal noise: power falls as 1/f^beta, details finer than `cutoff` (cycles per pixel) fade out."""
    r = np.random.default_rng(seed)
    F = np.fft.fft2(r.standard_normal((N, N)))
    fy, fx = np.fft.fftfreq(N)[:, None], np.fft.fftfreq(N)[None, :]
    f = np.hypot(fx, fy); f[0, 0] = 1
    F *= f ** (-beta / 2) * np.exp(-(f / cutoff) ** 2)
    F[0, 0] = 0
    m = np.real(np.fft.ifft2(F))
    return (m - m.mean()) / m.std()

# soft large clouds plus a quieter finer layer, like light catching the pile of velvet
m = .8 * mottle(2.4, .025, 4) + .35 * mottle(1.6, .09, 11)
m = (m - m.mean()) / m.std()
m = np.clip(np.where(m > 0, m, m * .4), -1.2, 3)   # lighter patches stand out more than darker ones

night = np.array([10, 22, 51], float)                # --night
step = np.array([3.6, 6.6, 15.0])                    # change per standard deviation: mostly blue, a little green
img = night[None, None, :] + m[..., None] * step[None, None, :]
img = np.clip(img + .5, 0, 255).astype(np.uint8)

Image.fromarray(img).save(OUT, "WEBP", quality=88, method=6)
print(OUT, img.reshape(-1, 3).mean(0).round(1), img.reshape(-1, 3).min(0), img.reshape(-1, 3).max(0))
if len(sys.argv) > 2:                                # 2x2 tiles, to check that the edges meet
    t = Image.open(OUT); s = Image.new("RGB", (2 * N, 2 * N))
    for i in range(2):
        for j in range(2): s.paste(t, (i * N, j * N))
    s.save(sys.argv[2])
