"""The four bikes, the police bike and whoever rides them: python bikes.py name [detail 0|1] [out] -> <out>.parts
   Parts are kept in groups that move on their own: body, steer (fork and front mudguard), front and rear wheel, rider, head.
   Every shape, name and badge is invented."""
import sys, time, pickle, numpy as np
from carkit import *
from clay import Curve, curve
from heroes import tube, lathed, round_lamp, text, block, pillow, half, fix_line, rot, circ, FONT, mirror as side_mirror
from wheels import *

R, ZF, ZR = .31, -.70, .68                         # the sizes the game's rules and shadows are made for
SHAPES = dict(commuter=dict(seat=.80, lean=.20, bar=.98, barW=.70, tail=.86, peg=(.36, .08), tf=.080, tr=.090), street=dict(seat=.82, lean=.40, bar=.98, barW=.72, tail=.98, peg=(.40, .26), tf=.105, tr=.145),
    classic=dict(seat=.78, lean=.14, bar=1.04, barW=.78, tail=.84, peg=(.36, .02), tf=.095, tr=.120), sport=dict(seat=.84, lean=.90, bar=.90, barW=.60, tail=1.08, peg=(.46, .36), tf=.120, tr=.185))
A = lambda *q: np.array(q, float)


def pod(z, c, w, h, p=2.5, r=.02, bot=None):
    """A shape drawn by its middle line, half width and half height along z. bot: half height below the line, if different."""
    Cc, Wc, Hc = curve(z, c), curve(z, w), curve(z, h); Bc = curve(z, bot) if bot is not None else Hc
    def f(X, Y, Z):
        q = np.clip(Z, z[0], z[-1]); a, b, d = Wc(q), np.where(Y > Cc(q), Hc(q), Bc(q)), Y - Cc(q); a, b = np.maximum(a, .004), np.maximum(b, .004); k = ((np.abs(X) / a) ** p + (np.abs(d) / b) ** p) ** (1 / p); return rmax((k - 1) * np.minimum(a, b), np.maximum(z[0] - Z, Z - z[-1]), r)
    return f
def ball(c, r): c, r = A(*c), np.broadcast_to(A(*np.atleast_1d(r)) if np.ndim(r) else r, 3); return lambda X, Y, Z: (np.sqrt(((X - c[0]) / r[0]) ** 2 + ((Y - c[1]) / r[1]) ** 2 + ((Z - c[2]) / r[2]) ** 2) - 1) * r.min()
def limb(a, b, r0, r1):
    a, b = A(*a), A(*b); d = b - a; l = d @ d
    def f(X, Y, Z): k = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1] + (Z - a[2]) * d[2]) / l, 0, 1); return np.sqrt((X - a[0] - d[0] * k) ** 2 + (Y - a[1] - d[1] * k) ** 2 + (Z - a[2] - d[2] * k) ** 2) - (r0 + (r1 - r0) * k)
    return f
def slab(c, s, r=.01, turn=None):
    c, s = A(*c), A(*s)
    def f(X, Y, Z):
        q = [X - c[0], Y - c[1], Z - c[2]]
        if turn is not None: m = np.asarray(turn).T; q = [m[i, 0] * q[0] + m[i, 1] * q[1] + m[i, 2] * q[2] for i in range(3)]
        return rmax(rmax(np.abs(q[0]) - s[0], np.abs(q[1]) - s[1], r), np.abs(q[2]) - s[2], r)
    return f
def join(k, *f): return lambda X, Y, Z: __import__('functools').reduce(lambda a, b: rmin(a, b, k), [g(X, Y, Z) for g in f])
def cut(f, g, r=.008): return lambda X, Y, Z: rmax(f(X, Y, Z), -g(X, Y, Z), r)


def clay(K, f, box, h, tris, mat='paint', paint=(), half_=True, err=.006, angle=.30):
    """Mesh a shape and colour it. paint: [(function that is above 0 where the colour goes, colour, over)]. half_: build x >= 0 only, closed at x = 0."""
    b = ((-h * 1.43, box[0][1]), *box[1:]) if half_ else box; v, t = mesh(f, b, h); v, n = snap(f, v, 2)
    if half_: v, t, s, _, (n,) = split(v, t, v[:, 0] - 1e-5, (n,)); v, t, (n,) = compact(v, t[s], (n,)); e = v[:, 0] < 2e-5; v[e, 0] = 0; n[e, 0] = 0; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    mm = np.full(len(t), mat, object)
    for g, to, over in paint:
        q = g(v[:, 0], v[:, 1], v[:, 2], n); q = np.where(np.abs(q) < h * .12, 1e-9, q); v, t, s, par, (n,) = split(v, t, q, (n,)); mm = mm[par]; mm[s & np.isin(mm, [over] if isinstance(over, str) else over)] = to
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); r, _ = slim_parts(v, t, n, mm, tris, err if tris > 450 or err > .015 else .06, angle)
    for m, q in r.items(): K.add(m, *q[:3])
    return K


def on(f, x, y, z, axis, start, step, lift=.0): x, y, z = [np.asarray(q, float).ravel() for q in np.broadcast_arrays(x, y, z)]; a, b = [(y, z), (x, z), (x, y)][axis]; p = drop(f, a, b, axis, start, step, 400); g = grad(f, p); return p + lift * g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
def label(K, f, t, size, at, m='chrome', lean=0, side=1, depth=.002, gap=.12):
    """Raised letters wrapped onto the side of a tank or panel (side 1 right, -1 left)."""
    a, b, n = letters(t, FONT, size, depth, gap); q = rot('z', lean); a = a @ q.T; n = n @ q.T; z = at[1] - a[:, 0] * side; y = at[0] + a[:, 1]; u = on(f, np.zeros(len(a)), y, z, 0, side * .5, -side * .004); g = grad(f, u); g /= np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9); ok = ~np.isnan(u).any(1); u[~ok] = [0, at[0], at[1]]; u = u + g * (a[:, 2:3] - a[:, 2].min()) ; w = np.stack([n[:, 2] * side, n[:, 1], -n[:, 0] * side], 1); w = np.where(np.abs(n[:, 2:3]) > .6, g, w); K.add(m, u, b, w)


# ---------- wheels ----------
def cast(r, w, n, tris, h, kind='y', hub=.040):
    """A cast wheel: pairs of slim spokes, both faces the same."""
    sec = np.pi / n; lip = r + .002
    def f(x, y, z):
        q = np.hypot(y, z); th = (np.arctan2(z, y) + sec) % (2 * sec) - sec; u, v = q * np.cos(th), np.abs(q * np.sin(th)); deep = np.interp(q, [0, .05, r * .8, r], [.030, .024, .012, .014])
        if kind == 'y': k = np.clip((u - .03) / (r * .55), 0, 1); o = np.maximum(np.abs(v - .004 * k) - (.0115 - .003 * k), u - r * .62); k = np.clip((u - r * .55) / (r * .46), 0, 1); o = rmin(o, np.maximum(np.abs(v - .006 - .050 * k) - .0078, r * .52 - u), .008)
        elif kind == 'twin': k = np.clip((u - .03) / (r - .03), 0, 1); o = np.abs(v - .016 - .020 * k) - (.0085 - .0015 * k)
        else: o = np.abs(v) - np.interp(u, [.03, r * .5, r], [.016, .0105, .0150])
        o = rmax(np.maximum(o, q - lip + .004), np.abs(x) - deep, .005); return rmin(rmin(o, rmax(q - hub, np.abs(x) - .034, .006), .010), rmax(np.maximum(lip - .010 - q, q - lip), np.abs(x) - w * .42, .004), .008)
    b = lip + .008; v, t = mesh(f, ((-.05 - w * .1, .05 + w * .1), (-b, b), (-b, b)), h); v, n_ = snap(f, v, 2); o = slim_parts(v, t, n_, np.full(len(t), 'rim', object), tris, .02, .35)[0]['rim']; return o[:3]


