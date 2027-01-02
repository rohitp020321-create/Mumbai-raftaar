"""Everyday Mumbai traffic in the same digital clay: python ordinary.py name [cell] [body triangles] -> t_<name>.npz + .wheels
   Shapes are our own: no maker's design, no badges. Sizes match what the race rules use."""
import sys, time, pickle, numpy as np
from carkit import *
from wheels import disc, rim

I = np.interp


def drop(f, a, b, axis, start, step=-.01, far=150):
    """Where rays along one axis first meet a solid, looking at every ray's whole path in one go."""
    a, b = np.asarray(a, float), np.asarray(b, float); i, j = [k for k in range(3) if k != axis]; n = len(a); c = start + step * np.arange(far); p = np.zeros((n * far, 3)); p[:, i], p[:, j], p[:, axis] = np.repeat(a, far), np.repeat(b, far), np.tile(c, n); v = f(p[:, 0], p[:, 1], p[:, 2]).reshape(n, far)
    hit = (v[:, 1:] <= 0) & (v[:, :-1] > 0); k = hit.argmax(1); ok = hit.any(1); o = np.full((n, 3), np.nan); o[:, i], o[:, j] = a, b; r = np.arange(n); v0, v1 = v[r, k], v[r, k + 1]; t0, t1 = c[k], c[k + 1]
    for _ in range(5):
        tm = np.where(ok, t0 + (t1 - t0) * np.clip(v0 / np.where(v0 == v1, 1, v0 - v1), .02, .98), start); q = np.zeros((n, 3)); q[:, i], q[:, j], q[:, axis] = a, b, tm; vm = f(q[:, 0], q[:, 1], q[:, 2]); g = vm > 0; t0, v0 = np.where(g, tm, t0), np.where(g, vm, v0); t1, v1 = np.where(g, t1, tm), np.where(g, v1, vm)
    o[:, axis] = np.where(ok, tm, np.nan); return o


def ribbon(f, pts, width=.012, lift=.0006):
    """A strip lying on a solid along 3D points: for panel gaps."""
    p = pts[~np.isnan(pts).any(1)]; g = grad(f, p); n = g / np.linalg.norm(g, axis=1, keepdims=True); d = np.gradient(p, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); s = np.cross(n, d); s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-9); q, _ = snap(f, np.concatenate([p - s * width / 2, p + s * width / 2]), 2, .003); k = len(p); nn = np.concatenate([n, n]); v = q + nn * lift
    i = np.arange(k - 1); t = np.concatenate([np.stack([i, i + k, i + 1], 1), np.stack([i + 1, i + k, i + k + 1], 1)]); fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); t = t if (fn * nn[t[:, 0]]).sum() > 0 else t[:, ::-1]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; return v, t, nn, np.concatenate([np.stack([l, np.zeros(k)], 1), np.stack([l, np.ones(k)], 1)])
C = lambda z, v: curve(z, v)


class Car:
    def __init__(s, **p):
        s.__dict__.update(p); s.Z0, s.Z1 = -s.L / 2, s.L / 2; s.hw = s.W / 2
        for k in ('lean', 'plan', 'hood', 'nose', 'nlean', 'tail', 'tlean', 'roof', 'cabw', 'tumble'): setattr(s, '_' + k, C(*getattr(s, k)))
        s.win = {k: [outline(q) for q in v] if np.ndim(v[0][0]) else [outline(v)] for k, v in s.win.items()}

    def wall(s, x, y, z):
        v = s.hw * s._plan(z) - s._lean(y); v = v - s.crease[1] * smooth((y - s.crease[0] - .10 * (z - s.Z0) / s.L * s.crease[2]) / .012); q = x - v
        for w in (s.WF, s.WR): d = np.hypot(y - s.R, z - w); q = q - s.flare * np.exp(-((d - s.R - .055) / .035) ** 2)
        return q / hyp(s._lean(y, 1), s.hw * s._plan(z, 1))

    def ends(s, x, y, z):
        n = (s.Z0 + s._nose(x) + s._nlean(y) - z) / hyp(np.clip(s._nose(x, 1), 0, 3), s._nlean(y, 1)); e = (z - s.Z1 + s._tail(x) + s._tlean(y)) / hyp(np.clip(s._tail(x, 1), 0, 3), s._tlean(y, 1)); return n, e

    def cabin(s, x, y, z, e):
        k = z - s.wrap[0] * x * x * I(z, [s.WF, s.WF + 1.1, 0.2], [1, .7, 0]) + s.wrap[1] * x * x * I(z, [.3, 1.0, 1.6], [0, .8, 1]); r = (y - s._roof(k) + s.crown * x * x) / hyp(s._roof(k, 1), 2 * s.crown * x)
        yy = np.maximum(y, s.belt - .05); q = (x - s._cabw(z) + s._tumble(yy)) / hyp(s._tumble(yy, 1), s._cabw(z, 1)); return np.maximum(rmax(rmax(r, q, .075, 2.3), e, .05), s.belt - .12 - y)

    def skin(s, x, y, z):
        h = s._hood(z); t = (y - h + s.dome * x * x + np.where(x > .5, .5 * (x - .5) ** 2, 0)) / hyp(s._hood(z, 1), 2 * s.dome * x); n, e = s.ends(x, y, z)
        f = rmax(s.wall(x, y, z), t, s.round); f = rmax(f, n, .045); f = rmax(f, e, .035); return rmin(f, s.cabin(x, y, z, e), s.join), n, e

    def solid(s, x, y, z, full=False):
        x, y, z = np.broadcast_arrays(np.abs(x), y, z); f, n, e = s.skin(x, y, z); o = f; wells = 9.
        for w in (s.WF, s.WR): wells = np.minimum(wells, rmax(np.hypot(y - s.R, z - w) - s.R - s.gap, s.hw - .34 - x, .03))
        belly = s.low + .05 * np.maximum(z - s.Z1 + .5, 0) * 2 - y; o = rmax(rmax(o, -wells, .010), belly, .03); return (o, f, n, e, wells, belly) if full else o


def hyp(*a): return np.sqrt(1 + sum(q * q for q in a))


def tyre(r, w, rr, seg=26):
    h = w / 2; s = r - rr
    if seg < 14: return flat(*lathe([(-h, rr), (-h + .02, r), (h - .02, r), (h, rr)], seg), 42)
    P = [(-h + .006, rr + s * .30), (-h + .014, rr + s * .94), (-h + .034, r), (-.012, r), (-.010, r - .006), (.010, r - .006), (.012, r), (h - .034, r), (h - .016, rr + s * .94), (h + .002, rr + s * .55), (h - .012, rr - .004)]; v, t = lathe(P, seg); return flat(v, t, 42)


def light_rim(r, w, n, tris):
    """Alloy face without its hidden back, kept to a few hundred triangles."""
    a, b = rim(r, w, n=n, tris=2400, h=.005); V, T, N, M, k = [], [], [], [], 0
    for q, m in ((a, 'rim'), (b, 'rimdark')): v, t, nn = q; keep = nn[t][:, :, 0].max(1) > -.25; V.append(v); T.append(t[keep] + k); N.append(nn); M += [m] * int(keep.sum()); k += len(v)
    v, t, nn = np.concatenate(V), np.concatenate(T), np.concatenate(N); key = np.round(v * 2e4).astype(np.int64); _, f, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); t = inv[t]; ok = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2]); r, _ = slim_parts(v[f], t[ok], nn[f], np.array(M, object)[ok], tris, .09, .10); return [r.get(m, (np.zeros((0, 3)), np.zeros((0, 3), int), np.zeros((0, 3))))[:3] for m in ('rim', 'rimdark')]


