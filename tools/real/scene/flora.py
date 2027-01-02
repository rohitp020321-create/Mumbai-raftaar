"""Small plants as pictures with holes: grasses, weeds, ferns, bushes, a banana clump, and rows of crops. python flora.py out.webp
   1024 x 1024. Three rows of four squares, then four strips of 512 x 128 (rice, cotton, onions, mustard)."""
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import uniform_filter
W = H = 1024; S = 4; R = np.random.default_rng(11); im = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); U = R.uniform
def mix(a, b, t): t = float(np.clip(t, 0, 1)); return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
def ink(c, k=1.): return tuple(int(np.clip(q * k, 0, 255)) for q in c) + (255,)
def strand(x, y, a, l, w, c0, c1, bend=0., n=9, fat=.35, fold=.13):
    """A blade of grass or a long leaf: bends over, tapers, darker at the foot, one half brighter than the other. Returns the tip."""
    t = np.linspace(0, 1, n + 1); ang = a + bend * t ** 1.4; px = np.concatenate([[0], np.cumsum(np.cos(ang[1:]) * l / n)]) + x; py = y - np.concatenate([[0], np.cumsum(np.sin(ang[1:]) * l / n)]); ww = w * np.minimum(1, t / fat * .6 + .4) * (1 - t ** 2.2) ** .75; nx, ny = np.sin(ang), np.cos(ang)
    for i in range(n):
        c = mix(c0, c1, (t[i] + t[i + 1]) / 2 * 1.15)
        for s, k in ((-1, 1 - fold), (1, 1 + fold)): d.polygon([(px[i], py[i]), (px[i + 1], py[i + 1]), (px[i + 1] + s * nx[i + 1] * ww[i + 1], py[i + 1] + s * ny[i + 1] * ww[i + 1]), (px[i] + s * nx[i] * ww[i], py[i] + s * ny[i] * ww[i])], fill=ink(c, k))
    return px, py, ang
def leaf(x, y, a, l, w, c, vein=.4, bend=0., tip=1.6):
    n = 12; t = np.linspace(0, 1, n); ang = a + bend * t; px = x + np.concatenate([[0], np.cumsum(np.cos(ang[1:]) * l / (n - 1))]); py = y - np.concatenate([[0], np.cumsum(np.sin(ang[1:]) * l / (n - 1))]); ww = w * np.sin(np.pi * np.clip(t, 0, 1) ** (1 / tip)) ** .8; nx, ny = np.sin(ang), np.cos(ang)
    for s, k in ((-1, .84), (1, 1.12)): e = np.stack([px + s * nx * ww, py + s * ny * ww], 1); m = np.stack([px, py], 1); d.polygon([tuple(q) for q in np.concatenate([m, e[::-1]])], fill=ink(c, k))
    if vein: d.line([tuple(q) for q in np.stack([px, py], 1)[:-1]], fill=ink(mix(c, (190, 190, 120), vein)), width=max(1, int(w * .12)))
def cell(i, j, w=256, h=256): return i * w * S, j * h * S, w * S, h * S
def own(make, i, j, *a, **k):
    """Draws one plant on a sheet of its own, so nothing spills into its neighbours."""
    global im, d; keep, kd = im, d; im = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); make(i, j, *a, **k); m = 2 * S; box = (i * 256 * S + m, j * 256 * S + m, (i + 1) * 256 * S - m, (j + 1) * 256 * S); part = im.crop(box); im, d = keep, kd; im.paste(part, box[:2])
