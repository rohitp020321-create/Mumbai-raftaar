"""Skies made from nothing but sums: air, haze, clouds and a sun. python -I air.py name[,name] out_folder [width]
   Same three files as sky.py: <name>.webp, <name>-k.png, <name>.json. Distances in kilometres, angles in degrees, side 0 is straight down the road's first metre."""
import sys, os, json, time, numpy as np, numba as nb, cv2
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.path.abspath(os.environ.get('WORK') or os.path.join(HERE, '..', 'work')); os.makedirs(WORK, exist_ok=True)
RG, RT, LOW, K = 6371., 6471., 4.0, 5.0
BR = np.array([5.802, 13.558, 33.1]) * 1e-3; BO = np.array([.650, 1.881, .085]) * 1e-3

# sun: side and height. haze: how thick the low air is. tint: its colour. clouds: (base, top, cover, clump size, ragged, thick). high: thin ice clouds (amount, stretch, side they run to)
# wb: how far the camera corrects for the sun's own colour. grade: a last tint. heave: dark and light in a closed sky. bow: a rainbow. city: a town glowing under the cloud.
SKY = dict(
    sunrise=dict(sun=(38, 5.5), haze=5.5, tint=(1, .9, .84), clouds=(2.0, 2.8, .36, 3.6, .5, 7), high=(.6, 3.2, 70), seed=11, wb=.15, grade=(1.02, .97, 1.0)),
    gold=dict(sun=(-58, 12), haze=5, tint=(1, .94, .84), clouds=(1.3, 2.5, .40, 4.4, .42, 14), high=(.4, 4, 20), seed=23, wb=.35),
    noon=dict(sun=(-40, 52), haze=2.6, tint=(1, 1, 1), clouds=(1.2, 2.5, .36, 3.6, .36, 20), high=(.3, 4, 120), seed=7, wb=.95),
    hot=dict(sun=(-62, 32), haze=8, tint=(1, .95, .84), clouds=(2.0, 2.8, .22, 3.6, .55, 8), high=(.3, 3, 60), seed=31, wb=.7),
    rainclear=dict(sun=(-52, 40), haze=2.0, tint=(.98, 1, 1), clouds=(.9, 3.4, .42, 4.0, .36, 20), high=(.15, 3, 10), seed=45, wb=.9),
    lowcloud=dict(sun=(28, 44), haze=5, tint=(.97, 1, 1), clouds=(.55, 1.9, .74, 3.8, .45, 13), high=(0, 3, 0), seed=52, wb=.9, heave=.6, shut=.75),
    monsoon=dict(sun=(20, 48), haze=7, tint=(.95, .99, 1), clouds=(.45, 2.2, 1.0, 4.5, .45, 24), high=(0, 3, 0), seed=63, wb=1.15, heave=1.3, shut=1),
    mist=dict(sun=(30, 46), haze=14, tint=(.97, 1, .99), clouds=(.35, 1.1, .94, 3.2, .5, 8), high=(0, 3, 0), seed=71, wb=1.05, heave=.7, shut=1),
    pink=dict(sun=(-72, 1.6), haze=3.6, tint=(1, .8, .86), clouds=(2.4, 3.2, .42, 3.6, .45, 8), high=(.75, 3.5, 110), seed=85, wb=.28, grade=(1.0, .9, 1.16)),
    blue=dict(sun=(-128, -3.4), haze=2.2, tint=(1, .9, .95), clouds=(2.4, 3.0, .30, 4.0, .5, 5), high=(.5, 4, 50), seed=92, wb=0, grade=(.72, .92, 1.12)),
    dusk=dict(sun=(-62, -.6), haze=3.4, tint=(1, .9, .86), clouds=(2.0, 2.9, .30, 4.0, .45, 7), high=(.6, 4, 130), seed=103, wb=.1, grade=(.92, 1.0, 1.1)),
    storm=dict(sun=(168, 17), haze=4, tint=(1, .96, .88), clouds=(.8, 4.2, .70, 6.0, .34, 26), high=(.1, 3, 0), seed=118, wb=.55, bow=1, heave=1, shut=.35),
    night=dict(sun=(20, -9), haze=1.8, tint=(1, .9, 1), clouds=(.9, 1.7, .44, 3.6, .5, 9), high=(0, 3, 0), seed=125, wb=0, city=1),
    forest=dict(sun=(34, 24), haze=12, tint=(1, 1, .88), clouds=(1.2, 2.0, .42, 3.4, .5, 8), high=(.3, 3, 40), seed=133, wb=.55),
    sunday=dict(sun=(-50, 38), haze=3, tint=(1, .99, .97), clouds=(1.0, 2.3, .34, 3.4, .38, 20), high=(.3, 4, 80), seed=149, wb=.85),
)


