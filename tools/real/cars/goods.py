"""Autos, tempos, lorries, water tankers, container lorries and the red country bus: python goods.py name [far] -> t_<name>.npz + .wheels
   All our own shapes. Sizes match what the race rules use. paint and paint2 get their colours in the game, one pair per vehicle."""
import sys, time, pickle, numpy as np
from carkit import *
from heroes import tube, lathed, round_lamp, block, pillow
from ordinary import boxy, decal, tyre, hub, Coach, coach, panes, sides, arms, body, finish, BY
from bikes import clay, slab, cut, join, limb, ball, A


def cube(K, m, x0, x1, y0, y1, z0, z1, skip=''):
    """A plain sharp box. skip: faces nobody can see, out of l r d u f b (left right down up front back)."""
    F = dict(l=([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], (-1, 0, 0)), r=([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], (1, 0, 0)), d=([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], (0, -1, 0)), u=([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], (0, 1, 0)), f=([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], (0, 0, -1)), b=([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], (0, 0, 1)))
    for k, (q, n) in F.items():
        if k in skip: continue
        # big faces get a ring of points a little way in, so that the shade from their frame stays at the edge
        a, b, d = np.array(q[0], float), np.array(q[1], float), np.array(q[3], float); u, w = [(lambda l: [0, 1] if l < .7 else [0, min(.16 / l, .3), 1 - min(.16 / l, .3), 1])(np.linalg.norm(e - a)) for e in (b, d)]; nu, nw = len(u), len(w); v = np.array([a + (b - a) * i + (d - a) * j for j in w for i in u]); t = np.array([[j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1] for j in range(nw - 1) for i in range(nu - 1)] + [[j * nu + i, (j + 1) * nu + i + 1, (j + 1) * nu + i] for j in range(nw - 1) for i in range(nu - 1)])
        K.add(m, v, t, [n] * len(v), [[i, j] for j in w for i in u])
def put(K, *parts):
    for p in parts: K.add(*p)
def man(K, x, y, z, hands, shirt='khaki', lean=.10):
    """A driver without a helmet: shirt, arms to the bars, head and hair. x, y, z: the hip."""
    top = A(x, y + .46, z + lean * .46); head = top + [0, .185, -.01]; f = join(.035, limb((x, y + .02, z), (x, y + .36, z + lean * .36), .150, .150), *[limb(top + [q * .17, -.03, 0], A(x + q * .29, y + .20, z - .14), .060, .046) for q in (-1, 1)], *[limb(A(x + q * .29, y + .20, z - .14), h, .046, .034) for q, h in zip((-1, 1), hands)], limb(top, head - [0, .06, 0], .055, .050)); box = ((x - .42, x + .42), (y - .16, y + .56), (z - .60, z + .26)); near = lambda a, b, c, n: np.maximum(.075 - np.minimum(*[np.sqrt((a - h[0]) ** 2 + (b - h[1]) ** 2 + (c - h[2]) ** 2) for h in hands]), b - top[1] - .02)
    clay(K, f, box, .016, 420, shirt, [(near, 'skin', shirt)], half_=False, err=.02, angle=.6); g = lambda X, Y, Z: rmin(ball(head, (.080, .112, .098))(X, Y, Z), ball(head + [0, .030, .022], (.088, .096, .092))(X, Y, Z), .01); clay(K, g, tuple(zip(head - .15, head + .15)), .014, 160, 'skin', [(lambda a, b, c, n: np.maximum(b - head[1] - .055, c - head[2] - .035 + .3 * np.minimum(b - head[1], 0)), 'dark', 'skin')], half_=False, err=.02, angle=.6)
def axle(W, nm, r, w, rr, z, x, far, lite=False):
    k = Kit(); k.add('tyre', *tyre(r, w, rr, 22 if not far else 10)); k.merge(hub(rr, w, 5, 18 if not far else 8, False)); W[nm] = (k.m, {}, w, z, x); return k


