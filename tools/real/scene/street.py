"""Street life for Marine Drive: python street.py out.bin
   Palms, people, tetrapods, boats, beach stalls. Same file form as the buildings: each thing has versions from near to far.
   kinds: 0 concrete, 2 paint, 4 lamp, 5 metal, 6 bark, 7 leaf picture, 8 shirt, 9 trousers, 10 skin, 11 hair and shoes, 12 printed board."""
import sys, json, struct, time, os, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'cars'))
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
from clay import rmax, rmin, mesh, snap, compact
from carkit import flat, loft, sweep, lathe, slim, fix_out, round_rect
T0 = time.time(); SP = lambda p, n: __import__('clay').spline(p, n)


class Set:
    """Pieces of one thing: places, facings, picture spots, colour, kind."""
    def __init__(s): s.q = []
    def add(s, v, t, n, kind, tint=(1, 1, 1), uv=None, ao=None, id=0):
        v = np.asarray(v, float); k = len(v); s.q.append((v, np.asarray(n, float), np.zeros((k, 2)) if uv is None else np.asarray(uv, float), np.tile(tint, (k, 1)).astype(float) if np.ndim(tint) == 1 else np.asarray(tint, float), np.full(k, kind), np.full(k, id), np.full(k, np.nan) if ao is None else np.broadcast_to(ao, k).astype(float), np.asarray(t, int))); return s
    def solid(s, v, t, kind, tint=(1, 1, 1), angle=45, uv=None, **k): a, b, n = flat(np.asarray(v, float), np.asarray(t, int), angle); return s.add(a, b, n, kind, tint, None if uv is None else uv(a, n), **k)
    def box(s, x0, x1, y0, y1, z0, z1, kind, tint=(1, 1, 1), **k):
        v = np.array([[x, y, z] for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], float); t = np.array([[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]]); return s.solid(v, fix_out(v - v.mean(0), t), kind, tint, 30, **k)
    def quad(s, a, b, c, d, kind, tint=(1, 1, 1), uv=((0, 0), (1, 0), (1, 1), (0, 1)), **k): v = np.array([a, b, c, d], float); n = np.cross(v[1] - v[0], v[3] - v[0]); n /= np.linalg.norm(n); return s.add(v, [[0, 1, 2], [0, 2, 3]], np.tile(n, (4, 1)), kind, tint, uv, **k)
    def done(s, spread=1.2, rays=48, ground=1.):
        o = 0; T = []
        for q in s.q: T.append(q[7] + o); o += len(q[0])
        v, n, uv, c, k, i, ao = (np.concatenate([q[j] for q in s.q]) for j in range(7)); t = np.concatenate(T); m = np.isnan(ao)
        if m.any():
            I = RayMeshIntersector(trimesh.Trimesh(v, t, process=False)); a = (np.arange(rays) + .5) / rays; ph = np.pi * (1 + 5 ** .5) * np.arange(rays); D = np.stack([np.sqrt(a) * np.cos(ph), np.sqrt(a) * np.sin(ph), np.sqrt(1 - a)], 1); N, P = n[m], v[m]; up = np.where(np.abs(N[:, :1]) < .9, [[1., 0, 0]], [[0, 1., 0]]); e = np.cross(N, up); e /= np.linalg.norm(e, axis=1, keepdims=True); b = np.cross(N, e); d = (e[:, None] * D[None, :, :1] + b[:, None] * D[None, :, 1:2] + N[:, None] * D[None, :, 2:]).reshape(-1, 3); p = np.repeat(P + N * .004, rays, 0)
            h, r = I.intersects_location(p, d, multiple_hits=False)[:2]; l = np.full(len(p), 99.); l[r] = np.linalg.norm(h - p[r], axis=1); occ = np.clip(1 - l / spread, 0, 1) ** .6; g = np.where(d[:, 1] < -1e-3, p[:, 1] / np.maximum(-d[:, 1], 1e-3), 99.); occ = np.maximum(occ, .6 * ground * np.clip(1 - g / spread, 0, 1)); ao[m] = 1 - occ.reshape(-1, rays).mean(1)
        return v, n, uv, c, k, i, np.clip(ao, 0, 1), t


