"""Digital clay: solids made from smooth spline surfaces, meshed, cut into regions, and coloured by material.
   x right, y up, z back (the nose points to -z), metres. Cars are modelled for x >= 0 and mirrored."""
import numpy as np
from scipy.interpolate import RectBivariateSpline, CubicSpline
from skimage.measure import marching_cubes


def rmax(a, b, r, p=2.2):
    """Keep what is inside both, with the edge rounded over radius r."""
    u = np.maximum(a + r, 0); v = np.maximum(b + r, 0)
    return np.minimum(np.maximum(a, b), -r) + (u ** p + v ** p) ** (1 / p)


def rmin(a, b, r, p=2.0):
    """Join two solids, with the inside corner filled over radius r."""
    return -rmax(-a, -b, r, p)


def _fast():
    import numba as nb

    @nb.njit(parallel=True, fastmath=True, cache=True)
    def c1(x, c, q, nu, o):
        n = len(x) - 1
        for i in nb.prange(len(q)):
            v = q[i]; k = 0
            while k < n - 1 and v >= x[k + 1]: k += 1
            h = v - x[k]; lo = v < x[0]; hi = v > x[n]
            if lo or hi:                                   # straight on past the ends
                e = 0.0 if lo else x[n] - x[n - 1]; d = v - (x[0] if lo else x[n])
                s = (3 * c[0, k] * e + 2 * c[1, k]) * e + c[2, k]
                o[i] = s if nu else ((c[0, k] * e + c[1, k]) * e + c[2, k]) * e + c[3, k] + s * d
            else: o[i] = (3 * c[0, k] * h + 2 * c[1, k]) * h + c[2, k] if nu else ((c[0, k] * h + c[1, k]) * h + c[2, k]) * h + c[3, k]

    @nb.njit(fastmath=True, inline='always')
    def basis(t, n, v, N, D):
        k = 3
        while k < n - 5 and v >= t[k + 1]: k += 1
        l1, l2, l3, r1, r2, r3 = v - t[k], v - t[k - 1], v - t[k - 2], t[k + 1] - v, t[k + 2] - v, t[k + 3] - v
        a = 1 / (r1 + l1); n0 = r1 * a; n1 = l1 * a
        p = n0 / (r1 + l2); m0 = r1 * p; s = l2 * p; q = n1 / (r2 + l1); m1 = s + r2 * q; m2 = l1 * q
        p0 = m0 / (r1 + l3); p1 = m1 / (r2 + l2); p2 = m2 / (r3 + l1)
        N[0] = r1 * p0; N[1] = l3 * p0 + r2 * p1; N[2] = l2 * p1 + r3 * p2; N[3] = l1 * p2
        D[0] = -3 * p0; D[1] = 3 * (p0 - p1); D[2] = 3 * (p1 - p2); D[3] = 3 * p2
        return k - 3

    @nb.njit(parallel=True, fastmath=True, cache=True)
    def t2(tu, tv, c, u, v, o, ou, ov):
        nu, nv = len(tu), len(tv)
        for i in nb.prange(len(u)):
            Nu, Du, Nv, Dv = np.empty(4), np.empty(4), np.empty(4), np.empty(4)
            a = min(max(u[i], tu[0]), tu[nu - 1]); b = min(max(v[i], tv[0]), tv[nv - 1]); k = basis(tu, nu, a, Nu, Du); l = basis(tv, nv, b, Nv, Dv); s = su = sv = 0.0
            for q in range(4):
                x = y = 0.0
                for r in range(4): w = c[k + q, l + r]; x += w * Nv[r]; y += w * Dv[r]
                s += Nu[q] * x; su += Du[q] * x; sv += Nu[q] * y
            o[i] = s + su * (u[i] - a) + sv * (v[i] - b); ou[i] = su; ov[i] = sv
    return c1, t2


_c1, _t2 = _fast()