def hub(r, w, n=5, seg=26, alloy=True, tris=700):
    """A wheel face: alloy spokes, or a plain pressed-steel wheel for buses and taxis."""
    k = Kit()
    if seg < 14: h = w / 2; v, t = lathe([(h - .004, r), (h - .045, r * .62), (h - .012, .0)], seg); k.add('rim' if alloy else 'steel', *flat(v, t, 50)); return k
    if alloy: a, b = light_rim(r, w, n, tris); k.add('rim', *a); k.add('rimdark', *b); k.add('rimdark', *flat(*lathe([(w / 2 - .075, .03), (w / 2 - .078, r)], seg), 50))
    else:
        h = w / 2; v, t = lathe([(h - .012, r + .002), (h - .020, r - .020), (h - .050, r * .80), (h - .060, r * .62), (h - .035, r * .46), (h - .030, r * .30), (h - .012, r * .26), (h - .006, r * .12), (h - .004, .0)], seg); k.add('steel', *flat(v, t, 32))
        for a in np.linspace(0, 2 * np.pi, 10, endpoint=False): c = np.array([0, np.cos(a), np.sin(a)]) * r * .71; u = np.array([0, -np.sin(a), np.cos(a)]); q = np.array([0, np.cos(a), np.sin(a)]); p = [c + u * .024 * np.cos(b) * r / .2 + q * .017 * np.sin(b) * r / .2 + [h - .052, 0, 0] for b in np.linspace(0, 2 * np.pi, 8, endpoint=False)]; k.add('gap', p, [[0, i, i + 1] for i in range(1, 7)], [[1, 0, 0]] * 8)
    return k


def calm(v, t, g, near=.05, rounds=5):
    k = (np.abs(g[t]) < near).any(1); e = t[k][:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2); c = np.zeros(len(v)); np.add.at(c, e[:, 0], 1); np.add.at(c, e[:, 1], 1); g = g.copy()
    for _ in range(rounds): a = np.zeros(len(v)); np.add.at(a, e[:, 0], g[e[:, 1]]); np.add.at(a, e[:, 1], g[e[:, 0]]); g = np.where(c > 0, g * .4 + .6 * a / np.maximum(c, 1), g)
    return g


def pd(a, b, P): return np.max([poly_dist(a, b, q) for q in P], 0)


def weld(v, t, n, mat):
    """Join points that sit on the same spot and drop triangles with no size left."""
    _, f, inv = np.unique(np.round(v * 1e5).astype(np.int64), axis=0, return_index=True, return_inverse=True); t = inv.ravel()[t]; ok = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2]); m = np.zeros((len(f), 3)); np.add.at(m, inv.ravel(), n); return v[f], t[ok], m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9), mat[ok]


def body(c, h, tris, err=.006):
    """Mesh the shape and cut it into paint, glass, lamps and trim."""
    f = c.solid; v, t = mesh(f, ((-h * 1.43, c.hw + .05), (c.low - .05, c.H + .04), (c.Z0 - .04, c.Z1 + .04)), h); v, n = snap(f, v, 2); v, t, s, _, (n,) = split(v, t, v[:, 0] - 1e-5, (n,)); v, t, (n,) = compact(v, t[s], (n,)); edge = v[:, 0] < 2e-5; v[edge, 0] = 0; n[edge, 0] = 0; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); W = c.win; mid = c.mid

    def size(k, v):
        x, y, z = v.T; fr, bk = x + (z - c.Z0), x + (c.Z1 - z); side = lambda p: np.where((x > c.hw * .55) & (y > c.belt - .2), pd(z, y, p), -.05)
        if k == 'dark': o, f_, nn, e, w, b = c.solid(x, y, z, True); return np.maximum(-w - .006 - 0 * x, b + .004)
        if k.startswith('side') or k == 'pillar': return side(W[k])
        if k in ('screen', 'cowl'): return np.where((z < mid) & (y > c.belt - .1) & (x < c.hw), pd(x, y, W[k]), -.05)
        if k in ('rear', 'rearb'): return np.where((z > mid) & (y > c.belt - .25), pd(x, y, W[k]), -.05)
        if k in ('tailp', 'tailp2', 'btrim', 'chrome2'): return np.where(z > mid, pd(bk, y, W[k]), -.05)
        if k == 'clad': d = np.minimum(np.hypot(y - c.R, z - c.WF), np.hypot(y - c.R, z - c.WR)); return np.maximum(c.R + c.gap + .055 - d, c.clad - y) if c.clad else np.full(len(x), -.05)
        if k == 'roofp': return y - c.roofline - 0 * x
        if k == 'band': return np.minimum(y - c.bands[0], c.bands[1] - y) + 0 * x
        if k == 'skirt': return c.skirt - y + 0 * x
        return np.where(z < mid, pd(fr, y, W[k]), -.05)
    mat = np.full(len(t), 'paint', object); R = [('dark', 'trim', 'paint')] + ([('band', 'paint2', 'paint')] if c.bands else []) + ([('skirt', 'trim', 'paint')] if c.skirt else []) + ([('roofp', 'paint2', 'paint')] if c.roofline else []) + ([('clad', 'trim', 'paint')] if c.clad else []) + [(k, to, over) for k, to, over in (('btrim', 'trim', 'paint'), ('intake', 'trim', 'paint'), ('grille', 'panel', 'paint'), ('cowl', 'gloss', 'paint'), ('cowl', 'gloss', 'paint2'), ('screen', 'window', 'gloss'), ('rearb', 'gloss', 'paint'), ('rearb', 'gloss', 'paint2'), ('rear', 'window', 'gloss'), ('side', 'gloss', 'paint'), ('side', 'gloss', 'paint2'), ('side1', 'window', 'gloss'), ('side2', 'window', 'gloss'), ('side3', 'window', 'gloss'), ('side1', 'litwin', 'paint'), ('side2', 'litwin', 'paint'), ('side3', 'litwin', 'paint'), ('rear', 'litwin', 'paint'), ('fup', 'window', 'paint'), ('lampf', 'lampf', 'paint'), ('tailp', 'tail', 'paint'), ('tailp2', 'white0', 'tail')) if k in W]
    for k, to, over in R:
        g = size(k, v); g = calm(v, t, g) if k in ('dark', 'clad') else g; g = np.where(np.abs(g) < h * .12, 1e-9, g); v, t, s, par, (n,) = split(v, t, g, (n,)); mat = mat[par]; mat[s & (mat == over)] = to; v, t, n, mat = weld(v, t, n, mat)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    # glass sits a little in from the metal; lamps too
    inn = np.zeros(len(v)); dep = lambda q, d, w: d * smooth(q / w)
    for k, d in (('screen', .004), ('rear', .004), ('side1', .007), ('side2', .007), ('side3', .007), ('grille', .022), ('intake', .030)):
        if k in W: inn = np.maximum(inn, dep(size(k, v), d, .010))
    if isinstance(c, Coach): inn[:] = 0 # a bus is big and flat: bent shine round its windows would show
    v = v - n * inn[:, None]; moved = inn > 1e-6; m = normals(v, t); near = np.zeros(len(v), bool); near[t[moved[t].any(1)].ravel()] = True; n = np.where(near[:, None], m, n); n[v[:, 0] == 0, 0] = 0; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    K = Kit(); parts, log = slim_parts(v, t, n, mat, tris, err, .24)
    for m, (a, b, q, _) in parts.items(): K.add(m, a, b, q)
    return K