def tuft(i, j, n, height, width, cols, spread=.62, root=.16, lean=.5, heads=None):
    x0, y0, w, h = cell(i, j); cx, base = x0 + w / 2, y0 + h - 2 * S
    for k in range(n):
        q = k / n; u = R.normal() * .5; a = np.pi / 2 - u * spread + U(-.10, .10); l = h * height * U(.55, 1.0) * (1 - abs(u) * .22); dark = .55 + .45 * q; c = mix(cols[0], cols[1], U(0, 1)); tip = mix(c, cols[2], U(.1, .9)); px, py, ang = strand(cx + np.clip(u, -1.3, 1.3) * w * root + U(-1, 1) * w * .03, base - U(0, 1) * 3 * S * (1 - q), a, l, width * S * U(.7, 1.25), tuple(v * dark * .5 for v in c), tuple(v * (dark * .25 + .78) for v in tip), -(np.sign(u) * U(.15, 1) * (1 + abs(u)) * .6 + R.normal() * .45) * lean)
        if heads and U() < heads[0]:
            m = int(len(px) * .62)
            for z in np.linspace(0, 1, 16): e = m + (len(px) - 1 - m) * z; f = int(e); g = min(f + 1, len(px) - 1); X = px[f] + (px[g] - px[f]) * (e - f); Y = py[f] + (py[g] - py[f]) * (e - f); leaf(X, Y, ang[f] + (1 if int(z * 16) % 2 else -1) * U(.3, .7), heads[1] * S * (1.15 - z * .6), heads[1] * S * .22, mix(heads[2], heads[3], U()), 0)
G = ((40, 58, 20), (72, 104, 34), (132, 152, 62)); D = ((92, 78, 42), (150, 128, 72), (206, 184, 122))
own(tuft, 0, 0, 170, .56, 2.2, G, .72, .19, .7); own(tuft, 1, 0, 105, .72, 3.2, ((34, 56, 22), (66, 102, 36), (118, 146, 58)), .58, .15, .8); own(tuft, 2, 0, 130, .90, 2.0, ((54, 66, 26), (98, 112, 46), (162, 158, 84)), .40, .16, .45, (.34, 10, (140, 120, 74), (184, 164, 112))); own(tuft, 3, 0, 150, .70, 1.9, D, .55, .17, .6, (.2, 8, (160, 138, 88), (200, 180, 128)))
def bush(i, j, n, size, cols, flower=None, fl=.06, top=.94, wide=.47, stems=16, dot=5.5):
    x0, y0, w, h = cell(i, j); cx, base = x0 + w / 2, y0 + h
    for _ in range(stems): a = U(.5, 2.64); l = U(.4, .8) * h * top; d.line([(cx + U(-.12, .12) * w, base), (cx + np.cos(a) * l, base - np.sin(a) * l)], fill=(58, 46, 26, 255), width=int(1.6 * S))
    P = []
    while len(P) < n:
        u, v = U(-1, 1), U(0, 1); e = 1 - .18 * np.sin(u * 8 + i) - .12 * np.sin(u * 21 + 2 * j)
        if abs(u) ** 2.4 + v ** 2.6 < e: P.append((u, v))
    P.sort(key=lambda q: q[1] + U(-.3, .3))
    for k, (u, v) in enumerate(P):
        q = k / n; c = mix(mix(cols[0], cols[1], q * 1.1 + U(-.2, .2)), cols[2], U(-.5, .55) * q * 1.5); x, y = cx + u * w * wide, base - v * h * .9 * top - 4 * S; a = U(0, 6.3) if U() < .4 else np.pi / 2 - u * 1.1 + U(-.7, .7); l = size * S * U(.7, 1.25); leaf(x, y, a, l, l * .22, c, .35, U(-.5, .5), 1.8)
        if flower and q > .45 and U() < fl:
            for z in range(7): b = z * .9 + U(); leaf(x, y, b, dot * S, dot * .42 * S, mix(flower[int(U(0, len(flower)))], (255, 255, 255), U(0, .25)), 0)