# ---------- palms ----------
def palm(seed, H, lean, lod):
    R = np.random.default_rng(seed); S, L = Set(), Set(); n, k = [(9, 9), (6, 6), (4, 4)][lod]; t = np.linspace(0, 1, n); a = R.uniform(0, 6.3); c = np.stack([np.cos(a) * lean * t ** 1.8, H * t, np.sin(a) * lean * t ** 1.8], 1); r = .125 + .035 * np.exp(-t * 3) + .12 * np.exp(-t * 16); r[-1] *= .9
    th = np.linspace(0, 2 * np.pi, k + 1); ring = np.stack([np.cos(th), np.zeros(k + 1), np.sin(th)], 1); v = (c[:, None] + ring[None] * r[:, None, None]).reshape(-1, 3); m = np.tile(ring, (n, 1)); i, j = np.meshgrid(np.arange(n - 1), np.arange(k), indexing='ij'); A = (i * (k + 1) + j).ravel(); B = A + 1; C, D = A + k + 1, B + k + 1
    uv = np.stack([np.tile(th / 6.2832, n), np.repeat(t * H, k + 1)], 1); S.add(v, np.concatenate([np.stack([A, C, B], 1), np.stack([B, C, D], 1)]), m, 6, (.34, .29, .23), uv, np.repeat(np.clip(.55 + t * 2, 0, 1) * np.clip(1.3 - .5 * t, .6, 1), k + 1))
    top = c[-1]
    if lod == 0: # leaf sheaths and nuts
        for q in np.linspace(0, 6.28, 7)[:-1]: w, b = lathe([(-.12, .0), (-.09, .075), (0, .10), (.09, .075), (.13, .0)], 7); u = np.array([np.cos(q), 0, np.sin(q)]); S.solid(w[:, [1, 0, 2]] + top + u * .24 + [0, -.22 - .08 * np.sin(q * 3), 0], fix_out(w[:, [1, 0, 2]], b), 2, (.16, .22, .05) if q < 3.5 else (.26, .17, .06), 80)
        w, b = lathe([(-.75, .135), (-.3, .165), (.05, .20), (.30, .10), (.42, .02)], 8); S.solid(w[:, [1, 0, 2]] + top + [0, -.05, 0], fix_out(w[:, [1, 0, 2]], b), 6, (.25, .19, .11), 80, uv=lambda p, n_: np.stack([np.arctan2(p[:, 2] - top[2], p[:, 0] - top[0]) / 6.2832 % 1, p[:, 1] * 2], 1))
    N, seg, cross = [(19, 8, 2), (15, 5, 1), (11, 3, 1)][lod]; u0, v0, v1 = .0, .672, .9167
    for i in range(N):
        q = i * 2.39996 + R.uniform(-.2, .2); e = 1.25 - 1.95 * (i / (N - 1)) ** .85 + R.uniform(-.10, .10); l = (3.1 + 1.0 * np.sin(np.pi * (.25 + .6 * i / N))) * R.uniform(.92, 1.08) * (H / 8) ** .4; s = np.linspace(0, 1, seg + 1); bend = 1.55 + .5 * np.cos(e) + R.uniform(-.15, .2); el = e - bend * s ** 1.35; ds = l / seg; h = np.array([np.cos(q), 0, np.sin(q)]); P = np.zeros((seg + 1, 3)); mid = (el[1:] + el[:-1]) / 2; P[1:] = np.cumsum((np.cos(mid)[:, None] * h + np.sin(mid)[:, None] * np.array([0, 1, 0])) * ds, 0); P += top + h * .07 + [0, .12 * np.sin(e), 0]
        tan = np.cos(el)[:, None] * h + np.sin(el)[:, None] * np.array([0, 1., 0]); side = np.array([-h[2], 0, h[0]]); up = np.cross(side, tan); up *= np.sign(up[:, 1:2] + 1e-6); tw = R.uniform(-.35, .35); W = .95 * l / 3.8
        for sgn in (-1, 1):
            V, U, M, O = [], [], [], []
            for c_ in range(cross + 1):
                f = c_ / cross; dr = (.30 + .55 * s) * (1.0 + .55 * f) + tw * sgn * .5; o = side * sgn * np.cos(dr)[:, None] - up * np.sin(dr)[:, None]; V.append(P + o * W * f); U.append(np.stack([u0 + s * .985, np.full(seg + 1, v0 + (v1 - v0) * f)], 1)); nn = up * np.cos(dr)[:, None] + side * sgn * np.sin(dr)[:, None]; M.append(nn); O.append(np.clip(.35 + .65 * s + .2 * f, 0, 1) * (.75 + .25 * (e > 0)))
            V, U, M, O = map(np.concatenate, (V, U, M, O)); M = M * .8 + (V - top) * .10 + [0, .25, 0]; M /= np.linalg.norm(M, axis=1, keepdims=True); m_ = seg + 1; i_, j_ = np.meshgrid(np.arange(cross), np.arange(seg), indexing='ij'); A = (i_ * m_ + j_).ravel(); tone = R.uniform(.82, 1.12); tint = np.array([1, 1, 1]) * tone if e > -.55 else np.array([1.25, .95, .62]) * .9
            L.add(V, np.concatenate([np.stack([A, A + 1, A + m_], 1), np.stack([A + 1, A + m_ + 1, A + m_], 1)]), M, 7, np.minimum(tint * .78, 1), U, O, id=int(255 * 0) )
    return S.done(), L.done()