def bike_wheel(w, style, front, lite=False, face='rim'):
    """Tyre with a round crown, rim, hub, brake disc or drum, sprocket. Returns the spinning parts."""
    k = Kit(); seg = 44 if not lite else 20; rr = R - (.062 if style != 'sport' else .068) - (.0 if front else .004); h = w / 2; s = R - rr; a = np.linspace(0, 1, 6 if not lite else 3); side = [(-h * .60, rr - .004), (-h * .74, rr + .006), (-h * .96, rr + s * .36)]
    arc = [(-h * np.cos(q * np.pi / 2) ** .9, rr + s * .40 + s * .60 * np.sin(q * np.pi / 2)) for q in a]; P = side + arc; gr = [(.0, R)] if lite else [(-.007, R), (-.005, R - .005), (.005, R - .005), (.007, R)]; P = P[:-1] + gr + [(-x, y) for x, y in P[:-1][::-1]]; v, t = lathe(P, seg); k.add('tyre', *flat(v, t, 50))
    if not lite: # cuts across the tread, so that you can see it turn
        for i in range(30):
            for q in (-1, 1): a0 = (i + (.25 if q > 0 else 0)) * 2 * np.pi / 30; p = [[q * (h * x), np.cos(a0 + d) * rad, np.sin(a0 + d) * rad] for x, d, rad in ((.16, .0, R * 1.0004), (.52, .050, R - s * .085), (.78, .075, R - s * .245))]; p = A(*p[0]), A(*p[1]), A(*p[2]); c, e = np.cos(a0), np.sin(a0); k.add('dark', *flat(*sweep(np.array(p), half(.0075, .0018), up=(0, c, e), caps=False), 60))
    if style == 'wire':
        lathed(k, 'chrome', [(-h * .62, rr + .003), (-h * .66, rr - .006), (-h * .30, rr - .012), (-h * .16, rr - .024), (h * .16, rr - .024), (h * .30, rr - .012), (h * .66, rr - .006), (h * .62, rr + .003)][::-1], (0, 0, 0), 'x', seg); n = 32 if not lite else 12
        for i in range(n): q, sd = i * 2 * np.pi / n, 1 if i % 2 else -1; lean = (.20 if (i // 2) % 2 else -.20); k.add('chrome', *flat(*sweep([[sd * .030, np.cos(q - lean) * .042, np.sin(q - lean) * .042], [sd * .003, np.cos(q) * (rr - .022), np.sin(q) * (rr - .022)]], circ(4, .0020 if not lite else .003), caps=False), 70))
        lathed(k, 'steel', [(.046, .0), (.046, .016), (.034, .020), (.034, .050), (.028, .052), (.026, .030), (-.026, .030), (-.028, .052), (-.034, .050), (-.034, .020), (-.046, .016), (-.046, .0)], (0, 0, 0), 'x', 18 if not lite else 8)
    else: v, t, n = cast(rr, w, {'sport': 5, 'y': 5, 'blade': 6}[style], 2600 if not lite else 420, .0042 if not lite else .009, {'sport': 'twin', 'y': 'y', 'blade': 'one'}[style]); k.add(face, v, t, n); lathed(k, 'steel', [(.050, .0), (.050, .014), (.036, .016), (.036, .030)], (0, 0, 0), 'x', 14); lathed(k, 'steel', [(.050, .0), (.050, .014), (.036, .016), (.036, .030)], (0, 0, 0), 'x', 14, -1)
    holes = lambda x, r0, r1: [lathed(k, 'dark', [(.0027, .0), (.0027, .0046)], (x, np.cos(q) * r, np.sin(q) * r), 'x', 6, d) for d in (-1, 1) for i, r in enumerate((r0 + (r1 - r0) * .28, r0 + (r1 - r0) * .72)) for q in np.arange(14) * 2 * np.pi / 14 + i * .22] if not lite else None
    disc_ = lambda x, r0, r1: (holes(x, r0, r1), lathed(k, 'disc', [(.0022, r0), (.0022, r1 - .001), (.0012, r1), (-.0012, r1), (-.0022, r1 - .001), (-.0022, r0)], (x, 0, 0), 'x', seg), lathed(k, 'rimdark', [(.004, .030), (.004, r0 - .012), (.0025, r0 + .004)], (x, 0, 0), 'x', 20 if not lite else 10), lathed(k, 'rimdark', [(.004, .030), (.004, r0 - .012), (.0025, r0 + .004)], (x, 0, 0), 'x', 20 if not lite else 10, -1))
    if style == 'sport' and front: disc_(.062, .100, .145); disc_(-.062, .100, .145)
    elif style == 'blade': lathed(k, 'steel', [(.058, .0), (.058, .030), (.052, .060), (.046, .066), (.020, .068)], (0, 0, 0), 'x', 24 if not lite else 10)
    else: disc_(.058, .085 if front else .080, .130 if front else .110)
    if not front: lathed(k, 'steel', [(-.0035, .050), (-.0035, .088), (-.002, .094), (.002, .094), (.0035, .088), (.0035, .050)], (-.064, 0, 0), 'x', 36 if not lite else 14)
    return k


# ---------- pieces that several bikes share ----------
def guard(K, m, zc, r, a0, a1, w, deep=.35, n=18, thick=.003):
    """A mudguard: a curved sheet round the wheel, from angle a0 to a1 (0 is straight up, positive to the back)."""
    a = np.linspace(a0, a1, n); u = np.linspace(-1, 1, 9); sec = np.stack([u * w / 2, -deep * w * .5 * np.abs(u) ** 2.6], 1); rings = [np.array([[x, R + np.cos(q) * (r + y), zc + np.sin(q) * (r + y)] for x, y in np.concatenate([sec, sec[::-1] - [0, thick]])]) for q in a]; v, t = loft(rings); K.add(m, *flat(v, fix_out(v - v.mean(0), t), 50))


def spring(K, a, b, lite, m='spring', r=.030, turns=7, body='chrome'):
    a, b = A(*a), A(*b); d = b - a; l = np.linalg.norm(d); d /= l; u = np.cross(d, [1, 0, 0]); u /= np.linalg.norm(u); w = np.cross(d, u); K.add(body, *tube([a, a + d * l * .45], .019, 8 if not lite else 5)); K.add('steel', *tube([a + d * l * .4, b], .010, 6)); K.add('trim', *tube([a - d * .018, a + d * .018], .022, 8 if not lite else 5)); K.add('trim', *tube([b - d * .018, b + d * .018], .022, 8 if not lite else 5))
    if lite: K.add(m, *tube([a + d * l * .18, a + d * l * .88], r * .85, 7)); return
    q = np.linspace(0, turns * 2 * np.pi, turns * 12 + 1); p = a + d * (l * (.16 + .72 * q / q[-1]))[:, None] + r * (np.cos(q)[:, None] * u + np.sin(q)[:, None] * w); K.add(m, *flat(*sweep(p, circ(5, .0050), up=d, caps=False), 70))


def engine(K, lite, tilt=-.14, m='alu', fin='alu', cover='alu', y0=.43, zc=-.10, w=.085, fins=9, tall=.20, head='alu'):
    """One cylinder with cooling fins on a crankcase with round covers."""
    h = .0075 if not lite else .014; cc = join(.022, lambda X, Y, Z: rmax(np.hypot(Y - .300, Z - .070) - .112, np.abs(X) - .112, .014), lambda X, Y, Z: rmax(np.hypot(Y - .315, Z + .085) - .092, np.abs(X) - .118, .014), slab((0, .345, .02), (.095, .085, .130), .03), slab((0, .395, .11), (.085, .055, .075), .025)); clay(K, cc, ((-.15, .15), (.16, .48), (-.20, .22)), h, 1500 if not lite else 260, m, half_=False)
    for s in (1, -1):
        for z, y, r in ((.070, .300, .088), (-.085, .315, .066)): lathed(K, cover, [(.020, .0), (.020, r * .55), (.014, r * .86), (.004, r), (-.01, r * 1.01)], (s * .114, y, z), 'x', 26 if not lite else 10, s)
        if not lite:
            for z, y, r in ((.070, .300, .096), (-.085, .315, .074)):
                for q in np.linspace(.3, 2 * np.pi + .3, 7, endpoint=False): lathed(K, 'steel', [(.006, .0), (.006, .0045), (.0, .0050)], (s * .1155, y + np.cos(q) * r, z + np.sin(q) * r), 'x', 6, s)
    M = rot('x', tilt); at = A(0, y0, zc); put = lambda a, b, n, yy: (a @ M.T + at + M @ A(0, yy, 0), b, n @ M.T)
    K.add(m, *put(*pillow(-w * .82, w * .82, -.01, tall + .01, -w * .82, w * .82, .02), 0))
    for i in range(fins if not lite else 5): y = tall * (i + .5) / (fins if not lite else 5); g = 1 - .10 * (i == 0); q = round_rect(2 * w * g, 2.06 * w * g, .020, 3); r = [np.stack([q[:, 0], np.full(len(q), d), q[:, 1]], 1) for d in (-.0032, .0032)]; a, b = loft(r); K.add(fin, *put(*flat(a, fix_out(a - a.mean(0), b), 40), y))
    K.add(head, *put(*pillow(-w * .95, w * .95, 0, .055, -w * .98, w * .98, .024), tall + .004)); K.add(cover, *put(*pillow(-w * .62, w * .62, 0, .034, -w * .78, w * .78, .018), tall + .056))
    if not lite:
        for x in (-1, 1):
            for z in (-1, 1): a, b, n = tube([[x * w * .72, tall + .05, z * w * .74], [x * w * .72, tall + .068, z * w * .74]], .0065, 6); K.add('steel', *put(a, b, n, 0))
        a, b, n = tube([[w * .95, tall + .012, 0], [w * 1.25, tall + .020, -.01], [w * 1.35, tall + .055, .01]], .007, 6); K.add('rubber', *put(a, b, n, 0)); K.add('rubber', *tube([at + M @ A(w * 1.35, tall + .055, .01), at + M @ A(w * 1.1, tall + .16, .04), A(.03, .80, -.02)], .0035, 5))
    K.add('trim', *tube([at + M @ A(0, tall * .80, w * .9), at + M @ A(0, tall * .84, w * 1.5), A(0, y0 + tall * .88, zc + .25)], [.024, .026, .034], 9 if not lite else 6)); return lambda *q: at + M @ A(*q)


def chain(K, lite, guard_='trim', full=True):
    """Chain run on the left, with its cover."""
    x = -.0640; f, r = A(.300, .100), A(R, ZR); K.add('steel', *tube([[x, f[0] + .042, f[1]], [x, r[0] + .093, r[1] - .01]], .0055, 4)); K.add('steel', *tube([[x, f[0] - .042, f[1]], [x, r[0] - .093, r[1] - .01]], .0055, 4))
    if full: K.add(guard_, *(lambda a, b: flat(a, fix_out(a - a.mean(0), b), 40))(*loft([np.stack([np.full(6, q), A(.255, .360, .408, .418, .300, .225), A(.13, .10, .60, .78, .80, .60)], 1) for q in (x - .016, x + .014)])))
    else: K.add(guard_, *(lambda a, b: flat(a, fix_out(a - a.mean(0), b), 40))(*loft([np.stack([np.full(4, q), A(.355, .350, .405, .425), A(.16, .22, .66, .60)], 1) for q in (x - .014, x + .012)])))


def plate(K, y, z, tip=.22, w=.200, h=.100):
    c, s = np.cos(tip), np.sin(tip); f = lambda x, v, d: [x, y + v * c + d * s, z - v * s * 1 + d * c]; a = A(f(-w / 2, -h / 2, .002), f(w / 2, -h / 2, .002), f(w / 2, h / 2, .002), f(-w / 2, h / 2, .002)); K.add('plate', a, [[0, 1, 2], [0, 2, 3]], [[0, s, c]] * 4, [[0, 0], [1, 0], [1, 1], [0, 1]]); m = rot('x', -tip); a, b, n = block(-w / 2 - .006, w / 2 + .006, -h / 2 - .006, h / 2 + .006, -.006, .0005, .008); K.add('trim', a @ m.T + [0, y, z], b, n @ m.T)


def blinker(K, at, d, s, lite):
    """An indicator on a stalk. d: -1 front, 1 back."""
    a = A(*at); K.add('rubber', *tube([a, a + [s * .05, .0, .0]], .007, 5)); c = a + [s * .072, 0, 0]; lathed(K, 'trim', [(-.030, .0), (-.022, .014), (-.006, .023), (.0, .0245)], c, 'z', 12 if not lite else 7, d); lathed(K, 'amber', [(.014, .0), (.012, .011), (.005, .020), (.0, .0235)], c, 'z', 12 if not lite else 7, d)


def bars(K, K2, s, lite, rise=.0, back=-.33, m='chrome', clip=False, grip='rubber'):
    """Handlebar with grips, levers, switches and mirrors. K is mirrored, K2 is not."""
    by, bw = s['bar'], s['barW'] / 2; n = 8 if not lite else 5; end = A(bw + .03, by, back)
    if clip: K.add('trim', *tube([[.088, by + .005, -.455], [.13, by + .010, -.450], [bw - .10, by + .004, back - .030], end], .0125, n))
    else: K.add(m, *tube(spline([[0, by - .012, -.440], [.06, by - .010, -.440], [.14, by + .030 + rise, -.425], [bw - .12, by + .006, back - .030], end], 14 if not lite else 7), .0115, n))
    d = A(.13, -.004, .030); d /= np.linalg.norm(d); ends = [end - d * .135, end - d * .128, end - d * .004, end + d * .006]; K.add(grip, *tube(ends, [.0150, .0185, .0180, .0195], n + 2)); K.add('steel', *tube([end + d * .004, end + d * .020], .0135, n))
    if not lite:
        for i in range(6): q = end - d * (.018 + i * .018); K.add(grip, *tube([q - d * .0035, q + d * .0035], .0200, 8))
    K.add('trim', *tube([end - d * .185, end - d * .140], .0215, n)); K.add('trim', *pillow(end[0] - .215, end[0] - .165, by + .006, by + .034, back - .075, back - .030, .010)) if not lite else None
    K.add('steel', *tube(spline([end - d * .150 + [0, .002, -.022], end - d * .11 + [0, -.002, -.052], end - d * .05 + [0, -.008, -.066], end + d * .005 + [0, -.014, -.064]], 7 if not lite else 4), [.0060] * 3 + [.0050] * (3 if not lite else 0) + [.0075], 5) if not lite else tube([end - d * .15 + [0, 0, -.02], end - d * .08 + [0, -.006, -.060], end + [0, -.014, -.064]], .006, 4))
    if not clip: c = end - d * .17; top = A(bw + .035, by + .215, back - .075); K.add('trim', *tube(spline([c, c + [.012, .09, -.03], top + [-.012, -.05, -.01], top], 6 if not lite else 3), .0055, 5)); side_mirror(K, tuple(top + [.018, .022, .004]), (.072, .050, .032) if m != 'chrome' else (.055, .055, .026), 'trim' if m != 'chrome' else 'chrome', None, 170 if not lite else 60)
    for p in (([.03, by - .03, -.44], [.10, by + .06, -.50], [.085, by - .18, -.56], [.05, .62, -.44]), ([.0, by - .05, -.45], [.16, by + .05, -.49], [.20, by + .045, -.43], end - d * .16)): K.add('rubber', *tube(spline(p, 9), .0038, 4)) if not lite else None


def clock(K, at, r, lite, ring='chrome', tip=.62):
    """A round instrument with a dark face, a needle and a lit rim."""
    m = rot('x', -(np.pi / 2 - tip)); seg = 22 if not lite else 9; P = lambda a, b, n: (a @ m.T + A(*at), b, n @ m.T); k = Kit(); lathed(k, 'trim', [(-.045, .0), (-.040, r * .6), (-.012, r), (.004, r)], (0, 0, 0), 'z', seg, 1); lathed(k, ring, [(.003, r * .98), (.007, r * .96), (.007, r * .86), (.002, r * .84)], (0, 0, 0), 'z', seg, 1); lathed(k, 'dial', [(.001, .0), (.001, r * .85)], (0, 0, 0), 'z', seg, 1)
    if not lite: k.add('caliper', *block(-.0014, .0014, .0, r * .70, .0020, .0032, .001)); [k.add('white', *block(np.sin(q) * r * .74 - .0012, np.sin(q) * r * .74 + .0012, np.cos(q) * r * .74 - .003, np.cos(q) * r * .74 + .003, .0012, .0018, .0005, 1)) for q in np.linspace(-2.3, 2.3, 9)]
    for q in k.m: a, b, n, _ = k.one(q); K.add(q, *P(a, b, n))


def fork(S, s, lite, upside=False, slider='alu', gaiter=False):
    """Both legs, the clamps and the front axle; they steer with the wheel."""
    n = 10 if not lite else 6; lo, hi = A(0, R, ZF), A(0, s['bar'] - .015, -.455); d = hi - lo; at = lambda q, x: lo + d * q + [x, 0, 0]
    for x in (-.088, .088):
        if upside: S.add('gold', *tube([at(.42, x), at(1.0, x)], .0265, n)); S.add('chrome', *tube([at(.06, x), at(.44, x)], .0205, n)); S.add('alu', *tube([at(-.03, x), at(.10, x)], [.024, .027], n))
        else: S.add('chrome', *tube([at(.40, x), at(1.0, x)], .0170, n)); S.add(slider, *tube([at(-.03, x), at(.02, x), at(.47, x), at(.49, x)], [.020, .0255, .0255, .0225], n)); S.add('rubber', *tube([at(.47, x), at(.505, x)], .0215, n)) if not gaiter else [S.add('rubber', *tube([at(q, x), at(q + .022, x), at(q + .044, x)], [.0195, .0265, .0195], n)) for q in np.arange(.48, .78 if not lite else .5, .044)]
    for q, h in ((.80, .016), (.965, .014)): c = at(q, 0); S.add('trim', *block(-.115, .115, c[1] - h, c[1] + h, c[2] - .035, c[2] + .032, .012))
    S.add('steel', *tube([at(0, -.105), at(0, .105)], .0095, 6)); return at


# ---------- the rider ----------
def bend(a, b, la, lb, pole):
    """Where the elbow or knee goes."""
    a, b, pole = A(*a), A(*b), A(*pole); d = b - a; l = min(np.linalg.norm(d), (la + lb) * .999); d /= np.linalg.norm(d); x = (la * la - lb * lb + l * l) / (2 * l); y = np.sqrt(max(la * la - x * x, 0)); p = pole - d * (pole @ d); p /= np.linalg.norm(p); return a + d * x + p * y
def rider(G, H, s, lite, tie=False):
    """A person in a riding jacket, jeans, boots, gloves and a full helmet, hands on the bars and feet on the pegs."""
    L = s['lean']; hip = A(0, s['seat'] + .095, .235); bw = s['barW'] / 2; ch = hip + A(0, .47 * np.cos(L), -.47 * np.sin(L) - .01); nk = ch + A(0, .085 * np.cos(L * .9), -.085 * np.sin(L * .9)); mid = (hip + ch) / 2 + A(0, .0, .030 + .035 * L); h = .0085 if not lite else .016; J = np.maximum
    sh = [ch + A(x * .190, .018 * np.cos(L), -.012 - .02 * L) for x in (-1, 1)]; hd = [A(x * (bw - .035), s['bar'] + .012, -.348 if s['barW'] > .62 else -.342) for x in (-1, 1)]; el = [bend(a, b, .295, .285, (x * .95, -.55, .25)) for a, b, x in zip(sh, hd, (-1, 1))]; kn = [A(x * .225, s['seat'] - .035, -.165) for x in (-1, 1)]; ft = [A(x * .190, s['peg'][0] + .085, s['peg'][1] + .030) for x in (-1, 1)]
    up = (nk - hip) / np.linalg.norm(nk - hip); fw = np.cross([1, 0, 0], up)                          # fw points to the chest's back side or front
    def torso(X, Y, Z):
        k = np.clip(((Y - hip[1]) * (ch[1] - hip[1]) + (Z - hip[2]) * (ch[2] - hip[2])) / ((ch[1] - hip[1]) ** 2 + (ch[2] - hip[2]) ** 2), -.16, 1.12); cy = hip[1] + (ch[1] - hip[1]) * k; cz = hip[2] + (ch[2] - hip[2]) * k + (.035 + .035 * L) * 4 * np.clip(k, 0, 1) * (1 - np.clip(k, 0, 1)); wd = np.interp(k, [-.16, .0, .25, .55, .85, 1.0, 1.12], [.172, .170, .164, .182, .202, .186, .104]); dp = np.interp(k, [-.16, 0, .3, .65, .9, 1.12], [.132, .124, .112, .122, .116, .080]); dy, dz = Y - cy, Z - cz
        return (((np.abs(X) / wd) ** 2.5 + (np.sqrt(dy * dy + dz * dz) / dp) ** 2.5) ** .4 - 1) * dp
    def folds(X, Y, Z):
        o = 0 * X
        for a, b in zip(el, hd): q = np.sqrt((X - a[0]) ** 2 + (Y - a[1]) ** 2 + (Z - a[2]) ** 2); o = o + .0042 * np.exp(-(q / .085) ** 2) * np.sin(q * 190)
        k = (Y - hip[1]) * up[1] + (Z - hip[2]) * up[2]; return o + .0036 * np.exp(-((k - .03) / .075) ** 2) * np.sin(k * 170 + 2.2 * np.sin(X * 17)) + .0022 * np.sin(Y * 61 + X * 38) * np.sin(Z * 47 - X * 29)
    arm = lambda i: join(.030, limb(sh[i], el[i], .066, .054), limb(el[i], hd[i] + (el[i] - hd[i]) * .22, .053, .040))
    def jacket(X, Y, Z): o = torso(X, Y, Z); o = rmin(o, rmin(arm(0)(X, Y, Z), arm(1)(X, Y, Z), .0001), .050); o = rmin(o, limb(ch, nk, .078, .060)(X, Y, Z), .03); low = (Y - hip[1]) * up[1] + (Z - hip[2]) * up[2]; return rmax(o + (folds(X, Y, Z) if not lite else 0), -.085 - low + .02 * np.cos(X * 9), .010)
    lo = np.min([*sh, *hd, *el, hip, nk], 0) - .10; hi = np.max([*sh, *hd, *el, hip, nk], 0) + .15; box = tuple(zip(lo, hi)); AX = lambda p: (p[:, 1] - hip[1]) * up[1] + (p[:, 2] - hip[2]) * up[2]
    def sleeve(x, y, z, a, b): d = b - a; return ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d @ d)
    TH = lambda x, y, z: (y - hip[1]) * up[1] + (z - hip[2]) * up[2]; near = lambda x, y, z: np.minimum(*[np.sqrt((x - q[0]) ** 2 + (y - q[1]) ** 2 + (z - q[2]) ** 2) for q in sh])
    bands = [(lambda x, y, z, n: np.minimum(TH(x, y, z) - .335, np.minimum(.420 - TH(x, y, z), .30 - np.abs(x))), 'band', 'jacket'), (lambda x, y, z, n: np.minimum(TH(x, y, z) - .315, .325 - TH(x, y, z)), 'reflect', 'jacket'), (lambda x, y, z, n: np.minimum(.105 + .05 * np.clip(TH(x, y, z) / .4, 0, 1) - np.abs(x), np.minimum(.300 - TH(x, y, z), .02 + n[:, 2] * up[1] - n[:, 1] * up[2])), 'jacket2', 'jacket')]
    for i in (0, 1): a, b = sh[i], el[i]; bands += [(lambda x, y, z, n, a=a, b=b, i=i: np.minimum(.085 - np.abs(sleeve(x, y, z, a, b) - .62), .11 - np.sqrt((x - (a + b)[0] / 2) ** 2 + (y - (a + b)[1] / 2) ** 2 + (z - (a + b)[2] / 2) ** 2) + .09), 'band', 'jacket'), (lambda x, y, z, n, q=el[i]: .062 - np.sqrt((x - q[0]) ** 2 + (y - q[1]) ** 2 + (z - q[2]) ** 2) + .02, 'jacket2', ['jacket', 'band'])]
    clay(G, jacket, box, h, 4200 if not lite else 900, 'jacket', bands if not lite else bands[:1] + bands[3:4] + bands[5:6], half_=False, err=.004 if not lite else .02, angle=.4)
    if not lite: # the name across the shoulders, and a zip
        a, b, n = letters('RAFTAAR', FONT, .078, .002, .35); q = TH; u0 = .245; y = hip[1] + up[1] * (u0 + a[:, 1]); z = hip[2] + up[2] * (u0 + a[:, 1]); out = A(0, -up[2], up[1]); p0 = np.stack([a[:, 0], y, z], 1); t_ = np.full(len(a), .30)
        for _ in range(60): p = p0 + out * t_[:, None]; t_ -= np.clip(jacket(p[:, 0], p[:, 1], p[:, 2]), -.01, .02)
        p = p0 + out * (t_ + .0006 + (a[:, 2] - a[:, 2].min()) * .6)[:, None]; G.add('reflect', p, b, np.tile(out, (len(p), 1)))
    def jeans(X, Y, Z):
        o = (((np.abs(X) / .178) ** 2.4 + (np.sqrt(((Y - hip[1] + .005) / .118) ** 2 + ((Z - hip[2] - .018) / .158) ** 2)) ** 2.4) ** (1 / 2.4) - 1) * .118
        for i, x in ((0, -1), (1, 1)): o = rmin(o, join(.030, limb(hip + A(x * .088, -.012, -.01), kn[i], .094, .070), limb(kn[i], ft[i] + A(0, .07, .006), .068, .056))(X, Y, Z), .035); q = np.sqrt((X - kn[i][0]) ** 2 + (Y - kn[i][1]) ** 2 + (Z - kn[i][2]) ** 2); o = o + (.0038 * np.exp(-(q / .10) ** 2) * np.sin(q * 150) if not lite else 0)
        return o
    lo = np.min([*kn, *ft, hip], 0) - .12; hi = np.max([*kn, *ft, hip], 0) + .20; clay(G, jeans, ((lo[0], hi[0]), (lo[1], hip[1] + .10), (lo[2], hi[2])), h, 2600 if not lite else 560, 'denim', [], half_=False, err=.005 if not lite else .02, angle=.4)
    for i, x in ((0, -1), (1, 1)):
        a = ft[i]; boot = join(.028, limb(a + A(0, .135, .012), a + A(0, .0, .010), .061, .052), limb(a + A(0, -.030, .030), a + A(x * .012, -.040, -.135), .045, .040)); sole = lambda X, Y, Z, a=a: np.abs(Y - (a[1] - .078)) - .010; F = lambda X, Y, Z, a=a, boot=boot: rmax(boot(X, Y, Z), a[1] - .088 - Y, .008)
        clay(G, F, ((a[0] - .09, a[0] + .09), (a[1] - .11, a[1] + .21), (a[2] - .21, a[2] + .11)), h * .9, 520 if not lite else 110, 'boot', [(lambda x_, y_, z_, n, a=a: a[1] - .066 - y_, 'rubber', 'boot')], half_=False, err=.01)
        g = hd[i]; w = el[i] - g; w /= np.linalg.norm(w); fist = join(.018, slab(g + A(0, .006, -.004), (.046, .030, .034), .022), limb(g + w * .035, g + w * .115, .037, .046), limb(g + A(-x * .046, -.006, -.004), g + A(-x * .050, -.012, -.050), .014, .012)); clay(G, fist, tuple(zip(g - .11, g + .14)), h * .75, 420 if not lite else 80, 'glove', [], half_=False, err=.01)
        if not lite:
            for j in range(4): q = g + A((j - 1.5) * .0215, .0, 0); G.add('glove', *tube([q + A(0, .030, .002), q + A(0, .020, -.038), q + A(0, -.012, -.044), q + A(0, -.026, -.014)], .0112, 6))
    # the helmet has its own group, so that the head can turn
    hz, hy = nk[2] - .035 - .05 * L, nk[1] + .150; H.at = A(0, hy, hz); G.add('trim', *tube([nk - up * .03, A(0, hy - .07, hz + .02)], [.064, .060], 12 if not lite else 7)); helmet(H, lite)


def helmet(H, lite):
    def shell(X, Y, Z): d = ((np.abs(X) / .131) ** 2.35 + (np.abs(Y - .012) / .145) ** 2.35 + (np.abs(Z - .006) / .160) ** 2.35) ** (1 / 2.35) - 1; o = d * .131; chin = rmax(ball((0, -.085, -.060), (.112, .070, .128))(X, Y, Z), -.132 - Y, .02); o = rmin(rmax(o, -.118 - Y + .10 * Z, .020), chin, .030); return o
    def view(x, y, z): return np.minimum(np.minimum(.060 + .018 * np.clip(-z / .15, 0, 1) - np.abs(y - .002 - .02 * np.clip(z / .1 + 1, 0, 1)), .050 - z), .05)
    def solid(X, Y, Z): o = shell(X, Y, Z); return o + .0042 * smooth((view(X, Y, Z) + .002) / .004)
    vent = lambda x, y, z, n: np.minimum(.030 - np.abs(x), np.minimum(y - .120, np.minimum(.055 + z, .010 - z * 0 - np.abs((z + .025) % .030 - .015)))); stripe = lambda x, y, z, n: np.minimum(.030 - np.abs(np.abs(x) - .052), y - .030)
    clay(H, solid, ((-.16, .16), (-.16, .18), (-.20, .19)), .0062 if not lite else .012, 2400 if not lite else 420, 'helmet', [(stripe, 'band', 'helmet')] + ([(vent, 'dark', ['helmet', 'band'])] if not lite else []) + [(lambda x, y, z, n: view(x, y, z), 'visor', ['helmet', 'band', 'dark']), (lambda x, y, z, n: np.minimum(-.094 - y, .03 - z), 'trim', 'helmet')], err=.004 if not lite else .02); H.mirror()
    for s in (-1, 1): lathed(H, 'trim', [(.008, .0), (.007, .018), (.0, .024), (-.01, .025)], (s * .131, .004, .038), 'x', 16 if not lite else 7, s)


# ---------- bodywork ----------
def frame(K, s, lite, mono=False, arm='trim'):
    """Tubes from the steering head to the rear axle, swing arm, springs, pegs and the stand. K is mirrored."""
    n = 8 if not lite else 5; T = lambda p, r, m='trim': K.add(m, *tube(p, r, n)); se = s['seat']
    T(spline([[.0, .955, -.465], [.0, .80, -.36], [.022, .56, -.265], [.060, .300, -.235], [.075, .225, -.14], [.085, .215, .10], [.085, .26, .20]], 16 if not lite else 7), .0165); T(spline([[.0, .93, -.46], [.030, .865, -.30], [.060, .78, -.05], [.085, se - .075, .15], [.090, se - .06, .42], [.075, s['tail'] - .12, .74]], 14 if not lite else 6), .0140); T([[.085, .27, .18], [.092, .48, .22], [.090, se - .08, .26]], .0140); T([[.088, .46, .24], [.090, .60, .36], [.080, se - .06, .50]], .0095)
    w = .030 if arm == 'alu' else .020; r = [A([x0 - .011, y - w, z], [x0 + .011, y - w, z], [x0 + .011, y + w, z], [x0 - .011, y + w, z]) for x0, y, z in ((.082, .405, .150), (.092, .385, .30), (.098, .335, .56), (.098, .312, .72))]; a, b = loft(r); K.add(arm, *flat(a, fix_out(a - a.mean(0), b), 40)); K.add('steel', *tube([[.060, R, ZR], [.118, R, ZR]], .0110, 6))
    if not mono: spring(K, [.128, se - .075, .45], [.128, .352, .645], lite)
    y, z = s['peg']; K.add('steel', *tube([[.085, y - .03, z + .02], [.120, y - .022, z + .01]], .0085, 6)); K.add('rubber', *tube([[.120, y - .020, z], [.245, y - .020, z]], .0135, n)); K.add('rubber', *tube([[.110, y + .10, z + .32], [.215, y + .105, z + .32]], .0120, n)); K.add('trim', *tube([[.085, .50, .30], [.108, y + .10, z + .32]], .0085, 5))


def pipes(K2, lite, kind):
    """Header from the front of the cylinder, down and back on the right."""
    n = 11 if not lite else 6; k = 20 if not lite else 9; H = [[.030, .560, -.205], [.040, .545, -.270], [.070, .440, -.300], [.095, .300, -.270], [.110, .215, -.16], [.125, .205, .04]]
    if kind == 'sport': K2.add('blued', *tube(spline([*H, [.140, .235, .17]], k), .0210, n)); p = spline([[.140, .235, .17], [.165, .33, .34], [.190, .415, .52], [.205, .470, .70], [.215, .512, .84]], k); r = np.interp(np.linspace(0, 1, k), [0, .22, .36, .95, 1], [.021, .024, .052, .056, .050]); K2.add('steel', *tube(p, r, n + 3)); d = p[-1] - p[-3]; d /= np.linalg.norm(d); e = p[-1]; K2.add('carbon', *tube([e - d * .07, e - d * .065, e + d * .012, e + d * .016], [.0560, .0590, .0570, .046], n + 3)); K2.add('dark', *tube([e + d * .010, e + d * .0175], .030, n)); K2.add('trim', *tube([[.20, .55, .62], [.205, .62, .56], [.15, .74, .52]], .009, 5))
    elif kind == 'street': K2.add('blued', *tube(spline([*H, [.135, .23, .15]], k), .0200, n)); p = spline([[.135, .23, .15], [.150, .275, .24], [.168, .325, .38], [.180, .385, .56]], k); r = np.interp(np.linspace(0, 1, k), [0, .18, .35, .94, 1], [.020, .024, .058, .060, .050]); K2.add('rimdark', *tube(p, r, n + 3)); d = p[-1] - p[-3]; d /= np.linalg.norm(d); e = p[-1]; K2.add('chrome', *tube([e - d * .01, e + d * .02], .026, n)); K2.add('dark', *tube([e + d * .015, e + d * .021], .021, n))
    else:
        g = kind == 'classic'; K2.add('chrome', *tube(spline([*H, [.145, .225, .16]], k), .0200 if not g else .0230, n)); e = .99 if g else .90; p = spline([[.145, .225, .16], [.165, .255, .30], [.178, .292, .55], [.184, .325 if g else .335, e]], k); q = np.linspace(0, 1, k); r = np.interp(q, [0, .10, .30, .62, .94, 1], [.022, .026, .050, .051, .037, .031]) if g else np.interp(q, [0, .12, .26, .95, 1], [.020, .024, .044, .046, .038]); K2.add('chrome', *tube(p, r, n + 3)); d = p[-1] - p[-3]; d /= np.linalg.norm(d); K2.add('dark', *tube([p[-1] - d * .002, p[-1] + d * .0035], .024, n))


def side_pod(x0, pts, z, y, th=.010, bulge=.02, lean=0., r=.006):
    """A curved panel standing at x0, cut to an outline of (z, y) points."""
    P = outline(pts); return lambda X, Y, Z: rmax(np.abs(np.abs(X) - x0 + bulge * (((Y - y) / .22) ** 2 + ((Z - z) / .35) ** 2) + lean * (Y - y)) - th, -poly_dist(Z, Y, P), r)


def commuter(lite):
    s = SHAPES['commuter']; K, K2, S = Kit(), Kit(), Kit(); L = lite; n = 8 if not L else 5; frame(K, s, L); engine(K2, L, -.16, w=.074, fins=8, tall=.175); pipes(K2, L, 'commuter'); chain(K2, L); fork(S, s, L); bars(K, K2, s, L)
    tank = pod([-.47, -.40, -.27, -.12, .02, .07], [.880, .890, .898, .884, .850, .835], [.050, .110, .140, .132, .088, .060], [.045, .085, .100, .095, .066, .045], 2.6, .03, [.03, .050, .060, .060, .045, .03])
    st = lambda x, y, z, n: np.minimum(np.minimum(.014 - np.abs(y - .895 - .10 * (z + .26) - .9 * (z + .26) ** 2), .20 - np.abs(z + .22)), x - .07); s2 = lambda x, y, z, n: np.minimum(np.minimum(.0045 - np.abs(y - .868 - .10 * (z + .26) - .9 * (z + .26) ** 2), .19 - np.abs(z + .22)), x - .07)
    clay(K, tank, ((-.2, .2), (.80, 1.02), (-.50, .10)), .0065 if not L else .014, 1500 if not L else 300, 'paint', [(st, 'paint2', 'paint'), (s2, 'paint2', 'paint')]); lathed(K2, 'chrome', [(.012, .0), (.010, .026), (.0, .031), (-.02, .032)], on(tank, 0, 0, -.27, 1, 1.05, -.004)[0], 'y', 18 if not L else 8)
    seat = pod([-.03, .06, .26, .46, .66, .74], [.800, .805, .800, .822, .838, .836], [.075, .120, .132, .128, .112, .07], [.028, .044, .046, .046, .042, .02], 3.2, .03); clay(K, seat, ((-.2, .2), (.74, .90), (-.05, .78)), .0075 if not L else .015, 900 if not L else 180, 'seat', [(lambda x, y, z, n: np.minimum(.0035 - np.abs(x - .098), y - .80), 'trim', 'seat')] if not L else [])
    side = join(.02, side_pod(.112, [[.02, .745, .03], [.34, .745, .04], [.30, .58, .05], [.10, .54, .05]], .18, .66, .012, .02)); clay(K, side, ((-.2, .2), (.50, .78), (-.02, .38)), .0065 if not L else .014, 460 if not L else 100, 'paint', [(lambda x, y, z, n: .012 - np.abs(y - .70 + .25 * (z - .18)), 'paint2', 'paint')])
    tail = pod([.38, .55, .76, .90, .95], [.742, .760, .792, .812, .818], [.100, .104, .088, .062, .035], [.042, .046, .044, .036, .022], 2.8, .012); clay(K, tail, ((-.2, .2), (.68, .88), (.36, .97)), .0065 if not L else .014, 620 if not L else 130, 'paint', [(lambda x, y, z, n: np.minimum(z - .905, .05), 'tail', 'paint'), (lambda x, y, z, n: np.minimum(.010 - np.abs(y - .785 - .11 * (z - .6)), .90 - z), 'paint2', 'paint')])
    K.add('chrome', *tube(spline([[.118, .800, .44], [.150, .860, .54], [.145, .885, .74], [.110, .892, .90], [.0, .895, .935]], 14 if not L else 7), .0095, n)) # grab rail
    cowl = cut(pod([-.735, -.70, -.62, -.53, -.49], [.905, .910, .930, .960, .965], [.085, .115, .125, .115, .09], [.070, .095, .110, .095, .07], 2.6, .02), lambda X, Y, Z: rmax(np.hypot(X, Y - .905) - .078, Z + .672, .004), .005); clay(K, cowl, ((-.2, .2), (.78, 1.08), (-.76, -.46)), .0065 if not L else .014, 900 if not L else 170, 'paint', [(lambda x, y, z, n: np.minimum(y - .985, -.55 - z), 'visor', 'paint'), (lambda x, y, z, n: z + .508, 'trim', ['paint', 'visor'])]); round_lamp(K2, (0, .905, -.732), .068, seg=24 if not L else 10, bezel='chrome'); clock(K2, (0, .990, -.505), .040, L)
    for d in (-1, 1): [blinker(K2, (q * (.100 if d < 0 else .070), .868 if d < 0 else .768, -.66 if d < 0 else .82), d, q, L) for q in (-1, 1)]
    guard(S, 'paint', ZF, R + .028, -.42, 1.25, .108, .5, 18 if not L else 8); guard(K2, 'trim', ZR, R + .040, -.35, 1.42, .130, .3, 16 if not L else 7); K2.add('trim', *block(-.045, .045, .44, .76, .955, .962, .01)); plate(K2, .620, .985); S.add('steel', *tube([[-.066, R + .02, ZF + .01], [-.066, R + .22, ZF + .20]], .005, 4)); S.add('steel', *tube([[.066, R + .02, ZF + .01], [.066, R + .22, ZF + .20]], .005, 4))
    if not L: # leg guard in front, saree guard on the left
        K.add('chrome', *tube(spline([[.02, .66, -.325], [.13, .655, -.36], [.235, .60, -.345], [.245, .47, -.300], [.17, .375, -.270], [.055, .345, -.255]], 16), .0105, n))
        for p in ([[-.155, .60, .36], [-.170, .60, .80]], [[-.155, .60, .36], [-.165, .40, .40], [-.170, .36, .50], [-.170, .36, .76], [-.170, .60, .80]], [[-.157, .51, .375], [-.170, .51, .79]], [[-.164, .435, .39], [-.170, .435, .78]]): K2.add('chrome', *tube(p, .0055, 5))
        for z in (.47, .56, .65, .74): K2.add('chrome', *tube([[-.168, .60, z], [-.170, .36, z]], .0042, 4))
    label(K2, tank, 'CUTTING', .040, (.936, -.27), 'chrome') if not L else None; label(K2, tank, 'CUTTING', .040, (.936, -.27), 'chrome', 0, -1) if not L else None
    return K, K2, S, ('blade', 'rim'), (.832, .95)


def street(lite):
    s = SHAPES['street']; K, K2, S = Kit(), Kit(), Kit(); L = lite; frame(K, s, L, True, 'alu'); engine(K2, L, -.20, 'rimdark', 'rimdark', 'rimdark', w=.080, fins=8, tall=.185, head='alu'); pipes(K2, L, 'street'); chain(K2, L, full=False); fork(S, s, L, True); bars(K, K2, s, L, .02, m='trim'); spring(K2, [0, .74, .22], [0, .43, .30], L, 'caliper', .036, 6)
    tank = join(.035, pod([-.47, -.40, -.27, -.10, .03, .08], [.900, .912, .922, .900, .860, .84], [.055, .135, .172, .155, .092, .06], [.045, .085, .105, .096, .066, .045], 2.5, .03, [.03, .06, .07, .065, .05, .03])); shroud = side_pod(.168, [[-.60, .790, .02], [-.44, .915, .05], [-.20, .880, .05], [-.06, .760, .05], [-.20, .640, .05], [-.36, .600, .03], [-.47, .700, .05]], -.28, .78, .014, .035, -.10); body = join(.014, tank, shroud)
    edge = lambda x, y, z, n: np.minimum(.013 - np.abs((y - .80) - .62 * (z + .42)), np.minimum(x - .11, .80 - y + .04)); clay(K, body, ((-.25, .25), (.58, 1.06), (-.62, .11)), .0065 if not L else .014, 2200 if not L else 420, 'paint', [(lambda x, y, z, n: np.minimum(x - .100, np.minimum(.690 + .30 * (z + .40) - y, .05)), 'trim', 'paint'), (edge, 'paint2', 'paint'), (lambda x, y, z, n: np.minimum(.030 - x, np.minimum(y - .96, .05)), 'paint2', 'paint')]); lathed(K2, 'rimdark', [(.008, .0), (.008, .030), (.0, .034), (-.02, .034)], on(tank, 0, 0, -.25, 1, 1.1, -.004)[0], 'y', 20 if not L else 8)
    seat = join(.01, pod([.0, .08, .22, .32, .36], [.818, .812, .810, .835, .86], [.070, .115, .140, .130, .10], [.03, .042, .044, .040, .02], 3, .03), pod([.34, .42, .56, .68, .72], [.915, .925, .945, .962, .966], [.085, .105, .102, .080, .05], [.025, .030, .030, .026, .012], 3, .02)); clay(K, seat, ((-.2, .2), (.74, 1.02), (-.02, .76)), .0075 if not L else .015, 1000 if not L else 200, 'seat')
    tail = pod([.16, .32, .50, .70, .86, .95], [.765, .815, .862, .915, .952, .968], [.090, .128, .118, .090, .060, .030], [.035, .060, .056, .042, .030, .014], 2.6, .012); clay(K, tail, ((-.2, .2), (.70, 1.02), (.14, .97)), .0065 if not L else .014, 1000 if not L else 200, 'paint', [(lambda x, y, z, n: z - .892 - .25 * x, 'tail', 'paint'), (lambda x, y, z, n: np.minimum(.008 - np.abs(y - .80 - .21 * (z - .3)), .86 - z), 'paint2', 'paint')]); K.add('trim', *tube(spline([[.088, .865, .42], [.140, .900, .50], [.130, .945, .66], [.060, .945, .79]], 9 if not L else 5), .0100, 7))
    face = cut(join(.02, pod([-.765, -.72, -.64, -.54, -.49], [.905, .912, .935, .965, .975], [.045, .088, .108, .105, .08], [.040, .075, .095, .085, .06], 2.3, .02), pod([-.70, -.60, -.50], [1.03, 1.075, 1.10], [.05, .085, .075], [.02, .022, .014], 2.3, .01)), lambda X, Y, Z: rmax(rmax(np.abs(X) - .070 + .25 * np.maximum(.905 - Y, 0), np.abs(Y - .905) - .036, .016), Z + .722, .004), .004); clay(K, face, ((-.2, .2), (.80, 1.14), (-.79, -.46)), .0065 if not L else .014, 1100 if not L else 200, 'paint', [(lambda x, y, z, n: y - .999, 'visor', 'paint'), (lambda x, y, z, n: np.minimum(z + .635 + .25 * np.abs(x), .999 - y), 'trim', 'paint'), (lambda x, y, z, n: np.minimum(.007 - np.abs(z + .655 + .25 * np.abs(x)), .999 - y), 'paint2', 'paint')]); round_lamp(K2, (0, .905, -.722), .030, seg=20 if not L else 8, lens=False, bezel='gloss', bulb=.55)
    for q in (-1, 1): K2.add('drl', *tube([[q * .036, .930, -.735], [q * .062, .925, -.728], [q * .066, .900, -.724]], .0042, 5)); blinker(K2, (q * .07, .87, -.63), -1, q, L); blinker(K2, (q * .012, .845, .91), 1, q, L)
    K2.add('trim', *pillow(-.075, .075, 1.000, 1.022, -.505, -.395, .012))
    belly = lambda X, Y, Z: rmax(rmax(np.abs(X) - .125 + .5 * np.maximum(.245 - Y, 0), np.abs(Y - .235 - .10 * np.maximum(-Z - .12, 0) * 1.6) - .050, .03), np.abs(Z + .055) - .215, .03); clay(K, belly, ((-.2, .2), (.15, .36), (-.30, .18)), .0075 if not L else .015, 500 if not L else 110, 'paint', [(lambda x, y, z, n: .0055 - np.abs(y - .235), 'paint2', 'paint')])
    guard(S, 'paint', ZF, R + .026, -.50, .95, .130, .5, 16 if not L else 7); guard(K2, 'trim', ZR, R + .030, -.95, .55, .165, .35, 14 if not L else 6); K2.add('trim', *tube([[0, .925, .80], [0, .870, .885], [0, .76, .970], [0, .66, 1.00]], .013, 6)); plate(K2, .645, 1.005)
    lathed(K2, 'caliper', [(.020, .0), (.018, .026), (.0, .030)], (-.088, .37, ZF + .115), 'x', 10, -1); label(K2, shroud, 'TAPORI', .050, (.775, -.27), 'reflect', .22) if not L else None; label(K2, shroud, 'TAPORI', .050, (.775, -.27), 'reflect', .22, -1) if not L else None
    return K, K2, S, ('y', 'rim'), (.955, .92)


def classic(lite, police=False):
    s = SHAPES['classic']; K, K2, S = Kit(), Kit(), Kit(); L = lite; n = 9 if not L else 5; frame(K, s, L); ax = engine(K2, L, -.10, 'alu', 'alu', 'chrome', w=.094, fins=10, tall=.215, zc=-.085); pipes(K2, L, 'classic'); chain(K2, L, 'paint'); fork(S, s, L, gaiter=True); bars(K, K2, s, L, .035, m='chrome')
    tank = pod([-.49, -.42, -.30, -.14, .00, .06], [.888, .898, .904, .890, .862, .85], [.050, .122, .158, .150, .098, .06], [.045, .092, .114, .106, .074, .045], 2.35, .03, [.03, .055, .072, .070, .052, .03])
    pin = lambda o, w: (lambda x, y, z, n: np.minimum(w - np.abs(np.hypot((z + .215) / 1.9, y - .912) - o), x - .05)); knee = lambda x, y, z, n: np.minimum((1 - np.sqrt(((z + .055) / .085) ** 2 + ((y - .872) / .052) ** 2)) * .05, x - .07)
    clay(K, tank, ((-.2, .2), (.78, 1.05), (-.52, .09)), .0065 if not L else .014, 2000 if not L else 340, 'paint', [(pin(.078, .0028), 'paint2', 'paint'), (pin(.0695, .0014), 'paint2', 'paint')] + ([(knee, 'rubber', ['paint', 'paint2'])] if not L else []) if not police else [(lambda x, y, z, n: np.minimum(.026 - np.abs(y - .868), x - .05), 'navy', 'paint')]); lathed(K2, 'chrome', [(.016, .0), (.014, .030), (.004, .037), (-.02, .038)], on(tank, 0, 0, -.27, 1, 1.1, -.004)[0], 'y', 20 if not L else 8)
    m = 'leather' if not police else 'seat'; saddle = join(.012, pod([.03, .11, .24, .36, .41], [.795, .790, .790, .806, .815], [.062, .105, .148, .152, .11], [.030, .040, .044, .042, .026], 2.8, .03)); clay(K, saddle, ((-.2, .2), (.73, .88), (.0, .44)), .0070 if not L else .015, 800 if not L else 160, m, [(lambda x, y, z, n: .0030 - np.abs(y - .782 - .03 * (z - .1)), 'trim', m)] if not L else [])
    if not police: pill = pod([.44, .50, .62, .73, .77], [.845, .848, .850, .852, .852], [.075, .112, .118, .105, .07], [.022, .034, .036, .034, .02], 2.8, .02); clay(K, pill, ((-.2, .2), (.79, .91), (.42, .79)), .0070 if not L else .015, 500 if not L else 110, m)
    spring(K, [.085, .755, .33], [.085, .655, .33], L, 'chrome', .024, 4, 'steel')
    guard(S, 'paint', ZF, R + .040, -.72, 1.45, .135, .62, 22 if not L else 9); guard(K2, 'paint', ZR, R + .052, -.85, 1.72, .160, .62, 24 if not L else 10)
    for q in (-1, 1): S.add('chrome', *tube([[q * .070, R + .01, ZF + .02], [q * .072, R + .16, ZF + .29]], .0055, 5)); S.add('chrome', *tube([[q * .070, R + .01, ZF - .01], [q * .072, R + .30, ZF - .16]], .0055, 5)); K2.add('chrome', *tube(spline([[q * .105, R + .06, ZR + .04], [q * .110, .62, .93], [q * .098, .76, .86], [q * .095, .80, .60]], 9 if not L else 5), .0085, 6))
    lamp = cut(lambda X, Y, Z: rmax(np.sqrt(X ** 2 + (Y - .925) ** 2 + (np.maximum(Z + .62, 0) * .80) ** 2) - .108, -.655 - Z, .01), lambda X, Y, Z: rmax(np.hypot(X, Y - .925) - .096, Z + .590, .004), .004); clay(K, lamp, ((-.2, .2), (.80, 1.05), (-.68, -.46)), .0070 if not L else .015, 620 if not L else 130, 'paint'); round_lamp(K2, (0, .925, -.662), .092, seg=30 if not L else 12, bezel='chrome'); clock(K2, (-.062, 1.062, -.500), .046, L); clock(K2, (.062, 1.062, -.500), .046, L)
    for q in (-1, 1): lathed(K2, 'amber', [(.014, .0), (.011, .013), (.0, .019)], (q * .132, .855, -.600), 'z', 12 if not L else 7, -1); lathed(K2, 'chrome', [(.0, .019), (.005, .021), (-.006, .024), (-.03, .0)], (q * .132, .855, -.600), 'z', 12 if not L else 7, -1); K2.add('chrome', *tube([[q * .085, .870, -.585], [q * .132, .855, -.590]], .006, 5)); blinker(K2, (q * .070, .700, .965), 1, q, L)
    box = side_pod(.120, [[.075, .715, .05], [.315, .715, .06], [.300, .545, .07], [.105, .545, .07]], .19, .63, .018, .05); clay(K, box, ((-.2, .2), (.50, .76), (.04, .36)), .0065 if not L else .014, 460 if not L else 100, 'paint', [(lambda x, y, z, n: .0024 - np.abs(-poly_dist(z, y, outline([[.075, .715, .05], [.315, .715, .06], [.300, .545, .07], [.105, .545, .07]])) - .022), 'paint2', 'paint')] if not L else [])
    a = on(lambda X, Y, Z: rmax(np.hypot(Y - R, Z - ZR) - R - .060, np.abs(X) - .05, .01), 0, .618, 0, 2, 1.2, -.004)[0]; lathed(K2, 'tail', [(.030, .0), (.026, .026), (.010, .040), (.0, .042)], (0, .622, a[2] + .020), 'z', 20 if not L else 9); lathed(K2, 'chrome', [(.000, .041), (.008, .044), (.004, .049), (-.045, .046)], (0, .622, a[2] + .020), 'z', 20 if not L else 9); K2.add('trim', *tube([[0, .560, a[2] + .01], [0, .520, a[2] + .115]], .012, 5)); plate(K2, .490, a[2] + .135)
    K.add('chrome', *tube(spline([[.02, .69, -.335], [.14, .685, -.37], [.262, .62, -.35], [.270, .47, -.300], [.19, .365, -.265], [.055, .335, -.250]], 18 if not L else 8), .0125, n))
    if not police:
        for q in (-1, 1): # leather bags with straps
            x0, x1 = (.150, .262) if q > 0 else (-.262, -.150); K2.add('leather', *pillow(x0, x1, .455, .690, .415, .755, .035)); K2.add('leather', *pillow(x0 - .006, x1 + .008, .630, .705, .405, .765, .030)) if not L else None
            if not L: xo = q * .271; [(K2.add('trim', *tube([[q * .160, .712, z], [xo - q * .012, .700, z], [xo, .64, z], [xo, .565, z]], [.007] * 4, 4)), K2.add('chrome', *block(xo - .004, xo + .004, .590, .622, z - .016, z + .016, .004))) for z in (.50, .67)]
        if not L: [label(K2, tank, 'SAHYADRI', .040, (.926, -.215), 'chrome', 0, q) for q in (-1, 1)]; [label(K2, box, '350', .060, (.625, .19), 'chrome', 0, q) for q in (-1, 1)]
    else:
        g = [[np.sin(u) * w, y + .028 * np.cos(u * 1.3), z + .07 * (1 - np.cos(u))] for w, y, z in ((.165, 1.06, -.640), (.190, 1.16, -.600), (.185, 1.28, -.545), (.150, 1.38, -.495), (.100, 1.42, -.470)) for u in np.linspace(-1.25, 1.25, 11)]; i = np.arange(55).reshape(5, 11); b = np.concatenate([np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:]], 2).reshape(-1, 3), np.stack([i[:-1, :-1], i[1:, 1:], i[1:, :-1]], 2).reshape(-1, 3)]); g = A(*g); nn = normals(g, b); K2.add('glass', g, b if nn[27, 2] < 0 else b[:, ::-1], nn if nn[27, 2] < 0 else -nn)
        for q in (-1, 1): x0, x1 = (.155, .340) if q > 0 else (-.340, -.155); K2.add('paint', *pillow(x0, x1, .430, .740, .420, .900, .035)); K2.add('navy', *block(q * .3405 - .0015, q * .3405 + .0015, .545, .625, .440, .880, .01)); K2.add('chrome', *tube([[q * .13, .78, .40], [q * .25, .78, .42], [q * .25, .78, .88], [q * .13, .78, .92]], .0085, 6))
        K2.add('paint', *pillow(-.190, .190, .850, 1.060, .520, .860, .040)); z = .8615; K2.add('sign1', [[-.165, .90, z], [.165, .90, z], [.165, 1.01, z], [-.165, 1.01, z]], [[0, 1, 2], [0, 2, 3]], [[0, 0, 1]] * 4, [[0, 0], [1, 0], [1, 1], [0, 1]]); K2.add('trim', *tube([[0, 1.05, .60], [0, 1.28, .60]], [.022, .013], 8))
        for q, u in ((-1, 1), (1, 0)): a, b, c = pillow(*((.006, .100) if q > 0 else (-.100, -.006)), 1.270, 1.335, .555, .645, .022); K2.add('beacon', a, b, c, np.tile([u, .5], (len(a), 1))); lathed(K2, 'chrome', [(.022, .0), (.016, .040), (.0, .052), (-.03, .0)], (q * .175, .935, -.60), 'z', 14 if not L else 8, -1); lathed(K2, 'beacon', [(.030, .0), (.024, .030), (.01, .044)], (q * .175, .935, -.604), 'z', 14 if not L else 8, -1); K2.m['beacon'][-1] = (*K2.m['beacon'][-1][:3], np.tile([u, .5], (len(K2.m['beacon'][-1][0]), 1)))
    return K, K2, S, ('wire', 'chrome'), (.622, .90)