def cab(K, K2, zf, far, c1='paint', c2='paint2', hw=1.14, y0=.66, y1=2.52, d=1.80, crown=True, slope=.10):
    """A flat-nosed Indian lorry cab. K is mirrored later, K2 is not."""
    nose = lambda X, Y: zf + .03 + slope * np.maximum(Y - 1.50, 0) ** 1.25 + .09 * (np.abs(X) / hw) ** 5 + .05 * np.maximum(.95 - Y, 0)
    f = lambda X, Y, Z: rmax(rmax(rmax(np.abs(X) - hw + .05 * np.maximum(Y - 1.5, 0) ** 1.4, np.abs(Y - (y0 + y1) / 2) - (y1 - y0) / 2, .09), nose(X, Y) - Z, .07), Z - zf - d, .04)
    scr = lambda x, y, z, n, e=0: np.minimum(np.minimum(y - 1.52 + e, 2.24 + e - y), np.minimum(hw - .12 + e - x, zf + .42 - z)); side = lambda x, y, z, n, e=0: np.minimum(np.minimum(y - 1.50 + e, 2.20 + e - y), np.minimum(np.minimum(z - zf - .34 - .10 * (y - 1.5) + e, zf + 1.26 + e - z), x - hw + .16))
    clay(K, f, ((-hw - .05, hw + .05), (y0 - .04, y1 + .04), (zf - .03, zf + d + .03)), .022 if not far else .05, 1700 if not far else 170, c1, [(lambda x, y, z, n: np.minimum(.055 - np.abs(y - 1.36), zf + d - z), c2, c1), (lambda x, y, z, n: y0 + .16 - y, 'trim', [c1, c2]), (lambda x, y, z, n: scr(x, y, z, n, .035), 'gloss', [c1, c2]), (lambda x, y, z, n: side(x, y, z, n, .030), 'gloss', [c1, c2]), (scr, 'window', 'gloss'), (side, 'window', 'gloss'), (lambda x, y, z, n: np.minimum(np.minimum(y - .98, 1.24 - y), np.minimum(.60 - x, zf + .25 - z)), 'panel', c1)], err=.004 if not far else .05)
    K2.add('trim', *pillow(-1.17, 1.17, .50, .74, zf - .10, zf + .12, .05, 3 if not far else 1)); round_lamp(K, (.87, 1.06, zf - .005), .095, seg=16 if not far else 7, lens=False, bulb=.55)
    if far: return
    K2.add('gloss', *tube([[0, 1.50, zf + .025], [0, 2.26, zf + .125]], .018, 5)); K.add('chrome', *tube([[.07, 1.505, zf + .01], [.55, 1.60, zf + .025], [.72, 1.98, zf + .065]], .008, 4))
    for y in (1.03, 1.09, 1.15, 1.20): K2.add('chrome', *block(-.58, .58, y - .010, y + .010, zf - .012, zf + .02, .006, 1))
    lathed(K, 'amber', [(.03, .0), (.022, .034), (.0, .045)], (1.02, .90, zf + .03), 'z', 9, -1); K.add('white1', *block(.62, .86, .56, .66, zf - .104, zf - .09, .01, 1)); K.add('caliper', *block(.30, .58, .56, .66, zf - .104, zf - .09, .01, 1))
    for q in (-1, 1): # mirrors on long arms, with the black tassel that keeps bad luck away
        K2.add('trim', *tube([[q * 1.08, 2.10, zf + .16], [q * 1.34, 2.14, zf - .02], [q * 1.36, 1.60, zf - .02]], .012, 4)); K2.add('trim', *pillow(q * 1.36 - .085, q * 1.36 + .085, 1.66, 2.04, zf - .06, zf + .0, .02, 2)); put(K2, decal(zf + .003, 1.69, 2.01, q * 1.36 - .07, q * 1.36 + .07, 'mirror', 0)); K2.add('dark', *tube([[q * 1.36, 1.62, zf - .02], [q * 1.36, 1.50, zf - .02], [q * 1.36, 1.30, zf]], [.012, .030, .045], 6))
    if crown:
        arch = lambda X, Y, Z: rmax(rmax(Y - 2.52 - .36 * np.sqrt(np.clip(1 - (X / 1.10) ** 2, 0, 1)) - .04, 2.45 - Y, .01), np.abs(Z - zf - .30) - .05, .015); clay(K, arch, ((-1.2, 1.2), (2.40, 3.0), (zf + .2, zf + .4)), .022, 220, c2, [(lambda x, y, z, n: .24 * np.sqrt(np.clip(1 - (x / .86) ** 2, 0, 1)) - np.maximum(y - 2.56, 0) - .0 - np.maximum(2.56 - y, 0) * 9, c1, c2)], err=.012)
        for x in np.linspace(-.9, .9, 7): lathed(K2, 'amber', [(.035, .0), (.025, .022), (.0, .03)], (x, 2.545 + .36 * np.sqrt(1 - (x / 1.10) ** 2) - .03, zf + .25), 'z', 6, -1)
    p = np.array([[x, 2.30 - .10 * np.cos(x * 1.35) + .012 * np.sin(x * 40), zf + .07 + .015 * np.cos(x * 30)] for x in np.linspace(-1.0, 1.0, 33)]); K2.add('marigold', *tube(p, .030 + .010 * np.sin(np.arange(33) * 2.4), 5))
    for x in (-.35, .35): lathed(K2, 'chrome', [(-.30, .015), (-.10, .022), (.0, .075)], (x, (2.62 if y1 < 2.7 else y1 + .09), zf + (.10 if y1 < 2.7 else .30)), 'z', 9, -1)


def rear(K, K2, z, y, far, w=1.18, art=None, flaps=True):
    """Back of a lorry: lamps, reflectors, bumper bar, flaps, plate."""
    if art: put(K2, decal(z + .012, art[0], art[1], -art[2], art[2], 'art', 0))
    K2.add('trim', *block(-w, w, y - .09, y + .09, z - .10, z + .005, .02, 1)); K.add('tail', *block(w - .34, w - .20, y - .055, y + .055, z, z + .03, .015, 1)); K.add('amber', *block(w - .17, w - .06, y - .050, y + .050, z, z + .03, .015, 1)); K2.add('plate', [[-.26, y - .065, z + .012], [.26, y - .065, z + .012], [.26, y + .065, z + .012], [-.26, y + .065, z + .012]], [[0, 1, 2], [0, 2, 3]], [[0, 0, 1]] * 4, [[0, 0], [1, 0], [1, 1], [0, 1]])
    cube(K2, 'white1', -w, w, y - .36, y - .24, z - .12, z - .04); n = 5
    for i in range(n): a = -w + 2 * w * (i + .25) / n; cube(K2, 'caliper2', a, a + w / n, y - .36, y - .24, z - .12, z - .036, 'lrdu')
    if flaps: K.add('rubber', *block(w - .58, w - .04, y - .58, y - .09, z - .30, z - .27, .02, 1))