def look_in(c, v, n):
    """Where each bus window sits, so the game can draw the inside: metres along the wall, and height above that deck's floor."""
    back = np.abs(n[:, 2]) > .7; along = np.where(back, -v[:, 0], v[:, 2] * np.sign(n[:, 0])); return np.stack([np.where(back, .9 + (along + 1.25) * .04, (along / 12 + .5) * .875), (v[:, 1] - np.where(v[:, 1] > 2.9, 2.50, c.floor)) / 2], 1)


def finish(c, K, far=False):
    """Everything that bolts on: gaps, mirrors, handles, lamps, plates, wheels."""
    f = lambda x, y, z: c.skin(np.abs(x), y, z)[0]; zc = lambda x, y, back: (lambda p: p[0, 2])(drop(f, np.array([x]), np.array([y]), 2, (c.Z1 + .1) if back else (c.Z0 - .1), -.01 if back else .01)); K2 = Kit()
    def bx(m, x0, x1, y0, y1, z0, z1, r=.006, k=K, both=False): q = round_rect(x1 - x0, y1 - y0, min(r, (x1 - x0) * .45, (y1 - y0) * .45), 2) + [(x0 + x1) / 2, (y0 + y1) / 2]; a, b = loft([np.stack([q[:, 0], q[:, 1], np.full(len(q), z)], 1) for z in (z0, z1)]); k.add(m, *flat(a, fix_out(a - a.mean(0), b), 40))
    if not far:
        side = lambda p, k=20: drop(f, *(lambda q: (q[:, 1], q[:, 0]))(spline(p, k)), 0, c.hw + .1); above = lambda p, k=18: drop(f, *(lambda q: (q[:, 0], q[:, 1]))(spline(p, k)), 1, c.H + .1)
        for p in c.gaps: K.add('gap', *ribbon(f, side(p), .010, .0010))
        for p in c.tops: K.add('gap', *ribbon(f, above(p), .010, .0010))
        for z, y in c.handles: p = drop(f, np.array([y]), np.array([z]), 0, c.hw + .1)[0]; q = round_rect(.026, .15, .010, 3); r = [np.stack([np.full(len(q), p[0] + d), q[:, 0] + y, q[:, 1] + z], 1) for d in (-.01, .018)]; a, b = loft(r); K.add(c.handle, *flat(a, fix_out(a - a.mean(0), b), 50))
        if not isinstance(c, Coach):
            mx, my, mz = c.mirror
            def mirror(x, y, z): x, y, z = x - mx, y - my, z - mz; r = ((np.abs(x) / .098) ** 2.8 + (np.abs(y) / .068) ** 2.8 + (np.abs(z + .010) / .075) ** 2.2) ** (1 / 2.6); return rmax((r - 1) * .055, z - .030, .010)
            a, b = mesh(mirror, ((mx - .13, mx + .13), (my - .10, my + .10), (mz - .11, mz + .06)), .008); a, q = snap(mirror, a, 2); a, b, s, par, (q,) = split(a, b, a[:, 2] - mz - .0275, (q,)); r = slim_parts(a, b, q, np.where(s, 'mirror', c.mirrorpaint).astype(object), 150, .03)[0]
            for m in r: K.add(m, *r[m][:3])
            a, b = sweep([[mx - .15, my - .075, mz - .02], [mx - .06, my - .045, mz - .015], [mx, my - .03, mz - .01]], round_rect(.022, .05, .008, 2)); K.add('trim', *flat(a, b, 50))
    for m, q in c.strips: # bars across the nose, or the tail when a sixth number is given, following its curve
        x0, x1, y0, y1, d = q[:5]; bk = len(q) > 5; th = q[5] if bk else q[4] * 0 + .020; xs = np.linspace(x0, x1, 7 if not far else 3); z = drop(f, xs, np.full(len(xs), (y0 + y1) / 2), 2, c.Z1 + .1 if bk else c.Z0 - .1, -.01 if bk else .01)[:, 2]; P = np.stack([xs, np.full(len(xs), (y0 + y1) / 2), z + d], 1); ok = ~np.isnan(P).any(1); K.add(m, *flat(*sweep(P[ok], round_rect(th, y1 - y0, min(.012, th * .4, (y1 - y0) * .4), 2)), 40))
    for m, pts, w in c.glow: # light strips: (u, y) pairs round the corner, front if w > 0 else back
        P = []
        for x, y in pts: q = zc(x, y, w < 0); P.append([x, y, q + (.003 if w < 0 else -.003)])
        K.add(m, *flat(*sweep(spline(P, 8 if not far else 3), round_rect(abs(w), abs(w) * .8, .003, 2)), 40))
    for x, y, r in c.beams:
        z = zc(x, y, False); a, b = lathe([(-.010, .0), (-.008, r * .7), (-.001, r), (.004, r * 1.16), (.03, r * 1.2)], 14 if not far else 7); a = np.stack([a[:, 1] + x, a[:, 2] + y, a[:, 0] + z + .004], 1); b = fix_out(a - a.mean(0), b); w = (b < (14 if not far else 7) * 3).all(1); K.add('white', *flat(a, b[w], 50)); K.add('chrome', *flat(a, b[~w], 50))
    K.mirror()
    if 'litwin' in K.m: K.m['litwin'] = [(v, t, n, look_in(c, v, n)) for v, t, n, _ in K.m['litwin']]
    for y, w, h, back in c.plates:
        z = (max if back else min)(zc(q, y, back) for q in (0., w * .25, w * .48)); s = 1 if back else -1; bx('trim', -w / 2, w / 2, y - h / 2, y + h / 2, z - .02, z + .012 * s, .008, K2) if s > 0 else bx('trim', -w / 2, w / 2, y - h / 2, y + h / 2, z - .012, z + .02, .008, K2); z += .0135 * s; a = w / 2 - .008; b = h / 2 - .007
        q = [[-a, y - b, z], [a, y - b, z], [a, y + b, z], [-a, y + b, z]]; q = q if s > 0 else [[-p[0], p[1], p[2]] for p in q]; K2.add('plate', q, [[0, 1, 2], [0, 2, 3]], [[0, 0, s]] * 4, [[0, 0], [1, 0], [1, 1], [0, 1]])
    for a in c.extra(far): K2.add(*a)
    K.merge(K2); W = {}
    for nm, zc_ in (('front', c.WF), ('rear', c.WR)):
        k = Kit(); k.add('tyre', *tyre(c.R, c.tw, c.rr, 26 if not far else 12)); k.merge(hub(c.rr, c.tw, c.spokes, 26 if not far else 12, c.alloy, 430)); W[nm] = (k.m, {}, c.tw, zc_, c.hw - .012 - c.tw / 2)
        for s in (1, -1): K.merge(k, (s * (c.hw - .012 - c.tw / 2), c.R, zc_), s < 0)
    return K, W


def boxy(m, x0, x1, y0, y1, z0, z1, r=.02): q = round_rect(x1 - x0, z1 - z0, r, 3) + [(x0 + x1) / 2, (z0 + z1) / 2]; a, b = loft([np.stack([q[:, 0], np.full(len(q), y), q[:, 1]], 1) for y in (y0, y1)]); return (m, *flat(a, fix_out(a - a.mean(0), b), 40))
def decal(x, y0, y1, z0, z1, m='board', side=0, uv=((0, 0), (1, 0), (1, 1), (0, 1))):
    """A flat picture facing back (side 0), front (1), right (2) or left (3). x is the plane it lies in."""
    a, b = (z0, z1); q = {0: [(a, y0, x), (b, y0, x), (b, y1, x), (a, y1, x)], 1: [(b, y0, x), (a, y0, x), (a, y1, x), (b, y1, x)], 2: [(x, y0, b), (x, y0, a), (x, y1, a), (x, y1, b)], 3: [(x, y0, a), (x, y0, b), (x, y1, b), (x, y1, a)]}[side]; n = {0: (0, 0, 1), 1: (0, 0, -1), 2: (1, 0, 0), 3: (-1, 0, 0)}[side]; return (m, q, [[0, 1, 2], [0, 2, 3]], [n] * 4, uv)


