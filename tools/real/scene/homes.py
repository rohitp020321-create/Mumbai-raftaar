"""Buildings for every other road, in families: python homes.py out_folder [family ...]
   h-flats.bin, h-towers.bin, h-glass.bin, h-stone.bin, h-village.bin: same layout as city.bin. Front faces -x (the road), z runs along the road, y is up, metres, x = 0 is the front.
   Kinds: 0 plaster (painted per copy), 1 picture from fronts.py, 2 plain, 3 window pattern, 5 metal, 15 glass wall, 16 shop sign, 17 roof tiles, 18 stone blocks, 19 corrugated sheet, 20 second paint, 21 coloured light."""
import sys, json, os, struct, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); out = sys.argv[1]
if not os.path.exists(f'{out}/windows.json'): json.dump({'x': [0, 1, 1, 1, 1, 1]}, open(f'{out}/windows.json', 'w'))
import city
from city import B, shade
WIN = json.load(open(f'{out}/fronts.json')); city.WIN = WIN; city.ASP = {k: (q[4], q[5]) for k, q in WIN.items()}
SHOPS = ['kirana', 'chemist', 'mobile', 'cloth', 'sweets', 'chai', 'hardware', 'salon', 'cafe', 'shutb', 'shutg']; W1 = (1, 1, 1); STEEL, DARK, OFF = (.20, .21, .22), (.045, .047, .05), (.80, .78, .72); LAMP = (1, .62, .28)


