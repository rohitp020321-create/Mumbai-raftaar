"""Builds the Bijli V12 from its shape: python make_bijli.py [cell size] [triangles] -> bijli.npz"""
import sys, time, numpy as np
import bijli as B
from bijli import *
from carkit import *
from wheels import wheel

h = float(sys.argv[1]) if len(sys.argv) > 1 else .010; TRIS = int(sys.argv[2]) if len(sys.argv) > 2 else 16000; OUT = sys.argv[3] if len(sys.argv) > 3 else 'bijli'; T0 = time.time(); say = lambda *a: print(*a, round(time.time() - T0, 1), 's', flush=True)
import hashlib, os
_src = open(HERE + '/make_bijli.py').read(); _key = hashlib.md5((open(HERE + '/bijli.py').read() + open(HERE + '/clay.py').read() + _src[_src.index('f3 = lambda'):_src.index('# ---- panel gaps')] + str((h, TRIS))).encode()).hexdigest()[:12]; _keep = WORK + f'/skin_{_key}.pkl'
f3 = lambda x, y, z: B.solid(x, y, z)
import pickle


def make_skin():
    v, t = mesh(f3, B.BOX, h); v, n = snap(f3, v, 2); v, t, s, _, (n,) = split(v, t, v[:, 0] - 1e-5, (n,)); v, t, (n,) = compact(v, t[s], (n,)); edge = v[:, 0] < 2e-5; v[edge, 0] = 0; n[edge, 0] = 0; n /= np.linalg.norm(n, axis=1, keepdims=True); say('skin', len(t))

    # ---- outlines of the glass, seen from above (x, z) or from the side (z, y)
    SCREEN = outline([[-.06, -.902, 0], [.28, -.868, .2], [.515, -.772, .14], [.640, -.660, .035], [.606, -.535, .08], [.553, -.365, .10], [.487, -.155, .04], [.25, -.122, .2], [-.06, -.136, 0]])
    COWL = outline([[-.06, -1.000, 0], [.28, -.965, .2], [.54, -.860, .14], [.672, -.700, .04], [.628, -.535, .08], [.575, -.365, .10], [.505, -.130, .05], [.25, -.096, .2], [-.06, -.110, 0]])
    SIDEG = outline([[-.625, .846, .012], [-.2, .856, .3], [.36, .872, .2], [.600, .912, .012], [.470, .985, .06], [.230, 1.030, .12], [-.040, 1.036, .10], [-.30, .982, .15]])
    RWIN = outline([[-.05, .880, 0], [.375, .880, .03], [.350, 1.030, .05], [-.05, 1.045, 0]])


    def regions(v):
        """name, signed size (positive inside), what it may cover"""
        x, y, z = v.T; o, f, c = B.solid(x, y, z, True); cut = lambda k, s=.0045: -f + (c[k] if k == 'belly' else -c[k]) - s
        black = np.max([cut(k) for k in ('wells', 'duct', 'vent', 'frontl', 'frontm', 'corner', 'belly', 'bay')], 0); up = y > .74; top = (z > -1.2) & (z < .1) & (y > .70)
        ws, cw = poly_dist(x, z, SCREEN), poly_dist(x, z, COWL); ws, cw = np.where(top, ws, -.05), np.where(top, cw, -.05)
        sg = np.where((x > .35) & up, poly_dist(z, y, SIDEG), -.05); wall = np.abs((.585 + .55 * (1.0 - y)) - z); rw = np.where((z > .45) & (z < .75) & (x < B.GAPW(z) + .02), np.minimum(poly_dist(x, y, RWIN), .012 - wall), -.05)
        lp = np.where((z < -1.55) & (y > .42), poly_dist(x, z, B.LAMP), -.05); return dict(black=black, panel=cut('tail'), cowl=cw, screen=ws, sidetrim=sg + .016, side=sg, rear=rw, lamp=lp, pillar=np.minimum(sg - .0, .009 - np.abs(z - (.275 + .35 * (y - .88)))))


    def calm(v, t, g, near=.03, rounds=6):
        """Even out a region's border so it does not wobble with the mesh."""
        k = (np.abs(g[t]) < near).any(1); e = t[k][:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2); c = np.zeros(len(v)); np.add.at(c, e[:, 0], 1); np.add.at(c, e[:, 1], 1); g = g.copy()
        for _ in range(rounds): a = np.zeros(len(v)); np.add.at(a, e[:, 0], g[e[:, 1]]); np.add.at(a, e[:, 1], g[e[:, 0]]); g = np.where(c > 0, g * .4 + .6 * a / np.maximum(c, 1), g)
        return g


    mat = np.full(len(t), 'paint', object)
    for name, to, over in (('black', 'trim', 'paint'), ('panel', 'panel', 'paint'), ('cowl', 'gloss', 'paint'), ('screen', 'glass', 'gloss'), ('sidetrim', 'gloss', 'paint'), ('side', 'glass', 'gloss'), ('pillar', 'gloss', 'glass'), ('rear', 'glass', 'trim'), ('lamp', 'pocket', 'paint')):
        g = regions(v)[name]; g = calm(v, t, g) if name in ('black', 'panel') else g; m = len(v); v, t, s, par, (n,) = split(v, t, g, (n,)); mat = mat[par]; mat[s & (mat == over)] = to
    k = np.linalg.norm(n, axis=1, keepdims=True); n = n / k; say('regions', {m: int((mat == m).sum()) for m in set(mat)})

    # ---- glass sits a little lower than its frame; lamps are deep
    g = regions(v); dep = lambda q, d, w: d * smooth(q / w); lens_v = v.copy(); lens_n = n.copy(); lens = t[mat == 'pocket']
    inn = np.maximum.reduce([dep(g['screen'], .0035, .010), dep(g['side'], .0035, .010), dep(g['rear'], .004, .010)]); lp = dep(g['lamp'], 1, .012); v = v - n * inn[:, None] + np.array([-.10, -.62, .55]) * (.052 * lp)[:, None]
    moved = (inn > 1e-6) | (lp > 1e-6); m = normals(v, t); near = np.zeros(len(v), bool); near[t[moved[t].any(1)].ravel()] = True; n = np.where(near[:, None], m, n); n[v[:, 0] == 0, 0] = 0; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    K = Kit(); parts, log = slim_parts(v, t, n, mat, TRIS); say('slim', log)
    def rest(name, target, err=.04):
        """Hidden or dark skins need far fewer triangles. Shared borders stay put."""
        a, b, c, _ = parts[name]; other = np.concatenate([parts[m][0] for m in parts if m != name]); near = set(map(tuple, np.round(other, 6))); lock = np.array([tuple(q) in near for q in np.round(a, 6)]); o, l = slim(a, b, c, target, err, [.12] * 3, lock); a, o, (c,) = compact(a, o, (c,)); parts[name] = (a, o, c, None); say(name, l)
    rest('trim', 1500 if TRIS > 9000 else 500)
    for m, (a, b, c, _) in parts.items(): K.add(m, a, b, c)
    q = slim_parts(lens_v, lens, lens_n, np.full(len(lens), 'lens', object), 500)[0]['lens']; K.add('lens', q[0] - q[2] * .0015, q[1], q[2])

    pickle.dump(K.m, open(_keep, 'wb')); return K.m