Y = [.14, .22, .34, .50, .64, .76, .86, .95, 1.05, 1.2]
base = dict(bands=None, skirt=0, crease=(.80, .010, .5), flare=.010, gap=.050, round=.045, join=.035, dome=.07, crown=.055, wrap=(.34, .20), low=.17, clad=0, roofline=0, handle='paint', mirrorpaint='paint', alloy=True, spokes=5, lean=(Y, [.075, .035, .012, 0, .002, .008, .020, .045, .085, .17]), tumble=([.85, .95, 1.05, 1.15, 1.25, 1.35, 1.45, 1.55], [-.012, 0, .018, .044, .078, .122, .178, .25]), extra=lambda far: [], beams=[], glow=[], strips=[])


def hatch():
    return Car(**{**base, **dict(L=3.70, W=1.65, H=1.50, WF=-1.155, WR=1.215, R=.292, tw=.18, rr=.205, belt=.93, mid=.35,
        plan=([-1.85, -1.6, -1.2, -.6, .5, 1.1, 1.5, 1.85], [.905, .958, .990, 1.0, 1.0, .990, .965, .925]), hood=([-1.95, -1.78, -1.6, -1.35, -1.1, -.9, 0, 1.0, 1.9], [.640, .745, .812, .880, .930, .960, .975, 1.00, 1.02]),
        nose=([0, .3, .5, .62, .72, .80, .88], [0, .014, .050, .100, .175, .290, .46]), nlean=([.14, .22, .32, .44, .54, .64, .72, .80, .9], [.100, .048, .012, 0, .008, .030, .070, .140, .27]),
        tail=([0, .35, .55, .68, .76, .82, .9], [0, .012, .040, .085, .140, .215, .36]), tlean=([.14, .24, .38, .52, .64, .80, .95, 1.05, 1.2, 1.35, 1.5], [.090, .024, 0, .010, .036, .050, .066, .090, .170, .275, .40]),
        roof=([-1.15, -.95, -.75, -.5, -.25, -.05, .15, .5, .9, 1.25, 1.5, 1.75, 2.0], [.84, .955, 1.078, 1.215, 1.337, 1.418, 1.466, 1.497, 1.490, 1.462, 1.430, 1.385, 1.33]), cabw=([-1.1, -.9, -.6, -.2, .6, 1.2, 1.7], [.645, .690, .722, .740, .745, .728, .690]),
        win=dict(cowl=[[-.1, .945, 0], [.64, .945, .03], [.585, 1.42, .05], [-.1, 1.455, 0]], screen=[[-.1, .985, 0], [.605, .985, .03], [.552, 1.395, .04], [-.1, 1.425, 0]], rearb=[[-.1, 1.02, 0], [.645, 1.02, .05], [.590, 1.40, .06], [-.1, 1.44, 0]], rear=[[-.1, 1.05, 0], [.610, 1.05, .05], [.560, 1.36, .05], [-.1, 1.385, 0]],
            side=[[-.745, .942, .02], [.2, .962, .3], [1.20, .990, .03], [1.285, 1.11, .05], [1.145, 1.345, .08], [.55, 1.405, .2], [.08, 1.390, .12], [-.26, 1.280, .2]], side1=[[-.660, .962, .015], [.225, .980, .02], [.215, 1.375, .02], [.06, 1.365, .08], [-.26, 1.250, .2]], side2=[[.285, .982, .02], [.930, .995, .02], [.965, 1.345, .03], [.60, 1.385, .2], [.275, 1.378, .02]], side3=[[.985, 1.000, .02], [1.185, 1.008, .02], [1.245, 1.115, .04], [1.120, 1.315, .05], [1.02, 1.335, .03]],
            lampf=[[.405, .640, .02], [.60, .672, .1], [.98, .790, .04], [1.12, .812, .03], [1.02, .700, .05], [.74, .575, .05], [.45, .560, .03]], grille=[[-.1, .650, 0], [.375, .640, .02], [.400, .570, .02], [-.1, .575, 0]], intake=[[-.1, .440, 0], [.52, .440, .04], [.60, .300, .05], [-.1, .275, 0]],
            tailp=[[.60, .700, .03], [.83, .690, .05], [1.06, .790, .04], [1.10, .960, .03], [.97, 1.015, .03], [.79, .960, .05], [.64, .860, .05]], tailp2=[[.66, .715, .01], [.86, .715, .02], [.93, .770, .02], [.68, .770, .02]], btrim=[[-.1, .395, 0], [.70, .395, .06], [.82, .26, .05], [-.1, .1, 0]]),
        gaps=[[[-.700, .935], [-.755, .80], [-.745, .55], [-.690, .34], [-.60, .265]], [[-.60, .265], [-.1, .258], [.25, .262]], [[.250, .262], [.250, .6], [.250, .97]], [[.25, .262], [.70, .262], [.80, .32], [.86, .50], [.99, .70], [1.06, .92], [1.05, 1.0]], [[1.30, .62], [1.50, .60], [1.72, .58]], [[-1.50, .60], [-1.66, .585]]],
        tops=[[[.0, -1.70], [.35, -1.685], [.56, -1.60], [.655, -1.35], [.670, -1.02]]], handles=[(.10, .835), (.90, .855)], mirror=(.870, 1.005, -.62), plates=[(.50, .46, .105, False), (.560, .48, .11, True)], beams=[(.60, .640, .042)], glow=[('drl', [(.43, .575), (.56, .585), (.68, .620)], .012)], strips=[('chrome', (0, .38, .605, .620, -.004)), ('trim', (0, .5, .36, .375, .006))], extra=lambda far: [] if far else [boxy('trim', -.022, .022, 1.48, 1.52, 1.28, 1.36)])})