# ---------- noise that repeats ----------
def worley(n, cells, seed):
    r = np.random.default_rng(seed); g = np.stack(np.meshgrid(*[np.arange(cells)] * 3, indexing='ij'), -1).reshape(-1, 3); p = ((g + r.random(g.shape)) / cells) % 1.; q = (np.stack(np.meshgrid(*[np.arange(n)] * 3, indexing='ij'), -1).reshape(-1, 3) + .5) / n
    d, _ = cKDTree(p, boxsize=1.).query(q, workers=-1); return np.clip(1 - d * cells / 1.05, 0, 1).reshape(n, n, n).astype(np.float32)
def cloudy(shape, k0, beta, seed, top=1e9):
    r = np.random.default_rng(seed); f = np.fft.rfftn(r.standard_normal(shape)); ks = np.meshgrid(*[np.fft.fftfreq(s) * s for s in shape[:-1]], np.fft.rfftfreq(shape[-1]) * shape[-1], indexing='ij'); k = np.sqrt(sum(a * a for a in ks)); w = np.where((k >= k0) & (k < top), np.maximum(k, 1) ** (-beta / 2), 0); a = np.fft.irfftn(f * w, shape, axes=tuple(range(len(shape)))); return (a / a.std()).astype(np.float32)
def noises():
    f = WORK + '/air-noise.npz'
    if os.path.exists(f): z = np.load(f); return z['a'], z['b'], z['c']
    w = .625 * worley(128, 4, 1) + .25 * worley(128, 9, 2) + .125 * worley(128, 18, 3); p = np.clip(.5 + .22 * cloudy((128, 128, 128), 3, 3.6, 4), 0, 1); base = np.clip((p - (w - 1)) / (2 - w), 0, 1); base = (base - base.min()) / (base.max() - base.min())
    d = .5 * worley(64, 5, 5) + .3 * worley(64, 10, 6) + .2 * np.clip(.5 + .25 * cloudy((64, 64, 64), 6, 3, 7), 0, 1); m = cloudy((512, 512), 2, 3.3, 8); c = np.argsort(np.argsort(m.ravel())).reshape(m.shape).astype(np.float32) / m.size
    np.savez(f, a=base.astype(np.float32), b=d.astype(np.float32), c=c); return base.astype(np.float32), d.astype(np.float32), c


# ---------- air ----------
@nb.njit(fastmath=True, cache=True)
def edge(h, mu, R):  # distance to a sphere from inside it, looking up by mu
    r = RG + h; q = r * r * (mu * mu - 1) + R * R
    return -1. if q < 0 else -r * mu + np.sqrt(q)
@nb.njit(fastmath=True, cache=True)
def hits(h, mu): r = RG + h; return mu < 0 and r * r * (mu * mu - 1) + RG * RG > 0
@nb.njit(fastmath=True, cache=True)
def ext(h, bm, o):
    a, b, c = np.exp(-h / 8.), np.exp(-h / 1.25), max(0., 1 - abs(h - 25) / 15)
    for i in range(3): o[i] = BR[i] * a + bm * 1.1 * b + BO[i] * c
    return a, b