K = Kit(); K.m = pickle.load(open(_keep, 'rb')) if os.path.exists(_keep) else make_skin(); say('skin ready')
skinf = lambda x, y, z: B.skin(np.abs(x), y, z)[0]
# ---- panel gaps, drawn as thin strips on the skin
side = lambda p, k=70: drop(skinf, *(lambda q: (q[:, 1], q[:, 0]))(spline(p, k)), 0, 1.06); above = lambda p, k=60: drop(skinf, *(lambda q: (q[:, 0], q[:, 1]))(spline(p, k)), 1, 1.18)
for p in (side([[-.70, .795], [-.765, .66], [-.775, .50], [-.755, .36], [-.690, .245], [-.60, .205]], 60), side([[-.60, .205], [-.2, .196], [.2, .196], [.50, .206]], 40), side([[.50, .206], [.555, .32], [.565, .44], [.555, .56]], 30),
          above([[.0, -2.085], [.25, -2.07], [.44, -2.01], [.545, -1.86], [.565, -1.60], [.545, -1.30], [.520, -1.08]], 90), side([[1.745, .46], [1.84, .515], [1.98, .545], [2.06, .555]], 30), side([[-1.80, .46], [-1.86, .505], [-1.90, .545]], 16)): K.add('gap', *ribbon(skinf, p))

