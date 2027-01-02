"""Photo surfaces and road wear -> game files: python -I ground.py out_folder
   *-c.jpg colour; *-n.jpg bump in red and green, gloss in blue."""
import sys, time, numpy as np, cv2, os
from scipy.ndimage import gaussian_filter as G, map_coordinates
from PIL import Image
out = sys.argv[1]; T0 = time.time(); P = os.path.abspath(os.environ.get('WORK') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'work')) + '/pictures/mavrodiev/package/Textures/'
im = lambda p, s=None: (lambda q: np.asarray(q.resize((s, s), Image.LANCZOS) if s and q.size[0] != s else q).astype(np.float32) / 255)(Image.open(P + p).convert('RGB'))
def save(n, a, q): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{out}/{n}', quality=q, subsampling=0, optimize=True); print(n, a.shape[:2], os.path.getsize(f'{out}/{n}') // 1024, 'KB')
lum = lambda a: (a * [.2126, .7152, .0722]).sum(-1)

# asphalt: bump, bump, and how light each stone is (the photo is nearly grey)
c, n = im('PolyHaven/clean_asphalt/clean_asphalt_diff_1k.jpg'), im('PolyHaven/clean_asphalt/clean_asphalt_nor_gl_1k.jpg'); l = lum(c); l = l - G(l, 60, mode='wrap') + l.mean(); rng = np.random.default_rng(3)
# the aggregate: pale and dark stones set in the tar
g = G(rng.standard_normal((1024, 1024)), 1.5, mode='wrap'); g /= g.std(); g2 = G(rng.standard_normal((1024, 1024)), 3.2, mode='wrap'); g2 /= g2.std(); l = l / l.mean() * .5 + .055 * np.clip(g - 1.0, 0, 2) - .05 * np.clip(-g - 1.2, 0, 2) + .018 * g2
h = .6 * g + .5 * g2; gx, gy = np.gradient(h, axis=1), np.gradient(h, axis=0); nx, ny = (n[..., 0] - .5) * 1.5 - gx * .16, (n[..., 1] - .5) * 1.5 + gy * .16
save('asphalt.jpg', np.stack([nx + .5, ny + .5, l], -1), 88)

# 72 m of wear for one carriageway (3 lanes, 11.2 m): red = how dark, green = paint, blue = gloss
W, L, w, ln = 512, 2048, 11.2, 72.0; x = (np.arange(W) + .5) / W * w - w / 2; y = (np.arange(L) + .5) / L * ln; X, Y = np.meshgrid(x, y); noise = lambda s, t, k: (lambda q: q / q.std())(G(np.random.default_rng(k).standard_normal((L, W)), (s, t), mode=('wrap', 'nearest')))
dark = .5 + .035 * noise(60, 18, 1) + .025 * noise(14, 7, 2) + .012 * noise(90, 2.0, 3); gloss = .5 + .03 * noise(40, 12, 4); lane = [(-5.1 + 3.4 * (i + .5)) for i in range(3)]
for i, m in enumerate(lane):
    for s in (-1, 1): t = np.exp(-((X - m - s * .78 + .05 * noise(160, 30, 5 + i)) / .27) ** 2); dark += .050 * t; gloss += .12 * t
    o = np.exp(-((X - m) / .3) ** 2); dark -= .10 * o * (.75 + .35 * noise(50, 9, 9 + i).clip(-1.5, 1.5)); gloss += .07 * o
e = np.clip((np.abs(X) - 4.75) / .85, 0, 1); dark += .10 * e ** 1.5 + .05 * e * noise(30, 9, 20); gloss -= .16 * e
paint = np.zeros((L, W), np.float32); aa = lambda d, s: np.clip(.5 - d / s, 0, 1)   # d < 0 inside
px, py = w / W, ln / L
for d in (-1.7, 1.7):
    for k in range(8): cy = 4.5 + k * 9; paint = np.maximum(paint, aa(np.abs(X - d) - .065, px) * aa(np.abs(((Y - cy + 36) % 72) - 36) - 1.5, py))
