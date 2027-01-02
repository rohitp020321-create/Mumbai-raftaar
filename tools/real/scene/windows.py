"""A sheet of windows, doors and shopfronts as they look by daylight and with the lights on: python windows.py out_folder [spp]
   win-c.webp colour by soft daylight; win-l.webp red = lights on, green = glass. windows.json: where each one is, in metres and picture units."""
import sys, json, time, numpy as np, bpy, os
WORK = os.path.abspath(os.environ.get('WORK') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'work')); os.makedirs(WORK, exist_ok=True); out = sys.argv[1]; SPP = int(sys.argv[2]) if len(sys.argv) > 2 else 48; PX = 64; N = 1024; T0 = time.time(); R = np.random.default_rng(4); parts = {}; spots = {}; lamps = []
CUBE = np.array([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], float); CT = np.array([[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]])
O = [0, 0]


COUNT = {}
def mesh(m, v, t): V, F = parts.setdefault(m, ([], [])); k = COUNT.get(id(V), 0); COUNT[id(V)] = k + len(v); V.append(np.asarray(v, float) + [O[0], O[1], 0]); F.append(np.asarray(t) + k)
def box(m, x0, x1, y0, y1, z0, z1): mesh(m, CUBE * [x1 - x0, y1 - y0, z1 - z0] + [x0, y0, z0], CT)
def frame(m, x0, x1, y0, y1, z0, z1, w): box(m, x0, x1, y0, y0 + w, z0, z1); box(m, x0, x1, y1 - w, y1, z0, z1); box(m, x0, x0 + w, y0 + w, y1 - w, z0, z1); box(m, x1 - w, x1, y0 + w, y1 - w, z0, z1)
def quad(m, a, b, c, d): mesh(m, [a, b, c, d], [[0, 1, 2], [0, 2, 3]])
def glass(x0, x1, y0, y1, z): quad('glass', (x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z))
def curtain(m, x0, x1, y0, y1, z, folds=14, a=.045):
    n = folds * 6; x = np.linspace(x0, x1, n + 1); p = z + a * np.sin(np.linspace(0, folds * 2 * np.pi, n + 1)) + a * .5 * np.sin(np.linspace(0, folds * 1.37 * np.pi, n + 1) + 1); v = np.concatenate([np.stack([x, np.full(n + 1, y0), p], 1), np.stack([x, np.full(n + 1, y1), p * .6 + z * .4], 1)]); mesh(m, v, [q for i in range(n) for q in ([i, i + 1, i + n + 2], [i, i + n + 2, i + n + 1])])
def room(w, h, back='cream', deep=3.2, fan=True, lamp=1.0, y0=0):
    b, e = -.3, -deep * .8; x0, x1 = -.145, w + .145; Y0, Y1 = y0 - .145, h + .145
    for a, m in (((x0, Y0, e), back), ): quad(back, (x0, Y0, e), (x1, Y0, e), (x1, Y1, e), (x0, Y1, e))
    quad(back, (x0, Y0, b), (x0, Y0, e), (x0, Y1, e), (x0, Y1, b)); quad(back, (x1, Y0, e), (x1, Y0, b), (x1, Y1, b), (x1, Y1, e)); quad('ceiling', (x0, Y1, e), (x1, Y1, e), (x1, Y1, b), (x0, Y1, b)); quad('floor', (x0, Y0, b), (x1, Y0, b), (x1, Y0, e), (x0, Y0, e))
    for _ in range(3): k = R.uniform(.25, .6) * (x1 - x0) * .8; a = R.uniform(x0, x1 - k); H = R.uniform(.5, 1.7); box(R.choice(['wood', 'dim', 'teal']), a, a + k, Y0, Y0 + H, e, e + .5)
    for _ in range(2 if w > 1 else 0): a = R.uniform(.1, w - .6); q = R.uniform(.25, .5); box(R.choice(['dim', 'rust', 'teal', 'white']), a, a + q, h * .45, h * .45 + q * .8, e, e + .04)
    lamps.append((O[0] + w * R.uniform(.3, .7), O[1] + Y1 - .22, (b + e) * .55, lamp * w * h / 3.2))


def wall(w, h, pad=.14):  # the plaster round the hole, so the edges of each picture match the wall
    frame('plaster', -pad, w + pad, -pad, h + pad, -.30, 0, pad)
