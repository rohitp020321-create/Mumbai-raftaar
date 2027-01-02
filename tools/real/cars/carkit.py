"""Parts every car shares: cutting a body into materials, sweeps, lathes, wheels, panel lines, letters."""
import numpy as np, subprocess, os, json
from clay import *

HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.path.abspath(os.environ.get('WORK') or os.path.join(HERE, '..', 'work')); os.makedirs(WORK, exist_ok=True)


class Kit:
    """A bag of meshes by material: name -> list of (v, t, n, uv)."""
    def __init__(self): self.m = {}

    def add(self, name, v, t, n=None, uv=None, both=False):
        v, t = np.asarray(v, float), np.asarray(t, int)
        n = normals(v, t) if n is None else np.asarray(n, float)
        uv = np.zeros((len(v), 2)) if uv is None else np.asarray(uv, float)
        self.m.setdefault(name, []).append((v, t, n, uv))
        if both: self.m[name].append((v * [-1, 1, 1], t[:, ::-1], n * [-1, 1, 1], uv))
        return self

    def one(self, name):
        V, T, N, U, k = [], [], [], [], 0
        for v, t, n, u in self.m[name]: V.append(v); T.append(t + k); N.append(n); U.append(u); k += len(v)
        return tuple(np.concatenate(q) for q in (V, T, N, U))

    def mirror(self):
        for k in list(self.m): self.m[k] += [(v * [-1, 1, 1], t[:, ::-1], n * [-1, 1, 1], u) for v, t, n, u in self.m[k]]
        return self

    def merge(self, o, at=(0, 0, 0), flip=False):
        s = np.array([-1, 1, 1]) if flip else np.ones(3)
        for k, l in o.m.items():
            for v, t, n, u in l: self.m.setdefault(k, []).append((v * s + at, t[:, ::-1] if flip else t, n * s, u))
        return self

    def tris(self): return {k: sum(len(q[1]) for q in l) for k, l in self.m.items()}

    def save(self, path):
        o = {}
        for k in self.m: v, t, n, u = self.one(k); o[k + '|v'], o[k + '|t'], o[k + '|n'], o[k + '|u'] = v, t, n, u
        np.savez(path, **o)


def smoothed(v, t, n, keep=.5):
    """Crease-aware normals are given; this only tidies length."""
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def flat(v, t, angle=40):
    """Split corners sharper than `angle` so edges stay crisp and curves stay smooth. Returns v, t, n."""
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; fn = np.cross(b - a, c - a); area = np.linalg.norm(fn, axis=1, keepdims=True); fu = fn / np.maximum(area, 1e-14)
    cos = np.cos(np.radians(angle)); corner = t.ravel(); face = np.repeat(np.arange(len(t)), 3); order = np.argsort(corner, kind='stable'); start = np.searchsorted(corner[order], np.arange(len(v) + 1))
    V, N, T = [], [], np.empty(len(corner), int); k = 0
    for i in range(len(v)):
        cs = order[start[i]:start[i + 1]]
        if not len(cs): continue
        fs = face[cs]; left = list(range(len(cs)))
        while left:
            g = [left.pop(0)]; grew = True
            while grew:
                grew = False
                for q in list(left):
                    if (fu[fs[g]] @ fu[fs[q]] > cos).any(): g.append(q); left.remove(q); grew = True
            m = fn[fs[g]].sum(0); V.append(v[i]); N.append(m / max(np.linalg.norm(m), 1e-14)); T[cs[g]] = k; k += 1
    return np.array(V), T.reshape(-1, 3), np.array(N)