def auto(far):
    """A black and yellow three-wheeler, driver in khaki."""
    K, K2, W = Kit(), Kit(), {}; h = .018 if not far else .034
    hz = lambda z, a: np.interp(z, *a)
    apron = lambda X, Y, Z: rmax((((np.abs(X) / hz(Z, ([-1.31, -1.27, -1.18, -1.0, -.75, -.5], [.12, .25, .36, .47, .565, .625]))) ** 2.8 + (np.abs(Y - .665) / hz(Z, ([-1.31, -1.26, -1.12, -.8, -.5], [.20, .29, .345, .375, .385]))) ** 3.4) ** (1 / 3) - 1) * .25, np.maximum(Z + .42, -1.325 - Z), .03)
    hollow = lambda X, Y, Z: rmax(rmax(np.abs(X) - .55, np.abs(Y - .78) - .44, .05), np.maximum(-.66 - Z, Z - .36), .05); tub = lambda X, Y, Z: rmax(rmax(np.abs(X) - .655 + .03 * np.maximum(.45 - Y, 0), np.abs(Y - .60) - .33, .06), np.abs(Z - .36) - .96, .08); floor = lambda X, Y, Z: rmax(rmax(np.abs(X) - .60, np.abs(Y - .30) - .035, .02), np.abs(Z + .05) - .70, .03); door = lambda X, Y, Z: rmax(rmax(np.abs(X) - .9, .42 - Y, .05), np.abs(Z + .16) - .46, .07); well = lambda X, Y, Z: rmax(np.hypot(Y - .23, Z - .86) - .31, .44 - np.abs(X), .02); nosewell = lambda X, Y, Z: rmax(np.hypot(Y - .20, Z + 1.06) - .27, np.abs(X) - .13, .02)
    inner = lambda X, Y, Z: rmax(rmax(np.abs(X) - .595, np.abs(Y - .84) - .46, .05), np.abs(Z - .38) - .84, .05)
    body_ = lambda *q: rmin(np.minimum(cut(cut(apron, hollow, .01), nosewell, .01)(*q), cut(cut(cut(tub, door, .02), inner, .01), well, .01)(*q)), floor(*q), .02)
    clay(K, body_, ((-.72, .72), (.20, 1.10), (-1.38, 1.36)), h * .8, 1500 if not far else 210, 'paint', [(lambda x, y, z, n: np.minimum(.022 - np.abs(y - .80), z + .9), 'paint2', 'paint'), (lambda x, y, z, n: .345 - y, 'trim', ['paint', 'paint2']), (lambda x, y, z, n: np.minimum(-n[:, 0] - .3, np.minimum(x - .3, y - .36)), 'trim', ['paint', 'paint2'])], err=.010 if not far else .04)
    top = lambda X, Y, Z: rmax(rmax(Y - 1.70 + .16 * (np.abs(X) / .66) ** 3 + .10 * np.maximum(Z - .8, 0) ** 1.6 + .16 * np.maximum(-.05 - Z, 0) ** 1.5, np.abs(X) - .67 + .05 * np.maximum(1.5 - Y, 0) * 0, .07), np.maximum(-.52 - .22 * (1.62 - Y) - Z, Z - 1.335 + .10 * np.maximum(Y - 1.2, 0)), .08); void = lambda X, Y, Z: rmax(rmax(np.abs(X) - .64, Y - 1.655 + .16 * (np.abs(X) / .66) ** 3 + .16 * np.maximum(-.05 - Z, 0) ** 1.5, .05), np.abs(Z - .25) - .95, .04); gap = lambda X, Y, Z: rmax(rmax(np.abs(X) - .9, Y - 1.50 - .0 * Z, .05), Z - .60 - .18 * np.clip(Y - 1.0, 0, 1), .10)
    clay(K, lambda X, Y, Z: rmax(cut(cut(top, void, .01), gap, .02)(X, Y, Z), .90 - Y, .005), ((-.75, .75), (.86, 1.76), (-.75, 1.40)), h * .85, 900 if not far else 210, 'hood', [(lambda x, y, z, n: np.minimum(np.minimum(y - 1.20, 1.46 - y), np.minimum(.34 - x, z - 1.2)), 'window', 'hood'), (lambda x, y, z, n: np.minimum(.018 - np.abs(y - 1.53), z - .0), 'trim', 'hood'), (lambda x, y, z, n: np.minimum(1.10 - y, .05), 'paint', 'hood')], err=.010 if not far else .016)
    fr = [[.555, .985, -.800], [.545, 1.30, -.640], [.500, 1.560, -.505]]; K.add('trim', *tube(fr, .018, 6 if not far else 4)); K2.add('glass' if not far else 'window', *(lambda v: (v, [[0, 1, 2], [0, 2, 3]], [normals(np.array(v), np.array([[0, 1, 2], [0, 2, 3]]))[0]] * 4))([[.54, .99, -.80], [-.54, .99, -.80], [-.49, 1.56, -.505], [.49, 1.56, -.505]])); K.add('trim', *tube([[.60, .93, .30], [.615, 1.5, .34]], .014, 5 if not far else 3)); K.add('trim', *tube([[.50, 1.560, -.505], [.0, 1.575, -.52]], .016, 5 if not far else 3))
    K2.add('seat', *pillow(-.54, .54, .50, .62, .28, .74, .05, 2)); K2.add('seat', *pillow(-.56, .56, .60, 1.12, .76, .90, .05, 2)); K2.add('seat', *pillow(-.38, .38, .56, .66, -.38, -.06, .04, 2)); round_lamp(K2, (0, .78, -1.318), .078, seg=18 if not far else 7, lens=False, bulb=.6)
    w = axle(W, 'front', .20, .10, .11, -1.06, 0, far); K2.merge(w, (0, .20, -1.06)); w = axle(W, 'rear', .215, .115, .12, .86, .53, far)
    for q in (-1, 1): K2.merge(w, (q * .53, .215, .86), q < 0)
    a = np.linspace(-1.25, 1.0, 12 if not far else 6); u = np.linspace(-1, 1, 5); sec = np.stack([u * .085, -.03 * np.abs(u) ** 2], 1); v, t = loft([np.array([[x, .20 + np.cos(q) * (.235 + y), -1.06 + np.sin(q) * (.235 + y)] for x, y in np.concatenate([sec, sec[::-1] - [0, .006]])]) for q in a]); K2.add('paint', *flat(v, fix_out(v - v.mean(0), t), 50))
    K.add('tail', *block(.50, .61, .58, .70, 1.315, 1.345, .02, 1)); K.add('amber', *block(.50, .61, .48, .565, 1.315, 1.342, .02, 1)); K2.add('plate', [[-.20, .42, 1.338], [.20, .42, 1.338], [.20, .52, 1.338], [-.20, .52, 1.338]], [[0, 1, 2], [0, 2, 3]], [[0, 0, 1]] * 4, [[0, 0], [1, 0], [1, 1], [0, 1]]); K2.add('trim', *block(-.60, .60, .27, .35, 1.30, 1.37, .02, 1))
    if not far:
        man(K2, 0, .70, -.26, [(x * .22, .945, -.685) for x in (-1, 1)])
        K2.add('trim', *tube([[-.27, .93, -.70], [0, .90, -.76], [.27, .93, -.70]], .014, 5)); K2.add('trim', *tube([[0, .90, -.76], [0, .62, -.90]], .022, 6)); K.add('trim', *tube([[.545, 1.28, -.66], [.68, 1.26, -.70]], .008, 4)); K.add('trim', *pillow(.665, .775, 1.18, 1.32, -.73, -.69, .015, 1)); lathed(K, 'amber', [(.02, .0), (.014, .024), (.0, .030)], (.30, .80, -1.215), 'z', 8, -1)
        for x in (-.30, .0, .30): K2.add('steel', *tube([[x, .42, .30], [x, .98, .33]], .008, 4)); 
        p = np.array([[x, 1.50 - .05 * np.cos(x * 3.2), -.555 + .01 * np.cos(x * 50)] for x in np.linspace(-.46, .46, 19)]); K2.add('marigold', *tube(p, .016 + .005 * np.sin(np.arange(19) * 2.4), 5)); K2.add('chrome', *tube([[-.36, .40, -1.20], [-.20, .37, -1.33], [.20, .37, -1.33], [.36, .40, -1.20]], .014, 5)); K2.add('white1', *block(-.16, .16, 1.58, 1.66, -.545, -.52, .01, 1))
    K.mirror().merge(K2); return K, W