def tree(seed, H, lod):
    """A wide shady street tree: trunk, bending branches, clumps of leaves."""
    R = np.random.default_rng(seed); S, L = Set(), Set(); fork = H * .27; n, k = [(5, 7), (4, 5), (3, 4)][lod]; ends = []
    def limb(p, r0, r1, c=(.30, .245, .19)):
        p = SP(np.array(p, float), n); r = np.linspace(r0, r1, n); d = np.gradient(p, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); u = np.array([.3, .1, .95]); s_ = np.cross(d, u); s_ /= np.linalg.norm(s_, axis=1, keepdims=True); b = np.cross(d, s_); th = np.linspace(0, 2 * np.pi, k + 1); m = s_[:, None] * np.cos(th)[None, :, None] + b[:, None] * np.sin(th)[None, :, None]; v = p[:, None] + m * (r[:, None, None] * (1 + .10 * np.sin(th * 3 + seed))[None, :, None]); i, j = np.meshgrid(np.arange(n - 1), np.arange(k), indexing='ij'); A = (i * (k + 1) + j).ravel(); B, C, D = A + 1, A + k + 1, A + k + 2; t = np.concatenate([np.stack([A, B, C], 1), np.stack([B, D, C], 1)]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        S.add(v.reshape(-1, 3), t, m.reshape(-1, 3), 0, c, np.stack([np.tile(th / 6.2832 * .5, n), np.repeat(l * .35, k + 1)], 1), np.repeat(np.clip(1.05 - .05 * p[:, 1], .45, 1), k + 1))
    limb([(0, -.15, 0), (.06, fork * .5, .03), (.02, fork, 0)], H * .036 + .05, H * .026); N = [6, 5, 3][lod]
    for i in range(6):
        a = i * 1.047 + R.uniform(-.25, .25); far = H * R.uniform(.26, .36); e = np.array([np.cos(a) * far, H * R.uniform(.52, .66), np.sin(a) * far]); ends.append(e)
        if i < N: limb([(0, fork * .94, 0), (np.cos(a) * far * .42, H * .43, np.sin(a) * far * .42), e], H * .019, H * .006)
    ends += [np.array([0, H * .80, 0]), np.array([H * .12, H * .72, -H * .13]), np.array([-H * .13, H * .74, H * .10])]; mid = np.array([0, H * .56, 0]); cards = [26, 10, 4][lod]; big = [1., 1.55, 2.3][lod]
    for e in ends:
        r = np.array([.215, .135, .215]) * H * R.uniform(.9, 1.1)
        for q in range(cards):
            z = 1 - 1.72 * (q + .5) / cards; a = q * 2.39996 + R.uniform(0, 1); d = np.array([np.cos(a) * np.sqrt(1 - z * z), z, np.sin(a) * np.sqrt(1 - z * z)]); c = e + d * r * R.uniform(.45, 1.0); f = d * .7 + R.normal(size=3) * .6; f /= np.linalg.norm(f); u = np.cross(f, [.1, 1, .2]); u /= np.linalg.norm(u); w = np.cross(u, f); g = R.uniform(0, 6.28); u, w = u * np.cos(g) + w * np.sin(g), w * np.cos(g) - u * np.sin(g); hw = H * .092 * big * R.uniform(.85, 1.15); v = np.array([c - u * hw - w * hw * .55, c + u * hw - w * hw * .55, c + u * hw + w * hw * .55, c - u * hw + w * hw * .55])
            m = d * .75 + (v - mid) / H * 1.1 + [0, .22, 0]; m /= np.linalg.norm(m, axis=1, keepdims=True); out = np.linalg.norm((v - mid) / [H * .5, H * .32, H * .5], axis=1); ao = np.clip(.16 + .62 * out ** 1.5 + .22 * d[1], .12, 1); tone = R.uniform(.86, 1.0); tint = np.array([1, R.uniform(.92, 1.0), R.uniform(.7, .95)]) * tone; u_ = .5 * (q % 2); L.add(v, [[0, 1, 2], [0, 2, 3]], m, 7, tint, [(u_ + .004, .006), (u_ + .496, .006), (u_ + .496, .328), (u_ + .004, .328)], ao)
    return S.done(), L.done()


# ---------- people ----------
def cap(a, b, ra, rb=None):
    a, b = np.array(a, float), np.array(b, float); d = b - a; dd = d @ d; rb = ra if rb is None else rb
    def f(x, y, z): h = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / dd, 0, 1); return np.sqrt((x - a[0] - d[0] * h) ** 2 + (y - a[1] - d[1] * h) ** 2 + (z - a[2] - d[2] * h) ** 2) - (ra + (rb - ra) * h)
    return f