def sedan():
    return Car(**{**base, **dict(L=4.50, W=1.75, H=1.46, WF=-1.37, WR=1.30, R=.312, tw=.205, rr=.222, belt=.93, mid=.25, crease=(.79, .012, .7),
        plan=([-2.25, -2.0, -1.6, -.9, .5, 1.2, 1.8, 2.25], [.900, .955, .992, 1.0, 1.0, .992, .960, .915]), hood=([-2.35, -2.16, -1.95, -1.65, -1.3, -1.0, 0, 1.0, 1.5, 1.9, 2.15, 2.35], [.610, .715, .785, .855, .910, .948, .965, .985, 1.000, 1.008, 1.000, .97]),
        nose=([0, .3, .5, .65, .76, .84, .92], [0, .016, .056, .120, .205, .320, .50]), nlean=([.14, .22, .32, .44, .54, .64, .72, .80, .9], [.110, .050, .014, 0, .010, .040, .090, .175, .32]),
        tail=([0, .35, .55, .70, .79, .86, .94], [0, .014, .046, .100, .165, .250, .40]), tlean=([.14, .24, .38, .52, .64, .80, .92, 1.0, 1.1], [.100, .030, 0, .014, .044, .060, .050, .040, .05]),
        roof=([-1.25, -1.05, -.85, -.6, -.35, -.1, .15, .5, .8, 1.05, 1.30, 1.55, 1.8, 2.05], [.82, .935, 1.050, 1.185, 1.303, 1.392, 1.440, 1.455, 1.432, 1.378, 1.275, 1.150, 1.025, .90]), cabw=([-1.2, -1.0, -.6, -.2, .6, 1.2, 1.8], [.665, .715, .760, .778, .782, .755, .690]),
        win=dict(cowl=[[-.1, .930, 0], [.67, .930, .03], [.600, 1.382, .05], [-.1, 1.415, 0]], screen=[[-.1, .972, 0], [.634, .972, .03], [.568, 1.355, .04], [-.1, 1.385, 0]], rearb=[[-.1, 1.02, 0], [.650, 1.02, .05], [.560, 1.375, .06], [-.1, 1.405, 0]], rear=[[-.1, 1.05, 0], [.610, 1.05, .05], [.530, 1.340, .05], [-.1, 1.370, 0]],
            side=[[-.870, .935, .02], [.2, .955, .3], [1.18, .985, .03], [1.500, 1.005, .03], [1.200, 1.215, .2], [.84, 1.342, .15], [.40, 1.378, .2], [.04, 1.362, .15], [-.36, 1.250, .2]], side1=[[-.775, .955, .015], [.235, .973, .02], [.225, 1.350, .02], [.05, 1.338, .1], [-.36, 1.220, .2]], side2=[[.295, .975, .02], [1.050, .993, .02], [1.060, 1.225, .05], [.84, 1.312, .12], [.50, 1.350, .2], [.285, 1.352, .02]], side3=[[1.110, .998, .02], [1.410, 1.012, .02], [1.18, 1.175, .05], [1.112, 1.205, .02]],
            lampf=[[.43, .600, .02], [.66, .628, .1], [1.06, .742, .04], [1.26, .775, .03], [1.13, .665, .05], [.80, .545, .05], [.47, .535, .03]], grille=[[-.1, .655, 0], [.36, .645, .03], [.43, .520, .04], [.34, .440, .04], [-.1, .440, 0]], intake=[[-.1, .375, 0], [.56, .375, .04], [.66, .265, .05], [-.1, .235, 0]],
            tailp=[[.50, .775, .02], [.84, .770, .05], [1.16, .815, .05], [1.24, .920, .03], [1.02, .945, .03], [.52, .905, .03]], tailp2=[[.52, .790, .01], [.72, .790, .02], [.70, .835, .02], [.53, .835, .02]], btrim=[[-.1, .340, 0], [.74, .340, .06], [.84, .22, .05], [-.1, .1, 0]]),
        gaps=[[[-.820, .930], [-.885, .80], [-.875, .55], [-.800, .34], [-.70, .262]], [[-.70, .262], [-.1, .255], [.26, .260]], [[.260, .260], [.260, .6], [.260, .96]], [[.26, .260], [.74, .260], [.85, .32], [.93, .50], [1.07, .70], [1.13, .90], [1.12, .985]], [[1.60, .56], [1.85, .54], [2.06, .53]], [[-1.77, .56], [-1.98, .545]]],
        tops=[[[.0, -2.05], [.38, -2.03], [.60, -1.93], [.70, -1.65], [.715, -1.15]], [[.0, 1.72], [.40, 1.715], [.62, 1.69], [.69, 1.80], [.70, 2.05]]], handles=[(.12, .835), (1.02, .855)], mirror=(.925, 1.000, -.74), plates=[(.345, .48, .105, False), (.640, .50, .11, True)], beams=[(.640, .590, .042), (.755, .615, .036)], glow=[('drl', [(.46, .548), (.62, .555), (.76, .585)], .012)], strips=[('chrome', (0, .36, .640, .656, -.004))] + [('trim', (0, .37, y, y + .012, .004)) for y in (.485, .525, .565, .605)], extra=lambda far: [] if far else [boxy('paint', -.022, .022, 1.43, 1.475, .70, .80, .010)])})


def taxi():
    """The black and yellow cab: a plain, upright little saloon."""
    return Car(**{**base, **dict(L=4.00, W=1.60, H=1.52, WF=-1.22, WR=1.16, R=.285, tw=.17, rr=.190, belt=.95, mid=.25, alloy=False, roofline=1.10, handle='trim', mirrorpaint='trim', crease=(.82, .008, .3), dome=.05,
        plan=([-2.0, -1.8, -1.4, -.8, .5, 1.1, 1.6, 2.0], [.925, .965, .990, 1.0, 1.0, .990, .962, .930]), hood=([-2.1, -1.92, -1.72, -1.45, -1.15, -.95, 0, 1.0, 1.4, 1.7, 1.92, 2.1], [.660, .770, .835, .890, .935, .965, .985, 1.000, 1.005, 1.005, .990, .95]),
        nose=([0, .3, .5, .62, .71, .78, .85], [0, .010, .036, .078, .145, .245, .40]), nlean=([.14, .22, .32, .44, .54, .66, .76, .84, .94], [.095, .040, .010, 0, .008, .022, .060, .130, .27]),
        tail=([0, .35, .52, .64, .72, .79, .86], [0, .010, .034, .080, .140, .225, .36]), tlean=([.14, .24, .38, .52, .64, .80, .92, 1.0, 1.1], [.090, .024, 0, .012, .034, .040, .034, .032, .04]),
        roof=([-1.15, -.98, -.8, -.58, -.36, -.14, .08, .5, .85, 1.08, 1.28, 1.48, 1.7, 1.9], [.84, .955, 1.085, 1.235, 1.368, 1.455, 1.498, 1.515, 1.490, 1.430, 1.310, 1.160, .99, .85]), cabw=([-1.1, -.9, -.6, -.2, .6, 1.1, 1.6], [.640, .680, .705, .718, .720, .702, .650]),
        win=dict(cowl=[[-.1, .950, 0], [.63, .950, .03], [.585, 1.425, .05], [-.1, 1.452, 0]], screen=[[-.1, .988, 0], [.597, .988, .03], [.552, 1.400, .04], [-.1, 1.425, 0]], rearb=[[-.1, 1.04, 0], [.615, 1.04, .05], [.555, 1.405, .06], [-.1, 1.43, 0]], rear=[[-.1, 1.07, 0], [.580, 1.07, .05], [.525, 1.375, .05], [-.1, 1.398, 0]],
            side=[[-.800, .958, .02], [.2, .972, .3], [1.06, .988, .03], [1.290, .998, .03], [1.130, 1.225, .1], [.86, 1.392, .12], [.45, 1.428, .2], [.02, 1.420, .12], [-.36, 1.290, .2]], side1=[[-.715, .978, .015], [.205, .990, .02], [.195, 1.402, .02], [.03, 1.394, .1], [-.36, 1.262, .2]], side2=[[.270, .992, .02], [1.030, 1.003, .02], [1.055, 1.235, .05], [.84, 1.365, .10], [.50, 1.402, .2], [.260, 1.404, .02]],
            grille=[[-.1, .742, 0], [.455, .735, .03], [.455, .575, .03], [-.1, .575, 0]], tailp=[[.56, .680, .02], [.74, .680, .04], [.90, .700, .03], [.92, .905, .03], [.76, .930, .05], [.57, .920, .02]], tailp2=[[.57, .695, .01], [.70, .695, .01], [.70, .760, .01], [.575, .760, .01]], btrim=[[-.1, .30, 0], [.68, .30, .05], [.78, .22, .05], [-.1, .1, 0]]),
        gaps=[[[-.750, .950], [-.815, .80], [-.800, .55], [-.735, .34], [-.64, .262]], [[-.64, .262], [-.1, .255], [.235, .260]], [[.235, .260], [.235, .6], [.235, .975]], [[.235, .260], [.64, .260], [.75, .32], [.82, .50], [.96, .70], [1.06, .90], [1.06, .99]]],
        tops=[[[.0, -1.82], [.34, -1.805], [.54, -1.72], [.63, -1.45], [.645, -1.05]], [[.0, 1.50], [.36, 1.495], [.56, 1.47], [.62, 1.58], [.63, 1.80]]], handles=[(.09, .845), (.93, .860)], mirror=(.845, 1.030, -.66), plates=[(.345, .46, .105, False), (.620, .48, .11, True)], beams=[(.575, .655, .062)], glow=[], strips=[('chrome', (0, .44, y, y + .012, .004)) for y in (.598, .630, .662, .694, .724)] + [('chrome', (0, .735, .395, .500, -.018)), ('chrome', (0, .715, .400, .505, .018, .020))],
        extra=lambda far: [boxy('sign0', -.19, .19, 1.515, 1.635, -.02, .16, .03), decal(.1605, 1.535, 1.620, -.16, .16, 'board', 0, ((0, 0), (1, 0), (1, 1), (0, 1))), decal(-.0205, 1.535, 1.620, -.16, .16, 'board', 1)] + ([] if far else []))})
    