def casement(w, h, n, m, tr=.34, bars=1, cur=None, back='cream', gone=()):
    wall(w, h); room(w, h, back); frame(m, 0, w, 0, h, -.22, -.12, .06); y = h - tr if tr else h
    if tr: box(m, .06, w - .06, y - .03, y + .03, -.22, -.13)
    k = (w - .12) / n
    for i in range(n):
        x0, x1 = .06 + i * k, .06 + (i + 1) * k
        if i: box(m, x0 - .025, x0 + .025, .06, h - .06, -.215, -.125)
        if i not in gone:
            frame(m, x0 + .015, x1 - .015, .07, y - .04, -.19, -.145, .05); glass(x0 + .065, x1 - .065, .12, y - .09, -.17)
            for b in range(bars): q = .12 + (y - .21) * (b + 1) / (bars + 1); box(m, x0 + .06, x1 - .06, q - .012, q + .012, -.182, -.155)
        if tr: glass(x0 + .03, x1 - .03, y + .035, h - .07, -.17)
    for c in cur or (): curtain(c[0], c[1] * w, c[2] * w, c[3] * h, h - .05, -.42)
def steel(w, h, nx, ny, m='iron', cur=None, back='cream', sun=False):
    wall(w, h); room(w, h, back); frame(m, 0, w, 0, h, -.18, -.12, .04); glass(.04, w - .04, .04, h - .04, -.155)
    for i in range(1, nx): box(m, w * i / nx - .012, w * i / nx + .012, .04, h - .04, -.17, -.135)
    for j in range(1, ny): box(m, .04, w - .04, h * j / ny - .012, h * j / ny + .012, -.17, -.135)
    if sun:  # Deco rising sun in the top lights
        for a in np.linspace(.12, np.pi - .12, 7): c, s = np.cos(a), np.sin(a); L = min((h * .33) / max(s, .2), w * .45); p = np.array([w / 2, h * 2 / 3]); d = np.array([c, s]); q = np.array([-s, c]) * .011; v = [(*(p + q), -.14), (*(p - q), -.14), (*(p + d * L - q), -.14), (*(p + d * L + q), -.14)]; mesh(m, v, [[0, 1, 2], [0, 2, 3]])
    for c in cur or (): curtain(c[0], c[1] * w, c[2] * w, c[3] * h, h - .04, -.40)
def slide(w, h, n=3, m='alu', cur=None, back='cream', grill=False):
    wall(w, h); room(w, h, back); frame(m, 0, w, 0, h, -.2, -.1, .045); k = (w - .09) / n
    for i in range(n): x0 = .045 + i * k; z = -.13 - .03 * (i % 2); frame(m, x0 - .01, x0 + k + .01, .045, h - .045, z - .025, z, .035); glass(x0 + .025, x0 + k - .025, .08, h - .08, z - .012)
    for c in cur or (): curtain(c[0], c[1] * w, c[2] * w, c[3] * h, h - .05, -.42)
    if grill:
        for i in range(1, 12): box('white', w * i / 12 - .008, w * i / 12 + .008, .03, h - .03, -.075, -.058)
        for j in (1, 2, 3): box('white', .02, w - .02, h * j / 4 - .008, h * j / 4 + .008, -.078, -.06)
def door(w, h, m, n=2, cur=None, back='cream', open_=False):
    wall(w, h); room(w, h, back); frame(m, 0, w, -.02, h, -.22, -.12, .06); tr = .42; y = h - tr; box(m, .06, w - .06, y - .03, y + .03, -.22, -.13); k = (w - .12) / n
    for i in range(n):
        x0, x1 = .06 + i * k, .06 + (i + 1) * k; glass(x0 + .03, x1 - .03, y + .04, h - .07, -.17)
        if open_ and i == 0: box(m, x0, x0 + .05, .04, y - .04, -.9, -.2); continue
        frame(m, x0 + .01, x1 - .01, .03, y - .04, -.19, -.145, .07); box(m, x0 + .07, x1 - .07, .08, .62, -.18, -.155); glass(x0 + .08, x1 - .08, .64, y - .11, -.17); box(m, x0 + .07, x1 - .07, .60, .66, -.185, -.15)
    for c in cur or (): curtain(c[0], c[1] * w, c[2] * w, c[3] * h, h - .05, -.45)
