"""Landmarks and one-off buildings: python places.py out_folder [family ...]
   p-fort.bin, p-sea.bin, p-road.bin, p-sport.bin: same file form as homes.py. Front faces -x (the road), z runs along the road, y is up, metres, x = 0 is the front.
   Kinds as in homes.py, and two more: 22 pierced stone (number: 0 star lattice, 1 balusters, 2 round holes, 3 rows of pointed niches), 23 clock face."""
import sys, os, json, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import homes
from homes import H, W1, OFF, STEEL, DARK, TILE, pack, shade, city, WIN, out
V = lambda c, k=1.: tuple(float(v) for v in np.clip(np.array(c) * k, 0, 1))
GOLD, IRON, MARBLE = (.62, .40, .10), (.035, .036, .04), (.78, .77, .73)


class P(H):
    """Walls with real openings, domes, turrets, statues. T: wall stone, O: trim."""
    def __init__(s, pts, seed, far=False, wall=(.56, .40, .22), trim=(.68, .55, .36), kind=18): super().__init__(pts, seed, far); s.T, s.O, s.K = wall, trim, kind; s.reach = 4.6 if not far else 14.; s.up = 20.
    def part(s, pts, wall=None, trim=None, kind=None):
        """Another set of walls belonging to the same building."""
        q = P(pts, 0, s.far, wall or s.T, trim or s.O, s.K if kind is None else kind); q.R = s.R; q.q = s.q; q.win = s.win + 37; return q
    def done(s):
        """Large faces are cut up so that soft shade has points to live on."""
        r = []
        for a in s.q:
            v, n, uv = a[:3]; L = lambda i, j: np.linalg.norm(v[i] - v[j]); k, m = (int(np.ceil(max(L(0, 1), L(3, 2)) / s.reach)), int(np.ceil(max(L(0, 3), L(1, 2)) / s.reach))) if a[4] not in (1, 16, 23) else (1, 1)
            if k * m <= 1: r.append(a); continue
            f = lambda p, x, y: (p[0] * (1 - x) + p[1] * x) * (1 - y) + (p[3] * (1 - x) + p[2] * x) * y
            for i in range(k):
                for j in range(m): c = [(i / k, j / m), ((i + 1) / k, j / m), ((i + 1) / k, (j + 1) / m), (i / k, (j + 1) / m)]; r.append((np.array([f(v, *p) for p in c]), np.array([f(n, *p) for p in c]), np.array([f(uv, *p) for p in c]), *a[3:]))
        for a in r:   # courses of stone start again every 168 m, so that long fronts fit in the file
            if a[4] not in (1, 16, 17, 23): a[2][:] -= np.floor(a[2].min(0) / 168) * 168 if a[2].max() > 200 or a[2].min() < 0 else 0
        s.q = r; M = super().done(); H.PLAN = None if getattr(s, 'free', False) else H.PLAN; return M
    def wall(s, u0, u1, y0, y1, off=0., tint=None, kind=None, id=0): s.face(u0, u1, y0, y1, off, tint=tint or s.T, kind=s.K if kind is None else kind, id=id)
    def bays(s, *a, **k):
        """A window bay whose wall is the building's own stone."""
        n = len(s.q); k.setdefault('tint', s.T); s.bay(*a, **k)
        for i in range(n, len(s.q)): q = s.q[i]; s.q[i] = (*q[:4], s.K, *q[5:]) if q[4] == 0 and q[3] == k['tint'] else (*q[:4], 2, *q[5:]) if q[4] == 0 else q
    @staticmethod
    def curve(r, rise, n):
        x = -r * np.cos(np.linspace(0, np.pi, n + 1)); x[n // 2] = 0
        if rise >= r * .999: R = (r * r + rise * rise) / (2 * r); y = np.sqrt(np.maximum(0, R * R - (np.abs(x) + R - r) ** 2))
        else: R = (r * r + rise * rise) / (2 * rise); y = np.sqrt(np.maximum(0, R * R - x * x)) - (R - rise)
        return x, y
    def hole(s, u0, u1, y0, y1, r, ys, rise, m=None, deep=.5, sill=None, back=None, off=0., tint=None, kind=None, inside=None, n=10, ik=None, id=None):
        """A stretch of wall with an arched opening: pointed when rise is more than r. back: picture or colour at the far end."""
        T, K = tint or s.T, s.K if kind is None else kind; I, J = inside or V(T, .86), K if ik is None else ik; n = 6 if s.far else n; m = (u0 + u1) / 2 if m is None else m; b = y0 if sill is None else sill
        if m - r > u0 + .01: s.wall(u0, m - r, y0, y1, off, T, K)
        if u1 > m + r + .01: s.wall(m + r, u1, y0, y1, off, T, K)
        if b > y0 + .01: s.wall(m - r, m + r, y0, b, off, T, K); s.flat(m - r, m + r, b, off - deep, off, 1, I, J)
        x, h = s.curve(r, rise, n); (p0, N) = s.at(m, off)
        if s.far and deep < 3 and back: t = ys + rise * .86; s.wall(m - r, m + r, t, y1, off, T, K); s.pane(m - r, m + r, b, t, off, back, W1, id) if isinstance(back, str) else s.wall(m - r, m + r, b, t, off, back, 2); return
        for i in range(n):
            a, c = m + x[i], m + x[i + 1]; p, q = s.at(a, off)[0], s.at(c, off)[0]; ya, yc = ys + h[i], ys + h[i + 1]; s.quad((p[0], ya, p[1]), (q[0], yc, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1]), (N[0], 0, N[1]), [(a, ya), (c, yc), (c, y1), (a, y1)], T, K)
            if s.far and deep < 1: continue
            d = np.array([q[0] - p[0], yc - ya, q[1] - p[1]]); L = np.linalg.norm(d); l = np.hypot(d[0], d[2]); e = np.array([d[0], 0, d[2]]) / max(l, 1e-6); g = e * (yc - ya) / L + np.array([0, -l / L, 0]); p2, q2 = p - N * deep, q - N * deep; s.quad((p[0], ya, p[1]), (q[0], yc, q[1]), (q2[0], yc, q2[1]), (p2[0], ya, p2[1]), g, [(i * .6, 0), (i * .6 + .6, 0), (i * .6 + .6, deep), (i * .6, deep)], I, J)
        if not (s.far and deep < 1): s.end(m - r, b, ys, off - deep, off, 1, I, J); s.end(m + r, b, ys, off - deep, off, -1, I, J)
        if back: s.pane(m - r, m + r, b, ys + rise, off - (deep if not s.far or deep >= 1 else .02), back, W1, id) if isinstance(back, str) else s.wall(m - r, m + r, b, ys + rise, off - deep, back, 2)
    def rim(s, m, r, ys, rise, w=.3, proud=.1, tint=None, two=None, y0=None, off=0., kind=2, n=None):
        """Moulding round an arch; two: a second colour for every other stone."""
        if s.far and w < .5: return
        t = tint or s.O; n = 6 if s.far else n or (16 if r > 2 else 10 if r > 1 else 8); x, h = s.curve(r, rise, n); R = (r * r + rise * rise) / (2 * r); up = np.sqrt(max(0, (R + w) ** 2 - (R - r) ** 2)) if rise >= r * .999 else rise + w; X, Y = s.curve(r + w, up, n); N = s.at(m, off)[1]; f = lambda x_, y_, o: (lambda p: (p[0], y_, p[1]))(s.at(m + x_, off + o)[0])
        for i in range(n):
            c = two if two and i % 2 else t; A, B, C, D = (x[i], ys + h[i]), (x[i + 1], ys + h[i + 1]), (X[i + 1], ys + Y[i + 1]), (X[i], ys + Y[i]); s.quad(f(*A, proud), f(*B, proud), f(*C, proud), f(*D, proud), (N[0], 0, N[1]), [(0, 0), (1, 0), (1, 1), (0, 1)], c, kind)
            if s.far: continue
            for (a, b, g) in ((D, C, 1), (A, B, -1)) if r > 2 else ((D, C, 1),): e = np.array(s.at(m + b[0])[0]) - s.at(m + a[0])[0]; l = np.hypot(*e); dy = b[1] - a[1]; L = np.hypot(l, dy) or 1; e = e / max(l, 1e-6); nn = np.array([-e[0] * dy / L, l / L, -e[1] * dy / L]) * g; s.quad(f(*a, proud), f(*b, proud), f(*b, 0), f(*a, 0), nn, [(0, 0), (1, 0), (1, .2), (0, .2)], V(c, .9), kind)
        if y0 is not None: [s.band(a, b, y0, ys - y0, proud, t, ends=True, under=False, kind=kind, back=0) if off == 0 else s.out(a, b, y0, ys, off + proud, None, t, kind, off) for a, b in ((m - r - w, m - r), (m + r, m + r + w))]
    def prism(s, x, z, prof, tint, kind=2, n=8, turn=None, sx=1., sz=1., id=0):
        """Like spin, but with flat sides: turrets, drums, square spires."""
        big = max(r for r, _ in prof)
        if s.far:
            if big < 4 and abs(prof[-1][1] - prof[0][1]) < 1.6: return
            if big < 3 and n > 5: n, turn = 5, None
        th = (np.pi / n if turn is None else turn) + np.arange(n + 1) * 2 * np.pi / n; c = np.stack([np.cos(th), np.sin(th)], 1); run = 0.
        for (r0, y0), (r1, y1) in zip(prof[:-1], prof[1:]):
            k = np.cos(np.pi / n); dr, dy = (r1 - r0) * k, y1 - y0; L = np.hypot(dr, dy) or 1; w = 2 * max(r0, r1) * np.sin(np.pi / n)
            for i in range(n):
                a, b = c[i + 1], c[i]; m = (a + b) / 2; m = m / np.linalg.norm(m); g = np.array([dy / L * m[0] / sx, -dr / L, dy / L * m[1] / sz]); g /= np.linalg.norm(g); f = lambda r, q, y: (x + r * q[0] * sx, y, z + r * q[1] * sz); u = i * w; e0, e1 = r0 / max(r0, r1, 1e-6), r1 / max(r0, r1, 1e-6); U = lambda e, t: u + w * (.5 + (t - .5) * e)
                s.quad(f(r0, a, y0), f(r0, b, y0), f(r1, b, y1), f(r1, a, y1), g, [(U(e0, 0), y0 if dy else run), (U(e0, 1), y0 if dy else run), (U(e1, 1), y1 if dy else run + L), (U(e1, 0), y1 if dy else run + L)], tint, kind, id)
            run += L
    def around(s, x, z, r, n, turn=None):
        """Outline of a regular drum, to hang windows on."""
        th = (np.pi / n if turn is None else turn) - np.arange(n) * 2 * np.pi / n; return [(x + r * np.cos(t), z + r * np.sin(t)) for t in th[::-1]][::-1]
    def merlons(s, u0, u1, y, gap=1.1, w=.7, h=1., t=.4, tint=None, kind=None, off=0., point=True):
        T, K = tint or s.T, s.K if kind is None else kind
        if s.far: s.wall(u0, u1, y, y + h * .8, off, T, K); return
        n = max(1, int(round((u1 - u0) / gap)))
        for i in range(n):
            m = u0 + (i + .5) * (u1 - u0) / n; (p, N) = s.at(m, off); e = np.array([-N[1], N[0]]); e = -e if e @ (s.at(m + .01)[0] - s.at(m)[0]) < 0 else e; f = lambda a, y_, o: (p[0] + e[0] * a + N[0] * o, y_, p[1] + e[1] * a + N[1] * o); a, b = y + h * (.62 if point else 1), y + h
            for o, g in ((0, 1), (-t, -1)):
                s.quad(f(-w / 2, y, o), f(w / 2, y, o), f(w / 2, a, o), f(-w / 2, a, o), (N[0] * g, 0, N[1] * g), [(m, y), (m + w, y), (m + w, a), (m, a)], T, K)
                if point: s.quad(f(-w / 2, a, o), f(w / 2, a, o), f(0, b, o), f(0, b, o), (N[0] * g, 0, N[1] * g), [(m, a), (m + w, a), (m + w / 2, b), (m + w / 2, b)], T, K)
            for k in (-1, 1):
                s.quad(f(k * w / 2, y, 0), f(k * w / 2, y, -t), f(k * w / 2, a, -t), f(k * w / 2, a, 0), (e[0] * k, 0, e[1] * k), [(0, y), (t, y), (t, a), (0, a)], T, K)
                if point: g = np.array([e[0] * k * h * .38, w / 2, e[1] * k * h * .38]); s.quad(f(k * w / 2, a, 0), f(k * w / 2, a, -t), f(0, b, -t), f(0, b, 0), g / np.linalg.norm(g), [(0, 0), (t, 0), (t, .5), (0, .5)], V(T, 1.08), K)
            if not point: s.quad(f(-w / 2, b, 0), f(w / 2, b, 0), f(w / 2, b, -t), f(-w / 2, b, -t), (0, 1, 0), [(0, 0), (w, 0), (w, t), (0, t)], V(T, 1.08), K)
    def brackets(s, u0, u1, y, gap=1.2, w=.26, h=.7, o=.9, tint=None, each=1.5):
        """Little stone arms under an eave at height y."""
        if s.far: return
        n = max(1, int(round((u1 - u0) / (gap * each)))); w *= 1.25
        for i in range(n):
            m = u0 + (i + .5) * (u1 - u0) / n; c = tint or s.O; (p, N) = s.at(m - w / 2); (q, _) = s.at(m + w / 2); g = lambda b, o_, y_: (b[0] + N[0] * o_, y_, b[1] + N[1] * o_); s.quad(g(p, .12, y - h), g(q, .12, y - h), g(q, o, y - h * .28), g(p, o, y - h * .28), (N[0] * .6, -.8, N[1] * .6), [(0, 0), (w, 0), (w, 1), (0, 1)], c, 2); s.quad(g(p, o, y - h * .28), g(q, o, y - h * .28), g(q, o, y), g(p, o, y), (N[0], 0, N[1]), [(0, 0), (w, 0), (w, .2), (0, .2)], c, 2)
            for b, k in ((m - w / 2, -1), (m + w / 2, 1)): a = s.at(b)[0]; e = (s.at(b + .01)[0] - a) / .01 * k; s.quad(g(a, 0, y - h), g(a, .12, y - h), g(a, o, y - h * .1), g(a, 0, y), (e[0], 0, e[1]), [(0, 0), (.1, 0), (1, .6), (0, 1)], V(c, .92), 2)
    def fret(s, u0, u1, y0, y1, off=.02, id=0, tint=None, cell=None):
        """Pierced stone panel. cell: height of one row of the pattern, so that rows come out whole."""
        c = {0: .5, 1: .96, 2: .8, 3: .9}[id]; k = max(1, round((y1 - y0) / (cell or c))) * c / (y1 - y0); (p, N), (q, _) = s.at(u0 + 1e-6, off), s.at(u1 - 1e-6, off); s.quad((p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1]), (N[0], 0, N[1]), [(0, 0), ((u1 - u0) * k, 0), ((u1 - u0) * k, (y1 - y0) * k), (0, (y1 - y0) * k)], tint or s.O, 22, id)
    def rail(s, u0, u1, y, h=1., off=0., tint=None, t=.25, id=1):
        """A stone balustrade: base, pierced middle, coping."""
        c = tint or s.O
        for a, b in zip(s.cuts(u0, u1)[:-1], s.cuts(u0, u1)[1:]): s.fret(a, b, y + .16, y + h - .16, off, id, c); s.face(a, b, y, y + .16, off + .05, tint=c, kind=2); s.face(a, b, y + h - .16, y + h, off + .07, tint=c, kind=2); s.flat(a, b, y + h, off - t, off + .07, 1, c, 2)
        if not s.far:
            k = len(s.q); [s.fret(a, b, y + .16, y + h, off - t, id, V(c, .9)) for a, b in zip(s.cuts(u0, u1)[:-1], s.cuts(u0, u1)[1:])]; [q[1].__imul__(-1) for q in s.q[k:]]
    def dome(s, x, z, y, r, h, tint, kind=2, n=24, form='round', top=True, gold=GOLD):
        t = np.linspace(0, np.pi / 2, 9 if not s.far else 6)
        if form == 'round': p = [(r * np.cos(a), y + h * np.sin(a)) for a in t]
        elif form == 'onion': p = [(r * a, y + h * b) for a, b in ((.90, 0), (1.02, .12), (1.06, .26), (1.02, .40), (.90, .55), (.70, .69), (.46, .81), (.24, .90), (.10, .96), (.0, 1.))]
        else: p = [(r * a, y + h * b) for a, b in ((1, 0), (1.0, .10), (.965, .25), (.885, .42), (.75, .60), (.56, .76), (.34, .89), (.12, .98), (0, 1.))]
        s.spin(x, z, p, tint, kind, n)
        if top: s.finial(x, z, y + h - .04 * r, r * .13, gold)
    def finial(s, x, z, y, k, tint=GOLD, kind=5): s.spin(x, z, [(k * 1.3, y), (k * .6, y + k * .5), (k * 1.25, y + k * 1.5), (k * .9, y + k * 2.3), (k * .35, y + k * 2.9), (k * .75, y + k * 3.6), (k * .3, y + k * 4.3), (k * .12, y + k * 5.2), (.01, y + k * 7.5)] if not s.far else [(k, y), (k, y + k * 2.5), (.01, y + k * 7.5)], tint, kind, 8)
    def kiosk(s, x, z, y, r, h, tint, cap, n=8, form='onion', gold=GOLD):
        """A small domed pavilion on pillars."""
        if s.far: s.prism(x, z, [(r, y), (r, y + h)], tint, 2, 6); s.dome(x, z, y + h, r * 1.05, r * 1.35, cap, form=form, top=False); return
        n = 6 if r < 1.5 else n
        for i in range(n): a = (i + .5) * 2 * np.pi / n; s.spin(x + np.cos(a) * r * .9, z + np.sin(a) * r * .9, [(r * .12, y), (r * .10, y + .8 * h), (r * .16, y + h)], tint, 2, 5)
        s.prism(x, z, [(r * .0, y + h * .94), (r * 1.05, y + h * .94), (r * 1.42, y + h * 1.0), (r * 1.42, y + h * 1.05), (r * 1.04, y + h * 1.14), (r * 1.04, y + h * 1.24)], tint, 2, n); s.spin(x, z, [(r * .9, y), (r * .9, y + .16 * h)], V(tint, .9), 2, 8); s.dome(x, z, y + h * 1.24, r, r * 1.35, cap, 2, 14 if r < 2.5 else 20, form=form, gold=gold)
    def clock(s, p, t, N, r, y):
        """A round face r wide at height y: p the middle on the ground plan, t to its right, N outwards."""
        p, t, N = np.array(p, float), np.array(t, float), np.array(N, float); q = lambda a, b, o=0.: (p[0] + t[0] * a + N[0] * o, y + b, p[1] + t[1] * a + N[1] * o); s.quad(q(-r, -r), q(r, -r), q(r, r), q(-r, r), (N[0], 0, N[1]), [(0, 0), (1, 0), (1, 1), (0, 1)], W1, 23)
    def mesh(s, v, t, n, tint, kind=2):
        """Any triangles, each kept as a four-cornered face with two corners in one place."""
        for a, b, c in t: s.quad(v[a], v[b], v[c], v[c], [n[a], n[b], n[c], n[c]], [(0, 0), (.2, 0), (.2, .2), (.2, .2)], tint, kind)
    def hose(s, pts, r, tint, n=6, kind=2, ends=False, sq=1.):
        """A round bar along any path. r: one size or one per point. sq: flatter or taller than wide."""
        p = np.array(pts, float); m = len(p); r = np.full(m, r) if np.ndim(r) == 0 else np.array(r, float); n = max(3, n // 2) if s.far else n; d = np.gradient(p, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); up = np.where(np.abs(d[:, 1:2]) < .95, [[0, 1., 0]], [[1., 0, 0]]); e = np.cross(d, up); e /= np.linalg.norm(e, axis=1, keepdims=True); g = np.cross(e, d)
        for i in range(1, m): g[i] = g[i - 1] - d[i] * (g[i - 1] @ d[i]); g[i] /= np.linalg.norm(g[i]); e[i] = np.cross(d[i], g[i])
        th = np.arange(n + 1) * 2 * np.pi / n; c, h = np.cos(th), np.sin(th); N = e[:, None] * c[None, :, None] + g[:, None] * h[None, :, None]; X = p[:, None] + (e[:, None] * c[None, :, None] + g[:, None] * h[None, :, None] * sq) * r[:, None, None]; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        for i in range(m - 1):
            for j in range(n): w = 2 * np.pi * max(r[i], r[i + 1]) / n; s.quad(X[i, j], X[i, j + 1], X[i + 1, j + 1], X[i + 1, j], [N[i, j], N[i, j + 1], N[i + 1, j + 1], N[i + 1, j]], [(j * w, L[i]), (j * w + w, L[i]), (j * w + w, L[i + 1]), (j * w, L[i + 1])], tint, kind)
        if ends and not s.far:
            for i, k in ((0, -1), (m - 1, 1)):
                for j in range(0, n - 1, 2): s.quad(p[i], X[i, j], X[i, j + 1], X[i, (j + 2) % n], d[i] * k, [(0, 0), (.1, 0), (.1, .1), (0, .1)], tint, kind)
    def pull(s, pts, z0, z1, tint, kind=2, flip=False, n=1, id=0):
        """A cross-section [(x, y) ...] pulled along z. Faces look to the left of the way the points run, or to the right with flip."""
        u = 0.
        for i, (a, b) in enumerate(zip(pts[:-1], pts[1:])):
            dx, dy = b[0] - a[0], b[1] - a[1]; l = np.hypot(dx, dy); g = np.array([-dy, dx, 0]) / l * (-1 if flip else 1); c = tint[i] if isinstance(tint, list) else tint; k = kind[i] if isinstance(kind, list) else kind; q = np.linspace(z0, z1, n + 1)
            for z, w in zip(q[:-1], q[1:]): s.quad((a[0], a[1], z), (a[0], a[1], w), (b[0], b[1], w), (b[0], b[1], z), g, [(z - z0, u), (w - z0, u), (w - z0, u + l), (z - z0, u + l)], c, k, id)
            u += l
    def cheek(s, pts, z, side, tint, kind=2):
        """The end face of something pulled: a fan over the outline."""
        for i in range(1, len(pts) - 1): a, b, c = pts[0], pts[i], pts[i + 1]; s.quad((*a, z), (*b, z), (*c, z), (*c, z), (0, 0, side), [a, b, c, c] if min(min(q) for q in pts) >= 0 else [(0, 0), (1, 0), (1, 1), (1, 1)], tint, kind)
    def ball(s, x, y, z, rx, ry, rz, tint, kind=2, n=12, m=7, lo=-1., hi=1.):
        """A rounded lump, or the part of one between two heights from -1 to 1."""
        n, m = (max(5, n // 2), max(3, m // 2)) if s.far else (n, m); a = np.linspace(np.arcsin(lo), np.arcsin(hi), m + 1); th = np.arange(n + 1) * 2 * np.pi / n; P_ = lambda i, j: np.array([np.cos(a[i]) * np.cos(th[j]), np.sin(a[i]), np.cos(a[i]) * np.sin(th[j])]); R = np.array([rx, ry, rz]); C = np.array([x, y, z])
        for i in range(m):
            for j in range(n): q = [P_(i, j), P_(i, j + 1), P_(i + 1, j + 1), P_(i + 1, j)]; g = [v / R / np.linalg.norm(v / R) for v in q]; s.quad(*[C + v * R for v in q], g, [(j * .3, i * .3), (j * .3 + .3, i * .3), (j * .3 + .3, i * .3 + .3), (j * .3, i * .3 + .3)], tint, kind)
    def pennant(s, x, y, z, h, tint=(.85, .22, .02), turn=0.):
        """A flag on a pole."""
        s.hose([(x, y, z), (x, y + h, z)], [.06, .035], (.30, .17, .08), 6); c, d = np.cos(turn), np.sin(turn); a, b, e = (x, y + h, z), (x, y + h * .72, z), (x + c * h * .36, y + h * .84, z + d * h * .36)
        for k in (1, -1): s.quad(a, b, e, e, (-d * k, .05, c * k), [(0, 0), (.2, 0), (.2, .2), (.2, .2)], tint, 2)
    def figure(s, x, y, z, size=1., turn=0., tint=(.5, .46, .38), pose='kurta', kind=2):
        """A stone person, from the same bodies as the people in the street."""
        if s.far: s.spin(x, z, [(.2 * size, y), (.26 * size, y + .9 * size), (.17 * size, y + 1.4 * size), (.05 * size, y + 1.7 * size)], tint, kind, 10); return
        v, n, _, _, k, _, _, t = body(pose, 1); c, d = np.cos(turn), np.sin(turn); M = np.array([[c, 0, d], [0, 1, 0], [-d, 0, c]]); s.mesh(v @ M.T * size + [x, y, z], t, n @ M.T, tint, kind)
bodies = {}
def body(pose, lod):
    if (pose, lod) not in bodies: import street; bodies[pose, lod] = street.person(pose, lod)
    return bodies[pose, lod]
RECT = lambda D, W: [(D, -W / 2), (0, -W / 2), (0, W / 2), (D, W / 2)]
BOX = lambda x0, x1, z0, z1: [(x1, z0), (x0, z0), (x0, z1), (x1, z1)]


# ---------- South Mumbai ----------
def gateway(far):
    """The arch by the harbour: a tall middle opening to walk through, a lower one on each side, four turrets, deep eaves."""
    D, W = 13., 38.; T, O = (.60, .405, .19), (.70, .515, .28); s = P(RECT(D, W), 1, far, T, O); top = 23.0
    for e in (1, 3):
        a, b = s.E[e]; m = (a + b) / 2; s.hole(m - 6.4, m + 6.4, 0, 16.2, 4.9, 8.0, 6.0, deep=D / 2, n=20, inside=V(T, .55)); s.rim(m, 4.9, 8.0, 6.0, .55, .16, O, y0=0); s.rim(m, 5.62, 8.0, 7.0, .28, .30, V(T, .9), y0=0)
        for k in (-1, 1):
            c = m + k * 12.9; i, j = sorted((m + k * 6.4, m + k * 19)); s.hole(i, j, 0, 10.6, 2.35, 5.0, 3.0, m=c, deep=D / 2, n=14, inside=V(T, .55)); s.rim(c, 2.35, 5.0, 3.0, .42, .14, O, y0=0); s.wall(i, j, 10.6, 16.2)
            s.band(i, j, 10.3, .34, .22, O, kind=2); [(s.fret(c + q - .95, c + q + .95, 11.7, 14.9, .03, 0), s.band(c + q - 1.12, c + q - .95, 11.5, 3.6, .14, O, under=False, kind=2), s.band(c + q + .95, c + q + 1.12, 11.5, 3.6, .14, O, under=False, kind=2), s.band(c + q - 1.12, c + q + 1.12, 14.95, .2, .2, O, kind=2), s.band(c + q - 1.12, c + q + 1.12, 11.45, .2, .2, O, kind=2)) for q in (-2.6, 0, 2.6)]
            if not far: [s.band(c + q - .3, c + q + .3, 0, 10.3, .18, T, under=False, kind=18) for q in (-3.6, 3.6)]
        for q in (-5.9, 5.9): s.fret(m + q * .78 - .5, m + q * .78 + .5, 12.3, 14.6, .03, 0)
        s.wall(a, b, 16.2, top); s.fret(m - 5.2, m + 5.2, 17.9, 20.9, .03, 3, cell=1.5); s.band(m - 5.5, m + 5.5, 17.6, .25, .2, O, kind=2); s.band(m - 5.5, m + 5.5, 20.95, .25, .2, O, kind=2)
        for k in (-1, 1): s.fret(m + k * 14.2 - 3.6, m + k * 14.2 + 3.6, 18.1, 20.7, .03, 3, cell=1.3); s.band(m + k * 14.2 - 3.9, m + k * 14.2 + 3.9, 17.75, .25, .2, O, kind=2); s.band(m + k * 14.2 - 3.9, m + k * 14.2 + 3.9, 20.8, .25, .2, O, kind=2)
    for e in (0, 2): a, b = s.E[e]; m = (a + b) / 2; s.hole(a, b, 0, 10.6, 2.35, 5.0, 3.0, deep=1.2, back=(.10, .07, .04)); s.rim(m, 2.35, 5.0, 3.0, .42, .14, O, y0=0); s.wall(a, b, 10.6, top); s.band(a, b, 10.3, .34, .22, O, kind=2); s.fret(m - 3.4, m + 3.4, 11.7, 14.9, .03, 0); s.fret(m - 4.5, m + 4.5, 18.1, 20.7, .03, 3, cell=1.3)
    L = s.len; s.band(0, L, 0, .9, .35, O, ends=False, under=False, kind=2); s.band(0, L, .9, .3, .2, T, ends=False, under=False, kind=2); s.band(0, L, 16.2, .32, 1.5, O, ends=False, kind=2); s.band(0, L, 16.52, .3, .4, O, ends=False, kind=2); s.brackets(0, L, 16.2, 1.27, .3, 1.0, 1.25)
    s.band(0, L, top - 1.3, .35, .35, O, ends=False, kind=2); s.brackets(0, L, top, .95, .26, .6, .75); s.band(0, L, top, .4, .95, O, ends=False, kind=2); s.band(0, L, top + .4, .3, .45, O, ends=False, kind=2); s.merlons(0, L, top + .7, 1.3, .85, 1.05, .4); s.lid(top + .6, [(0, D, -W / 2, W / 2)], (.5, .36, .19), 18)
    s.quad((.05, 16.0, -6), (.05, 16.0, 6), (D, 16.0, 6), (D, 16.0, -6), (0, -1, 0), [(0, 0), (12, 0), (12, 12), (0, 12)], V(T, .7), 18)
    for z in (-7.9, 7.9):
        for x in (.35, D - .35):
            p = lambda *q: [(r, y) for r, y in q]; s.prism(x, z, p((2.5, -.2), (2.5, 1.0), (2.15, 1.3), (2.0, 1.5), (2.0, 7.4)), T, 18, 8); s.prism(x, z, p((2.0, 7.4), (2.3, 7.6), (2.3, 7.95), (1.95, 8.2)), O, 2); s.prism(x, z, p((1.95, 8.2), (1.95, 15.9)), T, 18); s.prism(x, z, p((1.95, 15.9), (2.9, 16.3), (2.9, 16.6), (1.95, 16.9)), O, 2); s.prism(x, z, p((1.9, 16.9), (1.9, top)), T, 18); s.prism(x, z, p((1.9, top), (2.5, top + .35), (2.5, top + .7), (1.85, top + .95)), O, 2)
            s.prism(x, z, p((1.8, top + .95), (1.8, top + 4.2)), O, 22, 8, id=3); s.prism(x, z, p((1.8, top + 4.2), (2.55, top + 4.5), (2.55, top + 4.75), (1.7, top + 5.1)), O, 2); s.dome(x, z, top + 5.1, 1.7, 2.3, O, 2, 16, 'ribbed')
    s.prism(D / 2, 0, [(5.4, top + .6), (5.4, top + 2.6)], T, 18, 16); s.prism(D / 2, 0, [(5.4, top + 2.6), (5.8, top + 2.8), (5.8, top + 3.1), (5.2, top + 3.3)], O, 2, 16); s.dome(D / 2, 0, top + 3.3, 5.2, 3.9, V(T, 1.05), 2, 32)
    s.up = top; return s.done()


def grand(far):
    """The grand hotel on the harbour: arcade, rows of arched windows and bays, red roofs, one great dome."""
    D, W = 20., 92.; T, O, RED = (.55, .48, .385), (.82, .785, .70), (.44, .125, .07); s = P(RECT(D, W), 2, far, T, O); gf, fh, n = 5.6, 4.55, 4; top = gf + n * fh; u0, u1 = s.E[1]; z = lambda q: u0 + W / 2 + q; B = 3.64; k0 = 23
    g = [z(-41.86 + i * B) for i in range(k0 + 1)]
    for i, (a, b) in enumerate(zip(g[:-1], g[1:])):
        m = (a + b) / 2; mid = abs(i - 11) < 3; s.hole(a, b, 0, gf, 1.36, 2.7, 1.36, deep=2.2, back=('lobby' if mid else 'arch3' if i % 3 else 'cafe'), id=251 if mid or not i % 3 else None, inside=(.60, .55, .46), ik=2); s.rim(m, 1.36, 2.7, 1.36, .22, .08, O)
        if not far: s.flat(a, b, .04, -2.2, 0, 1, (.5, .47, .42), 2)
        bow = i % 4 == 1 and not mid
        for f in range(n):
            y = gf + f * fh
            if bow and f < 3:   # a closed bay standing out from the front, with its own small roof
                s.wall(a, m - 1.45, y, y + fh); s.wall(m + 1.45, b, y, y + fh); s.out(m - 1.45, m + 1.45, y, y + .95, 1.25, None, V(O, .96), 2); s.pane(m - .8, m + .8, y + .95, y + 3.5, 1.25, 'arch3'); [s.wall(c, d, y + .95, y + 3.5, 1.25, O, 2) for c, d in ((m - 1.45, m - .8), (m + .8, m + 1.45))]; s.wall(m - 1.45, m + 1.45, y + 3.5, y + fh, 1.25, O, 2)
                for u, h in ((m - 1.45, -1), (m + 1.45, 1)): s.end(u, y + .95, y + fh, 0, 1.25, h, O, 2)
                s.band(m - 1.6, m + 1.6, y + fh - .3, .22, 1.45, O, kind=2)
                if f == 2 and not far: (p, N), (q, _) = s.at(m - 1.6), s.at(m + 1.6); t = y + fh; s.quad((p[0] + N[0] * 1.5, t - .1, p[1]), (q[0] + N[0] * 1.5, t - .1, q[1]), (q[0], t + 1.0, q[1]), (p[0], t + 1.0, p[1]), (N[0] * .6, .8, 0), [(0, 0), (3.2, 0), (3.2, 1.8), (0, 1.8)], RED, 17)
            else:
                t = ['arch2', 'arch3', 'arch1', 'sash1'][f]; s.bays(a, b, y, y + fh, t, .55, depth=.16, trim=O)
                if f in (1, 2) and i % 2 and not far: s.out(m - 1.3, m + 1.3, y + .1, y + .28, 1.0, None, O, 2); s.face(m - 1.3, m + 1.3, y + .28, y + 1.2, .96, tint=IRON, kind=22, id=1); [s.end(m + h * 1.3, y + .28, y + 1.2, 0, .96, h, IRON, 22) for h in (-1, 1)]
    for e in (0, 2, 3):
        a, b = s.E[e]; c = np.linspace(a, b, max(2, int((b - a) / 4.2)) + 1); s.wall(a, b, 0, gf)
        for p, q in zip(c[:-1], c[1:]): [s.bays(p, q, gf + f * fh, gf + (f + 1) * fh, ['arch2', 'arch3', 'arch1', 'sash1'][f], .55, depth=.16, trim=O) for f in range(n)]
    for f in range(n + 1): s.band(0, s.len, gf + f * fh - .22, .24, .26, O, ends=False, kind=2)
    for q in (g[0], g[-1]): s.wall(*sorted((q, u0 if q == g[0] else u1)), 0, top)
    s.brackets(u0, u1, top, .9, .2, .55, .7); s.band(0, s.len, top, .35, .95, O, ends=False, kind=2); s.rail(0, s.len, top + .35, 1.05, .3); s.lid(top + .3, [(0, D, -W / 2, W / 2)], (.42, .38, .33)); R = top + .35
    for c, w in ((-27.5, 21), (27.5, 21)): s.hip(1.6, D - 1.6, c - w / 2, c + w / 2, R, 5.6, RED, .5)
    for c in (-27.5, 27.5, -12.2, 12.2):   # gables over the front
        w = 6.4; s.quad((.25, R, c - w / 2), (.25, R, c + w / 2), (.25, R + 2.4, c + w / 2), (.25, R + 2.4, c - w / 2), (-1, 0, 0), [(0, 0), (w, 0), (w, 2.4), (0, 2.4)], T, 18); s.quad((.25, R + 2.4, c - w / 2), (.25, R + 2.4, c + w / 2), (.25, R + 5.6, c), (.25, R + 5.6, c), (-1, 0, 0), [(0, 2.4), (w, 2.4), (w / 2, 5.6), (w / 2, 5.6)], T, 18); s.gable(.25, 8, c - w / 2, c + w / 2, R + 2.4, 3.2, RED, 'x', .3); X, Y, a, b = WIN['arch3'][:4]; s.quad((.2, R + .2, c - .8), (.2, R + .2, c + .8), (.2, R + 3.1, c + .8), (.2, R + 3.1, c - .8), (-1, 0, 0), [(X, Y - b), (X + a, Y - b), (X + a, Y), (X, Y)], W1, 1, 9); s.finial(.1, c, R + 5.7, .2, O, 2)
        if not far: [s.bar((.1, R + 2.3, c + h * (w / 2 + .2)), (.1, R + 5.8, c), .4, .3, O) for h in (-1, 1)]
    # the middle: a tall block with the great dome
    c = s.part(BOX(-1.1, 17.5, -8.6, 8.6)); a, b = c.E[1]; q = np.linspace(a, b, 5); Y = top + .35
    for i in range(4): [c.bays(q[i], q[i + 1], gf + f * fh, gf + (f + 1) * fh, ['arch3', 'arch2', 'arch3', 'arch1'][f], .55, depth=.16, trim=O) for f in range(n)]; c.hole(q[i], q[i + 1], 0, gf, 1.5, 2.7, 1.5, deep=1.2, back='lobby', id=252)
    [c.wall(*c.E[e], 0, Y) for e in (0, 2)]; [c.wall(*c.E[e], Y, Y + 4.6) for e in range(4)]; [c.fret(c.E[1][0] + 1.2 + i * 3.8, c.E[1][0] + 4.0 + i * 3.8, Y + .8, Y + 3.7, .03, 3, cell=1.45) for i in range(4)]; c.band(0, c.len, Y + 4.6, .4, .6, O, ends=False, kind=2); c.rail(0, c.len, Y + 5.0, 1.0, .2); c.lid(Y + 5, [(-1.1, 17.5, -8.6, 8.6)], (.42, .38, .33)); [c.band(0, c.len, gf + f * fh - .22, .24, .2, O, ends=False, kind=2) for f in range(n + 1)]; X = 8.2; d = Y + 5
    s.prism(X, 0, [(7.5, d), (7.5, d + 6.2)], T, 18, 12); o = s.part(s.around(X, 0, 7.5, 12)); [(o.pane(o.E[i][0] + 1.0, o.E[i][1] - 1.0, d + 1.2, d + 4.9, .04, 'arch3'), o.rim(sum(o.E[i]) / 2, .95, d + 3.9, .95, .25, .14, O, y0=d + 1.0)) for i in range(12)]
    s.prism(X, 0, [(7.5, d + 6.2), (8.3, d + 6.6), (8.3, d + 7.0), (7.3, d + 7.3)], O, 2, 12); s.dome(X, 0, d + 7.3, 7.35, 10.2, RED, 2, 36, 'ribbed', False)
    if not far:
        t = np.linspace(0, 1, 9); R_ = np.array([(1, 0), (1.0, .10), (.965, .25), (.885, .42), (.75, .60), (.56, .76), (.34, .89), (.12, .98)]) * [7.42, 10.25]
        for i in range(12): a = i * np.pi / 6; [s.bar((X + np.cos(a) * p[0], d + 7.3 + p[1], np.sin(a) * p[0]), (X + np.cos(a) * r[0], d + 7.3 + r[1], np.sin(a) * r[0]), .26, .2, V(RED, .8)) for p, r in zip(R_[:-1], R_[1:])]
    s.kiosk(X, 0, d + 17.0, 1.35, 2.1, O, RED)
    for v in (-W / 2 + 3.0, -19.0, 19.0, W / 2 - 3.0):   # round towers at the corners and beside the middle
        x, r, y1 = 1.5, 3.4, 30.0; s.spin(x, v, [(r, 0), (r, y1)], T, 18, 24); [s.spin(x, v, [(r, y - .3), (r + .3, y - .2), (r + .3, y + .05), (r, y + .1)], O, 2, 24) for y in [gf + f * fh for f in range(n + 1)] + [y1 - 2.6]]; w = s.part(s.around(x, v, r + .03, 12)); [w.pane(a + .22, b - .22, gf + f * fh + .7, gf + f * fh + 3.3, .0, 'arch3') for f in range(n + 1) for i, (a, b) in enumerate(w.E) if w.fn[i][0] < .3 and (i % 2 or not far)]
        s.spin(x, v, [(r, y1 - .4), (r + .9, y1), (r + .9, y1 + .3), (r - .1, y1 + .5)], O, 2, 24); s.dome(x, v, y1 + .5, r - .1, 4.9, RED, 2, 24, 'onion')
    s.out(z(-7), z(7), 4.6, 5.0, 5.6, None, O, 2); [s.spin(-5.2, v, [(.34, 0), (.30, .5), (.26, 4.2), (.4, 4.6)], O, 2, 12) for v in (-6.5, -2.2, 2.2, 6.5)]; s.up = top; return s.done()


def spire(s, x, z, y, r, h, tint, n=8, hooks=0, trim=None):
    """A tall stone point, with little leaves up its edges."""
    s.prism(x, z, [(r, y), (.06, y + h)], tint, 18, n); th = np.pi / n + np.arange(n) * 2 * np.pi / n
    if hooks and not s.far:
        for a in th:
            for k in np.linspace(.05, .88, hooks): e, g = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)]); q, Y = r * (1 - k), y + k * h; f = lambda u, v, w: (x + e[0] * u + g[0] * w, v, z + e[1] * u + g[1] * w); [s.quad(f(q - .1, Y - .1, d * .12), f(q + .34, Y + .30, 0), f(q + .20, Y + .48, 0), f(q - .1, Y + .42, d * .12), (g[0] * d, .3, g[1] * d), [(0, 0), (.3, 0), (.3, .3), (0, .3)], trim or s.O, 2) for d in (-1, 1)]
    if not s.far: s.spin(x, z, [(.10, y + h - .6), (.28, y + h - .2), (.10, y + h + .2), (.02, y + h + 1.4)], trim or s.O, 2, 6)