def loft(rings, closed=True, caps=True):
    """Skin over rings of equal length (k rings x m points). Ring order runs so that the outside faces out."""
    r = np.asarray(rings, float); k, m = r.shape[:2]; v = r.reshape(-1, 3); t = []; e = m if closed else m - 1
    i, j = np.meshgrid(np.arange(k - 1), np.arange(e), indexing='ij'); a = (i * m + j).ravel(); b = (i * m + (j + 1) % m).ravel(); c, d = a + m, b + m
    t = np.concatenate([np.stack([a, b, c], 1), np.stack([b, d, c], 1)])
    if caps and closed:
        v = np.concatenate([v, r[:1].mean(1), r[-1:].mean(1)]); n = k * m; q = np.arange(m); w = (q + 1) % m
        t = np.concatenate([t, np.stack([w, q, np.full(m, n)], 1), np.stack([q + n - m, w + n - m, np.full(m, n + 1)], 1)])
    return v, t


def fix_out(v, t):
    """Turn a closed mesh the right way out."""
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; return t if (np.einsum('ij,ij->i', a, np.cross(b, c)).sum() > 0) else t[:, ::-1]


def sweep(path, section, up=(0, 1, 0), caps=True):
    """Run a closed 2D section (side, up) along a 3D path. `up` is one vector or one per point."""
    p = np.asarray(path, float); d = np.gradient(p, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); u = np.broadcast_to(np.asarray(up, float), p.shape)
    s = np.cross(d, u); s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-9); u = np.cross(s, d); q = np.asarray(section, float)
    if q.ndim == 2: q = np.broadcast_to(q, (len(p),) + q.shape)
    v, t = loft(p[:, None] + s[:, None] * q[..., :1] + u[:, None] * q[..., 1:], True, caps); return v, fix_out(v - v.mean(0), t)


def round_rect(w, h, r, n=3):
    o = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for a in np.radians(np.linspace(a0, a0 + 90, n)): o.append([cx + r * np.cos(a), cy + r * np.sin(a)])
    return np.array(o)


def lathe(profile, seg=48, axis='x'):
    """Spin a line of [axial, radius] points about the x axis."""
    p = np.asarray(profile, float); a = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    v = np.stack([np.repeat(p[:, :1], seg, 1), p[:, 1:] * np.cos(a), p[:, 1:] * np.sin(a)], -1); k = len(p)
    i, j = np.meshgrid(np.arange(k - 1), np.arange(seg), indexing='ij'); A = (i * seg + j).ravel(); B = (i * seg + (j + 1) % seg).ravel(); C, D = A + seg, B + seg
    return v.reshape(-1, 3), np.concatenate([np.stack([A, B, C], 1), np.stack([B, D, C], 1)])


def drop(f, a, b, axis, start, step=-.01, far=260):
    """Where rays along one axis first meet a solid. a, b are the other two coordinates in x, y, z order."""
    a, b = np.asarray(a, float), np.asarray(b, float); i, j = [k for k in range(3) if k != axis]; p = np.zeros((len(a), 3)); p[:, i], p[:, j] = a, b; lo = np.full(len(a), np.nan); c = np.full(len(a), float(start)); val = lambda c: (lambda q: f(q[:, 0], q[:, 1], q[:, 2]))(_put(p, axis, c))
    was = val(c)
    for _ in range(far):
        n = c + step; v = val(n); hit = np.isnan(lo) & (v <= 0) & (was > 0); lo[hit] = n[hit]; c = np.where(np.isnan(lo), n, c); was = v
        if not np.isnan(lo).any(): break
    hi = lo - step
    for _ in range(22):
        m = (lo + hi) / 2; v = val(np.nan_to_num(m)); hi = np.where(v > 0, m, hi); lo = np.where(v <= 0, m, lo)
    return _put(p, axis, (lo + hi) / 2)


def _put(p, axis, c): q = p.copy(); q[:, axis] = c; return q