def shutters(w, h, m, ajar=()):
    wall(w, h); room(w, h); frame(m, 0, w, 0, h, -.2, -.1, .05)
    for i in range(2):
        x0, x1 = .05 + i * (w - .1) / 2, .05 + (i + 1) * (w - .1) / 2; frame(m, x0 + .008, x1 - .008, .055, h - .055, -.15, -.11, .055); n = int((h - .25) / .062)
        for j in range(n): y = .12 + j * .062; quad(m, (x0 + .06, y, -.118), (x1 - .06, y, -.118), (x1 - .06, y + .058, -.15), (x0 + .06, y + .058, -.15)); quad(m, (x0 + .06, y + .058, -.15), (x1 - .06, y + .058, -.15), (x1 - .06, y + .062, -.118), (x0 + .06, y + .062, -.118))
def aircon():
    wall(.95, .66, .05); box('ac', .02, .93, .03, .63, -.05, .0); th = np.linspace(0, 2 * np.pi, 33); c = np.array([.33, .33])
    for r, z in ((.25, .004), (.19, .006), (.13, .008), (.07, .010)): a = np.stack([c[0] + r * np.cos(th), c[1] + r * np.sin(th), np.full(33, z)], 1); b = np.stack([c[0] + (r - .012) * np.cos(th), c[1] + (r - .012) * np.sin(th), np.full(33, z)], 1); mesh('dim', np.concatenate([a, b]), [q for i in range(32) for q in ([i, i + 1, i + 34], [i, i + 34, i + 33])])
    a = np.stack([c[0] + .26 * np.cos(th), c[1] + .26 * np.sin(th), np.full(33, .002)], 1); mesh('pit', np.concatenate([a[:-1], [[*c, .002]]]), [[i, (i + 1) % 32, 32] for i in range(32)])
    for j in range(9): box('dim', .66, .89, .08 + j * .06, .095 + j * .06, 0, .004)
def shop(w, h, lit='cream', sign='teal'):
    wall(w, h); room(w, h, lit, deep=4.2, lamp=2.6); box(sign, 0, w, h - .55, h, -.16, -.02); frame('alu', 0, w, 0, h - .55, -.24, -.18, .05); glass(.05, w - .05, .05, h - .6, -.21)
    for i in (1, 2): box('alu', w * i / 3 - .02, w * i / 3 + .02, .05, h - .6, -.23, -.19)
    for i in range(9): x = .2 + i * (w - .4) / 8; box('cream', x - .07, x + .07, h - .40, h - .16, -.02, -.005)
    for i in range(4): box('wood', .3 + i * .7, .75 + i * .7, 0, .75, -1.6, -1.2)
def roller(w, h, m='steelgrey'):
    wall(w, h); n = int(h / .075)
    for j in range(n): y = j * .075; quad(m, (0, y, -.14), (w, y, -.14), (w, y + .05, -.11), (0, y + .05, -.11)); quad(m, (0, y + .05, -.11), (w, y + .05, -.11), (w, y + .075, -.14), (0, y + .075, -.14))
def entrance(w, h):
    wall(w, h); room(w, h, 'marble', deep=5, lamp=2.2); frame('teak', 0, w, 0, h, -.26, -.12, .1)
    for i in range(2): x0 = .5 + i * .8; frame('teak', x0, x0 + .78, 0, h - .65, -.22, -.16, .1); glass(x0 + .1, x0 + .68, .55, h - .75, -.19); box('teak', x0 + .1, x0 + .68, .1, .55, -.21, -.17); box('brass', x0 + (.70 if i == 0 else .05), x0 + (.73 if i == 0 else .08), .9, 1.3, -.16, -.12)
    for a, b in ((.1, .5), (w - .5, w - .1)): glass(a, b, .1, h - .65, -.19); [box('teak', a, b, y - .02, y + .02, -.21, -.17) for y in (.55, 1.1, 1.6)]
    glass(.1, w - .1, h - .58, h - .1, -.19); [box('teak', .1 + (w - .2) * i / 6 - .015, .1 + (w - .2) * i / 6 + .015, h - .65, h - .1, -.21, -.17) for i in range(1, 6)]