def tempo(far):
    """A small four-wheel carrier with a load under blue plastic."""
    K, K2, W = Kit(), Kit(), {}; hw = .80; zf = -2.28; h = .022 if not far else .045; d = 1.42
    nose = lambda X, Y: zf + .02 + .42 * np.maximum(Y - 1.02, 0) ** 1.15 + .10 * (np.abs(X) / hw) ** 4 + .18 * np.maximum(.62 - Y, 0) ** 1.5; f = lambda X, Y, Z: rmax(rmax(rmax(np.abs(X) - hw + .10 * np.maximum(Y - 1.05, 0) ** 1.3, np.abs(Y - 1.13) - .74, .10), nose(X, Y) - Z, .08), Z - zf - d, .05); w_ = lambda X, Y, Z: rmax(np.hypot(Y - .28, Z + 1.42) - .36, .48 - np.abs(X), .02)
    scr = lambda x, y, z, n, e=0: np.minimum(np.minimum(y - 1.12 + e, 1.68 + e - y), np.minimum(hw - .13 - .08 * (y - 1.1) + e - x, zf + .50 - z)); side = lambda x, y, z, n, e=0: np.minimum(np.minimum(y - 1.10 + e, 1.66 + e - y), np.minimum(np.minimum(z - zf - .36 - .38 * (y - 1.1) + e, zf + 1.18 + e - z), x - hw + .18))
    clay(K, cut(f, w_, .01), ((-hw - .05, hw + .05), (.34, 1.92), (zf - .03, zf + d + .03)), h, 1500 if not far else 170, 'paint', [(lambda x, y, z, n: .52 - y, 'trim', 'paint'), (lambda x, y, z, n: np.minimum(.030 - np.abs(y - .98), 1.), 'paint2', 'paint'), (lambda x, y, z, n: scr(x, y, z, n, .03), 'gloss', ['paint', 'paint2']), (lambda x, y, z, n: side(x, y, z, n, .026), 'gloss', ['paint', 'paint2']), (scr, 'window', 'gloss'), (side, 'window', 'gloss'), (lambda x, y, z, n: np.minimum(np.minimum(y - .66, .76 - y), np.minimum(.40 - x, zf + .2 - z)), 'panel', 'paint')], err=.005 if not far else .05)
    round_lamp(K, (.60, .74, zf + .035), .070, seg=14 if not far else 7, lens=False, bulb=.55); cube(K2, 'trim', -.55, .55, .42, .56, -.9, 2.2, 'u' if far else '')
    z0, z1, yb = -.80, 2.26, .76; cube(K2, 'steel', -.84, .84, yb - .05, yb, z0, z1)
    for q in (-1, 1): cube(K2, 'paint', q * .84 - .02, q * .84 + .02, yb, yb + .42, z0, z1)
    cube(K2, 'paint', -.84, .84, yb, yb + .42, z1 - .03, z1); cube(K2, 'paint', -.84, .84, yb, yb + .70, z0, z0 + .03)
    bump = lambda X, Y, Z: rmax(rmax(np.abs(X) - .78, Y - 1.72 - .09 * np.sin(X * 6.3 + 1) * np.cos(Z * 4.1) - .05 * np.sin(Z * 9 + X * 5) + .25 * np.maximum(np.abs(X) - .5, 0), .12), np.abs(Z - .75) - 1.44 + .1 * np.maximum(Y - 1.3, 0), .12); clay(K2, lambda X, Y, Z: rmax(bump(X, Y, Z), .9 - Y, .01), ((-.85, .85), (.86, 1.9), (-.76, 2.26)), .05 if not far else .09, 620 if not far else 90, 'tarpb', half_=False, err=.02 if not far else .08, angle=.6)
    rear(K, K2, z1, .60, far, .82, None, False)
    if not far:
        for z in (-.3, .4, 1.1, 1.8): p = [[-.86, 1.10, z]] + [[x, 1.76 + .09 * np.sin(x * 6.3 + 1) * np.cos(z * 4.1) + .05 * np.sin(z * 9 + x * 5) - .25 * max(abs(x) - .5, 0), z] for x in np.linspace(-.72, .72, 7)] + [[.86, 1.10, z]]; K2.add('rope', *tube(p, .010, 4))
        for z in np.linspace(z0 + .35, z1 - .35, 5): [cube(K2, 'paint2', q * .872 - .012, q * .872 + .012, yb, yb + .42, z - .02, z + .02) for q in (-1, 1)]
        for q in (-1, 1): K2.add('trim', *tube([[q * .74, 1.20, zf + .38], [q * .97, 1.24, zf + .30]], .010, 4)); K2.add('trim', *pillow(q * .97 - .065, q * .97 + .065, 1.12, 1.34, zf + .26, zf + .31, .015, 1)); K.add('amber', *block(.44, .52, .62, .68, zf - .0, zf + .05, .01, 1)) if q > 0 else None
        K2.add('trim', *block(-.78, .78, .42, .56, zf - .03, zf + .10, .04, 2)); put(K2, decal(z1 + .004, .80, 1.14, -.62, .62, 'art', 0))
        K2.add('plate', [[.22, .45, zf - .034], [-.22, .45, zf - .034], [-.22, .54, zf - .034], [.22, .54, zf - .034]], [[0, 1, 2], [0, 2, 3]], [[0, 0, -1]] * 4, [[0, 0], [1, 0], [1, 1], [0, 1]])
    for nm, z in (('front', -1.42), ('rear', 1.30)):
        w = axle(W, nm, .285, .17, .17, z, .70, far)
        for q in (-1, 1): K2.merge(w, (q * .70, .285, z), q < 0)
    K.mirror().merge(K2); return K, W