# weeds with yellow flowers, a fern, taro, lantana
own(lambda i, j: (tuft(i, j, 70, .5, 2.1, G, .8, .22, .8), bush(i, j, 330, 17, ((34, 52, 18), (78, 108, 38), (142, 158, 70)), ((226, 176, 34), (236, 196, 60)), .12, .74, .42)), 0, 1)
def fern(i, j):
    x0, y0, w, h = cell(i, j); cx, base = x0 + w / 2, y0 + h - 3 * S; A = np.linspace(.12, np.pi - .12, 17); R.shuffle(A)
    for k, a in enumerate(A):
        q = k / len(A); l = h * U(.56, .84) * (.58 + .42 * np.sin(a)); n = 30; bend = (1 if a < np.pi / 2 else -1) * -U(.5, .95); t = np.linspace(0, 1, n); ang = a + bend * t ** 1.3; px = cx + np.cumsum(np.cos(ang) * l / n); py = base - np.cumsum(np.sin(ang) * l / n); c = mix(mix((28, 46, 18), (62, 94, 34), q + U(-.15, .15)), (118, 138, 58), U(0, .35) * q); d.line(list(zip(px, py)), fill=ink(mix(c, (110, 84, 44), .5)), width=int(1.4 * S))
        for m in range(3, n):
            e = np.sin(np.pi * min(1, (m / n) * .95 + .12)) ** .8 * l * .20
            for s in (-1, 1): leaf(px[m], py[m], ang[m] + s * U(1.0, 1.25), e, e * .16, mix(c, (150, 170, 80), U(0, .2) + .2 * (m / n)), 0)
own(fern, 1, 1)
def taro(i, j):
    x0, y0, w, h = cell(i, j); cx, base = x0 + w / 2, y0 + h - 2 * S; L = sorted([(U(-1, 1), U(.30, .93)) for _ in range(17)], key=lambda q: q[1] * .6 + U(0, .4))
    for k, (u, v) in enumerate(L):
        q = k / len(L); x, y = cx + u * w * .36, base - v * h * .86; d.line([(cx + u * w * .1, base), (cx + u * w * .26, base - v * h * .5), (x, y)], fill=ink((84, 104, 52), .7 + .4 * q), width=int(2.6 * S)); c = mix((30, 52, 24), (68, 102, 42), q + U(-.2, .2)); a = -np.pi / 2 + u * .9 + U(-.4, .4); l = h * U(.24, .34)
        for s, kk in ((-1, .82), (1, 1.14)):
            t = np.linspace(0, 1, 14); r = np.sin(np.pi * t ** .62) ** .75 * l * .46 * (1 + .04 * np.sin(t * 20)); ax = (t - .22) * l; e = [(x + np.cos(a) * p - s * np.sin(a) * o, y - np.sin(a) * p - s * np.cos(a) * o) for p, o in zip(ax, r)]; d.polygon([(x - np.cos(a) * .10 * l, y + np.sin(a) * .10 * l)] + e, fill=ink(c, kk))
            for z in np.linspace(.1, .8, 5): p, o = (z - .12) * l, np.sin(np.pi * min(1, z + .12) ** .62) ** .75 * l * .40; d.line([(x + np.cos(a) * (p - .1 * l), y - np.sin(a) * (p - .1 * l)), (x + np.cos(a) * p - s * np.sin(a) * o, y - np.sin(a) * p - s * np.cos(a) * o)], fill=ink(mix(c, (170, 186, 120), .35), kk), width=S)
        d.line([(x, y), (x + np.cos(a) * l * .74, y - np.sin(a) * l * .74)], fill=ink(mix(c, (186, 196, 130), .5)), width=int(1.6 * S))