def suv():
    return Car(**{**base, **dict(L=4.60, W=1.85, H=1.80, WF=-1.40, WR=1.36, R=.370, tw=.235, rr=.245, belt=1.12, mid=.3, clad=.40, low=.24, gap=.055, flare=.016, crease=(.95, .014, .35), dome=.045, crown=.045, lean=([.20, .28, .40, .56, .72, .86, .98, 1.08, 1.18, 1.3], [.065, .030, .010, 0, .002, .006, .014, .034, .070, .14]), tumble=([1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.85], [-.012, 0, .014, .034, .060, .090, .126, .172, .26]),
        plan=([-2.3, -2.05, -1.6, -.9, .5, 1.2, 1.8, 2.3], [.915, .962, .994, 1.0, 1.0, .994, .970, .935]), hood=([-2.4, -2.22, -2.0, -1.7, -1.35, -1.05, 0, 1.2, 2.4], [.86, .975, 1.035, 1.075, 1.105, 1.130, 1.140, 1.165, 1.18]),
        nose=([0, .35, .56, .70, .80, .88, .96], [0, .012, .044, .100, .180, .290, .46]), nlean=([.22, .32, .44, .58, .72, .84, .94, 1.02, 1.12], [.100, .044, .010, 0, .006, .020, .050, .110, .25]),
        tail=([0, .40, .60, .75, .84, .91, .98], [0, .010, .036, .084, .145, .225, .36]), tlean=([.22, .34, .48, .62, .76, .95, 1.1, 1.25, 1.4, 1.55, 1.75], [.090, .020, 0, .010, .034, .044, .056, .085, .140, .205, .31]),
        roof=([-1.35, -1.15, -.95, -.7, -.45, -.2, .05, .5, 1.0, 1.5, 1.9, 2.15, 2.4], [1.00, 1.125, 1.260, 1.425, 1.575, 1.690, 1.752, 1.795, 1.795, 1.775, 1.745, 1.715, 1.68]), cabw=([-1.3, -1.05, -.6, -.2, .7, 1.4, 2.1], [.720, .775, .815, .832, .838, .825, .790]),
        win=dict(cowl=[[-.1, 1.120, 0], [.72, 1.120, .03], [.665, 1.680, .05], [-.1, 1.710, 0]], screen=[[-.1, 1.165, 0], [.682, 1.165, .03], [.630, 1.650, .04], [-.1, 1.680, 0]], rearb=[[-.1, 1.19, 0], [.735, 1.19, .05], [.680, 1.665, .06], [-.1, 1.695, 0]], rear=[[-.1, 1.225, 0], [.700, 1.225, .05], [.648, 1.630, .05], [-.1, 1.658, 0]],
            side=[[-.920, 1.128, .02], [.2, 1.140, .3], [1.80, 1.170, .03], [1.930, 1.30, .04], [1.800, 1.590, .06], [1.20, 1.668, .2], [.20, 1.675, .15], [-.34, 1.545, .2]], side1=[[-.825, 1.150, .015], [.225, 1.160, .02], [.215, 1.648, .02], [.10, 1.640, .1], [-.34, 1.512, .2]], side2=[[.290, 1.162, .02], [1.080, 1.175, .02], [1.100, 1.640, .03], [.70, 1.650, .2], [.280, 1.650, .02]], side3=[[1.165, 1.180, .02], [1.760, 1.195, .03], [1.865, 1.305, .04], [1.745, 1.560, .05], [1.175, 1.632, .03]],
            lampf=[[.45, .905, .02], [.68, .925, .06], [1.10, .990, .03], [1.20, .985, .03], [1.08, .865, .05], [.80, .800, .05], [.47, .800, .02]], grille=[[-.1, .925, 0], [.42, .918, .03], [.43, .740, .05], [.36, .665, .05], [-.1, .665, 0]], intake=[[-.1, .540, 0], [.55, .540, .05], [.66, .400, .06], [-.1, .375, 0]],
            tailp=[[.66, .900, .03], [.88, .890, .05], [1.16, .960, .05], [1.20, 1.200, .03], [1.05, 1.235, .03], [.74, 1.190, .04]], tailp2=[[.70, .925, .01], [.90, .925, .02], [.97, .985, .02], [.715, .985, .02]], btrim=[[-.1, .600, 0], [.74, .600, .08], [.90, .46, .05], [.9, .2, .05], [-.1, .1, 0]]),
        gaps=[[[-.870, 1.120], [-.935, .95], [-.925, .68], [-.850, .45], [-.74, .360]], [[-.74, .360], [-.1, .352], [.255, .356]], [[.255, .356], [.255, .7], [.255, 1.145]], [[.255, .356], [.74, .356], [.85, .42], [.93, .62], [1.08, .82], [1.135, 1.02], [1.13, 1.17]], [[1.68, .68], [1.92, .66], [2.12, .655]], [[-1.82, .66], [-2.05, .645]]],
        tops=[[[.0, -2.12], [.42, -2.10], [.65, -2.00], [.755, -1.7], [.770, -1.20]]], handles=[(.11, .985), (1.02, 1.005)], mirror=(.985, 1.215, -.78), plates=[(.465, .48, .105, False), (.760, .50, .11, True)], beams=[(.625, .860, .046), (.765, .880, .040)], glow=[('drl', [(.48, .915), (.66, .935), (.80, .955)], .014)], strips=[('chrome', (0, .40, y, y + .018, .002)) for y in (.715, .775, .835, .895)],
        extra=lambda far: rails(far))})


def rails(far):
    """Roof rails that follow the roof and dip into it at both ends."""
    roof = C([-1.35, -1.15, -.95, -.7, -.45, -.2, .05, .5, 1.0, 1.5, 1.9, 2.15, 2.4], [1.00, 1.125, 1.260, 1.425, 1.575, 1.690, 1.752, 1.795, 1.795, 1.775, 1.745, 1.715, 1.68]); z = np.array([-.20, -.08, .0, .25, .8, 1.35, 1.60, 1.68, 1.80]) if not far else np.array([-.15, .0, .8, 1.60, 1.75]); up = np.interp(z, [-.20, -.05, 1.62, 1.80], [-.03, .045, .045, -.03]); o = []
    for x in (-.60, .60): v, t = sweep(np.stack([np.full(len(z), x), roof(z) - .045 * .36 + up, z], 1), round_rect(.036, .026, .009, 3 if not far else 1)); o.append(('steel', *flat(v, t, 40)))
    return o