def egg(c, r):
    c, r = np.array(c, float), np.array(r, float)
    def f(x, y, z): k = np.sqrt(((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2); return (k - 1) * r.min()
    return f
def join(k, *fs):
    def f(x, y, z):
        o = fs[0](x, y, z)
        for g in fs[1:]: o = rmin(o, g(x, y, z), k)
        return o
    return f
def part(S, f, tris, kind, tint, h=.016, pad=.05):
    """Mesh a soft solid and thin it out."""
    g = np.stack(np.meshgrid(np.arange(-.9, .95, .06), np.arange(-.9, 1.95, .06), np.arange(-.9, .95, .06), indexing='ij'), -1).reshape(-1, 3); d = f(*g.T); near = g[d < .07]; lo, hi = near.min(0) - pad, near.max(0) + pad; v, t = mesh(f, tuple(zip(lo, hi)), h); v, n = snap(f, v, 2)
    o, _ = slim(v, t, n, tris, .05, [.10] * 3); v, o, (n,) = compact(v, o, (n,)); S.add(v, o, n, kind, tint)


def person(pose, lod):
    S = Set(); k = [1, .24][lod]; lean = 0.; h = .016 if lod == 0 else .03
    hip, sh, head = np.array([0, .93, 0]), np.array([0, 1.41, 0]), np.array([0, 1.615, -.015]); long = pose in ('kurta', 'sitw'); sit = pose in ('sit', 'sitw')
    if pose == 'run': sh = sh + [0, -.02, -.10]; head = head + [0, -.03, -.16]
    if sit: hip, sh, head = np.array([0, .10, 0]), np.array([0, .565, -.02 if pose == 'sit' else -.05]), np.array([0, .77, -.05 if pose == 'sit' else -.10])
    X = lambda q: np.array([q[0], q[1], q[2]], float); legs = {
        'stand': [[(.085, .92, 0), (.105, .50, -.01), (.115, .09, .02)], [(-.085, .92, 0), (-.13, .50, -.03), (-.15, .09, -.02)]], 'walk': [[(.085, .92, 0), (.09, .51, -.12), (.09, .12, -.20)], [(-.085, .92, 0), (-.09, .50, .03), (-.09, .14, .28)]], 'kurta': [[(.08, .92, 0), (.08, .50, -.09), (.08, .11, -.15)], [(-.08, .92, 0), (-.08, .50, .02), (-.08, .13, .22)]], 'run': [[(.085, .90, 0), (.09, .66, -.34), (.09, .30, -.20)], [(-.085, .90, 0), (-.09, .52, .14), (-.09, .42, .52)]],
        'sit': [[(.09, .10, 0), (.13, .12, -.44), (.12, -.30, -.50)], [(-.09, .10, 0), (-.14, .12, -.43), (-.16, -.31, -.42)]], 'sitw': [[(.08, .10, 0), (.07, .12, -.42), (.02, -.30, -.50)], [(-.08, .10, 0), (-.07, .12, -.43), (-.05, -.31, -.46)]]}[pose]
    arms = {'stand': [[(.185, 1.40, 0), (.30, 1.17, .06), (.15, 1.02, -.06)], [(-.185, 1.40, 0), (-.235, 1.13, .03), (-.23, .88, -.05)]], 'walk': [[(.185, 1.40, 0), (.225, 1.14, .12), (.22, .92, .06)], [(-.185, 1.40, 0), (-.225, 1.13, -.05), (-.20, .93, -.24)]], 'kurta': [[(.165, 1.38, 0), (.205, 1.12, .07), (.20, .90, .0)], [(-.165, 1.38, 0), (-.21, 1.13, -.02), (-.14, 1.10, -.24)]], 'run': [[(.185, 1.39, -.10), (.25, 1.14, .08), (.20, 1.10, -.17)], [(-.185, 1.39, -.10), (-.23, 1.15, -.26), (-.13, 1.28, -.44)]],
        'sit': [[(.185, .555, -.02), (.25, .30, .08), (.24, .06, .10)], [(-.185, .555, -.02), (-.24, .30, -.05), (-.14, .18, -.30)]], 'sitw': [[(.16, .55, -.05), (.20, .30, -.08), (.07, .20, -.32)], [(-.16, .55, -.05), (-.20, .30, -.10), (-.06, .20, -.34)]]}[pose]
    # legs and shoes
    lg = [q for a, b, c in legs for q in (cap(X(a), X(b), .088 if not long else .078, .060), cap(X(b), X(c), .060, .046 if not long else .052))]
    lower = join(.035, cap(hip + [-.05, .01, 0], hip + [.05, .01, 0], .118) if not long else cap(hip + [-.03, -.06, .01], hip + [.03, -.06, .01], .070), *lg); part(S, lower, 260 * k, 9, (1, 1, 1), h)
    for a, b, c in legs:
        fwd = np.array([0, -.25 if pose == 'run' and c[2] > .3 else 0., -1.]); c = X(c); part(S, join(.02, cap(c + [0, -.045, .03], c + [0, -.062, 0] + fwd * .14, .043, .036)), 44 * k + 8, 11, (.03, .03, .035) if pose != 'run' else (.6, .6, .62), h)
    # shirt or kurta
    chest = [cap(sh + [-.125, -.03, 0], sh + [.125, -.03, 0], .078), cap(sh + [0, -.10, -.012], hip + [0, .07, 0], .128 if not long else .112, .118 if not long else .106), cap(sh + [-.06, -.13, -.02], sh + [.06, -.13, -.02], .105)]; sl = []
    for a, b, c in arms: a, b, c = X(a), X(b), X(c); sl.append(cap(a, a + (b - a) * (.78 if pose != 'run' else .45), .056, .052)); 
    if long and not sit: chest.append(cap(hip + [0, .03, 0], hip + [0, -.42, .01], .125, .185))
    if long and sit: chest.append(cap(hip + [0, .02, -.02], hip + [0, .03, -.38], .135, .125))
    part(S, join(.045, *chest, *sl), 330 * k, 8, (1, 1, 1), h)
    for a, b, c in arms:
        a, b, c = X(a), X(b), X(c); s0 = a + (b - a) * (.70 if pose != 'run' else .4); part(S, join(.02, cap(s0, b, .042, .038), cap(b, c, .037, .028), egg(c + (c - b) / np.linalg.norm(c - b) * .05, (.036, .046, .040))), 90 * k + 8, 10, (1, 1, 1), h)
    # head, neck, hair
    part(S, join(.02, egg(head, (.073, .104, .090)), cap(sh + [0, .0, 0], head + [0, -.06, .01], .052, .048), egg(head + [0, -.02, -.088], (.013, .020, .018))), 170 * k + 10, 10, (1, 1, 1), h if lod else .013)
    cut = lambda f: (lambda x, y, z: rmax(f(x, y, z), np.minimum((head[1] + .018 - y) * .9 - (z - head[2] + .045) * .9, .5), .012)); hair = egg(head + [0, .018, .010], (.084, .108, .100)); hf = cut(hair)
    if long: hf = join(.03, cut(hair), cap(head + [0, .0, .075], sh + [0, -.20, .125], .062, .045))
    part(S, hf, 130 * k + 10, 11, (.02, .015, .012), h if lod else .013)
    return S.done(.5, 48, 0 if sit else 1)


# ---------- concrete, boats, stalls ----------
def tetra(seed, lod):
    R = np.random.default_rng(seed); S = Set(); D = np.array([[0, 1, 0], [.943, -.333, 0], [-.471, -.333, .816], [-.471, -.333, -.816]]); n = [7, 5][lod]; ax = R.normal(size=3); ax /= np.linalg.norm(ax); q = R.uniform(0, 6.28); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); Q = np.eye(3) + np.sin(q) * K + (1 - np.cos(q)) * K @ K
    for d in D @ Q.T:
        pr = [(.05, .46), (1.12, .30), (1.22, .22), (1.22, 0)] if lod == 0 else [(.05, .46), (1.18, .29), (1.20, 0)]; v, t = lathe(pr, n); u = np.array([0, 1., 0]) if abs(d[1]) < .9 else np.array([1., 0, 0]); s = np.cross(d, u); s /= np.linalg.norm(s); b = np.cross(d, s); M = np.stack([d, s, b], 1); w = v @ M.T; S.solid(w, fix_out(w - d * .6, t), 0, (.50, .48, .44), 40, uv=lambda p, n_: np.stack([p[:, 0] + p[:, 2] * .6, p[:, 1] + p[:, 2] * .5], 1) * .5 + 8)
    return S.done(1.6, 40, 0)


def boat(kind, lod):
    S = Set(); n = 9 if lod == 0 else 5
    def hull(L, B, D, bow, tint, strake, free):
        z = np.linspace(-1, 1, n); rings = []
        for q in z:
            w = B * (1 - max(0, -q) ** 2.4) ** .8 * (1 - .22 * max(0, q) ** 2) + .03; top = free + bow * max(0, -q) ** 2 + .12 * max(0, q) ** 2; kl = -D * (1 - .75 * max(0, -q) ** 3); rings.append([[-w, top, q * L], [-w * .96, top * .35, q * L], [-w * .55, kl * .6, q * L], [0, kl, q * L], [w * .55, kl * .6, q * L], [w * .96, top * .35, q * L], [w, top, q * L], [w * .86, top - .02, q * L], [w * .82, top * .25, q * L], [-w * .82, top * .25, q * L], [-w * .86, top - .02, q * L]])
        v, t = loft(np.array(rings)); a, b, m = flat(v, fix_out(v - [0, .2, 0], t), 50); c = np.where((a[:, 1] > free * .74)[:, None], strake, tint); S.add(a, b, m, 2, c)
    if kind == 0:
        hull(3.6, 1.05, .55, .75, (.05, .16, .30), (.75, .70, .60), .75); S.box(-.7, .7, .3, 1.75, .6, 2.2, 2, (.80, .76, .66)); S.box(-.85, .85, 1.75, 1.84, .4, 2.4, 2, (.12, .28, .30)); S.box(-.55, .55, 1.15, 1.6, .58, .6, 2, (.02, .03, .035)); v, t = sweep([[0, .2, -.4], [0, 2.2, -.4], [0, 4.4, -.4]], round_rect(.09, .09, .03, 2), up=(0, 0, 1)); S.solid(v, t, 2, (.22, .15, .09)); S.quad([0, 4.3, -.36], [0, 4.0, .5], [0, 3.7, .5], [0, 3.75, -.36], 2, (.85, .28, .04)); S.quad([0, 3.75, -.36], [0, 3.7, .5], [0, 4.0, .5], [0, 4.3, -.36], 2, (.85, .28, .04))
    else:
        hull(4.6, 1.15, .6, .45, (.82, .82, .80), (.06, .10, .22), .7); S.box(-.55, .55, .5, 1.0, -.9, 1.6, 2, (.80, .80, .78)); v, t = sweep([[0, .3, -.5], [0, 5, -.5], [0, 9.6, -.5]], round_rect(.10, .10, .03, 2), up=(0, 0, 1)); S.solid(v, t, 5, (.6, .6, .62)); w = np.array([[0, 1.3, -.42], [.18, 1.35, 1.7], [0, 1.3, 3.6], [.26, 4.5, 1.1], [.06, 4.4, 2.5], [0, 9.3, -.42], [.16, 4.6, -.42 + .55]]); tr = np.array([[0, 1, 3], [1, 4, 3], [1, 2, 4], [3, 4, 5], [0, 3, 5]]); m = np.tile([1., .1, 0], (7, 1)); S.add(w, tr, m, 2, (.86, .84, .78), ao=.95); S.add(w, tr[:, ::-1], -m, 2, (.86, .84, .78), ao=.95)
    return S.done(1.5, 40, 0)


def stall(seed, lod):
    """A bhel puri cart: counter, glass case, striped canopy, lamps, sign."""
    R = np.random.default_rng(seed); S = Set(); A, B = [((.62, .05, .04), (.85, .82, .74)), ((.85, .42, .03), (.85, .82, .74)), ((.04, .25, .40), (.85, .82, .74)), ((.03, .30, .14), (.90, .68, .08))][seed % 4]
    S.box(-.62, .62, .42, 1.0, -1.25, 1.25, 2, A); S.box(-.72, .72, 1.0, 1.05, -1.35, 1.35, 5, (.55, .55, .56)); S.box(-.64, -.62, .50, .92, -1.15, 1.15, 12, uv=None)
    for z in (-.85, .85): v, t = lathe([(-.04, .36), (-.04, .30), (.04, .30), (.04, .36)], 12 if lod == 0 else 7); v2, t2 = lathe([(0, .0), (0, .31)], 8); [S.solid(v[:, [0, 1, 2]] + [x, .36, z], np.concatenate([t, t[:, ::-1]]), 2, (.03, .03, .03)) for x in (-.66, .66)]
    for x in (-.68, .68):
        for z in (-1.28, 1.28): v, t = sweep([[x, 1.0, z], [x, 1.7, z], [x, 2.35, z]], round_rect(.045, .045, .01, 2), up=(0, 0, 1)); S.solid(v, t, 2, (.5, .5, .5))
    N = 12; z = np.linspace(-1.75, 1.75, N + 1)
    for i in range(N):
        c = A if i % 2 else B; a, b = z[i], z[i + 1]; S.quad([-1.35, 2.18, a], [-1.35, 2.18, b], [0, 2.72, b], [0, 2.72, a], 2, c); S.quad([0, 2.72, a], [0, 2.72, b], [1.15, 2.26, b], [1.15, 2.26, a], 2, c); S.quad([-1.36, 1.96, a], [-1.36, 1.96, b], [-1.35, 2.18, b], [-1.35, 2.18, a], 2, c); S.quad([0, 2.70, b], [-1.35, 2.16, b], [-1.35, 2.16, a], [0, 2.70, a], 2, tuple(np.array(c) * .5)) if lod == 0 else None
    for q in range(3 if lod else 7):
        y = R.uniform(.10, .28); zc = -1.1 + 2.2 * (q + .5) / (3 if lod else 7); v, t = lathe([(0, 0), (.005, .10), (y, .085), (y + .03, .0)], 7); S.solid(v[:, [1, 0, 2]] + [-.35 + R.uniform(-.1, .25), 1.05, zc], fix_out(v[:, [1, 0, 2]] - [0, y / 2, 0], t), 2, [(.75, .45, .05), (.10, .30, .05), (.60, .07, .03), (.75, .70, .6), (.35, .14, .04)][int(R.integers(5))], 60)
    for zc in (-.8, .0, .8): v, t = lathe([(-.06, 0), (-.05, .045), (0, .06), (.05, .03), (.06, 0)], 7); S.solid(v[:, [1, 0, 2]] + [-.55, 2.02, zc], fix_out(v[:, [1, 0, 2]], t), 4, (1, .72, .40), 80)
    return S.done(1.0, 40)


def balloons(seed, lod):
    R = np.random.default_rng(seed); S = Set(); hue = [(.75, .03, .04), (.90, .45, .02), (.03, .25, .70), (.04, .50, .14), (.80, .10, .40), (.90, .75, .05), (.45, .08, .60)]; base = np.array([.25, 1.2, 0])
    for i in range(11 if lod == 0 else 8):
        c = np.array([.25 + R.normal() * .42, 2.45 + R.uniform(-.1, 1.05), R.normal() * .42]); v, t = lathe([(-.21, .0), (-.17, .06), (-.07, .145), (.05, .17), (.15, .115), (.19, .0)], 8 if lod == 0 else 5); v = v[:, [1, 0, 2]]; S.solid(v + c, fix_out(v, t), 2, hue[i % 7], 90, id=1)
        if lod == 0: d = np.stack([base, c - [0, .2, 0]]); w = np.array([.006, 0, 0]); S.quad(d[0] - w, d[0] + w, d[1] + w, d[1] - w, 2, (.7, .7, .7)); S.quad(d[0] + w, d[0] - w, d[1] - w, d[1] + w, 2, (.7, .7, .7))
    return S.done(.5, 40, 0)


def vada(lod):
    S = Set(); rb = lambda c, w, h_, d, r: (lambda x, y, z: (lambda a, b, e: np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2 + np.maximum(e, 0) ** 2) + np.minimum(np.maximum(a, np.maximum(b, e)), 0) - r)(np.abs(x - c[0]) - w + r, np.abs(y - c[1]) - h_ + r, np.abs(z - c[2]) - d + r)); dome = lambda c, r: egg(c, r)
    part(S, rb((0, .10, 0), .40, .10, .36, .085), 380, 2, (.82, .55, .26), .02); part(S, lambda x, y, z: rmax(egg((0, .46, 0), (.44, .34, .40))(x, y, z), .47 - y, .05), 420, 2, (.58, .25, .065), .02); part(S, rb((0, .475, 0), .405, .035, .37, .03), 200, 2, (.86, .66, .38), .02)
    lump = lambda x, y, z: egg((0, .32, 0), (.45, .17, .41))(x, y, z) + .012 * np.sin(x * 31) * np.sin(z * 29 + y * 17); part(S, lump, 520, 2, (.72, .36, .05), .02); part(S, rb((0, .245, 0), .43, .028, .39, .026), 200, 2, (.55, .045, .02), .02); part(S, rb((0, .225, 0), .42, .018, .38, .016), 160, 2, (.10, .30, .05), .02)
    part(S, join(.02, cap((-.16, .83, .10), (.10, .86, -.02), .046, .040), cap((.10, .86, -.02), (.26, .90, -.10), .040, .014)), 160, 2, (.09, .30, .05), .014); return S.done(.5, 48, 0)


