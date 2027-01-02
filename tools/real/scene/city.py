"""Art Deco blocks and the tall blocks behind them: python city.py out_folder
   city.bin: a header, then every design near and far. Front faces -x (the road), z runs along the road, y is up, metres.
   Each point: place, facing, picture spot, tint + openness to the sky, kind (0 plaster, 1 window sheet, 2 plain), a number for the window, gloss."""
import sys, json, struct, time, numpy as np, os
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
out = sys.argv[1]; T0 = time.time(); WIN = json.load(open(f'{out}/windows.json')); ASP = {k: (q[4], q[5]) for k, q in WIN.items()}


class B:
    """A building under construction. Walls follow a front line; u runs along it."""
    def __init__(s, width, depth, r0, r1, seed, far=False):
        s.R = np.random.default_rng(seed); s.far = far; s.q = []; s.win = 0; s.W = width; s.D = depth; n = 3 if far else 7
        def arc(cx, cz, r, a0, a1): return [(cx + r * np.cos(a), cz + r * np.sin(a)) for a in np.linspace(a0, a1, n)]
        P = [(depth, -width / 2)] + (arc(r0, -width / 2 + r0, r0, -np.pi / 2, -np.pi) if r0 else [(0, -width / 2)]) + (arc(r1, width / 2 - r1, r1, np.pi, np.pi / 2) if r1 else [(0, width / 2)]) + [(depth, width / 2)]
        s.P = np.array(P, float); d = np.diff(s.P, axis=0); s.l = np.hypot(*d.T); s.U = np.concatenate([[0], np.cumsum(s.l)]); s.len = s.U[-1]; s.front = (s.U[1] if r0 else s.U[1], s.U[-2])
        t = d / s.l[:, None]; nn = np.stack([-t[:, 1], t[:, 0]], 1); s.fn = nn; v = np.zeros_like(s.P); v[:-1] += nn; v[1:] += nn; s.vn = v / np.linalg.norm(v, axis=1, keepdims=True); s.vn[0], s.vn[-1] = nn[0], nn[-1]
        s.hard = [] if r0 and r1 else ([1] if not r0 else []) + ([len(P) - 2] if not r1 else [])
    def at(s, u, off=0.):
        i = int(np.clip(np.searchsorted(s.U, u, 'right') - 1, 0, len(s.l) - 1)); k = (u - s.U[i]) / s.l[i]; p = s.P[i] * (1 - k) + s.P[i + 1] * k; n = s.vn[i] * (1 - k) + s.vn[i + 1] * k
        if s.hard: n = s.fn[i]
        n = n / np.linalg.norm(n); return p + n * off, n
    def cuts(s, u0, u1): return [u0] + [u for u in s.U if u0 + 1e-3 < u < u1 - 1e-3] + [u1]
    def quad(s, a, b, c, d, n, uv, tint=(1, 1, 1), kind=0, id=0, gloss=.1): s.q.append((np.array([a, b, c, d], float), np.array(n, float) if np.ndim(n) == 2 else np.tile(n, (4, 1)).astype(float), np.array(uv, float), tint, kind, id, gloss))
    def face(s, u0, u1, y0, y1, off=0., tile=None, tint=(1, 1, 1), kind=0, id=0, gloss=.1):
        """A strip of wall between two heights, following the front line."""
        c = s.cuts(u0, u1)
        for a, b in zip(c[:-1], c[1:]):
            (p, n), (q, m) = s.at(a + 1e-6, off), s.at(b - 1e-6, off)
            if tile: x, y, w, h = WIN[tile][:4]; f = lambda u, v: (x + w * (u - u0) / (u1 - u0), y - h + h * (1 - (v - y0) / (y1 - y0))); uv = [f(a, y0), f(b, y0), f(b, y1), f(a, y1)]; k = 1
            else: uv = [(a, y0), (b, y0), (b, y1), (a, y1)]; k = kind
            s.quad((p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1]), [(n[0], 0, n[1]), (m[0], 0, m[1]), (m[0], 0, m[1]), (n[0], 0, n[1])], uv, tint, k, id, gloss)
    def flat(s, u0, u1, y, o0, o1, up=1, tint=(1, 1, 1), kind=0):
        c = s.cuts(u0, u1)
        for a, b in zip(c[:-1], c[1:]):
            p0, p1, q0, q1 = s.at(a + 1e-6, o0)[0], s.at(a + 1e-6, o1)[0], s.at(b - 1e-6, o0)[0], s.at(b - 1e-6, o1)[0]; v = [(p1[0], y, p1[1]), (q1[0], y, q1[1]), (q0[0], y, q0[1]), (p0[0], y, p0[1])]; uv = [(a, o1), (b, o1), (b, o0), (a, o0)]
            if up < 0: v, uv = v[::-1], uv[::-1]
            s.quad(*v, (0, up, 0), uv, tint, kind)
    def end(s, u, y0, y1, o0, o1, side, tint=(1, 1, 1), kind=0):
        p, n = s.at(u, o0); q, _ = s.at(u, o1); t = np.array([-n[1], n[0]]) * side * -1; v = [(p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1])]; uv = [(o0, y0), (o1, y0), (o1, y1), (o0, y1)]
        if side > 0: v, uv = v[::-1], uv[::-1]
        s.quad(*v, (t[0], 0, t[1]), uv, tint, kind)
    def band(s, u0, u1, y, h, o, tint=(1, 1, 1), ends=True, under=True, kind=0, back=0.):
        s.face(u0, u1, y, y + h, o, tint=tint, kind=kind); s.flat(u0, u1, y + h, back, o, 1, tint, kind)
        if under: s.flat(u0, u1, y, back, o, -1, tint, kind)
        if ends and not s.far: s.end(u0, y, y + h, back, o, -1, tint, kind); s.end(u1, y, y + h, back, o, 1, tint, kind)
    def bay(s, u0, u1, y0, y1, tile, sill=.9, tint=(1, 1, 1), depth=.22, chajja=0., w=None, trim=None, dy=None):
        """One bay of wall with a window or door set back into it."""
        tw, th = ASP[tile]; w = w or min(tw, u1 - u0 - .25); th = min(th, y1 - y0 - sill - .2) if dy is None else dy; m = (u0 + u1) / 2; a, b, c, d = m - w / 2, m + w / 2, y0 + sill, y0 + sill + th; s.win += 1; id = s.win % 250 + 1
        s.face(u0, a, y0, y1, tint=tint); s.face(b, u1, y0, y1, tint=tint)
        if sill > 0: s.face(a, b, y0, c, tint=tint)
        s.face(a, b, d, y1, tint=tint)
        if s.far: s.face(a, b, c, d, 0, tile, id=id); return
        s.face(a, b, c, d, -depth, tile, id=id); g = trim or tint; s.flat(a, b, c, -depth, 0, 1, g); s.flat(a, b, d, -depth, 0, -1, g); s.end(a, c, d, -depth, 0, 1, g); s.end(b, c, d, -depth, 0, -1, g)
        if chajja: s.band(a - .22, b + .22, d + .08, .10, chajja, g)
    def balcony(s, u0, u1, y, o=1.3, h=.92, tint=(1, 1, 1), style='solid', stripe=None):
        t = .11; c = tint; n = 10 if not s.far else 3; r = min(.7, (u1 - u0) / 3)
        if s.far: s.band(u0, u1, y - .16, h + .16, o, c); return
        # slab, then a parapet whose corners are rounded in plan
        s.band(u0, u1, y - .16, .16, o, c, ends=False); k = 5; path = [(u0, 0.)] + [(u0 + r - r * np.cos(a), o - r + r * np.sin(a)) for a in np.linspace(0, np.pi / 2, k)] + [(u1 - r + r * np.sin(a), o - r + r * np.cos(a)) for a in np.linspace(0, np.pi / 2, k)] + [(u1, 0.)]; pts = []
        for i, (u, q) in enumerate(path):
            if i and path[i][0] - path[i - 1][0] > 2.4: m = int((path[i][0] - path[i - 1][0]) // 1.8); pts += [(path[i - 1][0] + (u - path[i - 1][0]) * j / (m + 1), q) for j in range(1, m + 1)]
            pts.append((u, q))
        X = np.array([s.at(u, q)[0] for u, q in pts]); e = np.diff(X, axis=0); L = np.hypot(*e.T); nn = np.stack([-e[:, 1], e[:, 0]], 1) / L[:, None]; vn = np.zeros_like(X); vn[:-1] += nn; vn[1:] += nn; vn /= np.linalg.norm(vn, axis=1, keepdims=True); S = np.concatenate([[0], np.cumsum(L)]); I = X - vn * t
        def wall(y0, y1, P, N, c, back=False):
            for i in range(len(P) - 1):
                a, b = (i, i + 1) if not back else (i + 1, i); g = 1 if not back else -1; s.quad((P[a, 0], y0, P[a, 1]), (P[b, 0], y0, P[b, 1]), (P[b, 0], y1, P[b, 1]), (P[a, 0], y1, P[a, 1]), [(g * N[j, 0], 0, g * N[j, 1]) for j in (a, b, b, a)], [(S[a], y0), (S[b], y0), (S[b], y1), (S[a], y1)], c)
        def top(y1, c):
            for i in range(len(X) - 1): s.quad((X[i, 0], y1, X[i, 1]), (X[i + 1, 0], y1, X[i + 1, 1]), (I[i + 1, 0], y1, I[i + 1, 1]), (I[i, 0], y1, I[i, 1]), (0, 1, 0), [(S[i], 0), (S[i + 1], 0), (S[i + 1], t), (S[i], t)], c)
        if style == 'solid': wall(y, y + h, X, vn, c); wall(y, y + h, I, vn, c, True); top(y + h, c)
        else: wall(y, y + .42, X, vn, c); wall(y, y + .42, I, vn, c, True); top(y + .42, c)
        bars = [(y + h * q, y + h * q + .05, .035, stripe) for q in (.30, .48, .66)] if style == 'solid' and stripe else [(y + .55, y + .60, .0, (.05, .05, .055)), (y + .72, y + .77, .0, (.05, .05, .055)), (y + .90, y + .96, .0, (.05, .05, .055))] if style == 'rail' else []
        for y0, y1, o_, cc in bars:
            J = X + vn * o_
            for i in range(len(J) - 1): s.quad((J[i, 0], y0, J[i, 1]), (J[i + 1, 0], y0, J[i + 1, 1]), (J[i + 1, 0], y1, J[i + 1, 1]), (J[i, 0], y1, J[i, 1]), [(vn[j, 0], 0, vn[j, 1]) for j in (i, i + 1, i + 1, i)], [(S[i], y0), (S[i + 1], y0), (S[i + 1], y1), (S[i], y1)], cc, 2)
    def block(s, x0, x1, y0, y1, z0, z1, tint=(1, 1, 1), kind=0, bottom=False, tile=None):
        f = lambda *v: v
        for v, n, uv in (([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], (-1, 0, 0), [(z0, y0), (z1, y0), (z1, y1), (z0, y1)]), ([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], (1, 0, 0), [(z1, y0), (z0, y0), (z0, y1), (z1, y1)]), ([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], (0, 0, 1), [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]), ([(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], (0, 0, -1), [(x1, y0), (x0, y0), (x0, y1), (x1, y1)]), ([(x0, y1, z0), (x0, y1, z1), (x1, y1, z1), (x1, y1, z0)], (0, 1, 0), [(x0, z0), (x0, z1), (x1, z1), (x1, z0)])):
            if tile and n[0] == -1: q = WIN[tile]; s.quad(*v, n, [(q[0], q[1]), (q[0] + q[2], q[1]), (q[0] + q[2], q[1] - q[3]), (q[0], q[1] - q[3])], (1, 1, 1), 1, 0)
            else: s.quad(*v, n, uv, tint, kind)
    def tube(s, x, z, y0, y1, r, tint, n=8, kind=2):
        n = 5 if s.far else n; th = np.linspace(0, 2 * np.pi, n + 1); c = np.stack([np.cos(th), np.sin(th)], 1)
        for i in range(n): a, b = c[i + 1], c[i]; s.quad((x + r * a[0], y0, z + r * a[1]), (x + r * b[0], y0, z + r * b[1]), (x + r * b[0], y1, z + r * b[1]), (x + r * a[0], y1, z + r * a[1]), [(a[0], 0, a[1]), (b[0], 0, b[1]), (b[0], 0, b[1]), (a[0], 0, a[1])], [(0, y0), (.3, y0), (.3, y1), (0, y1)], tint, kind)
        for i in range(1, n - 1): s.quad((x + r * c[0, 0], y1, z + r * c[0, 1]), (x + r * c[i + 1, 0], y1, z + r * c[i + 1, 1]), (x + r * c[i, 0], y1, z + r * c[i, 1]), (x + r * c[i, 0], y1, z + r * c[i, 1]), (0, 1, 0), [(0, 0)] * 4, tint, kind)
    def roof(s, y, tint=(.55, .52, .48)):
        P = s.P; c = np.array([s.D * .55, 0])
        for i in range(len(P) - 1): s.quad((P[i, 0], y, P[i, 1]), (P[i + 1, 0], y, P[i + 1, 1]), (c[0], y, c[1]), (c[0], y, c[1]), (0, 1, 0), [tuple(P[i]), tuple(P[i + 1]), tuple(c), tuple(c)], tint)
        a, b = P[0], P[-1]; s.quad((b[0], y, b[1]), (a[0], y, a[1]), (c[0], y, c[1]), (c[0], y, c[1]), (0, 1, 0), [tuple(b), tuple(a), tuple(c), tuple(c)], tint)
    def tanks(s, y, k=2):
        for _ in range(k): x, z = s.R.uniform(s.D * .35, s.D * .8), s.R.uniform(-s.W * .3, s.W * .3); s.block(x - 1.0, x + 1.0, y, y + .5, z - 1.0, z + 1.0, (.6, .57, .52)); s.tube(x, z, y + .5, y + 2.0, .85, (.018, .018, .02) if s.R.random() < .7 else (.05, .14, .34), 10)
    def done(s):
        v = np.concatenate([q[0] for q in s.q]); n = np.concatenate([q[1] for q in s.q]); uv = np.concatenate([q[2] for q in s.q]); k = len(s.q); tint = np.repeat(np.array([q[3] for q in s.q], float), 4, 0); kind = np.repeat([q[4] for q in s.q], 4); idn = np.repeat([q[5] for q in s.q], 4); gl = np.repeat([q[6] for q in s.q], 4); t = np.array([[0, 1, 2], [0, 2, 3]])[None] + 4 * np.arange(k)[:, None, None]; t = t.reshape(-1, 3); ar = np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1); t = t[ar > 1e-7]
        # every face must look the way its normal says
        fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); bad = (fn * n[t].mean(1)).sum(1) < 0; t[bad] = t[bad][:, ::-1]; return v, n, uv, tint, kind, idn, gl, t