class H(B):
    """A building on any outline: points in order, the road side facing -x. Each side is a stretch of wall u0..u1."""
    def __init__(s, pts, seed, far=False):
        s.R = np.random.default_rng(seed); s.far = far; s.q = []; s.win = 0; s.P = np.array(list(pts) + [pts[0]], float); d = np.diff(s.P, axis=0); s.l = np.hypot(*d.T); s.U = np.concatenate([[0], np.cumsum(s.l)]); s.len = s.U[-1]; t = d / s.l[:, None]; s.fn = np.stack([-t[:, 1], t[:, 0]], 1); s.vn = np.concatenate([s.fn, s.fn[:1]]); s.hard = [1]; s.E = list(zip(s.U[:-1], s.U[1:])); s.W = np.ptp(s.P[:, 1]); s.D = np.ptp(s.P[:, 0]); s.brick = False; s.up = 0.
    def done(s):
        H.PLAN = [round(float(v), 2) for v in (s.W, s.D, s.up)]
        if s.brick: s.q = [(*q[:5], 1, *q[6:]) if q[4] == 18 else q for q in s.q]   # small red laterite blocks, never painted
        return super().done()
    def pane(s, u0, u1, y0, y1, off, tile, tint=W1, id=None):
        if id is None: s.win += 1; id = s.win % 250 + 1
        s.face(u0, u1, y0, y1, off, tile, tint, 1, id)
    def out(s, u0, u1, y0, y1, o, tile=None, tint=W1, kind=0, back=0., id=None, under=True):
        """A box standing out from the wall, with a picture on its front if wanted."""
        if tile: s.pane(u0, u1, y0, y1, o, tile, tint, id)
        else: s.face(u0, u1, y0, y1, o, tint=tint, kind=kind)
        s.end(u0, y0, y1, back, o, -1, tint, kind); s.end(u1, y0, y1, back, o, 1, tint, kind); s.flat(u0, u1, y1, back, o, 1, tint, kind)
        if under: s.flat(u0, u1, y0, back, o, -1, tint, kind)
    def lid(s, y, rects, tint=(.50, .48, .44), kind=0):
        for x0, x1, z0, z1 in rects: s.quad((x0, y, z0), (x0, y, z1), (x1, y, z1), (x1, y, z0), (0, 1, 0), [(z0 + 40, x0 + 40), (z1 + 40, x0 + 40), (z1 + 40, x1 + 40), (z0 + 40, x1 + 40)], tint, kind)
    def spin(s, x, z, prof, tint, kind=0, n=12, a0=0., a1=2 * np.pi):
        n = max(5, n // 2) if s.far else n; th = np.linspace(a0, a1, n + 1); c = np.stack([np.cos(th), np.sin(th)], 1); run = 0
        for (r0, y0), (r1, y1) in zip(prof[:-1], prof[1:]):
            L = np.hypot(r1 - r0, y1 - y0) or 1; ny, nr = -(r1 - r0) / L, (y1 - y0) / L; R_ = max(r0, r1, .3)
            for i in range(n): a, b = c[i + 1], c[i]; s.quad((x + r0 * a[0], y0, z + r0 * a[1]), (x + r0 * b[0], y0, z + r0 * b[1]), (x + r1 * b[0], y1, z + r1 * b[1]), (x + r1 * a[0], y1, z + r1 * a[1]), [(nr * a[0], ny, nr * a[1]), (nr * b[0], ny, nr * b[1]), (nr * b[0], ny, nr * b[1]), (nr * a[0], ny, nr * a[1])], [(th[i + 1] * R_, run), (th[i] * R_, run), (th[i] * R_, run + L), (th[i + 1] * R_, run + L)], tint, kind)
            run += L
    def slope(s, a, b, c, d, tint, kind=17, thick=.0):
        """One pitch of a roof: a-b along the eave, d-c along the ridge."""
        a, b, c, d = (np.array(p, float) for p in (a, b, c, d)); n = np.cross(b - a, d - a); n = n if np.linalg.norm(n) > 1e-6 else np.cross(b - a, c - a); n /= np.linalg.norm(n); n *= np.sign(n[1]) or 1; e = (b - a) / max(np.linalg.norm(b - a), 1e-6); f = np.cross(n, e); f *= np.sign(f[1]) or 1; uv = lambda p: (float((p - a) @ e) + 20, float((p - a) @ f) + 2); s.quad(a, b, c, d, n, [uv(a), uv(b), uv(c), uv(d)], tint, kind)
        if not s.far: s.quad(a, b, c, d, -n, [uv(a), uv(b), uv(c), uv(d)], (.10, .07, .05), 2)
    def gable(s, x0, x1, z0, z1, y, h, tint, along='z', over=.7, wall=None, kind=17):
        """A pitched roof whose ridge runs along z or x; wall: colour of the triangles at the ends."""
        k = h / (((x1 - x0) if along == 'z' else (z1 - z0)) / 2); dy = over * k
        if along == 'z':
            m = (x0 + x1) / 2; Z0, Z1 = z0 - over, z1 + over; s.slope((x0 - over, y - dy, Z0), (x0 - over, y - dy, Z1), (m, y + h, Z1), (m, y + h, Z0), tint, kind); s.slope((x1 + over, y - dy, Z1), (x1 + over, y - dy, Z0), (m, y + h, Z0), (m, y + h, Z1), tint, kind)
            if wall: [s.quad((x0, y, z), (x1, y, z), (m, y + h, z), (m, y + h, z), (0, 0, g), [(x0 + 30, y), (x1 + 30, y), (m + 30, y + h), (m + 30, y + h)], *wall) for z, g in ((z0, -1), (z1, 1))]
            if not s.far: s.bar((m, y + h + .03, Z0), (m, y + h + .03, Z1), .16, .10, tuple(np.array(tint) * .8))
        else:
            m = (z0 + z1) / 2; X0, X1 = x0 - over, x1 + over; s.slope((X0, y - dy, z0 - over), (X1, y - dy, z0 - over), (X1, y + h, m), (X0, y + h, m), tint, kind); s.slope((X1, y - dy, z1 + over), (X0, y - dy, z1 + over), (X0, y + h, m), (X1, y + h, m), tint, kind)
            if wall: [s.quad((x, y, z0), (x, y, z1), (x, y + h, m), (x, y + h, m), (g, 0, 0), [(z0 + 30, y), (z1 + 30, y), (m + 30, y + h), (m + 30, y + h)], *wall) for x, g in ((x0, -1), (x1, 1))]
            if not s.far: s.bar((X0, y + h + .03, m), (X1, y + h + .03, m), .16, .10, tuple(np.array(tint) * .8))
    def hip(s, x0, x1, z0, z1, y, h, tint, over=.7, kind=17):
        o = over; k = h / (min(x1 - x0, z1 - z0) / 2); y -= o * k; h += o * k; x0, x1, z0, z1 = x0 - o, x1 + o, z0 - o, z1 + o; w = min(x1 - x0, z1 - z0) / 2
        if z1 - z0 >= x1 - x0: a, b = ((x0 + x1) / 2, y + h, z0 + w), ((x0 + x1) / 2, y + h, z1 - w)
        else: a, b = (x0 + w, y + h, (z0 + z1) / 2), (x1 - w, y + h, (z0 + z1) / 2)
        A, B_, C, D = (x0, y, z0), (x0, y, z1), (x1, y, z1), (x1, y, z0)
        if z1 - z0 >= x1 - x0: s.slope(A, B_, b, a, tint, kind); s.slope(C, D, a, b, tint, kind); s.slope(D, A, a, a, tint, kind); s.slope(B_, C, b, b, tint, kind)
        else: s.slope(A, B_, a, a, tint, kind); s.slope(C, D, b, b, tint, kind); s.slope(D, A, a, b, tint, kind); s.slope(B_, C, b, a, tint, kind)
        if not s.far: [s.bar(p, q, .15, .09, tuple(np.array(tint) * .8)) for p, q in ((a, b), (A, a), (D, a if z1 - z0 >= x1 - x0 else b), (B_, b if z1 - z0 >= x1 - x0 else a), (C, b))]
    def bar(s, a, b, w, h, tint, kind=2):
        """A beam between two points."""
        a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d)
        if L < 1e-4: return
        d /= L; u = np.cross(d, (0, 1, 0)); u = np.array([1., 0, 0]) if np.linalg.norm(u) < 1e-3 else u / np.linalg.norm(u); v = np.cross(u, d); u, v = u * w / 2, v * h / 2; c = [-u - v, u - v, u + v, -u + v]
        for i in range(4): p, q = c[i], c[(i + 1) % 4]; n = p + q; n /= np.linalg.norm(n); s.quad(a + p, a + q, b + q, b + p, n, [(0, 0), (w, 0), (w, L), (0, L)], tint, kind)
        if not s.far: [s.quad(*(e + k for k in c), g * d, [(0, 0), (w, 0), (w, h), (0, h)], tint, kind) for e, g in ((a, -1), (b, 1))]
    def post(s, x, z, y0, y1, w, tint, kind=2): s.block(x - w / 2, x + w / 2, y0, y1, z - w / 2, z + w / 2, tint, kind)
    def sign(s, u0, u1, y0, y1, o=.14, lean=.0, firm=False):
        """A shop board; which one is picked for every copy afresh."""
        s.win += 1; (p, n), (q, _) = s.at(u0, o), s.at(u1 - 1e-6, o); t = lean; s.quad((p[0], y0, p[1]), (q[0], y0, q[1]), (q[0] + n[0] * t, y1, q[1] + n[1] * t), (p[0] + n[0] * t, y1, p[1] + n[1] * t), (n[0], 0, n[1]), [(0, 0), (1, 0), (1, 1), (0, 1)], W1, 16, 251 if firm else s.win % 250 + 1)
        if not s.far: s.end(u0, y0, y1, 0, o, -1, DARK, 2); s.end(u1, y0, y1, 0, o, 1, DARK, 2); s.flat(u0, u1, y1, 0, o, 1, DARK, 2)
    def arch(s, u0, u1, y0, y1, pier, deep, back, tint, kind, point=False, rim=OFF, spring=None):
        """An opening with a round or pointed head and a passage behind it; back: pictures for the wall at the back."""
        m = (u0 + u1) / 2; r = (u1 - u0) / 2 - pier; rise = r if not point else r * 1.32; ys = spring or y1 - rise - .55; n = 4 if s.far else 10; R2 = r * 1.5; off = R2 - r; top = lambda x: ys + (np.sqrt(max(0, r * r - x * x)) if not point else np.sqrt(max(0, R2 * R2 - (abs(x) + off) ** 2)))
        s.face(u0, m - r, y0, y1, tint=tint, kind=kind); s.face(m + r, u1, y0, y1, tint=tint, kind=kind); X = np.linspace(-r, r, n + 1); X[n // 2] = 0
        for a, b in zip(X[:-1], X[1:]):
            (p, nn), (q, _) = s.at(m + a), s.at(m + b); c, d = top(a), top(b); s.quad((p[0], c, p[1]), (q[0], d, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1]), (nn[0], 0, nn[1]), [(m + a, c), (m + b, d), (m + b, y1), (m + a, y1)], tint, kind)
            if s.far: continue
            p2, q2 = p - nn * .5, q - nn * .5; t = np.array([q[0] - p[0], d - c, q[1] - p[1]]); g = np.cross(t, (nn[0], 0, nn[1])); g /= np.linalg.norm(g); g *= -np.sign(g[1]) or 1; s.quad((p[0], c, p[1]), (q[0], d, q[1]), (q2[0], d, q2[1]), (p2[0], c, p2[1]), g, [(a, 0), (b, 0), (b, .5), (a, .5)], rim, 2)
            e = lambda x, y, k: (lambda w: (w[0], y, w[1]))(s.at(m + x * k)[0] + nn * .09); cx = lambda x, y: (x * (1 + .30 / r), ys + (y - ys) * (1 + .30 / rise)); (a1, c1), (b1, d1) = cx(a, c), cx(b, d); o = nn * .09
            f = lambda x, y: (s.P[0][0] * 0 + (s.at(m)[0] + np.array([-nn[1], nn[0]]) * -x + o)[0], y, (s.at(m)[0] + np.array([-nn[1], nn[0]]) * -x + o)[1]); s.quad(f(a, c), f(b, d), f(b1, d1), f(a1, c1), (nn[0], 0, nn[1]), [(a, c), (b, d), (b1, d1), (a1, c1)], rim, 2)
        s.end(m - r, y0, ys, -.5, 0, 1, rim, 2); s.end(m + r, y0, ys, -.5, 0, -1, rim, 2); h = 2.7
        if deep: s.flat(u0, u1, y1 - .12, -deep, -.5, -1, (.5, .47, .42)); s.flat(u0, u1, y0 + .04, -deep, 0, 1, (.45, .42, .38)); w = min(3.4, u1 - u0 - .2); s.face(u0, u1, y0 + h, y1, -deep, tint=(.7, .66, .6)); s.face(u0, m - w / 2, y0, y0 + h, -deep, tint=(.7, .66, .6)); s.face(m + w / 2, u1, y0, y0 + h, -deep, tint=(.7, .66, .6)); s.pane(m - w / 2, m + w / 2, y0, y0 + h, -deep, back, W1, 251); s.win += 1; (p, nn), (q, _) = s.at(m - w / 2, -deep + .1), s.at(m + w / 2, -deep + .1); s.quad((p[0], y0 + h + .05, p[1]), (q[0], y0 + h + .05, q[1]), (q[0], y0 + h + .75, q[1]), (p[0], y0 + h + .75, p[1]), (nn[0], 0, nn[1]), [(0, 0), (1, 0), (1, 1), (0, 1)], W1, 16, s.win % 250 + 1)
        else: s.pane(m - r, m + r, y0, ys + rise, -.5, back, W1)
    def rooftop(s, y, rects, n=3, head=True):
        """Parapet, water tanks, stair head, aerials."""
        s.up = y
        s.face(0, s.len, y, y + 1.0); s.band(0, s.len, y + .95, .12, .08, W1, ends=False, back=-.2, kind=20)
        if not s.far:
            k = len(s.q); s.face(0, s.len, y + .05, y + .95, -.2, tint=(.72, .70, .66)); [q[1].__imul__(-1) for q in s.q[k:]]
        s.lid(y + .05, rects); x0, x1, z0, z1 = max(rects, key=lambda q: (q[1] - q[0]) * (q[3] - q[2])); R = s.R
        if head: a, b = x0 + (x1 - x0) * .55, (z0 + z1) / 2 + R.uniform(-1, 1); s.block(a, a + 3.6, y, y + 2.8, b - 1.7, b + 1.7, (.92, .9, .86)); s.block(a - .3, a + 3.9, y + 2.8, y + 2.95, b - 2, b + 2, (.8, .78, .74), bottom=True)
        for _ in range(1 if s.far else n):
            a, b = R.uniform(x0 + 1.5, x1 - 1.5), R.uniform(z0 + 1.5, z1 - 1.5); c = (.02, .02, .022) if R.random() < .7 else (.04, .14, .36); s.block(a - .8, a + .8, y, y + .55, b - .8, b + .8, (.55, .52, .48)); s.spin(a, b, [(.78, y + .55), (.80, y + .9), (.78, y + 1.25), (.80, y + 1.6), (.70, y + 1.85), (.28, y + 2.0), (.28, y + 2.1), (.0, y + 2.12)], c, 2, 12)
        if not s.far:
            for _ in range(3): a, b = R.uniform(x0 + .4, x0 + 3), R.uniform(z0 + 1, z1 - 1); s.bar((a, y, b), (a, y + 2.2, b), .04, .04, STEEL, 5); s.spin(a, b, [(.34, y + 1.6), (.16, y + 1.46), (.02, y + 1.42)], (.62, .62, .60), 2, 8)


def plan_u(s, e, letters, wt):
    a, b = s.E[e]; w = np.array([wt[c] for c in letters]); g = a + (b - a) * np.concatenate([[0], np.cumsum(w) / w.sum()]); return list(zip(letters, g[:-1], g[1:]))