def wheels_(K2, W, r, rr, rows, far):
    for nm, z, w, x in rows:
        k = axle(W, nm, r, w, rr, z, x, far)
        for q in (-1, 1): K2.merge(k, (q * x, r, z), q < 0)


def truck(far):
    """The painted goods carrier: HORN OK PLEASE on the back, a loaded, roped-down bed."""
    K, K2, W = Kit(), Kit(), {}; zf, z0, z1 = -3.78, -1.82, 3.74; cab(K, K2, zf, far)
    cube(K2, 'trim', -.48, .48, .62, .98, -2.0, 3.5); cube(K2, 'wood', -1.17, 1.17, .98, 1.08, z0, z1); hi = 2.36
    for q in (-1, 1): cube(K2, 'paint', q * 1.16 - .025, q * 1.16 + .025, 1.08, hi, z0, z1); cube(K2, 'paint2', q * 1.17 - .045, q * 1.17 + .045, hi, hi + .09, z0, z1)
    cube(K2, 'paint', -1.16, 1.16, 1.08, hi, z1 - .05, z1); cube(K2, 'paint2', -1.215, 1.215, hi, hi + .09, z1 - .07, z1 + .02); cube(K2, 'paint', -1.16, 1.16, 1.08, hi + .35, z0, z0 + .05)
    n = 9 if not far else 0
    for i in range(n + 1 if n else 0): z = z0 + (z1 - z0) * i / n; [cube(K2, 'paint2', q * 1.20 - .030, q * 1.20 + .030, 1.02, hi, z - .035, z + .035) for q in (-1, 1)]
    if not far:
        for y in (1.50, 1.93): [cube(K2, 'paint2', q * 1.192 - .018, q * 1.192 + .018, y - .03, y + .03, z0, z1) for q in (-1, 1)]
        for x in (-1.14, -.58, .58, 1.14): cube(K2, 'paint2', x - .035, x + .035, 1.0, hi, z1, z1 + .045)
        for y in (1.90, 2.10, 2.28): cube(K2, 'paint2', -1.1, 1.1, y - .03, y + .03, z1, z1 + .03)
    lump = lambda X, Y, Z: rmax(rmax(np.abs(X) - 1.10, Y - 2.72 - .12 * np.sin(X * 3.7 + 1) * np.cos(Z * 2.6) - .07 * np.sin(Z * 6.1 + X * 4) + .30 * np.maximum(np.abs(X) - .7, 0), .14), np.abs(Z - (z0 + z1) / 2) - (z1 - z0) / 2 + .10, .14); clay(K2, lambda X, Y, Z: rmax(lump(X, Y, Z), 2.25 - Y, .01), ((-1.2, 1.2), (2.2, 3.05), (z0, z1)), .07 if not far else .13, 560 if not far else 80, 'canvas', half_=False, err=.03 if not far else .10, angle=.7)
    rear(K, K2, z1 + .045, .86, far, 1.17, (1.12, 1.84, 1.10))
    if not far:
        for z in np.linspace(z0 + .5, z1 - .5, 6): K2.add('rope', *tube([[-1.24, 2.0, z]] + [[x, 2.755 + .12 * np.sin(x * 3.7 + 1) * np.cos(z * 2.6) + .07 * np.sin(z * 6.1 + x * 4) - .30 * max(abs(x) - .7, 0), z] for x in np.linspace(-1.02, 1.02, 7)] + [[1.24, 2.0, z]], .014, 4))
        K2.add('steel', *pillow(-1.05, -.62, .50, .92, -.9, .1, .08, 3)); K2.add('tyre', *(lambda v, t, n: (v[:, [1, 0, 2]] * [1, 1, 1] + [.0, .80, 2.9], t[:, ::-1], n[:, [1, 0, 2]]))(*tyre(.42, .22, .25, 16)))
        K2.add('plate', [[.26, .56, zf - .106], [-.26, .56, zf - .106], [-.26, .68, zf - .106], [.26, .68, zf - .106]], [[0, 1, 2], [0, 2, 3]], [[0, 0, -1]] * 4, [[0, 0], [1, 0], [1, 1], [0, 1]])
    wheels_(K2, W, .47, .28, [('front', -2.72, .28, .99), ('rear', 1.95, .50, .90)], far); K.mirror().merge(K2); return K, W