def tower(kind):  # four bays by two floors of a tall block, 12.8 x 6.4 m, tiles every way
    for f in range(2):
        y = f * 3.2
        for b in range(4):
            x = b * 3.2; col = ['white', 'sky', 'cream', 'pink', 'dim'][int(R.integers(5))]
            if kind == 0:  # balconies and windows by turns
                if b % 2 == 0: box('tcream', x + .18, x + 3.02, y, y + .95, -.10, -.003); box('tcream', x, x + .18, y, y + 3.2, -1.2, 0); box('tcream', x + 3.02, x + 3.2, y, y + 3.2, -1.2, 0); box('tcream', x + .18, x + 3.02, y + 2.95, y + 3.2, -1.2, -.003); quad('tcream', (x, y, -1.2), (x + 3.2, y, -1.2), (x + 3.2, y + 3.2, -1.2), (x, y + 3.2, -1.2)); frame('alu', x + .6, x + 2.6, y + .1, y + 2.4, -1.19, -1.13, .06); glass(x + .66, x + 2.54, y + .16, y + 2.34, -1.16); quad('dusk', (x + .66, y + .16, -1.18), (x + 2.54, y + .16, -1.18), (x + 2.54, y + 2.34, -1.18), (x + .66, y + 2.34, -1.18)); [box(R.choice(['white', 'sky', 'pink', 'rust', 'teal']), x + .5 + q * .42, x + .85 + q * .42, y + 1.0, y + 1.75, -.25, -.22) for q in range(5) if R.random() < .45]
                else: frame('tcream', x, x + 3.2, y, y + 3.2, -.25, 0, .55); box('tcream', x + .54, x + 2.66, y + .54, y + .95, -.25, -.002); box('tcream', x + .4, x + 2.8, y + 2.55, y + 2.68, -.1, .45); frame('alu', x + .55, x + 2.65, y + .95, y + 2.65, -.2, -.13, .05); glass(x + .6, x + 2.6, y + 1.0, y + 2.6, -.16); quad(col if R.random() < .5 else 'dusk', (x + .55, y + .95, -.24), (x + 2.65, y + .95, -.24), (x + 2.65, y + 2.65, -.24), (x + .55, y + 2.65, -.24)); box('alu', x + 1.58, x + 1.62, y + .95, y + 2.65, -.2, -.13)
                if b % 2 and R.random() < .6: box('ac', x + .8, x + 1.6, y + .3, y + .8, 0, .3)
            elif kind == 1:  # glass bands
                box('tgrey', x, x + 3.2, y, y + .85, -.1, 0); glass(x, x + 3.2, y + .85, y + 3.2, -.12); quad(['dusk', 'dusk', 'ink', 'sky'][int(R.integers(4))], (x, y + .85, -.5), (x + 3.2, y + .85, -.5), (x + 3.2, y + 3.2, -.5), (x, y + 3.2, -.5)); box('ink', x - .03, x + .03, y + .85, y + 3.2, -.12, -.03); box('ink', x + 1.57, x + 1.63, y + .85, y + 3.2, -.12, -.06)
            else:  # old flats: deep grid of concrete with boxed-in balconies
                frame('tpink', x, x + 3.2, y, y + 3.2, -.9, 0, .2); box('tpink', x + .2, x + 3.0, y + .2, y + 1.05, -.16, -.05); frame('alu', x + .2, x + 3.0, y + 1.05, y + 2.85, -.14, -.08, .05); glass(x + .25, x + 2.95, y + 1.1, y + 2.8, -.11); [box('alu', x + .2 + 2.8 * q / 4 - .02, x + .2 + 2.8 * q / 4 + .02, y + 1.05, y + 2.85, -.14, -.07) for q in (1, 2, 3)]; quad(col, (x + .2, y + 1.05, -.4), (x + 3.0, y + 1.05, -.4), (x + 3.0, y + 3.0, -.4), (x + .2, y + 3.0, -.4))


