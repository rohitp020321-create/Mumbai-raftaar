"""The second sheet, read in by windows.py: python windows.py out_folder 48 fronts.py
   Shops full of goods, barred windows with pots and washing, closed-in balconies, arched windows in stone, village doors, hut fronts."""
N = 1344; NAME = 'fro'
EXTRA = dict(p0=(.60, .045, .035), p1=(.72, .40, .03), p2=(.04, .17, .50), p3=(.04, .32, .13), p4=(.74, .72, .66), p5=(.64, .20, .02), p6=(.42, .04, .24), p7=(.05, .38, .44), p8=(.32, .16, .06), p9=(.76, .55, .22), p10=(.06, .06, .07), p11=(.66, .36, .44), p12=(.34, .50, .15), p13=(.18, .11, .40),
             stonew=(.72, .66, .54), stoned=(.50, .42, .31), steelb=(.50, .52, .54), sack=(.46, .34, .20), tarp=(.03, .17, .50), tin=(.30, .32, .33), rustt=(.30, .14, .07), brickr=(.42, .17, .10), vgreen=(.04, .20, .14), vblue=(.07, .24, .40), leafg=(.045, .15, .03), leafl=(.10, .26, .05), flower=(.86, .40, .02), mint=(.36, .56, .46), sun=(.80, .62, .24), rose=(.66, .34, .32), seagreen=(.20, .44, .42), poster=(.70, .68, .62), louv=(.33, .34, .35), tblue=(.48, .56, .60))
P = [f'p{i}' for i in range(14)]; some = lambda q: q[int(R.integers(len(q)))]


def cyl(m, x, y0, y1, z, r, n=14, r1=None):
    r1 = r if r1 is None else r1; a = np.linspace(0, 2 * np.pi, n, endpoint=False); v = np.concatenate([np.stack([x + r * np.cos(a), np.full(n, y0), z + r * np.sin(a)], 1), np.stack([x + r1 * np.cos(a), np.full(n, y1), z + r1 * np.sin(a)], 1), [[x, y1, z]]]); mesh(m, v, [q for i in range(n) for q in ([i, n + i, (i + 1) % n], [(i + 1) % n, n + i, n + (i + 1) % n], [n + i, 2 * n, n + (i + 1) % n])])
def hall(w, h, back='cream', deep=3.2, lamp=2.6, side=None):
    wall(w, h, .149); b, e = -.28, -deep; x0, x1, Y0, Y1 = -.1, w + .1, -.1, h + .1; side = side or back; quad(back, (x0, Y0, e), (x1, Y0, e), (x1, Y1, e), (x0, Y1, e)); quad(side, (x0, Y0, b), (x0, Y0, e), (x0, Y1, e), (x0, Y1, b)); quad(side, (x1, Y0, e), (x1, Y0, b), (x1, Y1, b), (x1, Y1, e)); quad('ceiling', (x0, Y1, e), (x1, Y1, e), (x1, Y1, b), (x0, Y1, b)); quad('floor', (x0, Y0, b), (x1, Y0, b), (x1, Y0, e), (x0, Y0, e))
    for q in (.3, .7): lamps.append((O[0] + w * q, O[1] + h - .12, -.9, lamp))
    box('steelgrey', 0, w, h - .20, h, -.24, -.06); box('steelb', 0, .05, 0, h - .2, -.2, -.1); box('steelb', w - .05, w, 0, h - .2, -.2, -.1)
def packs(x0, x1, y, z, room_, ws=(.05, .13), cols=P, d=.14, fill=.95):
    x = x0
    while x + ws[1] < x1:
        w_ = R.uniform(*ws); c = some(cols); h_ = room_ * R.uniform(.45, .9)
        for _ in range(int(R.integers(2, 7))):
            if x + w_ > x1: break
            if R.random() < fill: box(c, x, x + w_ * .93, y, y + h_ * R.uniform(.95, 1), z - d, z - R.uniform(0, .03))
            x += w_
def shelves(x0, x1, y0, y1, z, n, cols=P, m='wood', ws=(.05, .13), d=.32):
    k = (y1 - y0) / n; box(m, x0 - .02, x0, y0, y1, z - d, z); box(m, x1, x1 + .02, y0, y1, z - d, z)
    for i in range(n + 1): box(m, x0, x1, y0 + k * i - .02, y0 + k * i, z - d, z + .01)
    for i in range(n): packs(x0 + .02, x1 - .02, y0 + k * i, z, k - .03, ws, cols)
def strips(x0, x1, top, n, rows=(3, 7), z=-.14):  # sachets hanging in chains, as in every small shop
    for i in range(n):
        x = x0 + (x1 - x0) * (i + .5) / n; c = some(P)
        for j in range(int(R.integers(*rows))): box(c, x - .045, x + .045, top - .115 * (j + 1) + .012, top - .115 * j, z - .01, z + R.uniform(0, .01))
def jars(x0, x1, y, z, n):
    for i in range(n): x = x0 + (x1 - x0) * (i + .5) / n; cyl(some(['p9', 'p5', 'p8', 'p1', 'p12', 'p0']), x, y, y + .17, z, .065); cyl(some(['p0', 'p2', 'p4']), x, y + .17, y + .21, z, .06)