def tanker(far):
    """A water tanker, always dripping."""
    K, K2, W = Kit(), Kit(), {}; zf, z0, z1 = -3.48, -1.50, 3.40; cab(K, K2, zf, far, 'paint2', 'paint', crown=False); cube(K2, 'trim', -.48, .48, .62, 1.02, -1.7, 3.3); S = np.array([1.14, .84, 1.0]); cy = 1.92; seg = 30 if not far else 12
    k = Kit(); P = [(.0, .0), (.02, .55), (.05, .82), (.11, .95), (.20, 1.0), (4.70, 1.0), (4.79, .95), (4.85, .82), (4.88, .55), (4.90, .0)] if not far else [(.0, .0), (.0, .86), (.14, 1.0), (4.76, 1.0), (4.90, .86), (4.90, .0)]; v, t = lathe(P, seg); v = np.stack([v[:, 1], v[:, 2], v[:, 0]], 1); t = fix_out(v - v.mean(0), t); a, b, n = flat(v, t, 42); n = n / S; n /= np.linalg.norm(n, axis=1, keepdims=True); K2.add('paint', a * S + [0, cy, z0], b, n)
    for z in ((-.95, .30, 1.55, 2.80) if not far else (.3, 1.55)): v, t = lathe([(-.05, 1.0), (-.05, 1.022), (.05, 1.022), (.05, 1.0)], seg); v = np.stack([v[:, 1], v[:, 2], v[:, 0]], 1); a, b, n = flat(v, t, 42); w = (n * (a * [1, 1, 0])).sum() > 0; K2.add('paint2', a * S + [0, cy, z], b if w else b[:, ::-1], n if w else -n)
    for z in (-1.1, .6, 2.6): cube(K2, 'trim', -.80, .80, 1.0, 1.30, z - .06, z + .06)
    u = np.linspace(-.30, .40, 6); # the name follows the round side
    for q in (-1, 1): g = np.array([[q * (np.cos(a) * 1.146), cy + np.sin(a) * .845, z] for a in u for z in ((.45, 2.65) if q < 0 else (2.65, .45))]); i = np.arange(5) * 2; b = np.concatenate([np.stack([i, i + 1, i + 3], 1), np.stack([i, i + 3, i + 2], 1)]); nn = np.array([[q * np.cos(a) / 1.14, np.sin(a) / .84, 0] for a in u for _ in (0, 1)]); nn /= np.linalg.norm(nn, axis=1, keepdims=True); K2.add('brand', g, b, nn, np.array([[x, (a + .30) / .70] for a in u for x in (0, 1)]))
    put(K2, decal(z1 + .008, 1.55, 2.02, -.72, .72, 'brand', 0)); K2.add('steel', *tube([[0, 1.28, z1 - .05], [0, 1.15, z1 + .12], [0, .92, z1 + .17]], .075, 9 if not far else 5)); rear(K, K2, z1 + .02, .80, far, 1.12)
    if not far:
        cube(K2, 'steel', -.36, .36, cy + .845, cy + .885, -.9, 2.9)
        for z in (.1, 1.9): lathed(K2, 'steel', [(.12, .0), (.12, .24), (.09, .28), (.0, .28)], (0, cy + .84, z), 'y', 16); K2.add('chrome', *tube([[-.16, cy + .99, z], [.16, cy + .99, z]], .014, 5))
        for x in (.62, .92): K2.add('steel', *tube([[x, .86, z1 + .03], [x, 2.55, z1 - .06], [x * .9, 2.72, z1 - .5]], .016, 5))
        for y in np.arange(1.0, 2.6, .28): K2.add('steel', *tube([[.62, y, z1 + .02], [.92, y, z1 + .02]], .012, 4))
        lathed(K2, 'caliper', [(.02, .0), (.02, .07), (.0, .07)], (0, 1.16, z1 + .20), 'z', 10); p = [[1.16, 1.18, z] for z in np.linspace(-1.2, 3.1, 12)]; K.add('rubber', *tube([[1.02, 1.12 + .05 * np.sin(i), p_[2]] for i, p_ in enumerate(p)], .05, 6)); K2.add('steel', *pillow(-1.05, -.66, .50, .92, -.7, .2, .08, 3))
        K2.add('plate', [[.26, .56, zf - .106], [-.26, .56, zf - .106], [-.26, .68, zf - .106], [.26, .68, zf - .106]], [[0, 1, 2], [0, 2, 3]], [[0, 0, -1]] * 4, [[0, 0], [1, 0], [1, 1], [0, 1]])
    wheels_(K2, W, .46, .27, [('front', -2.45, .28, .97), ('rear', 1.75, .50, .88)], far); K.mirror().merge(K2); return K, W


