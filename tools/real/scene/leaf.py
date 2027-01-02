"""The leaf picture: half a palm frond on top, a leafy bush and a spray of broad leaves below. python leaf.py out.webp"""
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import uniform_filter
W, H, S = 1024, 768, 4; R = np.random.default_rng(3); im = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
def mix(a, b, t): return tuple(int(x + (y - x) * t) for x, y in zip(a, b))
def blade(x, y, a, l, w, c, bend=0., tip=1.3, ragged=0.):
    """One leaf: two halves, the one facing the light brighter."""
    n = 14; t = np.linspace(0, 1, n); ang = a + bend * t; px = x + np.concatenate([[0], np.cumsum(np.cos(ang[1:]) * l / (n - 1))]); py = y - np.concatenate([[0], np.cumsum(np.sin(ang[1:]) * l / (n - 1))]); ww = w * np.minimum(1, t * 7 + .25) * (1 - t ** tip) ** .8; nx, ny = np.sin(ang), np.cos(ang)
    for s, k in ((-1, .80), (1, 1.12)):
        e = np.stack([px + s * nx * ww, py + s * ny * ww], 1); m = np.stack([px, py], 1); col = tuple(int(min(255, q * k)) for q in c); d.polygon([tuple(q) for q in np.concatenate([m, e[::-1]])], fill=col + (255,))
    d.line([tuple(q) for q in np.stack([px, py], 1)[:-2]], fill=mix(c, (196, 190, 110), .45) + (255,), width=max(1, int(w * .22)))
# the frond: rachis along the bottom edge of the top half, base at the left, leaflets leaning to the tip
y0 = 256 * S - 3 * S; G0, G1, G2 = (38, 62, 20), (74, 104, 34), (134, 142, 58)
for layer in range(2):
    for i, t in enumerate(np.linspace(.035, .985, 58)):
        q = t + R.uniform(-.006, .006); env = np.clip(q / .22, .30, 1) * np.clip((1.035 - q) / .55, 0, 1) ** .75; l = 268 * S * env * R.uniform(.88, 1.04); a = np.radians(64 - 40 * q + R.uniform(-5, 5)); l = min(l, (y0 - 6 * S) / max(np.sin(a), .2)); old = R.random() < .07; c = mix(mix(G0, G1, R.uniform(.25, 1)), G2, R.uniform(0, .35) + .5 * (q > .8) * R.random()); c = mix(c, (126, 96, 52), .75) if old else c; c = mix(c, G0, .45) if layer == 0 else c
        if R.random() < .05: continue
        blade(q * 975 * S + 14 * S, y0, a, l, (6.6 - 2.6 * q) * S, c, R.uniform(-.55, -.18), 1.9)
d.polygon([(0, y0 - 5 * S), (1000 * S, y0 - 1 * S), (1000 * S, 256 * S), (0, 256 * S)], fill=(120, 116, 52, 255)); d.polygon([(0, y0 - 5 * S), (1000 * S, y0 - 1 * S), (1000 * S, y0 + 1 * S), (0, y0 - 2 * S)], fill=(168, 160, 84, 255))
# bush: many small leaves, dark inside and bright on top
def bush(x0, y0, w, h, n, size, cols, flower=None, stems=True):
    cx, base = x0 + w / 2, y0 + h
    if stems:
        for _ in range(16): a = R.uniform(.5, 2.64); l = R.uniform(.4, .8) * h; d.line([(cx * S + R.uniform(-.15, .15) * w * S, base * S), ((cx + np.cos(a) * l) * S, (base - np.sin(a) * l) * S)], fill=(58, 46, 26, 255), width=int(1.5 * S))
    P = []
    while len(P) < n:
        u, v = R.uniform(-1, 1), R.uniform(0, 1); edge = 1 - .16 * np.sin(u * 9 + 1) - .10 * np.sin(u * 23 + 2)
        if (abs(u) ** 2.4 + (v / .96) ** 2.6) < edge: P.append((u, v))
    P.sort(key=lambda q: q[1] + R.uniform(-.25, .25))
    for i, (u, v) in enumerate(P):
        k = i / n; c = mix(cols[0], cols[1], np.clip(k * 1.1 + R.uniform(-.2, .2), 0, 1)); c = mix(c, cols[2], max(0, R.uniform(-.5, .55) * k * 1.5)); x, y = cx + u * w * .47, base - v * h * .93 - 4; a = R.uniform(0, 6.3) if R.random() < .4 else np.pi / 2 - u * 1.1 + R.uniform(-.7, .7); l = size * R.uniform(.7, 1.25); blade(x * S, y * S, a, l * S, l * .24 * S, c, R.uniform(-.5, .5), 2.2)
        if flower and k > .5 and R.random() < .05:
            for j in range(5): b = j * 1.257 + R.random(); blade(x * S, y * S, b, 5.5 * S, 2.6 * S, mix(flower, (255, 255, 255), R.uniform(0, .3)), 0, 3)