def case(x0, x1, y1, z, m='wood', tiers=2, cols=P, ws=(.06, .14)):  # a glass counter
    box(m, x0, x1, 0, .28, z - .5, z); box('steelb', x0, x1, y1 - .03, y1, z - .5, z); [box('steelb', x - .012, x + .012, .28, y1, z - .02, z) for x in (x0 + .012, (x0 + x1) / 2, x1 - .012)]; k = (y1 - .33) / tiers
    for i in range(tiers): box('steelb', x0, x1, .28 + k * i, .295 + k * i, z - .48, z - .03); packs(x0 + .03, x1 - .03, .295 + k * i, z - .10, k * .8, ws, cols)
    glass(x0 + .02, x1 - .02, .3, y1 - .03, z - .004)


def kirana(w, h):
    hall(w, h, 'cream'); shelves(.08, w - .08, .85, h - .28, -1.7, 5); case(.06, w * .68, .98, -.35, tiers=2); jars(.1, w * .66, .98, -.55, 9); strips(.12, w - .12, h - .22, 20)
    for i, x in enumerate((w * .74, w * .86, w * .97 - .02)): cyl('sack', x, 0, .5 + .08 * i, -.35, .17, r1=.15); cyl(some(['p9', 'p4', 'p8']), x, .5 + .08 * i, .53 + .08 * i, -.35, .145)
    box('p1', w * .70, w * .98, .72, 1.1, -.62, -.55)
def chemist(w, h): hall(w, h, 'white', lamp=3.4); shelves(.06, w - .06, .8, h - .28, -1.6, 7, ['p4', 'p4', 'p4', 'p2', 'p3', 'p7', 'p11', 'p4'], 'white', (.04, .09)); case(.06, w - .9, 1.0, -.35, 'white', 2, ['p4', 'p2', 'p7', 'p11', 'p3']); box('p3', w * .5 - .16, w * .5 + .16, h - .62, h - .52, -.5, -.47); box('p3', w * .5 - .05, w * .5 + .05, h - .73, h - .41, -.5, -.465)
def mobile(w, h):
    hall(w, h, 'white', lamp=4.); [box(c, x, x + .62, 1.25, 2.2, -2.9, -2.86) for c, x in (('p13', .15), ('p2', .92), ('p5', 1.7), ('p6', 2.48))]; [box('p4', x + .2, x + .42, 1.45, 1.95, -2.86, -2.84) for x in (.15, .92, 1.7, 2.48)]
    case(.06, w * .46, .95, -.5, 'white', 2, ['p10', 'p10', 'p4', 'p2'], (.07, .1)); case(w * .52, w - .06, .95, -.9, 'white', 2, ['p10', 'p4', 'p10'], (.07, .1)); strips(.1, w * .36, h - .25, 7, (3, 6), -.3); strips(w * .68, w - .1, h - .25, 7, (3, 6), -.3)
def cloth(w, h):
    hall(w, h, 'cream', lamp=3.); n = 15
    for i in range(n): x = .08 + i * (w - .16) / n; c = some(['p0', 'p6', 'p13', 'p2', 'p7', 'p3', 'p5', 'p1', 'p11', 'p4']); curtain(c, x, x + (w - .16) / n * .92, .95 + R.uniform(-.1, .25), h - .55, -.55 - .03 * (i % 3), folds=2, a=.03)
    box('steelb', .05, w - .05, h - .56, h - .53, -.6, -.57)
    for k in range(6):
        for i in range(int(w / .42)): box(some(P), .06 + i * .42, .06 + i * .42 + .38, .05 + k * .085, .12 + k * .085, -1.2, -.72)
    for x in (.5, w - .5): cyl('poster', x, 1.0, 1.55, -.36, .17, r1=.12); curtain(some(['p0', 'p6', 'p7']), x - .2, x + .2, .25, 1.35, -.24, 3, .04); cyl('poster', x, 1.58, 1.8, -.34, .085)
def sweets(w, h):
    hall(w, h, 'sun', lamp=3.6); shelves(.08, w - .08, 1.3, h - .3, -2., 3, ['p0', 'p1', 'p4', 'p9', 'p6'], 'wood', (.14, .24)); y1 = 1.15; box('p0', .05, w - .05, 0, .34, -.85, -.3); box('steelb', .05, w - .05, y1 - .03, y1, -.85, -.3)
    for t in range(3):
        y = .36 + t * .26; z = -.36 - .05 * t; box('steelb', .07, w - .07, y, y + .015, -.84, z)
        for i in range(int((w - .2) / .36)):
            c = some(['p9', 'p5', 'p1', 'p4', 'p8', 'p12', 'p11'])
            for a in range(4): cyl(c, .14 + i * .36 + a * .078, y + .015, y + .075, z - .08, .034, 8, .02); cyl(c, .17 + i * .36 + a * .072, y + .06, y + .12, z - .13, .034, 8, .02)
    glass(.07, w - .07, .36, y1 - .03, -.31); [box('steelb', x - .014, x + .014, .34, y1, -.33, -.3) for x in np.linspace(.06, w - .06, 4)]
    for i in range(18): x = .1 + i * (w - .2) / 17; box('flower', x - .035, x + .035, h - .30 - .05 * np.sin(i * .9) ** 2 - .05, h - .22, -.16, -.13)