# ---- engine cover: slats like roof tiles
for i, z in enumerate(np.linspace(.735, 1.735, 9)):
    w = B.GAPW(z) + .25 * (B.ROOF(z) - .9) - .012; top = B.ROOF(z) - .052 - .012 * (i / 8); rings = []
    for x in np.linspace(-.01, w, 7):
        c = top - .05 * x * x; L, H, a = .104, .0075, .20; rr = round_rect(L, H * 2, .0035, 2); ca, sa = np.cos(a), np.sin(a); rings.append(np.stack([np.full(len(rr), x), c + rr[:, 1] * ca - rr[:, 0] * sa * .9, z + rr[:, 0] * ca + rr[:, 1] * sa], 1))
    a, b = loft(rings); a[:, 0] = np.maximum(a[:, 0], 0); K.add('carbon', *flat(a, fix_out(a - a.mean(0), b), 40))

# ---- tail: lamps in the shape of a bolt, badge, plate, pipes, diffuser
back = lambda x, y, d=.035: B.Z1 - B.TAIL(x) - B.TLEAN(y) - d
def strip(p, w, hh, out, d=.035, m='tail', n=40, up=(0, 1, 0)):
    q = spline(p, n) if len(p) > 2 else np.linspace(p[0], p[1], n); x, y = q.T; K.add(m, *flat(*sweep(np.stack([x, y, back(x, y, d) + out], 1), round_rect(hh, w, min(hh, w) * .4, 3), up), 40))
strip([[.868, .724], [.47, .694]], .018, .020, .004, n=14); strip([[.475, .700], [.600, .656]], .018, .020, .004, n=8, up=(0, .7, .1)); strip([[.606, .661], [-.02, .640]], .018, .020, .004, n=18)
font = HERE + '/../../../fonts/teko-latin-700-normal.woff2'; a, b, c = letters('BIJLI V12', font, .088, .0025, .35); K2 = Kit(); K2.add('chrome', a + [0, .598, 0], b, c)
K2.m['chrome'] = [(np.stack([q[0][:, 0], q[0][:, 1], back(np.abs(q[0][:, 0]), q[0][:, 1]) + q[0][:, 2] + .002], 1), q[1], q[2], q[3]) for q in K2.m['chrome']]
px, py, pw, ph = 0, .520, .500, .100; rr = round_rect(pw, ph, .010, 4); zc = float(back(np.array([0.]), np.array([py]))[0]) + .016; rings = [np.stack([rr[:, 0], rr[:, 1] + py, np.full(len(rr), zc + q)], 1) for q in (-.012, 0)]; a, b = loft(rings); K2.add('trim', *flat(a, fix_out(a - a.mean(0), b), 40))
K2.add('plate', [[-pw / 2 + .006, py - ph / 2 + .006, zc + .001], [pw / 2 - .006, py - ph / 2 + .006, zc + .001], [pw / 2 - .006, py + ph / 2 - .006, zc + .001], [-pw / 2 + .006, py + ph / 2 - .006, zc + .001]], [[0, 1, 2], [0, 2, 3]], [[0, 0, 1]] * 4, [[0, 0], [1, 0], [1, 1], [0, 1]])
zf = B.Z0 + .006; r2 = round_rect(.44, .090, .010, 4); rings = [np.stack([r2[:, 0], r2[:, 1] + .345, np.full(len(r2), zf + .010 - q)], 1) for q in (.020, 0)]; a, b = loft(rings); K2.add('trim', *flat(a, fix_out(a - a.mean(0), b), 40))
K2.add('plate', [[.214, .305, zf - .0105], [-.214, .305, zf - .0105], [-.214, .385, zf - .0105], [.214, .385, zf - .0105]], [[0, 1, 2], [0, 2, 3]], [[0, 0, -1]] * 4, [[0, 0], [1, 0], [1, 1], [0, 1]])
c = drop(skinf, np.array([0.]), np.array([-2.135]), 1, 1.18)[0]; a, b = lathe([(0, .030), (.004, .029), (.005, .0)], 20); a = np.stack([a[:, 1], a[:, 0], a[:, 2]], 1); a[:, 1] -= a[:, 2] * 0; a = a @ np.array([[1, 0, 0], [0, np.cos(.52), -np.sin(.52)], [0, np.sin(.52), np.cos(.52)]]).T; K2.add('chrome', *flat(a + c, fix_out(a + [0, .02, 0], b), 40))
for x in (.062, .172):
    a, b = lathe([(-.16, .030), (.006, .034), (.016, .036), (.020, .0385), (.016, .041), (.0, .0415), (-.10, .0415)], 28); a = np.stack([a[:, 2], a[:, 1], a[:, 0]], 1); z = float(back(np.array([x]), np.array([.415]))[0]) + .030; a += [x, .415, z]; b = b[:, ::-1]; w = (b < 56).all(1); K.add('dark', *flat(a, b[w], 40)); K.add('chrome', *flat(a, b[~w], 40))