@nb.njit(fastmath=True, cache=True)
def through(h, mu, bm):  # light left after crossing the air to the edge of space
    o = np.zeros(3); s = np.zeros(3); d = edge(h, mu, RT); n = 60
    for i in range(n):
        t = d * ((i + .5) / n) ** 1.5; w = d * (((i + 1) / n) ** 1.5 - (i / n) ** 1.5); r = np.sqrt((RG + h) ** 2 + t * t + 2 * (RG + h) * mu * t); ext(max(r - RG, 0), bm, o)
        for j in range(3): s[j] += o[j] * w
    return np.exp(-s)
@nb.njit(parallel=True, fastmath=True, cache=True)
def table(bm, nh=64, nm=256):
    T = np.zeros((nh, nm, 3), np.float32)
    for i in nb.prange(nh):
        h = 100. * (i / (nh - 1)) ** 2
        for j in range(nm):
            mu = -.3 + 1.3 * j / (nm - 1); k = 1.
            if hits(h, mu): k = 0.
            T[i, j] = through(h, max(mu, -np.sqrt(max(0., 1 - (RG / (RG + h)) ** 2)) + 1e-4), bm) * k if k or True else 0
            # the sun does not go out all at once: a soft edge as it sets
            m0 = -np.sqrt(max(0., 1 - (RG / (RG + h)) ** 2)); T[i, j] *= min(1., max(0., (mu - m0) / .009 + .5))
    return T
@nb.njit(fastmath=True, cache=True)
def sunT(T, h, mu, o):
    a = np.sqrt(min(max(h, 0.), 100.) / 100.) * (T.shape[0] - 1); b = (min(max(mu, -.3), 1.) + .3) / 1.3 * (T.shape[1] - 1); i, j = min(int(a), T.shape[0] - 2), min(int(b), T.shape[1] - 2); a -= i; b -= j
    for c in range(3): o[c] = (T[i, j, c] * (1 - b) + T[i, j + 1, c] * b) * (1 - a) + (T[i + 1, j, c] * (1 - b) + T[i + 1, j + 1, c] * b) * a
@nb.njit(parallel=True, fastmath=True, cache=True)
def many(T, bm, ground, nh=24, nm=48):  # light that has bounced more than once
    M = np.zeros((nh, nm, 3), np.float32); N = 64
    for i in nb.prange(nh):
        h = 60. * (i / (nh - 1)) ** 2 + .01; o = np.zeros(3); q = np.zeros(3)
        for j in range(nm):
            ms = -.3 + 1.3 * j / (nm - 1); L2 = np.zeros(3); F = np.zeros(3); ss = np.sqrt(1 - min(1, ms * ms))
            for k in range(N):
                u = 1 - 2 * (k + .5) / N; ph = k * 2.399963; su = np.sqrt(1 - u * u); d = edge(h, u, RT); g = hits(h, u)
                if g: r = RG + h; d = -r * u - np.sqrt(r * r * (u * u - 1) + RG * RG)
                tr = np.ones(3); n = 20
                for s in range(n):
                    t = d * (s + .5) / n; w = d / n; r = np.sqrt((RG + h) ** 2 + t * t + 2 * (RG + h) * u * t); hh = max(r - RG, 0); a, b = ext(hh, bm, o); m = ((RG + h) * ms + t * (u * ms + su * np.cos(ph) * ss)) / r; sunT(T, hh, m, q)
                    for c in range(3): e = BR[c] * a + bm * b; x = np.exp(-o[c] * w); f = tr[c] * (1 - x) / max(o[c], 1e-9); L2[c] += f * e * q[c] * .0795775; F[c] += f * e; tr[c] *= x
                if g:
                    r = RG; m = ((RG + h) * ms + d * (u * ms + su * np.cos(ph) * ss)) / r; sunT(T, 0., m, q)
                    for c in range(3): L2[c] += tr[c] * q[c] * max(m, 0) * ground[c] / np.pi
            for c in range(3): M[i, j, c] = L2[c] / N / (1 - min(F[c] / N, .97))
    return M