def sport(lite):
    s = SHAPES['sport']; K, K2, S = Kit(), Kit(), Kit(); L = lite; frame(K, s, L, True, 'alu'); engine(K2, L, -.25, 'rimdark', 'rimdark', 'rimdark', w=.088, fins=5, tall=.16); pipes(K2, L, 'sport'); chain(K2, L, full=False); fork(S, s, L, True); bars(K, K2, s, L, clip=True); spring(K2, [0, .72, .23], [0, .43, .30], L, 'caliper', .036, 6)
    nose = pod([-1.00, -.95, -.84, -.66, -.46, -.34], [.772, .788, .826, .862, .872, .87], [.030, .080, .146, .196, .212, .205], [.022, .052, .098, .132, .142, .135], 2.25, .012); hollow = pod([-.66, -.60, -.44, -.30], [.90, .90, .90, .90], [.10, .165, .196, .196], [.06, .115, .140, .150], 2.25, .02)
    lamp = lambda X, Y, Z: rmax(-poly_dist(np.abs(X), Y, outline([[.030, .792, .008], [.125, .838, .012], [.150, .818, .008], [.095, .776, .012], [.036, .772, .006]])), np.maximum(Z + .70, -9 * 0 - 1.2 - Z), .003); duct = lambda X, Y, Z: rmax(rmax(np.abs(X) - .034, np.abs(Y - .742) - .012, .008), Z + .80, .004)
    P = outline([[-.640, .815, .03], [-.40, .915, .05], [-.245, .880, .06], [-.13, .720, .08], [.10, .600, .06], [.235, .430, .05], [.250, .300, .05], [.10, .225, .06], [-.25, .222, .08], [-.420, .330, .08], [-.540, .560, .10]]); V = outline([[-.345, .700, .02], [-.165, .640, .02], [-.085, .520, .03], [-.275, .560, .03]]); V2 = outline([[-.33, .490, .02], [-.13, .462, .02], [-.17, .405, .02], [-.30, .425, .02]])
    X0 = lambda y, z: .222 - .10 * smooth((.42 - y) / .22) - .35 * np.maximum(-.40 - z, 0) ** 1.4 - .16 * np.maximum(z - .02, 0) ** 1.2 - .05 * np.maximum(y - .72, 0) + .010 * np.cos((y - .60) * 15)
    wall = lambda X, Y, Z: rmax(rmax(np.abs(np.abs(X) - X0(Y, Z)) - .007, -poly_dist(Z, Y, P), .005), np.maximum(poly_dist(Z, Y, V), poly_dist(Z, Y, V2)), .006)
    shell = lambda X, Y, Z: rmin(cut(cut(cut(nose, hollow, .004), lamp, .004), duct, .004)(X, Y, Z), wall(X, Y, Z), .012); belly = lambda X, Y, Z: rmax(rmax(np.abs(Y - .228 - .9 * np.abs(X) ** 2.2 - .5 * np.maximum(-Z - .22, 0) ** 1.5) - .007, np.abs(X) - .125, .004), np.abs(Z + .09) - .22, .004); full = join(.006, shell, belly)
    slash = lambda x, y, z, n: np.minimum(.040 - np.abs((y - .70) + 1.05 * (z + .18) + .02 * np.sin(y * 30)), np.minimum(x - .10, .80 - y)); thin_ = lambda x, y, z, n: np.minimum(.008 - np.abs((y - .70) + 1.05 * (z + .18) + .068), np.minimum(x - .10, .76 - y)); inside = lambda x, y, z, n: np.minimum(-n[:, 0] - .25, np.where(z > -.60, x - .05, -1)); low = lambda x, y, z, n: .305 + .10 * smooth((z + .1) / .3) - y
    clay(K, full, ((-.26, .26), (.18, 1.03), (-1.02, .28)), .0068 if not L else .0135, 5200 if not L else 900, 'paint', [(low, 'carbon', 'paint'), (slash, 'paint2', 'paint'), (thin_, 'paint2', 'paint'), (inside, 'trim', ['paint', 'paint2', 'carbon']), (lambda x, y, z, n: np.minimum(-lamp(x, y, z) + .004, .05), 'gloss', 'paint'), (lambda x, y, z, n: np.minimum(-duct(x, y, z) + .004, .05), 'dark', 'paint')] if not L else [(low, 'carbon', 'paint'), (slash, 'paint2', 'paint'), (lambda x, y, z, n: np.minimum(-lamp(x, y, z) + .006, .05), 'gloss', 'paint')])
    for q in (-1, 1): round_lamp(K2, (q * .098, .808, -.790), .0195, seg=16 if not L else 8, lens=False, bezel='gloss', bulb=.6); K2.add('drl', *tube([[q * .040, .786, -.935], [q * .080, .794, -.900], [q * .135, .822, -.838]], .0035, 5)); side_mirror(K2, (q * .255, 1.030, -.655), (.066, .036, .036), 'paint', [[q * .165, .945, -.680], [q * .205, .985, -.675], [q * .235, 1.015, -.665]], 170 if not L else 60); lathed(K2, 'amber', [(.010, .0), (.007, .011), (.0, .014)], (q * .206, .735, -.47), 'x', 10 if not L else 6, q); blinker(K2, (q * .012, .925, .92), 1, q, L)
    g = [[np.sin(u) * w, y + h * (np.cos(u) - 1), z + d * (1 - np.cos(u))] for w, y, h, z, d in ((.120, .935, .045, -.845, .10), (.150, .995, .075, -.765, .13), (.165, 1.062, .105, -.670, .14), (.160, 1.118, .120, -.585, .12), (.145, 1.145, .120, -.535, .11)) for u in np.linspace(-1.35, 1.35, 13 if not L else 7)]; nn_ = 13 if not L else 7; i = np.arange(5 * nn_).reshape(5, nn_); b = np.concatenate([np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:]], 2).reshape(-1, 3), np.stack([i[:-1, :-1], i[1:, 1:], i[1:, :-1]], 2).reshape(-1, 3)]); g = A(*g); nn = normals(g, b); mid_ = i[2, nn_ // 2]; K2.add('glass', g, b if nn[mid_, 1] > 0 else b[:, ::-1], nn if nn[mid_, 1] > 0 else -nn); K2.add('gloss', *tube(g[i[0]], .005, 4))
    tank = pod([-.42, -.35, -.20, -.04, .08, .13], [.915, .925, .930, .910, .870, .85], [.070, .150, .174, .152, .096, .06], [.040, .080, .100, .092, .068, .04], 2.4, .03, [.03, .08, .09, .08, .06, .03]); clay(K, tank, ((-.2, .2), (.78, 1.06), (-.45, .15)), .0068 if not L else .014, 1500 if not L else 300, 'paint', [(lambda x, y, z, n: np.minimum(.045 - x + .03 * np.sin(z * 9), np.minimum(y - .96, z + .16)), 'trim', 'paint'), (lambda x, y, z, n: np.minimum(.010 - np.abs(y - .925 + .35 * (z + .2)), x - .08), 'paint2', 'paint')]); lathed(K2, 'rimdark', [(.008, .0), (.008, .032), (.0, .036), (-.02, .036)], on(tank, 0, 0, -.24, 1, 1.1, -.004)[0], 'y', 20 if not L else 8)
    seat = pod([.09, .16, .28, .36, .40], [.845, .835, .838, .87, .90], [.065, .110, .140, .125, .09], [.025, .032, .034, .030, .015], 3, .02); clay(K, seat, ((-.2, .2), (.78, .94), (.06, .43)), .0075 if not L else .015, 500 if not L else 110, 'seat')
    tail = cut(pod([.20, .34, .48, .64, .80, .92, .98], [.800, .860, .930, .998, 1.040, 1.060, 1.066], [.085, .128, .132, .112, .082, .050, .020], [.035, .062, .072, .062, .044, .026, .010], 2.3, .012), lambda X, Y, Z: rmax(rmax(np.abs(np.abs(X) - .11) - .035, np.abs(Y - .945 - .40 * (Z - .58)) - .013, .008), np.abs(Z - .58) - .075, .01), .005); clay(K, tail, ((-.2, .2), (.74, 1.11), (.18, 1.0)), .0068 if not L else .014, 1300 if not L else 260, 'paint', [(lambda x, y, z, n: np.minimum(z - .905 - .3 * x, 1.072 - y), 'tail', 'paint'), (lambda x, y, z, n: np.minimum(.84 + .30 * (z - .3) - y, .90 - z), 'carbon', 'paint'), (lambda x, y, z, n: np.minimum(.030 - x, np.minimum(y - .97, .05)), 'paint2', 'paint'), (lambda x, y, z, n: np.minimum(.010 - np.abs(y - .895 - .40 * (z - .4)), np.minimum(x - .03, .86 - z)), 'paint2', 'paint')])
    K2.add('trim', *pillow(-.085, .085, .960, .985, -.560, -.470, .015)); guard(S, 'paint', ZF, R + .024, -.62, .88, .145, .55, 16 if not L else 7); guard(K2, 'carbon', ZR, R + .026, -.95, .35, .200, .35, 14 if not L else 6); K2.add('trim', *tube([[0, 1.030, .80], [0, .970, .890], [0, .83, .970], [0, .72, 1.005]], .013, 6)); plate(K2, .700, 1.015, .30)
    for q in (-1, 1): lathed(S, 'caliper', [(.022, .0), (.020, .026), (.0, .030), (-.02, .030)], (q * .080, .385, ZF + .105), 'x', 10 if not L else 6, q)
    K2.add('blued', *tube([[-.03, .555, -.20], [-.05, .50, -.27], [-.06, .34, -.26], [-.05, .24, -.15]], .018, 7)) if not L else None
    if not L: [label(K2, wall, 'TOOFAN', .072, (.770, -.335), 'reflect', .18 * q * q, q) for q in (-1, 1)]; [label(K2, tail, '650', .040, (.972, .50), 'reflect', .36, q) for q in (-1, 1)]
    return K, K2, S, ('sport', 'gold'), (1.055, .95)


BIKES = dict(chai=(commuter, 'commuter'), tapori=(street, 'street'), sahyadri=(classic, 'classic'), toofan=(sport, 'sport'), copbike=(lambda lite: classic(lite, True), 'classic'))
def make(name, lite, out):
    T0 = time.time(); fn, kind = BIKES[name]; s = SHAPES[kind]; K, K2, S, (style, face), tail = fn(lite); K.mirror().merge(K2); print('bike', round(time.time() - T0, 1), 's', sum(K.tris().values()), flush=True); G, H = Kit(), Kit(); rider(G, H, s, lite); wf, wr = bike_wheel(s['tf'], style, True, lite, face), bike_wheel(s['tr'], style, False, lite, face)
    back = lambda k, at: {m: (v - at, t, n, u) for m in k.m for v, t, n, u in [k.one(m)]}; o = dict(body=(back(K, A(0, 0, 0)), (0, 0, 0)), steer=(back(S, A(0, R, ZF)), (0, R, ZF)), front=(back(wf, A(0, 0, 0)), (0, R, ZF)), rear=(back(wr, A(0, 0, 0)), (0, R, ZR)), rider=(back(G, A(0, 0, 0)), (0, 0, 0)), head=(back(H, A(0, 0, 0)), tuple(H.at))); axis = A(0, s['bar'] - .015 - R, -.455 - ZF); axis /= np.linalg.norm(axis)
    pickle.dump(dict(groups=o, tail=tail, axis=axis.tolist()), open(WORK + f'/{out}.parts', 'wb')); whole = Kit()
    for g, (m, at) in o.items():
        for k, (v, t, n, u) in m.items(): whole.add(k + '.' + g, v + at, t, n, u)
    whole.save(WORK + f'/{out}.npz'); q = {g: sum(len(p[1]) for p in m.values()) for g, (m, _) in o.items()}; print(name, sum(q.values()), q, round(time.time() - T0, 1), 's')


if __name__ == '__main__': make(sys.argv[1], sys.argv[2] == '0' if len(sys.argv) > 2 else False, sys.argv[3] if len(sys.argv) > 3 else sys.argv[1])