JOBS = [(f'palm{i}', palm, (i + 11, [8.6, 7.2, 10.0][i], [.9, -.6, 1.6][i])) for i in range(3)] + [(f'tree{i}', tree, (i + 31, [8.4, 10.2][i])) for i in range(2)] + [(p, person, (p,)) for p in ('stand', 'walk', 'kurta', 'run', 'sit', 'sitw')] + [(f'tetra{i}', tetra, (i + 3,)) for i in range(3)] + [('boat0', boat, (0,)), ('boat1', boat, (1,))] + [(f'stall{i}', stall, (i,)) for i in range(3)] + [('balloons', balloons, (5,)), ('vada', vada, ())]
def run(i):
    name, f, a = JOBS[i]; pair = f in (palm, tree); n = 3 if pair else 1 if f is vada else 2; r = [f(*a, l) for l in range(n)]; return [(name, r)] if not pair else [(name, [q[0] for q in r]), (name + 'leaf', [q[1] for q in r])]


def write(res, path):
    head = {'span': 64, 'sets': {}}; V, I, nv, ni = [], [], 0, 0
    for name, r in res:
        head['sets'][name] = []
        for v, n, uv, tint, kind, idn, ao, t in r:
            n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); assert uv.min() > -1e-6 and uv.max() < 64, (name, uv.min(), uv.max())
            key = np.round(np.concatenate([v * 1000, n * 60, uv * 900, tint * 255, kind[:, None], idn[:, None]], 1)).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); cnt = np.bincount(inv); av = np.bincount(inv, ao) / cnt; t2 = inv[t]; t2 = t2[(t2[:, 0] != t2[:, 1]) & (t2[:, 1] != t2[:, 2]) & (t2[:, 0] != t2[:, 2])]; f = first
            a = np.zeros(len(f), dtype=[('p', '<u2', 3), ('a', '<u2'), ('n', 'i1', 4), ('uv', '<u2', 2), ('c', 'u1', 4)]); lo, hi = v.min(0), v.max(0); hi = np.maximum(hi, lo + 1e-4); a['p'] = np.round((v[f] - lo) / (hi - lo) * 65535); a['n'][:, :3] = np.round(n[f] * 127); a['n'][:, 3] = kind[f]; a['a'] = idn[f]; a['uv'] = np.round(np.clip(uv[f] / 64, 0, 1) * 65535); a['c'][:, :3] = np.round(np.clip(tint[f], 0, 1) ** .5 * 255); a['c'][:, 3] = np.round(av * 255)
            head['sets'][name].append(dict(v=nv, vn=len(f), i=ni, n=len(t2) * 3, lo=lo.round(4).tolist(), hi=hi.round(4).tolist())); V.append(a); I.append(t2.ravel().astype('<u2')); nv += len(f); ni += len(t2) * 3
    V = np.concatenate(V); I = np.concatenate(I); head.update(vertices=nv, indices=ni); j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(path, 'wb').write(struct.pack('<I', len(j)) + j + V['p'].tobytes() + b'\0' * (-len(V) * 6 % 4) + V['a'].astype('u1').tobytes() + b'\0' * (-len(V) % 4) + V['n'].tobytes() + V['uv'].tobytes() + V['c'].tobytes() + I.tobytes())
    print({k: [q['n'] // 3 for q in s] for k, s in head['sets'].items()}); print(nv, 'points', os.path.getsize(path) // 1024, 'KB', round(time.time() - T0, 1), 's')


if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(4) as p: res = [q for r in p.map(run, range(len(JOBS)), chunksize=1) for q in r]
    write(res, sys.argv[1])