@nb.njit(fastmath=True, cache=True)
def manyAt(M, h, mu, c):
    a = np.sqrt(min(max(h, 0.), 60.) / 60.) * (M.shape[0] - 1); b = (min(max(mu, -.3), 1.) + .3) / 1.3 * (M.shape[1] - 1); i, j = min(int(a), M.shape[0] - 2), min(int(b), M.shape[1] - 2); a -= i; b -= j
    return (M[i, j, c] * (1 - b) + M[i, j + 1, c] * b) * (1 - a) + (M[i + 1, j, c] * (1 - b) + M[i + 1, j + 1, c] * b) * a
@nb.njit(fastmath=True, cache=True)
def hg(c, g): return .0795775 * (1 - g * g) / (1 + g * g - 2 * g * c) ** 1.5
@nb.njit(parallel=True, fastmath=True, cache=True)
def air(D, S, T, M, bm, tint):  # the clear sky, looking along each direction
    n = len(D); L = np.zeros((n, 3), np.float32)
    for i in nb.prange(n):
        d = D[i]; mu = max(d[1], .0008); cs = d[0] * S[0] + d[1] * S[1] + d[2] * S[2]; h = .02; e = edge(h, mu, RT); pr = .0596831 * (1 + cs * cs); pm = .82 * hg(cs, .76) + .18 * hg(cs, -.2); tr = np.ones(3); o = np.zeros(3); q = np.zeros(3); N = 64
        for s in range(N):
            t0, t1 = e * (s / N) ** 2.6, e * ((s + 1) / N) ** 2.6; t = (t0 + t1) / 2; w = t1 - t0; r = np.sqrt((RG + h) ** 2 + t * t + 2 * (RG + h) * mu * t); hh = max(r - RG, 0); a, b = ext(hh, bm, o); m = ((RG + h) * S[1] + t * cs) / r; sunT(T, hh, m, q)
            for c in range(3): ms = manyAt(M, hh, m, c); z = BR[c] * a * (q[c] * pr + ms) + bm * b * tint[c] * (q[c] * pm + ms); x = np.exp(-o[c] * w); L[i, c] += tr[c] * z * (1 - x) / max(o[c], 1e-9); tr[c] *= x
    return L


# ---------- clouds ----------
@nb.njit(fastmath=True, cache=True)
def tri(A, x, y, z):
    n = A.shape[0]; m = n - 1; x, y, z = x * n, y * n, z * n; i, j, k = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); x -= i; y -= j; z -= k; i0, j0, k0, i1, j1, k1 = i & m, j & m, k & m, (i + 1) & m, (j + 1) & m, (k + 1) & m
    return ((A[i0, j0, k0] * (1 - z) + A[i0, j0, k1] * z) * (1 - y) + (A[i0, j1, k0] * (1 - z) + A[i0, j1, k1] * z) * y) * (1 - x) + ((A[i1, j0, k0] * (1 - z) + A[i1, j0, k1] * z) * (1 - y) + (A[i1, j1, k0] * (1 - z) + A[i1, j1, k1] * z) * y) * x
@nb.njit(fastmath=True, cache=True)
def bil(A, x, y):
    n = A.shape[0]; m = n - 1; x, y = x * n, y * n; i, j = int(np.floor(x)), int(np.floor(y)); x -= i; y -= j; i0, j0, i1, j1 = i & m, j & m, (i + 1) & m, (j + 1) & m; return (A[i0, j0] * (1 - y) + A[i0, j1] * y) * (1 - x) + (A[i1, j0] * (1 - y) + A[i1, j1] * y) * x