class Coach(Car):
    """Buses: a tall box with soft edges and a curved face."""
    def __init__(s, **p): Car.__init__(s, **p)
    def wall(s, x, y, z):
        q = x - s.hw * s._plan(z) + s._lean(y)
        for w in (s.WF, s.WR): d = np.hypot(y - s.R, z - w); q = q - s.flare * np.exp(-((d - s.R - .09) / .03) ** 2)
        return q / hyp(s._lean(y, 1), s.hw * s._plan(z, 1))
    def skin(s, x, y, z):
        n, e = s.ends(x, y, z); t = (y - s._hood(z) + s.dome * x * x) / hyp(s._hood(z, 1), 2 * s.dome * x); f = rmax(s.wall(x, y, z), t, .16); f = rmax(f, n, .10); return rmax(f, e, .06), n, e


def panes(z0, z1, n, y0, y1, gap=.085, r=.06): w = (z1 - z0) / n; return [[[z0 + i * w + gap / 2, y0, r], [z0 + (i + 1) * w - gap / 2, y0, r], [z0 + (i + 1) * w - gap / 2, y1, r], [z0 + i * w + gap / 2, y1, r]] for i in range(n)]


BY = [.3, .5, .8, 1.1, 1.5, 2.0, 2.5, 3.0]
coach = dict(crease=(.80, 0, 0), flare=.012, gap=.085, round=.1, join=.03, dome=.045, crown=.03, wrap=(0, 0), low=.34, clad=0, roofline=0, handle='trim', mirrorpaint='trim', alloy=False, spokes=5, mid=0., belt=1.2, floor=.95, W=2.5, tw=.29, R=.48, rr=.285, bands=None, skirt=0,
    roof=([0, 1, 2, 3], [1., 1, 1, 1]), cabw=([0, 1, 2, 3], [1., 1, 1, 1]), tumble=([0, 1, 2, 3], [0., 0, 0, 0]), nose=([0, .5, .8, 1.0, 1.1, 1.18, 1.26], [0, .030, .085, .155, .215, .300, .44]), tail=([0, .6, .9, 1.08, 1.17, 1.26], [0, .008, .026, .060, .110, .21]), beams=[], glow=[], strips=[], handles=[], tops=[])


def sides(c, y0, y1, far):  # folding doors on the left, where passengers get on
    o = []
    for z0, z1 in c['doors']:
        m = (z0 + z1) / 2; x = -1.25 - .004
        for a, b in ((z0, m), (m, z1)): o += [decal(x, y0 + .08, y1 - .06, a + .05, b - .05, 'window', 3), decal(x + .002, y0, y1, a + .006, b - .006, 'trim', 3)]
    return o


def arms(za, ya, zm, ym):
    """Big mirrors hanging off the front corners."""
    o = []
    for q in (-1, 1): a, b = sweep(spline([[q * 1.10, ya, za + .05], [q * 1.28, ya + .03, za - .14], [q * 1.36, ya - .12, zm], [q * 1.36, ym + .16, zm]], 7), round_rect(.030, .030, .008, 2), up=(0, .3, 1)); o.append(('trim', *flat(a, b, 50))); o.append(boxy('trim', q * 1.36 - .11, q * 1.36 + .11, ym - .20, ym + .20, zm - .05, zm + .04, .03)); o.append(decal(zm + .042, ym - .17, ym + .17, q * 1.36 - .09, q * 1.36 + .09, 'mirror', 0))
    return o


def bus():
    L = 10.5; d = dict(doors=[(-4.55, -3.55), (.95, 2.05)])
    def extra(far): z0, z1 = -L / 2, L / 2; o = sides(d, .42, 2.45, far) + [decal(z0 + .046, 2.63, 2.86, -.78, .78, 'board', 1), decal(z1 - .002, 2.60, 2.80, -.62, .62, 'board', 0), decal(z1 + .006, 1.02, 1.42, -.80, .80, 'advert', 0), decal(1.2565, 1.02 - .52, 1.02, -1.9, 1.5, 'advert', 2)]; return o + ([] if far else arms(-5.18, 2.62, -5.46, 2.02) + [boxy('steel', -.5, .5, 3.04, 3.20, 2.2, 3.8, .1)])
    return Coach(**{**coach, **dict(L=L, H=3.10, WF=-2.85, WR=2.55, bands=(1.075, 1.155), lean=(BY + [3.2], [.030, .012, 0, 0, .002, .014, .034, .060, .08]), plan=([-5.25, -4.6, -3.5, 0, 3.5, 4.8, 5.25], [.985, .998, 1, 1, 1, .998, .985]), hood=([-5.4, -5.1, -4.6, 0, 4.6, 5.1, 5.4], [2.95, 3.00, 3.06, 3.08, 3.06, 3.02, 2.98]), nlean=([.3, .5, .8, 1.1, 1.5, 2.0, 2.5, 2.9, 3.2], [.060, .016, 0, .004, .026, .070, .120, .165, .21]), tlean=([.3, .5, .8, 1.1, 1.6, 2.2, 2.8, 3.2], [.050, .016, 0, .002, .014, .030, .052, .08]),
        win=dict(cowl=[[-.1, 1.20, 0], [1.02, 1.20, .08], [1.05, 1.9, .2], [.98, 2.90, .08], [-.1, 2.92, 0]], screen=[[-.1, 1.27, 0], [.96, 1.27, .08], [.99, 1.9, .2], [.94, 2.54, .06], [-.1, 2.56, 0]], rearb=[[-.1, 2.50, 0], [.80, 2.50, .05], [.80, 2.88, .05], [-.1, 2.88, 0]], rear=[[-.1, 1.60, 0], [.86, 1.60, .08], [.86, 2.36, .08], [-.1, 2.36, 0]], side1=panes(-3.45, 4.95, 7, 1.36, 2.34), side2=panes(-4.92, -3.62, 1, 1.20, 2.40),
            lampf=[[.66, .70, .04], [1.10, .70, .05], [1.16, .93, .04], [.66, .93, .04]], grille=[[-.1, .92, 0], [.52, .92, .04], [.52, .72, .04], [-.1, .72, 0]], intake=[[-.1, .60, 0], [1.30, .60, .03], [1.30, .36, .03], [-.1, .36, 0]], tailp=[[.98, .74, .03], [1.14, .74, .03], [1.14, 1.20, .03], [.98, 1.20, .03]], tailp2=[[.99, .76, .01], [1.13, .76, .01], [1.13, .84, .01], [.99, .84, .01]], btrim=[[-.1, .56, 0], [1.42, .56, .03], [1.42, .30, .03], [-.1, .30, 0]]),
        gaps=[[[-4.9, .62], [0, .62], [4.9, .62]], [[3.5, .70], [3.5, 1.05]], [[4.8, .70], [4.8, 1.05]]], mirror=(1.38, 2.0, -5.58), plates=[(.475, .52, .12, False), (.66, .52, .12, True)], beams=[(.79, .815, .070), (1.0, .815, .062)], glow=[], strips=[('chrome', (0, .50, y, y + .02, .010)) for y in (.76, .81, .86)], extra=extra)})