bz = lambda y: 1.60 + (y - .100) / .40
for x, z1, y0 in ((.0, 2.185, .118), (.215, 2.18, .118), (.425, 2.165, .120), (.625, 2.12, .124)):
    o = np.array([[1.52, .118], [1.62, y0], [1.86, y0 + .004], [z1 - .07, y0 + .085], [z1 - .03, y0 + .125], [z1 - .035, .100 + (z1 - .035 - 1.60) * .40 + .012], [1.64, .122]]); r = [np.stack([np.full(len(o), x + q), o[:, 1], o[:, 0]], 1) for q in (-.005, .005)]; a, b = loft(r); a[:, 0] = np.maximum(a[:, 0], 0); K.add('dark', *flat(a, fix_out(a - a.mean(0), b), 30))

# ---- wing on two slim posts
def foil(c, th, n=12):
    u = .5 - .5 * np.cos(np.linspace(0, np.pi, n)); y = 5 * th * (.2969 * np.sqrt(u) - .126 * u - .3516 * u ** 2 + .2843 * u ** 3 - .1036 * u ** 4); m = -.06 * (1 - (2 * u - .8) ** 2); return np.concatenate([np.stack([u * c, (m + y) * c], 1), np.stack([u * c, (m - y) * c], 1)[::-1][1:-1]])
xs = np.r_[np.linspace(0, .70, 11), .77, .815]; rings = []
for x in xs:
    o = foil(.245 - .05 * (x / .815) ** 2, .115); a = -.17; y0 = .985 + .016 * np.cos(x / .815 * np.pi) ; z0 = 1.955 + .05 * (x / .815) ** 2; rings.append(np.stack([np.full(len(o), x), y0 + o[:, 1] * np.cos(a) - o[:, 0] * np.sin(a), z0 + o[:, 0] * np.cos(a) + o[:, 1] * np.sin(a)], 1))
a, b = loft(rings); K.add('carbon', *flat(a, fix_out(a - a.mean(0), b), 40))
o = np.array([[1.985, .925], [2.235, .948], [2.245, 1.050], [2.14, 1.052], [1.995, .985]]); r = [np.stack([np.full(5, .815 + q), o[:, 1], o[:, 0]], 1) for q in (0, .008)]; a, b = loft(r); K.add('carbon', *flat(a, fix_out(a - a.mean(0), b), 30))
sec = lambda w, l: np.array([[w * np.cos(q), l * np.sin(q)] for q in np.linspace(0, 2 * np.pi, 10, endpoint=False)]); p = spline([[.43, .78, 1.955], [.43, .86, 1.985], [.43, .935, 2.035], [.43, .985, 2.085]], 9); a, b = sweep(p, sec(.007, .050), up=(0, 0, 1)); K.add('carbon', *flat(a, b, 45))