WT = dict(g=1., b=1.15, e=1.25, v=.5, s=.8, w=.95, x=.4)


def bayof(s, c, a, z, y, fh, f, R):
    """One bay of a block of flats. g barred window, b balcony, e closed-in balcony, v vent and pipes, s stairs, w plain window, x blank."""
    m = (a + z) / 2; w = z - a
    if c == 'g':
        t = ['grill1', 'grill2', 'grill3', 'grill4'][int(R.integers(4))] if w > 2.6 else ['grill3', 'grill4'][int(R.integers(2))]; tw, th = city.ASP[t]; s.face(a, z, y, y + fh); y0 = y + .85
        if s.far: s.pane(m - tw / 2, m + tw / 2, y0, y0 + th, .02, t)
        else: s.pane(m - tw / 2, m + tw / 2, y0, y0 + th, .32, t); [s.end(u, y0, y0 + th, 0, .32, g, (.30, .30, .29), 2) for u, g in ((m - tw / 2, -1), (m + tw / 2, 1))]; s.flat(m - tw / 2, m + tw / 2, y0, 0, .32, -1, (.22, .22, .22), 2); s.band(m - tw / 2 - .15, m + tw / 2 + .15, y0 + th + .08, .09, .62, W1, kind=20)
    elif c == 'w': s.bay(a, z, y, y + fh, 'plain1' if w > 2.4 else 'plain2', .9, W1, depth=.18, chajja=.55)
    elif c == 'v': s.bay(a, z, y, y + fh, 'vent', 1.5, W1, depth=.1)
    elif c == 's': s.bay(a, z, y, y + fh, 'plain2', .2 if f % 2 else 1.5, W1, depth=.12)
    elif c == 'x': s.face(a, z, y, y + fh)
    elif c == 'e': s.face(a, z, y, y + fh) if s.far else s.face(a, z, y + 2.3, y + fh); s.out(a + .12, z - .12, y - .1, y + 2.35, 1.05, ['shutin1', 'shutin2'][int(R.integers(2))]); s.band(a, z, y + 2.35, .12, 1.25, W1, kind=20)
    elif c == 'b':
        s.bay(a, z, y, y + fh, ['patio1', 'patio2'][int(R.integers(2))], .05, W1, depth=.15); s.balcony(a + .1, z - .1, y, 1.15, .95, W1, 'solid' if f % 3 else 'rail')
    if c in 'gw' and w > 2.4 and R.random() < .5:
        q = a + .55 if R.random() < .5 else z - .55
        if s.far: s.pane(q - .47, q + .47, y + .12, y + .76, .03, 'ac')
        else: s.out(q - .47, q + .47, y + .10, y + .76, .36, 'ac', (.62, .60, .56), 2, id=0)


def shopfront(s, u0, u1, y1, o, R, n=None, lean=.10):
    """A row of small shops under one slab, standing o metres in front of the wall."""
    n = n or max(1, int(round((u1 - u0) / 3.6))); g = np.linspace(u0, u1, n + 1); T = (.80, .78, .74)
    for a, b in zip(g[:-1], g[1:]):
        w = min(3.4, b - a - .24); m = (a + b) / 2; t = SHOPS[int(R.integers(len(SHOPS)))]; s.pane(m - w / 2, m + w / 2, 0, 2.7, o - (.0 if s.far else .22), t, W1, 251 + int(R.integers(4))); s.face(a, m - w / 2, 0, 2.7, o, tint=T); s.face(m + w / 2, b, 0, 2.7, o, tint=T); s.face(a, b, 2.7, y1, o, tint=T)
        if not s.far: s.end(m - w / 2, 0, 2.7, o - .22, o, 1, T); s.end(m + w / 2, 0, 2.7, o - .22, o, -1, T); s.flat(m - w / 2, m + w / 2, 2.7, o - .22, o, -1, T)
        s.sign(a + .08, b - .08, 2.72, 3.55, o + .14, lean)
        if not s.far and R.random() < .55:  # a striped or sheet awning
            c = [(.50, .05, .04), (.05, .20, .48), (.06, .30, .16), (.62, .38, .05), (.55, .54, .50)][int(R.integers(5))]; (p, nn), (q, _) = s.at(a + .05, o), s.at(b - .05, o); e = R.uniform(1.0, 1.5); P = [(p[0] + nn[0] * .05, 2.68, p[1] + nn[1] * .05), (q[0] + nn[0] * .05, 2.68, q[1] + nn[1] * .05), (q[0] + nn[0] * e, 2.28, q[1] + nn[1] * e), (p[0] + nn[0] * e, 2.28, p[1] + nn[1] * e)]; s.quad(*P, (nn[0] * .3, .95, nn[1] * .3), [(0, 0), (3, 0), (3, 1), (0, 1)], c, 19); s.quad(*P, (-nn[0] * .3, -.95, -nn[1] * .3), [(0, 0), (3, 0), (3, 1), (0, 1)], tuple(np.array(c) * .5), 2); s.quad(P[3], P[2], (P[2][0], 2.08, P[2][2]), (P[3][0], 2.08, P[3][2]), (nn[0], 0, nn[1]), [(0, 0), (3, 0), (3, .2), (0, .2)], c, 2)
    if not s.far: s.flat(u0, u1, .15, 0, o + .9, 1, (.55, .52, .48)); s.face(u0, u1, 0, .15, o + .9, tint=(.5, .48, .45))


def flats(seed, W, D, floors, plans, far, wing=.9, gf=3.9, fh=3.1, cover=None, split=(.36, .28, .36), base='shops', stripes=False):
    a, b = -W / 2 + W * split[0], W / 2 - W * split[2]; pts = [(D, -W / 2), (0, -W / 2), (0, a), (wing, a), (wing, b), (0, b), (0, W / 2), (D, W / 2)] if wing else [(D, -W / 2), (0, -W / 2), (0, a), (0, b), (0, W / 2), (D, W / 2)]; s = H(pts, seed, far); R = np.random.default_rng(seed + 50); H_ = gf + floors * fh; A, C, E_ = (1, 3, 5) if wing else (1, 2, 3); L, N = len(s.E), 0
    for e, p in ((0, 'gvg' if D < 13 else 'gvwg'), (A, plans[0]), (C, plans[1]), (E_, plans[2]), (E_ + 1, 'gwvg'[::-1] if D > 13 else 'gvg')):
        for c, u, v in plan_u(s, e, p, WT):
            for f in range(floors): bayof(s, c, u, v, gf + f * fh, fh, f, R)
            if c == 'v' and not far: [s.tube(*(s.at(u + q, .07)[0]), .2, H_, .055, k, 5) for q, k in ((.12, (.34, .33, .31)), (.3, (.30, .20, .14)))]
    if wing: [s.face(*s.E[e], gf, H_) for e in (2, 4)]
    u0, u1 = s.E[-1]; s.face(u0, u1, gf, H_, kind=3, id=1); s.face(u0, u1, 0, gf); s.face(*s.E[0], 0, gf, tint=(.9, .88, .84)); s.face(*s.E[E_ + 1], 0, gf, tint=(.9, .88, .84))
    for f in range(1, floors): s.band(0, s.E[-1][0], gf + f * fh - .1, .13, .07, W1, ends=False, under=False, kind=20)
    if stripes: [s.band(u - .18, u + .18, gf, floors * fh, .10, W1, under=False, kind=20) for u in (s.E[A][0] + .2, s.E[A][1] - .2, s.E[E_][0] + .2, s.E[E_][1] - .2)]
    if base == 'shops':
        g = H([(max(wing, .5), -W / 2), (0, -W / 2), (0, W / 2), (max(wing, .5), W / 2)], seed, far); g.R = R; g.win = 100; shopfront(g, *g.E[1], gf - .1, .55, R); g.end(g.E[1][0], 0, gf - .1, 0, .55, -1); g.end(g.E[1][1], 0, gf - .1, 0, .55, 1); g.flat(*g.E[1], gf - .1, -wing, 1.35, 1, (.72, .70, .66)); g.band(*g.E[1], gf - .26, .18, 1.35, W1, kind=20); s.q += g.q
    elif base == 'stilt':
        for z in np.linspace(-W / 2 + .4, W / 2 - .4, int(W / 3.6) + 1): s.post(.4, z, 0, gf, .5, (.66, .64, .6), 0); s.post(D * .5, z, 0, gf, .5, (.66, .64, .6), 0)
        s.lid(gf, [(0, D, -W / 2, W / 2)]); s.quad((0, gf, -W / 2), (0, gf, W / 2), (D, gf, W / 2), (D, gf, -W / 2), (0, -1, 0), [(0, 0), (W, 0), (W, D), (0, D)], (.5, .48, .45)); s.block(D * .55, D * .75, 0, gf, -2, 2, (.8, .78, .74))
    s.rooftop(H_, [(wing, D, -W / 2, W / 2), (0, wing, -W / 2, a), (0, wing, b, W / 2)] if wing else [(0, D, -W / 2, W / 2)])
    if cover:  # sheet roof over the terrace, against the monsoon
        y = H_ + 2.5; [s.post(x, z, H_, y + (.5 if 2 < x < D - 2 else 0), .1, STEEL, 5) for x in (.3, D / 2, D - .3) for z in np.linspace(-W / 2 + .3, W / 2 - .3, 4)] if not far else 0; s.gable(.0, D, -W / 2, W / 2, y, 1.1, cover, 'z', .5, None, 19)
    return s.done()