def ribbon(f, pts, width=.012, lift=.0006):
    """A strip lying on a solid along 3D points: for panel gaps. uv.y runs across."""
    p = pts[~np.isnan(pts).any(1)]; g = grad(f, p); n = g / np.linalg.norm(g, axis=1, keepdims=True); d = np.gradient(p, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); s = np.cross(n, d); s /= np.linalg.norm(s, axis=1, keepdims=True)
    L = p - s * width / 2; Rr = p + s * width / 2; out = []
    for q in (L, Rr): q, _ = snap(f, q, 2, .003); out.append(q + n * lift)
    k = len(p); v = np.concatenate(out); i = np.arange(k - 1); t = np.concatenate([np.stack([i, i + k, i + 1], 1), np.stack([i + 1, i + k, i + k + 1], 1)]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); t = t if (fn * np.concatenate([n, n])[t[:, 0]]).sum() > 0 else t[:, ::-1]
    return v, t, np.concatenate([n, n]), np.concatenate([np.stack([l, np.zeros(k)], 1), np.stack([l, np.ones(k)], 1)])


def slim(v, t, attr, target, err=.01, weights=None, lock=None):
    """Fewer triangles, keeping shape, shading and seams (meshoptimizer). attr: n x k values to respect."""
    import tempfile
    d = tempfile.mkdtemp(dir=WORK); a = attr.shape[1]; w = [1.0] * a if weights is None else list(weights)
    v.astype('<f4').tofile(d + '/v'); t.astype('<u4').tofile(d + '/t'); attr.astype('<f4').tofile(d + '/a'); (np.zeros(len(v), np.uint8) if lock is None else lock.astype(np.uint8)).tofile(d + '/l')
    r = subprocess.run(['node', HERE + '/slim.mjs', d, str(a), json.dumps(w), str(min(int(target), len(t)) * 3), str(err)], capture_output=True, text=True)
    if r.returncode: raise RuntimeError(r.stderr[-1500:])
    o = np.fromfile(d + '/o', '<u4').reshape(-1, 3).astype(int)
    for q in 'vtalo': os.remove(d + '/' + q)
    os.rmdir(d); return o, r.stdout.strip()


def slim_parts(v, t, n, mat, target, err=.012, w=.30, f=None, extra=None):
    """Simplify a skin made of several materials together, so neighbours still meet. mat: one name per triangle. Returns {name: (v, t, n, extra)}."""
    names = sorted(set(mat.tolist())); ids = np.array([names.index(m) for m in mat]); key = t + len(v) * ids[:, None]; u, inv = np.unique(key, return_inverse=True); t2 = inv.reshape(-1, 3); src = u % len(v); own = u // len(v)
    at = [n[src]] + ([extra[src]] if extra is not None else []); at = np.concatenate([q if q.ndim > 1 else q[:, None] for q in at], 1); ws = [w] * 3 + [.5] * (at.shape[1] - 3)
    o, log = slim(v[src], t2, at, target, err, ws); r = {}
    for i, m in enumerate(names):
        k = o[own[o[:, 0]] == i]
        if len(k): q, k, ex = compact(v[src], k, [n[src]] + ([extra[src]] if extra is not None else [])); r[m] = (q, k, ex[0], ex[1] if extra is not None else None)
    return r, log


def letters(text, font, size, depth=.003, gap=.0):
    """Raised letters, centred, facing +z: made with Blender's text tool."""
    import bpy
    if font.endswith('.woff2'):
        from fontTools.ttLib import TTFont
        f = TTFont(font); f.flavor = None; font = WORK + '/letters.ttf'; f.save(font)
    c = bpy.data.curves.new('t', 'FONT'); c.body = text; c.font = bpy.data.fonts.load(font); c.size = size; c.extrude = depth; c.resolution_u = 3; c.space_character = 1 + gap; c.align_x = 'CENTER'; c.align_y = 'CENTER'
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); m = o.to_mesh(); m.calc_loop_triangles(); v = np.array([q.co[:] for q in m.vertices]); t = np.array([q.vertices[:] for q in m.loop_triangles]); o.to_mesh_clear(); bpy.data.objects.remove(o); return flat(v, t, 35)
