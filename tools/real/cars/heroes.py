"""The cars you can drive, besides the Bijli V12: python heroes.py name [cell] [body triangles] [out] -> <out>.npz + .wheels
   Same digital clay as the traffic, but with see-through glass, a cabin, real lamps, chrome and its own extras.
   Every shape, name and badge is invented."""
import sys, time, pickle, numpy as np
from carkit import *
from ordinary import Car, C, I, base, hyp, drop, ribbon, calm, pd, weld, tyre, boxy, suv, polkit
from wheels import rim, barrel, disc, caliper

FONT = HERE + '/../../../fonts/teko-latin-700-normal.woff2'
circ = lambda n=20, r=1.: np.stack([r * np.cos(np.linspace(0, 2 * np.pi, n, endpoint=False)), r * np.sin(np.linspace(0, 2 * np.pi, n, endpoint=False))], 1)


class Hero(Car):
    """solids: [(function, join radius)] added on. cuts: [(name, function, edge radius, material)] taken out. side/top: small changes to the flanks and bonnet."""
    solids, cuts, sadd, tadd, pocket, roofm, bandy = [], [], None, None, None, 'paint2', None
    def wall(s, x, y, z): q = Car.wall(s, x, y, z); return q - s.sadd(y, z) if s.sadd else q
    def skin(s, x, y, z):
        h = s._hood(z) + (s.tadd(x, z) if s.tadd else 0); t = (y - h + s.dome * x * x + np.where(x > .5, .5 * (x - .5) ** 2, 0)) / hyp(s._hood(z, 1), 2 * s.dome * x); n, e = s.ends(x, y, z)
        f = rmax(s.wall(x, y, z), t, s.round); f = rmax(f, n, s.nround); f = rmax(f, e, s.tround); f = rmin(f, s.cabin(x, y, z, e), s.join)
        for g, r in s.solids: f = rmin(f, g(s, x, y, z), r)
        return f, n, e
    nround, tround = .045, .035
    def solid(s, x, y, z, full=False):
        x, y, z = np.broadcast_arrays(np.abs(x), y, z); o, f, n, e, wells, belly = Car.solid(s, x, y, z, True); k = {}
        for name, g, r, m in s.cuts: v = g(s, x, y, z, n, e); k[name] = v; o = rmax(o, -v, r)
        return (o, f, n, e, wells, belly, k) if full else o


def prism(a, b, pts, near, k, r=.006):
    """Inside an outline and less than k below a surface (near is 0 on it)."""
    near = np.asarray(near); w = (near > -k - .05) & (near < .06); o = np.full(near.shape, .2)
    if w.any(): o[w] = -poly_dist(np.broadcast_to(a, near.shape)[w], np.broadcast_to(b, near.shape)[w], pts)
    return rmax(o, -near - k, r)