def tower(seed, W, D, floors, far, pod=3, pat=0, notch=1.8, plans=('wbbw', 'wvw', 'wbw'), crown='frame', fh=3.15, low=7, sheet=(1, 1, 1)):
    """Tall flats: real windows and balconies near the ground, a pattern higher up with every balcony standing out."""
    if far == 2:
        s = H([(D, -W / 2), (0, -W / 2), (0, W / 2), (D, W / 2)], seed, True); gf = 4.6 + pod * 3.0; top = gf + floors * fh
        for u0, u1 in s.E: k = max(1, round((u1 - u0) / 3.2)); (p, n), (q, _) = s.at(u0), s.at(u1 - 1e-6); s.quad((p[0], 0, p[1]), (q[0], 0, q[1]), (q[0], top, q[1]), (p[0], top, p[1]), (n[0], 0, n[1]), [(0, 0), (k * 3.2, 0), (k * 3.2, round(top / 3.2) * 3.2), (0, round(top / 3.2) * 3.2)], sheet, 3, pat)
        s.up = top; s.lid(top, [(0, D, -W / 2, W / 2)]); s.block(D * .3, D * .7, top, top + (6 if crown != 'none' else 3), -W * .25, W * .25, W1); return s.done()
    z1 = W * .22; pts = [(D, -W / 2), (0, -W / 2), (0, -z1), (notch, -z1), (notch, z1), (0, z1), (0, W / 2), (D, W / 2), (D, z1), (D - notch, z1), (D - notch, -z1), (D, -z1)]; s = H(pts, seed, far); R = np.random.default_rng(seed + 9); gf = 4.6; y0 = gf + pod * 3.0; top = y0 + floors * fh; low = 0 if far else min(low, floors)
    ed = [(0, plans[2]), (1, plans[0][:2]), (3, plans[1]), (5, plans[0][2:]), (6, plans[2]), (7, 'wb'), (9, 'wvw'), (11, 'bw')]
    for e, p in ed:
        u0, u1 = s.E[e]; yy = y0 + low * fh
        for c, u, v in plan_u(s, e, p, WT):
            for f in range(low): bayof(s, 'g' if c == 'w' and pat == 1 else c, u, v, y0 + f * fh, fh, f, R) if c != 'b' else (s.bay(u, v, y0 + f * fh, y0 + (f + 1) * fh, ['patio1', 'patio2'][f % 2], .05, W1, depth=.12))
            k = 'wall'
            if c == 'b' and e < 7 or c == 'b' and far is False:
                for f in range(floors):
                    y = y0 + f * fh; s.band(u + .05, v - .05, y - .12, .16, 1.35, OFF, kind=2, under=True)
                    if not far or f % 2 == 0: s.face(u + .05, v - .05, y + .04, y + 1.05, 1.32, tint=(.16, .22, .24), kind=15 if not far else 2, id=3); not far and (s.end(u + .05, y + .04, y + 1.05, 0, 1.32, -1, (.16, .22, .24), 2), s.end(v - .05, y + .04, y + 1.05, 0, 1.32, 1, (.16, .22, .24), 2), s.band(u + .05, v - .05, y + 1.05, .05, 1.36, STEEL, kind=5))
        k = max(1, round((u1 - u0) / 3.2)); (p, n), (q, _) = s.at(u0), s.at(u1 - 1e-6); U0 = [0, 3.2, 6.4, 9.6][int(R.integers(4))]; s.quad((p[0], yy, p[1]), (q[0], yy, q[1]), (q[0], top, q[1]), (p[0], top, p[1]), (n[0], 0, n[1]), [(U0, low * 3.2), (U0 + k * 3.2, low * 3.2), (U0 + k * 3.2, floors * 3.2), (U0, floors * 3.2)], sheet, 3, pat)
    for e in (2, 4, 8, 10): s.face(*s.E[e], y0, top, tint=W1)
    # fins that run the whole height, floors marked by slabs
    for e in (1, 5): [s.band(u - .22, u + .22, y0, top - y0 + 1.6, .30, W1, under=False, kind=20) for u in s.E[e]]
    if not far: [s.band(0, s.len, y0 + f * fh - .1, .12, .07, W1, ends=False, under=False) for f in range(0, floors, 1)]
    else: s.band(0, s.len, y0 - .3, .5, .3, W1, ends=False)
    # parking floors behind louvres, a lit lobby, shops or a wall at the road
    g = H([(D + 1, -W / 2 - 2), (-2.5, -W / 2 - 2), (-2.5, W / 2 + 2), (D + 1, W / 2 + 2)], seed, far); g.win = 60
    for e in range(4):
        u0, u1 = g.E[e]; k = max(1, round((u1 - u0) / 6.4)); q = np.linspace(u0, u1, k + 1)
        for a, b in zip(q[:-1], q[1:]):
            for f in range(pod): yb = gf + f * 3.0; g.pane(a + .3, b - .3, yb + .5, yb + 2.6, -.06 if not far else .01, 'towlouv', W1, 0); [g.face(*v) for v in ((a, b, yb, yb + .5), (a, b, yb + 2.6, yb + 3.0), (a, a + .3, yb + .5, yb + 2.6), (b - .3, b, yb + .5, yb + 2.6))]
        if e != 1: g.face(u0, u1, 0, gf, tint=(.86, .84, .8))
    u0, u1 = g.E[1]; m = (u0 + u1) / 2; w = 4.2; g.pane(m - w / 2, m + w / 2, 0, 3.3, -.3 if not far else 0, 'lobby', W1, 252); g.face(m - w / 2, m + w / 2, 3.3, gf); not far and (g.end(m - w / 2, 0, 3.3, -.3, 0, 1, OFF, 2), g.end(m + w / 2, 0, 3.3, -.3, 0, -1, OFF, 2)); g.band(m - w / 2 - 1, m + w / 2 + 1, 3.4, .22, 2.6, OFF, kind=2)
    for a, b in ((u0, m - w / 2), (m + w / 2, u1)): shopfront(g, a, b, gf, .02, R, lean=0) if R.random() < .55 or far else [g.face(a, b, 0, gf, tint=(.86, .84, .8)), g.band(a, b, 2.7, .1, .06, W1, kind=20)]
    Y = gf + pod * 3.0; g.lid(Y, [(-2.5, D + 1, -W / 2 - 2, W / 2 + 2)], (.34, .40, .24)); g.face(0, g.len, Y, Y + 1.1); g.band(0, g.len, Y + 1.05, .1, .08, W1, ends=False, kind=20); s.q += g.q
    rects = [(notch, D - notch, -W / 2, W / 2), (0, notch, -W / 2, -z1), (0, notch, z1, W / 2), (D - notch, D, -W / 2, -z1), (D - notch, D, z1, W / 2)]; s.rooftop(top, rects, 2); cx = D / 2
    if crown == 'frame':
        for z in np.linspace(-W / 2 + .4, W / 2 - .4, 7): s.post(.4, z, top + 1, top + 6, .45, OFF); s.post(D - .4, z, top + 1, top + 6, .45, OFF); s.bar((.0, top + 6, z), (D, top + 6, z), .4, .5, OFF)
        [s.bar((x, top + 6.2, -W / 2), (x, top + 6.2, W / 2), .5, .5, OFF) for x in (.4, D - .4)]
    elif crown == 'step': s.block(D * .2, D * .8, top, top + 6.5, -W * .30, W * .30, W1); s.block(D * .3, D * .7, top + 6.5, top + 10, -W * .18, W * .18, W1, 20); s.bar((cx, top + 10, 0), (cx, top + 19, 0), .16, .16, STEEL, 5); s.block(cx - .3, cx + .3, top + 19, top + 19.5, -.3, .3, (1, .05, .03), 4)
    elif crown == 'sail': [s.quad((x, top, -W * .34), (x, top, W * .34), (x, top + 9, W * .30), (x, top + 4, -W * .34), (g, 0, 0), [(0, 0), (20, 0), (20, 9), (0, 4)], W1, 20) for x, g in ((D * .30, -1), (D * .36, 1))]; s.block(D * .4, D * .7, top, top + 4.5, -W * .2, W * .2, W1)
    else: s.block(D * .3, D * .7, top, top + 4.2, -W * .2, W * .2, W1)
    return s.done()