@nb.njit(fastmath=True, cache=True)
def dens(x, h, z, A, B, C, c, full):  # c: base, top, cover, clump, ragged
    k = (h - c[0]) / (c[1] - c[0])
    if k <= 0 or k >= 1: return 0.
    u = bil(C, x / (c[3] * 6.5), z / (c[3] * 6.5)); v = bil(C, z / (c[3] * 2.1) + .37, x / (c[3] * 2.1) + .71); w = .68 * u + .32 * v; cov = min(1., max(0., (w - (1 - c[2]) * .92) / .22)); cov = cov * (.35 + .65 * c[2]) + .1 * cov
    if cov <= 0: return 0.
    up = min(1., k / .10) * min(1., max(0., (1 - k) / (.25 + .6 * (1 - cov)))); q = tri(A, x / c[3], h / c[3] * 1.25, z / c[3]) * up; lo = 1 - min(.98, cov * .72 + .08); d = (q - lo) / (1 - lo)
    if d <= 0: return 0.
    if full: e = tri(B, x / c[3] * 4.7, h / c[3] * 5.2, z / c[3] * 4.7); e = e * (1 - min(1., k * 3)) + (1 - e) * min(1., k * 3); g = c[4] * e * (1 - min(1, d * 1.3)); d = (d - g) / (1 - g + 1e-6)
    d = max(0., min(1., d * 1.5)); return d * (.35 + .65 * d)
@nb.njit(parallel=True, fastmath=True, cache=True)
def clouds(D, S, A, B, C, c, sunc, skyu, flux, skyd, thick, off, heave):  # colour and how much of the sky behind is left; and how far away it is
    n = len(D); L = np.zeros((n, 3), np.float32); Q = np.ones(n, np.float32); F = np.zeros(n, np.float32); g0 = np.array([.78, .52, .30, .12]); amp = np.array([1., .55, .32, .2]); cut = np.array([1., .42, .17, .06])
    for i in nb.prange(n):
        d = D[i]
        if d[1] < .0015: continue
        t, t1 = edge(0., d[1], RG + c[0]), min(edge(0., d[1], RG + c[1]), 150.); tr = 1.; cs = d[0] * S[0] + d[1] * S[1] + d[2] * S[2]; ph = np.array([.5 * hg(cs, g0[k]) + .5 * hg(cs, -g0[k] * .35) * 1.0 for k in range(4)]); ph[0] += .35 * hg(cs, .93); wd = 0.; empty = 0
        while t < t1 and tr > .008:
            x, z = d[0] * t + off[0], d[2] * t + off[1]; h = d[1] * t + (t * t * (1 - d[1] * d[1])) / (2 * RG); st = max(.032, t * .0075); q = dens(x, h, z, A, B, C, c, empty < 3)
            if q <= 0: empty += 1; t += st * (1 if empty < 4 else 2.6); continue
            if empty > 3: empty = 0; t -= st * 1.6; continue
            empty = 0; sg = q * thick; od = 0.; lt = .05
            for k in range(6): a = lt * (.5 + .0); lx = (.05 * (1.75 ** (k + 1) - 1) / .75); od += dens(x + S[0] * lx, h + S[1] * lx, z + S[2] * lx, A, B, C, c, k < 3) * .05 * 1.75 ** k
            od *= thick; ov = 0.
            for k in range(4): hv = .06 * (1 + 1.6 * k) * 1.4; ov += dens(x, h + hv, z, A, B, C, c, False) * .16 * (1 + .5 * k)
            ov *= thick; k0 = (h - c[0]) / (c[1] - c[0]); s = 0.
            for k in range(4): s += amp[k] * ph[k] * np.exp(-cut[k] * od)
            pw = 1 - .7 * np.exp(-sg * .35) * min(1, max(0, .5 - .5 * cs) + .25); s *= pw; am = 1 / (1 + .10 * ov); x1 = np.exp(-sg * st)
            if heave > 0: hv = .5 * bil(C, x / 9., z / 9.) + .3 * bil(C, z / 3.7 + .3, x / 3.7) + .2 * bil(C, x / 1.3, z / 1.3 + .6); am *= max(.12, 1 + heave * 1.9 * (hv - .5))
            for j in range(3): e = sunc[j] * s * 3.4 + (skyu[j] * (.45 + .55 * k0) * .30 + flux[j] * am * .17) + skyd[j] * (1 - k0) * .16; L[i, j] += tr * e * (1 - x1)
            wd += tr * (1 - x1); F[i] += tr * (1 - x1) * t; tr *= x1; t += st
        Q[i] = tr; F[i] = F[i] / max(wd, 1e-6)
    return L, Q, F


