"""Alloy wheels, tyres, discs and calipers. Axle along x, outer face towards +x, centred on the axle."""
import numpy as np
from carkit import *


def tyre(r, w, rim, seg=64):
    """Rounded shoulders, a slight bulge, four grooves."""
    h = w / 2; s = r - rim; P = []
    side = [(-h + .010, rim - .004), (-h + .002, rim + s * .10), (-h - .004, rim + s * .34), (-h - .005, rim + s * .55), (-h + .002, rim + s * .78), (-h + .012, rim + s * .91), (-h + .030, rim + s * .985)]
    tread = []
    for c in (-.30, -.10, .10, .30): x = c * w; tread += [(x - .0065, r), (x - .0045, r - .007), (x + .0045, r - .007), (x + .0065, r)]
    P = side + tread + [(-a, b) for a, b in side[::-1]]; v, t = lathe(P, seg); v, t, n = flat(v, t, 42); return v, t, n


def rim(r, w, n=5, kind='bolt', tris=5200, h=.0028):
    """Spokes, hub and lip as one smooth casting; the front face is machined bright."""
    sec = np.pi / n; lip = r + .002; a1 = w / 2 - .006
    face = lambda q: a1 + np.interp(q, [.0, .05, .14, .20, lip], [-.050, -.046, -.030, -.016, -.006]); deep = lambda q: np.interp(q, [0, .06, .15, lip], [.050, .046, .034, .030])
    def f(x, y, z):
        q = np.hypot(y, z); th = np.arctan2(z, y); th = (th + sec) % (2 * sec) - sec; u, v = q * np.cos(th), np.abs(q * np.sin(th))
        def seg(ax, ay, bx, by, wa, wb):
            ex, ey = bx - ax, by - ay; k = np.clip(((u - ax) * ex + (v - ay) * ey) / (ex * ex + ey * ey), 0, 1); return np.hypot(u - ax - ex * k, v - ay - ey * k) - (wa + (wb - wa) * k)
        d = rmin(seg(.03, .0, .115, .011, .021, .0125), seg(.115, .011, lip + .01, .060, .0125, .0100), .010)
        F = face(q); d = rmax(d, np.maximum(x - F, F - deep(q) - x), .005)
        hub = rmax(q - .058, np.maximum(x - (a1 - .034), a1 - .095 - x), .008); ring = rmax(np.maximum(q - lip, lip - .016 - q), np.maximum(x - a1, a1 - .050 - x), .004)
        cap = rmax(q - .030, np.maximum(x - (a1 - .026), a1 - .05 - x), .004)
        for i in range(1): d = rmin(rmin(rmin(d, hub, .012), ring, .010), cap, .004)
        bolt = np.hypot(u - .043, v - .0) - .0065 if n == 5 else 9.; return rmax(d, -np.maximum(bolt, (a1 - .047) - x), .002)
    v, t = mesh(f, ((a1 - .10, a1 + .012), (-lip - .008, lip + .008), (-lip - .008, lip + .008)), h); v, nn = snap(f, v, 2)
    g = nn[:, 0] - .80; v, t, s, par, (nn,) = split(v, t, g, (nn,)); nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    r, _ = slim_parts(v, t, nn, np.where(s, 'rim', 'rimdark').astype(object), tris, .02, .35); return r['rim'][:3], r['rimdark'][:3]


def barrel(r, w, seg=48):
    h = w / 2; P = [(h - .010, r + .002), (h - .030, r - .014), (h - .060, r - .020), (-h + .05, r - .030), (-h + .015, r - .014), (-h + .004, r + .002)]
    v, t = lathe(P, seg); return flat(v, t[:, ::-1], 50)


def disc(r=.19, seg=48):
    P = [(-.050, .060), (-.030, .062), (-.020, .088), (-.002, .090), (-.002, r - .004), (-.006, r), (-.030, r), (-.034, r - .004), (-.034, .09)]
    v, t = lathe(P, seg); v, t, n = flat(v, t[:, ::-1] if False else t, 30); return v, t, n


def caliper(r=.19, at=np.pi * .5, span=.52, tris=700):
    """Sits over the disc. `at` is its angle from straight up towards the back."""
    def f(x, y, z):
        q = np.hypot(y, z); th = np.arctan2(z, y) - at; th = (th + np.pi) % (2 * np.pi) - np.pi; l = np.abs(th) * q - span * q * .5
        o = rmax(rmax(np.maximum(q - (r + .016), .108 - q), l, .012), np.maximum(x - .030, -.062 - x), .010); return rmax(o, -np.maximum(np.abs(x + .018) - .020, q - r - .003), .003)
    b = r + .03; v, t = mesh(f, ((-.075, .045), (-b, b), (-b, b)), .004); v, n = snap(f, v, 2); o, _ = slim(v, t, n, tris, .03, [.3] * 3); v, o, (n,) = compact(v, o, (n,)); v, n = snap(f, v, 2); return v, o, n


def wheel(r=.35, w=.30, rr=.262, rd=.19, tris=5200, seg=64):
    """Returns (spinning parts, still parts)."""
    k, s = Kit(), Kit(); k.add('tyre', *tyre(r, w, rr, seg)); a, b = rim(rr, w, tris=tris)
    k.add('rim', *a); k.add('rimdark', *b)
    k.add('rimdark', *barrel(rr, w)); v, t, n = disc(rd); k.add('disc', v + [w / 2 - .070, 0, 0], t, n); v, t, n = caliper(rd, tris=700 if tris > 2000 else 160); s.add('caliper', v + [w / 2 - .070, 0, 0], t, n); return k, s


if __name__ == '__main__':
    import time; t0 = time.time(); k, s = wheel(w=.325); print(k.tris(), s.tris(), round(time.time() - t0, 1)); k.merge(s); k.merge(k.__class__()); o = Kit(); o.merge(k, (0, .36, 0)); o.save(WORK + '/wheel.npz')