C = lambda m, a=0., b=1., lo=0.: (m, a, b, lo)
LIST = [('teak1', 1.9, 1.5, lambda w, h: casement(w, h, 3, 'teak', cur=[C('linen', 0, .34), C('linen', .7, 1)])), ('teak2', 1.9, 1.5, lambda w, h: casement(w, h, 3, 'teak', cur=[C('mustard', 0, 1, .45)], gone=(1,))), ('teak3', 1.9, 1.5, lambda w, h: casement(w, h, 3, 'cream2', bars=2, back='blue')),
 ('steel1', 2.2, 1.5, lambda w, h: steel(w, h, 5, 3, cur=[C('linen', .0, .4)], sun=True)), ('steel2', 2.2, 1.5, lambda w, h: steel(w, h, 5, 3, 'green', back='blue', sun=True)), ('steel3', 2.2, 1.5, lambda w, h: steel(w, h, 4, 4, 'iron', cur=[C('sky', .55, 1)])),
 ('slide1', 2.0, 1.4, lambda w, h: slide(w, h, cur=[C('linen', 0, 1)])), ('slide2', 2.0, 1.4, lambda w, h: slide(w, h, grill=True, back='blue')), ('door1', 2.2, 2.35, lambda w, h: door(w, h, 'teak', cur=[C('linen', .5, 1)], open_=True)), ('door2', 2.2, 2.35, lambda w, h: door(w, h, 'cream2', 3, cur=[C('mustard', 0, .5)])), ('door3', 2.2, 2.35, lambda w, h: door(w, h, 'green', 2, back='blue')),
 ('shut1', 1.5, 1.5, lambda w, h: shutters(w, h, 'green')), ('shut2', 1.5, 1.5, lambda w, h: shutters(w, h, 'teak')), ('strip1', 3.2, 1.45, lambda w, h: slide(w, h, 5, cur=[C('linen', 0, .3), C('sky', .62, 1)])), ('strip2', 3.2, 1.45, lambda w, h: casement(w, h, 6, 'cream2', tr=.3, bars=0)), ('vent', .7, .7, lambda w, h: steel(w, h, 2, 2, 'iron')),
 ('stair', 1.4, 2.6, lambda w, h: steel(w, h, 3, 7, 'iron', back='marble', sun=True)), ('shop1', 3.2, 2.7, shop), ('shop2', 3.2, 2.7, lambda w, h: shop(w, h, 'marble', 'rust')), ('roller', 2.8, 2.6, roller), ('enter', 2.6, 2.8, entrance), ('ac', .95, .66, lambda w, h: aircon()), ('tower0', 12.8, 6.4, lambda w, h: tower(0)), ('tower1', 12.8, 6.4, lambda w, h: tower(1)), ('tower2', 12.8, 6.4, lambda w, h: tower(2))]
NAME, EXTRA = 'win', {}
if len(sys.argv) > 3: exec(open(sys.argv[3]).read())   # fronts.py: the same tools, another list
# pack in rows; the towers and big doors are drawn at half scale
scale = lambda n: .5 if n.startswith('tow') else 1.0; gap = .30; x = y = row = 0; span = N / PX; real = []
for n, w, h, f in sorted(LIST, key=lambda q: -q[2] * scale(q[0])):
    s = scale(n); W_, H_ = w * s + (gap if s == 1 else 0), h * s + (gap if s == 1 else 0)
    if x + W_ > span + 1e-6: x = 0; y += row; row = 0
    real.append((n, w, h, f, x + (gap / 2 if s == 1 else 0), y + (gap / 2 if s == 1 else 0), s)); x += W_; row = max(row, H_)
print('used height', round(y + row, 2), 'of', span); assert y + row <= span
for n, w, h, f, X, Y, s in real:
    if s == 1: O[:] = [X, Y]; f(w, h)
    else:
        keep = parts; globals()['parts'] = {}; OLD = globals().setdefault('OLD', []); OLD.append(globals()['parts']); k0 = len(lamps); O[:] = [0, 0]; f(w, h)
        for m, (V, F) in parts.items(): V_, F_ = keep.setdefault(m, ([], [])); b = COUNT.get(id(V_), 0); COUNT[id(V_)] = b + sum(len(q) for q in V); V_.append(np.concatenate(V) * s + [X, Y, 0]); F_.append(np.concatenate([q for q in F]) + b)
        globals()['parts'] = keep
    spots[n] = [round(q, 5) for q in (X / span, 1 - Y / span, w * s / span, h * s / span)] + [w, h]   # left, bottom (from the top), width, height; metres
json.dump(spots, open(f"{out}/{'windows' if NAME == 'win' else 'fronts'}.json", 'w'))