def body(c, h, tris, err=.005):
    """Mesh the shape, cut it into paint, glass, lamps and trim. Windows are real glass here."""
    f = lambda x, y, z: c.solid(x, y, z); v, t = mesh(f, ((-h * 1.43, c.hw + .09), (c.low - .05, c.H + .05), (c.Z0 - .08, c.Z1 + .08)), h); v, n = snap(f, v, 2); v, t, s, _, (n,) = split(v, t, v[:, 0] - 1e-5, (n,)); v, t, (n,) = compact(v, t[s], (n,)); edge = v[:, 0] < 2e-5; v[edge, 0] = 0; n[edge, 0] = 0; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); W = c.win; mid = c.mid

    def size(k, v, n):
        x, y, z = v.T; fr, bk = x + (z - c.Z0), x + (c.Z1 - z); side = lambda p: np.where((x > c.hw * .55) & (y > c.belt - .2), pd(z, y, p), -.05)
        if k.startswith('cut:'): o, f_, nn, e, w, b, K = c.solid(x, y, z, True); return -f_ - K[k[4:]] - .0045 + 0 * x
        if k == 'dark': o, f_, nn, e, w, b, K = c.solid(x, y, z, True); return np.maximum(-w - .006 - 0 * x, b + .004)
        if k.startswith('side') or k == 'pillar': return side(W[k])
        if k in ('screen', 'cowl'): return np.where((z < mid) & (y > c.belt - .12) & (x < c.hw), pd(x, y, W[k]), -.05)
        if k in ('rear', 'rearb'): return np.where((z > mid) & (y > c.belt - .25), pd(x, y, W[k]), -.05)
        if k in ('tailp', 'tailp2', 'tailp3', 'btrim'): return np.where(z > mid, pd(bk, y, W[k]), -.05)
        if k == 'flame': return np.where((x > c.hw * .6) & (y < c.belt - .02), pd(z, y, W[k]), -.05)
        if k == 'roofp': return y - c.roofline - 0 * x
        if k == 'stripe': return np.where((n[:, 1] > .35) | (z > c.Z1 - .5) & (y > .70), np.minimum(x - c.stripe[0], c.stripe[1] - x), -.05)
        if k == 'skirt': return c.skirt - y + 0 * x
        if k == 'band': return np.where(x > c.hw * .7, np.minimum.reduce([y - c.bandy[0], c.bandy[1] - y, z - c.Z0 - .34, c.Z1 - .20 - z]), -.05)
        return np.where(z < mid, pd(fr, y, W[k]), -.05)
    mat = np.full(len(t), 'paint', object); R = [('dark', 'trim', 'paint')] + [('cut:' + q[0], q[3], 'paint') for q in c.cuts] + ([('stripe', 'paint2', 'paint')] if getattr(c, 'stripe', None) else []) + ([('band', 'navy', 'paint')] if c.bandy else []) + ([('skirt', 'trim', 'paint')] if c.skirt else []) + ([('roofp', c.roofm, 'paint')] if c.roofline else []) + [(k, to, over) for k, to, over in (('flame', 'paint2', 'paint'), ('btrim', 'trim', 'paint'), ('intake', 'trim', 'paint'), ('grille', 'panel', 'paint'), ('cowl', 'gloss', 'paint'), ('cowl', 'gloss', c.roofm), ('screen', 'glass', 'gloss'), ('rearb', 'gloss', 'paint'), ('rearb', 'gloss', c.roofm), ('rear', 'glass', 'gloss'), ('side', 'gloss', 'paint'), ('side', 'gloss', c.roofm), ('side1', 'glass', 'gloss'), ('side2', 'glass', 'gloss'), ('side3', 'glass', 'gloss'), ('lampf', 'lampf', 'paint'), ('blink', 'amber', 'paint'), ('tailp', 'tail', 'paint'), ('tailp2', 'white0', 'tail'), ('tailp3', 'amber', 'tail')) if k in W]
    for k, to, over in R:
        g = size(k, v, n); g = calm(v, t, g) if k == 'dark' or k.startswith('cut:') else g; g = np.where(np.abs(g) < h * .12, 1e-9, g); v, t, s, par, (n,) = split(v, t, g, (n,)); mat = mat[par]; mat[s & (mat == over)] = to; v, t, n, mat = weld(v, t, n, mat)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); inn = np.zeros(len(v)); dep = lambda q, d, w: d * smooth(q / w)
    for k, d in (('screen', .004), ('rear', .004), ('side1', .006), ('side2', .006), ('side3', .006), ('grille', .022), ('intake', .030)):
        if k in W: inn = np.maximum(inn, dep(size(k, v, n), d, .010))
    pocket = mat == 'lampf' if c.pocket else np.zeros(len(mat), bool); lens = (v.copy(), t[pocket], n.copy())
    if c.pocket: lp = smooth(size('lampf', v, n) / .012); v = v - n * inn[:, None] + np.array(c.pocket) * lp[:, None]; inn = np.maximum(inn, lp); mat[pocket] = 'gloss'
    else: v = v - n * inn[:, None]
    moved = inn > 1e-6; m = normals(v, t); near = np.zeros(len(v), bool); near[t[moved[t].any(1)].ravel()] = True; n = np.where(near[:, None], m, n); n[v[:, 0] == 0, 0] = 0; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    K = Kit(); parts, log = slim_parts(v, t, n, mat, tris, err, .28)
    if 'trim' in parts: # dark skins under the car need few triangles
        a, b, q, _ = parts['trim']; other = np.concatenate([parts[m][0] for m in parts if m != 'trim']); near = set(map(tuple, np.round(other, 6))); lock = np.array([tuple(p) in near for p in np.round(a, 6)]); o, l = slim(a, b, q, max(tris // 12, 200), .04, [.12] * 3, lock); a, o, (q,) = compact(a, o, (q,)); parts['trim'] = (a, o, q, None)
    for m, (a, b, q, _) in parts.items(): K.add(m, a, b, q)
    if c.pocket: a, b, q, _ = slim_parts(lens[0], lens[1], lens[2], np.full(len(lens[1]), 'lens', object), max(tris // 30, 60))[0]['lens']; K.add('lens', a - q * .0015, b, q)
    return K


def fix_line(a, b, n):
    """Make a strip's triangles face away from the skin it lies on."""
    k = len(a) // len(n); up = np.repeat(n, k, 0); q = b[(b < len(up)).all(1)]; fn = np.cross(a[q[:, 1]] - a[q[:, 0]], a[q[:, 2]] - a[q[:, 0]]); return b if (fn * up[q[:, 0]]).sum() > 0 else b[:, ::-1]


# ---------- small parts ----------
def block(x0, x1, y0, y1, z0, z1, r=.01, n=3):
    """A box with rounded upright corners seen from the front (the outline runs in x and y)."""
    q = round_rect(x1 - x0, y1 - y0, min(r, (x1 - x0) * .48, (y1 - y0) * .48), n) + [(x0 + x1) / 2, (y0 + y1) / 2]; e = min(r * .5, (z1 - z0) * .3, .008); c = np.array([(x0 + x1) / 2, (y0 + y1) / 2]); s = lambda k: (q - c) * (1 - k / np.maximum(np.abs(q - c).max(0), 1e-6)) + c
    rings = [np.stack([p[:, 0], p[:, 1], np.full(len(q), z)], 1) for p, z in ((s(e), z0), (q, z0 + e), (q, z1 - e), (s(e), z1))]; a, b = loft(rings); return flat(a, fix_out(a - a.mean(0), b), 50)
def pillow(x0, x1, y0, y1, z0, z1, r=.05, n=4): q = round_rect(x1 - x0, z1 - z0, r, n) + [(x0 + x1) / 2, (z0 + z1) / 2]; c = q.mean(0); e = min(r, (y1 - y0) * .45); s = lambda k: c + (q - c) * (1 - k / np.abs(q - c).max(0)); a, b = loft([np.stack([p[:, 0], np.full(len(q), y), p[:, 1]], 1) for p, y in ((s(e), y0), (s(e * .3), y0 + e * .3), (q, y0 + e), (q, y1 - e), (s(e * .3), y1 - e * .3), (s(e), y1))]); return flat(a, fix_out(a - a.mean(0), b), 60)
def tube(path, r, n=8, up=(0, 1, 0), caps=True): p = np.asarray(path, float); return flat(*sweep(p, circ(n) * (np.asarray(r)[:, None, None] if np.ndim(r) else r), up, caps), 60)
def lathed(K, m, profile, at, axis='z', seg=28, face=1, angle=40, tilt=None):
    """Add a turned part whose outside is the side you see when walking the profile from the centre outwards."""
    p = np.asarray(profile, float); v, t = lathe(p, seg); i = {'z': (1, 2, 0), 'x': (0, 1, 2), 'y': (1, 0, 2)}[axis]; v = v[:, i].copy(); ax = {'z': 2, 'x': 0, 'y': 1}[axis]; v[:, ax] *= face
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); d = np.diff(p, axis=0); want = np.repeat(np.stack([d[:, 1], -d[:, 0]], 1), seg, 0); want = np.concatenate([want, want]); c = v[t].mean(1); r = c.copy(); r[:, ax] = 0; r /= np.maximum(np.linalg.norm(r, axis=1, keepdims=True), 1e-9); w = r * want[:, 1:]; w[:, ax] += want[:, 0] * face
    flip = (fn * w).sum(1) < 0; t = np.where(flip[:, None], t[:, ::-1], t); a, b, n = flat(v, t, angle)
    if tilt is not None: a, n = a @ np.asarray(tilt).T, n @ np.asarray(tilt).T
    K.add(m, a + np.asarray(at, float), b, n); return K
def rot(axis, a): c, s = np.cos(a), np.sin(a); return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[axis])
def round_lamp(K, at, r, face=-1, lens=True, bulb=.30, bezel='chrome', seg=30, bowl=.62, light='white'):
    """A headlamp: bright ring, mirror bowl, bulb and a domed glass."""
    lathed(K, bezel, [(-.012, r), (.004, r), (.012, r * 1.04), (.014, r * 1.10), (.008, r * 1.17), (-.020, r * 1.20)], at, 'z', seg, face, 50)
    lathed(K, 'chrome', [(-r * bowl, .0), (-r * bowl * .92, r * .32), (-r * bowl * .62, r * .66), (-r * bowl * .22, r * .92), (-.002, r)], at, 'z', seg, face, 60); lathed(K, light, [(-r * .25, .0), (-r * .27, r * bulb * .6), (-r * .36, r * bulb), (-r * .55, r * bulb)], at, 'z', max(10, seg // 2), face, 60)
    if lens: lathed(K, 'lens', [(r * .20, .0), (r * .17, r * .45), (r * .09, r * .80), (.0, r * .995)], at, 'z', seg, face, 60)


def seat(K, x, y, z, w=.24, h=.60, lean=.24, m='seat', bucket=.05, head=True, tris=420):
    """A car seat: cushion, back with bolsters, headrest. y is the top of the cushion, z where the back starts."""
    def f(X, Y, Z):
        q = np.abs(X - x); base_ = rmax(rmax(q - w, np.abs(Y - (y - .06) - bucket * np.maximum(q - w * .55, 0) / w) - .065, .045), np.abs(Z - (z - .22)) - .25, .05); k = Z - z - lean * (Y - y) + bucket * np.maximum(q - w * .55, 0) / w * 1.2; b = rmax(rmax(q - w * (1 - .25 * np.maximum(Y - y - h * .55, 0) / h), np.abs(k) - .052, .045), np.maximum(Y - y - h, y - .12 - Y), .05); o = rmin(base_, b, .03)
        if head: kk = Z - z - lean * (Y - y) ; o = rmin(o, rmax(rmax(q - .12, np.abs(kk) - .042, .035), np.abs(Y - y - h - .11) - .075, .04), .006)
        return o
    a, b = mesh(f, ((x - w - .03, x + w + .03), (y - .2, y + h + .24), (z - .52, z + .36)), .012); a, c = snap(f, a, 2); q = slim_parts(a, b, c, np.full(len(b), m, object), tris, .03)[0]; K.add(m, *q[m][:3])


def driver(K, x, y, z, lean=.20, wheel=(0, .30, -.48), helmet='helmet', shirt='shirt', tris=900, r=.17, cap_=False):
    """Somebody at the wheel: helmet with a dark visor, jacket, arms out to the rim. x, y, z: the hip."""
    top = np.array([x, y + .46, z + lean * .46 + .02]); head = np.array([x, y + .665, z + lean * .42 - .01]); rim_ = np.array([x, y + wheel[1], z + wheel[2]])
    def cap(X, Y, Z, a, b, r0, r1): d = b - a; k = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1] + (Z - a[2]) * d[2]) / (d @ d), 0, 1); return np.sqrt((X - a[0] - d[0] * k) ** 2 + (Y - a[1] - d[1] * k) ** 2 + (Z - a[2] - d[2] * k) ** 2) - (r0 + (r1 - r0) * k)
    def torso(X, Y, Z):
        k = np.clip((Y - y) / .46, 0, 1); cz = z + lean * (Y - y); u = np.sqrt(((X - x) / (1.42 + .18 * k)) ** 2 + (Z - cz) ** 2) - (.118 + .012 * np.sin(k * 3.1)); o = rmax(u, np.maximum(Y - top[1] - .03, y - .05 - Y), .07)
        for s in (-1, 1): sh = top + [s * .185, -.03, 0]; el = np.array([x + s * .27, y + .20, z - .16]); hd = rim_ + [s * r * .92, r * .25, .02]; o = rmin(o, rmin(cap(X, Y, Z, sh, el, .060, .046), cap(X, Y, Z, el, hd, .046, .034), .02), .035)
        return rmin(o, cap(X, Y, Z, top, head - [0, .05, 0], .058, .055), .02)
    a, b = mesh(torso, ((x - .38, x + .38), (y - .08, head[1] + .02), (z - .62, z + .36)), .013); a, c = snap(torso, a, 2); hands = np.minimum.reduce([np.linalg.norm(a[b].mean(1) - (rim_ + [s * r * .92, r * .25, .02]), axis=1) for s in (-1, 1)]); q = slim_parts(a, b, c, np.where(hands < .065, 'glove', shirt).astype(object), int(tris * .55), .03)[0]
    for m in q: K.add(m, *q[m][:3])
    if cap_:
        def face(X, Y, Z): X, Y, Z = X - head[0], Y - head[1], Z - head[2]; d = np.sqrt((X / .078) ** 2 + ((Y + .02) / .112) ** 2 + (Z / .098) ** 2) - 1; c_ = rmax(np.sqrt((X / .104) ** 2 + (Z / .122) ** 2) * .11 - .11, np.abs(Y - .062 - .10 * Z * -.35) - .036, .016); p_ = rmax(np.hypot(X / .85, Z + .03) - .125, np.abs(Y - .030 + .22 * (Z + .10)) - .006, .005); return rmin(rmin(d * .08, c_, .004), rmax(p_, Z + .05, .01), .004)
        a, b = mesh(face, ((head[0] - .13, head[0] + .13), (head[1] - .15, head[1] + .13), (head[2] - .18, head[2] + .14)), .009); a, c = snap(face, a, 2); g = np.maximum(a[:, 1] - head[1] - .024, np.minimum(a[:, 1] - head[1] - .0, -(a[:, 2] - head[2]) - .100)); a, b, s, par, (c,) = split(a, b, g, (c,)); q = slim_parts(a, b, c, np.where(s, helmet, 'skin').astype(object), int(tris * .45), .02)[0]
        for m in q: K.add(m, *q[m][:3])
        return
    def helm(X, Y, Z): X, Y, Z = X - head[0], Y - head[1], Z - head[2]; d = ((np.abs(X) / .128) ** 2.4 + (np.abs(Y - .01) / .142) ** 2.4 + (np.abs(Z) / .152) ** 2.4) ** (1 / 2.4) - 1; return rmax(d * .125, -.108 - Y, .02)
    a, b = mesh(helm, ((head[0] - .15, head[0] + .15), (head[1] - .14, head[1] + .17), (head[2] - .17, head[2] + .17)), .010); a, c = snap(helm, a, 2); p = a - head; g = np.minimum(np.minimum(.052 - np.abs(p[:, 1] - .005), -p[:, 2] + .035), .05); a, b, s, par, (c,) = split(a, b, g, (c,)); mm = np.where(s, 'gloss', helmet).astype(object); q = slim_parts(a, b, c, mm, int(tris * .45), .02)[0]
    for m in q: K.add(m, *q[m][:3])


def steering(K, x, y, z, r=.17, tilt=.38, m='trim', spokes=3):
    th = np.linspace(0, 2 * np.pi, 27); ring = np.stack([x + r * np.cos(th), y + r * np.sin(th) * np.cos(tilt), z - r * np.sin(th) * np.sin(tilt)], 1); K.add(m, *flat(*sweep(ring, circ(6, .012), up=(0, np.sin(tilt), np.cos(tilt)), caps=False), 70)); c = np.array([x, y, z - .01])
    for a in np.linspace(-np.pi / 2, 1.5 * np.pi, spokes, endpoint=False): e = np.array([x + r * np.cos(a), y + r * np.sin(a) * np.cos(tilt), z - r * np.sin(a) * np.sin(tilt)]); K.add(m, *tube([c, (c + e) / 2, e], .009, 5))
    K.add(m, *tube([c, c + [0, -.10 * np.sin(tilt), -.22]], .025, 7))


def text(K, t, size, at, m='chrome', depth=.003, gap=.1, face=1, tilt=0, back=None):
    """Raised letters standing on a panel. back: a function giving the panel's z at each x, y."""
    a, b, c = letters(t, FONT, size, depth, gap)
    if face < 0: a, c = a * [-1, 1, -1], c * [-1, 1, -1]
    if tilt: a, c = a @ rot('x', tilt).T, c @ rot('x', tilt).T
    a = a + np.asarray(at, float)
    if back is not None: a[:, 2] += back(a[:, 0], a[:, 1])
    K.add(m, a, b, c)


def half(w, t): return np.array([[-w / 2, -t * .5], [-w * .48, t * .12], [-w * .26, t * .46], [w * .26, t * .46], [w * .48, t * .12], [w / 2, -t * .5]])[::-1]


class Fit:
    """Measures the finished skin, so that parts land exactly on it."""
    def __init__(s, c): s.c = c; s.f = lambda x, y, z: c.skin(np.abs(x), y, z)[0]
    def side(s, p, k=40): q = spline(p, k); return drop(s.f, q[:, 1], q[:, 0], 0, s.c.hw + .12)
    def top(s, p, k=40): q = spline(p, k); return drop(s.f, q[:, 0], q[:, 1], 1, s.c.H + .1)
    def end(s, x, y, back): x, y = np.broadcast_arrays(np.atleast_1d(np.asarray(x, float)), np.asarray(y, float)); return drop(s.f, x.ravel(), y.ravel(), 2, s.c.Z1 + .14 if back else s.c.Z0 - .14, -.01 if back else .01, 220)
    def out(s, p): g = grad(s.f, p); return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
    def line(s, K, m, p, w=.016, t=.010, lift=.004):
        """A slim rounded strip lying on the skin through 3D points."""
        p = p[~np.isnan(p).any(1)]; n = s.out(p); a, b = sweep(p + n * lift, half(w, t), up=n); K.add(m, *flat(a, fix_line(a, b, n), 50))
    def loop(s, K, m, pts, how, w=.016, t=.010, lift=.003, k=4):
        """The same, all the way round an outline. how: 'side', 'front' or 'back'."""
        q = np.asarray(pts)[::max(1, len(pts) // (len(pts) // k))] if k > 1 else np.asarray(pts); q = np.concatenate([q, q[:1]]); p = drop(s.f, q[:, 1], q[:, 0], 0, s.c.hw + .12) if how == 'side' else s.end(q[:, 0], q[:, 1], how == 'back'); ok = ~np.isnan(p).any(1); s.line(K, m, p[ok], w, t, lift)


def plates(K, fit, lst):
    for y, w, h, back, *z in lst:
        z = z[0] if z else (max if back else min)(float(fit.end(q, y, back)[0, 2]) for q in (0., w * .25, w * .48)); s = 1 if back else -1; K.add('trim', *block(-w / 2, w / 2, y - h / 2, y + h / 2, *((z - .02, z + .012) if back else (z - .012, z + .02)), .008)); z += .0135 * s; a = w / 2 - .008; b = h / 2 - .007
        q = [[-a, y - b, z], [a, y - b, z], [a, y + b, z], [-a, y + b, z]]; q = q if back else [[-p[0], p[1], p[2]] for p in q]; K.add('plate', q, [[0, 1, 2], [0, 2, 3]], [[0, 0, s]] * 4, [[0, 0], [1, 0], [1, 1], [0, 1]])


def mirror(K, at, size=(.098, .068, .075), m='paint', arm=None, tris=300):
    mx, my, mz = at; A, B, D = size
    def f(x, y, z): x, y, z = x - mx, y - my, z - mz; r = ((np.abs(x) / A) ** 2.8 + (np.abs(y) / B) ** 2.8 + (np.abs(z + .010) / D) ** 2.2) ** (1 / 2.6); return rmax((r - 1) * min(A, B) * .8, z - .030, .010)
    a, b = mesh(f, ((mx - A - .03, mx + A + .03), (my - B - .03, my + B + .03), (mz - D - .03, mz + .06)), .006); a, q = snap(f, a, 2); a, b, s, par, (q,) = split(a, b, a[:, 2] - mz - .0275, (q,)); r = slim_parts(a, b, q, np.where(s, 'mirror', m).astype(object), tris, .02)[0]
    for k in r: K.add(k, *r[k][:3])
    if arm is not None: K.add('trim' if m != 'chrome' else 'chrome', *tube(arm, .012 if m != 'chrome' else .007, 7))


def wheel(r, w, rr, style='alloy', seg=48, tris=3000, **o):
    """One wheel, axle along x, outer face to +x. style: alloy, steel (pressed, with a bright cap), deep (wide polished lip), rock (off-road)."""
    k, s = Kit(), Kit(); h = w / 2; lite = tris < 1000
    if style == 'rock': lugs(k, r, w, rr, seg, lite)
    else: from wheels import tyre as ty; k.add('tyre', *ty(r, w, rr, seg))
    if o.get('band'): lathed(k, 'white1', [(h - .0035, rr + .010), (h + .0012, rr + .014), (h + .0016, rr + .034), (h - .0005, rr + .038)], (0, 0, 0), 'x', seg)
    if style == 'steel':
        lathed(k, 'paint', [(h - .034, .0), (h - .034, rr * .52), (h - .045, rr * .60), (h - .052, rr * .74), (h - .036, rr * .86), (h - .030, rr * .93), (h - .008, rr + .004), (h + .002, rr + .008), (h - .004, rr + .010)], (0, 0, 0), 'x', seg); lathed(k, 'chrome', [(h + .012, .0), (h + .010, rr * .16), (h + .002, rr * .30), (h - .002, rr * .40), (h - .012, rr * .50), (h - .030, rr * .56), (h - .040, rr * .57)], (0, 0, 0), 'x', seg)
        lathed(k, 'chrome', [(h - .006, rr * .97), (h + .004, rr + .002), (h + .006, rr + .008), (h + .001, rr + .013)], (0, 0, 0), 'x', seg); lathed(k, 'chrome', [(h + .014, .0), (h + .0135, rr * .10), (h + .011, rr * .125)], (0, 0, 0), 'x', max(12, seg // 2))
        for a in np.linspace(0, 2 * np.pi, 12, endpoint=False): c = np.array([0, np.cos(a), np.sin(a)]) * rr * .735; u = np.array([0, -np.sin(a), np.cos(a)]); q = np.array([0, np.cos(a), np.sin(a)]); p = [c + u * .017 * np.cos(b) + q * .010 * np.sin(b) + [h - .0505, 0, 0] for b in np.linspace(0, 2 * np.pi, 8, endpoint=False)]; k.add('dark', p, [[0, i, i + 1] for i in range(1, 7)], [[1, 0, 0]] * 8)
    elif style == 'rock':
        lathed(k, 'rimdark', [(h - .070, .0), (h - .070, rr * .30), (h - .075, rr * .40), (h - .095, rr * .60), (h - .080, rr * .76), (h - .060, rr * .86), (h - .012, rr * .95), (h + .004, rr * 1.0), (h + .004, rr * 1.06), (h - .01, rr * 1.07)], (0, 0, 0), 'x', seg); lathed(k, 'steel', [(h - .025, .0), (h - .026, rr * .13), (h - .034, rr * .17), (h - .070, rr * .18)], (0, 0, 0), 'x', 16)
        for i, a in enumerate(np.linspace(0, 2 * np.pi, 8, endpoint=False)):
            c = np.array([0, np.cos(a), np.sin(a)]) * rr * .60; u = np.array([0, -np.sin(a), np.cos(a)]); q = np.array([0, np.cos(a), np.sin(a)]); p = [c + u * .030 * np.cos(b) + q * .022 * np.sin(b) + [h - .0915, 0, 0] for b in np.linspace(0, 2 * np.pi, 10, endpoint=False)]; k.add('dark', p, [[0, i, i + 1] for i in range(1, 9)], [[1, 0, 0]] * 10)
        for a in np.linspace(0, 2 * np.pi, 16 if not lite else 8, endpoint=False): lathed(k, 'steel', [(.008, .0), (.008, .0065), (.0, .0075)], (h + .002, np.cos(a) * rr * 1.02, np.sin(a) * rr * 1.02), 'x', 6)
        for a in np.linspace(0, 2 * np.pi, 5, endpoint=False): lathed(k, 'steel', [(.016, .0), (.016, .009), (.0, .010)], (h - .071, np.cos(a) * rr * .27, np.sin(a) * rr * .27), 'x', 6)
    else:
        q = o.get('lip', 0); a, b = rim(rr - q * .30, w - 2 * q, n=o.get('n', 5), tris=tris, h=.0028 if not lite else .005); m = o.get('face', 'rim'); k.add(m, *a); k.add(o.get('back', 'rimdark'), *b); k.add('rimdark', *barrel(rr, w, seg))
        if q: lathed(k, 'chrome', [(h - q - .004, rr - q * .30 - .004), (h - .012, rr - .012), (h - .003, rr - .007), (h + .001, rr + .001), (h - .002, rr + .005)], (0, 0, 0), 'x', seg)
        rd = rr - .055; v, t, n = disc(rd, seg); k.add('disc', v + [w / 2 - .070 - q, 0, 0], t, n); v, t, n = caliper(rd, tris=420 if not lite else 90); s.add('caliper', v + [w / 2 - .070 - q, 0, 0], t, n)
    return k, s


def lugs(k, r, w, rr, seg, lite):
    """A mud tyre: tall side wall and three rows of blocks you can count."""
    h = w / 2; d = .016; s = r - d - rr; lathed(k, 'tyre', [(h - .006, rr - .004), (h + .004, rr + s * .15), (h + .010, rr + s * .50), (h + .004, rr + s * .82), (h - .022, r - d), (0, r - d + .002), (-h + .022, r - d), (-h - .004, rr + s * .82), (-h - .010, rr + s * .50), (-h - .004, rr + s * .15), (-h + .006, rr - .004)][::-1], (0, 0, 0), 'x', seg, 1, 60)
    n = 22 if not lite else 14
    for i in range(n):
        for x0, x1, off, sk in ((-h - .004, -h * .42, 0, .25), (-h * .36, h * .30, .33, .0), (h * .42, h + .004, .5, -.25)):
            a = (i + off) / n * 2 * np.pi; wd = .60 * np.pi * r / n if abs(x0 + x1) > .05 else .52 * np.pi * r / n; P = []
            for rad in (r - d - .004, r):
                for x, e in ((x0, -1), (x1, -1), (x1, 1), (x0, 1)): q = a + (e * wd * (1.06 if rad < r - .01 else .92) + sk * (x - (x0 + x1) / 2) * .6) / r; P.append([x, np.cos(q) * rad, np.sin(q) * rad])
            P = np.array(P); t = np.array([[4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]]); c = P.mean(0); fn = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); t = np.where(((fn * (P[t].mean(1) - c)).sum(1) < 0)[:, None], t[:, ::-1], t); k.add('tyre', *flat(P, t, 30))


def handles(K, fit, lst, m='chrome'):
    for z, y in lst: p = fit.side([[z - .07, y], [z, y], [z + .07, y]], 5); n = fit.out(p); q = p + n * np.array([.0, .018, .022, .018, .0])[:, None]; K.add(m, *flat(*sweep(q, round_rect(.022, .010, .004, 3), up=n), 50)); K.add('dark', *flat(*sweep(p[1:4] + n[1:4] * .0008, round_rect(.034, .002, .0009, 2), up=n[1:4]), 50))


def wipers(K, fit, lst, m='trim'):
    for a, b in lst: p = fit.top([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .01], b], 10); p = p[~np.isnan(p).any(1)] + [0, .012, 0]; K.add(m, *flat(*sweep(p, round_rect(.014, .010, .003, 2)), 40)); K.add(m, *tube([p[0] - [0, .02, .03], p[0] + [0, .012, 0], p[len(p) // 2] + [0, .016, 0]], .006, 5))


def bumper(K, c, y, hh, out, m='chrome', depth=.035, back=False, wrap=.45, bulge=.35, n=34, tuck=.0, x1=None):
    """A bar that follows the nose (or tail) and goes round the corners."""
    hw = x1 or c.hw + .012; e = c.Z1 + out if back else c.Z0 - out; s = -1 if back else 1; r = .30; th = np.linspace(0, np.pi / 2, 12); p = [[0, e], [hw * .35, e + s * .004], [hw - r, e + s * .018]] + [[hw - r + r * np.sin(a) ** .85, e + s * (.018 + (r * .72) * (1 - np.cos(a) ** .85))] for a in th[1:]] + [[hw, e + s * (.018 + r * .72 + (wrap - r * .72) * k)] for k in (.5, 1.)]
    p = spline([[q[0], y - tuck * (i / len(p)) ** 2, q[1]] for i, q in enumerate(p)], n); p[:, 0] = np.maximum(p[:, 0], 0); sec = [[-depth, -hh * .42], [-depth * .2, -hh * .5], [0, -hh * .42], [depth * bulge, -hh * .18], [depth * bulge * 1.1, 0], [depth * bulge, hh * .18], [0, hh * .42], [-depth * .2, hh * .5], [-depth, hh * .42]]
    d = np.gradient(p, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); o = np.cross(d, [0, 1, 0]) * (1 if not back else -1); o[0] = [0, 0, -s]; rings = p[:, None] + o[:, None] * np.array(sec)[None, :, :1] + np.array([0, 1, 0]) * np.array(sec)[None, :, 1:]; a, b = loft(rings); a[:, 0] = np.maximum(a[:, 0], 0) if x1 is None or True else a[:, 0]; K.add(m, *flat(a, fix_out(a - a.mean(0), b), 50)); return p


# ---------- Rani 1100: grandfather's sedan, all chrome and manners ----------
def rani():
    LX, LY, LR = .580, .662, .094                                # the round lamps
    def pod(s, x, y, z): d = np.hypot(x - LX, (y - LY) * .96) - .132 - .02 * smooth((z + 1.9) / .5); return rmax(rmax(d, s.Z0 - .012 - z + .10 * np.maximum(LY - y, 0) ** 1.0 * .6, .022), z + 1.45, .1)
    def fin(x, z): return .030 * np.exp(-((x - .655) / .075) ** 2) * smooth((z - .95) / .75) + .030 * np.exp(-((x - .60) / .13) ** 2) * smooth((-1.05 - z) / .5) - .016 * np.exp(-((x - .40) / .10) ** 2) * smooth((-1.0 - z) / .4)
    def hole(s, x, y, z, n, e): return rmax(np.hypot(x - LX, y - LY) - LR - .004, z - s.Z0 - .085, .004)
    def mouth(s, x, y, z, n, e): return prism(x, y, G, n, .055)
    G = outline([[-.1, .752, 0], [.300, .748, .05], [.410, .700, .05], [.408, .585, .05], [.345, .530, .05], [-.1, .528, 0]])
    return Hero(**{**base, **dict(L=4.00, W=1.60, H=1.50, WF=-1.25, WR=1.17, R=.300, tw=.165, rr=.190, belt=.95, mid=.25, roofline=1.10, handle='chrome', crease=(.83, .006, .2), dome=.055, flare=.012, gap=.045, round=.060, nround=.055, tround=.05, grille=G, lamp=(LX, LY, LR),
        solids=[(pod, .045)], tadd=fin, cuts=[('lamp', hole, .005, 'gloss'), ('mouth', mouth, .008, 'panel')],
        plan=([-2.0, -1.8, -1.4, -.8, .5, 1.1, 1.6, 2.0], [.930, .968, .990, 1.0, 1.0, .988, .955, .910]), hood=([-2.1, -1.96, -1.78, -1.5, -1.2, -.95, 0, 1.0, 1.35, 1.65, 1.90, 2.1], [.680, .782, .842, .892, .932, .962, .985, .998, .992, .962, .918, .86]),
        nose=([0, .3, .5, .62, .71, .78, .85], [0, .012, .040, .078, .140, .240, .40]), nlean=([.14, .22, .32, .44, .54, .66, .76, .84, .94], [.120, .060, .024, .008, .002, 0, .018, .070, .21]),
        tail=([0, .35, .52, .64, .72, .79, .86], [0, .012, .036, .078, .135, .225, .38]), tlean=([.14, .24, .38, .52, .64, .76, .86, .94, 1.05], [.110, .050, .014, 0, .004, .020, .052, .110, .22]),
        roof=([-1.15, -.98, -.8, -.58, -.36, -.14, .08, .5, .85, 1.08, 1.28, 1.48, 1.7, 1.9], [.84, .955, 1.080, 1.225, 1.352, 1.438, 1.480, 1.495, 1.470, 1.412, 1.300, 1.155, .99, .85]), cabw=([-1.1, -.9, -.6, -.2, .6, 1.1, 1.6], [.640, .680, .705, .718, .720, .702, .650]),
        win=dict(cowl=[[-.1, .952, 0], [.625, .952, .04], [.578, 1.400, .07], [-.1, 1.432, 0]], screen=[[-.1, .986, 0], [.592, .986, .04], [.548, 1.374, .06], [-.1, 1.404, 0]], rearb=[[-.1, 1.05, 0], [.600, 1.05, .07], [.545, 1.380, .08], [-.1, 1.41, 0]], rear=[[-.1, 1.08, 0], [.565, 1.08, .06], [.515, 1.350, .06], [-.1, 1.378, 0]],
            side=[[-.800, .958, .02], [.2, .972, .3], [1.06, .988, .03], [1.285, .998, .03], [1.120, 1.222, .1], [.86, 1.372, .12], [.45, 1.408, .2], [.02, 1.400, .12], [-.36, 1.272, .2]], side1=[[-.715, .978, .015], [.205, .990, .02], [.195, 1.382, .02], [.03, 1.374, .1], [-.36, 1.244, .2]], side2=[[.270, .992, .02], [.985, 1.003, .02], [.985, 1.262, .03], [.84, 1.345, .10], [.50, 1.382, .2], [.260, 1.384, .02]], side3=[[1.035, 1.004, .012], [1.215, 1.010, .012], [1.100, 1.180, .03], [1.037, 1.222, .012]],
            tailp=[[.57, .560, .03], [.735, .560, .05], [.800, .600, .04], [.800, .790, .05], [.70, .835, .05], [.575, .815, .03]], tailp2=[[.57, .570, .01], [.80, .570, .01], [.80, .622, .01], [.57, .622, .01]], tailp3=[[.57, .745, .01], [.82, .745, .01], [.82, .86, .01], [.57, .86, .01]]),
        gaps=[[[-.750, .950], [-.815, .80], [-.800, .55], [-.735, .34], [-.64, .262]], [[-.64, .262], [-.1, .255], [.235, .260]], [[.235, .260], [.235, .6], [.235, .975]], [[.235, .260], [.62, .260], [.72, .32], [.80, .50], [.94, .70], [1.04, .90], [1.04, .99]]],
        tops=[[[.0, -1.845], [.28, -1.83], [.43, -1.75], [.50, -1.45], [.525, -1.02]], [[.0, 1.46], [.36, 1.455], [.53, 1.47], [.565, 1.60], [.57, 1.84]]])})


def rani_kit(c, K, K2, far):
    f = Fit(c); seg = 30 if not far else 14; LX, LY, LR = c.lamp; zc = lambda x, y, b=False: float(f.end(x, y, b)[0, 2])
    round_lamp(K, (LX, LY, c.Z0 - .004), LR, seg=seg)
    f2 = c.grille[c.grille[:, 0] > 0]; P = f.end(np.r_[f2[:, 0], 0], np.r_[f2[:, 1], f2[-1, 1]], False); q = np.r_[[[0, f2[0, 1]]], f2, [[0, f2[-1, 1]]]]; P = f.end(q[:, 0], q[:, 1], False); P = P[::2 if not far else 5]; n = f.out(P); K.add('chrome', *flat(*sweep(P + n * .004, round_rect(.022, .018, .007, 3), up=n), 50))
    for y in np.linspace(.562, .722, 7 if not far else 4): # shining slats, set back in the mouth
        w = float(np.interp(y, [.53, .585, .70, .752], [.335, .395, .398, .300])); x = np.linspace(0, w, 6); z = f.end(x, np.full(6, y), False)[:, 2] + .022; K.add('chrome', *flat(*sweep(np.stack([x, np.full(6, y), z], 1), round_rect(.018, .008, .003, 2)), 40))
    a = zc(0, .64); K2.add('chrome', *block(-.014, .014, .535, .748, a - .006, a + .02, .006)); lathed(K2, 'paint', [(.007, .0), (.006, .026), (.0, .030)], (0, .775, zc(0, .775) - .004), 'z', 20, -1); lathed(K2, 'chrome', [(.004, .029), (.009, .031), (.004, .036), (-.01, .038)], (0, .775, zc(0, .775) - .004), 'z', 24, -1)
    lathed(K, 'amber', [(.018, .0), (.014, .020), (.002, .031), (-.01, .032)], (.60, .500, zc(.60, .500)), 'z', 16, -1); lathed(K, 'chrome', [(.000, .031), (.006, .034), (.0, .040), (-.012, .041)], (.60, .500, zc(.60, .500)), 'z', 18, -1)
    for b in (False, True):
        bumper(K, c, .405, .105, .085, 'chrome', back=b, wrap=.42 if not b else .5); z = (c.Z1 + .085) if b else (c.Z0 - .085); s = 1 if b else -1
        for x in (.335,): a, t, n = pillow(x - .030, x + .030, .325, .535, -.040, .035, .028); K.add('chrome', a + [0, 0, z + s * .012], t, n)
        K.add('rimdark', *tube([[.42, .40, z - s * .05], [.42, .40, z - s * .25]], .022, 6))
    f.line(K, 'chrome', f.side([[-1.80, .738], [-1.0, .742], [0, .748], [1.0, .742], [1.82, .722]], 46 if not far else 14), .020, .010, .004); f.line(K, 'chrome', f.side([[-.60, .240], [0, .236], [.62, .240]], 14), .032, .008, .003)
    if not far:
        f.loop(K, 'chrome', c.win['side'][0], 'side', .012, .007, .002, 3); f.loop(K, 'chrome', c.win['cowl'][0][c.win['cowl'][0][:, 0] >= 0], 'front', .012, .007, .002, 3); f.loop(K, 'chrome', c.win['rearb'][0][c.win['rearb'][0][:, 0] >= 0], 'back', .012, .007, .002, 3)
        for i, (w, r) in enumerate(((c.WF, c.R), (c.WR, c.R))): th = np.linspace(-.10, np.pi + .10, 26); q = np.stack([w + np.cos(th) * (r + .050), c.R + np.sin(th) * (r + .050)], 1); p = drop(f.f, q[:, 1], q[:, 0], 0, c.hw + .12); f.line(K, 'chrome', p, .012, .008, .003)
        handles(K, f, [(.09, .845), (.89, .860)]); wipers(K, f, [((.42, -.985), (.10, -.90)), ((-.10, -1.02), (-.42, -.95))])
        text(K2, 'RANI 1100', .088, (0, .735, .004), 'chrome', .003, .25, 1, 0, lambda x, y: f.end(x, y, True)[:, 2])
        p = f.side([[1.50, .640], [1.51, .640]], 2)[0]; lathed(K2, 'chrome', [(.008, .0), (.007, .030), (.0, .034)], p + [0, .0, 0], 'x', 18)
    z = zc(0, .655, True); K2.add('chrome', *block(-.17, .17, .668, .690, z - .01, z + .030, .008)); K2.add('chrome', *tube([[-.50, .215, c.Z1 - .25], [-.50, .215, c.Z1 + .03]], .020, 10 if not far else 6)); lathed(K2, 'dark', [(-.02, .0), (-.02, .0155)], (-.50, .215, c.Z1 + .051), 'z', 10)
    mirror(K, (.800, 1.005, -.98), (.066, .066, .040), 'chrome', [[.700, .895, -1.00], [.755, .935, -.99], [.800, .965, -.985]], 260 if not far else 90)
    # the roof rack, packed for a wedding in Pune
    roof = lambda x, z: float(f.top([[x, z], [x, z + .01]], 2)[0, 1])
    for z in (-.02, .30, .62): y = roof(.3, z); K.add('chrome', *tube([[0, y + .070, z], [.50, y + .060, z], [.545, y + .045, z], [.565, roof(.565, z) + .004, z]], .011, 6 if not far else 4))
    for y0, x in ((.066, .50), (.125, .535)): K.add('chrome', *tube([[x, roof(.3, z) + y0, z] for z in (-.10, .10, .30, .50, .70)], .010, 6 if not far else 4))
    for z in (-.10, .70): y = roof(.3, z); K.add('chrome', *tube([[0, y + .125, z], [.45, y + .125, z], [.535, y + .125, z]], .010, 6 if not far else 4)); K.add('chrome', *tube([[.535, y + .125, z], [.540, y + .06, z], [.55, roof(.55, z), z]], .009, 5))
    y = roof(.0, .3) + .080; K2.add('leather', *pillow(-.47, .10, y, y + .215, -.06, .34, .030)); K2.add('case', *pillow(-.43, .02, y, y + .17, .38, .68, .026)); K2.add('canvas', *pillow(.15, .46, y, y + .19, .02, .62, .09))
    if not far:
        for x in (-.36, -.02): K2.add('chrome', *block(x - .02, x + .02, y + .11, y + .15, .335, .349, .005)); K2.add('dark', *tube([[x, y + .218, -.065], [x, y + .219, .14], [x, y + .218, .345]], .006, 4))
        K2.add('dark', *tube([[-.24, y + .13, .348], [-.235, y + .165, .372], [-.135, y + .165, .372], [-.13, y + .13, .348]], .010, 5))
        for z in (.10, .32, .54): K2.add('leather', *tube([[.145, y + .05, z], [.19, y + .185, z], [.305, y + .197, z], [.42, y + .185, z], [.465, y + .05, z]], .010, 4))
    seat(K, .0, .50, .40, .60, .44, .22, 'leather', .0, False, 300 if not far else 90); seat(K, .0, .52, 1.12, .58, .44, .22, 'leather', .0, False, 300 if not far else 90) if not far else None
    steering(K2, .34, .815, -.34, .185, .50, 'ivory', 2); driver(K2, .34, .55, .26, .16, (0, .27, -.58), tris=900 if not far else 260)
    K2.add('paint', *pillow(-.66, .66, .70, .865, -.72, -.44, .05)) if not far else None; K2.add('ivory', *block(.14, .50, .775, .84, -.446, -.436, .02)) if not far else None


def cabin_tub(K, c, x=.70, z0=-.75, z1=1.25, y=.24, top=.90):
    """Dark floor and side trim, so nobody can see through an empty shell."""
    o = np.array([[z0, top], [z0, y], [z1 - .25, y], [z1, top - .10]]); r = [np.stack([np.full(4, q), o[:, 1], o[:, 0]], 1) for q in (0, x)]; a = np.concatenate(r); b = np.array([[0, 4, 1], [1, 4, 5], [1, 5, 2], [2, 5, 6], [2, 6, 3], [3, 6, 7], [4, 7, 5], [5, 7, 6]]); fn = np.cross(a[b[:, 1]] - a[b[:, 0]], a[b[:, 2]] - a[b[:, 0]]); b = np.where(((fn * (np.array([0, .8, (z0 + z1) / 2]) - a[b].mean(1))).sum(1) < 0)[:, None], b[:, ::-1], b); K.add('seat', *flat(a, b, 30))


# ---------- Chhotu 800: a shoebox with a grin ----------
def chhotu():
    LX, LY, LR = .455, .652, .078
    def face(s, x, y, z, n, e): return prism(x, y, PANEL, n, .034)
    PANEL = outline([[-.1, .742, 0], [.545, .738, .05], [.560, .570, .05], [-.1, .566, 0]])
    def lip(s, x, y, z): return rmax(rmax(np.abs(x) - .535 + .10 * np.maximum(z - 1.55, 0), np.abs(y - 1.416 + .10 * (z - 1.50) + .05 * x * x) - .015, .013), np.abs(z - 1.545) - .115, .013)
    return Hero(**{**base, **dict(L=3.50, W=1.50, H=1.46, WF=-1.08, WR=1.05, R=.280, tw=.170, rr=.184, belt=.90, mid=.30, crease=(.76, .010, .3), flare=.018, gap=.040, round=.040, dome=.050, handle='trim', mirrorpaint='trim', stripe=(.085, .215), lamp=(LX, LY, LR), nround=.038, tround=.035, low=.18,
        solids=[(lip, .012)], cuts=[('face', face, .006, 'gloss')], tumble=([.85, .95, 1.05, 1.15, 1.25, 1.35, 1.45, 1.55], [-.012, 0, .014, .034, .060, .092, .135, .20]),
        plan=([-1.75, -1.5, -1.1, -.5, .5, 1.1, 1.45, 1.75], [.925, .970, .994, 1.0, 1.0, .994, .974, .940]), hood=([-1.85, -1.70, -1.5, -1.25, -1.0, -.8, 0, 1.0, 1.9], [.700, .775, .822, .858, .888, .910, .930, .950, .97]),
        nose=([0, .3, .5, .60, .69, .76, .84], [0, .008, .028, .062, .125, .225, .38]), nlean=([.14, .22, .32, .44, .54, .64, .74, .80, .9], [.090, .045, .015, .002, 0, .004, .020, .05, .16]),
        tail=([0, .35, .52, .62, .70, .77, .84], [0, .008, .026, .060, .115, .195, .33]), tlean=([.14, .24, .38, .52, .64, .80, .95, 1.05, 1.2, 1.35, 1.5], [.085, .022, 0, .004, .014, .026, .045, .070, .125, .190, .28]),
        roof=([-1.05, -.88, -.70, -.5, -.28, -.05, .15, .5, .9, 1.25, 1.5, 1.75, 2.0], [.82, .93, 1.065, 1.205, 1.335, 1.412, 1.440, 1.458, 1.455, 1.435, 1.410, 1.37, 1.32]), cabw=([-1.0, -.8, -.5, -.2, .6, 1.2, 1.6], [.600, .640, .665, .680, .684, .672, .645]),
        win=dict(cowl=[[-.1, .915, 0], [.595, .915, .03], [.545, 1.375, .05], [-.1, 1.405, 0]], screen=[[-.1, .950, 0], [.565, .950, .03], [.515, 1.350, .04], [-.1, 1.378, 0]], rearb=[[-.1, .985, 0], [.600, .985, .05], [.550, 1.345, .06], [-.1, 1.370, 0]], rear=[[-.1, 1.01, 0], [.570, 1.01, .05], [.522, 1.318, .05], [-.1, 1.340, 0]],
            side=[[-.700, .912, .02], [.2, .925, .3], [1.31, .945, .03], [1.285, 1.18, .05], [1.165, 1.345, .08], [.55, 1.372, .2], [.05, 1.358, .12], [-.28, 1.255, .2]], side1=[[-.610, .932, .015], [.205, .942, .02], [.195, 1.342, .02], [.03, 1.333, .08], [-.285, 1.225, .2]], side2=[[.265, .944, .02], [.905, .955, .02], [.925, 1.318, .03], [.58, 1.352, .2], [.255, 1.346, .02]], side3=[[.965, .960, .02], [1.235, .966, .02], [1.215, 1.180, .05], [1.110, 1.300, .05], [.985, 1.314, .03]],
            blink=[[.615, .600, .02], [.765, .600, .02], [.765, .715, .02], [.615, .715, .02]], btrim=[[-.1, .470, 0], [.80, .470, .05], [.86, .34, .05], [.84, .20, .05], [-.1, .1, 0]], intake=[[-.1, .455, 0], [.78, .455, .05], [.84, .34, .05], [.80, .20, .05], [-.1, .16, 0]],
            tailp=[[.565, .590, .03], [.735, .585, .05], [.775, .860, .05], [.585, .880, .03]], tailp2=[[.50, .655, .01], [.82, .655, .01], [.82, .718, .01], [.50, .718, .01]], tailp3=[[.50, .800, .01], [.82, .800, .01], [.82, .95, .01], [.50, .95, .01]]),
        gaps=[[[-.655, .905], [-.700, .78], [-.690, .55], [-.640, .34], [-.56, .270]], [[-.56, .270], [-.1, .262], [.230, .266]], [[.230, .266], [.230, .6], [.230, .935]], [[.230, .266], [.55, .266], [.65, .32], [.72, .50], [.88, .68], [.935, .85], [.935, .955]]],
        tops=[[[.0, -1.635], [.35, -1.625], [.52, -1.55], [.590, -1.30], [.605, -.93]]])})


def chhotu_kit(c, K, K2, far):
    f = Fit(c); seg = 26 if not far else 12; LX, LY, LR = c.lamp; zc = lambda x, y, b=False: float(f.end(x, y, b)[0, 2])
    z = zc(LX, LY) + .020; round_lamp(K, (LX, LY, z), LR, seg=seg, bezel='chrome'); lathed(K, 'gloss', [(-.03, LR * 1.55), (.002, LR * 1.50), (.004, LR * 1.22), (-.01, LR * 1.18)], (LX, LY, z), 'z', seg, -1)
    for y in np.linspace(.592, .716, 5 if not far else 3): x = np.linspace(0, .345, 5); K.add('trim', *flat(*sweep(np.stack([x, np.full(5, y), f.end(x, np.full(5, y), False)[:, 2] + .012], 1), round_rect(.014, .011, .003, 2)), 40))
    f.line(K, 'paint2', f.end(np.linspace(0, .60, 12), np.full(12, .548), False) + [0, 0, 0], .016, .008, .002); a = zc(0, .654); lathed(K2, 'chrome', [(.016, .0), (.016, .036), (.010, .042), (-.02, .043)], (0, .654, a), 'z', 24 if not far else 12, -1); lathed(K2, 'paint2', [(.019, .0), (.018, .030), (.014, .032)], (0, .654, a), 'z', 20 if not far else 10, -1)
    for b in (False, True): # black bumpers with a coloured line
        p = bumper(K, c, .405, .150, .050, 'trim', .035, b, .36, .55, 26 if not far else 9); s = 1 if b else -1; q = p + np.array([0, .004, 0]); d = np.gradient(q, axis=0); o = np.cross(d / np.linalg.norm(d, axis=1, keepdims=True), [0, 1, 0]) * (-1 if b else 1); o[0] = [0, 0, s]; q = q + o * .0205; a_, b_ = sweep(q, half(.018, .006), up=o); K.add('paint2', *flat(a_, fix_line(a_, b_, o), 50))
    for x in (.300,): # a pair of yellow fog lamps on the bumper
        zz = c.Z0 - .100; lathed(K, 'trim', [(-.060, .0), (-.055, .040), (-.030, .062), (.0, .068), (.010, .064)], (x, .520, zz), 'z', seg, -1); lathed(K, 'chrome', [(-.02, .0), (-.01, .04), (.006, .063)], (x, .520, zz), 'z', seg, -1, 60); lathed(K, 'amber', [(.022, .0), (.018, .034), (.008, .060)], (x, .520, zz), 'z', seg, -1, 60); K.add('rimdark', *tube([[x, .47, zz + .03], [x, .42, zz + .05]], .010, 5))
    z1 = c.Z1 + .030; K2.add('chrome', *tube([[-.42, .215, c.Z1 - .22], [-.42, .213, z1]], .026, 12 if not far else 6)); lathed(K2, 'dark', [(-.03, .0), (-.03, .021)], (-.42, .213, z1 + .0015), 'z', 12); wid = c.tw / 2
    for w in (c.WF, c.WR): y0 = .13; K.add('trim', *block(c.hw - .165, c.hw - .006, y0, .32, w + .335, w + .345, .012)); K.add('paint2', *block(c.hw - .150, c.hw - .020, y0 + .02, y0 + .055, w + .3445, w + .3465, .004)) if not far else None
    mirror(K, (.790, .985, -.585), (.082, .056, .055), 'trim', [[.690, .935, -.60], [.730, .955, -.590]], 260 if not far else 90); K2.add('trim', *tube([[-.42, 1.425, .02], [-.47, 1.70, .36], [-.49, 1.80, .50]], [.006, .0035, .002], 5))
    # lemon and chillies under the bumper, against the evil eye
    if not far:
        zz = c.Z0 - .095; lathed(K2, 'lemon', [(-.030, .0), (-.026, .008), (-.014, .019), (.0, .023), (.014, .019), (.026, .008), (.032, .0)], (.0, .262, zz), 'y', 12, 1, 80); K2.add('dark', *tube([[0, .34, zz], [0, .20, zz]], .0015, 3))
        for i in range(7): s = 1 if i % 2 else -1; y = .236 - i * .011; K2.add('chilli', *tube([[0, y, zz], [s * .020, y - .004, zz - .004], [s * .040, y - .022, zz - .002]], [.0062, .0050, .0012], 5))
        handles(K, f, [(.090, .800), (.800, .815)], 'trim'); wipers(K, f, [((.40, -.795), (.08, -.72)), ((-.10, -.82), (-.42, -.76))]); f.line(K, 'trim', f.side([[-.72, .560], [0, .566], [.74, .560]], 16), .045, .012, .004)
        text(K2, 'CHHOTU', .062, (-.36, .800, .004), 'chrome', .003, .3, 1, 0, lambda x, y: f.end(x, y, True)[:, 2]); text(K2, '800', .062, (.40, .800, .004), 'chrome', .003, .3, 1, 0, lambda x, y: f.end(x, y, True)[:, 2]); z = zc(0, .720, True); K2.add('trim', *block(-.19, .19, .735, .760, z - .02, z + .028, .008))
        p = f.end(.0, 1.03, True)[0]; K2.add('trim', *tube([[-.02, 1.035, p[2] + .01], [.05, 1.18, p[2] - .03], [.10, 1.28, p[2] - .065]], .006, 5))
        # a marigold garland over the dashboard mirror and a little flag on the dash
        K2.add('trim', *pillow(-.10, .10, 1.245, 1.300, -.275, -.250, .008)); K2.add('marigold', *tube([[-.05 + .10 * t_, 1.245 - .30 * t_ * (1 - t_) * 2.2, -.262] for t_ in np.linspace(0, 1, 9)], .011, 6))
    seat(K2, .34, .46, .20, .22, .54, .20, 'seat', .05, True, 420 if not far else 90); seat(K2, -.34, .46, .20, .22, .54, .20, 'seat', .05, True, 420 if not far else 90); seat(K, .0, .48, .86, .56, .46, .20, 'seat', .0, False, 240 if not far else 80)
    steering(K2, .34, .775, -.30, .170, .48); driver(K2, .34, .52, .10, .15, (0, .255, -.40), tris=900 if not far else 260); K2.add('trim', *pillow(-.62, .62, .68, .845, -.60, -.34, .05)) if not far else None


# ---------- Tashan RS: wide, low and loud ----------
def flames():
    """Licks of fire along the flank: outlines as (z, y)."""
    a = spline([[-1.98, .40], [-1.86, .60], [-1.60, .745], [-1.20, .785], [-.70, .775], [-.20, .760], [.34, .735]], 40); b = spline([[.34, .735], [-.10, .700], [-.46, .690], [-.62, .672]], 16); c_ = spline([[-.62, .672], [-.20, .640], [.30, .615], [.74, .640]], 20); d = spline([[.74, .640], [.36, .575], [-.10, .560], [-.44, .575], [-.60, .555]], 24)
    e = spline([[-.60, .555], [-.20, .505], [.20, .470], [.52, .480]], 18); g = spline([[.52, .480], [.16, .420], [-.24, .410], [-.60, .440], [-.80, .420]], 22); h = spline([[-.80, .420], [-1.0, .330], [-1.05, .22]], 8); p = np.concatenate([a, b[1:], c_[1:], d[1:], e[1:], g[1:], h[1:], [[-1.98, .22]]]); return p[:, :2]
def tashan():
    M = outline([[-.1, .452, 0], [.400, .450, .05], [.530, .360, .05], [.480, .232, .04], [-.1, .220, 0]]); N = outline([[.600, .440, .03], [.800, .420, .04], [.830, .285, .04], [.665, .250, .04]])
    def mouth(s, x, y, z, n, e): return prism(x, y, M, n, .13)
    def duct(s, x, y, z, n, e): return prism(x + (z - s.Z0), y, N, n, .055)
    def scoop(s, x, y, z): h = s._hood(z); return rmax(rmax(np.abs(x) - .185 + .05 * smooth((z + 1.45) / .6), y - h - .062 * smooth((z + 1.52) / .12) * (1 - smooth((z + 1.15) / .42)) - .0, .030), np.maximum(-1.50 - z, z + .80), .03)
    def nostril(s, x, y, z, n, e): h = s._hood(z); return rmax(rmax(np.abs(x) - .145, np.abs(y - h - .030) - .018, .010), np.maximum(-1.60 - z, z + 1.30), .004)
    def vent(s, x, y, z, n, e): k = np.minimum.reduce([np.abs(z - q) - .014 for q in (-1.32, -1.26, -1.20, -1.14)]); return rmax(rmax(np.abs(x - .44) - .085, k, .004), s._hood(z) - .05 - y, .004)
    return Hero(**{**base, **dict(L=4.30, W=1.75, H=1.28, WF=-1.38, WR=1.32, R=.340, tw=.265, rr=.242, belt=.84, mid=.15, crease=(.70, .014, .8), flare=.030, gap=.030, round=.050, dome=.060, low=.15, roofline=1.02, roofm='carbon', skirt=0, nround=.05, tround=.04, handle='paint', join=.045,
        solids=[(scoop, .03)], cuts=[('mouth', mouth, .008, 'panel'), ('duct', duct, .006, 'panel'), ('nostril', nostril, .004, 'panel'), ('vent', vent, .003, 'panel')], pocket=(-.03, -.018, .060),
        sadd=lambda y, z: .024 * (np.exp(-((z + 1.38) / .46) ** 4) + np.exp(-((z - 1.32) / .50) ** 4)) * smooth((y - .30) / .1) * (1 - smooth((y - .70) / .16)), lean=(Y_, [.085, .040, .012, 0, .002, .010, .028, .058, .100, .18]),
        tumble=([.75, .85, .95, 1.05, 1.15, 1.25, 1.35], [-.012, 0, .024, .062, .112, .175, .26]), plan=([-2.15, -1.95, -1.65, -1.1, -.4, .4, 1.0, 1.7, 2.15], [.900, .955, .985, .985, .968, .972, .990, .985, .930]),
        hood=([-2.25, -2.08, -1.9, -1.6, -1.3, -1.0, 0, 1.0, 1.5, 1.85, 2.05, 2.25], [.560, .655, .712, .768, .812, .846, .868, .900, .925, .940, .938, .90]), nose=([0, .3, .5, .64, .75, .83, .92], [0, .018, .060, .130, .225, .345, .53]), nlean=([.14, .20, .30, .42, .52, .62, .70, .78, .9], [.060, .020, 0, .010, .032, .075, .130, .210, .36]),
        tail=([0, .35, .55, .68, .77, .84, .92], [0, .012, .042, .092, .155, .235, .38]), tlean=([.14, .24, .38, .52, .64, .78, .90, .98, 1.1], [.160, .070, .015, 0, .012, .034, .030, .020, .03]),
        roof=([-1.15, -.95, -.75, -.5, -.25, 0, .25, .5, .8, 1.05, 1.3, 1.55, 1.8, 2.05], [.75, .858, .968, 1.088, 1.188, 1.250, 1.276, 1.270, 1.230, 1.166, 1.076, .972, .87, .76]), cabw=([-1.1, -.9, -.5, -.1, .6, 1.1, 1.7], [.600, .655, .695, .710, .705, .665, .575]),
        win=dict(cowl=[[-.1, .828, 0], [.630, .828, .03], [.555, 1.200, .06], [-.1, 1.232, 0]], screen=[[-.1, .866, 0], [.592, .866, .03], [.520, 1.172, .05], [-.1, 1.202, 0]], rearb=[[-.1, .955, 0], [.575, .955, .05], [.500, 1.195, .06], [-.1, 1.225, 0]], rear=[[-.1, .980, 0], [.535, .980, .05], [.465, 1.165, .05], [-.1, 1.192, 0]],
            side=[[-.800, .832, .02], [.2, .850, .3], [.95, .878, .03], [1.24, .902, .03], [.98, 1.065, .12], [.62, 1.172, .15], [.25, 1.203, .2], [-.05, 1.183, .15], [-.42, 1.058, .2]], side1=[[-.700, .852, .015], [.515, .876, .02], [.560, 1.152, .03], [.25, 1.178, .2], [-.05, 1.158, .1], [-.42, 1.033, .2]], side2=[[.600, .880, .015], [1.120, .902, .02], [.94, 1.030, .08], [.64, 1.130, .02]],
            lampf=[[.420, .566, .02], [.66, .590, .08], [1.02, .672, .03], [1.16, .712, .02], [1.06, .628, .05], [.80, .524, .05], [.46, .512, .02]], flame=[flames()], btrim=[[-.1, .330, 0], [.62, .330, .05], [.74, .40, .05], [.90, .36, .05], [.95, .1, .05], [-.1, .05, 0]],
            tailp=[[-.1, .850, 0], [.60, .846, .03], [.94, .800, .03], [1.00, .712, .03], [.84, .700, .03], [.56, .752, .03], [-.1, .756, 0]], tailp2=[[.60, .745, .01], [.72, .735, .01], [.72, .775, .01], [.60, .785, .01]]),
        gaps=[[[-.775, .835], [-.835, .70], [-.820, .50], [-.760, .32], [-.68, .250]], [[-.68, .250], [0, .244], [.52, .248]], [[.52, .248], [.60, .32], [.625, .55], [.585, .75], [.560, .875]], [[1.52, .66], [1.60, .655]]],
        tops=[[[.0, -1.995], [.35, -1.975], [.56, -1.88], [.650, -1.60], [.660, -1.05]], [[.0, 1.70], [.35, 1.695], [.56, 1.66], [.64, 1.74], [.66, 2.0]]])})
Y_ = [.14, .20, .30, .44, .56, .66, .76, .84, .92, 1.05]


def blade(x0, x1, y, z, chord, thick, sag=.0, n=12, drop_=.0, pitch=.10):
    """A wing: an aerofoil swept sideways, bowed a little in the middle."""
    th = np.linspace(0, 1, 7); up = thick * (1.6 * np.sqrt(th) - 1.6 * th) ; sec = np.r_[np.stack([th, up * 1.0], 1), np.stack([th[::-1][1:-1], -up[::-1][1:-1] * .35 - .0], 1)] * [chord, 1] - [chord / 2, 0]; c, s = np.cos(pitch), np.sin(pitch); sec = sec @ np.array([[c, s], [-s, c]]); x = np.linspace(x0, x1, n); rings = [np.stack([np.full(len(sec), q), y + sec[:, 1] - sag * (1 - (2 * (q - x0) / (x1 - x0) - 1) ** 2) * 0 - drop_ * abs(2 * (q - x0) / (x1 - x0) - 1) ** 4, z + sec[:, 0]], 1) for q in x]; a, b = loft(rings); return flat(a, fix_out(a - a.mean(0), b), 50)


def tashan_kit(c, K, K2, far):
    f = Fit(c); seg = 24 if not far else 12; zc = lambda x, y, b=False: float(f.end(x, y, b)[0, 2])
    def on(w, y, off): # a point in the lamp pocket, given the unrolled width
        x = np.linspace(.3, .86, 60); z = f.end(x, np.full(60, y), False)[:, 2]; k = np.nanargmin(np.abs(x + z - c.Z0 - w)); return np.array([x[k], y, z[k]]) + np.array([-.55, -.1, .85]) * off
    for w, r in ((.60, .040), (.78, .037)): p = on(w, .556 if w < .7 else .590, .036); round_lamp(K, p, r, lens=False, seg=seg, bezel='gloss', bulb=.55, bowl=.5)
    q = np.array([on(w, y, .022) for w, y in ((.47, .526), (.60, .528), (.74, .542), (.90, .582), (1.06, .645), (1.12, .690))]); K.add('drl', *flat(*sweep(spline(q, 16 if not far else 6), half(.012, .008), up=(-.3, .2, -1)), 60))
    # what you see through the mouth: the intercooler, pipes, a honeycomb of wire
    K2.add('steel', *block(-.40, .40, .255, .415, c.Z0 + .105, c.Z0 + .15, .01))
    if not far:
        for x in np.linspace(-.38, .38, 27): K2.add('rim', *block(x - .0022, x + .0022, .262, .408, c.Z0 + .100, c.Z0 + .106, .001, 1))
        for y in (.262, .338, .410): K2.add('rim', *block(-.39, .39, y - .004, y + .004, c.Z0 + .096, c.Z0 + .104, .002, 1))
    K.add('rimdark', *tube([[.38, .335, c.Z0 + .13], [.47, .335, c.Z0 + .12], [.50, .33, c.Z0 + .22]], .030, 8)); p = f.end(np.linspace(0, .47, 10), np.full(10, .332), False); K.add('gloss', *flat(*sweep(p + [0, 0, .016], round_rect(.018, .012, .004, 2)), 40))
    # splitter, skirts, diffuser
    p = np.array([[0, .158, c.Z0 - .060], [.40, .158, c.Z0 - .052], [.68, .160, c.Z0 + .025], [.82, .165, c.Z0 + .17], [.872, .172, c.Z0 + .40]]); p = spline(p, 22 if not far else 8); inn = p * [.80, 1, 1] + [0, 0, .16]; r = [np.stack([u + [0, h, 0] for h in (0, .012)] + [v_ + [0, h, 0] for h in (.012, 0)]) for u, v_ in zip(p, inn)]; a, b = loft(r); K.add('carbon', *flat(a, fix_out(a - a.mean(0), b), 30))
    for x in (.34, .62): K.add('steel', *tube([[x, .170, c.Z0 - .035 + (x > .5) * .05], [x, .30, c.Z0 + .03 + (x > .5) * .06]], .004, 4)) if not far else None
    z = np.linspace(c.WF + .43, c.WR - .43, 10); w = f.side(np.stack([z, np.full(10, .26)], 1), 10)[:, 0]; r = [np.array([[w_ - .05, .150, q], [w_ + .040 + .012 * smooth((q - z[0]) / .5), .150, q], [w_ + .046 + .012 * smooth((q - z[0]) / .5), .164, q], [w_ + .010, .188, q], [w_ - .05, .200, q]]) for q, w_ in zip(z, w)]; a, b = loft(r); K.add('carbon', *flat(a, fix_out(a - a.mean(0), b), 30))
    for x in (.10, .26, .42): K.add('carbon', *block(x - .006, x + .006, .130, .300, c.Z1 - .30, c.Z1 - .030 - .02 * (x > .3), .004, 1))
    K.add('carbon', *flat(*(lambda a, b: (a, fix_out(a - a.mean(0), b)))(*loft([np.array([[0, y, q], [.60, y + .0, q], [.60, y + .014, q], [0, y + .014, q]]) for y, q in ((.150, c.Z1 - .42), (.160, c.Z1 - .25), (.235, c.Z1 - .035))])), 30))
    for x in (.57,): z1 = c.Z1 + .045; lathed(K, 'chrome', [(-.20, .050), (-.02, .056), (.0, .060), (.002, .056), (-.06, .050), (-.16, .0)], (x, .235, z1), 'z', 26 if not far else 12); lathed(K, 'dark', [(-.055, .0), (-.055, .049)], (x, .235, z1), 'z', 20 if not far else 10)
    # the wing
    y, z = 1.235, 1.985; K2.add('paint2', *blade(-.80, .80, y, z, .300, .026, n=16 if not far else 5, pitch=-.13)); K2.add('paint2', *blade(-.80, .80, y + .052, z + .150, .085, .014, n=10 if not far else 4, pitch=-.55))
    K.add('gloss', *(lambda a, b: flat(a, fix_out(a - a.mean(0), b), 30))(*loft([np.stack([np.full(6, q), np.array([-.085, -.10, -.02, .09, .10, .02]) + y, np.array([-.17, .10, .20, .20, -.02, -.17]) + z], 1) for q in (.800, .812)])))
    for x in (.44,): base_ = f.top([[x, 1.80], [x, 2.0]], 2)[:, 1]; K.add('gloss', *(lambda a, b: flat(a, fix_out(a - a.mean(0), b), 30))(*loft([np.array([[q, base_[0] - .03, 1.79], [q, base_[1] - .03, 1.985], [q, 1.09, 2.00], [q, y - .010, 2.07], [q, y - .010, 1.91], [q, 1.08, 1.87]]) for q in (x - .007, x + .007)])))
    mirror(K, (.865, .935, -.64), (.088, .050, .060), 'carbon', [[.715, .868, -.67], [.790, .905, -.655]], 260 if not far else 90)
    for w in (c.WF, c.WR): # bolted arches
        th = np.linspace(.06, np.pi - .06, 24 if not far else 9); q = np.stack([w + np.cos(th) * (c.R + .060), c.R + np.sin(th) * (c.R + .060)], 1); p = drop(f.f, q[:, 1], q[:, 0], 0, c.hw + .14); p[:, 0] = np.convolve(np.pad(p[:, 0], 3, 'edge'), np.ones(7) / 7, 'valid'); f.line(K, 'gloss', p, .060, .020, .004)
        if not far:
            for i in range(2, 23, 3): n = f.out(p[i:i + 1])[0]; K.add('steel', *tube([p[i] + n * .008, p[i] + n * .017], .007, 6))
    if not far:
        handles(K, f, [(.33, .770)], 'paint'); wipers(K, f, [((.42, -.895), (.06, -.80)), ((-.10, -.92), (-.44, -.845))]); text(K2, 'TASHAN RS', .060, (.0, .655, .003), 'chrome', .003, .35, 1, 0, lambda x, y: f.end(x, y, True)[:, 2]); text(K2, 'RS', .050, (-.28, .487, -.004), 'caliper', .003, .2, -1, 0, lambda x, y: f.end(x, y, False)[:, 2]); f.line(K, 'glow', f.end(np.linspace(0, .74, 20), .806 - .030 * smooth((np.linspace(0, .74, 20) - .5) / .35), True), .010, .006, .001)
    for x in (.34, -.34): seat(K2, x, .34, .30, .245, .60, .30, 'seat', .11, True, 480 if not far else 100); K2.add('caliper', *tube([[x - .09, .93, .47], [x - .10, .78, .40], [x - .06, .42, .25]], .012, 4)) if not far else None
    if not far: K2.add('rimdark', *tube([[-.60, .30, .78], [-.56, .85, .78], [-.47, 1.13, .74], [.47, 1.13, .74], [.56, .85, .78], [.60, .30, .78]], .020, 7)); K2.add('rimdark', *tube([[-.54, .86, .77], [.54, .40, .80]], .018, 6)); K2.add('rimdark', *tube([[.54, .86, .77], [-.54, .40, .80]], .018, 6))
    steering(K2, .34, .715, -.27, .165, .42, 'trim', 3); driver(K2, .34, .40, .20, .24, (0, .30, -.48), tris=900 if not far else 260); K2.add('trim', *pillow(-.64, .64, .60, .785, -.66, -.34, .05)) if not far else None


# ---------- Sherpa 4x4: a tin box that goes anywhere ----------
class Jeep:
    L, W, H, WF, WR, R, tw, rr, hw, Z0, Z1, gaps, tops, pocket = 3.9, 1.75, 1.80, -1.22, 1.18, .42, .285, .215, .875, -1.74, 1.62, [], [], None
    wing = staticmethod(C([-1.80, -1.72, -1.60, -1.45, -1.1, -.92, -.78, -.66, -.54, -.4], [.850, .905, .945, .958, .958, .940, .870, .740, .600, .46])); top = staticmethod(lambda z: 1.030 + .045 * smooth((z + 1.7) / 1.1)); half = staticmethod(lambda z: .500 + .155 * np.clip((z + 1.70) / 1.15, 0, 1))
    DOOR = outline([[-.315, 1.3, 0], [-.285, .705, .13], [.395, .705, .17], [.520, 1.3, 0]])
    def __init__(s): s.b = s.belly = lambda z: 0 * z + .46
    def inside(s, x, y, z): return rmax(rmax(x - .680, np.maximum(-.37 - z, z - 1.570), .03), .545 - y, .02)
    def skin(s, x, y, z):
        x = np.abs(x); o = rmax(rmax(x - s.half(z), y - s.top(z) + .045 * x * x, .050), np.maximum(-1.700 - z, z + .50), .03); o = np.maximum(o, .58 - y)
        tub = rmax(rmax(x - .735, np.abs(y - .755) - .300, .035), np.abs(z - .515) - 1.105, .035); tub = rmax(tub, -s.inside(x, y, z), .010); d = poly_dist(z, y, s.DOOR); tub = rmax(tub, -np.maximum(-d, .58 - x), .016); o = rmin(o, tub, .012)
        w = s.wing(z); o = rmin(o, rmax(rmax(np.abs(x - .6375) - .2375, np.abs(y - w + .030) / np.sqrt(1 + s.wing(z, 1) ** 2) - .030, .022), np.maximum(-1.735 - z, z + .52), .02), .012); o = rmin(o, rmax(np.abs(x - .665) - .010, np.maximum(np.abs(z + .60) - .03, np.maximum(y - .78, .46 - y)), .004), .01)
        face = rmax(rmax(x - .575, np.abs(y - .785) - .225, .085), np.abs(z + 1.715) - .030, .014); o = rmin(o, face, .008)
        bx = rmax(rmax(np.abs(x - .6475) - .2275, y - .955, .035), np.maximum(np.abs(z - s.WR) - .590 + .35 * np.maximum(y - .62, 0) * (z > s.WR), .46 - y), .035); return rmin(o, bx, .014)
    def solid(s, x, y, z, full=False):
        x, y, z = np.broadcast_arrays(np.abs(x), y, z); f = s.skin(x, y, z); wells = np.minimum(*[rmax(np.hypot(y - s.R, z - w) - r, .440 - x, .02) for w, r in ((s.WF, .476), (s.WR, .486))])
        lamp = rmax(np.hypot(x - .430, y - .845) - .103, z + 1.655, .003); G = rmax(rmax(x - .290, np.abs(y - .800) - .125, .035), z + 1.690, .004); o = rmax(f, -wells, .010); o = rmax(rmax(o, -lamp, .004), -G, .005)
        vent = np.minimum.reduce([rmax(np.abs(z - q) - .012, np.abs(y - .990 + .03 * (q + 1)) - .030, .008) for q in (-1.05, -.99, -.93, -.87)]); o = rmax(o, -np.maximum(vent, .012 - x + s.half(z) - .012 - .015), .003); return (o, f, lamp, G, wells, vent) if full else o


def jeep_body(c, h, tris, err=.005):
    f = lambda x, y, z: c.solid(x, y, z); v, t = mesh(f, ((-h * 1.43, .93), (.40, 1.12), (-1.80, 1.70)), h); v, n = snap(f, v, 2); v, t, s, _, (n,) = split(v, t, v[:, 0] - 1e-5, (n,)); v, t, (n,) = compact(v, t[s], (n,)); edge = v[:, 0] < 2e-5; v[edge, 0] = 0; n[edge, 0] = 0; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); mat = np.full(len(t), 'paint', object)
    def size(k, v, n):
        x, y, z = v.T; o, f_, lamp, G, wells, vent = c.solid(x, y, z, True)
        if k == 'floor': return np.minimum(-c.inside(x, y, z) + .012, np.minimum(n[:, 1] - .6, .60 - y))
        if k == 'dark': return np.maximum(-wells - .006, .4825 - y)
        return -{'lamp': lamp, 'grille': G}[k] + .0035
    for k, to, over in (('dark', 'trim', 'paint'), ('floor', 'rubber', 'paint'), ('lamp', 'gloss', 'paint'), ('grille', 'panel', 'paint')):
        g = calm(v, t, size(k, v, n)); g = np.where(np.abs(g) < h * .12, 1e-9, g); v, t, s, par, (n,) = split(v, t, g, (n,)); mat = mat[par]; mat[s & (mat == over)] = to; v, t, n, mat = weld(v, t, n, mat)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); K = Kit(); parts, _ = slim_parts(v, t, n, mat, tris, err, .28)
    for m, (a, b, q, _) in parts.items(): K.add(m, a, b, q)
    return K


def jeep_kit(c, K, K2, far):
    seg = 28 if not far else 12; n8 = 8 if not far else 5; T = lambda m, p, r, k=K, q=None: k.add(m, *tube(p, r, q or n8))
    round_lamp(K, (.430, .845, -1.738), .094, seg=seg); lathed(K, 'amber', [(.030, .0), (.026, .020), (.006, .034), (-.01, .036)], (.700, .905, -1.715), 'z', 14, -1)
    for y in (.735, .800, .865): K2.add('paint', *block(-.290, .290, y - .013, y + .013, -1.742, -1.718, .010)) # three stout bars
    K2.add('chrome', *block(-.065, .065, .955, .985, -1.752, -1.740, .006)) if far else text(K2, 'SHERPA', .058, (0, .949, -1.7455), 'paint2', .003, .55, -1)
    # bumper, winch, hooks and a low hoop
    K2.add('steel', *block(-.800, .800, .500, .640, -1.935, -1.845, .012)); K2.add('trim', *block(-.45, .45, .44, .50, -1.90, -1.70, .01)); v, t = lathe([(-.16, .0), (-.16, .052), (-.150, .052), (-.149, .040), (.149, .040), (.150, .052), (.16, .052), (.16, .0)], 18); v, t, n = flat(v, t, 40); K2.add('rope', v * [.9, 1, 1] + [0, .695, -1.865], t, n)
    for x in (-.19, .19): K2.add('rimdark', *block(x - .035, x + .035, .640, .760, -1.925, -1.805, .012))
    T('rimdark', [[0, .860, -1.885], [.24, .860, -1.885], [.31, .840, -1.885], [.34, .76, -1.887], [.34, .63, -1.890]], .024); lathed(K, 'trim', [(-.05, .0), (-.045, .035), (-.02, .058), (.004, .066), (.012, .060)], (.235, .945, -1.880), 'z', seg, -1); lathed(K, 'chrome', [(-.03, .0), (-.015, .036), (.006, .060)], (.235, .945, -1.880), 'z', seg, -1, 60); lathed(K, 'amber', [(.022, .0), (.018, .034), (.008, .058)], (.235, .945, -1.880), 'z', seg, -1, 60); T('rimdark', [[.235, .88, -1.875], [.235, .85, -1.885]], .012, q=5)
    th = np.linspace(-.5, 4.0, 9 if not far else 5); T('caliper', np.stack([np.full(len(th), .585), .545 + .038 * np.sin(th), -1.965 - .030 * np.cos(th)], 1), .011, q=6)
    # underneath: rails, axles, springs, side steps
    for z0, z1 in ((-1.84, 1.70),): K.add('trim', *block(.36, .44, .37, .47, z0, z1, .01, 1))
    for w in (c.WF, c.WR): K2.add('trim', *tube([[-.58, .40, w], [.58, .40, w]], .045, 8)); a, b = lathe([(-.15, .0), (-.11, .09), (.0, .135), (.11, .09), (.15, .0)], 12); a, b, n = flat(a, b, 60); K2.add('trim', a * [.8, 1, 1] + [.10, .40, w], b, n)
    for s in (-1, 1): K2.add('caliper', *tube([[s * .50, .42, c.WF + .10], [s * .50, .80, c.WF + .02]], .024, 7)); K2.add('caliper', *tube([[s * .50, .42, c.WR - .12], [s * .50, .80, c.WR - .04]], .024, 7)); K2.add('rimdark', *tube([[s * .46, .47, -.62], [s * .80, .400, -.56], [s * .815, .395, -.45], [s * .815, .395, .42], [s * .80, .400, .53], [s * .46, .47, .60]], .028, n8))
    # windscreen on its hinges
    y0, z0, y1, z1, a, b = 1.085, -.505, 1.625, -.355, .700, .655; P = lambda x, k: [x, y0 + (y1 - y0) * k, z0 + (z1 - z0) * k]; T('paint', [P(0, 0), P(a * .6, 0), P(a - .05, .0), P(a, .07), P((a + b) / 2, .5), P(b + .004, .93), P(b - .05, 1.0), P(b * .5, 1.0), P(0, 1.0)], .024, q=8 if not far else 6)
    q = np.array([P(0, .03), P(a - .018, .03), P(b - .014, .97), P(0, .97)]); nn = np.cross(q[1] - q[0], q[3] - q[0]); nn /= np.linalg.norm(nn); nn *= -np.sign(nn[2]); K.add('glass', q, [[0, 2, 1], [0, 3, 2]] if np.cross(q[2] - q[0], q[1] - q[0]) @ nn > 0 else [[0, 1, 2], [0, 2, 3]], [nn] * 4)
    for x in (-.30, .32): K2.add('trim', *tube([P(x, .02) + np.array([0, 0, -.03]), P(x + .05, .25) + np.array([0, 0, -.022])], .006, 5)); K2.add('trim', *tube([P(x - .14, .22) + np.array([0, 0, -.018]), P(x + .22, .26) + np.array([0, 0, -.018])], .006, 5))
    for s in (.60,): K.add('steel', *block(s - .04, s + .04, 1.055, 1.10, -.545, -.475, .006))
    mirror(K, (.835, 1.215, -.50), (.072, .095, .030), 'gloss', [[.705, 1.13, -.49], [.76, 1.16, -.50], [.80, 1.19, -.495]], 220 if not far else 90)
    # cage and canvas
    T('rimdark', [[.655, .98, .500], [.652, 1.35, .497], [.640, 1.57, .492], [.600, 1.655, .490], [.50, 1.684, .490], [0, 1.700, .490]], .026); T('rimdark', [[.660, .98, 1.440], [.655, 1.30, 1.425], [.640, 1.55, 1.410], [.600, 1.636, 1.405], [.50, 1.664, 1.405], [0, 1.680, 1.405]], .024); T('rimdark', [[.625, 1.610, .49], [.630, 1.606, -.05], [.640, 1.600, -.34]], .022); T('rimdark', [[.625, 1.610, .49], [.627, 1.590, 1.41]], .022); T('rimdark', [[.640, 1.40, .50], [.650, 1.02, 1.05]], .020)
    nx, nz = (17, 27) if not far else (7, 7); X, Z = np.meshgrid(np.linspace(0, .80, nx), np.linspace(-.44, 1.52, nz)); side = np.clip((X - .655) / .145, 0, 1); bars = np.array([-.36, .49, 1.405]); k = np.interp(Z, bars, [0, 1, 2]); fr = k - np.floor(np.clip(k, 0, 1.999)); sag = .020 * np.sin(np.pi * np.clip(fr, 0, 1)) ** 2 * (1 - (X / .8) ** 4); Y = np.interp(Z, [-.44, -.36, .49, 1.405, 1.52], [1.655, 1.688, 1.765, 1.746, 1.66]) - .050 * (X / .66) ** 2 - sag - .135 * side ** 1.5; XX = np.minimum(X, .655) + .040 * np.sin(side * np.pi / 2); XX[:, 0] = 0
    a = np.stack([XX, Y, Z], 2).reshape(-1, 3); i = np.arange(nx * nz).reshape(nz, nx); b = np.concatenate([np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:]], 2).reshape(-1, 3), np.stack([i[:-1, :-1], i[1:, 1:], i[:-1, 1:]], 2).reshape(-1, 3)]); m = normals(a, b); flip = (m[:, 1].mean() < 0); b = b[:, ::-1] if flip else b; m = normals(a, b); m[a[:, 0] == 0, 0] = 0; m /= np.linalg.norm(m, axis=1, keepdims=True); K.add('tarp', a, b, m)
    for z in (-.30, .49, 1.405): K.add('leather', *tube([[.668, np.interp(z, bars, [1.688, 1.765, 1.746]) - .065, z], [.702, np.interp(z, bars, [1.688, 1.765, 1.746]) - .16, z], [.655, 1.50, z + .01]], .008, 4)) if not far else None
    # four lamps on the roof
    K2.add('rimdark', *tube([[-.60, 1.708, -.40], [.60, 1.708, -.40]], .015, 7))
    for x in (.20, .50): lathed(K, 'gloss', [(-.085, .0), (-.075, .045), (-.030, .076), (.006, .084)], (x, 1.795, -.420), 'z', seg, -1); round_lamp(K, (x, 1.795, -.428), .074, seg=seg, bezel='gloss'); T('rimdark', [[x, 1.70, -.40], [x, 1.73, -.40]], .012, q=5)
    # spare wheel, can, lamps, rope
    k, s_ = wheel(.385, .255, .215, 'rock', 40 if not far else 20, 800)
    for m in k.m: a, b, n, _ = k.one(m); r = np.array([[0, 0, -1], [0, 1, 0], [1, 0, 0]]); K2.add(m, a @ r.T + [.06, .965, 1.795], b, n @ r.T)
    K2.add('rimdark', *block(-.08, .20, .84, 1.09, 1.60, 1.70, .02)); K2.add('jerry', *pillow(-.665, -.405, .600, .985, 1.640, 1.795, .040)); K2.add('jerry', *tube([[-.62, .975, 1.717], [-.62, 1.035, 1.717], [-.46, 1.035, 1.717], [-.46, .975, 1.717]], .012, 5)); K2.add('leather', *tube([[-.672, .80, 1.63], [-.672, .80, 1.80], [-.40, .80, 1.80], [-.40, .80, 1.63]], .010, 4))
    for m, y, r in (('tail', .760, .048), ('amber', .655, .036)): lathed(K, m, [(.030, .0), (.026, r * .62), (.006, r), (-.01, r * 1.02)], (.690, y, 1.632), 'z', 18 if not far else 9, 1); lathed(K, 'chrome', [(.004, r), (.010, r * 1.05), (.006, r * 1.16), (-.01, r * 1.2)], (.690, y, 1.632), 'z', 18 if not far else 9, 1)
    K2.add('steel', *block(-.800, .800, .445, .545, 1.655, 1.735, .012)); K2.add('caliper', *tube([[.0, .47, 1.74], [.0, .46, 1.83], [.0, .50, 1.855], [.0, .53, 1.83]], .016, 6)); K2.add('chrome', *tube([[-.62, .40, 1.45], [-.62, .395, 1.70]], .024, 8)); lathed(K2, 'dark', [(-.02, .0), (-.02, .019)], (-.62, .395, 1.7215), 'z', 10)
    # snorkel on the left, a bedroll in the back
    K2.add('trim', *tube([[-.60, .955, -.80], [-.655, 1.00, -.74], [-.700, 1.06, -.60], [-.722, 1.20, -.525], [-.700, 1.66, -.385]], [.030, .034, .036, .036, .034], 9)); K2.add('trim', *pillow(-.745, -.655, 1.655, 1.745, -.455, -.325, .020)); K2.add('canvas', *(lambda a, b, n: (a + [0, .735, 1.32], b, n))(*flat(*lathe([(-.50, .0), (-.49, .10), (-.44, .135), (.44, .135), (.49, .10), (.50, .0)], 14), 60)))
    if not far:
        for x in (-.28, .0, .28): a, b, n = flat(*lathe([(-.018, .136), (-.018, .141), (.018, .141), (.018, .136)], 14), 60); K2.add('leather', a + [x, .735, 1.32], b, n)
        for s in (-1, 1): a, b, n = letters('SHERPA 4x4', FONT, .085, .002, .5); r = rot('y', s * np.pi / 2 + s * .134); a, n = a @ r.T, n @ r.T; z = -1.14; K2.add('paint2', a + [s * (float(c.half(z)) + .001), .972, z], b, n)
        for s in (-1, 1): K2.add('trim', *tube([[s * .742, .965, .40], [s * .752, .965, .47], [s * .742, .965, .54]], .008, 5))
        for x, z in ((.30, -1.62), (.33, -.70)): K.add('rimdark', *block(x - .012, x + .012, float(c.top(z)) - .01, float(c.top(z)) + .012, z - .03, z + .03, .004, 1))
    K2.add('panel', *block(-.655, .655, .83, 1.02, -.40, -.345, .03)); [lathed(K2, 'chrome', [(.004, .0), (.004, .030), (.010, .034), (.0, .038)], (x, .945, -.344), 'z', 14, 1) for x in (.24, .34, .44)] if not far else None
    for x in (.34, -.34): seat(K2, x, .735, .340, .225, .56, .20, 'seat', .05, True, 460 if not far else 90)
    T('rimdark', [[.34, .55, .12], [.34, .68, .12]], .05, K2, 5); T('rimdark', [[-.34, .55, .12], [-.34, .68, .12]], .05, K2, 5); T('rimdark', [[.04, .55, -.02], [.06, .80, -.05]], .010, K2, 5)
    steering(K2, .34, 1.015, -.205, .180, .45, 'trim', 3); driver(K2, .34, .785, .245, .16, (0, .235, -.450), tris=1000 if not far else 280, r=.18)


# ---------- the police jeep, close up ----------
def police():
    import ordinary; keep = ordinary.Car; ordinary.Car = Hero; c = ordinary.suv(); ordinary.Car = keep; c.pocket = (-.03, -.018, .060)
    def mouth(s, x, y, z, n, e): return prism(x, y, outline([[-.1, .925, 0], [.42, .918, .03], [.43, .740, .05], [.36, .665, .05], [-.1, .665, 0]]), n, .045)
    c.win.pop('grille'); c.bandy = (.675, .905); c.cuts = [('mouth', mouth, .008, 'panel')]; return c


def police_kit(c, K, K2, far):
    f = Fit(c); seg = 24 if not far else 12; zc = lambda x, y, b=False: float(f.end(x, y, b)[0, 2])
    def on(w, y, off): x = np.linspace(.3, .92, 60); z = f.end(x, np.full(60, y), False)[:, 2]; k = np.nanargmin(np.abs(x + z - c.Z0 - w)); return np.array([x[k], y, z[k]]) + np.array([-.45, -.1, .9]) * off
    for w, r in ((.625, .046), (.765, .042)): round_lamp(K, on(w, .872, .034), r, lens=False, seg=seg, bezel='chrome', bulb=.45, bowl=.5)
    q = np.array([on(w, y, .018) for w, y in ((.49, .822), (.66, .822), (.82, .830), (.98, .865), (1.10, .920))]); K.add('drl', *flat(*sweep(spline(q, 14 if not far else 6), half(.014, .009), up=(-.3, .2, -1)), 60))
    for y in (.712, .765, .818, .871): x = np.linspace(0, .405 - .04 * (y < .72), 7 if not far else 3); K.add('chrome', *flat(*sweep(np.stack([x, np.full(len(x), y), f.end(x, np.full(len(x), y), False)[:, 2] + .014], 1), round_rect(.018, .014, .004, 2)), 40))
    handles(K, f, [(.11, .985), (1.02, 1.005)], 'paint'); mirror(K, c.mirror, (.098, .070, .075), 'trim', [[.84, 1.14, -.80], [.90, 1.17, -.795], [.96, 1.19, -.785]], 260 if not far else 90)
    if not far: wipers(K, f, [((.46, -1.075), (.10, -.985)), ((-.10, -1.10), (-.46, -1.03))])
    import ordinary; o = ordinary.polkit(far); o.m.pop('navy')
    for m in o.m: K2.m.setdefault(m, []).extend(o.m[m])
    for m, *q in ordinary.rails(far): K2.add(m, *q)
    # bull bar, towing eye, aerial, tail lamps' frames, steps
    z = c.Z0 - .085; T = lambda p, r=.026, k=K: k.add('gloss', *tube(p, r, 9 if not far else 5)); T([[0, .985, z + .01], [.30, .985, z + .01], [.37, .955, z + .012], [.395, .88, z + .012], [.395, .44, z + .020]]); T([[0, .560, z], [.55, .560, z + .03], [.74, .560, z + .13], [.80, .560, z + .24]]); K.add('gloss', *tube([[.395, .60, z + .01], [.395, .60, z + .15]], .020, 6))
    K2.add('trim', *tube([[-.66, 1.74, 1.55], [-.66, 2.30, 1.72], [-.66, 2.52, 1.80]], [.007, .004, .002], 5)); K2.add('steel', *block(-.07, .07, .40, .46, c.Z1 - .05, c.Z1 + .11, .01)); K.add('trim', *tube([[.86, .36, -.92], [.885, .345, -.85], [.885, .345, .85], [.86, .36, .92]], .030, 6)); z1 = c.Z1 + .012; K2.add('chrome', *tube([[-.56, .30, c.Z1 - .25], [-.56, .295, z1]], .028, 9)); lathed(K2, 'dark', [(-.03, .0), (-.03, .023)], (-.56, .295, z1 + .001), 'z', 10)
    for x in (.38, -.38): seat(K2, x, .62, .34, .24, .60, .20, 'seat', .05, True, 400 if not far else 90)
    seat(K, 0, .64, 1.20, .62, .52, .20, 'seat', .0, False, 220 if not far else 80); steering(K2, .38, .965, -.245, .185, .45); driver(K2, .38, .67, .25, .15, (0, .265, -.48), 'navy', 'khaki', 900 if not far else 260, .18, True); driver(K2, -.38, .67, .25, .18, (0, .10, -.42), 'navy', 'khaki', 900 if not far else 260, .12, True); K2.add('trim', *pillow(-.74, .74, .86, 1.035, -.78, -.42, .05)) if not far else None


CARS = dict(rani=(rani, rani_kit, ('steel', dict(band=True)), ('steel', dict(band=True)), (.700, -.75, 1.25, .24, .93), [(.405, .46, .105, False, -2.125), (.560, .46, .105, True)]),
    chhotu=(chhotu, chhotu_kit, ('alloy', dict(n=6, lip=.0)), ('alloy', dict(n=6, lip=.0)), (.650, -.62, 1.30, .24, .88), [(.405, .46, .105, False, -1.825), (.400, .46, .105, True, 1.825)]),
    sherpa=(Jeep, jeep_kit, ('rock', {}), ('rock', {}), None, [(.570, .46, .105, False, -1.936), (.495, .40, .095, True, 1.736)]),
    police=(police, police_kit, ('alloy', dict(n=5, lip=.0)), ('alloy', dict(n=5, lip=.0)), (.800, -.80, 1.95, .34, 1.06), [(.465, .48, .105, False, -2.398), (.760, .50, .11, True)]),
    tashan=(tashan, tashan_kit, ('alloy', dict(n=7, lip=.036, face='gold', back='gold')), ('alloy', dict(n=7, lip=.058, face='gold', back='gold', tw=.285, inset=.005)), (.690, -.68, 1.15, .20, .80), [(.400, .46, .105, False, -2.172), (.520, .48, .105, True)]))


def make(name, h, tris, out):
    T0 = time.time(); far = tris < 7000; shape, kit, wf, wr, tub, pl = CARS[name]; c = shape(); K = (jeep_body if name == 'sherpa' else body)(c, h, tris, .005 if not far else .02); print('body', round(time.time() - T0, 1), 's', K.tris(), flush=True); K2 = Kit(); f = Fit(c)
    if not far:
        for p in c.gaps: K.add('gap', *ribbon(f.f, f.side(p, 40), .010, .0008))
        for p in c.tops: K.add('gap', *ribbon(f.f, f.top(p, 40), .010, .0008))
    else:
        for p in c.gaps: K.add('gap', *ribbon(f.f, f.side(p, 10), .011, .0016))
    if tub: cabin_tub(K, c, *tub)
    kit(c, K, K2, far); plates(K2, f, pl); K.mirror().merge(K2); W = {}
    for m in ('tyre', 'rim', 'rimdark', 'disc', 'caliper'): # wheel stuff that does not turn with the wheels
        if m in K.m: K.m[m + '.b'] = K.m.pop(m)
    for nm, zc, (st, o) in (('front', c.WF, wf), ('rear', c.WR, wr)):
        tw = o.get('tw', c.tw); k, s = wheel(c.R, tw, c.rr, st, 48 if not far else 26, o.get('tris', 3400) if not far else 760, **{q: v for q, v in o.items() if q not in ('tw', 'tris', 'inset')}); xw = c.hw - .012 - tw / 2 + o.get('inset', 0); W[nm] = (k.m, s.m, tw, zc, xw)
        for g in (1, -1): K.merge(Kit().merge(k).merge(s), (g * xw, c.R, zc), g < 0)
    q = K.tris(); print(name, sum(q.values()), q, round(time.time() - T0, 1), 's'); K.save(WORK + f'/{out}.npz'); pickle.dump(W, open(WORK + f'/{out}.wheels', 'wb'))


if __name__ == '__main__': make(sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else .010, int(sys.argv[3]) if len(sys.argv) > 3 else 12000, sys.argv[4] if len(sys.argv) > 4 else sys.argv[1])