def make(name, out, W=2048):
    s = SKY[name]; t0 = time.time(); H = W // 2; rows = int(round((90 + LOW) / 180 * H)); Y, X = np.meshgrid((np.arange(rows) + .5) / H * np.pi, ((np.arange(W) + .5) / W - .5) * 2 * np.pi, indexing='ij'); D = np.stack([np.sin(Y) * np.sin(X), np.cos(Y), -np.sin(Y) * np.cos(X)], -1)
    a, e = np.radians(s['sun']); S = np.array([np.sin(a) * np.cos(e), np.sin(e), -np.cos(a) * np.cos(e)]); bm = 3.996e-3 * s['haze']; tint = np.array(s['tint'], float); ground = np.array(s.get('ground', (.14, .13, .11))); T = table(bm); M = many(T, bm, ground)
    # clear sky at a quarter of the size: it is smooth
    w = W // 4; h = rows // 4; y, x = np.meshgrid((np.arange(h) + .5) / h * rows / H * np.pi, ((np.arange(w) + .5) / w - .5) * 2 * np.pi, indexing='ij'); d = np.stack([np.sin(y) * np.sin(x), np.cos(y), -np.sin(y) * np.cos(x)], -1); q = air(d.reshape(-1, 3), S, T, M, bm, tint).reshape(h, w, 3) * 20; q = np.concatenate([q[:, -4:], q, q[:, :4]], 1); L = cv2.resize(q, (W + 32, rows), interpolation=cv2.INTER_CUBIC)[:, 16:-16]; L = np.maximum(L, 1e-5)
    A, B, C = noises(); c = s['clouds']; sunc = np.zeros(3); sunT(T, c[0] * .5 + c[1] * .5, S[1], sunc); sunc = sunc * 20; dw = np.sin(y) * (rows / H * np.pi / h) * (2 * np.pi / w); q = q[:, 4:-4]; E = (np.minimum(q, 40) * (np.maximum(d[..., 1], 0) * dw)[..., None]).sum((0, 1)); flux = E + sunc * max(S[1], 0); skyu = E / np.pi; down = flux * ground / np.pi * 2.2
    off = np.random.default_rng(s['seed']).uniform(0, 100, 2); R, Q, F = clouds(D.reshape(-1, 3), S, A, B, C, np.array(c[:5], float), sunc, E, flux, down * np.pi, float(c[5]), off, float(s.get('heave', 0))); R, Q, F = R.reshape(L.shape), Q.reshape(rows, W), F.reshape(rows, W)
    amt, stretch, run = s['high']
    if amt:  # ice clouds: combed by the wind, bright towards the sun
        el = np.maximum(D[..., 1], .02); px, pz = D[..., 0] / el * 9, D[..., 2] / el * 9; r = np.radians(run); u, v = px * np.cos(r) + pz * np.sin(r), -px * np.sin(r) + pz * np.cos(r); N = cloudy((1024, 1024), 2, 2.7, s['seed'] + 1); N2 = cloudy((1024, 1024), 3, 3.4, s['seed'] + 2)
        at = lambda A_, a_, b_: cv2.remap(A_, (a_ % 1 * 1023).astype(np.float32), (b_ % 1 * 1023).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); bend = at(N2, u / 190 + .2, v / 190); f = .6 * at(N, u / (70 * stretch) + .03 * bend, v / 70 + .05 * bend) + .4 * at(N, u / (26 * stretch) + .05 * bend + .4, v / 26); m = at(N2, u / 130 + .6, v / 110 + .1); k = np.clip((f * .8 + m * .9 - .25) / 2.2, 0, 1) ** 1.15 * amt * np.clip(D[..., 1] / .10, 0, 1); cs = (D @ S); hi = np.zeros(3); sunT(T, 9., S[1], hi); hi *= 20
        lit = (hi[None, None] * (.9 * .0795775 * (1 - .36) / (1 + .36 - 1.2 * cs) ** 1.5 * 3 + .05)[..., None] + skyu * .32); dd = np.exp(-np.clip(9 / el, 0, 300) / 130)[..., None]; L = L * (1 - k[..., None] * .8 * dd) + lit * k[..., None] * dd
    fade = 1 - np.exp(-(F / (58 / s['haze'] ** .5)) ** 1.25); shut = s.get('shut', 0)
    if shut:  # under a closed sky the far air is lit by the cloud, not by the sun
        el = np.degrees(np.arcsin(np.clip(D[..., 1], -1, 1))); m = (el > 4) & (el < 20); far = (R + L * Q[..., None])[m].mean(0) * 1.06; far = cv2.GaussianBlur(np.tile((R + L * Q[..., None]), (1, 3, 1)), (0, 0), W / 14, sigmaY=W / 60)[:, W:2 * W] * .5 + far * .5; row = far[int((90 - 5) / 180 * H)][None]; L = L * (1 - shut) + row * shut
    R = R * (1 - fade[..., None]) + L * (1 - Q)[..., None] * fade[..., None]; sky = L * Q[..., None] + R; soft = cv2.GaussianBlur(np.concatenate([sky[:, -40:], sky, sky[:, :40]], 1), (0, 0), W / 900, sigmaY=W / 2400)[:, 40:-40]; w = np.clip((9 - np.degrees(np.arcsin(np.clip(D[..., 1:2], -1, 1)))) / 7, 0, 1); sky = sky * (1 - w) + soft * w
    if s.get('bow'):
        ang = np.degrees(np.arccos(np.clip(-(D @ S), -1, 1))); b = lambda c_, w_: np.exp(-((ang - c_) / w_) ** 2); rb = np.stack([b(42.2, .62) + .18 * b(40.2, .7), b(41.5, .6), b(40.8, .7)], -1); sb = np.stack([b(50.4, 1.0), b(51.6, 1.0), b(52.8, 1.1)], -1); base = flux.mean() / np.pi; sky = sky * (1 + .10 * np.clip((42 - ang) / 6, 0, 1) * (ang < 42))[..., None] + (rb * .46 + sb * .11) * base * np.clip((D[..., 1] - .0) / .05, 0, 1)[..., None]
    if s.get('city'):  # a town's own light on the low cloud, and stars in the gaps
        el = D[..., 1]; glow = np.array([.95, .56, .55]) * .020; veil = np.exp(-np.maximum(el, 0) * 7)[..., None]; under = (1 - Q)[..., None]; tex = np.clip(R.mean(-1) / max(np.percentile(R.mean(-1)[Q < .5], 60) if (Q < .5).any() else 1, 1e-9), .3, 2.4)[..., None]; rs = np.random.default_rng(3); st = np.zeros((rows, W), np.float32); n = 2600; ys = np.arccos(rs.uniform(.12, 1, n)) / np.pi * H; xs = rs.uniform(0, W, n); mg = rs.pareto(1.6, n).clip(0, 24) * .006; st[np.minimum(ys.astype(int), rows - 1), xs.astype(int) % W] = mg; st = cv2.GaussianBlur(st, (0, 0), .7)[..., None] * 3
        sky = np.array([.0045, .0062, .0135]) * (1 + .5 * (1 - el[..., None])) + glow * veil * .8 + under * glow * (.45 + 1.2 * veil) * tex + st * Q[..., None] * np.array([.9, .95, 1.1]) * np.clip(el * 3, 0, 1)[..., None]
    white = np.zeros(3); sunT(T, 1.5, max(S[1], .02), white); white = (white / white.mean()) ** -s['wb'] * np.array(s.get('grade', (1, 1, 1))); sky = sky * white
    n = int(round((90 - .5) / 180 * H)); sky[n:] = cv2.GaussianBlur(np.concatenate([sky[n - 1:n]] * 3, 1), (0, 0), W / 400)[:, W:2 * W]
    beam = np.zeros(3); sunT(T, .02, max(S[1], 0.), beam); return finish(name, out, sky.astype(np.float32), W, t0, beam * 20 * white / np.pi)