own(taro, 2, 1); own(bush, 3, 1, 620, 17, ((24, 40, 16), (60, 92, 32), (122, 142, 58)), ((222, 84, 40), (226, 64, 108), (236, 170, 52)), .11, .93, .43, 18, 5)
# a darker round bush, a banana clump, reeds, a dry thorn shrub
own(bush, 0, 2, 1000, 14, ((18, 30, 12), (48, 78, 28), (104, 130, 52)), None, 0, .95, .44)
def banana(i, j):
    x0, y0, w, h = cell(i, j); base = y0 + h
    for b, (bx, tall, seed) in enumerate(((.34, .46, 1), (.66, .40, 2), (.50, .56, 3))):
        x, top = x0 + (.5 + (bx - .5) * .8) * w, base - tall * h
        for k in range(18): u = k / 17 - .5; c = mix((92, 88, 46), (150, 146, 84), .5 + .5 * np.cos(u * 5)); d.line([(x + u * 17 * S, base), (x + u * 9 * S, top)], fill=ink(c, 1 - abs(u) * .9), width=int(1.6 * S))
        for k, a in enumerate(R.permutation(np.linspace(.05, np.pi - .05, 9))):
            l = h * U(.34, .45); bend = (1 if a < np.pi / 2 else -1) * -U(.5, 1.1); n = 26; t = np.linspace(0, 1, n); ang = a + bend * t ** 1.2; px = x + np.cumsum(np.cos(ang) * l / n); py = top - np.cumsum(np.sin(ang) * l / n); c = mix(mix((38, 64, 24), (78, 112, 42), U(0, 1)), (140, 154, 74), U(0, .3))
            for s, kk in ((-1, .80), (1, 1.14)):
                m = 1
                while m < n - 1:
                    e = min(n - 1, m + int(U(2, 6))); f = lambda z: np.sin(np.pi * min(1, .10 + .9 * z / n) ** .8) ** .7 * l * .145; d.polygon([(px[m], py[m]), (px[e], py[e]), (px[e] + s * np.sin(ang[e] + .25 * s) * f(e), py[e] + s * np.cos(ang[e] + .25 * s) * f(e) + U(0, 3) * S), (px[m] + s * np.sin(ang[m] + .25 * s) * f(m), py[m] + s * np.cos(ang[m] + .25 * s) * f(m) + U(0, 3) * S)], fill=ink(c, kk * U(.9, 1.08))); m = e
            d.line(list(zip(px, py)), fill=ink((172, 184, 104)), width=int(1.8 * S))
own(banana, 1, 2)
def reeds(i, j):
    x0, y0, w, h = cell(i, j); base = y0 + h - 2 * S
    for k in range(40):
        q = k / 40; x = x0 + w * (.5 + np.clip(R.normal() * .14, -.28, .28)); a = np.pi / 2 - (x - x0 - w / 2) / w * .7 + U(-.05, .05); l = h * U(.68, .95); c = mix((74, 86, 36), (124, 136, 60), U()); px, py, ang = strand(x, base, a, l, 2.0 * S, tuple(v * (.4 + .3 * q) for v in c), tuple(v * (.8 + .2 * q) for v in c), U(-.15, .15))
        for m in range(2, 9): s = 1 if m % 2 else -1; strand(px[m], py[m], ang[m] + s * U(.35, .6), h * U(.13, .24), 2.0 * S, tuple(v * .7 for v in c), mix(c, (176, 180, 96), U(.1, .6)), s * U(.5, 1.2), 7)
        if U() < .35: leaf(px[-2], py[-2], ang[-1], 30 * S, 4.5 * S, mix((170, 150, 110), (206, 190, 156), U()), 0)
own(reeds, 2, 2)
def thorn(i, j):
    x0, y0, w, h = cell(i, j); tips = []
    def grow(x, y, a, l, t, g):
        if g > 6 or l < 5 * S: tips.append((x, y, a)); return
        X, Y = x + np.cos(a) * l, y - np.sin(a) * l; d.line([(x, y), (X, Y)], fill=ink(mix((78, 62, 42), (132, 112, 82), U())), width=max(S, int(t))); tips.append((X, Y, a))
        for _ in range(2 if g else 3): grow(X, Y, a + U(-.62, .62), l * U(.66, .88), t * .68, g + 1)
    for a in np.linspace(.85, 2.3, 6): grow(x0 + w / 2 + U(-8, 8) * S, y0 + h, a, h * .195, 3.8 * S, 0)
    for x, y, a in tips:
        for _ in range(3): X, Y = x + R.normal() * 6 * S, y + R.normal() * 5 * S; leaf(X, Y, U(0, 6.3), U(6, 11) * S, 1.9 * S, mix((86, 92, 42), (168, 160, 88), U()), 0) if x0 + 12 * S < X < x0 + w - 12 * S and y0 + 10 * S < Y < y0 + h - 4 * S else 0
own(thorn, 3, 2)
# crops, strips that repeat from side to side: each thing is drawn twice, once wrapped round
def strip(i, j, draw, n):
    x0, y0, w, h = i * 512 * S, (768 + j * 128) * S, 512 * S, 128 * S; st = R.bit_generator.state
    for k in range(n):
        x = U(0, 1) * w; save = R.bit_generator.state
        for o in (-w, 0, w):
            if -60 * S < x + o < w + 60 * S: R.bit_generator.state = save; draw(x0 + x + o, y0 + h, k / n)