class Curve:
    """A smooth line through numbers; straight on past its ends."""
    def __init__(self, z, v): s = CubicSpline(z, v, bc_type='natural'); self.x, self.c = np.ascontiguousarray(s.x), np.ascontiguousarray(s.c)

    def __call__(self, z, nu=0):
        z = np.asarray(z, float); o = np.empty(z.size); _c1(self.x, self.c, z.ravel(), nu, o); return o.reshape(z.shape)


def curve(zs, vs): return Curve(zs, vs)


class Table:
    """A smooth surface through a grid of numbers. u rows, v columns. With even=True the v axis is mirrored about 0."""
    def __init__(self, u, v, t, even=False):
        u, v, t = map(lambda q: np.asarray(q, float), (u, v, t))
        if even:
            k = 1 if v[0] == 0 else 0
            v = np.concatenate([-v[k:][::-1], v]); t = np.concatenate([t[:, k:][:, ::-1], t], 1)
        s = RectBivariateSpline(u, v, t, kx=3, ky=3, s=0); self.tu, self.tv, c = s.tck; self.c = np.ascontiguousarray(c.reshape(len(self.tu) - 4, len(self.tv) - 4))

    def all(self, u, v):
        """Value and both slopes."""
        u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float)); n = u.size; o = np.empty((3, n))
        _t2(self.tu, self.tv, self.c, np.ascontiguousarray(u.ravel()), np.ascontiguousarray(v.ravel()), o[0], o[1], o[2]); return tuple(q.reshape(u.shape) for q in o)

    def at(self, u, v): return self.all(u, v)[0]


def smooth(t):
    t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)


def mesh(f, box, h, block=96):
    """March over the solid in blocks (f takes broadcastable x, y, z). Returns vertices on the surface and triangles."""
    (x0, x1), (y0, y1), (z0, z1) = box
    xs, ys, zs = (np.arange(a, b + h, h, dtype=np.float32) for a, b in ((x0, x1), (y0, y1), (z0, z1)))
    vol = np.empty((len(xs), len(ys), len(zs)), np.float32)
    for k in range(0, len(zs), block):
        vol[:, :, k:k + block] = f(xs[:, None, None], ys[None, :, None], zs[None, None, k:k + block])
    v, t, _, _ = marching_cubes(vol, 0.0, spacing=(h, h, h), gradient_direction='ascent')
    return v.astype(np.float64) + [x0, y0, z0], t.astype(np.int64)[:, ::-1]


_T = np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], float)


def grad(f, p, e=4e-4):
    """Slope of the solid at points, from four samples each."""
    g = np.zeros_like(p)
    for k in _T: a = p + k * e; g += k * f(a[:, 0], a[:, 1], a[:, 2])[:, None]
    return g / (4 * e)


def snap(f, p, n=3, cap=0.005):
    """Pull points exactly onto the surface and return their normals."""
    p = p.copy()
    for _ in range(n):
        g = grad(f, p); d = f(p[:, 0], p[:, 1], p[:, 2]); k = np.maximum((g * g).sum(1), 1e-3)
        p -= g * np.clip(d / k, -cap / np.sqrt(k), cap / np.sqrt(k))[:, None]
    g = grad(f, p); return p, g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)


def split(v, t, g, extra=()):
    """Cut triangles along g = 0. Returns vertices, triangles, side (True where g > 0), parent triangle, extra arrays carried across."""
    g = np.where(np.abs(g) < 1e-9, 1e-9, g); s = g > 0; k = s[t].sum(1); keep = np.flatnonzero((k == 0) | (k == 3)); gone = np.flatnonzero((k == 1) | (k == 2)); cut = t[gone]; c = s[cut]
    one = np.where(c.sum(1) == 1, c.argmax(1), (~c).argmax(1)); r = np.arange(len(cut))
    a, b, d = cut[r, one], cut[r, (one + 1) % 3], cut[r, (one + 2) % 3]
    e = np.sort(np.concatenate([np.stack([a, b], 1), np.stack([a, d], 1)]), 1)
    key, inv = np.unique(e[:, 0] * (len(v) + 1) + e[:, 1], return_inverse=True); i, j = key // (len(v) + 1), key % (len(v) + 1)
    w = (g[i] / (g[i] - g[j])); mix = lambda q: np.concatenate([q, q[i] * (1 - w.reshape((-1,) + (1,) * (q.ndim - 1))) + q[j] * w.reshape((-1,) + (1,) * (q.ndim - 1))])
    ab, ad = len(v) + inv[:len(cut)], len(v) + inv[len(cut):]
    tri = np.concatenate([t[keep], np.stack([a, ab, ad], 1), np.stack([ab, b, d], 1), np.stack([ab, d, ad], 1)])
    side = np.concatenate([s[t[keep][:, 0]], s[a], s[b], s[b]]); par = np.concatenate([keep, gone, gone, gone])
    return mix(v), tri, side, par, [mix(q) for q in extra]