def ddbus():
    L = 9.6; d = dict(doors=[(-4.15, -3.10), (3.25, 4.35)])
    def extra(far): z0, z1 = -L / 2, L / 2; o = sides(d, .42, 2.10, far) + [decal(z0 + .032, 2.30, 2.62, -.82, .82, 'board', 1), decal(z1 - .010, 2.34, 2.60, -.62, .62, 'board', 0), decal(z1 + .004, .95, 1.35, -.80, .80, 'advert', 0), decal(1.2540, 2.20, 2.72, -2.6, 2.6, 'advert', 2), decal(-1.2540, 2.20, 2.72, -2.6, 2.6, 'advert', 3)]; return o + ([] if far else arms(-4.72, 2.42, -5.00, 1.85))
    return Coach(**{**coach, **dict(L=L, H=4.45, floor=.75, WF=-2.75, WR=2.25, bands=(2.78, 2.85), lean=(BY + [3.6, 4.1, 4.5], [.030, .012, 0, 0, .002, .004, .006, .010, .030, .070, .11]), plan=([-4.8, -4.2, -3.2, 0, 3.2, 4.3, 4.8], [.985, .998, 1, 1, 1, .998, .985]), hood=([-4.95, -4.6, -4.1, 0, 4.1, 4.6, 4.95], [4.26, 4.34, 4.40, 4.42, 4.40, 4.36, 4.32]), nlean=([.3, .5, .8, 1.1, 1.5, 2.0, 2.5, 3.0, 3.6, 4.1, 4.5], [.060, .016, 0, .002, .010, .022, .036, .056, .095, .145, .20]), tlean=([.3, .5, .8, 1.1, 1.6, 2.2, 2.8, 3.6, 4.5], [.050, .016, 0, .002, .006, .010, .018, .036, .07]),
        win=dict(cowl=[[-.1, 1.10, 0], [1.04, 1.10, .08], [1.06, 1.7, .2], [1.03, 2.68, .06], [-.1, 2.68, 0]], screen=[[-.1, 1.17, 0], [.98, 1.17, .08], [1.0, 1.7, .2], [.98, 2.22, .06], [-.1, 2.24, 0]], rearb=[[-.1, 2.28, 0], [.80, 2.28, .05], [.80, 2.66, .05], [-.1, 2.66, 0]], rear=[[[-.1, 1.50, 0], [.86, 1.50, .08], [.86, 2.12, .08], [-.1, 2.12, 0]], [[-.1, 3.02, 0], [.86, 3.02, .08], [.86, 3.72, .08], [-.1, 3.72, 0]]], side1=panes(-2.95, 3.15, 5, 1.28, 2.06), side2=panes(-4.55, 4.50, 7, 2.98, 3.76), side3=panes(-4.52, -3.15, 1, 1.15, 2.06),
            lampf=[[.66, .68, .04], [1.10, .68, .05], [1.16, .90, .04], [.66, .90, .04]], grille=[[-.1, .88, 0], [.52, .88, .04], [.52, .70, .04], [-.1, .70, 0]], intake=[[-.1, .58, 0], [1.30, .58, .03], [1.30, .36, .03], [-.1, .36, 0]], tailp=[[.98, .74, .03], [1.14, .74, .03], [1.14, 1.20, .03], [.98, 1.20, .03]], tailp2=[[.99, .76, .01], [1.13, .76, .01], [1.13, .84, .01], [.99, .84, .01]], btrim=[[-.1, .56, 0], [1.42, .56, .03], [1.42, .30, .03], [-.1, .30, 0]], chrome2=[[-.1, 3.0, 0], [.0, 3.0, 0], [.0, 3.01, 0], [-.1, 3.01, 0]], fup=[[-.1, 2.98, 0], [1.14, 2.98, .1], [1.14, 3.78, .1], [-.1, 3.78, 0]]),
        gaps=[[[-4.5, .62], [0, .62], [4.5, .62]]], mirror=(1.38, 1.9, -5.13), plates=[(.455, .52, .12, False), (.66, .52, .12, True)], beams=[(.79, .79, .070), (1.0, .79, .062)], glow=[], strips=[('chrome', (0, .50, y, y + .02, .010)) for y in (.74, .785, .83)], extra=extra)})


def polkit(far):
    """What turns the SUV into a police jeep: a blue band, the name on doors and tailgate, a light bar."""
    c = suv(); S = c.solid; K = Kit(); lift = .014 if far else .004
    def side(m, z0, z1, y0, y1, nz, ny, pic=False):
        z, y = [q.ravel() for q in np.meshgrid(np.linspace(z0, z1, nz + 1), np.linspace(y0, y1, ny + 1), indexing='ij')]; p = drop(S, y, z, 0, 1.2); g = grad(S, p); g /= np.linalg.norm(g, axis=1, keepdims=True); p = p + g * lift; i, j = [q.ravel() for q in np.meshgrid(np.arange(nz), np.arange(ny), indexing='ij')]; a = i * (ny + 1) + j; b = a + ny + 1; t = np.concatenate([np.stack([a, a + 1, b], 1), np.stack([b, a + 1, b + 1], 1)]); t = fix(p, t, g); v = (y - y0) / (y1 - y0); u = (z - z0) / (z1 - z0)
        K.add(m, p, t, g, np.stack([1 - u, v], 1)); K.add(m, p * [-1, 1, 1], t[:, ::-1], g * [-1, 1, 1], np.stack([u, v], 1))
    def fix(p, t, g): n = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); return t if (n * g[t[:, 0]]).sum() > 0 else t[:, ::-1]
    q = (2, 1) if far else (9, 3); side('sign1', -.86, .96, .675, .905, *q); side('navy', -2.02, -.86, .675, .905, *q); side('navy', .96, 2.02, .675, .905, *q)
    x, y = [q.ravel() for q in np.meshgrid(np.linspace(-.47, .47, 7), np.linspace(.925, 1.065, 3), indexing='ij')]; p = drop(S, x, y, 2, 2.6); g = grad(S, p); g /= np.linalg.norm(g, axis=1, keepdims=True); i, j = [q.ravel() for q in np.meshgrid(np.arange(6), np.arange(2), indexing='ij')]; a = i * 3 + j; b = a + 3; K.add('sign1', p + g * lift, fix(p, np.concatenate([np.stack([a, a + 1, b], 1), np.stack([b, a + 1, b + 1], 1)]), g), g, np.stack([(x + .47) / .94, (y - .925) / .14], 1))
    put = lambda q, u=0: K.add(*q, uv=np.tile([u, .5], (len(q[1]), 1)))
    for s_ in (-1, 1): put(boxy('trim', s_ * .42 - .04, s_ * .42 + .04, 1.72, 1.80, -.08, .10, .01))
    put(boxy('trim', -.56, .56, 1.785, 1.822, -.13, .15, .04)); put(boxy('steel', -.07, .07, 1.820, 1.892, -.10, .12, .02)); put(boxy('beacon', .078, .55, 1.820, 1.900, -.11, .13, .05), 0); put(boxy('beacon', -.55, -.078, 1.820, 1.900, -.11, .13, .05), 1); return K


if __name__ == '__main__':
    if sys.argv[1] == 'polkit':
        for far in (False, True): K = polkit(far); K.save(WORK + f'/t_polkit{"_far" if far else ""}.npz'); pickle.dump({}, open(WORK + f'/t_polkit{"_far" if far else ""}.wheels', 'wb')); print(K.tris())
        sys.exit()
    name = sys.argv[1]; h = float(sys.argv[2]) if len(sys.argv) > 2 else .016; tris = int(sys.argv[3]) if len(sys.argv) > 3 else 3000; T0 = time.time(); far = tris < 1500; c = globals()[name]() if name in globals() else None
    K = body(c, h, tris, .006 if not far else .03); print('body', round(time.time() - T0, 1), 's', flush=True); K, W = finish(c, K, far); K.save(WORK + f'/t_{name}{"_far" if far else ""}.npz'); pickle.dump(W, open(WORK + f'/t_{name}{"_far" if far else ""}.wheels', 'wb')); q = K.tris(); print(name, sum(q.values()), q, round(time.time() - T0, 1), 's')