def deco(seed, width, depth, floors, r0, r1, wall, trim, accent, plan, top='fin', style='solid', stripe=None, far=False, gf=3.9, fh=3.25, shop='enter'):
    """plan: one letter per bay from left to right: w window, b balcony with door, s stair window, v small window, x strip window, t tower bay."""
    b = B(width, depth, r0, r1, seed, far); R = np.random.default_rng(seed); u0, u1 = b.front; n = len(plan); wt = np.array([dict(w=1., b=1.15, s=.7, v=.55, x=1.3, t=.9, g=1.0)[c] for c in plan]); e = u0 + (u1 - u0) * np.concatenate([[0], np.cumsum(wt) / wt.sum()]); H = gf + floors * fh; kinds = dict(w=['teak1', 'teak2', 'teak3', 'steel1', 'steel2', 'steel3', 'slide1', 'slide2', 'shut1', 'shut2'], b=['door1', 'door2', 'door3'], x=['strip1', 'strip2']); fam = R.permutation(10)[:5]
    T = lambda c, k=1.: tuple(np.array(c) * k)
    for f in range(floors):
        y = gf + f * fh
        for i, c in enumerate(plan):
            a, z = e[i], e[i + 1]; sun = .55
            if c == 'w': b.bay(a, z, y, y + fh, kinds['w'][fam[int(R.integers(5))]], .85, wall, chajja=sun, trim=trim)
            elif c == 'x': b.bay(a, z, y, y + fh, kinds['x'][int(R.integers(2))], .9, wall, chajja=sun, trim=trim)
            elif c == 'v': b.bay(a, z, y, y + fh, 'vent', 1.3, wall, chajja=.3, trim=trim)
            elif c == 's': b.bay(a, z, y, y + fh, 'stair', .3, wall, trim=accent)
            elif c == 't': b.bay(a, z, y, y + fh, 'steel1' if f % 2 else 'steel3', .8, wall, trim=accent)
            elif c == 'b': b.bay(a, z, y, y + fh, kinds['b'][int(R.integers(3))], .05, wall, trim=trim); b.balcony(a + .1, z - .1, y, 1.35, .92, trim if f % 2 else wall, style, stripe); b.band(a - .05, z + .05, y + fh - .34, .10, 1.15, trim)
            if c == 'w' and not far and R.random() < .42: m = (a + z) / 2 + R.choice([-.45, .45]); p, q = b.at(m, .0); w_ = .47; s_ = WIN['ac']; b.face(m - w_, m + w_, y + .12, y + .74, .40, 'ac', id=0); b.flat(m - w_, m + w_, y + .74, 0, .40, 1, (.62, .60, .55), 2); b.flat(m - w_, m + w_, y + .12, 0, .40, -1, (.3, .3, .3), 2); b.end(m - w_, y + .12, y + .74, 0, .40, -1, (.6, .58, .53), 2); b.end(m + w_, y + .12, y + .74, 0, .40, 1, (.6, .58, .53), 2)
    # sides: a few plain windows
    for side in (0, 1):
        s0, s1 = (0, u0) if side == 0 else (u1, b.len); k = 3; g = np.linspace(s0, s1, k + 1)
        for i in range(k):
            for f in range(floors): b.bay(g[i], g[i + 1], gf + f * fh, gf + (f + 1) * fh, ['slide2', 'vent', 'teak3'][(i + f * side) % 3], .95 if (i + f * side) % 3 != 1 else 1.4, wall, chajja=.35 if i != 1 else 0, trim=trim)
        b.face(s0, s1, 0, gf, tint=T(wall, .9))
    # ground floor
    for i, c in enumerate(plan):
        a, z = e[i], e[i + 1]; mid = i == n // 2; tile = shop if mid else ['roller', 'shop1', 'shut2', 'teak3', 'slide2', 'shop2'][int(R.integers(6))] if z - a > 2.6 else 'vent'; b.bay(a, z, 0, gf, tile, .05 if mid or tile[:2] in ('ro', 'sh') and tile != 'shut2' else 1.0, T(wall, .92), trim=accent)
    b.band(u0, u1, gf - .32, .26, .45 if shop == 'enter' else 1.5, trim, ends=True)
    # speed lines round the top of each floor, then the parapet
    for f in range(1, floors): b.band(0, b.len, gf + f * fh - .12, .14, .07, trim, ends=False, under=not far)
    b.face(0, b.len, H, H + 1.05, tint=wall); b.band(0, b.len, H + 1.05, .14, .10, trim, ends=False, back=-.22); b.band(0, b.len, H - .02, .16, .62, trim, ends=False)
    if not far:
        for k, yy in enumerate((.34, .54, .74)): b.band(0, b.len, H + yy, .07, .05, accent if stripe else trim, ends=False)
        b.face(0, b.len, H + .1, H + 1.05, -.22, tint=T(wall, .7))
        for q in b.q[-len(b.cuts(0, b.len)) + 1:]: q[1][:] *= -1
    b.roof(H + .1)
    m = (e[n // 2] + e[n // 2 + 1]) / 2; z0 = b.at(m)[0][1]; w_ = (e[n // 2 + 1] - e[n // 2]) / 2
    if top == 'fin':
        for i, k in enumerate((-1, 0, 1)): b.block(-.42 - .22 * (k == 0), .5, gf - .1, H + 2.6 + 1.5 * (k == 0), z0 + k * w_ * .82 - .14, z0 + k * w_ * .82 + .14, accent if k == 0 else trim)
        b.tube(-.1, z0, H + 4, H + 8.5, .045, (.5, .5, .5), 5)
    elif top == 'step':
        for i, (q, hh) in enumerate(((1.25, 1.5), (.9, 2.6), (.5, 3.7))): b.block(-.30 + i * .12, 2.6 - i * .3, H + (.2 if i == 0 else 1.5 + (i - 1) * 1.1), H + hh, z0 - w_ * q, z0 + w_ * q, [wall, trim, accent][i])
        b.tube(.6, z0, H + 3.7, H + 8, .045, (.5, .5, .5), 5)
    elif top == 'round': b.tube(1.2, z0, H, H + 2.4, 2.1, wall, 16, 0); b.tube(1.2, z0, H + 2.4, H + 2.62, 2.3, trim, 16, 0); b.tube(1.2, z0, H + 2.62, H + 6.5, .05, (.5, .5, .5), 5)
    b.block(depth * .5, depth * .5 + 4.2, H, H + 2.9, -2.2, 2.2, T(wall, .85)); b.tanks(H + .1, 1 if far else 3)
    if not far:
        for u in (u0 + .25, u1 - .25, u0 * .5, (u1 + b.len) / 2): p, q = b.at(u, .07); b.tube(p[0], p[1], .2, H, .05, T(wall, .55), 5)
    return b.done()


def tall(seed, width, depth, floors, kind, tint, far=False):
    b = B(width, depth, 0, 0, seed, far); R = np.random.default_rng(seed); q = WIN[f'tower{kind}']; fh = 3.2; H = floors * fh + 4; nb = lambda l: max(1, int(round(l / 12.8)))
    for i in range(3):
        u0, u1 = b.U[i], b.U[i + 1]; k = nb(u1 - u0); g = np.linspace(u0, u1, k + 1); b.face(u0, u1, 0, 4, tint=tuple(np.array(tint) * .8))
        for a, z in zip(g[:-1], g[1:]):
            for f in range(floors // 2): b.win += 1; b.face(a, z, 4 + f * 6.4, 4 + (f + 1) * 6.4, 0, f'tower{kind}', tint=tint, id=b.win % 250 + 1)
    b.face(0, b.len, H, H + 1.3, tint=tint); b.roof(H + .3); b.block(depth * .3, depth * .7, H, H + 4.5, -width * .22, width * .22, tint); b.tanks(H + .3, 2)
    if kind == 0 and not far:
        for u in (b.U[1] + .1, b.U[2] - .1, (b.U[1] + b.U[2]) / 2): p, _ = b.at(u); b.block(-.45, .2, 0, H + 1.3, p[1] - .35, p[1] + .35, tint)
    return b.done()


def shade(M, spread=5.0, rays=72):
    v, n, uv, tint, kind, idn, gl, t = M; c = trimesh.Trimesh(v, t, process=False); I = RayMeshIntersector(c); a = (np.arange(rays) + .5) / rays; ph = np.pi * (1 + 5 ** .5) * np.arange(rays); D = np.stack([np.sqrt(a) * np.cos(ph), np.sqrt(a) * np.sin(ph), np.sqrt(1 - a)], 1)
    up = np.where(np.abs(n[:, :1]) < .9, [[1., 0, 0]], [[0, 1., 0]]); s = np.cross(n, up); s /= np.linalg.norm(s, axis=1, keepdims=True); b = np.cross(n, s); cen = v.reshape(-1, 4, 3).mean(1).repeat(4, 0); P = v + (cen - v) * .04 + n * .02; o = np.zeros(len(v))
    for i in range(0, len(v), 4000):
        q = slice(i, i + 4000); d = (s[q][:, None] * D[None, :, :1] + b[q][:, None] * D[None, :, 1:2] + n[q][:, None] * D[None, :, 2:]).reshape(-1, 3); p = np.repeat(P[q], rays, 0); hit, ray = I.intersects_location(p, d, multiple_hits=False)[:2]; l = np.full(len(p), 99.); l[ray] = np.linalg.norm(hit - p[ray], axis=1); occ = np.clip(1 - l / spread, 0, 1) ** .5; g = np.where(d[:, 1] < -1e-3, p[:, 1] / np.maximum(-d[:, 1], 1e-3), 99.); occ = np.maximum(occ, .6 * np.clip(1 - g / 6, 0, 1)); o[q] = 1 - occ.reshape(-1, rays).mean(1)
    return o


CREAM, PINK, MINT, BUTTER, SKY, WHITE, SAND, PEACH = (.92, .86, .72), (.88, .68, .58), (.66, .80, .70), (.93, .80, .50), (.68, .78, .84), (.92, .91, .87), (.80, .70, .55), (.95, .76, .56); OFF = (.95, .93, .88); RUST, TEAL, NAVY, OLIVE, BRICK = (.50, .17, .09), (.10, .34, .33), (.10, .16, .30), (.34, .34, .16), (.42, .15, .11)
SPEC = [('deco0', lambda far: deco(1, 22, 14, 5, 3.6, 3.6, CREAM, OFF, TEAL, 'bwwswwb', 'fin', far=far)), ('deco1', lambda far: deco(2, 19, 14, 5, 0, 4.2, PINK, OFF, BRICK, 'wbtbwx', 'step', 'rail', far=far)), ('deco2', lambda far: deco(3, 25, 15, 6, 4.0, 0, BUTTER, OFF, NAVY, 'xbwsbwx', 'round', stripe=NAVY, far=far, fh=3.15)), ('deco3', lambda far: deco(4, 20, 14, 5, 3.0, 3.0, MINT, OFF, OLIVE, 'bbwwbb', 'step', stripe=OLIVE, far=far)),
        ('deco4', lambda far: deco(5, 23, 15, 6, 0, 0, WHITE, CREAM, RUST, 'wbbswbbw', 'fin', 'rail', far=far, shop='shop1')), ('deco5', lambda far: deco(6, 18, 14, 5, 3.8, 3.8, PEACH, OFF, TEAL, 'xbsbx', 'round', stripe=RUST, far=far)), ('deco6', lambda far: deco(7, 21, 14, 5, 0, 3.4, SKY, OFF, NAVY, 'wwbtbww', 'step', far=far, fh=3.3)), ('deco7', lambda far: deco(8, 26, 16, 6, 4.4, 4.4, SAND, CREAM, BRICK, 'bwbwswbwb', 'fin', 'rail', far=far, shop='shop2')),
        ('tall0', lambda far: tall(11, 26, 18, 16, 0, (1, 1, 1), far)), ('tall1', lambda far: tall(12, 30, 20, 24, 1, (1, 1, 1), far)), ('tall2', lambda far: tall(13, 24, 16, 12, 2, (1, 1, 1), far)), ('tall3', lambda far: tall(14, 20, 18, 30, 0, (1, .95, .9), far))]


def one(i):
    name, f = SPEC[i]; r = []
    for far in (False, True): M = f(far); r.append((M, shade(M, rays=72 if not far else 40)))
    return name, r


if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(4) as p: res = p.map(one, range(len(SPEC)), chunksize=1)
    head = {'span': 64, 'sets': {}}; V = []; I = []; nv = ni = 0
    for name, r in res:
        head['sets'][name] = []
        for M, ao in r:
            v, n, uv, tint, kind, idn, gl, t = M; k = np.where(kind == 1, 32., 1.)[:, None]; uv = uv * k; uv = np.where(kind[:, None] == 1, uv, uv * .5); uv = uv - np.where(kind[:, None] == 1, 0, np.floor(uv.min(0) / 8) * 8); assert uv.min() >= -1e-6 and uv.max() < 64, (name, uv.min(), uv.max())
            key = np.round(np.concatenate([v * 500, n * 100, uv * 800, tint * 255, kind[:, None], idn[:, None]], 1)).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); cnt = np.bincount(inv, minlength=len(first)); aov = np.bincount(inv, ao, minlength=len(first)) / cnt; t2 = inv[t]; t2 = t2[(t2[:, 0] != t2[:, 1]) & (t2[:, 1] != t2[:, 2]) & (t2[:, 0] != t2[:, 2])]; f = first
            a = np.zeros(len(f), dtype=[('p', '<u2', 3), ('a', '<u2'), ('n', 'i1', 4), ('uv', '<u2', 2), ('c', 'u1', 4)]); lo, hi = v.min(0), v.max(0); a['p'] = np.round((v[f] - lo) / (hi - lo) * 65535); a['n'][:, :3] = np.round(n[f] * 127); a['n'][:, 3] = kind[f]; a['a'] = idn[f]; a['uv'] = np.round(np.clip(uv[f] / 64, 0, 1) * 65535); a['c'][:, :3] = np.round(np.clip(tint[f], 0, 1) ** .5 * 255); a['c'][:, 3] = np.round(np.clip(aov, 0, 1) * 255)
            head['sets'][name].append(dict(v=nv, vn=len(f), i=ni, n=len(t2) * 3, lo=lo.round(4).tolist(), hi=hi.round(4).tolist())); V.append(a); I.append(t2.ravel().astype('<u2')); nv += len(f); ni += len(t2) * 3
    V = np.concatenate(V); I = np.concatenate(I); head.update(vertices=nv, indices=ni); j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(f'{out}/city.bin', 'wb').write(struct.pack('<I', len(j)) + j + V['p'].tobytes() + b'\0' * (-len(V) * 6 % 4) + V['a'].astype('u1').tobytes() + b'\0' * (-len(V) % 4) + V['n'].tobytes() + V['uv'].tobytes() + V['c'].tobytes() + I.tobytes())
    print({k: [q['n'] // 3 for q in s] for k, s in head['sets'].items()}); print(nv, 'points', os.path.getsize(f'{out}/city.bin') // 1024, 'KB', round(time.time() - T0, 1), 's')