def compact(v, t, extra=()):
    u, inv = np.unique(t, return_inverse=True); return v[u], inv.reshape(t.shape), [q[u] for q in extra]


def normals(v, t):
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; n = np.cross(b - a, c - a); o = np.zeros_like(v)
    for i in range(3): np.add.at(o, t[:, i], n)
    return o / np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-12)


def poly_dist(px, py, pts):
    """Signed distance to a closed outline: positive inside."""
    px, py = np.broadcast_arrays(np.asarray(px, np.float64), np.asarray(py, np.float64))
    return _pd(px.ravel(), py.ravel(), np.asarray(pts, np.float64)).reshape(px.shape)


def _mk():
    import numba as nb

    @nb.njit(parallel=True, fastmath=True, cache=False)
    def pd(px, py, q):
        n = len(q); o = np.empty(len(px))
        for i in nb.prange(len(px)):
            x, y = px[i], py[i]; best = 1e18; ins = False; j = n - 1
            for k in range(n):
                ax, ay, bx, by = q[j, 0], q[j, 1], q[k, 0], q[k, 1]; ex, ey = bx - ax, by - ay; wx, wy = x - ax, y - ay
                h = (wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-30); h = 0.0 if h < 0 else 1.0 if h > 1 else h
                dx, dy = wx - ex * h, wy - ey * h; d = dx * dx + dy * dy
                if d < best: best = d
                if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: ins = not ins
                j = k
            o[i] = np.sqrt(best) if ins else -np.sqrt(best)
        return o

    @nb.njit(parallel=True, fastmath=True, cache=False)
    def ld(px, py, q):
        n = len(q); o = np.empty(len(px))
        for i in nb.prange(len(px)):
            x, y = px[i], py[i]; best = 1e18
            for k in range(1, n):
                ax, ay, bx, by = q[k - 1, 0], q[k - 1, 1], q[k, 0], q[k, 1]; ex, ey = bx - ax, by - ay; wx, wy = x - ax, y - ay
                h = (wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-30); h = 0.0 if h < 0 else 1.0 if h > 1 else h
                dx, dy = wx - ex * h, wy - ey * h; d = dx * dx + dy * dy
                if d < best: best = d
            o[i] = np.sqrt(best)
        return o
    return pd, ld


_pd, _ld = _mk()


def line_dist(px, py, pts):
    return _ld(np.asarray(px, np.float64).ravel(), np.asarray(py, np.float64).ravel(), np.asarray(pts, np.float64)).reshape(np.shape(px))


def outline(pts, round_=0.03, n=10):
    """A closed shape from corner points [x, y, radius?], each corner rounded."""
    pts = [list(p) + [round_] * (3 - len(p)) for p in pts]; out = []; m = len(pts)
    for i in range(m):
        a, b, c = np.array(pts[i - 1][:2]), np.array(pts[i][:2]), np.array(pts[(i + 1) % m][:2]); r = pts[i][2]
        u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); u, v = u / lu, v / lv
        k = min(r, lu * 0.48, lv * 0.48)
        for s in np.linspace(0, 1, n): out.append((1 - s) ** 2 * (b + u * k) + 2 * s * (1 - s) * b + s * s * (b + v * k))
    return np.array(out)


def spline(pts, n=80, closed=False):
    """An open smooth line through points."""
    p = np.asarray(pts, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    return CubicSpline(d, p, bc_type='natural')(np.linspace(0, d[-1], n))