def trailer(far):
    """A container on a long trailer, doors and lock bars at the back."""
    K, K2, W = Kit(), Kit(), {}; zf = -5.48; cab(K, K2, zf, far, 'paint2', 'trim', hw=1.20, y0=.72, y1=2.98, d=1.95, crown=False, slope=.07); z0, z1, y0, y1, hw = -3.10, 5.42, 1.32, 3.94, 1.22
    if not far: # steel side: folded in and out every 28 cm
        n = 30; zs = np.linspace(z0 + .12, z1 - .12, n * 4 + 1); dx = np.tile([0, 0, .036, .036], n + 1)[:n * 4 + 1]
        for q in (-1, 1): p = np.stack([q * (hw - dx), zs], 1); v = np.array([[x, y, z] for x, z in p for y in (y0 + .14, y0 + .32, y1 - .28, y1 - .10)]); i = np.concatenate([np.arange(n * 4) * 4 + j for j in range(3)]); t = np.concatenate([np.stack([i, i + 1, i + 5], 1), np.stack([i, i + 5, i + 4], 1)]); t = t if q < 0 else t[:, ::-1]; f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); t = t if (f[:, 0] * q).sum() > 0 else t[:, ::-1]; K2.add('paint', *flat(v, t, 8))
        for q in (-1, 1): cube(K2, 'paint', q * hw - .05, q * hw + .01, y0, y0 + .15, z0, z1); cube(K2, 'paint', q * hw - .05, q * hw + .01, y1 - .11, y1, z0, z1); [cube(K2, 'paint', q * hw - .05, q * hw + .012, y0, y1, a, b) for a, b in ((z0, z0 + .13), (z1 - .13, z1))]
        cube(K2, 'paint', -hw, hw, y1 - .03, y1, z0, z1); cube(K2, 'paint', -hw, hw, y0, y1, z0, z0 + .05); cube(K2, 'paint', -hw + .02, hw - .02, y0, y1, z1 - .07, z1 - .02); cube(K2, 'gap', -.008, .008, y0 + .1, y1 - .1, z1 - .03, z1 - .016)
        for y in (y0 + .06, y1 - .06): cube(K2, 'paint', -hw, hw, y - .06, y + .06, z1 - .06, z1 + .015)
        for q in (-1, 1): # door ribs, lock bars and their handles
            for y in np.linspace(y0 + .45, y1 - .45, 5): cube(K2, 'paint', min(q * .10, q * 1.12), max(q * .10, q * 1.12), y - .07, y + .07, z1 - .03, z1 - .005)
            for x in (.28, .88): K2.add('chrome', *tube([[q * x, y0 + .08, z1 + .035], [q * x, y1 - .08, z1 + .035]], .019, 6)); cube(K2, 'steel', q * x - .16 * (x > .5) * q - .05, q * x + .05, y0 + .88, y0 + .94, z1 + .02, z1 + .06) if q > 0 else cube(K2, 'steel', q * x - .05, q * x + .05 + .16 * (x > .5), y0 + .88, y0 + .94, z1 + .02, z1 + .06); [cube(K2, 'steel', q * x - .05, q * x + .05, y - .03, y + .03, z1 - .01, z1 + .045) for y in (y0 + .22, y1 - .22)]
    else: cube(K2, 'paint', -hw, hw, y0, y1, z0, z1)
    put(K2, decal(-hw - .004 - .003, 2.72, 3.52, -2.2, 1.6, 'brand', 3), decal(hw + .007, 2.72, 3.52, -2.2, 1.6, 'brand', 2))
    for q in (-1, 1): cube(K2, 'trim', q * .46 - .07, q * .46 + .07, .92, y0, -3.4, z1); cube(K2, 'trim', q * 1.16 - .03, q * 1.16 + .03, 1.16, y0, z0, z1)
    cube(K2, 'trim', -1.0, 1.0, .62, 1.0, zf + 1.9, -2.3); rear(K, K2, z1 + .0, .96, far, 1.20)
    if not far:
        for q in (-1, 1): cube(K2, 'steel', q * .80 - .05, q * .80 + .05, .32, 1.2, -.9, -.78); K2.add('steel', *pillow(*((.62, 1.12) if q > 0 else (-1.12, -.62)), .52, .96, -3.5, -2.9, .10, 3))
        for z in (-.2, 1.0): [cube(K2, 'white1', q * 1.19, q * 1.20, 1.18, 1.26, z, z + .5) for q in (-1, 1)]
        cube(K2, 'paint2', -1.1, 1.1, 2.98, 3.34, zf + .55, zf + 1.3); K2.add('plate', [[.26, .56, zf - .106], [-.26, .56, zf - .106], [-.26, .68, zf - .106], [.26, .68, zf - .106]], [[0, 1, 2], [0, 2, 3]], [[0, 0, -1]] * 4, [[0, 0], [1, 0], [1, 1], [0, 1]])
    wheels_(K2, W, .49, .29, [('front', -4.55, .30, 1.02), ('drive', -2.55, .52, .92), ('t1', 2.55, .52, .92), ('t2', 3.65, .52, .92), ('t3', 4.72, .52, .92)], far); K.mirror().merge(K2); return K, W