def clocktower(far):
    """University clock tower: a gothic hall with steep tiled roof, and a tower of 72 metres with four clock faces."""
    T, O, D2 = (.60, .46, .28), (.78, .68, .50), (.36, .24, .15); D, W = 30., 34.; s = P(RECT(D, W), 3, far, T, O); RED = (.33, .115, .065); h1, h2, top = 5.6, 11.2, 14.6
    for e in range(4):
        a, b = s.E[e]; n = int((b - a) / 4.1); g = np.linspace(a + .7, b - .7, n + 1); s.wall(a, a + .7, 0, top); s.wall(b - .7, b, 0, top)
        for i, (p, q) in enumerate(zip(g[:-1], g[1:])):
            m = (p + q) / 2; s.hole(p, q, 0, h1, 1.42, 2.7, 2.0, deep=2.0 if e == 1 else .5, back='arch3' if i != n // 2 else 'lobby', inside=(.5, .42, .3), ik=2, id=None if i != n // 2 else 252); s.rim(m, 1.42, 2.7, 2.0, .36, .1, O, D2, y0=.0); s.hole(p, q, h1, h2, 1.15, h1 + 3.1, 1.75, deep=.45, sill=h1 + 1.0, back='arch3'); s.rim(m, 1.15, h1 + 3.1, 1.75, .3, .1, O, D2, y0=h1 + 1.0); s.wall(p, q, h2, top); s.fret(m - 1.2, m + 1.2, h2 + .7, top - .8, .03, 2)
            if not far and i: s.band(p - .32, p + .32, 0, top - .6, .55, T, under=False, kind=18); s.band(p - .32, p + .32, 0, h1, .9, T, under=False, kind=18); s.band(p - .4, p + .4, h1 - .1, .3, .95, O, kind=2)
    L = s.len; s.band(0, L, -.2, 1.0, .25, O, ends=False, under=False, kind=2); [s.band(0, L, y, .28, .22, O, ends=False, kind=2) for y in (h1, h2)]; s.brackets(0, L, top, .85, .2, .5, .6); s.band(0, L, top, .3, .7, O, ends=False, kind=2); s.rail(0, L, top + .3, 1.0, .2, id=2); s.gable(1, D - 1, -W / 2 + .6, W / 2 - .6, top + .3, 10.5, RED, 'z', .2, (T, 18))
    for z in (-W / 2 + 1, W / 2 - 1):
        for x in (1., D - 1.): s.prism(x, z, [(1.1, 0), (1.1, top + 2.4)], T, 18); s.prism(x, z, [(1.1, top + 2.4), (1.4, top + 2.6), (1.4, top + 2.9), (1.0, top + 3.1)], O, 2); spire(s, x, z, top + 3.1, 1.0, 4.6, T)
    # the tower
    cx, cz, r = 6.2, 12., 5.; c = s.part(BOX(cx - r - 2, cx + r - 2, cz - r, cz + r)); cx -= 2; Y = [0, 9.5, 17.5, 25.5, 34.]
    for a, b in c.E:
        m = (a + b) / 2
        for i, (y0, y1) in enumerate(zip(Y[:-1], Y[1:])):
            if i == 0: c.hole(a, b, y0, y1, 1.9, 4.6, 2.9, deep=.9, back='lobby', id=252); c.rim(m, 1.9, 4.6, 2.9, .5, .14, O, D2, y0=0)
            else:
                for q, g0, g1 in ((m - 1.55, a, m), (m + 1.55, m, b)): c.hole(g0, g1, y0, y1, .85, y0 + 5.0, 1.5, m=q, deep=.5, sill=y0 + 1.6, back='arch3'); c.rim(q, .85, y0 + 5.0, 1.5, .26, .1, O, D2, y0=y0 + 1.6)
            c.band(a, b, y1 - .35, .35, .35, O, ends=False, kind=2)
    for x in (cx - r, cx + r):
        for z in (cz - r, cz + r): s.prism(x, z, [(1.15, 0), (1.15, 9.3), (1.0, 9.6), (1.0, 25.4), (.85, 25.7), (.85, 34.2)], T, 18); [s.prism(x, z, [(1.0, y - .3), (1.3, y - .1), (1.3, y + .15), (1.0, y + .3)], O, 2) for y in Y[1:]]; s.prism(x, z, [(.85, 34.2), (.85, 47.5)], T, 18); s.prism(x, z, [(.85, 47.5), (1.15, 47.7), (1.15, 48), (.8, 48.2)], O, 2); spire(s, x, z, 48.2, .8, 6.2, T, hooks=5)
    r = 4.3; c = s.part(BOX(cx - r, cx + r, cz - r, cz + r)); s.brackets
    for e, (a, b) in enumerate(c.E):
        m = (a + b) / 2; N = c.fn[e]; p, _ = c.at(m, .16); t = np.array([-N[1], N[0]]); t = -t if t @ (c.at(m + .1)[0] - c.at(m)[0]) < 0 else t; c.wall(a, b, 34, 50.6); c.fret(m - 3, m + 3, 34.8, 37, .03, 3, cell=1.1); c.clock(p, t, N, 2.75, 41.2); c.band(a + .8, b - .8, 37.5, .35, .3, O, kind=2); c.band(a + .8, b - .8, 44.6, .35, .3, O, kind=2); [c.band(m + k * 3.15 - .22, m + k * 3.15 + .22, 37.8, 6.8, .24, O, kind=2, under=False) for k in (-1, 1)]
        for q in (-1.9, 0, 1.9): c.pane(m + q - .62, m + q + .62, 45.5, 49.2, .03, 'arch3'); c.rim(m + q, .62, 48.3, 1.0, .2, .12, O, D2, y0=45.5)
    c.band(0, c.len, 50.3, .4, .7, O, ends=False, kind=2); c.brackets(0, c.len, 50.3, .8, .2, .6, .6); c.rail(0, c.len, 50.7, 1.1, .5, id=2); s.lid(50.7, [(cx - r, cx + r, cz - r, cz + r)], T, 18); s.prism(cx, cz, [(3.9, 50.7), (3.9, 57.4)], T, 18); o = s.part(s.around(cx, cz, 3.92, 8)); [(o.pane(sum(q) / 2 - .75, sum(q) / 2 + .75, 52.2, 56, .02, 'arch3'), o.rim(sum(q) / 2, .75, 55.0, 1.2, .25, .12, O, D2, y0=52.2)) for q in o.E]
    s.prism(cx, cz, [(3.9, 57.4), (4.4, 57.7), (4.4, 58.1), (3.7, 58.4)], O, 2); spire(s, cx, cz, 58.4, 3.7, 13.4, V(T, .95), hooks=9); s.up = top; return s.done()


def museum(far):
    """A hall under a great white dome, in yellow and blue-grey stone, with a garden front of arches."""
    T, O, B = (.55, .43, .27), (.76, .68, .53), (.30, .30, .30); D, W = 26., 40.; s = P(RECT(D, W), 4, far, T, O); WH = (.74, .72, .66); gf, fh, top = 5.2, 4.9, 15.
    for e in range(4):
        a, b = s.E[e]; n = int(round((b - a) / 3.9)) | 1; g = np.linspace(a + .6, b - .6, n + 1); s.wall(a, a + .6, 0, top); s.wall(b - .6, b, 0, top)
        for i, (p, q) in enumerate(zip(g[:-1], g[1:])):
            m = (p + q) / 2; s.hole(p, q, 0, gf, 1.35, 2.5, 1.55, deep=1.8 if e == 1 else .4, back='arch3' if i != n // 2 else 'lobby', inside=(.55, .48, .36), ik=2); s.rim(m, 1.35, 2.5, 1.55, .3, .09, O, B, y0=0); s.hole(p, q, gf, gf + fh, 1.2, gf + 2.5, 1.35, deep=.4, sill=gf + .9, back='arch2'); s.rim(m, 1.2, gf + 2.5, 1.35, .26, .09, O, B); s.bays(p, q, gf + fh, top, 'sash1', .9, depth=.14, trim=O)
            if e == 1 and not far: s.out(m - 1.5, m + 1.5, gf + .02, gf + .2, .8, None, O, 2); s.fret(m - 1.5, m + 1.5, gf + .2, gf + 1.05, .78, 0, O)
    L = s.len; s.band(0, L, -.2, .9, .25, B, ends=False, under=False, kind=2); [s.band(0, L, y - .1, .26, .22, O, ends=False, kind=2) for y in (gf, gf + fh)]; s.brackets(0, L, top, .9, .2, .55, .8); s.band(0, L, top, .3, 1.0, O, ends=False, kind=2); s.merlons(0, L, top + .3, 1.3, .85, .9, .3, O, 2); s.lid(top + .3, [(0, D, -W / 2, W / 2)], (.45, .40, .33))
    # a tall porch in the middle
    c = s.part(BOX(-3.2, 4, -5.4, 5.4)); a, b = c.E[1]; m = (a + b) / 2; c.hole(a, b, 0, 12.4, 2.9, 6.0, 3.9, deep=2.6, back='lobby', inside=(.6, .5, .36), id=252, n=18); c.rim(m, 2.9, 6.0, 3.9, .5, .14, O, B, y0=0); c.wall(a, b, 12.4, 17.4); [c.wall(*c.E[e], 0, 17.4) for e in (0, 2)]; c.fret(m - 4.2, m + 4.2, 13.2, 16.3, .03, 3, cell=1.55); c.wall(m - 2.9, m + 2.9, 3.3, 9.9, -2.55, (.16, .12, .08), 2); c.band(0, c.len, 17.4, .35, .9, O, ends=False, kind=2); c.brackets(0, c.len, 17.4, .9, .2, .6, .7); c.merlons(0, c.len, 17.75, .9, .6, .9, .3, O, 2); c.lid(17.7, [(-3.2, 4, -5.4, 5.4)], (.45, .4, .33)); [c.wall(*c.E[3], 15, 17.4)]
    for z in (-5.4, 5.4): s.prism(-3.2, z, [(.8, 0), (.8, 19.2)], T, 18); s.prism(-3.2, z, [(.8, 19.2), (1.15, 19.4), (1.15, 19.7), (.75, 19.9)], O, 2); s.kiosk(-3.2, z, 19.9, .8, 1.5, O, WH, 6)
    x, r, d = D / 2, 8., top + .3; s.prism(x, 0, [(9.2, d), (9.2, d + 1.8)], T, 18, 16); s.prism(x, 0, [(9.2, d + 1.8), (9.6, d + 2.0), (9.6, d + 2.2), (r, d + 2.3)], O, 2, 16); s.prism(x, 0, [(r, d + 2.3), (r, d + 7.4)], T, 18, 16); o = s.part(s.around(x, 0, r + .02, 16)); [(o.pane(sum(q) / 2 - .95, sum(q) / 2 + .95, d + 3, d + 6.6, .0, 'arch3'), o.rim(sum(q) / 2, .95, d + 5.5, 1.1, .26, .14, O, B, y0=d + 3)) for q in o.E]
    s.prism(x, 0, [(r, d + 7.4), (r + .9, d + 7.8), (r + .9, d + 8.1), (r - .2, d + 8.4)], O, 2, 16); s.dome(x, 0, d + 8.4, r + .1, 11.2, WH, 2, 32, 'onion')
    for z in (-W / 2 + 3, W / 2 - 3):
        for v in (3., D - 3.): s.kiosk(v, z, top + .3, 1.9, 2.9, O, WH)
    for z in (-10.5, 10.5): s.kiosk(3., z, top + .3, 1.3, 2.2, O, WH)
    s.up = top; return s.done()


def fountain(far):
    """A carved stone fountain in the middle of a square: basins, four seated figures, a standing one on top."""
    s = P(RECT(1, 1), 5, far, (.66, .60, .48), (.72, .67, .56)); T, O = s.T, s.O; s.up = 8; s.hard = [1]
    s.spin(0, 0, [(7.3, -.2), (7.3, .12), (6.9, .14)], (.45, .41, .35), 2, 32); s.spin(0, 0, [(6.6, .1), (6.75, .35), (6.55, .75), (6.7, .92), (6.1, .94), (6.0, .6)], O, 2, 40); s.spin(0, 0, [(6.05, .62), (0, .625)], (1, 1, 1), 14, 32)
    s.prism(0, 0, [(2.3, .5), (2.3, 1.1), (1.9, 1.2), (1.75, 3.0), (2.1, 3.15), (2.1, 3.4), (1.5, 3.5)], T, 2, 8); s.spin(0, 0, [(.9, 3.3), (1.3, 3.55), (2.7, 3.95), (2.95, 4.2), (2.8, 4.22), (1.2, 4.05)], O, 2, 32); s.spin(0, 0, [(2.72, 4.14), (0, 4.145)], (1, 1, 1), 14, 24); s.spin(0, 0, [(.8, 4.0), (.55, 4.5), (.6, 5.3), (.9, 5.5), (.9, 5.7), (.55, 5.8), (.5, 6.3), (.8, 6.4), (.8, 6.55), (0, 6.56)], O, 2, 20); s.figure(0, 6.55, 0, 1.25, np.pi / 2, V(O, 1.02))
    for i in range(4):
        a = i * np.pi / 2; x, z = np.cos(a), np.sin(a); s.figure(x * 2.35, 1.1, z * 2.35, 1.35, -a - np.pi / 2, V(O, .95), 'sit'); s.prism(x * 2.5, z * 2.5, [(.75, .5), (.7, 1.3), (0, 1.35)], T, 2, 6)
        if not far: b = a + np.pi / 4; x, z = np.cos(b), np.sin(b); s.spin(x * 2.2, z * 2.2, [(.1, 1.7), (.5, 1.9), (.85, 2.25), (.8, 2.27), (0, 2.1)], O, 2, 12)
    w = (.72, .80, .84)
    if not far:
        for i in range(8):   # thin arcs of water
            a = i * np.pi / 4 + .39; p = [(2.7 + 2.9 * t, 4.2 + .55 * np.sin(t * 1.9) - 3.9 * t * t, 0) for t in np.linspace(0, 1, 7)]; [s.bar((np.cos(a) * u[0], u[1], np.sin(a) * u[0]), (np.cos(a) * v[0], v[1], np.sin(a) * v[0]), .07, .07, w, 2) for u, v in zip(p[:-1], p[1:])]
    return s.done()


def terminus(far):
    """The great railway station: two floors of pointed arcades, gabled towers, a ribbed dome with a figure on top."""
    T, O, B, RED = (.52, .385, .225), (.74, .62, .44), (.30, .19, .12), (.30, .10, .06); D, W = 22., 116.; s = P(RECT(D, W), 6, far, T, O); u0, u1 = s.E[1]; z = lambda q: u0 + W / 2 + q; h1, h2, top = 5.6, 12.2, 20.6; B_ = 3.95
    runs = [(-45.9, -35.4), (-24.6, -11.), (11., 24.6), (35.4, 45.9)]; runs = [(-47, -35), (-25, -11), (11, 25), (35, 47)]
    for r0, r1 in runs:
        n = int(round((r1 - r0) / 3.5)); g = np.linspace(z(r0), z(r1), n + 1)
        for i, (p, q) in enumerate(zip(g[:-1], g[1:])):
            m = (p + q) / 2; s.hole(p, q, 0, h1, 1.3, 2.6, 2.0, deep=2.6, back='arch3' if i % 2 else 'lobby', inside=(.5, .4, .27), ik=2); s.rim(m, 1.3, 2.6, 2.0, .34, .12, O, B, y0=0); s.hole(p, q, h1, h2, 1.2, h1 + 3.0, 2.1, deep=2.0, sill=h1 + .1, back='arch2', inside=(.5, .4, .27), ik=2); s.rim(m, 1.2, h1 + 3.0, 2.1, .32, .12, O, B, y0=h1 + 1.1); s.fret(m - 1.2, m + 1.2, h1 + .1, h1 + 1.1, -.1, 2)
            s.wall(p, q, h2, top); [(s.pane(m + k - .5, m + k + .5, h2 + 1.5, h2 + 5.6, .02, 'arch3'), s.rim(m + k, .5, h2 + 4.9, .85, .2, .12, O, B, y0=h2 + 1.5)) for k in (-.75, .75)]; s.fret(m - 1.3, m + 1.3, h2 + .35, h2 + 1.2, .04, 2)
            if not far: s.band(p - .28, p + .28, 0, top, .45, T, under=False, kind=18); [s.band(p - .36, p + .36, y, .28, .6, O, kind=2) for y in (h1, h2)]
    for e in (0, 2, 3):
        a, b = s.E[e]; n = max(3, int((b - a) / 4.4)); g = np.linspace(a, b, n + 1)
        for p, q in zip(g[:-1], g[1:]): m = (p + q) / 2; s.hole(p, q, 0, h1, 1.3, 2.6, 2.0, deep=.5, back='arch3'); s.bays(p, q, h1, h2, 'arch2', 1.2, depth=.2, trim=O); s.bays(p, q, h2, top, 'arch3', 2., depth=.2, trim=O)
    L = s.len; s.band(0, L, -.2, .9, .3, B, ends=False, under=False, kind=2); [s.band(0, L, y - .12, .3, .3, O, ends=False, kind=2) for y in (h1, h2)]; s.brackets(u0, u1, top, .9, .22, .7, .8); s.band(0, L, top, .35, 1.0, O, ends=False, kind=2); s.rail(0, L, top + .35, 1.1, .35, id=2); s.lid(top + .3, [(0, D, -W / 2, W / 2)], (.4, .33, .26))
    for a, b in ((-47, -35), (-25, -11), (11, 25), (35, 47)): s.gable(2, D - 2, a, b, top + .35, 6.6, RED, 'z', .0)
    # gabled towers
    for v, w, H_ in ((-52.2, 11.4, 23.5), (-30, 10, 21.5), (30, 10, 21.5), (52.2, 11.4, 23.5)):
        c = s.part(BOX(-1.6, 9, v - w / 2, v + w / 2)); a, b = c.E[1]; m = (a + b) / 2
        for e in (0, 2, 3): c.wall(*c.E[e], 0 if e != 3 else top, H_)
        for q in (-.25, .25): c.hole(*sorted((m, a if q < 0 else b)), 0, h1, 1.35, 2.5, 2.2, m=m + q * w * .96, deep=1.4, back='lobby' if q < 0 else 'arch3', inside=(.5, .4, .27), ik=2); c.rim(m + q * w * .96, 1.35, 2.5, 2.2, .34, .12, O, B, y0=0)
        c.hole(a, b, h1, h2 + 2.2, 2.6, h1 + 3.2, 3.9, deep=.5, sill=h1 + 1., back=(.1, .07, .05)); c.rim(m, 2.6, h1 + 3.2, 3.9, .5, .16, O, B, y0=h1 + 1.); [c.pane(m + k * 1.72 - .78, m + k * 1.72 + .78, h1 + 1., h1 + 4.1, -.4, 'arch3') for k in (-1, 0, 1)]; c.pane(m - 1.2, m + 1.2, h1 + 4.3, h1 + 6.3, -.4, 'arch2')
        c.wall(a, b, h2 + 2.2, H_); [(c.pane(m + k * 2.1 - .75, m + k * 2.1 + .75, h2 + 3.6, H_ - 1.5, .02, 'arch3'), c.rim(m + k * 2.1, .75, H_ - 2.7, 1.2, .26, .12, O, B, y0=h2 + 3.6)) for k in (-1, 0, 1)]; [c.band(0, c.len, y - .1, .34, .35, O, ends=False, kind=2) for y in (h1, h2 + 2.2)]; c.band(0, c.len, H_, .35, .5, O, ends=False, kind=2)
        R = H_ + .35; k = 7.6; s.quad((-1.6, R, v - w / 2), (-1.6, R, v + w / 2), (-1.6, R + k, v), (-1.6, R + k, v), (-1, 0, 0), [(0, 0), (w, 0), (w / 2, k), (w / 2, k)], T, 18); s.gable(-1.5, 9, v - w / 2, v + w / 2, R, k, RED, 'x', .25, (T, 18)); X, Y, a_, b_ = WIN['arch3'][:4]; s.quad((-1.66, R + .8, v - .9), (-1.66, R + .8, v + .9), (-1.66, R + 4.1, v + .9), (-1.66, R + 4.1, v - .9), (-1, 0, 0), [(X, Y - b_), (X + a_, Y - b_), (X + a_, Y), (X, Y)], W1, 1, 7); [s.bar((-1.75, R - .1, v + h * (w / 2 + .2)), (-1.75, R + k + .1, v), .55, .4, O) for h in (-1, 1)]; s.finial(-1.7, v, R + k, .3, O, 2)
        for h in (-1, 1): x = -1.6; q = v + h * w / 2; s.prism(x, q, [(.95, 0), (.95, H_ + 2.2)], T, 18); [s.prism(x, q, [(.95, y - .2), (1.2, y), (1.2, y + .25), (.95, y + .4)], O, 2) for y in (h1, h2 + 2.2, H_)]; s.prism(x, q, [(.95, H_ + 2.2), (1.25, H_ + 2.4), (1.25, H_ + 2.7), (.9, H_ + 2.9)], O, 2); spire(s, x, q, H_ + 2.9, .9, 5.2, T, hooks=3)
    # the middle
    c = s.part(BOX(-3.5, 16, -10, 10)); a, b = c.E[1]; m = (a + b) / 2; H_ = 30.
    for e in (0, 2, 3): c.wall(*c.E[e], 0 if e != 3 else top, H_)
    c.hole(a, b, 0, 11.4, 3.4, 5.2, 4.9, deep=2.2, back=(.09, .065, .045), inside=(.5, .4, .27), n=18); c.rim(m, 3.4, 5.2, 4.9, .6, .2, O, B, y0=0); [c.pane(m + k * 2.2 - 1, m + k * 2.2 + 1, 0, 4.4, -2.1, 'lobby', W1, 252) for k in (-1, 0, 1)]; [(c.hole(*q, 11.4, 20.6, 1.5, 15.2, 2.7, deep=.6, sill=12.6, back='arch3'), c.rim(sum(q) / 2, 1.5, 15.2, 2.7, .4, .14, O, B, y0=12.6)) for q in ((a, a + 5.2), (a + 5.2, b - 5.2), (b - 5.2, b))] if 0 else [(c.hole(a + i * 5, a + i * 5 + 5, 11.4, 20.6, 1.5, 15.2, 2.7, deep=.6, sill=12.6, back='arch3'), c.rim(a + i * 5 + 2.5, 1.5, 15.2, 2.7, .4, .14, O, B, y0=12.6)) for i in range(4)]
    c.wall(a, b, 20.6, H_); c.clock(c.at(m, .18)[0], (0, 1), (-1, 0), 2.7, 25.6); [(c.pane(m + k - .9, m + k + .9, 22.6, 27.6, .02, 'arch3'), c.rim(m + k, .9, 26.4, 1.5, .3, .14, O, B, y0=22.6)) for k in (-6.3, 6.3)]; [c.band(0, c.len, y, .36, .4, O, ends=False, kind=2) for y in (11.2, 20.6)]; c.brackets(0, c.len, H_, 1., .26, .8, .9); c.band(0, c.len, H_, .4, 1.1, O, ends=False, kind=2); c.rail(0, c.len, H_ + .4, 1.2, .4, id=2); c.lid(H_ + .4, [(-3.5, 16, -10, 10)], (.4, .33, .26)); x = 6.2
    s.prism(x, 0, [(8., H_ + .4), (8., H_ + 7.6)], T, 18, 8); o = s.part(s.around(x, 0, 8.02, 8)); [(o.hole(q[0] + .1, q[1] - .1, H_ + .5, H_ + 7.5, 1.25, H_ + 4.0, 2.0, m=sum(q) / 2 + k, deep=.3, sill=H_ + 1.6, back='arch3') if 0 else o.pane(sum(q) / 2 + k - .95, sum(q) / 2 + k + .95, H_ + 1.6, H_ + 6.0, .02, 'arch3'), o.rim(sum(q) / 2 + k, .95, H_ + 4.7, 1.6, .3, .16, O, B, y0=H_ + 1.6)) for q in o.E for k in (-1.45, 1.45)]
    s.prism(x, 0, [(8., H_ + 7.6), (8.9, H_ + 8.0), (8.9, H_ + 8.4), (7.9, H_ + 8.7)], O, 2, 8); R_ = np.array([(1, 0), (1.0, .10), (.965, .25), (.885, .42), (.75, .60), (.56, .76), (.34, .89), (.16, .97)]) * [7.9, 13.4]; Y = H_ + 8.7; s.prism(x, 0, [(a, Y + b) for a, b in R_], (.47, .40, .29), 18, 8)
    for i in range(8): a = np.pi / 8 + i * np.pi / 4; [s.bar((x + np.cos(a) * p[0], Y + p[1], np.sin(a) * p[0]), (x + np.cos(a) * q[0], Y + q[1], np.sin(a) * q[0]), .5, .42, O) for p, q in zip(R_[:-1], R_[1:])] if not far else 0
    s.prism(x, 0, [(1.3, Y + 12.9), (1.7, Y + 13.3), (1.7, Y + 13.7), (1.1, Y + 13.9), (1.1, Y + 16.2), (1.5, Y + 16.4), (1.5, Y + 16.7), (0, Y + 16.72)], O, 2, 8); s.figure(x, Y + 16.7, 0, 2.4, np.pi / 2, V(O, .9))
    for h in (-10, 10):
        for v in (-3.5, 16): s.prism(v, h, [(1.4, 0), (1.4, H_ + 3.4)], T, 18); [s.prism(v, h, [(1.4, y - .2), (1.75, y), (1.75, y + .3), (1.4, y + .5)], O, 2) for y in (11.2, 20.6, H_)]; s.prism(v, h, [(1.4, H_ + 3.4), (1.8, H_ + 3.7), (1.8, H_ + 4.1), (1.3, H_ + 4.3)], O, 2); spire(s, v, h, H_ + 4.3, 1.3, 7.2, T, hooks=5)
    s.up = top; return s.done()


def annexe(far):
    """The hotel's tower block."""
    return homes.tower(27, 26, 18, 21, 2 if far else False, 1, 0, plans=('wbbw', 'wvw', 'wbw'), crown='frame', fh=3.15, low=3)


FAM = {'fort': [('pgate', gateway), ('pgrand', grand), ('pannexe', annexe), ('pclock', clocktower), ('pdome', museum), ('pfount', fountain), ('pterm', terminus)]}


SOFT = set()   # models that bring their own shade


def one(job):
    f, i = job; name, make = FAM[f][i]; r = []
    for far in (False, True):
        H.PLAN = None; M = make(far); lo, hi = M[0].min(0), M[0].max(0); plan = (H.PLAN or [float(hi[2] - lo[2]), float(hi[0] - lo[0]), float(hi[1])]) if not far else plan; r.append((M, M[6] if name in SOFT else shade(M, rays=64 if not far else 40)))
    return f, name, r, plan


def build(fam):
    from multiprocessing import Pool
    T0 = time.time(); jobs = [(f, i) for f in fam for i in range(len(FAM[f]))]; got = {f: {} for f in fam}; plan = {f: {} for f in fam}
    with Pool(4) as p:
        for f, name, r, pl in p.imap_unordered(one, jobs): got[f][name] = r; plan[f][name] = pl
    for f in fam: pack([(n, got[f][n]) for n, _ in FAM[f]], f'{out}/p-{f}.bin', plan=plan[f])
    print(round(time.time() - T0, 1), 's')


if __name__ == '__main__': build(sys.argv[2:] or list(FAM))