# ---- headlamps: two projectors and a bolt of light, in the pocket
def onfloor(x, z, up=.0): p = drop(skinf, np.array([x]), np.array([z]), 1, 1.18)[0]; return p + np.array([-.10, -.62, .55]) * .052 + [0, up, 0]
for x, z in ((.665, -1.872), (.752, -1.772)):
    c = onfloor(x, z, .022); a, b = lathe([(-.022, .0), (-.030, .012), (-.026, .0205), (-.018, .024), (-.022, .0275), (.03, .0275)], 22); w = (b < 66).all(1); a = np.stack([a[:, 1], a[:, 2], a[:, 0]], 1); a = a @ np.array([[np.cos(.32), 0, np.sin(.32)], [0, 1, 0], [-np.sin(.32), 0, np.cos(.32)]]).T * 1.0 + c; K.add('white', *flat(a, fix_out(a - a.mean(0), b)[w], 50)); K.add('chrome', *flat(a, fix_out(a - a.mean(0), b)[~w], 50))
p = np.array([onfloor(x, z, .016) for x, z in spline([[.585, -1.955], [.70, -1.915], [.795, -1.835]], 12)]); K.add('drl', *flat(*sweep(p, round_rect(.010, .008, .003, 2)), 40)); p = np.array([onfloor(x, z, .018) for x, z in spline([[.795, -1.835], [.812, -1.755], [.868, -1.668]], 9)]); K.add('drl', *flat(*sweep(p, round_rect(.010, .008, .003, 2)), 40))

# ---- front splitter, side blades, mirrors, wiper
xs = np.linspace(0, .90, 22); z = B.Z0 + B.NOSE(xs) + B.NLEAN(.12) ; rings = []
for x, q in zip(xs, z): rings.append(np.array([[x, .098, q + .16], [x, .098, q - .030], [x, .106, q - .036], [x, .112, q - .030], [x, .118, q + .16]]))
a, b = loft(rings); K.add('carbon', *flat(a, fix_out(a - a.mean(0), b), 35))
zs = np.linspace(-.93, .90, 20); rings = []
for q in zs: w = float(B.SIDE.at(.12, q)); e = .030 * smooth((q + .93) / .3); rings.append(np.array([[w - .06, .096, q], [w + e, .096, q], [w + e + .004, .104, q], [w + e, .112, q], [w - .06, .135, q]]))
a, b = loft(rings); K.add('carbon', *flat(a, fix_out(a - a.mean(0), b), 35))
def mirror(x, y, z):
    x, y, z = x - .945, y - .915 - .10 * (x - .945), z + .500; r = ((np.abs(x) / .092) ** 2.8 + (np.abs(y) / .047) ** 2.8 + (np.abs(z + .012) / .078) ** 2.2) ** (1 / 2.6); d = (r - 1) * .045; return rmax(d, z - .032, .008)
a, b = mesh(mirror, ((.83, 1.06), (.84, 1.00), (-.62, -.44)), .005); a, c = snap(mirror, a, 2); a, b, s, par, (c,) = split(a, b, (a[:, 2] + .500 - .0295), (c,)); mm = np.where(s, 'mirror', 'paint').astype(object); a, b, s, par, (c,) = split(a, b, .905 + .10 * (a[:, 0] - .945) - a[:, 1], (c,)); mm = mm[par]; mm[s & (mm == 'paint')] = 'gloss'; q = slim_parts(a, b, c, mm, 460 if TRIS > 9000 else 160, .02)[0]
for m in q: K.add(m, *q[m][:3])
p = spline([[.715, .838, -.455], [.80, .866, -.480], [.880, .897, -.500]], 6); K.add('gloss', *flat(*sweep(p, sec(.024, .008)[:, ::-1]), 50))
p = drop(skinf, *np.array(spline([[-.34, -.885], [-.05, -.865], [.22, -.800], [.33, -.700]], 16)).T, 1, 1.18) + [0, .010, 0]; K2.add('trim', *flat(*sweep(p, round_rect(.014, .010, .003, 2)), 40))