def st():
    """Lal Pari, the red State Transport bus: bags on the roof, ladder at the back."""
    L = 10.2; d = dict(doors=[(-4.30, -3.45)])
    def extra(far):
        z0, z1 = -L / 2, L / 2; o = sides(d, .48, 2.45, far) + [decal(z0 + .052, 2.56, 2.80, -.74, .74, 'board', 1), decal(z1 + .004, 2.50, 2.72, -.60, .60, 'board', 0)]; K = Kit()
        for q in (-1, 1): K.add('steel', *tube([[q * .92, 3.03, -2.4], [q * .95, 3.30, -2.4], [q * .95, 3.30, 4.1], [q * .92, 3.0, 4.1]], .018, 5 if not far else 3))
        for i, (x, z, w, l, h_, m) in enumerate([(-.45, -1.6, .55, .8, .34, 'canvas'), (.35, -1.5, .6, .7, .26, 'leather'), (.0, -.6, .9, .6, .42, 'sack'), (-.5, .3, .5, .7, .30, 'case'), (.4, .4, .55, .9, .36, 'sack'), (-.2, 1.3, .8, .7, .30, 'tarpb'), (.5, 1.5, .4, .5, .5, 'canvas'), (-.4, 2.3, .6, .8, .36, 'sack'), (.35, 2.6, .6, .6, .28, 'leather'), (0, 3.4, .9, .7, .32, 'canvas')]): K.add(m, *pillow(x - w / 2, x + w / 2, 3.04, 3.06 + h_, z - l / 2, z + l / 2, .10, 2 if not far else 1))
        if not far:
            for z in np.linspace(-2.4, 4.1, 8): K.add('steel', *tube([[-.95, 3.30, z], [-.94, 3.05, z], [.94, 3.05, z], [.95, 3.30, z]], .012, 4))
            for x in (.62, .96): K.add('steel', *tube([[x, .78, z1 + .10], [x, 2.92, z1 + .02], [x, 3.18, z1 - .35]], .016, 5))
            for y in np.arange(.95, 2.95, .27): K.add('steel', *tube([[.62, y, z1 + .09 - .035 * (y - .95)], [.96, y, z1 + .09 - .035 * (y - .95)]], .012, 4))
            o += arms(-5.02, 2.55, -5.30, 1.98)
        return o + [(m, v, t, n) for m, ps in K.m.items() for v, t, n, _ in ps]
    return Coach(**{**coach, **dict(L=L, H=3.06, WF=-2.55, WR=2.60, bands=(1.02, 1.24), lean=(BY + [3.2], [.030, .012, 0, 0, .001, .006, .018, .040, .06]), plan=([-5.1, -4.5, -3.4, 0, 3.4, 4.6, 5.1], [.980, .997, 1, 1, 1, .998, .985]), hood=([-5.3, -5.0, -4.5, 0, 4.5, 5.0, 5.3], [2.90, 2.96, 3.02, 3.04, 3.02, 2.98, 2.94]), nlean=([.3, .5, .8, 1.1, 1.5, 2.0, 2.5, 2.9, 3.2], [.040, .010, 0, .004, .020, .046, .080, .115, .15]), tlean=([.3, .5, .8, 1.1, 1.6, 2.2, 2.8, 3.2], [.040, .012, 0, .002, .008, .018, .034, .06]),
        win=dict(cowl=[[.03, 1.30, .03], [1.02, 1.30, .08], [1.0, 2.44, .08], [.03, 2.46, .03]], screen=[[.055, 1.35, .03], [.97, 1.35, .08], [.95, 2.38, .07], [.055, 2.40, .03]], rearb=[[-.1, 2.40, 0], [.80, 2.40, .05], [.80, 2.80, .05], [-.1, 2.80, 0]], rear=[[-.1, 1.62, 0], [.56, 1.62, .08], [.56, 2.26, .08], [-.1, 2.26, 0]], side1=panes(-3.35, 4.85, 9, 1.40, 2.26, .11, .05), side2=panes(-4.85, -4.36, 1, 1.30, 2.34),
            lampf=[[.70, .74, .08], [1.04, .74, .08], [1.04, 1.0, .08], [.70, 1.0, .08]], grille=[[-.1, 1.00, 0], [.56, 1.00, .04], [.56, .70, .04], [-.1, .70, 0]], intake=[[-.1, .58, 0], [1.20, .58, .03], [1.20, .42, .03], [-.1, .42, 0]], tailp=[[.98, .80, .03], [1.14, .80, .03], [1.14, 1.0, .03], [.98, 1.0, .03]], tailp2=[[.99, .66, .01], [1.13, .66, .01], [1.13, .74, .01], [.99, .74, .01]], btrim=[[-.1, .56, 0], [1.42, .56, .03], [1.42, .34, .03], [-.1, .34, 0]]),
        gaps=[[[-4.8, .66], [0, .66], [4.8, .66]], [[2.0, .70], [2.0, 1.0]], [[3.4, .70], [3.4, 1.0]], [[4.7, .70], [4.7, 1.0]]], mirror=(1.38, 2.0, -5.43), plates=[(.50, .52, .12, False), (.68, .52, .12, True)], beams=[(.87, .87, .085)], glow=[], strips=[('chrome', (0, .54, y, y + .022, .010)) for y in (.75, .81, .87, .93)], extra=extra)})


if __name__ == '__main__':
    name, far = sys.argv[1], len(sys.argv) > 2 and sys.argv[2] == 'far'; T0 = time.time(); out = f't_{name}' + ('_far' if far else '')
    if name == 'st': c = st(); K = body(c, .025 if not far else .05, 2000 if not far else 340, .006 if not far else .03); K, W = finish(c, K, far)
    else: K, W = globals()[name](far)
    K.save(WORK + f'/{out}.npz'); pickle.dump(W, open(WORK + f'/{out}.wheels', 'wb')); q = K.tris(); print(name, sum(q.values()), q, round(time.time() - T0, 1), 's')