COL = dict(plaster=(.72, .70, .66), teak=(.17, .075, .030), cream2=(.62, .56, .44), iron=(.035, .037, .04), green=(.035, .12, .075), alu=(.42, .43, .44), white=(.75, .75, .73), cream=(.66, .58, .42), blue=(.30, .46, .52), marble=(.62, .60, .56), ceiling=(.75, .74, .70), floor=(.25, .19, .14), wood=(.14, .07, .035), dim=(.10, .10, .105), teal=(.05, .22, .24), rust=(.42, .10, .05), linen=(.74, .68, .56), mustard=(.62, .36, .07), sky=(.40, .55, .66), pink=(.66, .36, .36), ac=(.66, .65, .60), pit=(.02, .02, .022), steelgrey=(.24, .27, .30), brass=(.55, .36, .10), tcream=(.66, .60, .50), tgrey=(.38, .40, .43), tpink=(.60, .46, .40), dusk=(.055, .060, .070), ink=(.05, .055, .065), glass=(0, 0, 0))
COL.update(EXTRA); CLOTH = ('linen', 'mustard', 'sky') if NAME == 'win' else ('linen', 'mustard', 'sky', *[f'p{i}' for i in range(14)], 'mint')
def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.render.resolution_x = sc.render.resolution_y = N; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = span; o = bpy.data.objects.new('c', c); o.location = (span / 2, span / 2, 20); sc.collection.objects.link(o); sc.camera = o; return sc, w
def mats(mode):
    for m, (V, F) in parts.items():
        if m == 'glass' and mode != 'mask': continue
        v, t = np.concatenate(V), np.concatenate(F); me = bpy.data.meshes.new(m); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel().astype(np.float32)); me.loops.add(len(t) * 3); me.loops.foreach_set('vertex_index', t.ravel().astype(np.int32)); me.polygons.add(len(t)); me.polygons.foreach_set('loop_start', np.arange(0, len(t) * 3, 3, dtype=np.int32)); me.update(calc_edges=True)
        ob = bpy.data.objects.new(m, me); bpy.context.scene.collection.objects.link(ob); a = bpy.data.materials.new(m); a.use_nodes = True; nt = a.node_tree; nt.nodes.clear(); u = nt.nodes.new('ShaderNodeOutputMaterial')
        # glass is marked, and on the second sheet also where the wall shows, so that it can be painted
        if mode == 'mask': e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = ((1, 1, 1, 1) if m == 'glass' else (0, 0, 0, 1)) if NAME == 'win' else (float(m == 'glass'), 0, float(m == 'plaster'), 1); nt.links.new(e.outputs[0], u.inputs[0])
        else:
            d = nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (*COL[m], 1)
            if m in CLOTH: t2 = nt.nodes.new('ShaderNodeBsdfTranslucent'); t2.inputs[0].default_value = (*COL[m], 1); x = nt.nodes.new('ShaderNodeMixShader'); x.inputs[0].default_value = .45; nt.links.new(d.outputs[0], x.inputs[1]); nt.links.new(t2.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], u.inputs[0])
            else: nt.links.new(d.outputs[0], u.inputs[0])
        me.materials.append(a)
REUSE = os.environ.get('REUSE', '').split(',')   # pictures already taken that can be used again, e.g. w_day,w_lit
def shot(name): bpy.context.scene.render.filepath = f'{WORK}/{name}.exr'; name in REUSE or bpy.ops.render.render(write_still=True); im = bpy.data.images.load(bpy.context.scene.render.filepath); a = np.array(im.pixels[:], np.float32).reshape(N, N, -1)[::-1, :, :3]; return a
sc, w = setup(); w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1; mats('day'); day = shot('w_day')
sc, w = setup(); w.node_tree.nodes['Background'].inputs[1].default_value = 0; mats('lit')
for lx, ly, lz, p in lamps: l = bpy.data.lights.new('l', 'POINT'); l.energy = 15 * p; l.shadow_soft_size = .12; o = bpy.data.objects.new('l', l); o.location = (lx, ly, lz); sc.collection.objects.link(o)
lit = shot('w_lit'); sc, w = setup(); sc.cycles.samples = 16; sc.cycles.use_denoising = False; w.node_tree.nodes['Background'].inputs[1].default_value = 0; mats('mask'); mask = shot('w_mask')
from PIL import Image
enc = lambda a: (np.clip(a, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8); Image.fromarray(enc(day)).save(f'{out}/{NAME}-c.webp', quality=90, method=6); L = (lit * [.3, .5, .2]).sum(-1)
# the towers have no rooms: their lit windows are simply their glass
g = mask[..., 0]; flat = np.zeros((N, N), bool)
for n, q in spots.items():
    if n.startswith('tower'): x0, y1, w_, h_ = [int(round(v * N)) for v in q[:4]]; flat[y1 - h_:y1, x0:x0 + w_] = True
L = np.where(flat, g * .5 * np.clip(day.mean(-1) * 3 + .4, 0, 1), L); Image.fromarray(np.stack([enc(L), (g * 255).astype(np.uint8), np.zeros((N, N), np.uint8) if NAME == 'win' else (mask[..., 2] * 255).astype(np.uint8)], -1)).save(f'{out}/{NAME}-l.webp', quality=90, method=6)
Image.fromarray(np.hstack([enc(day), np.stack([enc(L * 1.0), enc(L * .62), enc(L * .30)], -1)])).save(WORK + f'/{NAME}sheet.png'); print({f: os.path.getsize(f'{out}/{f}') // 1024 for f in (f'{NAME}-c.webp', f'{NAME}-l.webp')}, 'KB', round(time.time() - T0, 1), 's')