# ---- what you can make out through the glass
def seat(x, y, z):
    x = np.abs(x - .34); base = rmax(rmax(x - .235, np.abs(y - .36) - .09, .05), np.abs(z - .02) - .25, .05); k = z - .30 - .30 * (y - .45); bk = rmax(rmax(x - .225 + .10 * np.maximum(y - .78, 0) * 3, np.abs(k) - .060, .05), np.maximum(y - .985, .33 - y), .06); return rmin(base, bk, .05)
a, b = mesh(seat, ((.06, .62), (.24, 1.01), (-.27, .58)), .012); a, c = snap(seat, a, 2); q = slim_parts(a, b, c, np.full(len(b), 'seat', object), 500, .03)[0]['seat']; K.add('seat', *q[:3])
tub = np.array([[-.70, .68], [-.70, .22], [.46, .22], [.56, .84]]); r = [np.stack([np.full(4, x), tub[:, 1], tub[:, 0]], 1) for x in (0, .70)]; a = np.concatenate(r); b = np.array([[0, 4, 1], [1, 4, 5], [1, 5, 2], [2, 5, 6], [2, 6, 3], [3, 6, 7]]); m = flat(a, b, 30); fn = np.cross(a[b[:, 1]] - a[b[:, 0]], a[b[:, 2]] - a[b[:, 0]]); b = b if (fn * (np.array([0, .6, 0]) - a[b[:, 0]])).sum() > 0 else b[:, ::-1]; K.add('seat', *flat(a, b, 30))
a, b = loft([np.stack([np.full(6, x), np.array([.60, .60, .74, .795, .79, .70]) - .03 * (x / .7) ** 2, np.array([-.40, -.86, -.86, -.72, -.50, -.40])], 1) for x in (0, .35, .70)]); K.add('seat', *flat(a, fix_out(a - a.mean(0), b), 40))
say('parts', K.tris()); K.mirror().merge(K2)
# the wheel is on the right, as in India; someone is driving
th = np.linspace(0, 2 * np.pi, 20); ring = np.stack([.34 + .17 * np.cos(th), .745 + .155 * np.sin(th), -.315 - .06 * np.sin(th)], 1)[:-1]; a = np.concatenate([ring, ring[:1]]); K.add('trim', *flat(*sweep(a, sec(.012, .012), up=(0, .3, 1), caps=False), 60))
def man(x, y, z):
    q = np.sqrt((x - .34) ** 2 + ((y - .905) * .92) ** 2 + (z - .165) ** 2) - .108; b = rmax(np.sqrt(((x - .34) / 1.45) ** 2 + (z - .20 - .2 * (y - .6)) ** 2) - .125, np.maximum(y - .80, .40 - y), .07); return rmin(q, b, .03)
a, b = mesh(man, ((.12, .56), (.36, 1.05), (.0, .42)), .012); a, c = snap(man, a, 2); q = slim_parts(a, b, c, np.where(a[b].mean(1)[:, 1] > .80, 'white0', 'seat').astype(object), 420, .03)[0]
for m in q: K.add('helmet' if m == 'white0' else 'seat', *q[m][:3])
W = {}
for nm, zc, w, rr, rd in (('front', WF, .265, .258, .190), ('rear', WR, .335, .262, .185)):
    k, s = wheel(R, w, rr, rd, 4200 if TRIS > 9000 else 1100, 60 if TRIS > 9000 else 30); W[nm] = (k, s, w, zc)
    for sgn in (1, -1): K.merge(Kit().merge(k).merge(s), (sgn * (.972 - w / 2), R, zc), sgn < 0)
say('all', K.tris(), sum(K.tris().values())); K.save(WORK + '/' + OUT + '.npz'); import pickle; pickle.dump({n: (k.m, s.m, w, z) for n, (k, s, w, z) in W.items()}, open(WORK + '/' + OUT + '.wheels', 'wb'))