def chai(w, h):
    hall(w, h, 'seagreen', lamp=2.6, side='cream'); box('steelb', .05, w * .74, .84, .9, -.95, -.3); box('p2', .05, w * .74, 0, .84, -.9, -.34); [cyl(m, x, .9, .9 + b, -.55, r, 18) for m, x, b, r in (('steelb', .32, .34, .2), ('p10', .82, .16, .26), ('steelb', 1.3, .42, .17), ('steelb', 1.72, .26, .15), ('p8', 2.1, .2, .14))]
    for i in range(10): cyl('p9', .68 + (i % 5) * .075, 1.06 + .05 * (i // 5), 1.11 + .05 * (i // 5), -.5, .036, 8, .022)
    box('p0', w * .1, w * .62, h - .95, h - .35, -2.6, -2.56); [box('p4', w * .13, w * (.3 + .2 * R.random()), h - .47 - i * .09, h - .43 - i * .09, -2.56, -2.55) for i in range(5)]; [box('wood', x, x + .42, .42, .47, -1.6, -1.2) for x in (w * .78, w * .78)]; cyl('p0', w * .87, 0, .44, -.5, .14); cyl('p2', w * .92, 0, .44, -.95, .14); shelves(w * .68, w - .08, 1.3, h - .4, -2.4, 3, ['p5', 'p1', 'p0', 'p4'])
def hardware(w, h):
    hall(w, h, 'dim', lamp=3.2); shelves(.08, w - .08, .2, h - .4, -1.5, 5, ['p4', 'p2', 'p0', 'p3', 'p1', 'p8', 'p10'], 'wood', (.10, .2)); [cyl(some(['p4', 'p7', 'p10', 'p8']), .12 + i * .06, .02, h - .5 - .1 * R.random(), -.3 - .06 * (i % 2), .028, 8) for i in range(9)]
    for i in range(6): x = w * .36 + i * .33; cyl(some(['p0', 'p2', 'p3', 'p1']), x, h - .72, h - .44, -.35, .11, 14, .15)
    for i in range(4):
        for j in range(3 - i % 2): cyl(some(['p4', 'p2', 'p0', 'p3']), w * .48 + i * .36, .02 + j * .27, .27 + j * .27, -.45, .145); box('poster', w * .48 + i * .36 - .09, w * .48 + i * .36 + .09, .07 + j * .27, .21 + j * .27, -.31, -.299)
def salon(w, h):
    hall(w, h, 'tblue', lamp=3.6); frame('alu', 0, w, 0, h - .2, -.26, -.2, .05); glass(.05, w - .05, .05, h - .25, -.23); [box('alu', x - .02, x + .02, .05, h - .25, -.25, -.21) for x in (w * .3, w * .66)]; [(box('steelb', x, x + .62, 1.0, 1.9, -2.9, -2.86), box('p10', x + .05, x + .55, .45, .6, -2.2, -1.7), box('p0', x + .06, x + .54, .6, 1.15, -1.75, -1.65), cyl('steelb', x + .3, 0, .45, -1.95, .05)) for x in (.3, 1.3, 2.3)]; box('p6', .05, w * .3 - .03, .05, .9, -.22, -.215); box('poster', w * .70, w * .92, 1.1, 1.9, -.215, -.21)
def cafe(w, h):
    hall(w, h, 'p8', lamp=2.4, side='cream'); frame('teak', 0, w, 0, h - .2, -.26, -.16, .07); [box('teak', x - .03, x + .03, .05, h - .25, -.25, -.17) for x in (w * .33, w * .67)]; glass(.06, w - .06, .07, h - .27, -.21); box('teak', .06, w - .06, .05, .5, -.24, -.18); [(cyl('p9', x, h - .9, h - .72, -1.1, .13, 14, .03), box('p10', x - .005, x + .005, h - .72, h, -1.1, -1.095), cyl('wood', x, .72, .76, -1.1, .3, 18), cyl('p10', x, 0, .72, -1.1, .03), box('p3', x - .55, x - .3, .45, 1.0, -1.3, -1.)) for x in (.7, 1.7, 2.75)]; box('p10', .2, w * .6, 1.5, 2.1, -3.1, -3.06); [box('p4', .3, .3 + w * .4 * R.random() + .3, 1.95 - i * .1, 1.98 - i * .1, -3.06, -3.05) for i in range(4)]
def shut(w, h, m, band, word=True):
    wall(w, h, .149); n = int(h / .075)
    for j in range(n): y = j * .075; c = band if 8 <= j < 20 else m; quad(c, (0, y, -.14), (w, y, -.14), (w, y + .05, -.11), (0, y + .05, -.11)); quad(c, (0, y + .05, -.11), (w, y + .05, -.11), (w, y + .075, -.14), (0, y + .075, -.14))
    if word:  # a faded advertisement painted across it
        x = .3
        while x < w - .45: k = R.uniform(.12, .22); box('poster', x, x + .05, .82, 1.3, -.112, -.105); box('poster', x, x + k, 1.24, 1.3, -.112, -.105); box('poster', x + k - .05, x + k, .82 + R.uniform(0, .2), 1.3, -.112, -.105); R.random() < .6 and box('poster', x, x + k, 1.02, 1.07, -.112, -.105); x += k + .09
    box('steelb', w / 2 - .12, w / 2 + .12, .1, .14, -.1, -.07)


def plants(x0, x1, y, z, n):
    for i in range(n):
        x = x0 + (x1 - x0) * (i + .5) / n + R.uniform(-.04, .04); H = R.uniform(.14, .2); cyl(some(['rustt', 'rustt', 'p4', 'p2']), x, y, y + H, z, .07, 10, .095); t = R.uniform(.22, .5)
        for _ in range(34): a, r_, k = R.uniform(0, 6.28), R.uniform(0, .15), R.uniform(.3, 1); c = np.array([x + r_ * np.cos(a), y + H + t * k, z + r_ * .5 * np.sin(a)]); u = np.array([np.cos(a), R.uniform(-.5, .8), .3]) * .055; q = np.array([-np.sin(a) * .03, .03, .02]); mesh('flower' if R.random() < .06 else some(['leafg', 'leafg', 'leafl']), [c - u, c + q, c + u, c - q], [[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2]])
def washing(x0, x1, y, z, n):
    x = x0
    for _ in range(n): k = R.uniform(.22, .42); [curtain(some(['p0', 'p2', 'p4', 'p11', 'p1', 'p7', 'sky', 'linen', 'p6']), x, x + k, y - R.uniform(.45, .75), y, z, 2, .02) if x + k < x1 else 0]; x += k + .04
def grille(w, h, n=3, pots=4, wash=0, cur=(), back='cream', m='white'):  # bars that stand out from the wall, with a shelf of plants
    slide(w, h, n, cur=cur, back=back); z = .28; box('tin', 0, w, -.03, .01, -.04, z)
    for i in range(int(w / .1) + 1): x = min(w - .01, i * .1); box(m, x - .007, x + .007, 0, h, z - .012, z)
    for j in range(5): y = h * j / 4; box(m, 0, w, y - .009, y + .009, z - .018, z + .004)
    [box(m, x - .008, x + .008, y - .008, y + .008, -.02, z) for x in (.008, w - .008) for y in (.01, h / 2, h - .01)]
    if pots: plants(.12, w - .12, .01, .15, pots)
    if wash: washing(.12, w - .1, h * .96, .14, wash)
def closed(w, h, fills, m='alu', base='plaster'):  # a balcony boxed in with sliding panes
    wall(w, h); room(w, h); box(base, 0, w, 0, .78, -.2, -.04); frame(m, 0, w, .78, h, -.16, -.06, .05); k = (w - .1) / len(fills)
    for i, f in enumerate(fills):
        x0 = .05 + i * k; frame(m, x0, x0 + k, .83, h - .05, -.13 - .03 * (i % 2), -.09 - .03 * (i % 2), .035); z = -.11 - .03 * (i % 2); box(m, x0, x0 + k, h - .5, h - .47, z - .02, z + .01)
        if f == 'g': glass(x0 + .035, x0 + k - .035, .87, h - .09, z)
        elif f == 'c': curtain(some(CLOTH), x0 + .03, x0 + k - .03, .86, h - .08, -.3, 5); glass(x0 + .035, x0 + k - .035, .87, h - .09, z)
        elif f == 'w': box('poster', x0 + .03, x0 + k - .03, .86, h - .5, z - .01, z); glass(x0 + .035, x0 + k - .035, h - .46, h - .09, z)
CLOTH = ('linen', 'mustard', 'sky', 'p11', 'mint')
def patio(w, h, n=3, cur=(), gap=None, back='cream'):  # sliding doors out to a balcony
    wall(w, h); room(w, h, back, lamp=1.3); frame('p10', 0, w, 0, h, -.22, -.12, .05); k = (w - .1) / n
    for i in range(n):
        if i == gap: continue
        x0 = .05 + i * k; z = -.14 - .03 * (i % 2); frame('p10', x0, x0 + k, .05, h - .05, z - .03, z, .045); glass(x0 + .045, x0 + k - .045, .1, h - .1, z - .015)
    for c in cur: curtain(c[0], c[1] * w, c[2] * w, .03, h - .06, -.5)


def under(w, h, top):  # the wall above an opening whose upper edge is top(x)
    X = np.linspace(-.1, w + .1, 61); Y = np.array([top(x) for x in X])
    for a, b, c, d in zip(X[:-1], X[1:], Y[:-1], Y[1:]): quad('plaster', (a, c, 0), (b, d, 0), (b, h + .1, 0), (a, h + .1, 0)); quad('stoned', (a, c, -.3), (b, d, -.3), (b, d, 0), (a, c, 0))
def trail(m, pts, wide, z0, z1, alt=None, cut=1):  # a moulded edge along a line; alt: every other block in another stone
    p = np.array(pts, float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); q = np.stack([-t[:, 1], t[:, 0]], 1) * wide
    for i in range(len(p) - 1):
        a, b, c, d = p[i], p[i + 1], p[i + 1] + q[i + 1], p[i] + q[i]; k = alt if alt and (i // cut) % 2 else m; z = z1 - (.012 if k == alt else 0); v = [(*a, z0), (*b, z0), (*c, z0), (*d, z0), (*a, z), (*b, z), (*c, z), (*d, z)]; mesh(k, v, [[4, 5, 6], [4, 6, 7], [0, 5, 4], [0, 1, 5], [3, 6, 2], [3, 7, 6], [0, 2, 1], [0, 3, 2]])
def round_arch(cx, y, r, n=18): return [(cx + r * np.cos(a), y + r * np.sin(a)) for a in np.linspace(0, np.pi, n + 1)]
def leaves(x0, x1, y0, y1, m, turn=0.):  # a louvred shutter; turn: how far it stands open
    frame(m, x0, x1, y0, y1, -.14, -.10, .05); n = int((y1 - y0 - .1) / .07)
    for j in range(n): y = y0 + .05 + j * .07; quad(m, (x0 + .05, y, -.105), (x1 - .05, y, -.105), (x1 - .05, y + .06, -.135), (x0 + .05, y + .06, -.135))
    box(m, x0, x1, (y0 + y1) / 2 - .03, (y0 + y1) / 2 + .03, -.14, -.098)
def arched(w, h, m='vgreen', open_=(), fan='round', sill=True):
    k = .24; r = w / 2 - k; y = h - k - r if fan == 'round' else h - k - r * 1.45; cx = w / 2; x0, x1 = k, w - k
    if fan == 'round': top = lambda x: y + np.sqrt(max(0, r * r - (x - cx) ** 2)) if abs(x - cx) < r else (-.1 if 0 else 0)
    else: R2 = r * 1.55; off = R2 - r; top = lambda x: y + np.sqrt(max(0, R2 ** 2 - (abs(x - cx) + off) ** 2)) if abs(x - cx) < r else 0
    X = sorted({*np.linspace(-.149, w + .149, 41), x0 - 1e-4, x1 + 1e-4, x0 + 1e-4, x1 - 1e-4})
    for a, b in zip(X[:-1], X[1:]):
        c, d = top(a), top(b)
        if abs(a - b) < 1e-3: continue
        if max(abs(a - cx), abs(b - cx)) >= r: quad('plaster', (a, -.149, 0), (b, -.149, 0), (b, h + .149, 0), (a, h + .149, 0))
        else: quad('plaster', (a, c, 0), (b, d, 0), (b, h + .149, 0), (a, h + .149, 0)); quad('stonew', (a, c, -.28), (b, d, -.28), (b, d, 0), (a, c, 0))
    box('stonew', x0 - .001, x0 + .001, 0, y + .3, -.28, 0); box('stonew', x1 - .001, x1 + .001, 0, y + .3, -.28, 0); keep = len(lamps); room(w, h, 'cream', lamp=.9)
    arc = round_arch(cx, y, r) if fan == 'round' else [(cx + s * (np.cos(a) * r * 1.55 - r * .55), y + np.sin(a) * r * 1.55) for s, q in ((1, np.linspace(0, np.arccos(.55 / 1.55), 9)), (-1, np.linspace(np.arccos(.55 / 1.55), 0, 9)[1:])) for a in q]
    trail('stonew', arc, -.19, -.02, .07, 'stoned', 2 if fan == 'round' else 2); trail('stonew', arc, .0 - .24, -.01, .03)
    for sx in (0, 1):  # blocks up the sides
        for j in range(int(y / .3) + 1): q = .22 if j % 2 else .14; a = (x0 - q, x0) if not sx else (x1, x1 + q); box('stonew' if j % 2 else 'stoned', *a, j * .3, min(y, j * .3 + .288), -.01, .05)
    if sill: box('stonew', .02, w - .02, -.02, .09, -.05, .12)
    # glass and bars in the arch, louvres below
    for a in np.linspace(.35, np.pi - .35, 5): mesh(m, [(cx + .0 - .016, y, -.16), (cx + .016, y, -.16), (cx + np.cos(a) * r + .016, min(y + np.sin(a) * r * (1 if fan == 'round' else 1.3), h), -.16), (cx + np.cos(a) * r - .016, min(y + np.sin(a) * r * (1 if fan == 'round' else 1.3), h), -.16)], [[0, 1, 2], [0, 2, 3], [0, 2, 1], [0, 3, 2]])
    trail(m, [(q[0] - (q[0] - cx) * .04, q[1] - (q[1] - y) * .04) for q in arc], .05, -.18, -.12); box(m, x0, x1, y - .04, y + .04, -.19, -.10); quad('glass', (x0, y, -.17), (x1, y, -.17), (x1, y + r * .7, -.17), (x0, y + r * .7, -.17)); mid = (x0 + x1) / 2; box(m, x0, x0 + .05, .09, y, -.18, -.10); box(m, x1 - .05, x1, .09, y, -.18, -.10)
    for i, (a, b) in enumerate(((x0 + .05, mid), (mid, x1 - .05))):
        if i in open_: frame(m, a, b, .09, y - .04, -.2, -.16, .05); glass(a + .05, b - .05, .14, y - .09, -.18); box(m, a, b, y * .5, y * .5 + .04, -.2, -.15)
        else: leaves(a, b, .1, y - .04, m)
def sash(w, h, m='cream2', pediment=True):
    k = .2; H = h - .34; wall(w, h, .149); O_ = O[:]; X0, X1 = k, w - k
    for a, b, c, d in ((0, X0, 0, h), (X1, w, 0, h), (X0, X1, H, h), (X0, X1, 0, .1)): box('plaster', a, b, c, d, -.3, 0)
    room(w, h, 'cream', lamp=.9); frame('stonew', X0 - .13, X1 + .13, .0, H + .1, -.05, .045, .13); box('stonew', X0 - .2, X1 + .2, H + .12, H + .2, -.02, .15); box('stonew', X0 - .18, X1 + .18, -.02, .07, -.02, .13)
    if pediment: mesh('stonew', [(X0 - .2, H + .2, .12), (X1 + .2, H + .2, .12), (w / 2, h - .0, .12), (X0 - .2, H + .2, 0), (X1 + .2, H + .2, 0), (w / 2, h - .0, 0)], [[0, 1, 2], [0, 2, 5], [0, 5, 3], [1, 4, 5], [1, 5, 2]])
    frame(m, X0, X1, .1, H, -.2, -.12, .05); glass(X0 + .05, X1 - .05, .15, H - .05, -.16); [box(m, x - .012, x + .012, .12, H, -.18, -.14) for x in np.linspace(X0, X1, 4)[1:-1]]; [box(m, X0, X1, y - .012, y + .012, -.18, -.14) for y in np.linspace(.12, H, 7)[1:-1]]; box(m, X0, X1, (H + .1) / 2 - .03, (H + .1) / 2 + .03, -.19, -.11); curtain('linen', X0 + .05, X0 + (X1 - X0) * .4, .12, H - .05, -.45, 6)


def vdoor(w, h, m='vblue', trim='p1'):
    wall(w, h, .149); room(w, h, 'seagreen', lamp=1.2); frame(m, 0, w, -.02, h, -.2, -.02, .09); [(frame(m, a, b, .08, h - .1, -.17, -.12, .07), box(m, a, b, .1, h - .12, -.165, -.145), box(trim, a + .1, b - .1, .2, h * .42, -.145, -.135), box(trim, a + .1, b - .1, h * .5, h * .9, -.145, -.135)) for a, b in ((.09, w / 2), (w / 2, w - .09))]; cyl('brass', w / 2 - .05, h * .46, h * .46 + .06, -.1, .025, 8)
    for i in range(13): x = .04 + i * (w - .08) / 12; d = .10 + .13 * abs(np.cos(i / 12 * np.pi * 2)); box('flower' if i % 3 else 'leafg', x - .04, x + .04, h - .05 - d, h - .02, -.02, .02)
def vwin(w, h, m='vblue', ajar=True):
    wall(w, h, .149); a = .32 if ajar else 0; room(w, h, 'seagreen', lamp=1.); frame(m, a, w - a, 0, h, -.18, -.04, .07); [box('wood', x - .014, x + .014, .05, h - .05, -.12, -.09) for x in np.linspace(a + .07, w - a - .07, 7)[1:-1]]; box('wood', a, w - a, h * .5 - .02, h * .5 + .02, -.11, -.08)
    if ajar: [(box(m, p, q, .02, h - .02, -.02, .03), box('stoned', p + .05, q - .05, .1, h * .45, .03, .035), box('stoned', p + .05, q - .05, h * .55, h - .1, .03, .035)) for p, q in ((0, a), (w - a, w))]
def hut(w, h, kind):
    wall(w, h, .149); body, low = [('mint', 'vgreen'), ('rose', 'p6'), ('tblue', 'vblue')][kind]; box(body, 0, w, .8, h, -.04, 0); box(low, 0, w, 0, .8, -.04, .004); d0 = .25 if kind != 1 else w - 1.15
    box('pit', d0, d0 + .85, .05, 2.0, -.03, .006); frame('wood', d0 - .04, d0 + .89, .02, 2.04, -.02, .03, .05); curtain(['p1', 'p0', 'p5'][kind], d0 + .04, d0 + .5, .2, 1.95, .03, 4, .025); x0 = 1.5 if kind != 1 else .35
    box('pit', x0, x0 + 1.05, 1.0, 1.9, -.03, .006); frame('vblue' if kind else 'wood', x0 - .03, x0 + 1.08, .97, 1.93, -.02, .035, .05); [box('tin', x - .008, x + .008, 1., 1.9, .02, .03) for x in np.linspace(x0, x0 + 1.05, 9)]; lamps.append((O[0] + x0 + .5, O[1] + 1.5, .35, .25))
    cyl('tarp', x0 + 1.15 + .12, 0, .85, .22, .2, 16) if kind != 1 else cyl('p3', w * .5, 0, .5, .2, .14, 14); box('tin', x0 + .1, x0 + .42, 2.05, 2.4, 0, .07); plants(x0, x0 + .9, 0, .14, 3); washing(.1, w - .2, h - .18, .1, 3 if kind == 2 else 1); box('p10', 0, w, h - .16, h - .145, .09, .1)
def lobby(w, h):
    wall(w, h, .149); room(w, h, 'marble', deep=6, lamp=3.4); frame('p10', 0, w, 0, h, -.25, -.1, .08); [box('p10', x - .03, x + .03, 0, h, -.22, -.14) for x in (w * .25, w * .5, w * .75)]; box('p10', 0, w, 2.3, 2.38, -.22, -.14); glass(.08, w - .08, .05, h - .08, -.18); box('wood', w * .3, w * .7, 0, 1.05, -3.2, -2.7); box('brass', w * .3, w * .7, 1.05, 1.1, -3.2, -2.68); [plants(x, x + .4, 0, -.5, 2) for x in (.12, w - .55)]; [box('steelb', w * .5 + s * .1 - .012, w * .5 + s * .1 + .012, .8, 1.5, -.12, -.09) for s in (-1, 1)]
def louvres(w, h): wall(w, h, 0.); box('pit', 0, w, 0, h, -.5, -.4); [box('louv', 0, w, y, y + .11, -.16, -.02) for y in np.arange(.02, h, .2)]; [box('p10', x - .03, x + .03, 0, h, -.03, 0) for x in np.arange(0, w + .1, 1.6)]
def bigdoor(w, h):
    box('louv', 0, w, 0, h, -.3, -.2); n = int(w / .2)
    for i in range(n): x = i * .2; box('steelb' if (i // 10) % 2 else 'louv', x, x + .1, 0, h - .3, -.2, -.14)
    box('tin', 0, w, h - .3, h, -.2, 0); box('p1', w * .44, w * .56, h * .3, h * .55, -.15, -.13); frame('p10', 0, w, 0, h, -.2, -.1, .08)


def tower(kind):  # patterns for far away and for high floors: four bays by two floors, 12.8 x 6.4 m, tiling every way
    for f in range(2):
        y = f * 3.2
        for b in range(4):
            x = b * 3.2; col = some(['white', 'sky', 'cream', 'pink', 'dim', 'linen'])
            if kind == 0:  # new flats: glass-fronted balconies between slim piers
                if b in (1, 2): box('white', x, x + 3.2, y, y + .22, -1.2, .05); quad('tcream', (x, y, -1.3), (x + 3.2, y, -1.3), (x + 3.2, y + 3.2, -1.3), (x, y + 3.2, -1.3)); glass(x + .3, x + 2.9, y + .25, y + 2.7, -1.28); quad(some(['dusk', 'dusk', 'linen']), (x + .3, y + .25, -1.29), (x + 2.9, y + .25, -1.29), (x + 2.9, y + 2.7, -1.29), (x + .3, y + 2.7, -1.29)); frame('p10', x + .3, x + 2.9, y + .22, y + 2.72, -1.28, -1.24, .05); box('p10', x + 1.57, x + 1.63, y + .22, y + 2.7, -1.28, -1.24); box('tblue', x, x + 3.2, y + .25, y + 1.15, -.02, 0); box('steelb', x, x + 3.2, y + 1.15, y + 1.2, -.03, .02)
                else: box('tcream', x, x + 3.2, y, y + .9, -.2, 0); box('tcream', x, x + 3.2, y + 2.6, y + 3.2, -.2, 0); box('tcream', x, x + .6, y + .9, y + 2.6, -.2, 0); box('tcream', x + 2.6, x + 3.2, y + .9, y + 2.6, -.2, 0); quad(some(['dusk', 'dusk', 'linen', 'sky']), (x + .6, y + .9, -.19), (x + 2.6, y + .9, -.19), (x + 2.6, y + 2.6, -.19), (x + .6, y + 2.6, -.19)); glass(x + .6, x + 2.6, y + .9, y + 2.6, -.17); frame('p10', x + .6, x + 2.6, y + .9, y + 2.6, -.18, -.12, .05); box('p10', x + 1.57, x + 1.63, y + .9, y + 2.6, -.18, -.12); box('tgrey', x + .5, x + 2.7, y + .74, y + .9, -.1, .14)
                if b in (1, 3): box('tgrey', x - .16, x + .16, y, y + 3.2, -1.2, .16)
            elif kind == 1:  # a housing society: barred windows, hoods, washing, damp
                box('plaster', x, x + 3.2, y, y + .85, -.2, 0); box('plaster', x, x + 3.2, y + 2.35, y + 3.2, -.2, 0); box('plaster', x, x + .45, y + .85, y + 2.35, -.2, 0); box('plaster', x + 2.75, x + 3.2, y + .85, y + 2.35, -.2, 0); quad(some([col, 'dusk', 'dusk']), (x + .45, y + .85, -.16), (x + 2.75, y + .85, -.16), (x + 2.75, y + 2.35, -.16), (x + .45, y + 2.35, -.16)); glass(x + .45, x + 2.75, y + .85, y + 2.35, -.14); box('plaster', x + .3, x + 2.9, y + 2.42, y + 2.52, 0, .6); [box('white', x + .45 + i * .19, x + .465 + i * .19, y + .8, y + 2.38, .2, .22) for i in range(13)]; [box('white', x + .45, x + 2.75, q, q + .02, .2, .22) for q in (y + .8, y + 1.35, y + 1.9, y + 2.36)]; box('tin', x + .45, x + 2.75, y + .77, y + .8, 0, .22)
                if R.random() < .5: washing(x + .6, x + 2.6, y + 2.3, .12, 3)
                if R.random() < .55: box('ac', x + .2, x + 1.0, y + .1, y + .6, 0, .28)
            else:  # offices: ribbon windows and smooth panels
                box('tgrey', x, x + 3.2, y, y + 1.0, -.1, 0); box('tgrey', x, x + 3.2, y + 2.8, y + 3.2, -.1, 0); box('ink', x, x + .03, y, y + 1.0, -.1, .002); quad(some(['dusk', 'dusk', 'ink', 'linen']), (x, y + 1.0, -.5), (x + 3.2, y + 1.0, -.5), (x + 3.2, y + 2.8, -.5), (x, y + 2.8, -.5)); glass(x, x + 3.2, y + 1.0, y + 2.8, -.12); [box('p10', x + q - .025, x + q + .025, y + 1.0, y + 2.8, -.13, -.06) for q in (.0, 1.6)]; box('p10', x, x + 3.2, y + .97, y + 1.02, -.12, -.02)


S = (3.4, 2.7)
LIST = [('kirana', *S, kirana), ('chemist', *S, chemist), ('mobile', *S, mobile), ('cloth', *S, cloth), ('sweets', *S, sweets), ('chai', *S, chai), ('hardware', *S, hardware), ('salon', *S, salon), ('cafe', *S, cafe), ('shutb', *S, lambda w, h: shut(w, h, 'vblue', 'p1')), ('shutg', *S, lambda w, h: shut(w, h, 'steelgrey', 'steelgrey', False)),
 ('grill1', 2.3, 1.6, lambda w, h: grille(w, h, 3, 5, cur=[C('linen', 0, .4)])), ('grill2', 2.3, 1.6, lambda w, h: grille(w, h, 3, 2, 3, back='blue')), ('grill3', 1.7, 1.45, lambda w, h: grille(w, h, 2, 3, cur=[C('p11', .5, 1)], m='p10')), ('grill4', 1.7, 1.45, lambda w, h: grille(w, h, 2, 0, 4, cur=[C('mint', 0, 1, .5)])),
 ('shutin1', 3.0, 2.2, lambda w, h: closed(w, h, 'gcgw')), ('shutin2', 3.0, 2.2, lambda w, h: closed(w, h, 'cgwg', 'white')), ('patio1', 2.7, 2.35, lambda w, h: patio(w, h, 3, [C('linen', 0, .36), C('linen', .78, 1)])), ('patio2', 2.7, 2.35, lambda w, h: patio(w, h, 3, [C('sky', .6, 1)], 1, 'blue')), ('plain1', 2.1, 1.5, lambda w, h: slide(w, h, 2, 'p10', cur=[C('linen', 0, .3), C('linen', .72, 1)])), ('plain2', 1.3, 1.3, lambda w, h: slide(w, h, 2, 'alu', back='blue')), ('vent', .65, .65, lambda w, h: steel(w, h, 1, 5, 'alu')), ('ac', .95, .66, lambda w, h: aircon()),
 ('arch1', 1.7, 3.1, lambda w, h: arched(w, h)), ('arch2', 1.7, 3.1, lambda w, h: arched(w, h, 'cream2', (0, 1))), ('arch3', 1.7, 3.3, lambda w, h: arched(w, h, 'teak', (1,), 'point')), ('sash1', 1.5, 2.5, sash), ('sash2', 1.5, 2.5, lambda w, h: sash(w, h, 'vgreen')),
 ('vdoor1', 1.2, 2.1, vdoor), ('vdoor2', 1.2, 2.1, lambda w, h: vdoor(w, h, 'teak', 'rustt')), ('vwin1', 1.5, 1.15, vwin), ('vwin2', 1.5, 1.15, lambda w, h: vwin(w, h, 'vgreen')), ('hut1', 3.0, 2.6, lambda w, h: hut(w, h, 0)), ('hut2', 3.0, 2.6, lambda w, h: hut(w, h, 1)), ('hut3', 3.0, 2.6, lambda w, h: hut(w, h, 2)), ('lobby', 4.2, 3.3, lobby), ('towlouv', 6.4, 3.2, louvres), ('towdoor', 5.0, 4.6, bigdoor),
 ('tower0', 12.8, 6.4, lambda w, h: tower(0)), ('tower1', 12.8, 6.4, lambda w, h: tower(1)), ('tower2', 12.8, 6.4, lambda w, h: tower(2))]