paint = np.maximum(paint, aa(np.abs(X + 5.02) - .07, px)); paint = np.maximum(paint, aa(np.abs(X - 5.02) - .07, px))
grime = .5 + .5 * np.tanh(.9 * noise(5, 2.2, 30) + .5 * noise(40, 9, 31) + 1.9); tracks = sum(np.exp(-((X - m - s * .78) / .35) ** 2) for m in lane for s in (-1, 1)); paint *= np.clip(grime - .25 * tracks, 0, 1) * (.86 + .1 * noise(3, 1.5, 32).clip(-1, 1))
# patches where the road was dug up and filled
R = np.random.default_rng(11)
for k in range(9):
    cx, cy, a, b = R.uniform(-4.4, 4.4), R.uniform(0, 72), R.uniform(.35, 1.3), R.uniform(.6, 4.2); dy = np.abs(((Y - cy + 36) % 72) - 36) - b; dx = np.abs(X - cx) - a; d = np.maximum(dx, dy) + .03 * noise(6, 3, 50 + k); inside = np.clip(.5 - d / .05, 0, 1); rim = np.exp(-(d / .045) ** 2); v = R.uniform(-.13, .05); dark += inside * (v + .02 * noise(4, 2, 70 + k)) - .15 * rim; gloss += inside * (-.06 if v > -.05 else .07) + .14 * rim; paint *= 1 - inside * .92
# a seam down the joint between two paving runs, and wandering cracks sealed with tar
sx = 1.72 + .03 * noise(70, 400, 90)[:, :1]; seam = np.exp(-((X - sx) / .03) ** 2); dark -= .12 * seam; gloss += .1 * seam
def crack(x0, y0, ang, n, k):
    r = np.random.default_rng(k); p = np.array([x0, y0]); o = []
    for _ in range(n): o.append(p.copy()); ang += r.normal(0, .28); p = p + .16 * np.array([np.sin(ang), np.cos(ang)])
    return np.array(o)
for k in range(16):
    q = crack(R.uniform(-5, 5), R.uniform(0, 72), R.choice([0, 1.5, 1.6]) + R.normal(0, .3), R.integers(14, 60), 100 + k); pts = np.stack([(q[:, 0] + w / 2) / px, q[:, 1] / py], 1); lay = np.zeros((L, W), np.uint8)
    for off in (-L, 0, L): cv2.polylines(lay, [np.round((pts + [0, off]) * 16).astype(np.int32)], False, 255, 2 if k % 3 else 1, cv2.LINE_AA, 4)
    lay = lay.astype(np.float32) / 255; dark -= (.20 if k % 3 else .13) * lay; gloss += (.16 if k % 3 else -.1) * lay
# oil drips, and two iron covers
for k in range(70): cx, cy, r = R.choice(lane) + R.normal(0, .25), R.uniform(0, 72), R.uniform(.03, .16); d = np.hypot(X - cx, ((Y - cy + 36) % 72) - 36); t = np.exp(-(d / r) ** 2); dark -= .09 * t; gloss += .1 * t
for cx, cy in ((-3.1, 21.0), (2.9, 55.5)): d = np.hypot(X - cx, Y - cy); t = aa(d - .33, .03); ring = np.exp(-((d - .36) / .03) ** 2); dark += t * (-.13 - dark + .5) - .2 * ring; gloss += t * (.25 + .12 * np.sign(np.sin(X * 60) * np.sin(Y * 60))); paint *= 1 - t
save('wear.jpg', np.stack([dark, np.clip(paint, 0, 1), gloss], -1), 90)

# pavement slabs, weathered plaster, sand, planting beds: colour, and bump with gloss
for o, f, q, sc, sn in (('slabs', 'PolyHaven/concrete_pavement_02/concrete_pavement_02', 86, 1024, 1024), ('plaster', 'PolyHaven/plaster_grey_04/plaster_grey_04', 84, 1024, 512), ('sand', 'PolyHaven/coast_sand_01/coast_sand_01', 82, 512, 512), ('bed', 'PolyHaven/leafy_grass/leafy_grass', 82, 512, 512)):
    c = im(f + '_diff_1k.jpg', sc); n = im(f + '_nor_gl_1k.jpg', sn); l = lum(im(f + '_diff_1k.jpg', sn)); save(o + '-c.jpg', c, q); save(o + '-n.jpg', np.stack([n[..., 0], n[..., 1], np.clip(.5 + (l - G(l, 12, mode='wrap')) * 1.2, 0, 1)], -1), q)
print(round(time.time() - T0, 1), 's')