bush(4, 262, 504, 246, 900, 24, ((20, 32, 12), (62, 96, 30), (128, 146, 54)), (214, 44, 96))
bush(516, 262, 504, 246, 1500, 18, ((34, 52, 20), (82, 118, 42), (146, 166, 70)), None, False)
# two airy sprays for trees: twigs fanning out from one side, leaves in loose bunches, sky showing through
def spray(x0, y0, w, h, n, size, cols):
    cx, cy = x0 + w / 2, y0 + h / 2; tips = []
    for i in range(15):
        a = i / 15 * 6.283 + R.uniform(-.2, .2); l = R.uniform(.62, .96); ex, ey = cx + np.cos(a) * l * w * .47, cy + np.sin(a) * l * h * .45; d.line([(cx * S, cy * S), ((cx + ex) / 2 * S + R.uniform(-8, 8) * S, (cy + ey) / 2 * S + R.uniform(-6, 6) * S), (ex * S, ey * S)], fill=(70, 56, 36, 255), width=int(1.7 * S)); tips += [(ex, ey, a, 1.), ((cx * .45 + ex * .55), (cy * .45 + ey * .55), a, .8), ((cx * .75 + ex * .25), (cy * .75 + ey * .25), a, .6)]
    P = []
    while len(P) < n:
        t = tips[int(R.integers(len(tips)))]; r = 25 * t[3] + 8; x, y = t[0] + R.normal() * r, t[1] + R.normal() * r * .8
        if x0 + 14 < x < x0 + w - 14 and y0 + 12 < y < y0 + h - 12: P.append((x, y, t[2] + R.normal() * .9))
    for i, (x, y, a) in enumerate(P):
        k = i / n; c = mix(cols[0], cols[1], np.clip(k * 1.15 + R.uniform(-.25, .2), 0, 1)); c = mix(c, cols[2], max(0, R.uniform(-.6, .6) * k * 1.4)); l = size * R.uniform(.75, 1.3); blade(x * S, y * S, -a, min(l, 30) * S, l * .27 * S, c, R.uniform(-.5, .5), 2.2)
spray(0, 512, 512, 256, 430, 20, ((36, 54, 20), (84, 120, 42), (150, 168, 70))); spray(512, 512, 512, 256, 430, 20, ((34, 52, 22), (78, 114, 46), (140, 160, 78)))
a = np.asarray(im).astype(np.float32); al = a[..., 3:] / 255; rgb = a[..., :3] * al
def down(q): return q.reshape(H, S, W, S, -1).mean((1, 3))
A = down(al); C = down(rgb) / np.maximum(A, 1e-3)
# colour runs out past the edges, so nothing pale shows round the leaves
known = A[..., 0] > .02; fill = C * known[..., None]; wgt = known.astype(np.float32)[..., None]
for r in (2, 4, 8, 16, 32):
    f = lambda q: np.stack([uniform_filter(q[..., i], 2 * r + 1) for i in range(q.shape[-1])], -1); a1, w1 = f((fill).astype(np.float32)), f(wgt); add = (wgt[..., 0] <= 0) & (w1[..., 0] > 1e-3); fill[add] = (a1 / np.maximum(w1, 1e-4))[add]; wgt[add] = 1
o = np.concatenate([np.clip(fill, 0, 255), np.clip(A * 255, 0, 255)], -1).astype(np.uint8); Image.fromarray(o, 'RGBA').save(sys.argv[1], quality=88, method=6, exact=True, alpha_quality=90)
bg = Image.new('RGBA', (W, H), (150, 170, 200, 255)); bg.alpha_composite(Image.fromarray(o, 'RGBA')); bg.convert('RGB').save(sys.argv[1].replace('.webp', '_see.png')); print('coverage', round(float(A[:256].mean()), 3), round(float(A[256:, :512].mean()), 3), round(float(A[256:512, 512:].mean()), 3), round(float(A[512:].mean()), 3))