def finish(name, out, sky, W, t0, beam):
    H = W // 2; rows = len(sky)
    Y, X = np.meshgrid((np.arange(rows) + .5) / H * np.pi, ((np.arange(W) + .5) / W - .5) * 2 * np.pi, indexing='ij'); d = np.stack([np.sin(Y) * np.sin(X), np.cos(Y), -np.sin(Y) * np.cos(X)], -1); dw = np.sin(Y) * (np.pi / H) * (2 * np.pi / W); up = d[..., 1] > 0
    E = (sky * (np.maximum(d[..., 1], 0) * dw)[..., None]).sum((0, 1)) / np.pi; k0 = .6 / max(E.mean(), 1e-9); sky = sky * k0; beam = beam * k0; cap = np.minimum(sky, 14.); E = (cap * (np.maximum(d[..., 1], 0) * dw)[..., None]).sum((0, 1)) / np.pi
    lum = sky.max(-1); small = cv2.resize(cv2.dilate(lum, np.ones((17, 17))), (128, 33), interpolation=cv2.INTER_AREA); k = np.clip(np.log2(np.maximum(cv2.GaussianBlur(small, (0, 0), 1.0, borderType=cv2.BORDER_REPLICATE) * 1.18, .25)) / K, 0, 1); k8 = np.round(k * 255).astype(np.uint8); cv2.imwrite(f'{out}/{name}-k.png', k8)
    u = cv2.resize(k8.astype(np.float32) / 255, (W, rows), interpolation=cv2.INTER_LINEAR); lin = np.clip(sky / np.exp2(u * K)[..., None], 0, 1); s = np.where(lin <= .0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - .055)
    from PIL import Image
    Image.fromarray((s * 255 + np.random.default_rng(1).random(s.shape)).clip(0, 255).astype(np.uint8)).save(f'{out}/{name}.webp', quality=92, method=6)
    floor = E * np.array([.13, .12, .115]); th, ph = np.meshgrid((np.arange(64) + .5) / 64 * np.pi / 2 + np.pi / 2, (np.arange(128) + .5) / 128 * 2 * np.pi, indexing='ij'); g = np.stack([np.sin(th) * np.sin(ph), np.cos(th), -np.sin(th) * np.cos(ph)], -1); gw = np.sin(th) * (np.pi / 128) * (2 * np.pi / 128)
    G = np.concatenate([d[up], g.reshape(-1, 3)]); Lw = np.concatenate([cap[up] * dw[up][:, None], floor * gw.ravel()[:, None]]); x, y, z = G.T; B = np.stack([np.full(len(G), .282095), .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)], 1); A = np.array([np.pi] + [2.094395] * 3 + [.785398] * 5); sh = (B.T @ Lw) * A[:, None] / np.pi
    json.dump(dict(sh=np.round(sh, 4).tolist(), low=LOW, k=K, floor=np.round(floor, 4).tolist(), up=np.round(E, 4).tolist(), sun=np.round(beam, 4).tolist()), open(f'{out}/{name}.json', 'w'))
    print(name, 'sun', beam.round(2), 'max', round(float(sky.max()), 1), 'up', E.round(3), 'KB', os.path.getsize(f'{out}/{name}.webp') // 1024, round(time.time() - t0, 1), 's', flush=True)
    v = sky * .95; v = v / (1 + v) * 1.25; cv2.imwrite(f'{WORK}/pano_{name}.png', cv2.cvtColor((np.clip(v, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8), cv2.COLOR_RGB2BGR)); return sky


if __name__ == '__main__':
    for n in (SKY if sys.argv[1] == 'all' else sys.argv[1].split(',')): make(n, sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 2048)