def clipped(i, j, draw, n):
    """Draws one strip on its own sheet, so nothing spills into its neighbour."""
    global im, d; keep, kd = im, d; im = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); strip(i, j, draw, n); box = (i * 512 * S, (768 + j * 128) * S, (i + 1) * 512 * S, (896 + j * 128) * S); part = im.crop(box); im, d = keep, kd; im.paste(part, box[:2])
def rice(x, b, q): c = mix((46, 78, 22), (88, 128, 36), U()); strand(x, b, np.pi / 2 + U(-.26, .26), U(70, 118) * S, 1.5 * S, tuple(v * (.45 + .3 * q) for v in c), mix(c, (186, 200, 92), U(.1, .7)), U(-.8, .8), 7)
def cotton(x, b, q):
    y = b - U(6, 92) * S; c = mix((34, 58, 24), (92, 124, 50), q + U(-.2, .2)); leaf(x, y, U(.2, 2.9), U(11, 17) * S, U(3.4, 5) * S, c, .3)
    if U() < .13 and q > .3:
        for z in range(6): a = z * 1.05 + U(); leaf(x, y, a, 5.5 * S, 2.8 * S, mix((226, 222, 210), (250, 248, 242), U()), 0)
def onion(x, b, q): c = mix((62, 96, 54), (118, 150, 92), U()); strand(x, b, np.pi / 2 + U(-.5, .5), U(36, 66) * S, 1.9 * S, tuple(v * .6 for v in c), mix(c, (176, 196, 140), U(0, .6)), U(-.6, .6), 6)
def mustard(x, b, q):
    l = U(64, 108) * S; c = mix((60, 88, 30), (104, 132, 52), U()); px, py, ang = strand(x, b, np.pi / 2 + U(-.14, .14), l, 1.3 * S, tuple(v * .55 for v in c), c, U(-.3, .3), 6)
    for m in range(1, 5): leaf(px[m], py[m], ang[m] + (1 if m % 2 else -1) * U(.5, 1), U(9, 16) * S, 3.2 * S, mix(c, (132, 154, 70), U()), 0)
    for _ in range(9): X, Y = px[-1] + R.normal() * 5 * S, py[-1] + abs(R.normal()) * 9 * S; leaf(X, Y, U(0, 6.3), 4.6 * S, 2.3 * S, mix((214, 168, 20), (246, 214, 64), U()), 0)
clipped(0, 0, rice, 620); clipped(1, 0, cotton, 900); clipped(0, 1, onion, 420); clipped(1, 1, mustard, 250)
a = np.asarray(im).astype(np.float32); al = a[..., 3:] / 255; rgb = a[..., :3] * al; down = lambda q: q.reshape(H, S, W, S, -1).mean((1, 3)); A = down(al); C = down(rgb) / np.maximum(A, 1e-3)
# colour runs out past the edges, so nothing pale shows round the leaves
known = A[..., 0] > .02; fill = C * known[..., None]; wgt = known.astype(np.float32)[..., None]; f = lambda q, r: np.stack([uniform_filter(q[..., i], 2 * r + 1) for i in range(q.shape[-1])], -1)
for r in (2, 4, 8, 16, 32): a1, w1 = f(fill.astype(np.float32), r), f(wgt, r); add = (wgt[..., 0] <= 0) & (w1[..., 0] > 1e-3); fill[add] = (a1 / np.maximum(w1, 1e-4))[add]; wgt[add] = 1
o = np.concatenate([np.clip(fill, 0, 255), np.clip(A * 255, 0, 255)], -1).astype(np.uint8); Image.fromarray(o, 'RGBA').save(sys.argv[1], quality=86, method=6, exact=True, alpha_quality=88)
bg = Image.new('RGBA', (W, H), (150, 170, 200, 255)); bg.alpha_composite(Image.fromarray(o, 'RGBA')); bg.convert('RGB').save(sys.argv[1].replace('.webp', '_see.png'))