def glass(seed, pts, floors, far, style=0, crown='plain', fh=3.6, fins=0, lob=6.4, roofs=None, sign=True, slant=0., neon='up'):
    """Offices behind a wall of glass."""
    s = H(pts, seed, far); R = np.random.default_rng(seed); top = s.up = lob + floors * fh; n = len(s.E); D, W = s.D, s.W; cv = np.array(pts); cen = cv.mean(0)
    for e in range(n):
        u0, u1 = s.E[e]; (p, nn), (q, _) = s.at(u0), s.at(u1 - 1e-6); lift = lambda w: top + slant * (w[1] + W / 2) / W; s.quad((p[0], lob, p[1]), (q[0], lob, q[1]), (q[0], lift(q), q[1]), (p[0], lift(p), p[1]), (nn[0], 0, nn[1]), [(u0, 0), (u1, 0), (u1, lift(q) - lob), (u0, lift(p) - lob)], W1, 15, style)
        if fins and not far and u1 - u0 > 4:
            for u in np.arange(u0 + fins / 2, u1, fins): s.end(u, lob, lift(s.at(u)[0]), 0, .45, 1, (.45, .46, .47), 5); s.end(u, lob, lift(s.at(u)[0]), 0, .45, -1, (.45, .46, .47), 5)
    s.band(0, s.len, lob - .5, .8, .35, (.30, .31, .32), ends=False, kind=5)
    # the lobby stands back behind columns
    k = H([tuple(cen + (p - cen) * .90) for p in cv], seed, far); u0, u1 = max(k.E, key=lambda q: -abs(k.at((q[0] + q[1]) / 2)[1][0] + 1) + (q[1] - q[0]) * .01)
    for a, b in k.E:
        m = max(1, int((b - a) // 4.4)); g = np.linspace(a, b, m + 1)
        for c, d in zip(g[:-1], g[1:]):
            if b - a > 3: w = min(4.2, d - c - .1); q = (c + d) / 2; k.pane(q - w / 2, q + w / 2, 0, 3.3, 0, 'lobby', W1, 252); k.face(c, q - w / 2, 0, 3.3, tint=DARK, kind=2); k.face(q + w / 2, d, 0, 3.3, tint=DARK, kind=2); k.face(c, d, 3.3, lob, tint=W1, kind=15, id=style)
            else: k.face(c, d, 0, lob, tint=(.12, .12, .13), kind=2)
    s.q += k.q
    for a, b in s.E:
        for u in np.linspace(a + .4, b - .4, max(2, int((b - a) / 6) + 1)) if b - a > 5 else ():
            p, _ = s.at(u, -.5); s.spin(p[0], p[1], [(.38, 0), (.38, lob - .4)], (.52, .52, .52), 5, 12)
    if not far: L = s.len; s.flat(0, L, lob - .5, -2.4, 0, -1, (.42, .42, .42), 2)
    if slant: q = [(x, top + slant * (z + W / 2) / W, z) for x, z in ((0, -W / 2), (0, W / 2), (D, W / 2), (D, -W / 2))]; s.quad(*q, (0, 1, 0), [(0, 0), (W, 0), (W, D), (0, D)], (.3, .31, .32), 5)
    else:
        for i in range(1, len(pts) - 1): a, b, c = cv[0], cv[i], cv[i + 1]; s.quad((a[0], top, a[1]), (b[0], top, b[1]), (c[0], top, c[1]), (c[0], top, c[1]), (0, 1, 0), [(0, 0)] * 4, (.34, .33, .31))
        s.face(0, s.len, top, top + 1.4, tint=(.3, .31, .33), kind=5); s.block(D * .3, D * .7, top, top + 3.8, -W * .22, W * .22, (.5, .5, .5), 2); not far and [s.block(x, x + 2, top, top + 1.6, z, z + 3, (.62, .62, .6), 2) for x, z in ((D * .15, -W * .3), (D * .75, W * .1), (D * .15, W * .15))]
    if crown == 'screen':
        for e in range(n): u0, u1 = s.E[e]; [s.band(u0, u1, top + 1.6 + i * .9, .28, .1, (.55, .56, .57), ends=False, kind=5) for i in range(5 if not far else 2)]
        [s.post(p[0], p[1], top, top + 6.2, .3, STEEL, 5) for p in cv]
    if crown == 'mast': s.bar((D / 2, top, 0), (D / 2, top + 22, 0), .35, .35, STEEL, 5); s.block(D / 2 - .4, D / 2 + .4, top + 22, top + 22.6, -.4, .4, (1, .05, .03), 4); s.block(D * .25, D * .75, top, top + 6, -W * .3, W * .3, W1, 15)
    # lines of coloured light along some edges, see kind 21
    for q0, q1 in ({0: [], 1: [], 2: []} if not neon else {'up': [((p[0], lob, p[1]), (p[0], lift(p), p[1])) for p in cv if p[0] < D * .5], 'rim': [((*cv[i][:1], lift(cv[i]) + .2, cv[i][1]), (*cv[(i + 1) % n][:1], lift(cv[(i + 1) % n]) + .2, cv[(i + 1) % n][1])) for i in range(n)], 'belt': [((cv[i][0], y, cv[i][1]), (cv[(i + 1) % n][0], y, cv[(i + 1) % n][1])) for y in np.linspace(lob, top, 4)[1:] for i in range(n)]}[neon]) or (): s.bar(q0, q1, .34, .34, W1, 21)
    if sign: a, b = s.E[max(range(n), key=lambda e: -s.fn[e][0] * s.l[e])]; m = (a + b) / 2; w = min(9, (b - a) * .7); s.sign(m - w / 2, m + w / 2, top - 2.6, top - .4, .3, firm=True)
    return s.done()


def stone(seed, W, D, floors, bays, far, wins, point=False, corner=None, centre=None, roof='flat', gf=4.9, fh=3.95, trim=OFF, arcade=True):
    """The old stone fronts of Fort: an arcade, storeys of arched windows, a deep cornice, corners with turrets and domes."""
    s = H([(D, -W / 2), (0, -W / 2), (0, W / 2), (D, W / 2)], seed, far); R = np.random.default_rng(seed); top = s.up = gf + floors * fh; K = 18; T = W1; (u0, u1) = s.E[1]; g = np.linspace(u0, u1, bays + 1); P = (.62, .5, .34)
    for i, (a, b) in enumerate(zip(g[:-1], g[1:])):
        if arcade: s.arch(a, b, 0, gf, .42, 3.0, SHOPS[int(R.integers(len(SHOPS)))], T, K, point, trim)
        else: shopfront(s, a, b, gf, .0, R, 1, 0)
        for f in range(floors):
            y = gf + f * fh; t = wins[f % len(wins)]; s.bay(a, b, y, y + fh, t, .62 if t[0] == 's' else .42, T, depth=.05)
            for q in s.q[-(8 if not far else 5):]: pass
    # the wall around each window is stone: repaint the plaster those bays were given
    s.q = [(*q[:4], K, *q[5:]) if q[4] == 0 and q[3] == T else q for q in s.q]
    for e in (0, 2):
        a, b = s.E[e]; n = max(2, int((b - a) / 3.6)); h = np.linspace(a, b, n + 1); s.face(a, b, -1, gf, tint=T, kind=K)
        for c, d in zip(h[:-1], h[1:]):
            for f in range(floors): k = len(s.q); s.bay(c, d, gf + f * fh, gf + (f + 1) * fh, 'sash1' if (f + int(c)) % 2 else 'sash2', .62, T, depth=.05); s.q[k:] = [(*q[:4], K, *q[5:]) if q[4] == 0 else q for q in s.q[k:]]
    s.face(*s.E[3], 0, top, tint=(.6, .58, .55)); L = s.E[2][1]
    for f in range(floors + 1): s.band(0, L, gf + f * fh - .26, .26, .20, trim, ends=False, kind=2); not far and s.band(0, L, gf + f * fh - .36, .10, .10, trim, ends=False, under=True, kind=2)
    if not far:
        for u in g: q = np.clip(u, u0 + .2, u1 - .2); s.band(q - .2, q + .2, gf, top - gf - .3, .13, trim if bays < 7 else T, under=False, kind=2 if bays < 7 else K); s.band(q - .28, q + .28, top - .75, .4, .26, trim, kind=2)
    # cornice with its row of small blocks, balustrade above
    s.band(0, L, top, .22, .55, trim, ends=False, kind=2); s.band(0, L, top + .22, .2, .78, trim, ends=False, kind=2)
    if not far:
        for u in np.arange(u0 + .2, u1, .62): s.band(u - .11, u + .11, top - .28, .28, .46, trim, kind=2)
        for u in np.arange(u0 + .15, u1, .36): p, _ = s.at(u, .12); s.spin(p[0], p[1], [(.06, top + .42), (.10, top + .62), (.05, top + .85), (.07, top + 1.05)], trim, 2, 6)
        for u in g: q = np.clip(u, u0 + .3, u1 - .3); s.band(q - .26, q + .26, top + .42, .95, .32, trim, kind=2, back=-.2)
        s.face(0, u0, top + .42, top + 1.2, .1, tint=T, kind=K); s.face(u1, L, top + .42, top + 1.2, .1, tint=T, kind=K); s.band(u0, u1, top + 1.05, .16, .26, trim, kind=2, back=-.05)
    else: s.face(0, L, top + .4, top + 1.2, .1, tint=trim, kind=2)
    R_ = (.36, .115, .062)
    if roof == 'flat': s.lid(top + .3, [(0, D, -W / 2, W / 2)]); s.tanks(top + .3, 1 if far else 2); s.block(D * .5, D * .5 + 4, top, top + 3, -2, 2, (.8, .74, .62))
    else: s.hip(1.2, D - .4, -W / 2 + .8, W / 2 - .8, top + .5, 3.9, R_, .5)
    if centre == 'gable':
        m = (g[bays // 2] + g[bays // 2 + 1]) / 2 if bays % 2 else g[bays // 2]; z = s.at(m)[0][1]; w = W / bays * (1.05 if bays % 2 else 1.1); s.block(-.12, 1.2, top, top + 1.6, z - w / 2, z + w / 2, T, K); s.quad((-.12, top + 1.6, z - w / 2), (-.12, top + 1.6, z + w / 2), (-.12, top + 1.6 + w * .62, z), (-.12, top + 1.6 + w * .62, z), (-1, 0, 0), [(0, 0), (w, 0), (w / 2, w * .6), (w / 2, w * .6)], T, K); s.gable(-.1, 5, z - w / 2, z + w / 2, top + 1.6, w * .62, R_, 'x', .35); s.spin(-.16, z, [(.0, top + 2.4)], trim) if 0 else 0
        for a_, b_ in (((-.2, top + 1.6, z - w / 2 - .2), (-.2, top + 1.75 + w * .62, z)), ((-.2, top + 1.6, z + w / 2 + .2), (-.2, top + 1.75 + w * .62, z))): s.bar(a_, b_, .34, .3, trim)
        s.spin(-.05, z, [(.16, top + 1.7 + w * .62), (.24, top + 2.0 + w * .62), (.05, top + 2.5 + w * .62), (.0, top + 3.2 + w * .62)], trim, 2, 8)
    for side in {'left': (-1,), 'right': (1,), 'both': (-1, 1)}.get(corner, ()):
        x, z = 1.3, side * (W / 2 - 1.1); r = 2.35; Y = top + 3.6; n = 8; s.spin(x, z, [(r * .55, gf - .9), (r * .9, gf - .3), (r, gf), (r, Y)], T, K, 8 if not far else 12); a = (np.arange(8) + .5) / 8 * 2 * np.pi
        for f in range(floors + (1 if not far else 0)):
            for q in a:
                n_ = np.array([np.cos(q), np.sin(q)])
                if n_[0] > .5 or n_[1] * side < -.75 and f < floors: continue
                y = gf + f * fh + .7 if f < floors else top + .9; h_ = 2.5 if f < floors else 2.1; w_ = 1.5 if f < floors else 1.26; c0 = np.array([x, z]) + n_ * (r * np.cos(np.pi / 8) + .05); t_ = np.array([-n_[1], n_[0]]) * w_ / 2; s.win += 1; X_, Y_, w2, h2 = WIN['sash1' if f % 2 else 'sash2'][:4]; s.quad((c0[0] - t_[0], y, c0[1] - t_[1]), (c0[0] + t_[0], y, c0[1] + t_[1]), (c0[0] + t_[0], y + h_, c0[1] + t_[1]), (c0[0] - t_[0], y + h_, c0[1] - t_[1]), (n_[0], 0, n_[1]), [(X_, Y_ - h2), (X_ + w2, Y_ - h2), (X_ + w2, Y_), (X_, Y_)], T, 1, s.win % 250 + 1)
        for f in range(floors + 1): yy = gf + f * fh; s.spin(x, z, [(r, yy - .3), (r + .22, yy - .2), (r + .22, yy), (r, yy + .02)], trim, 2, 8)
        s.spin(x, z, [(r, Y - .5), (r + .5, Y - .1), (r + .5, Y + .15), (r * .96, Y + .2), (r * .96, Y + .7), (r * 1.02, Y + 1.1), (r * .94, Y + 2.0), (r * .72, Y + 2.9), (r * .40, Y + 3.6), (.12, Y + 4.0), (.16, Y + 4.4), (.04, Y + 4.8), (.02, Y + 6.2)], [(.36, .115, .062), (.50, .48, .44), (.13, .25, .22)][seed % 3], 2, 16)
    return s.done()


TILE = (.40, .125, .065)
def house(seed, W, D, far, two=False, ver=True, hipped=False, mud=(.36, .15, .09)):
    s = H([(D, -W / 2), (0, -W / 2), (0, W / 2), (D, W / 2)], seed, far); s.brick = True; h = s.up = 3.1 * (2 if two else 1) + .5; s.block(-.25 - 2.2 * ver, D + .2, -1.2, .5, -W / 2 - .25, W / 2 + .25, mud, 18); u0, u1 = s.E[1]
    for f in range(2 if two else 1):
        y = .5 + f * 3.1; n = 3 if W < 11 else 4; g = np.linspace(u0, u1, n + 1)
        for i, (a, b) in enumerate(zip(g[:-1], g[1:])): door = i == n // 2 and f == 0; t = ('vdoor1' if seed % 2 else 'vdoor2') if door else 'vwin1' if seed % 2 else 'vwin2'; s.bay(a, b, y, y + 3.1, t, .02 if door else .95, W1, depth=.12)
        for e in (0, 2): a, b = s.E[e]; g = np.linspace(a, b, 3); [s.bay(c, d, y, y + 3.1, 'vwin2' if seed % 2 else 'vwin1', .95, W1, depth=.12) for c, d in zip(g[:-1], g[1:])]
        s.face(*s.E[3], y, y + 3.1)
    s.face(0, s.len, .5, 1.25, .02, tint=mud, kind=2) if not far else 0
    (s.hip(0, D, -W / 2, W / 2, h, min(D, W) * .30, TILE, .9) if hipped else s.gable(0, D, -W / 2, W / 2, h, D * .30, TILE, 'z', .9, (W1, 0)))
    if ver:  # the verandah: posts, a lean-to roof, a low seat, a tulsi pot
        y1, y0 = 3.15, 2.45; s.slope((-2.9, y0, -W / 2 - .5), (-2.9, y0, W / 2 + .5), (.05, y1 + .2, W / 2 + .5), (.05, y1 + .2, -W / 2 - .5), TILE); n = 4 if W < 11 else 5
        for z in np.linspace(-W / 2, W / 2, n): s.post(-2.3, z, .5, 2.6, .17, (.16, .075, .035))
        s.bar((-2.3, 2.62, -W / 2 - .3), (-2.3, 2.62, W / 2 + .3), .16, .2, (.16, .075, .035))
        if not far: s.block(-2.3, -1.9, .5, .95, W * .12, W / 2, W1); [s.block(-2.75 - i * .34, -2.4 - i * .34, -.6, .5 - (i + 1) * .18, -.9, .9, mud, 18) for i in range(3)]
    if not far: s.block(-5.4, -4.6, -.5, .35, W * .22, W * .22 + .8, (.42, .16, .09)); s.block(-5.25, -4.75, .35, .95, W * .22 + .15, W * .22 + .65, (.60, .24, .08)); s.spin(-5., W * .22 + .4, [(.16, .95), (.34, 1.2), (.30, 1.5), (.12, 1.72), (.0, 1.75)], (.05, .17, .03), 2, 7)
    return s.done()


def hut(seed, W, far, two=False, tile='hut1', roof=(.06, .20, .44)):
    D = 6.; s = H([(D, -W / 2), (0, -W / 2), (0, W / 2), (D, W / 2)], seed, far); R = np.random.default_rng(seed); u0, u1 = s.E[1]; n = max(1, int(round(W / 3.2))); g = np.linspace(u0, u1, n + 1); T = ['hut1', 'hut2', 'hut3']; h = 2.8
    for i, (a, b) in enumerate(zip(g[:-1], g[1:])): t = T[(seed + i) % 3] if (i + seed) % 3 else ['kirana', 'chai', 'shutb'][seed % 3]; w = min(city.ASP[t][0], b - a); m = (a + b) / 2; s.pane(m - w / 2, m + w / 2, 0, 2.6, .0, t, W1, None if t[0] == 'h' else 251); s.face(a, m - w / 2, 0, 2.6); s.face(m + w / 2, b, 0, 2.6); s.face(a, b, 2.6, h)
    if two:
        s.band(u0, u1, h, .14, .7, (.55, .53, .5), kind=2); K, c = (19, (.30, .31, .32)) if seed % 2 else (0, W1)
        for a, b in zip(g[:-1], g[1:]): k = len(s.q); s.bay(a, b, h + .1, h + 2.6, 'grill3', .7, c, depth=.05); s.q[k:] = [(*q[:4], K, *q[5:]) if q[4] == 0 else q for q in s.q[k:]]
        if not far: [s.bar((-.7, h + .14, z), (-.7, h + 1.0, z), .04, .04, STEEL, 5) for z in np.linspace(-W / 2, W / 2, int(W / .5))]; s.bar((-.7, h + 1.0, -W / 2), (-.7, h + 1.0, W / 2), .05, .05, STEEL, 5); [s.bar((-.9 - q * .1, 0, -W / 2 + .4 + k), (-.72, h + .6, -W / 2 + .4 + k), .05, .05, STEEL, 5) for k in (0, .5) for q in (5,)]; [s.bar((-1.4 + (i + 1) * .068, (i + 1) * .33, -W / 2 + .4), (-1.4 + (i + 1) * .068, (i + 1) * .33, -W / 2 + .9), .04, .04, STEEL, 5) for i in range(9)]
        h += 2.6
    for e in (0, 2, 3): s.face(*s.E[e], 0, h, tint=(.42, .17, .10) if e != 3 else W1, kind=18 if e != 3 else 0, id=1)
    s.brick = True; s.up = h; s.slope((-.8, h - .05, -W / 2 - .2), (-.8, h - .05, W / 2 + .2), (D + .3, h + .75, W / 2 + .2), (D + .3, h + .75, -W / 2 - .2), roof, 19)
    for e in (0, 2): a, b = s.E[e]; (p, n_), (q, _) = s.at(a), s.at(b - 1e-6); k = lambda w: h - .05 + (w[0] + .8) * .0727; s.quad((p[0], h - .05, p[1]), (q[0], h - .05, q[1]), (q[0], k(q), q[1]), (p[0], k(p), p[1]), (n_[0], 0, n_[1]), [(0, 0), (6, 0), (6, 1), (0, 1)], (.42, .17, .10), 18, 1)
    if not far:
        for _ in range(4): x, z = R.uniform(0, D - .6), R.uniform(-W / 2, W / 2 - .5); y = h + .03 + (x + .8) * .0727; s.block(x, x + R.uniform(.25, .5), y - .05, y + R.uniform(.12, .22), z, z + R.uniform(.25, .5), (.34, .30, .26))
        x, z = 3.5, W * .2; y = h + .3; s.spin(x, z, [(.42, y), (.42, y + 1.0), (.3, y + 1.1), (.0, y + 1.12)], (.03, .16, .42), 2, 10); s.bar((.6, h, -W * .3), (.6, h + 1.3, -W * .3), .04, .04, STEEL, 5); s.spin(.6, -W * .3, [(.34, h + 1.5), (.16, h + 1.36), (.02, h + 1.32)], (.6, .6, .58), 2, 8)
        c = [(.03, .17, .50), (.42, .32, .10), (.05, .28, .20)][seed % 3]; s.slope((1.2, h + .17, -W * .1), (1.2, h + .17, W * .4), (4.6, h + .42, W * .42), (4.6, h + .42, -W * .12), c, 2)
    return s.done()


def shed(seed, W, D, h, far, tint=(.33, .36, .38), doors=3, saw=False):
    s = H([(D, -W / 2), (0, -W / 2), (0, W / 2), (D, W / 2)], seed, far); s.up = h; u0, u1 = s.E[1]; g = np.linspace(u0, u1, doors + 1); K = 19
    for a, b in zip(g[:-1], g[1:]): m = (a + b) / 2; s.face(a, m - 2.5, 1.2, h, tint=tint, kind=K); s.face(m + 2.5, b, 1.2, h, tint=tint, kind=K); s.face(m - 2.5, m + 2.5, 4.6, h, tint=tint, kind=K); s.face(a, m - 2.5, -1, 1.2, tint=(.6, .58, .54)); s.face(m + 2.5, b, -1, 1.2, tint=(.6, .58, .54)); s.pane(m - 2.5, m + 2.5, 0, 4.6, -.06, 'towdoor', W1, 0); s.band(m - 3, m + 3, 4.75, .12, 1.8, (.3, .31, .32), kind=5); s.sign(m - 2.2, m + 2.2, 5.3, 6.4, .12, firm=True) if h > 7 and m == (g[doors // 2] + g[doors // 2 + 1]) / 2 else 0
    for e in (0, 2, 3): s.face(*s.E[e], 1.2, h, tint=tint, kind=K); s.face(*s.E[e], -1, 1.2, tint=(.6, .58, .54))
    if not saw: s.gable(0, D, -W / 2, W / 2, h, D * .11, tuple(np.array(tint) * 1.15), 'z', .5, (tint, K), K); m = D / 2; [s.block(m - .8, m + .8, h + D * .11 - .1, h + D * .11 + .7, z - 1, z + 1, (.42, .43, .44), 5) for z in np.linspace(-W / 2 + 4, W / 2 - 4, 3)]
    else:
        n = int(W / 6); z = np.linspace(-W / 2, W / 2, n + 1)
        for a, b in zip(z[:-1], z[1:]): s.slope((0, h, b), (D, h, b), (D, h + 2.6, a), (0, h + 2.6, a), tint, K); s.quad((0, h, a), (D, h, a), (D, h + 2.6, a), (0, h + 2.6, a), (0, 0, -1), [(0, 0), (D, 0), (D, 2.6), (0, 2.6)], W1, 15, 3); [s.quad((x, h, a), (x, h, b), (x, h + 2.6, a), (x, h + 2.6, a), (g_, 0, 0), [(0, 0), (6, 0), (0, 2.6), (0, 2.6)], tint, K) for x, g_ in ((0, -1), (D, 1))]
    return s.done()


def bungalow(seed, far, W=12., D=10.):
    s = H([(D, -W / 2), (0, -W / 2), (0, W / 2), (D, W / 2)], seed, far); s.brick = True; s.up = 7.4; u0, u1 = s.E[1]; g = np.linspace(u0, u1, 5); fh = 3.5
    for f in range(2):
        for i, (a, b) in enumerate(zip(g[:-1], g[1:])): s.bay(a, b, f * fh + .4, f * fh + .4 + fh, 'sash2' if seed % 2 else 'arch1' if i in (1, 2) and not f else 'sash1', .05 if i in (1, 2) and not f and not seed % 2 else .7, W1, depth=.06)
        for e in (0, 2): a, b = s.E[e]; h = np.linspace(a, b, 4); [s.bay(c, d, f * fh + .4, f * fh + .4 + fh, 'sash2' if seed % 2 else 'sash1', .7, W1, depth=.06) for c, d in zip(h[:-1], h[1:])]
        s.face(*s.E[3], f * fh + .4, f * fh + .4 + fh); s.band(0, s.len, (f + 1) * fh + .2, .2, .12, OFF, ends=False, kind=2)
    s.face(0, s.len, -1, .4, .06, tint=(.5, .46, .4), kind=18); s.hip(0, D, -W / 2, W / 2, 2 * fh + .4, 2.9, TILE, .9)
    for z in (-3.1, -1.05, 1.05, 3.1): s.spin(-2.3, z, [(.2, .0), (.17, .4), (.14, 3.4), (.22, 3.6)], OFF, 2, 10)
    s.block(-2.6, 0, 3.6, 3.9, -3.4, 3.4, OFF, 2, True); s.block(-2.6, 0, -.6, .3, -3.5, 3.5, (.5, .46, .4), 18)
    if not far: [s.spin(-2.5, z, [(.05, 3.9), (.09, 4.2), (.05, 4.6), (.07, 4.8)], OFF, 2, 6) for z in np.linspace(-3.3, 3.3, 17)]; s.bar((-2.5, 4.85, -3.4), (-2.5, 4.85, 3.4), .2, .12, OFF); [s.bar((-2.5, 4.85, z), (0, 4.85, z), .2, .12, OFF) for z in (-3.4, 3.4)]
    return s.done()


R4 = lambda W, D, c=0.: [(D, -W / 2), (c, -W / 2), (0, -W / 2 + c), (0, W / 2 - c), (c, W / 2), (D, W / 2)] if c else [(D, -W / 2), (0, -W / 2), (0, W / 2), (D, W / 2)]
def bow(W, D, k=3.5, n=9): t = np.linspace(-1, 1, n); return [(D, -W / 2)] + [(k * q * q, q * W / 2) for q in t] + [(D, W / 2)]
BLUE, GREY, GREEN = (.05, .19, .42), (.34, .35, .36), (.07, .27, .19)
FAM = {
 'flats': [('flat0', lambda far: flats(1, 15, 13, 4, ('bg', 's', 'gb'), far)), ('flat1', lambda far: flats(2, 18, 14, 6, ('eg', 'vsv', 'ge'), far, stripes=True)), ('flat2', lambda far: flats(3, 21, 14, 5, ('gbg', 'sv', 'gbg'), far, cover=BLUE, split=(.40, .2, .40))), ('flat3', lambda far: flats(4, 17, 14, 7, ('ge', 'gs', 'eg'), far, wing=1.2)), ('flat4', lambda far: flats(5, 20, 14, 3, ('bgg', 's', 'gwb'), far, wing=0, cover=GREY)), ('flat5', lambda far: flats(6, 16, 12, 2, ('gb', 'g', 'bg'), far, wing=0, cover=GREEN)), ('flat6', lambda far: flats(7, 22, 14, 7, ('gegg', 'vs', 'ggeg'), far, wing=1.0, split=(.41, .18, .41), stripes=True))],
 'towers': [('tow0', lambda far: tower(21, 24, 17, 12, far, 0, 1, plans=('wwww', 'wvw', 'wvw'), crown='none', low=6)), ('tow1', lambda far: tower(22, 26, 18, 18, far, 2, 1, plans=('wbbw', 'wvw', 'wbw'), crown='frame')), ('tow2', lambda far: tower(23, 24, 18, 25, far, 3, 0, plans=('wbbw', 'bb', 'wbw'), crown='step')), ('tow3', lambda far: tower(24, 30, 20, 33, far, 4, 0, notch=2.6, plans=('bwwb', 'bvb', 'wbw'), crown='frame')), ('tow4', lambda far: tower(25, 28, 20, 43, far, 4, 0, plans=('bbbb', 'wvw', 'bwb'), crown='sail'))],
 'glass': [('gls0', lambda far: glass(31, R4(28, 20), 7, far, 2, 'plain', fins=3.2, neon='belt')), ('gls1', lambda far: glass(32, bow(30, 20), 14, far, 0, 'screen', neon='rim')), ('gls2', lambda far: glass(33, R4(28, 21, 5), 24, far, 1, 'mast', neon='rim')), ('gls3', lambda far: glass(34, R4(32, 22), 34, far, 0, 'plain', fins=6.4, slant=12)), ('gls4', lambda far: glass(35, R4(24, 20, 3), 17, far, 3, 'screen', fins=1.6, neon='belt'))],
 'stone': [('sto0', lambda far: stone(41, 19, 17, 3, 5, far, ('arch1', 'sash1', 'arch2'), False, 'left', None, 'hip')), ('sto1', lambda far: stone(42, 24, 17, 3, 7, far, ('arch3', 'arch3', 'sash2'), True, None, 'gable', 'hip')), ('sto2', lambda far: stone(43, 28, 17, 4, 8, far, ('sash1', 'arch2', 'sash1', 'sash2'), False, 'both', None, 'flat', fh=3.7)), ('sto3', lambda far: stone(44, 22, 17, 3, 6, far, ('sash2', 'sash1'), False, None, 'gable', 'flat', arcade=False, gf=4.4)), ('sto4', lambda far: stone(45, 32, 17, 3, 9, far, ('arch2', 'arch1', 'arch2'), False, 'right', 'gable', 'hip'))],
 'village': [('house0', lambda far: house(51, 10, 7.5, far)), ('house1', lambda far: house(52, 12, 8, far, hipped=True)), ('house2', lambda far: house(53, 9, 7.5, far, two=True)), ('hut0', lambda far: hut(61, 6.4, far)), ('hut1', lambda far: hut(62, 6.2, far, True, roof=(.34, .34, .34))), ('hut2', lambda far: hut(63, 7.2, far, True, roof=(.30, .15, .08))), ('hut3', lambda far: hut(65, 5.4, far, roof=(.36, .36, .35))), ('shed0', lambda far: shed(71, 34, 22, 8.5, far)), ('shed1', lambda far: shed(72, 42, 26, 9, far, (.10, .22, .34), 4, True)), ('shed2', lambda far: shed(73, 24, 16, 6.5, far, (.42, .24, .14), 2)), ('bun0', lambda far: bungalow(81, far)), ('bun1', lambda far: bungalow(82, far, 13))],
}


def one(job):
    f, i = job; name, make = FAM[f][i]; r = []
    for far in (False, True, 2) if f == 'towers' else (False, True): M = make(far); plan = H.PLAN if not far else plan; r.append((M, shade(M, rays=56 if not far else 32)))
    return f, name, r, plan
def pack(res, path, span=128, plan={}):
    head = {'span': span, 'plan': plan, 'sets': {}}; V = []; I = []; nv = ni = 0
    for name, r in res:
        head['sets'][name] = []
        for M, ao in r:
            v, n, uv, tint, kind, idn, gl, t = M; uv = np.where(kind[:, None] == 1, uv * 32, uv * .5); z = kind == 0
            if z.any(): uv[z] -= np.floor(uv[z].min(0) / 8) * 8
            k = kind == 15   # whole panes, so the bars stay where they are
            if k.any() and uv[k].min() < 0: uv[k] += (8., 9.)
            k = kind == 18
            if k.any(): uv[k] -= np.floor(uv[k].min(0) / .84) * .84 * (uv[k].min(0) < 0)
            uv = np.where(np.isin(kind, (0, 1, 3, 15, 16, 17, 18))[:, None], uv, np.abs(uv)); assert uv.min() >= -1e-6 and uv.max() < span, (name, uv.min(0), uv.max(0), [int(q) for q in np.unique(kind[(uv < 0).any(1) | (uv >= span).any(1)])]); tint = np.clip(tint, 0, 1)
            key = np.round(np.concatenate([v * 500, n * 100, uv * 800, tint * 255, kind[:, None], idn[:, None]], 1)).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); cnt = np.bincount(inv, minlength=len(first)); aov = np.bincount(inv, ao, minlength=len(first)) / cnt; t2 = inv[t]; t2 = t2[(t2[:, 0] != t2[:, 1]) & (t2[:, 1] != t2[:, 2]) & (t2[:, 0] != t2[:, 2])]; f = first; assert len(f) < 65536, (name, len(f))
            a = np.zeros(len(f), dtype=[('p', '<u2', 3), ('a', '<u2'), ('n', 'i1', 4), ('uv', '<u2', 2), ('c', 'u1', 4)]); lo, hi = v.min(0), v.max(0); a['p'] = np.round((v[f] - lo) / (hi - lo) * 65535); a['n'][:, :3] = np.round(n[f] * 127); a['n'][:, 3] = kind[f]; a['a'] = idn[f]; a['uv'] = np.round(np.clip(uv[f] / span, 0, 1) * 65535); a['c'][:, :3] = np.round(tint[f] ** .5 * 255); a['c'][:, 3] = np.round(np.clip(aov, 0, 1) * 255)
            head['sets'][name].append(dict(v=nv, vn=len(f), i=ni, n=len(t2) * 3, lo=lo.round(4).tolist(), hi=hi.round(4).tolist())); V.append(a); I.append(t2.ravel().astype('<u2')); nv += len(f); ni += len(t2) * 3
    V = np.concatenate(V); I = np.concatenate(I); head.update(vertices=nv, indices=ni); j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(path, 'wb').write(struct.pack('<I', len(j)) + j + V['p'].tobytes() + b'\0' * (-len(V) * 6 % 4) + V['a'].astype('u1').tobytes() + b'\0' * (-len(V) % 4) + V['n'].tobytes() + V['uv'].tobytes() + V['c'].tobytes() + I.tobytes())
    import gzip; raw = open(path, 'rb').read(); print(os.path.basename(path), {k: [q['n'] // 3 for q in s] + [round(s[0]['hi'][1], 1)] for k, s in head['sets'].items()}, nv, 'points', len(raw) // 1024, 'KB', len(gzip.compress(raw, 9)) // 1024, 'KB packed', flush=True)


if __name__ == '__main__':
    from multiprocessing import Pool
    T0 = time.time(); fam = sys.argv[2:] or list(FAM); jobs = [(f, i) for f in fam for i in range(len(FAM[f]))]; got = {f: {} for f in fam}; plan = {f: {} for f in fam}
    with Pool(4) as p:
        for f, name, r, pl in p.imap_unordered(one, jobs): got[f][name] = r; plan[f][name] = pl
    for f in fam: pack([(n, got[f][n]) for n, _ in FAM[f]], f'{out}/h-{f}.bin', plan=plan[f]); print(plan[f])
    print(round(time.time() - T0, 1), 's')
