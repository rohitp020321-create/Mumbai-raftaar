"""One-off things for the other roads: python sights.py out_folder [family ...]
   p-link.bin (bridges and harbour), p-land.bin (country roads), p-sam.bin (Samruddhi), p-metro.bin, p-sport.bin, p-farm.bin.
   Same frame as places.py: front faces -x, z along the road, y up, metres. Things on the road itself have x across it and stand on its middle."""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import places, street as st
from places import P, V, BOX, RECT, GOLD, IRON, MARBLE, homes, H, W1, build
CONC, PALE, WHITE, STEEL, GREY, RUST = (.46, .455, .435), (.60, .595, .57), (.80, .80, .78), (.40, .41, .42), (.20, .205, .21), (.20, .075, .035); RED, SAFF, TILED = (.52, .05, .035), (.80, .26, .03), (.36, .12, .06); YEL = (.72, .44, .03)
PV = np.pi


def new(far, seed, wall=CONC, trim=PALE, kind=0, pts=None): s = P(pts or RECT(1, 1), seed, far, wall, trim, kind); s.free = True; s.hard = []; s.up = 10.; return s
def limb(s, pts, w, d, tint, kind=0, c=.3):
    """A concrete member with its corners cut, along a path lying across the road. w: its width in that plane, d: along the road."""
    p = np.array(pts, float); m = len(p); w = np.broadcast_to(w, m); d = np.broadcast_to(d, m); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); g = np.stack([-t[:, 1], t[:, 0]], 1); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); R = []
    for i in range(m): a, b = w[i] / 2, d[i] / 2; R.append([np.array([p[i, 0] + g[i, 0] * u, p[i, 1] + g[i, 1] * u, v]) for u, v in ((a, -b + c), (a, b - c), (a - c, b), (-a + c, b), (-a, b - c), (-a, -b + c), (-a + c, -b), (a - c, -b))])
    for i in range(m - 1):
        u = 0.
        for j in range(8):
            a, b, e, f = R[i][j], R[i][(j + 1) % 8], R[i + 1][(j + 1) % 8], R[i + 1][j]; n = np.cross(b - a, f - a); n /= np.linalg.norm(n); mid = (a + e) / 2 - np.array([*(p[i] + p[i + 1]) / 2, 0]); n = n if n @ mid > 0 else -n; l = np.linalg.norm(b - a); s.quad(a, b, e, f, n, [(u, L[i]), (u + l, L[i]), (u + l, L[i + 1]), (u, L[i + 1])], tint, kind); u += l


# ---------- bridges and harbour ----------
def pylon(far, top, low, W=18.1):
    """A bridge tower: two legs that lean together into one mast, with a slot for the cables."""
    s = new(far, 11); C = (.66, .655, .63); k0 = top * .60
    for k in (-1, 1): limb(s, [(k * W * .86, low - .5), (k * (W - .5), -2.5), (k * W, .5), (k * (W - .9), 4), (k * (1.9 + (W - 1.9) * .5), k0 * .5 + 1), (k * 2.6, k0 - 3), (k * 1.7, k0 + 1)], [5.2, 5.0, 4.8, 4.6, 4.1, 3.7, 3.4], [4.8, 4.6, 4.4, 4.3, 3.9, 3.6, 3.6], C, 0, .5)
    limb(s, [(0, k0 - 4), (0, k0 + 2), (0, top - 2.4), (0, top)], [6.6, 6.2, 4.6, 4.2], [3.7, 3.7, 3.2, 3.0], C, 0, .55); limb(s, [(0, top), (0, top + 1.3)], [3.0, 2.2], [2.2, 1.6], V(C, .9), 0, .4); s.block(-W, W, -4.6, -2.0, -2.2, 2.2, V(C, .92), 0, True)
    for z, n in ((1.93, 1), (-1.93, -1)): s.quad((-.75, k0 + 3, z), (.75, k0 + 3, z), (.6, top - 2, z * .88), (-.6, top - 2, z * .88), (0, 0, n), [(0, 0), (1.5, 0), (1.5, 9), (0, 9)], (.16, .16, .16), 2)
    s.block(-W - 3.6, W + 3.6, low - 1.5, low + 1.9, -6.5, 6.5, V(C, .7), 0); s.block(-W - 3.8, W + 3.8, low - 1.5, low + .35, -6.7, 6.7, (.10, .095, .075), 0); s.ball(0, top + 1.8, 0, .55, .55, .55, (1., .10, .05), 4, 8, 4); s.hose([(0, top + 1.3, 0), (0, top + 6.5, 0)], [.09, .03], GREY, 6, 5)
    for k in (-1, 1): s.block(k * 1.9 - .5, k * 1.9 + .5, top - 3.4, top - 3.1, -2.4, 2.4, GREY, 5, True); s.ball(k * (W + 1.6), 1.2, 0, .3, .3, .3, (1., .85, .6), 4, 6, 4)
    s.up = top; return s.done()


def arch_of_light(far, w=16.9, h=13.):
    """A steel arch over the road with a strip of light along its inside."""
    s = new(far, 12); t = np.linspace(0, PV, 33 if not far else 13); a = [(np.cos(q) * w, 1 + np.sin(q) * h, 0) for q in t]; s.hose(a, .30, (.52, .54, .56), 10, 5, sq=1.35); s.hose([(x * .978, y - .36 * np.sin(q) - .05, 0) for (x, y, _), q in zip(a, t)], .075, W1, 5, 25)
    for k in (-1, 1): s.block(k * w - .75, k * w + .75, -.4, 1.15, -.75, .75, (.5, .5, .48), 2); s.prism(k * w, 0, [(.62, 1.15), (.62, 1.35), (.36, 1.7)], STEEL, 5, 8)
    s.up = h; return s.done()


def dargah(far):
    """White marble shrine on an islet, with arcades, a large dome, one tall minaret, and a causeway to the shore."""
    M, TR, S2 = (.80, .79, .745), (.84, .83, .78), (.50, .46, .38); s = new(far, 13, M, TR, 2, BOX(-9, 9, -9, 9)); Y = 2.6; ROCK = (.17, .15, .125); INS = (.15, .125, .09)
    s.spin(0, 0, [(36, -3.), (34, -.4), (31, .9), (26, 1.5), (0, 1.6)], ROCK, 0, 30); q = s.part(BOX(-20, 20, -17, 17), S2, TR, 18); [q.wall(a, b, -.6, Y) for a, b in q.E]; q.band(0, q.len, Y - .25, .3, .25, TR, ends=False, kind=2); q.rail(0, q.len, Y, 1.0, id=0); q.lid(Y, [(-20, 20, -17, 17)], (.60, .58, .53), 2)
    for a, b in s.E:
        g = np.linspace(a + 1.1, b - 1.1, 4); s.wall(a, a + 1.1, Y, Y + 7.6); s.wall(b - 1.1, b, Y, Y + 7.6)
        for c, d in zip(g[:-1], g[1:]): m = (c + d) / 2; s.hole(c, d, Y, Y + 6.1, 1.85, Y + 2.7, 2.25, m, 1.1, back=INS, inside=(.66, .64, .58)); s.rim(m, 1.85, Y + 2.7, 2.25, .3, .1, (.58, .44, .18), y0=Y); s.wall(c, d, Y + 6.1, Y + 7.6); s.fret(c + .3, d - .3, Y + 6.3, Y + 7.2, .03, 3, TR)
    s.band(0, s.len, Y + 7.6, .3, .9, TR, ends=False, kind=2); s.brackets(0, s.len, Y + 7.6, .9, .2, .5, .7); s.merlons(0, s.len, Y + 7.9, .8, .56, .8, .25, TR, 2); s.lid(Y + 7.8, [(-9, 9, -9, 9)], (.62, .61, .57), 2)
    s.prism(0, 0, [(6.3, Y + 7.8), (6.3, Y + 10.2)], M, 2, 16); o = s.part(s.around(0, 0, 6.32, 16)); [(o.wall(sum(e) / 2 - .5, sum(e) / 2 + .5, Y + 8.3, Y + 9.6, .0, (.10, .10, .095), 2), o.rim(sum(e) / 2, .5, Y + 9.2, .7, .16, .08, TR, y0=Y + 8.3)) for e in o.E]; s.prism(0, 0, [(6.3, Y + 10.2), (6.9, Y + 10.45), (6.9, Y + 10.7), (6.0, Y + 10.9)], TR, 2, 16); s.dome(0, 0, Y + 10.9, 5.8, 8.4, MARBLE, 2, 36, 'onion'); s.finial(0, 0, Y + 19, .75, GOLD, 13)
    for x in (-9, 9):
        for z in (-9, 9): s.prism(x, z, [(1.2, Y), (1.2, Y + 8.6)], M, 2); s.prism(x, z, [(1.2, Y + 8.6), (1.6, Y + 8.8), (1.6, Y + 9.0), (1.1, Y + 9.2)], TR, 2); s.kiosk(x, z, Y + 9.2, 1.1, 2.1, TR, MARBLE, 6, gold=GOLD)
    x, z = -14.5, 11.; s.prism(x, z, [(2.6, Y), (2.6, Y + 4.4)], M, 2, 4); s.prism(x, z, [(2.6, Y + 4.4), (2.9, Y + 4.6), (2.9, Y + 4.9), (1.7, Y + 5.6)], TR, 2, 4); s.prism(x, z, [(1.6, Y + 5.2), (1.25, Y + 24.)], M, 2, 8)
    for h in (Y + 12, Y + 18.4, Y + 24.): s.prism(x, z, [(1.35, h - 1.0), (1.9, h - .5), (2.3, h), (2.3, h + .22), (1.2, h + .24)], TR, 2, 8); s.prism(x, z, [(2.2, h + .22), (2.2, h + 1.18)], TR, 22, 8, id=1)
    s.kiosk(x, z, Y + 24.2, 1.25, 2.6, TR, MARBLE, 8, gold=GOLD)
    g = s.part(BOX(-22, -18.6, -4.2, 4.2)); [g.hole(*g.E[e], .4, Y + 5.6, 1.9, Y + 1.5, 2.3, deep=1.7, inside=(.66, .64, .58)) for e in (1, 3)]; [g.wall(*g.E[e], .4, Y + 5.6) for e in (0, 2)]; [g.rim(sum(g.E[e]) / 2, 1.9, Y + 1.5, 2.3, .32, .1, (.58, .44, .18), y0=.4) for e in (1, 3)]; g.band(0, g.len, Y + 5.6, .3, .5, TR, ends=False, kind=2); g.merlons(0, g.len, Y + 5.9, .8, .56, .8, .25, TR, 2); g.lid(Y + 5.8, [(-22, -18.6, -4.2, 4.2)], M, 2); [s.kiosk(-20.3, k * 3.4, Y + 5.8, .8, 1.6, TR, MARBLE, 6) for k in (-1, 1)]
    for z0, z1 in ((-15.5, -11.5), (11.8, 15.5)):   # low arcades along the sides
        c = s.part(BOX(-6 if z0 < 0 else 0, 17, z0, z1)); e = 2 if z0 < 0 else 0; a, b = c.E[e]; n = 5; w = np.linspace(a, b, n + 1); [(c.hole(p, r, Y, Y + 3.5, 1.35, Y + 1.5, 1.3, deep=.8, back=INS), c.rim((p + r) / 2, 1.35, Y + 1.5, 1.3, .2, .07, (.20, .36, .24), y0=Y)) for p, r in zip(w[:-1], w[1:])]; [c.wall(*c.E[i], Y, Y + 3.5) for i in range(4) if i != e]; c.band(0, c.len, Y + 3.5, .25, .5, TR, ends=False, kind=2); c.rail(0, c.len, Y + 3.75, .7, id=0); c.lid(Y + 3.7, [(-6 if z0 < 0 else 0, 17, z0, z1)], (.62, .61, .57), 2)
    s.block(-106, -21, -2.5, 1.5, -2.7, 2.7, (.33, .30, .25), 0); [s.block(-106, -23, 1.5, 1.72, k * 2.55 - .14, k * 2.55 + .14, PALE, 0) for k in (-1, 1)]; [s.hose([(u, 1.5, 2.45), (u, 5.2, 2.45), (u, 5.7, 2.1), (u, 5.8, 1.5)], .05, (.03, .09, .06), 5, 5) for u in range(-100, -24, 12)]
    s.up = 12; return s.done()


def seafort(far):
    """An old sea fort of dark rubble on a green point."""
    a = PV / 7 - np.arange(7) * 2 * PV / 7; r = np.array([17, 16, 15, 17.5, 16, 14.5, 17]); s = new(far, 14, (.20, .175, .14), (.30, .265, .21), 18, [(np.cos(t) * q * 1.05, np.sin(t) * q * 1.25) for t, q in zip(a, r)]); s.brick = True; s.spin(0, 0, [(42, -3), (40, .3), (36, 1.6), (27, 2.5), (0, 3.0)], (.13, .15, .06), 0, 28)
    top = 10.4; [s.wall(p, q, 1.8, top) for i, (p, q) in enumerate(s.E) if i != 3]; p, q = s.E[3]; s.hole(p, q, 1.8, top, 1.7, 4.2, 1.9, deep=2., back=(.06, .035, .02)); s.rim((p + q) / 2, 1.7, 4.2, 1.9, .5, .15, (.34, .30, .24), y0=2.2); s.band(0, s.len, top - 1.9, .35, .25, s.O, ends=False, kind=18); s.merlons(0, s.len, top, 1.9, 1.25, 1.1, .6, point=False); s.lid(top - 1.2, [(-9, 9, -9, 9)], (.16, .16, .08), 0)
    for t, q in zip(a, r):
        x, z = np.cos(t) * q * 1.05, np.sin(t) * q * 1.25; s.spin(x, z, [(4.3, 1.5), (3.5, top + .2)], s.T, 18, 16); s.spin(x, z, [(3.5, top + .2), (3.85, top + .4), (3.85, top + .8), (3.5, top + .9)], s.O, 18, 16); o = s.part(s.around(x, z, 3.5, 10)); o.brick = True; o.merlons(0, o.len, top + .9, 2.16, 1.3, 1.0, .5, point=False); s.spin(x, z, [(3.4, top + .85), (0, top + .9)], V(s.T, .8), 18, 10)
    s.block(-4, 4, top - 1.2, top + 3.4, -5, 5, (.50, .44, .33), 0); s.hip(-4, 4, -5, 5, top + 3.4, 2.6, TILED, .5); s.pennant(0, top + 5, 0, 8); R = np.random.default_rng(8); PT = [(.10, .33, .50), (.72, .50, .16), (.66, .30, .18), (.30, .48, .30), (.72, .68, .58), (.55, .16, .12), (.20, .42, .42)]
    for i in range(15):
        a = i * 2 * np.pi / 15 + R.uniform(-.1, .1); q = R.uniform(28.5, 33.5); x, z = np.cos(a) * q * 1.02, np.sin(a) * q * 1.06; w, d, h = R.uniform(2.2, 3.1), R.uniform(2.4, 3.6), R.choice([3.2, 3.2, 5.9]); c = PT[i % 7]; s.block(x - w, x + w, .5, 2 + h, z - d, z + d, c, 0); (s.hip if i % 3 else s.gable)(*((x - w, x + w, z - d, z + d, 2 + h, 1.5, TILED if i % 4 else (.28, .29, .30)) if i % 3 else (x - w, x + w, z - d, z + d, 2 + h, 1.4, TILED)))
        if not far: [s.quad((x + k * (w + .03), y, z + u - .45), (x + k * (w + .03), y, z + u + .45), (x + k * (w + .03), y + 1.2, z + u + .45), (x + k * (w + .03), y + 1.2, z + u - .45), (k, 0, 0), [(0, 0), (1, 0), (1, 1), (0, 1)], (.34, .22, .09) if R.random() < .5 else (.05, .06, .07), 25 if R.random() < .5 else 2) for k in (-1, 1) for u in (-1.2, 1.2) for y in ([3.0] if h < 4 else [3.0, 5.7])]
    s.up = top; return s.done()


def quaycrane(far):
    """A harbour crane for containers: it looks out over the ships, away from the road. Painted per copy."""
    s = new(far, 15); C, K = W1, 24; b = lambda p, q, w=1.1, h=None, t=C, k=K: s.bar(p, q, w, h or w, t, k)
    for z in (-8, 8):
        for x in (-7, 7): b((x, 1.6, z), (x, 36.5, z), 1.35); s.block(x - .8, x + .8, 0, 1.7, z - 3.4, z + 3.4, (.10, .10, .11), 5)
        b((-7, 14.5, z), (7, 14.5, z), 1.3, 1.9); b((-7, 35.5, z), (7, 35.5, z), 1.1, 1.6); b((-7, 16, z), (7, 35, z), .55)
    for x in (-7, 7): b((x, 14.5, -8), (x, 14.5, 8), 1.1, 1.7); b((x, 35.9, -8), (x, 35.9, 8), 1.1, 1.8); b((x, 2.2, -8), (x, 2.2, 8), .9, 1.2)
    for z in (-2.3, 2.3): b((-24, 37.6, z), (49, 37.6, z), .8, 1.9); [b((x, 36.5, z * 3.4), (0, 54, z * .7), .75) for x in (-7, 7)]; b((0, 53.6, z * .7), (20, 38.6, z), .34); b((0, 53.6, z * .7), (43, 38.6, z), .34); b((0, 53.6, z * .7), (-21, 38.6, z), .34)
    for x in range(-22, 49, 7): b((x, 37.5, -2.3), (x, 37.5, 2.3), .45)
    b((0, 54, -1.9), (0, 54, 1.9), .9); s.block(-21, -12, 38.6, 43, -3.1, 3.1, (.70, .70, .68), 19); s.block(-21.3, -11.7, 43, 43.3, -3.4, 3.4, GREY, 2); s.block(13, 16, 33, 36, -1.3, 1.3, (.72, .72, .70), 2, True); s.block(16.01, 16.1, 33.6, 35.5, -1.1, 1.1, (.03, .05, .06), 2); s.block(25, 27.6, 17.4, 20, -3.1, 3.1, (.48, .09, .04), 19, True); s.block(25.2, 27.4, 20.2, 20.7, -3.1, 3.1, YEL, 2, True)
    for z in (-2.2, 2.2): [s.hose([(x, 20.6, z), (x, 37, z * .8)], .05, (.03, .03, .03), 4, 2) for x in (25.6, 27)]
    for x in (-20, -4, 10, 24, 38): s.ball(x, 36.4, 2.9, .34, .24, .34, (1., .93, .78), 4, 6, 4); s.ball(x, 36.4, -2.9, .34, .24, .34, (1., .93, .78), 4, 6, 4)
    for p in ((0, 55, 0), (49, 39, 0)): s.ball(*p, .5, .5, .5, (1., .07, .03), 4, 6, 4)
    if not far:
        for i in range(8): y = 2 + i * 4.2; z0, z1 = (-6.4, -3.) if i % 2 else (-3., -6.4); s.bar((-8.3, y, z0), (-8.3, y + 4.2, z1), .7, .12, V(STEEL, .8), 5)
    s.up = 40; return s.done()


def ship(far, seed=3):
    """A container ship, bow towards -z, 126 metres; its waterline is at y = 0.4."""
    s = new(far, 16); R = np.random.default_rng(seed); B, L0, L1 = 9.2, -64., 60.; z = np.concatenate([np.linspace(L0, -36, 9 if not far else 4), np.linspace(-20, 48, 3), [L1 - 4, L1]]); t = np.clip((z - L0) / 28, 0, 1); deck = 8.6 + 2.6 * (1 - t) ** 2; e = np.clip((z - 40) / 20, 0, 1); bd = B * (1 - (1 - t) ** 2.3) * (1 - .1 * e) + .12; bw = B * (1 - (1 - t) ** 1.35) * (1 - .25 * e ** 2) + .05; lean = (1 - t) ** 2 * 5.
    ring = [[(k * bw[i] * .92, -1.5, z[i] + lean[i] * 1.5), (k * bw[i], 1.7, z[i] + lean[i]), (k * (bw[i] * .55 + bd[i] * .45), 5., z[i] + lean[i] * .5), (k * bd[i], deck[i], z[i])] for i in range(len(z)) for k in (1,)]
    for k in (-1, 1):
        for i in range(len(z) - 1):
            for j, c in enumerate(((.30, .035, .025), (.030, .045, .075), (.030, .045, .075))):
                q = [np.array(ring[i][j]), np.array(ring[i + 1][j]), np.array(ring[i + 1][j + 1]), np.array(ring[i][j + 1])]; q = [v * [k, 1, 1] for v in q]; n = np.cross(q[1] - q[0], q[3] - q[0]); n /= np.linalg.norm(n) or 1; n = n if n[0] * k >= 0 else -n; s.quad(*q, n, [(v[2] + 70, v[1] + 4) for v in q], c, 0)
            a, b = ring[i][3], ring[i + 1][3]; s.quad((0, a[1] - .9, a[2]), (0, b[1] - .9, b[2]), (b[0] * k, b[1] - .9, b[2]), (a[0] * k, a[1] - .9, a[2]), (0, 1, 0), [(0, a[2] + 70), (0, b[2] + 70), (9, b[2] + 70), (9, a[2] + 70)], (.17, .06, .04), 0); s.quad((a[0] * k * .97, a[1] - .9, a[2]), (b[0] * k * .97, b[1] - .9, b[2]), (b[0] * k * .97, b[1], b[2]), (a[0] * k * .97, a[1], a[2]), (-k, 0, 0), [(0, 0), (4, 0), (4, 1), (0, 1)], (.55, .55, .53), 2)
    x1 = ring[-1]; s.quad((-x1[0][0], -1.5, L1), (x1[0][0], -1.5, L1), (x1[3][0], x1[3][1], L1), (-x1[3][0], x1[3][1], L1), (0, 0, 1), [(0, 0), (9, 0), (9, 9), (0, 9)], (.030, .045, .075), 0)
    PICK = [(.45, .07, .035), (.05, .15, .36), (.06, .24, .15), (.56, .32, .04), (.56, .56, .54), (.30, .10, .05), (.10, .30, .38), (.42, .42, .40)]; w, h, y0 = 2.5, 2.6, 8.4
    for bay in range(11):
        c, d = -40 + bay * 6.5, -40 + bay * 6.5 + 6.1; top = [int(np.clip(3 + R.integers(-1, 3), 1, 5)) for _ in range(7)]; top = [max(1, min(top) + R.integers(0, 2)) for _ in top] if not far else [3] * 7
        for r in range(7):
            x = (r - 3.5) * w
            for l in range(top[r]):
                y = y0 + l * h; col = PICK[R.integers(0, 8)]; f = lambda p, n: s.quad(*p, n, [(0, 0), (6.1, 0), (6.1, h), (0, h)], col, 19)
                if r == 0 or top[r - 1] <= l: f([(x, y, c), (x, y, d), (x, y + h, d), (x, y + h, c)], (-1, 0, 0))
                if r == 6 or top[r + 1] <= l: f([(x + w, y, c), (x + w, y, d), (x + w, y + h, d), (x + w, y + h, c)], (1, 0, 0))
                if not far or bay in (0, 10): f([(x, y, c), (x + w, y, c), (x + w, y + h, c), (x, y + h, c)], (0, 0, -1)); f([(x, y, d), (x + w, y, d), (x + w, y + h, d), (x, y + h, d)], (0, 0, 1))
                if l == top[r] - 1: f([(x, y + h, c), (x + w, y + h, c), (x + w, y + h, d), (x, y + h, d)], (0, 1, 0))
    q = s.part(BOX(-8.2, 8.2, 36, 47), (.72, .72, .69), W1, 2); top = 25.6; [q.wall(a, b, 7.5, top) for a, b in q.E]
    for a, b in q.E:
        n = int((b - a) / 2.2); g = np.linspace(a + .8, b - .8, n + 1)
        for f in range(5): [q.face(m + .35, m + 1.45, 10.4 + f * 2.75, 11.5 + f * 2.75, .05, tint=(1., .80, .52) if R.random() < .62 else (.05, .06, .07), kind=25 if R.random() < .7 else 2) for m in g[:-1]]; q.band(a, b, 9.2 + f * 2.75, .14, .5 if not far else .1, WHITE, ends=False, kind=2)
    s.block(-9.6, 9.6, top, top + 2.9, 35, 41, (.74, .74, .71), 2, True); s.block(-9.65, 9.65, top + 1.1, top + 2.2, 34.95, 41.05, (.04, .055, .07), 2); s.block(-2.4, 2.4, top, top + 6.5, 43, 47.5, (.50, .05, .03), 24 if 0 else 2); s.block(-2.45, 2.45, top + 4.6, top + 6.6, 42.9, 47.6, (.02, .02, .022), 2); s.hose([(0, top + 2.9, 38), (0, top + 11, 38)], [.28, .12], WHITE, 6, 2); s.bar((-3, top + 7.5, 38), (3, top + 7.5, 38), .2, .2, WHITE); s.ball(0, top + 11.3, 38, .5, .5, .5, (1, .96, .85), 4, 6, 4); s.hose([(0, 10.5, -56), (0, 21, -56)], [.25, .12], WHITE, 6, 2); s.ball(0, 21.3, -56, .45, .45, .45, (1, .96, .85), 4, 6, 4)
    for k in (-1, 1): s.ball(k * 9.2, 15.5, 45, 1.3, 1.1, 3.6, (.75, .17, .03), 2, 10, 6); s.ball(k * 9.9, top + 1.5, 38, .3, .3, .3, (1, .08, .03) if k < 0 else (.1, 1, .3), 4, 6, 4)
    s.up = 20; return s.done()


def tank(far, r=8., h=13.):
    """A white fuel tank with its winding stair."""
    s = new(far, 17); C = (.64, .645, .64); s.spin(0, 0, [(r, 0), (r, h)], C, 0, 40); s.spin(0, 0, [(r, h), (r + .25, h + .02), (r + .25, h + .22), (r * .55, h + 1.3), (0, h + 1.8)], V(C, .95), 0, 40); s.spin(0, 0, [(r + 1.4, -.3), (r + 1.4, .25), (r, .3)], CONC, 0, 40); s.spin(0, 0, [(r + .03, h * .72), (r + .03, h * .80)], RED, 2, 40); [s.spin(0, 0, [(r + .06, h * f - .06), (r + .06, h * f + .06)], V(C, .75), 2, 40) for f in (.25, .5)] if not far else 0
    if not far:
        o = s.part(s.around(0, 0, r + .15, 28)); [o.face(a, b, h + .25, h + 1.3, 0, tint=YEL, kind=22, id=1) for a, b in o.E]; n = 30
        for i in range(n): a = PV * .72 + i / n * 1.9; c, d = np.cos(a), np.sin(a); y = (i + 1) / n * h; s.bar((c * (r + .1), y, d * (r + .1)), (c * (r + 1.), y, d * (r + 1.)), .75, .06, STEEL, 5); s.hose([(c * (r + 1.), y, d * (r + 1.)), (c * (r + 1.), y + 1.05, d * (r + 1.))], .025, YEL, 4, 2)
        s.hose([(np.cos(a) * (r + 1.), y + 1.05, np.sin(a) * (r + 1.)) for a, y in [(PV * .72 + i / n * 1.9, (i + 1) / n * h) for i in range(n)]], .035, YEL, 5, 2)
    for a in (2.4, 3.9): s.hose([(np.cos(a) * (r + 2.2), 0, np.sin(a) * (r + 2.2)), (np.cos(a) * (r + 2.2), h + 3, np.sin(a) * (r + 2.2))], .1, GREY, 6, 5); s.ball(np.cos(a) * (r + 1.9), h + 3, np.sin(a) * (r + 1.9), .3, .2, .3, (1., .93, .78), 4, 6, 4)
    s.up = h; return s.done()


# ---------- country roads ----------
def salt(far):
    """A heap of sea salt, 3.2 metres across."""
    s = new(far, 21); R = np.random.default_rng(5); n, prof = (18, 7) if not far else (9, 3), [(1.62, -.05), (1.5, .10), (1.18, .42), (.78, .86), (.42, 1.22), (.18, 1.38), (.001, 1.43)]; n = n[0]; prof = prof if not far else [prof[0], prof[3], prof[6]]; w = 1 + R.uniform(-.07, .07, (len(prof), n)) + .05 * np.sin(np.arange(n) * 2 * np.pi / n * 2 + 1); th = np.arange(n) * 2 * np.pi / n; X = np.array([[(np.cos(a) * r * w[i, j], y + R.uniform(-.02, .02), np.sin(a) * r * w[i, j]) for j, a in enumerate(th)] for i, (r, y) in enumerate(prof)])
    N = np.array([[np.array([np.cos(a) * .72, .69, np.sin(a) * .72]) if 0 < i < len(prof) - 1 else np.array([np.cos(a) * .5, .85, np.sin(a) * .5]) for a in th] for i in range(len(prof))])
    for i in range(len(prof) - 1):
        for j in range(n): k = (j + 1) % n; s.quad(X[i, j], X[i, k], X[i + 1, k], X[i + 1, j], [N[i, j], N[i, k], N[i + 1, k], N[i + 1, j]], [(j * .5, i * .5), (j * .5 + .5, i * .5), (j * .5 + .5, i * .5 + .5), (j * .5, i * .5 + .5)], (.93, .94, .95), 24)
    return s.done()


def table(s, x, z, top, w=.8, d=.8, h=.74):
    s.block(x - w / 2, x + w / 2, h - .05, h, z - d / 2, z + d / 2, top, 2, True); [s.block(x + i * (w / 2 - .06) - .025, x + i * (w / 2 - .06) + .025, 0, h - .05, z + j * (d / 2 - .06) - .025, z + j * (d / 2 - .06) + .025, GREY, 5) for i in (-1, 1) for j in (-1, 1)] if not s.far else 0
def chair(s, x, z, a, c):
    """A moulded plastic chair, looking along a."""
    if s.far: s.block(x - .22, x + .22, .2, .8, z - .22, z + .22, c, 2); return
    d, e = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)]); f = lambda u, y, v: (x + d[0] * u + e[0] * v, y, z + d[1] * u + e[1] * v); s.bar(f(-.22, .44, 0), f(.24, .46, 0), .46, .04, c); s.bar(f(-.22, .44, 0), f(-.32, .90, 0), .44, .035, c); [s.bar(f(u, 0, v), f(u * .9, .44, v), .05, .05, c) for u in (-.2, .2) for v in (-.19, .19)]; [s.bar(f(-.22, .66, v), f(.18, .66, v), .05, .03, c) for v in (-.24, .24)]
def cot(s, x, z, turn=0.):
    """A charpoy: rope bed on a wooden frame."""
    c, d = np.cos(turn), np.sin(turn); f = lambda u, y, v: (x + c * u - d * v, y, z + d * u + c * v); W = (.24, .12, .05)
    for u in (-.5, .5): s.bar(f(u, .42, -1.), f(u, .42, 1.), .07, .07, W); [s.bar(f(u, 0, v), f(u, .52, v), .08, .08, W) for v in (-.97, .97)]
    for v in (-.97, .97): s.bar(f(-.5, .42, v), f(.5, .42, v), .07, .07, W)
    s.quad(f(-.47, .43, -.95), f(.47, .43, -.95), f(.47, .43, .95), f(-.47, .43, .95), (0, 1, 0), [(0, 0), (.9, 0), (.9, 1.9), (0, 1.9)], (.62, .53, .36), 24)


def dhaba(far):
    """A highway eating house: kitchen behind, open front under a tin roof, cots and tables, a frame for its board. 24 metres of front."""
    WALL_, GRN = (.74, .42, .20), (.03, .30, .16); s = new(far, 22, WALL_, W1, 0, BOX(5.5, 13, -11, 11)); a, b = s.E[1]; h = 3.9; g = np.linspace(a, b, 6)
    for i, (p, q) in enumerate(zip(g[:-1], g[1:])): t = ['chai', 'patio1', 'kirana', 'patio2', 'shutg'][i]; m = (p + q) / 2; w = 1.7 if 'patio' not in t else 1.35; hh = 2.7 if 'patio' not in t else 2.35; s.wall(p, m - w, 0, h); s.wall(m + w, q, 0, h); s.wall(m - w, m + w, hh, h); s.pane(m - w, m + w, 0, hh, -.12, t, W1, 251)
    [s.wall(*s.E[e], 0, h) for e in (0, 2, 3)]; s.band(0, s.len, 0, .9, .03, (.30, .05, .03), ends=False, under=False, kind=2); s.band(0, s.len, h, .25, .2, W1, ends=False, kind=2); s.lid(h + .2, [(5.5, 13, -11, 11)], (.34, .32, .29), 0); s.tanks(h + .2, 2) if not far else 0
    s.slope((-.2, 3.05, -12), (-.2, 3.05, 12), (5.9, 4.25, 12), (5.9, 4.25, -12), (.36, .09, .05), 19); s.quad((-.2, 3.0, -12), (-.2, 3.0, 12), (5.9, 4.2, 12), (5.9, 4.2, -12), (.2, -.98, 0), [(0, 0), (24, 0), (24, 6), (0, 6)], (.30, .27, .23), 2); s.block(-.3, -.1, 2.82, 3.1, -12, 12, GRN, 2, True)
    for z in (-11.6, -7, -2.4, 2.4, 7, 11.6): s.hose([(.1, 0, z), (.1, 3.0, z)], .09, W1, 8, 2); [s.spin(.1, z, [(.095, y), (.095, y + .28)], GRN if k % 2 else SAFF, 2, 8) for k, y in enumerate(np.arange(.2, 2.6, .5))]; s.bar((.1, 3.0, z), (5.7, 4.15, z), .08, .12, GREY, 5)
    s.block(-.5, 5.5, -.1, .14, -12, 12, (.34, .31, .27), 0)
    for z in np.arange(-9.5, 10, 3.8): s.quad((2.4, 3.3, z - .6), (2.4, 3.3, z + .6), (2.48, 3.3, z + .6), (2.48, 3.3, z - .6), (0, -1, 0), [(0, 0), (1, 0), (1, .1), (0, .1)], (1., .96, .86), 4)
    for z in (-6.5, 6.5): [s.hose([(-.25, 3., z + k * 2.9), (-.35, 6.3, z + k * 2.9)], .055, GREY, 6, 5) for k in (-1, 1)]; s.bar((-.3, 4.6, z - 2.9), (-.3, 4.6, z + 2.9), .06, .06, GREY, 5); s.bar((-.35, 6.2, z - 2.9), (-.35, 6.2, z + 2.9), .06, .06, GREY, 5)
    for i, z in enumerate((-9., -4.5, 0., 4.5, 9.)):
        table(s, 2.4, z, (.50, .10, .05) if i % 2 else (.66, .64, .58), 1.0, .8); c = [(.50, .03, .03), (.05, .16, .42), (.60, .58, .54)][i % 3]; chair(s, 1.45, z - .05, 0, c); chair(s, 3.25, z + .05, np.pi, c)
    for z, tn in ((-9, .15), (-5.2, -.1), (4.4, .1), (8.4, -.2)): cot(s, -2.9, z, tn)
    for z in (-4.4, -3.4): s.spin(4.7, z, [(.46, .1), (.52, .5), (.40, 1.0), (.28, 1.05), (.25, .9)], (.33, .15, .08), 0, 12)   # clay ovens
    s.spin(4.9, 10.4, [(.32, .14), (.32, 1.0), (.3, 1.02), (0, 1.02)], (.05, .17, .38), 2, 12); s.hose([(6, 3.9, 9), (6, 6.4, 9)], .12, RUST, 8, 5)
    if not far: [s.ball(-.22, 2.72 - .05 * (k % 2), z, .05, .06, .05, (.80, .32, .02) if k % 3 else (.78, .55, .03), 2, 5, 3) for k, z in enumerate(np.arange(-11.8, 11.9, .22))]
    s.up = 5; return s.done()


def pump(far):
    """A petrol pump: lit canopy on four legs, two islands, a shop, and a tall price board."""
    s = new(far, 23); OR, W_ = (.80, .27, .02), (.80, .80, .78); x0, x1, z0, z1, y = 0., 14., -11., 11., 5.85
    for (a, b, n) in (((x0, z0), (x0, z1), (-1, 0, 0)), ((x1, z0), (x1, z1), (1, 0, 0)), ((x0, z0), (x1, z0), (0, 0, -1)), ((x0, z1), (x1, z1), (0, 0, 1))): [s.quad((a[0] + n[0] * o, y + h, a[1] + n[2] * o), (b[0] + n[0] * o, y + h, b[1] + n[2] * o), (b[0] + n[0] * o, y + k, b[1] + n[2] * o), (a[0] + n[0] * o, y + k, a[1] + n[2] * o), n, [(0, 0), (20, 0), (20, 1), (0, 1)], c, K) for h, k, c, o, K in ((0, 1.1, W_, 0, 2), (.05, .22, OR, .02, 2), (.88, 1.05, OR, .02, 2))]
    s.quad((x0, y, z0), (x0, y, z1), (x1, y, z1), (x1, y, z0), (0, -1, 0), [(0, 0), (22, 0), (22, 14), (0, 14)], (.95, .95, .93), 2); s.quad((x0, y + 1.1, z0), (x0, y + 1.1, z1), (x1, y + 1.1, z1), (x1, y + 1.1, z0), (0, 1, 0), [(0, 0), (22, 0), (22, 14), (0, 14)], (.5, .5, .48), 0)
    for x in (2.6, 7, 11.4):
        for z in (-8.5, -4.2, 0, 4.2, 8.5): s.quad((x - .35, y - .02, z - .35), (x - .35, y - .02, z + .35), (x + .35, y - .02, z + .35), (x + .35, y - .02, z - .35), (0, -1, 0), [(0, 0), (1, 0), (1, 1), (0, 1)], (1., .98, .94), 4)
    for x in (3.6, 10.4):
        s.block(x - .75, x + .75, 0, .2, -8.6, 8.6, (.52, .50, .46), 0); [s.block(x - .78, x + .78, .02, .16, z - .25, z + .25, YEL if k % 2 else (.03, .03, .03), 2) for k, z in enumerate((-8.4, -7.9, 7.9, 8.4))]
        for z in (-6.6, 6.6): s.block(x - .3, x + .3, 0, y, z - .3, z + .3, W_, 2); s.block(x - .33, x + .33, .2, 1.3, z - .33, z + .33, OR, 2)
        for z in (-3.6, 0, 3.6):
            s.block(x - .36, x + .36, .2, 1.95, z - .55, z + .55, (.05, .10, .28), 2); s.block(x - .30, x + .30, 1.95, 2.35, z - .55, z + .55, W_, 2, True); [s.quad((x + k * .37, 1.25, z - .4), (x + k * .37, 1.25, z + .4), (x + k * .37, 1.8, z + .4), (x + k * .37, 1.8, z - .4), (k, 0, 0), [(0, 0), (.8, 0), (.8, .5), (0, .5)], (.30, .50, .62), 25) for k in (-1, 1)]
            if not far: [s.hose([(x + k * .3, 1.5, z + q * .58), (x + k * .5, 1.0, z + q * .72), (x + k * .42, .55, z + q * .66), (x + k * .30, 1.15, z + q * .62)], .025, (.02, .02, .02), 5, 2) for k in (-1, 1) for q in (-1, 1)]
    q = s.part(BOX(16.5, 21.5, -7, 7), W_, OR, 2); a, b = q.E[1]; [q.wall(*q.E[e], 0, 3.7) for e in (0, 2, 3)]; q.pane(a + .6, a + 5.6, 0, 3.1, .02, 'towdoor', W1, 252); q.wall(a, b, 0, 3.7); q.pane(b - 7.4, b - 4, 0, 2.7, .02, 'cafe', W1, 253); q.pane(b - 3.8, b - .4, 0, 2.7, .02, 'kirana', W1, 254); q.band(0, q.len, 3.2, .5, .12, OR, ends=False, kind=2); q.band(0, q.len, 3.7, .2, .3, W_, ends=False, kind=2); q.lid(3.9, [(16.5, 21.5, -7, 7)], (.4, .39, .37), 0)
    s.block(-3.4, -3.0, 0, 7.2, 9.6, 12.0, (.05, .10, .28), 2); s.block(-3.45, -2.95, 5.4, 7.0, 9.7, 11.9, OR, 2, True)
    for i, c in enumerate(((.1, 1., .35), (1., .75, .1), (1., .2, .1))): [s.quad((x, 2.2 + i, 10.0), (x, 2.2 + i, 11.6), (x, 2.8 + i, 11.6), (x, 2.8 + i, 10.0), (k, 0, 0), [(0, 0), (1, 0), (1, 1), (0, 1)], V(c, .6), 25) for x, k in ((-3.42, -1), (-2.98, 1))]
    s.up = 7; return s.done()


def busstand(far):
    """A small bus shelter with a bench."""
    s = new(far, 24); s.block(0, 3.6, -.3, .22, -4.7, 4.7, (.42, .40, .35), 0); s.block(3.1, 3.3, .22, 2.9, -4.4, 4.4, (.66, .36, .05), 0); s.block(3.05, 3.35, .22, .95, -4.45, 4.45, (.36, .09, .05), 0); s.slope((-.5, 2.75, -5), (-.5, 2.75, 5), (3.9, 3.45, 5), (3.9, 3.45, -5), (.34, .08, .045), 19); s.quad((-.5, 2.7, -5), (-.5, 2.7, 5), (3.9, 3.4, 5), (3.9, 3.4, -5), (.1, -1, 0), [(0, 0), (9, 0), (9, 4), (0, 4)], (.3, .28, .25), 2); s.block(-.56, -.44, 2.62, 3.1, -5, 5, (.72, .70, .64), 2, True); s.block(-.6, -.5, 2.68, 3.04, -3.4, 3.4, (.50, .04, .03), 2, True)
    for z in (-4.2, 0, 4.2): s.hose([(.2, .2, z), (.2, 2.85, z)], .07, (.05, .17, .34), 8, 2)
    s.block(2.45, 3.0, .60, .68, -4, 4, (.34, .18, .08), 2, True); [s.block(2.55, 2.9, .22, .6, z - .08, z + .08, (.45, .43, .38), 0) for z in (-3.4, 0, 3.4)]; s.hose([(-.9, 0, 5.4), (-.9, 2.8, 5.4)], .05, GREY, 6, 5); s.spin(-.9, 5.4, [(.0, 2.6)], RED) if 0 else s.block(-.95, -.85, 2.3, 3.0, 5.0, 5.8, (.50, .04, .03), 2, True); return s.done()


def fruit(far, c1=(.72, .33, .03), c2=(.62, .42, .05), green=(.07, .17, .03)):
    """A roadside fruit seller: crates on a bench, a striped umbrella, a hand-held scale."""
    s = new(far, 25); R = np.random.default_rng(3); WD = (.30, .17, .08); s.block(-.55, .55, 0, .62, -1.9, 1.9, WD, 2)
    for i, z in enumerate((-1.25, 0, 1.25)):
        s.block(-.62, .5, .62, .86, z - .55, z + .55, (.42, .27, .13), 2)
        if far: s.ball(-.05, .84, z, .5, .34, .48, c1, 24, 6, 3, 0); continue
        for a in range(5):
            for b in range(5):
                u, w = -.46 + a * .215 + R.uniform(-.03, .03), z - .42 + b * .21 + R.uniform(-.03, .03); e = max(abs(a - 2), abs(b - 2)); s.ball(u, .88 + (2 - e) * .10, w, .095, .088, .11, V(c1 if R.random() < .72 else c2 if R.random() < .7 else green, R.uniform(.8, 1.1)), 24, 6, 4, -.45)
    s.hose([(.2, 0, 1.75), (.2, 2.75, 1.75)], .03, STEEL, 6, 5); n = 8; PICK = [(.62, .04, .05), (.72, .70, .64)]; o = [(.2 + np.cos(i * PV / 4) * 1.55, 2.25, 1.15 + np.sin(i * PV / 4) * 1.55) for i in range(n + 1)]; tip = (.2, 2.86, 1.15)
    for i in range(n): a, b = np.array(o[i]), np.array(o[i + 1]); m = np.cross(b - a, np.array(tip) - a); m /= np.linalg.norm(m); m = m if m[1] > 0 else -m; s.quad(a, b, tip, tip, m, [(0, 0), (1, 0), (1, 1), (1, 1)], PICK[i % 2], 2); s.quad(a, b, tip, tip, -m, [(0, 0), (1, 0), (1, 1), (1, 1)], V(PICK[i % 2], .7), 2); s.quad(a, b, b - [0, .16, 0], a - [0, .16, 0], (a + b) / 2 - [.2, 2.25, 1.15], [(0, 0), (1, 0), (1, .2), (0, .2)], PICK[i % 2], 2)
    s.up = 3; return s.done()


def konkantemple(far):
    """A Konkan village temple: laterite base, open hall under two tiers of tiled roof, a white domed tower, a tower of lamps."""
    WHT, BL = (.78, .76, .70), (.05, .22, .42); s = new(far, 26, WHT, SAFF, 0, BOX(-5.4, 6.6, -5, 5)); s.T = (.34, .13, .07); s.brick = True; [s.wall(a, b, -1.2, 1., kind=18) for a, b in s.E]; s.band(0, s.len, 1.0, .14, .12, (.50, .46, .40), ends=False, kind=2); s.lid(1.1, [(-5.4, 6.6, -5, 5)], (.44, .36, .29), 2); s.T = WHT
    [s.block(-5.5 - .42 * (4 - i), -5.4, -1.2, -.05 + i * .28, -1.7, 1.7, (.46, .42, .37), 0) for i in range(4)]
    for x in (-4.9, -1.7, 1.5):   # pillars round the open hall
        for z in (-4.3, -1.5, 1.5, 4.3):
            if x == 1.5 and abs(z) < 2: continue
            s.prism(x, z, [(.26, 1.1), (.26, 1.9), (.17, 2.0), (.17, 3.5), (.30, 3.75), (.30, 3.9)], BL if x < 1 else WHT, 2, 8)
    for z in (-4.3, 4.3): s.block(-4.9, 1.5, 1.1, 1.75, z - .16, z + .16, WHT, 0)
    [s.block(-5.05, -4.75, 1.1, 1.75, *sorted((k * 1.7, k * 4.3)), WHT, 0) for k in (-1, 1)]; s.hip(-5.1, 1.9, -4.5, 4.5, 3.9, 2.2, TILED, 1.1); s.block(-3.4, .2, 5.2, 6.3, -2.2, 2.2, (.30, .16, .08), 2); s.hip(-3.4, .2, -2.2, 2.2, 6.3, 1.7, TILED, .8); s.block(-5, 1.8, 3.72, 3.92, -4.4, 4.4, (.22, .11, .05), 2, True)
    q = s.part(BOX(1.7, 6.2, -2.6, 2.6), WHT, SAFF, 0); [q.wall(*q.E[e], 1.1, 5.6) for e in range(4)]; a, b = q.E[1]; m = (a + b) / 2; q.face(m - .75, m + .75, 1.1, 3.4, .03, tint=(.16, .05, .02), kind=2); q.face(m - .55, m + .55, 1.3, 3.1, .05, tint=(.62, .32, .10), kind=25); q.rim(m, .75, 2.9, .9, .2, .08, SAFF, y0=1.1); [q.band(0, q.len, y, .22, .22, c, ends=False, kind=2) for y, c in ((1.2, RED), (5.4, SAFF))]; x = 3.95
    s.prism(x, 0, [(2.75, 5.6), (2.75, 7.2)], WHT, 2, 8); [s.prism(x, 0, [(2.76, y), (2.95, y + .1), (2.95, y + .24), (2.76, y + .3)], c, 2, 8) for y, c in ((5.6, SAFF), (7.1, YEL))]; o = s.part(s.around(x, 0, 2.77, 8)); [(o.wall(sum(e) / 2 - .5, sum(e) / 2 + .5, 5.95, 6.85, .0, BL, 2), o.rim(sum(e) / 2, .5, 6.5, .5, .14, .06, SAFF, y0=5.95)) for e in o.E]
    s.prism(x, 0, [(2.2, 7.4), (2.2, 8.8)], WHT, 2, 8); s.prism(x, 0, [(2.2, 8.7), (2.45, 8.85), (2.45, 9.0), (2.1, 9.1)], SAFF, 2, 8); s.dome(x, 0, 9.1, 2.05, 2.3, WHT, 2, 20, 'ribbed', False); s.spin(x, 0, [(.75, 11.2), (.95, 11.4), (.95, 11.6), (.6, 11.75)], SAFF, 2, 12); s.spin(x, 0, [(.35, 11.7), (.52, 12.0), (.42, 12.35), (.18, 12.5), (.28, 12.65), (.1, 12.85), (.02, 13.4)], GOLD, 13, 10)
    for i in range(4): a = PV / 4 + i * PV / 2; s.kiosk(x + np.cos(a) * 2.75, np.sin(a) * 2.75, 7.3, .5, .9, WHT, SAFF, 6)
    s.pennant(x + .9, 11.4, 0, 3.0, turn=.5); STN = (.085, .08, .075); z = -3.6; X = -8.2; s.prism(X, z, [(1.5, -1.2), (1.5, -.3), (1.2, -.2), (1.2, .5)], STN, 18, 8); s.prism(X, z, [(.8, .5), (.42, 6.0)], STN, 2, 8); s.prism(X, z, [(.42, 6.0), (.72, 6.25), (.72, 6.45), (.3, 6.5)], STN, 2, 8)
    if not far: [s.bar((X, y, z), (X + np.cos(a) * r, y + .12, z + np.sin(a) * r), .12, .1, STN) for y, r in ((1.3, 1.05), (2.2, .98), (3.1, .9), (4.0, .82), (4.9, .74)) for a in np.arange(8) * PV / 4]
    z = 3.4; s.block(X - .55, X + .55, -1.2, .4, z - .55, z + .55, (.70, .30, .10), 0); s.block(X - .65, X + .65, .4, .52, z - .65, z + .65, WHT, 2, True); [s.ball(X + u, .9 + v, z + w, .3, .34, .3, (.06, .17, .035), 24, 6, 4) for u, v, w in ((0, .1, 0), (.18, 0, .1), (-.16, -.05, -.12))]; s.up = 8; return s.done()


def shrine(far):
    """A small roadside temple: lit sanctum, four painted pillars, a stepped tower, bells and marigolds."""
    WHT, OR, YL = (.78, .74, .66), (.80, .25, .03), (.76, .48, .05); s = new(far, 27, WHT, OR, 0, BOX(-1.0, 2.6, -1.9, 1.9)); s.block(-3.6, 3.2, -.2, .55, -3.1, 3.1, (.55, .52, .47), 0); s.block(-3.64, 3.24, .38, .56, -3.14, 3.14, OR, 2); [s.block(-3.6 - .35 * (2 - i), -3.5, -.2, .1 + i * .2, -1.1, 1.1, (.5, .47, .42), 0) for i in range(2)]; h = 3.9
    a, b = s.E[1]; m = (a + b) / 2; s.hole(a, b, .55, h, .95, 2.2, 1.1, deep=.5, back=(.34, .16, .06), tint=OR); s.wall(m - .95, m + .95, .55, 3.3, -.45, (.62, .30, .10), 25); [s.wall(*s.E[e], .55, h, 0, OR) for e in (0, 2, 3)]; s.rim(m, .95, 2.2, 1.1, .22, .08, YL, y0=.55); [s.band(0, s.len, y, .18, .14, c, ends=False, kind=2) for y, c in ((.9, YL), (h - .2, WHT))]; s.ball(-.55, 1.25, 0, .34, .42, .30, (.70, .18, .03), 2, 10, 7); s.ball(-.55, 1.85, 0, .22, .24, .2, (.70, .18, .03), 2, 10, 7); s.block(-.85, -.3, .55, .95, -.5, .5, MARBLE, 2)
    for z in (-2.2, 2.2): s.prism(-3.0, z, [(.24, .55), (.24, 1.0), (.15, 1.1), (.15, 2.9), (.28, 3.15), (.28, 3.3)], YL, 2, 8)
    s.block(-3.5, -.9, 3.3, 3.5, -2.7, 2.7, WHT, 2, True); s.block(-3.56, -.9, 3.34, 3.62, -2.76, 2.76, OR, 2); s.spin(-2.9, 0, [(.20, 2.75), (.16, 2.95), (.05, 3.05), (.02, 3.3)], GOLD, 13, 10); x = .8
    for i in range(8):
        k = i / 8; r0, r1 = 2.55 * (1 - .74 * k ** 1.5), 2.55 * (1 - .74 * ((i + 1) / 8) ** 1.5); y = h + i * .72; c = (WHT, OR, YL)[i % 3]; s.prism(x, 0, [(r0, y), (r1 * 1.02, y + .56)], c, 0, 4); s.prism(x, 0, [(r1 * 1.02, y + .56), (r1 * 1.12, y + .62), (r1 * 1.12, y + .70), (r1, y + .72)], WHT if i % 3 else YL, 2, 4); q = r1 * .36
        for u, v in ((1, 0), (-1, 0), (0, 1), (0, -1)): w = r0 * .7071; s.block(x + u * w - (.5 * q if v else .12), x + u * w + (.5 * q if v else .12), y, y + .58, v * w - (.5 * q if u else .12), v * w + (.5 * q if u else .12), (YL, WHT, OR)[i % 3], 2)
    y = h + 5.76; s.spin(x, 0, [(.45, y), (.85, y + .15), (.85, y + .4), (.45, y + .55)], YL, 2, 14); s.spin(x, 0, [(.25, y + .5), (.42, y + .8), (.34, y + 1.1), (.13, y + 1.25), (.2, y + 1.4), (.02, y + 2.)], GOLD, 13, 10); s.pennant(x + .6, y + .2, 0, 2.6, turn=2.6)
    if not far:
        for z0, z1 in ((-2.6, 0), (0, 2.6)): [s.ball(-3.55, 3.2 - .35 * np.sin(k / 12 * PV), z0 + (z1 - z0) * k / 12, .06, .06, .06, (.82, .33, .02) if k % 3 else (.80, .58, .04), 2, 5, 3) for k in range(13)]
        for z in (-3.0, 3.0): s.bar((-3.5, 1.35, z), (3.1, 1.35, z), .04, .04, STEEL, 5); [s.bar((u, .55, z), (u, 1.35, z), .035, .035, STEEL, 5) for u in np.linspace(-3.5, 3.1, 8)]
    s.up = 9; return s.done()


# ---------- Samruddhi ----------
def toll(far, w=17.1):
    """The toll canopy: a white shell arched over both roads on branching steel, booths at the sides."""
    s = new(far, 31); W_, OR = (.80, .80, .79), (.80, .28, .03); n = 18 if not far else 8; u = np.linspace(-.9, .9, n + 1); f = lambda q, d=0: np.array([np.sin(q) * (w / np.sin(.9) + d), 7.1 + (np.cos(q) - np.cos(.9)) * 5 + d, 0])
    for a, b in zip(u[:-1], u[1:]):
        p, q, N = f(a), f(b), np.array([np.sin((a + b) / 2) * .28, 1, 0]); N /= np.linalg.norm(N); z = [0, 0, 1]; o = lambda v, zz, d=0.: v + np.array([0, d, zz]); s.quad(o(p, -9, .45), o(q, -9, .45), o(q, 9, .45), o(p, 9, .45), N, [(a * 20 + 30, 0), (b * 20 + 30, 0), (b * 20 + 30, 18), (a * 20 + 30, 18)], W_, 2); s.quad(o(p, -9), o(q, -9), o(q, 9), o(p, 9), -N, [(a * 20 + 30, 0), (b * 20 + 30, 0), (b * 20 + 30, 18), (a * 20 + 30, 18)], (.66, .66, .64), 2)
        if not far: s.bar(o(p, -9, .50), o(p, 9, .50), .07, .12, V(W_, .9))
    for zz in (-9, 9): s.hose([f(q) + [0, .22, zz] for q in u], .30, OR, 8, 2)
    for x in np.linspace(-14, 14, 8):
        q = np.arcsin(x / (w / np.sin(.9))); y = f(q)[1]; [s.quad((x - .3, y - .06, zz - .7), (x - .3, y - .06, zz + .7), (x + .3, y - .06, zz + .7), (x + .3, y - .06, zz - .7), (0, -1, 0), [(0, 0), (1, 0), (1, 1), (0, 1)], (1., .98, .94), 4) for zz in (-5, 0, 5)]
    for x in (-w + .6, 0, w - .6):
        for zz in (-6.4, 6.4):
            s.hose([(x, 0, zz), (x, 4.2, zz)], .26, STEEL, 10, 5); s.spin(x, zz, [(.5, 0), (.5, .5), (.28, .55)], PALE, 0, 12); top = f(np.arcsin(np.clip(x / (w / np.sin(.9)), -1, 1)))[1]
            for d in ((-2.6, 0), (2.6, 0), (0, -2.1), (0, 2.1)):
                e = np.clip(x + d[0], -w + .3, w - .3); s.hose([(x, 4.0, zz), (x + d[0] * .45, 5.6, zz + d[1] * .45), (e, f(np.arcsin(e / (w / np.sin(.9))))[1], zz + d[1])], [.16, .13, .10], STEEL, 7, 5)
    [s.block(-6.5 + q - 1.0, -6.5 + q + 1.0, 5.36, 6.64, 9.04, 9.14, (.03, .03, .035), 2, True) for q in (-3.73, 0, 3.73)]; s.block(-13.2, .2, 6.6, 8.4, 9.18, 9.32, (.02, .07, .22), 2, True)
    for k in (-1, 1):
        for zz in (-3.4, 3.4):
            x = k * (w - 2.7); s.block(x - .95, x + .95, 0, .22, zz - 3.0, zz + 3.0, (.46, .45, .42), 0); s.block(x - .72, x + .72, .22, 1.2, zz - 1.1, zz + 1.1, W_, 2); s.block(x - .70, x + .70, 1.2, 2.35, zz - 1.08, zz + 1.08, (.10, .15, .18), 2); [s.block(x + i * .69 - .05, x + i * .69 + .05, 1.2, 2.35, zz + j * 1.07 - .05, zz + j * 1.07 + .05, W_, 2) for i in (-1, 1) for j in (-1, 1)]; s.block(x - .92, x + .92, 2.35, 2.55, zz - 1.4, zz + 1.4, OR, 2, True)
            s.block(x - k * .6 - .14, x - k * .6 + .14, .22, 1.25, zz + 2.0, zz + 2.3, YEL, 2); s.bar((x - k * .6, 1.1, zz + 2.15), (x - k * 1.2, 4.0, zz + 2.15), .09, .05, W_); [s.spin(x - k * .5, zz + j, [(.12, .2), (.12, 1.1), (.0, 1.15)], YEL, 2, 8) for j in (-2.7, 2.7)]
    s.up = 9; return s.done()


def overpass(far, w=12.1):
    """A country road on a bridge over the highway, with its stone-faced banks. w: from the middle to each side's edge."""
    s = new(far, 32); C = (.52, .51, .48); X = w + 3.4
    for z in np.linspace(-3.9, 3.9, 4): s.block(-X, X, 5.15, 6.15, z - .28, z + .28, C, 0, True); s.block(-X, X, 5.1, 5.28, z - .48, z + .48, V(C, .95), 0, True)
    s.block(-X, X, 6.1, 6.55, -5.3, 5.3, C, 0, True)
    for k in (-1, 1): s.pull([(0, 0)], 0, 1, C) if 0 else s.block(-X - 2, X + 2, 6.4, 7.45, *sorted((k * 5.02, k * 5.32)), V(C, 1.12), 0, True); s.block(-X - 2, X + 2, 7.75, 7.83, *sorted((k * 5.1, k * 5.2)), STEEL, 5, True); [s.block(x - .05, x + .05, 7.45, 7.8, *sorted((k * 5.08, k * 5.22)), STEEL, 5) for x in np.arange(-X - 1, X + 1.5, 2.4)] if not far else 0
    s.block(-X - 2, X + 2, 6.5, 6.56, -5, 5, (.09, .09, .092), 0); s.block(-.55, .55, -.1, 4.3, -2.9, 2.9, C, 0); [s.spin(0, k * 2.9, [(.55, -.1), (.55, 4.3)], C, 0, 12) for k in (-1, 1)]; limb(s, [(0, 4.2), (0, 5.1)], [1.3, 1.5], [10., 10.4], C, 0, .2); [s.block(-.58, .58, .2 + i * .3, .5 + i * .3, -3.0, 3.0, YEL if i % 2 else (.03, .03, .03), 2) for i in range(4)]
    prof = [(w + 3, 6.5), (w + 26, 5.4), (w + 60, 2.1), (w + 84, -.8)]
    for k in (-1, 1):
        s.block(*sorted((k * (w + 2.2), k * (w + 3.6))), -.6, 5.2, -5.4, 5.4, V(C, .95), 0)
        for (a, h), (b, e) in zip(prof[:-1], prof[1:]):
            l = np.hypot(b - a, h - e); s.quad((k * a, h, -5), (k * a, h, 5), (k * b, e, 5), (k * b, e, -5), (0, 1, 0), [(0, 0), (10, 0), (10, l), (0, l)], (.09, .09, .092), 0)
            for z in (-1, 1):
                q = lambda h_: 5.3 + (h_ + .8) * 1.5; s.quad((k * a, h, z * 5.3), (k * b, e, z * 5.3), (k * b, -.8, z * q(e)), (k * a, -.8, z * q(h)), (0, .55, z * .83), [(a, 0), (b, 0), (b, e * 1.6), (a, h * 1.6)], (.17, .175, .055), 26); s.quad((k * a, h, z * 5.15), (k * b, e, z * 5.15), (k * b, e + .8, z * 5.15), (k * a, h + .8, z * 5.15), (0, 0, z), [(a, 0), (b, 0), (b, .8), (a, .8)], V(C, 1.1), 0); s.quad((k * a, h, z * 4.9), (k * b, e, z * 4.9), (k * b, e + .8, z * 4.9), (k * a, h + .8, z * 4.9), (0, 0, -z), [(a, 0), (b, 0), (b, .8), (a, .8)], V(C, 1.1), 0); s.quad((k * a, h + .8, z * 4.9), (k * b, e + .8, z * 4.9), (k * b, e + .8, z * 5.15), (k * a, h + .8, z * 5.15), (0, 1, 0), [(a, 0), (b, 0), (b, .8), (a, .8)], V(C, 1.2), 0)
        for z in (-1, 1): s.quad((k * (w + 2.9), 6.3, z * 5.35), (k * (w + 2.9), -.8, z * 5.35), (k * (w + 2.9), -.8, z * 16), (k * (w + 2.9), -.8, z * 16), (-k, 0, 0), [(0, 7), (0, 0), (11, 0), (11, 0)], (.30, .27, .23), 18)
    s.up = 7; return s.done()


def turbine(far, h=64.): s = new(far, 33); W_ = (.78, .785, .79); s.spin(0, 0, [(3.4, -1), (3.4, .4), (2.1, .45)], PALE, 0, 20); s.spin(0, 0, [(2.0, .2), (1.75, h * .4), (1.25, h - 1)], W_, 2, 20); limb_ = s.block(-1.35, 1.35, h - .9, h + 2.0, -2.6, 5.6, W_, 2, True); s.ball(0, h + .55, -2.6, 1.35, 1.45, .8, W_, 2, 12, 6); s.ball(0, h + 2.3, 4.6, .25, .25, .25, (1, .08, .03), 4, 6, 4); s.block(1.72, 1.9, .3, 2.3, -.45, .45, GREY, 2); s.up = h; return s.done()


def blades(far, R=31.):
    """Three blades and a nose, turning about z, seen from -z."""
    s = new(far, 34); W_ = (.80, .805, .81); s.ball(0, 0, 0, 1.45, 1.45, 1.5, W_, 2, 14, 8); m = 9 if not far else 4; n = 10 if not far else 6; t = np.linspace(0, 1, m); ch = np.interp(t, [0, .06, .2, .5, 1], [1.3, 1.5, 3.2, 2.0, .45]); th = np.interp(t, [0, .08, .25, 1], [1.2, 1.1, .55, .07]); tw = np.radians(np.interp(t, [0, .2, 1], [70, 24, 2])); a = np.arange(n) * 2 * PV / n; out = [None] * 3
    for b in range(3):
        q = b * 2 * PV / 3; e, g = np.array([np.cos(q), np.sin(q), 0]), np.array([-np.sin(q), np.cos(q), 0]); z = np.array([0, 0, 1.]); X = np.array([[e * (1. + t[i] * (R - 1)) + (g * np.cos(tw[i]) + z * np.sin(tw[i])) * (np.cos(c) * ch[i] / 2 - ch[i] * .12) + (-g * np.sin(tw[i]) + z * np.cos(tw[i])) * np.sin(c) * th[i] / 2 * (1 + .5 * np.cos(c)) - z * 1.6 * t[i] ** 2 for c in a] for i in range(m)]); N = np.array([[(g * np.cos(tw[i]) + z * np.sin(tw[i])) * np.cos(c) * th[i] + (-g * np.sin(tw[i]) + z * np.cos(tw[i])) * np.sin(c) * ch[i] for c in a] for i in range(m)]); N /= np.linalg.norm(N, axis=2, keepdims=True)
        for i in range(m - 1):
            for j in range(n): k = (j + 1) % n; s.quad(X[i, j], X[i, k], X[i + 1, k], X[i + 1, j], [N[i, j], N[i, k], N[i + 1, k], N[i + 1, j]], [(0, 0), (.3, 0), (.3, 1), (0, 1)], W_ if t[i] < .84 or not (i % 2) else W_, 2)
    return s.done()


def solar(far):
    """One table of solar panels, 5.8 by 6.8 metres, leaning towards -x."""
    s = new(far, 35); a, b = np.array([-2.9, .7]), np.array([2.9, 2.5]); d = (b - a) / np.linalg.norm(b - a); n = (-d[1], d[0], 0); P_ = lambda u, z, o=0.: (a[0] + (b[0] - a[0]) * u + n[0] * o, a[1] + (b[1] - a[1]) * u + n[1] * o, z); s.quad(P_(0, -3.4, .05), P_(0, 3.4, .05), P_(1, 3.4, .05), P_(1, -3.4, .05), n, [(0, 0), (6.8, 0), (6.8, 6), (0, 6)], (.012, .028, .085), 5); s.quad(P_(0, -3.4), P_(0, 3.4), P_(1, 3.4), P_(1, -3.4), (-n[0], -n[1], 0), [(0, 0), (6.8, 0), (6.8, 6), (0, 6)], (.30, .30, .30), 2)
    for z in np.linspace(-3.4, 3.4, 7 if not far else 3): s.bar(P_(0, z, .05), P_(1, z, .05), .05, .05, (.55, .56, .57), 5)
    for u in np.linspace(0, 1, 4 if not far else 2): s.bar(P_(u, -3.42, .05), P_(u, 3.42, .05), .05, .05, (.55, .56, .57), 5)
    for z in (-2.4, 2.4): s.block(-2.06, -1.94, -.3, 1.0, z - .06, z + .06, STEEL, 5); s.block(1.94, 2.06, -.3, 2.2, z - .06, z + .06, STEEL, 5); s.bar((-2, .95, z), (2, 2.18, z), .08, .1, STEEL, 5)
    return s.done()


def hillfort(far):
    """A Deccan hill fort: scrub slope, a belt of sheer rock, rings of wall with round bastions, a hall on top."""
    R = np.random.default_rng(4); s = new(far, 36); ST, RK = (.36, .255, .155), (.23, .165, .105); n = 40 if not far else 20; th = np.arange(n + 1) * 2 * PV / n; wob = lambda p: 1 + .07 * np.sin(2 * th + p) + .05 * np.sin(5 * th + p * 2) + .025 * np.sin(11 * th + p); rings = [(128, -4, 1, 0), (100, 9, 1, 0), (80, 24, 1, .2), (69, 38, 1, .2), (64, 47, .6, 3), (61, 60, .6, 3), (52, 65, .5, 4), (30, 71, .4, 4), (0.01, 73, .4, 4)]; X = np.array([[(np.cos(a) * r * (1 + (w[i] - 1) * k), y + (0 if r < 1 else 2. * np.sin(a * 3 + y)), np.sin(a) * r * (1 + (w[i] - 1) * k)) for i, a in enumerate(th)] for (r, y, k, q) in rings for w in (wob(q),)])
    for j in range(len(rings) - 1):
        for i in range(n): q = [X[j, i], X[j, i + 1], X[j + 1, i + 1], X[j + 1, i]]; g = np.cross(q[1] - q[0], q[3] - q[0]); g = -g if g @ np.array([np.cos(th[i]), 1.2, np.sin(th[i])]) < 0 else g; g /= np.linalg.norm(g) or 1; rock = 3 <= j < 5; s.quad(*q, g, [(i * 9, rings[j][1] + 5), (i * 9 + 9, rings[j][1] + 5), (i * 9 + 9, rings[j + 1][1] + 9), (i * 9, rings[j + 1][1] + 9)], RK if rock else ((.20, .18, .07) if j < 2 else (.15, .165, .055)), 0 if rock else 26)
    for r, y, h, m in ((97, 10, 7, 14), (75, 29, 7, 12), (58, 59, 8, 12)):
        w = np.interp(np.arange(m) * 2 * PV / m, th, wob(0 if y < 20 else .2 if y < 40 else 3)); w = 1 + (w - 1) * (1 if y < 40 else .6); a = -np.arange(m) * 2 * PV / m; w = w[::1]; pts = [(np.cos(t) * r * np.interp(-t % (2 * PV), 2 * PV - th[::-1], wob(0)[::-1]) if 0 else np.cos(t) * r * np.interp(t % (2 * PV), th, 1 + (wob(0 if y < 20 else .2 if y < 40 else 3) - 1) * (1 if y < 40 else .6)), np.sin(t) * r * np.interp(t % (2 * PV), th, 1 + (wob(0 if y < 20 else .2 if y < 40 else 3) - 1) * (1 if y < 40 else .6))) for t in a]; q = s.part(pts, ST, V(ST, 1.15), 18); q.brick = True; [q.wall(*e, y - 5, y + h) for e in q.E]; q.merlons(0, q.len, y + h, 4.2, 2.7, 1.5, .8, point=False) if not far else 0
        for x, z in pts: s.spin(x, z, [(4.6, y - 5), (3.7, y + h + 1.2)], ST, 18, 10); s.spin(x, z, [(3.7, y + h + 1.2), (4.1, y + h + 1.5), (4.1, y + h + 2.3), (0, y + h + 2.3)], V(ST, 1.1), 18, 10)
    s.block(-11, 11, 71, 80, -8, 8, (.50, .41, .28), 0); q = s.part(BOX(-11, 11, -8, 8), (.50, .41, .28), (.62, .54, .40), 2); [(q.wall(m - .9, m + .9, 74, 77.4, .03, (.08, .06, .04), 2)) for e in q.E for m in np.arange(e[0] + 2.2, e[1] - 1, 3.5)]; s.block(-11.8, 11.8, 80, 80.6, -8.8, 8.8, (.60, .52, .38), 2, True); s.dome(0, 0, 80.6, 5.6, 5.4, (.62, .56, .44), 2, 24, 'round'); s.pennant(-7, 80, 0, 16); s.up = 80; return s.done()


def minar(far):
    """A tall pink tower in four fluted stages with balconies and a white dome."""
    s = new(far, 37); C, D, L = (.56, .235, .165), (.47, .19, .135), (.72, .60, .50); s.prism(0, 0, [(5.2, -1), (5.2, 4.2)], D, 18, 12); s.prism(0, 0, [(5.2, 4.2), (5.7, 4.5), (5.7, 4.9), (3.6, 5.2)], L, 2, 12); o = s.part(s.around(0, 0, 5.22, 12)); [(o.wall(sum(e) / 2 - .6, sum(e) / 2 + .6, .2, 2.6, .0, (.10, .055, .04), 2), o.rim(sum(e) / 2, .6, 2.1, .9, .2, .08, L, y0=.2)) for e in o.E]
    y = 5.
    for i, (r0, r1, h) in enumerate(((3.3, 2.75, 12.), (2.7, 2.25, 10.), (2.2, 1.85, 8.5), (1.8, 1.55, 7.))):
        s.prism(0, 0, [(r0, y), (r1, y + h)], C if i % 2 == 0 else (.62, .29, .21), 2, 24 if not far else 10)
        if not far: [s.hose([(np.cos(a) * r0, y, np.sin(a) * r0), (np.cos(a) * r1, y + h, np.sin(a) * r1)], .17 * r0 / 2.6, V(C, 1.12 if i % 2 else .95), 5, 2) for a in np.arange(12) * PV / 6]
        y += h; b = r1 + 1.25; s.prism(0, 0, [(r1, y - 1.5), (r1 + .5, y - .9), (r1 + .6, y - .75), (b, y - .1), (b, y + .2), (r1 * .8, y + .22)], L, 2, 16); s.prism(0, 0, [(b - .08, y + .2), (b - .08, y + 1.25)], L, 22, 16, id=0)
    s.kiosk(0, 0, y + .1, 1.35, 2.5, L, MARBLE, 8, gold=GOLD); s.up = y; return s.done()


def stupa(far):
    """A great white hollow dome with four gates, a ring of pillars and a five-step spire."""
    s = new(far, 38); M, TR, LW = (.80, .79, .75), (.72, .68, .58), (.09, .17, .04); s.spin(0, 0, [(44, -.6), (44, .05), (0, .1)], LW, 24, 40); s.spin(0, 0, [(30, 0), (30, .5), (29.3, .5), (29.3, 1.0), (28.6, 1.0), (28.6, 1.6), (0, 1.62)], TR, 2, 48); s.spin(0, 0, [(24.2, 1.6), (24.2, 6.2)], M, 2, 48); s.spin(0, 0, [(24.2, 6.2), (25.2, 6.5), (25.2, 7.0), (24., 7.3)], M, 2, 48); t = np.linspace(0, PV / 2, 13 if not far else 7); s.spin(0, 0, [(23.8 * np.cos(a) ** .92 if a < 1.57 else 0.01, 7.2 + 19. * np.sin(a)) for a in t], M, 2, 56)
    for i in range(40): a = i * PV / 20; c, d = np.cos(a), np.sin(a); s.spin(c * 27.2, d * 27.2, [(.42, 1.6), (.3, 1.9), (.28, 5.2), (.45, 5.5)], M, 2, 8) if not far else 0
    s.spin(0, 0, [(26.5, 5.5), (28, 5.5), (28, 6.1), (24, 6.2)], TR, 2, 48); [s.spin(0, 0, [(3.4 - i * .55, 25.6 + i * 1.1), (3.6 - i * .55, 25.9 + i * 1.1), (3.6 - i * .55, 26.4 + i * 1.1), (2.9 - i * .5, 26.7 + i * 1.1)], TR if i % 2 else M, 2, 20) for i in range(5)]; s.spin(0, 0, [(.8, 31), (1.0, 31.5), (.5, 32.3), (.25, 33), (.02, 35.5)], GOLD, 13, 12)
    for i in range(4):
        a = i * PV / 2; c, d = np.cos(a), np.sin(a); f = lambda u, y, v: (c * u - d * v, y, d * u + c * v)
        for v in (-3.4, 3.4): s.prism(f(30.4, 0, v)[0], f(30.4, 0, v)[2], [(.8, 0), (.8, 1.2), (.55, 1.4), (.55, 7.0), (.85, 7.2), (.85, 7.5)], TR, 2, 8)
        for j, y in enumerate((7.6, 9.1, 10.6)): w = 6.0 - j * .5; s.hose([f(30.4, y + .55 * (abs(v) / w) ** 2, v) for v in np.linspace(-w, w, 9)], .36, M, 7, 2, True); [s.bar(f(30.4, y - .05, v), f(30.4, y - 1.1, v), .2, .2, TR) for v in (-2.2, 0, 2.2)] if j else 0
        s.spin(f(30.4, 0, 0)[0], f(30.4, 0, 0)[2], [(.5, 11), (.9, 11.6), (.5, 12.2), (.05, 13.2)], GOLD, 13, 10); [s.block(*sorted((f(28.5 + k * .6, 0, -2.6)[0], f(28.5 + (k + 1) * .6, 0, 2.6)[0])), 0, 1.6 - k * .28, *sorted((f(28.5 + k * .6, 0, -2.6)[2], f(28.5 + (k + 1) * .6, 0, 2.6)[2])), TR, 2) for k in range(5)]
    s.up = 20; return s.done()


def whitetemple(far):
    """A large white temple: marble terrace, arcaded hall under domes, and a soaring curved tower with a gold crown."""
    M, TR, G = (.82, .81, .76), (.70, .60, .44), (.66, .46, .16); s = new(far, 39, M, TR, 2, BOX(-15, 15, -18, 18)); INS = (.20, .15, .09)
    [s.wall(a, b, -.8, 1.2, kind=18, tint=(.60, .52, .40)) for a, b in s.E]; s.band(0, s.len, 1.1, .22, .25, TR, ends=False, kind=2); s.lid(1.25, [(-15, 15, -18, 18)], (.62, .59, .53), 2); a, b = s.E[1]; m = (a + b) / 2; s.rail(a, m + 2.2 if 0 else m - 10.5, 1.3, .95, id=1); s.rail(m + .5, b, 1.3, .95, id=1); [s.rail(*s.E[e], 1.3, .95, id=1) for e in (0, 2, 3)]; [s.block(-15 - .5 * (5 - i), -14.9, -.8, -.45 + i * .33, -10.4, .4, (.62, .58, .50), 2) for i in range(5)]
    q = s.part(BOX(-9.5, 8.5, -14, 4)); top = 8.4
    for e, n in ((1, 5), (0, 5), (2, 5), (3, 4)):
        c, d = q.E[e]; g = np.linspace(c, d, n + 1)
        for u, v in zip(g[:-1], g[1:]): w = (u + v) / 2; q.hole(u, v, 1.3, 6.7, 1.28, 3.7, 1.6, deep=1.2, back=INS, inside=(.66, .62, .53)); q.rim(w, 1.28, 3.7, 1.6, .26, .09, G, y0=1.3); q.wall(u, v, 6.7, top); q.fret(u + .5, v - .5, 7.0, 7.9, .03, 3, TR)
    q.band(0, q.len, top, .3, 1.1, M, ends=False, kind=2); q.brackets(0, q.len, top, 1., .2, .6, .9); q.rail(0, q.len, top + .3, .95, .2, id=0); q.lid(top + .3, [(-9.5, 8.5, -14, 4)], (.62, .60, .55), 2); s.prism(-.5, -5, [(4.6, top + .3), (4.6, top + 1.9)], M, 2, 16); s.prism(-.5, -5, [(4.6, top + 1.9), (5.0, top + 2.1), (5.0, top + 2.3), (4.4, top + 2.4)], G, 2, 16); s.dome(-.5, -5, top + 2.4, 4.4, 4.8, MARBLE, 2, 28, 'onion', gold=GOLD); [s.kiosk(x, z, top + .3, 1.2, 2.0, M, MARBLE, 8) for x in (-8, 7) for z in (-12.5, 2.5)]
    cz, h0, h1 = 10.6, 8.6, 27.; w = s.part(BOX(-6, 6, cz - 6, cz + 6)); [w.wall(c, d, 1.3, h0) for c, d in w.E]; [(w.hole(*e, 1.3, 1.31, .1, 1.3, .1) if 0 else w.wall(sum(e) / 2 - 1.3, sum(e) / 2 + 1.3, 1.3, 5.4, .03, INS, 2), w.rim(sum(e) / 2, 1.3, 4.2, 1.5, .36, .14, G, y0=1.3), [w.fret(sum(e) / 2 + k * 3.9 - 1.1, sum(e) / 2 + k * 3.9 + 1.1, 2.4, 6.0, .03, 0, TR) for k in (-1, 1)]) for e in w.E]; [w.band(0, w.len, y, .28, o, c, ends=False, kind=2) for y, o, c in ((1.5, .5, TR), (6.9, .4, G), (h0 - .2, .8, M))]; n = 12 if not far else 6
    rr = lambda t: 5.7 * (1 - .76 * t ** 1.7)
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n; y0, y1 = h0 + (h1 - h0) * t0, h0 + (h1 - h0) * t1; a0, a1 = rr(t0), rr(t1); d = y1 - y0; S_ = 2 ** .5
        s.prism(0, cz, [(a0 * S_, y0), (a1 * S_ * 1.01, y0 + d * .78)], M, 2, 4); s.prism(0, cz, [(a1 * S_ * 1.01, y0 + d * .78), (a1 * S_ * 1.055, y0 + d * .84), (a1 * S_ * 1.055, y0 + d * .94), (a1 * S_, y1)], TR if i % 3 == 2 else M, 2, 4)
        for sx, sz, k in ((1.10, .50, 1), (.50, 1.10, 1), (1.17, .24, .99), (.24, 1.17, .99)): s.prism(0, cz, [(a0 * S_, y0), (a1 * S_, y0 + d * .86), (a1 * S_ * .98, y1)], M if k == 1 else (.76, .71, .60), 2, 4, sx=sx, sz=sz)
    y = h1; s.prism(0, cz, [(1.9, y - .1), (1.5, y + .6)], M, 2, 12); s.spin(0, cz, [(1.6, y + .5), (2.5, y + .85), (2.7, y + 1.2), (2.5, y + 1.55), (1.4, y + 1.9)], TR, 2, 24); s.spin(0, cz, [(1.0, y + 1.8), (1.35, y + 2.6), (1.2, y + 3.3), (.45, y + 3.8), (.75, y + 4.2), (.3, y + 4.7), (.05, y + 6.2)], GOLD, 13, 16); s.pennant(1.0, y + 1, cz, 6.5, turn=.3); [s.kiosk(x, z, h0 + .1, 1.0, 1.7, M, MARBLE, 6) for x in (-5.2, 5.2) for z in (cz - 5.2, cz + 5.2)]; s.up = 12; return s.done()


# ---------- metro ----------
def mpier(far, y=8.9):
    """A metro pier on the median, its top spread out to carry the deck. y: underside of the deck above the foot."""
    s = new(far, 41); C = (.55, .55, .53); s.spin(0, 0, [(1.05, -.4), (1.05, .25), (.92, .3), (.92, y - 2.4)], C, 0, 20); pro = [(-.95, y - 2.5), (-1.25, y - 1.9), (-2.6, y - 1.05), (-4.1, y - .62), (-4.1, y), (4.1, y), (4.1, y - .62), (2.6, y - 1.05), (1.25, y - 1.9), (.95, y - 2.5)]; d = .95
    s.pull(pro[:5], -d, d, C, 0, flip=True) if 0 else None
    for (a, b), (c, e) in zip(pro[:-1], pro[1:]): n = np.array([e - b, -(c - a), 0.]); n /= np.linalg.norm(n); m = np.array([(a + c) / 2, (b + e) / 2 - (y - 1.2), 0]); n = n if n @ m > 0 else -n; s.quad((a, b, -d), (a, b, d), (c, e, d), (c, e, -d), n, [(0, a + 5), (2 * d, a + 5), (2 * d, c + 5), (0, c + 5)], C, 0)
    for z, k in ((-d, -1), (d, 1)):
        for i in range(4): a, b = pro[i], pro[i + 1]; s.quad((a[0], a[1], z), (b[0], b[1], z), (-b[0], b[1], z), (-a[0], a[1], z), (0, 0, k), [(a[0] + 5, a[1]), (b[0] + 5, b[1]), (5 - b[0], b[1]), (5 - a[0], a[1])], C, 0)
    [s.spin(0, 0, [(.935, .35 + i * .28), (.935, .63 + i * .28)], YEL if i % 2 else (.03, .03, .03), 2, 20) for i in range(4)]; [s.block(k * 3 - .35, k * 3 + .35, y - .02, y + .12, -.35, .35, (.10, .10, .10), 2, True) for k in (-1, 1)]; s.up = y; return s.done()


def mmast(far):
    """A mast for the overhead wire, both tracks, standing in the middle of the deck."""
    s = new(far, 42); G = (.50, .51, .52); s.hose([(0, 0, 0), (0, 6.3, 0)], [.13, .09], G, 8, 5); [(s.hose([(0, 5.6, 0), (k * 2.9, 5.9, 0)], .045, G, 6, 5), s.hose([(0, 4.7, 0), (k * 2.5, 5.85, 0)], .03, G, 5, 5), s.spin(k * .28, 0, [(.07, 5.5), (.09, 5.75)], (.30, .10, .05), 2, 8)) for k in (-1, 1)]; return s.done()


def mstop(far):
    """An elevated station, 70 metres: side platforms, glass and louvre walls, a curved roof on ribs, name boards."""
    s = new(far, 43); C, W_, BL = (.58, .58, .56), (.80, .80, .79), (.045, .17, .36); Z = 35.; n = 6 if not far else 1
    s.block(-7.9, 7.9, -2.2, -.05, -Z, Z, C, 0, True); s.block(-7.95, 7.95, -1.0, -.45, -Z - .05, Z + .05, BL, 2)
    for k in (-1, 1):
        s.block(*sorted((k * 4.35, k * 7.6)), -.05, 1.05, -Z, Z, (.50, .49, .47), 0); s.block(*sorted((k * 4.35, k * 4.75)), 1.05, 1.07, -Z, Z, YEL, 2)
        for a, b in zip(np.linspace(-Z, Z, 15)[:-1], np.linspace(-Z, Z, 15)[1:]):
            x = k * 7.75
            for q, side in ((x, k), (x - k * .12, -k)): s.quad((q, 1.05, a + .1), (q, 1.05, b - .1), (q, 2.0, b - .1), (q, 2.0, a + .1), (side, 0, 0), [(0, 0), (4.8, 0), (4.8, 1), (0, 1)], W_, 2); s.quad((q, 2.05, a + .1), (q, 2.05, b - .1), (q, 3.5, b - .1), (q, 3.5, a + .1), (side, 0, 0), [(0, 0), (4.8, 0), (4.8, 1), (0, 1)], (.16, .22, .25), 2, 0, .9); s.quad((q, 3.55, a + .1), (q, 3.55, b - .1), (q, 4.3, b - .1), (q, 4.3, a + .1), (side, 0, 0), [(0, 0), (4.8, 0), (4.8, .7), (0, .7)], (.45, .47, .48), 19)
            s.block(*sorted((k * 7.6, k * 7.95)), -.05, 4.5, a - .12, a + .12, W_, 2)
        s.block(*sorted((k * 7.6, k * 7.95)), -.05, 4.5, Z - .2, Z, W_, 2)
    t = np.linspace(0, 1, 15 if not far else 7); f = lambda q: np.array([-8.9 + 17.8 * q, 4.5 + 3.5 * np.sin(np.pi * q) ** .8, 0])
    for a, b in zip(t[:-1], t[1:]):
        p, q = f(a), f(b); N = np.array([p[1] - q[1], q[0] - p[0], 0]); N /= np.linalg.norm(N); c = (.62, .64, .65) if .18 < (a + b) / 2 < .82 else BL
        for g in np.linspace(-36.5, 36.5, n + 1)[:-1]: h = g + 73 / n; s.quad((*p[:2], g), (*q[:2], g), (*q[:2], h), (*p[:2], h), N, [(g + 40, a * 20), (g + 40, b * 20), (h + 40, b * 20), (h + 40, a * 20)], c, 19); s.quad((p[0], p[1] - .06, g), (q[0], q[1] - .06, g), (q[0], q[1] - .06, h), (p[0], p[1] - .06, h), -N, [(0, 0), (0, 1), (5, 1), (5, 0)], (.60, .60, .58), 2)
    for z in np.linspace(-36.4, 36.4, 8 if not far else 2): s.hose([f(q) + [0, -.12, z] for q in t], .13, W_, 6, 2)
    for z in (-36.5, 36.5): s.hose([f(q) + [0, 0, z] for q in t], .2, (.80, .28, .03), 6, 2)
    for k in (-1, 1):
        for z in np.arange(-30, 31, 10.): s.hose([(k * 6.0, 1.05, z), (k * 6.0, 6.6, z)], .11, W_, 8, 2); s.block(*sorted((k * 5.4, k * 6.6)), 4.1, 4.5, z + 3, z + 6.4, BL, 2, True); s.block(k * 5.6 - .05, k * 5.6 + .05, 5.0, 5.08, z + 1, z + 7, (1., .98, .92), 4, True)
        s.block(*sorted((k * 7.96, k * 8.05)), 3.35, 4.55, -11, 11, BL, 2, True)
    s.up = 6; return s.done()


def mcar(far, cab=False):
    """A metro car, 18 metres, or the leading one with its cab towards -z."""
    s = new(far, 44); A, GL, RD = (.60, .61, .62), (.025, .032, .038), (.46, .045, .035); half = [(1.30, .32), (1.42, .6), (1.46, 1.2), (1.45, 2.2), (1.38, 3.0), (1.15, 3.45), (.62, 3.66), (0, 3.7)]; z0, z1 = (-8.95, 8.95) if not cab else (-7.0, 8.95)
    def skin(pro, a, b, rows, sa=1., sb=1., da=0., db=0.):
        for (x, y), (u, v), c, K, gl in rows:
            for k in (-1, 1): n = np.array([(v - y) * k, x - u, 0.]); n /= np.linalg.norm(n); s.quad((x * k * sa, y + da * y, a), (x * k * sb, y + db * y, b), (u * k * sb, v + db * v, b), (u * k * sa, v + da * v, a), n, [(0, y), (b - a, y), (b - a, v), (0, v)], c, K, 0, gl)
    rows = [(p, q, RD if i == 1 else A, 5 if i not in (1,) else 2, .1) for i, (p, q) in enumerate(zip(half[:-1], half[1:]))]; skin(half, z0, z1, rows)
    for k in (-1, 1):
        x = k * 1.462; s.quad((x, 1.62, z0 + .25), (x, 1.62, z1 - .25), (x * .996, 2.48, z1 - .25), (x * .996, 2.48, z0 + .25), (k, .02, 0), [(0, 0), (18, 0), (18, 1), (0, 1)], GL, 2, 0, 1.)
        for z in np.arange(-6.6, 8, 4.4) if not cab else np.arange(-4.4, 8, 4.4): s.quad((k * 1.475, .42, z - .68), (k * 1.475, .42, z + .68), (k * 1.47, 2.5, z + .68), (k * 1.47, 2.5, z - .68), (k, 0, 0), [(0, 0), (1.4, 0), (1.4, 2), (0, 2)], (.50, .51, .52), 5); s.quad((k * 1.485, 1.3, z - .52), (k * 1.485, 1.3, z + .52), (k * 1.48, 2.36, z + .52), (k * 1.48, 2.36, z - .52), (k, 0, 0), [(0, 0), (1, 0), (1, 1), (0, 1)], GL, 2, 0, 1.)
        for z in np.arange(-7.6, 8.5, 2.2): (s.quad((k * 1.466, 1.74, z - .55), (k * 1.466, 1.74, z + .55), (k * 1.462, 2.38, z + .55), (k * 1.462, 2.38, z - .55), (k, .02, 0), [(0, 0), (1, 0), (1, 1), (0, 1)], (.30, .28, .22), 25) if z > z0 + 1 else None)
    s.block(-1.25, 1.25, -.05, .34, z0 + .6, z1 - .6, (.05, .05, .055), 2, True); [s.block(k * .75 - .1, k * .75 + .1, -.32, .5, z - .42, z + .42, (.03, .03, .03), 5) for k in (-1, 1) for z in (-6.2, -4.2, 4.2, 6.2)]; [s.block(-.95, .95, 3.62, 3.95, z - 1.6, z + 1.6, (.42, .43, .44), 2) for z in (-3.4, 3.4)]
    for z, k in ((z1, 1),) + (((z0, -1),) if not cab else ()):
        for i in range(len(half) - 1): a, b = half[i], half[i + 1]; s.quad((-a[0], a[1], z), (a[0], a[1], z), (b[0], b[1], z), (-b[0], b[1], z), (0, 0, k), [(0, 0), (2, 0), (2, .5), (0, .5)], (.16, .165, .17), 2)
        s.block(-.7, .7, .35, 2.5, *sorted((z, z + k * .28)), (.02, .02, .02), 2)
    if cab:
        m = 7 if not far else 3; w = np.linspace(0, 1, m); Zf = [z0 - 1.9 * np.sin(u * np.pi / 2) for u in w]; S_ = [1 - .26 * u ** 2.2 for u in w]; H_ = [-.13 * u ** 2 for u in w]
        for i in range(m - 1): skin(half, Zf[i + 1], Zf[i], [(p, q, (.02, .025, .03) if 2 <= j <= 4 and i >= 1 else RD if j <= 1 else (.66, .67, .68), 2, 1. if 2 <= j <= 4 and i >= 1 else .3) for j, (p, q) in enumerate(zip(half[:-1], half[1:]))], S_[i + 1], S_[i], H_[i + 1], H_[i])
        z = Zf[-1]; q = S_[-1]
        for i in range(len(half) - 1): a, b = half[i], half[i + 1]; f = lambda p: p[1] * (1 + H_[-1]); s.quad((-a[0] * q, f(a), z), (a[0] * q, f(a), z), (b[0] * q, f(b), z), (-b[0] * q, f(b), z), (0, 0, -1), [(0, 0), (2, 0), (2, .5), (0, .5)], (.02, .025, .03) if 2 <= i <= 4 else RD if i <= 1 else (.66, .67, .68), 2, 0, .9 if 2 <= i <= 4 else .2)
        [s.block(k * .78 - .2, k * .78 + .2, .72, .88, z - .04, z, (1., .97, .9), 25) for k in (-1, 1)]; s.block(-.55, .55, 2.78, 2.98, z - .03, z, (.8, .42, .05), 25)
    s.up = 2; return s.done()


def mcrane(far):
    """A tower crane, its arm along x towards the road."""
    s = new(far, 45); C, K = YEL, 2; H_ = 54.; b = lambda p, q, w=.1: s.bar(p, q, w, w, C, K); st = 3. if not far else 9.
    for x in (-.9, .9):
        for z in (-.9, .9): b((x, 0, z), (x, H_, z), .2)
    for i, y in enumerate(np.arange(0, H_ - .1, st)):
        for a, c in (((-.9, -.9), (.9, -.9)), ((.9, -.9), (.9, .9)), ((.9, .9), (-.9, .9)), ((-.9, .9), (-.9, -.9))): p, q = (a, c) if i % 2 else (c, a); b((p[0], y, p[1]), (q[0], y + st, q[1]), .1); b((a[0], y, a[1]), (c[0], y, c[1]), .09) if not far else None
    s.block(-2.6, 2.6, -.3, .6, -2.6, 2.6, CONC, 0); s.block(-1.2, 1.2, H_, H_ + 1., -1.2, 1.2, GREY, 2, True); s.block(-2.9, -1.1, H_ + .2, H_ + 2.3, .9, 2.5, (.70, .70, .68), 2, True); s.block(-2.93, -2.0, H_ + 1.0, H_ + 2.1, .85, 2.55, (.04, .05, .06), 2, True); top = H_ + 8.
    for x in (-.8, .8): b((x, H_ + 1, 0), (0, top, 0), .2)
    y = H_ + 1.3
    for x0, x1, sgn in ((-1, -38, -1), (1, 11, 1)):
        for z in (-.7, .7): b((x0, y, z), (x1, y, z), .15)
        b((x0, y + 1.25, 0), (x1, y + 1.25, 0), .17); g = np.arange(abs(x0), abs(x1), 1.9 if not far else 6.)
        for i, u in enumerate(g): v = min(abs(x1), u + (1.9 if not far else 6.)); [b((sgn * u, y if i % 2 else y + 1.25, z if i % 2 else 0), (sgn * v, y + 1.25 if i % 2 else y, 0 if i % 2 else z), .075) for z in (-.7, .7)]; b((sgn * u, y, -.7), (sgn * u, y, .7), .07) if not far else None
    for x in (-34, -19, 10): s.hose([(0, top, 0), (x, y + 1.3, 0)], .045, GREY, 4, 5)
    s.block(6.5, 10.6, y - 1.8, y + .2, -.9, .9, CONC, 0, True); s.block(-26.6, -25.2, y - .35, y - .05, -.8, .8, GREY, 2, True); [s.hose([(-26.3 + i, y - .2, 0), (-26.3 + i, 31, 0)], .03, (.03, .03, .03), 4, 2) for i in (0, .6)]; s.block(-26.4, -25.5, 30.2, 31, -.25, .25, RED, 2, True); s.block(-29, -23, 28.2, 28.5, -.5, .5, RUST, 5, True); [s.hose([(-26, 30.2, 0), (x, 28.5, 0)], .025, (.03, .03, .03), 4, 2) for x in (-28.6, -23.4)]; s.ball(0, top + .2, 0, .3, .3, .3, (1, .08, .03), 4, 6, 4); s.up = H_; return s.done()


def mjet(far):
    """A passenger jet coming in to land, nose towards -z, wheels down."""
    s = new(far, 46); W_, TL = (.80, .80, .79), (.50, .05, .035); z = [-20.6, -20.3, -19.4, -17.8, -15.5, -12, 9, 14, 18, 21, 22]; r = [.05, .55, 1.15, 1.6, 1.88, 1.98, 1.98, 1.75, 1.15, .5, .12]; yy = [-.55, -.5, -.35, -.18, -.05, 0, 0, .25, .72, 1.15, 1.25]; s.hose(list(zip([0.] * 11, yy, z)), r, W_, 20, 2)
    wing = lambda pts, t, c, K=2: [s.quad(*[(x, y + k * t, q) for x, y, q in pts], (0, k, 0), [(0, 0), (1, 0), (1, 1), (0, 1)], c, K) for k in (-1, 1)]
    for k in (-1, 1):
        for a, b in ((0, 1), (1, 2)):
            P0 = [(1.4, -1.0, -5.2, 2.6, .34), (6.2, -.55, -1.9, 3.1, .22), (17.2, .55, 5.6, 7.3, .06)]; p, q = P0[a], P0[b]; g = (.56, .57, .58)
            for m in (-1, 1): s.quad((k * p[0], p[1] + m * p[4], p[2] + .8), (k * q[0], q[1] + m * q[4], q[2] + .5), (k * q[0], q[1], q[3]), (k * p[0], p[1], p[3]), (0, m, 0), [(0, 0), (1, 0), (1, 1), (0, 1)], g, 2)
            s.quad((k * p[0], p[1] - p[4], p[2] + .8), (k * q[0], q[1] - q[4], q[2] + .5), (k * q[0], q[1], q[2]), (k * p[0], p[1], p[2]), (k * .3, -.5, -.8), [(0, 0), (1, 0), (1, .2), (0, .2)], V(g, 1.1), 5); s.quad((k * p[0], p[1] + p[4], p[2] + .8), (k * q[0], q[1] + q[4], q[2] + .5), (k * q[0], q[1], q[2]), (k * p[0], p[1], p[2]), (k * .3, .5, -.8), [(0, 0), (1, 0), (1, .2), (0, .2)], V(g, 1.1), 5)
        s.quad((k * 2.2, -1.2, 2.5), (k * 9.5, -.3, 4.2), (k * 9.3, -.9, 5.6), (k * 2.2, -1.9, 4.4), (0, -.8, .6), [(0, 0), (1, 0), (1, 1), (0, 1)], (.50, .51, .52), 2); s.quad((k * 2.2, -1.15, 2.5), (k * 9.5, -.25, 4.2), (k * 9.3, -.85, 5.6), (k * 2.2, -1.85, 4.4), (0, .8, .5), [(0, 0), (1, 0), (1, 1), (0, 1)], (.50, .51, .52), 2)
        s.hose([(k * 5.6, -1.95, -6.0), (k * 5.6, -1.95, -5.6), (k * 5.6, -1.95, -3.2), (k * 5.6, -1.9, -1.4), (k * 5.6, -1.85, -.4)], [1.0, 1.12, 1.15, .85, .5], W_ if 1 else TL, 16, 2); s.ball(k * 5.6, -1.95, -5.75, .92, .92, .25, (.03, .03, .035), 5, 14, 5); s.block(k * 5.6 - .1, k * 5.6 + .1, -1.1, -.5, -4.4, -.6, W_, 2)
        for m in (-.07, .07): s.quad((k * .4, 1.3 + m, 16.4), (k * 6.2, 1.9 + m * .5, 20.4), (k * 6.2, 1.9, 21.7), (k * .4, 1.3, 20.2), (0, np.sign(m), 0), [(0, 0), (1, 0), (1, 1), (0, 1)], W_, 2)
        s.hose([(k * 2.1, -1.2, .8), (k * 2.1, -3.3, .8)], .14, STEEL, 6, 5); [s.hose([(k * 2.1 + i - .18, -3.35, .8), (k * 2.1 + i + .18, -3.35, .8)], .55, (.02, .02, .02), 12, 2, True) for i in (-.32, .32)]; s.ball(k * 17.3, .56, 6.3, .25, .2, .45, (1, .08, .03) if k < 0 else (.1, 1., .25), 4, 6, 4); s.ball(k * 1.9, -.75, -5.3, .3, .3, .2, (1., .97, .9), 4, 8, 5)
        for z_ in np.arange(-14.5, 12, 1.02) if not far else []: s.quad((k * 1.965, .32, z_), (k * 1.965, .32, z_ + .46), (k * 1.915, .78, z_ + .46), (k * 1.915, .78, z_), (k, .2, 0), [(0, 0), (1, 0), (1, 1), (0, 1)], (.03, .035, .04), 2, 0, .6)
        s.quad((k * .1, 1.7, 13.4), (k * .06, 8.3, 19.9), (0, 8.3, 21.9), (0, 1.4, 20.2), (k, 0, 0), [(0, 0), (1, 0), (1, 1), (0, 1)], TL, 2); s.quad((k * 1.5, .9, 9), (k * 1.985, -.1, 9), (k * 1.3, .9, 17), (k * 1.0, 1.55, 17), (k, .2, 0), [(0, 0), (1, 0), (1, 1), (0, 1)], TL, 2); s.quad((k * .2, .55, -19.1), (k * 1.28, .55, -18.1), (k * 1.25, 1.1, -17.0), (k * .2, 1.25, -17.6), (k * .4, .8, -.8), [(0, 0), (1, 0), (1, 1), (0, 1)], (.02, .025, .03), 2, 0, .8)
    s.hose([(0, -1.3, -15.6), (0, -3.4, -15.9)], .1, STEEL, 6, 5); s.hose([(-.25, -3.45, -15.9), (.25, -3.45, -15.9)], .38, (.02, .02, .02), 10, 2, True); s.ball(0, -2.4, -16.1, .22, .22, .16, (1., .97, .9), 4, 8, 5); s.up = 4; return s.done()


# ---------- race day ----------
def soft(s, f, tris, tint, kind=24, h=.03, lo=(-1, 0, -2), hi=(1, 2.4, 2)):
    """Mesh a soft solid and take it into the model. tint: a colour, or a rule from a place to a colour."""
    from street import mesh as march, snap, slim, compact
    g = np.stack(np.meshgrid(*[np.arange(a, b, .07) for a, b in zip(lo, hi)], indexing='ij'), -1).reshape(-1, 3); d = f(*g.T); near = g[d < .09]; a, b = near.min(0) - .06, near.max(0) + .06; v, t = march(f, tuple(zip(a, b)), h); v, n = snap(f, v, 2); o, _ = slim(v, t, n, tris, .08, [.10] * 3); v, o, (n,) = compact(v, o, (n,))
    for i in o:
        q = tint(v[i].mean(0), n[i].mean(0)) if callable(tint) else tint; c, K = q if isinstance(q[0], tuple) else (q, kind); i = list(i) + [i[2]]; s.quad(*v[i], n[i], np.abs(np.stack([v[i, 2] + v[i, 0] * .4, v[i, 1]], 1)) + .01, c, K)


def stand_(far, L=50.):
    """A covered stand for 300: seven steps of seats, steel frame, a curved red roof."""
    s = new(far, 51); C, W_ = (.50, .50, .48), (.78, .78, .77); Z = L / 2
    for i in range(7): x, y = i * 1.5, 1 + i * .85; s.quad((x, 0 if i == 0 else y - .85, -Z), (x, 0 if i == 0 else y - .85, Z), (x, y, Z), (x, y, -Z), (-1, 0, 0), [(0, 0), (L, 0), (L, 1), (0, 1)], C, 0); s.quad((x, y, -Z), (x, y, Z), (x + 1.5, y, Z), (x + 1.5, y, -Z), (0, 1, 0), [(0, 0), (L, 0), (L, 1.5), (0, 1.5)], V(C, .9), 0); s.block(x + .62, x + 1.05, y, y + .40, -Z + .3, Z - .3, [(.05, .16, .42), (.62, .62, .60), (.72, .25, .03)][i % 3], 2); s.block(x + 1.03, x + 1.09, y + .38, y + .78, -Z + .3, Z - .3, [(.05, .16, .42), (.62, .62, .60), (.72, .25, .03)][i % 3], 2)
    for z, k in ((-Z, -1), (Z, 1)):
        for i in range(7): x, y = i * 1.5, 1 + i * .85; s.quad((x, 0, z), (x + 1.5, 0, z), (x + 1.5, y, z), (x, y, z), (0, 0, k), [(x, 0), (x + 1.5, 0), (x + 1.5, y), (x, y)], C, 0)
        s.hose([(0, 2.0, z), (9.6, 7.3, z)], .05, W_, 5, 5)
    s.quad((10.5, 0, -Z), (10.5, 0, Z), (10.5, 9.2, Z), (10.5, 9.2, -Z), (1, 0, 0), [(0, 0), (L, 0), (L, 9), (0, 9)], C, 0); s.quad((10.48, 6.9, -Z), (10.48, 6.9, Z), (10.48, 9.2, Z), (10.48, 9.2, -Z), (-1, 0, 0), [(0, 0), (L, 0), (L, 2.4), (0, 2.4)], V(C, 1.1), 0); u = np.linspace(0, 1, 9 if not far else 5); f = lambda q: (-3.6 + 15 * q, 11.6 - 1.9 * q + .9 * np.sin(q * np.pi)); R_ = (.42, .035, .03)
    for a, b in zip(u[:-1], u[1:]):
        p, q = f(a), f(b); N = np.array([p[1] - q[1], q[0] - p[0], 0]); N /= np.linalg.norm(N)
        for g in np.linspace(-Z - 1, Z + 1, 5 if not far else 2)[:-1]: e = g + (L + 2) / (4 if not far else 1); s.quad((*p, g), (*q, g), (*q, e), (*p, e), N, [(g + 40, a * 15), (g + 40, b * 15), (e + 40, b * 15), (e + 40, a * 15)], R_, 19); s.quad((p[0], p[1] - .07, g), (q[0], q[1] - .07, g), (q[0], q[1] - .07, e), (p[0], p[1] - .07, e), -N, [(0, 0), (0, 2), (9, 2), (9, 0)], (.62, .62, .60), 2)
    s.block(-3.72, -3.55, 11.2, 11.95, -Z - 1, Z + 1, YEL, 2, True); s.block(.0, 10.5, 9.2, 9.3, Z - .1, Z, C, 0) if 0 else None
    for z in np.linspace(-Z + .6, Z - .6, 6):
        s.hose([(10.9, 0, z), (10.9, 9.9, z)], .17, W_, 8, 5); s.hose([(f(q)[0], f(q)[1] - .35, z) for q in u], .11, W_, 6, 5); s.hose([(10.9, 6.6, z), (4.0, f(.5)[1] - .4, z)], .09, W_, 6, 5); s.hose([(10.9, 9.9, z), (1.0, f(.3)[1] - .4, z)], .07, W_, 6, 5)
        for x in (-2.4, 3.2): s.block(x - .4, x + .4, f((x + 3.6) / 15)[1] - .62, f((x + 3.6) / 15)[1] - .5, z + 3.4, z + 5.2, (1., .97, .9), 4, True) if z < Z - 5 else None
    s.block(-.14, 0, .0, 1.15, -Z, Z, W_, 2); s.hose([(-.05, 1.5, -Z), (-.05, 1.5, Z)], .035, STEEL, 5, 5); s.up = 9; return s.done()


def fan(far, up=False):
    """Somebody in the stand, sitting on a 40 cm seat or on their feet with arms in the air. Faces -x."""
    s = new(far, 52); n = 6 if not far else 3
    if not up: s.hose([(.0, .38, 0), (.02, .62, 0), (-.03, .95, 0), (-.05, 1.06, 0)], [.15, .17, .19, .07], W1, n, 8, sq=.72 if 0 else 1); s.ball(-.09, 1.20, 0, .10, .125, .09, W1, 10, n, 4); s.ball(-.07, 1.25, 0, .105, .10, .096, (.02, .015, .012), 11, n, 3, 0.05); [s.hose([(0, .44, k * .09), (-.44, .46, k * .10), (-.46, .04, k * .10)], [.08, .07, .05], W1, 4 if not far else 3, 9) for k in (-1, 1)]; [s.hose([(-.04, .93, k * .20), (-.12, .66, k * .26), (-.36, .56, k * .12)], [.05, .045, .035], W1, 4, 8) for k in (-1, 1)] if not far else None
    else: s.hose([(.0, .80, 0), (.0, 1.05, 0), (-.02, 1.38, 0), (-.03, 1.48, 0)], [.14, .16, .19, .07], W1, n, 8); s.ball(-.05, 1.64, 0, .10, .125, .09, W1, 10, n, 4); s.ball(-.03, 1.69, 0, .105, .10, .096, (.02, .015, .012), 11, n, 3, .05); [s.hose([(0, .86, k * .08), (.02, .45, k * .09), (.05, .02, k * .10)], [.09, .07, .05], W1, 4 if not far else 3, 9) for k in (-1, 1)]; [s.hose([(-.02, 1.38, k * .19), (-.08, 1.56, k * .36)], [.055, .045], W1, 4, 8) for k in (-1, 1)]; [s.hose([(-.08, 1.56, k * .36), (-.14, 1.92, k * .30)], [.04, .03], W1, 4, 10) for k in (-1, 1)]
    return s.done()


def horse(far, rider=True):
    """A racehorse at full gallop with its jockey, heading towards -z. Painted per copy; the silks differ by themselves."""
    from street import cap, egg, join
    s = new(far, 53); DK = (.03, .022, .018); N = (760, 130)[far]; leg = lambda *q, r=(.10, .062, .045): [cap(q[0], q[1], r[0], r[1]), cap(q[1], q[2], r[1] * .95, r[2]), cap(q[2], q[3], r[2] * .95, r[2] * 1.1)]
    body = join(.07, cap((0, 1.30, -.42), (0, 1.30, .48), .29, .30), egg((0, 1.24, -.5), (.27, .33, .30)), egg((0, 1.34, .55), (.28, .32, .34)), cap((0, 1.46, -.58), (0, 1.86, -1.12), .21, .12), cap((0, 1.48, -.35), (0, 1.58, -.62), .14, .15), cap((0, 1.88, -1.14), (0, 1.66, -1.58), .125, .07), cap((.06, 1.96, -1.10), (.08, 2.09, -1.08), .035, .018), cap((-.06, 1.96, -1.10), (-.08, 2.09, -1.08), .035, .018), *leg((.14, 1.12, -.58), (.14, .88, -1.05), (.14, .62, -1.38), (.14, .50, -1.50), r=(.13, .07, .045)), *leg((-.14, 1.12, -.55), (-.14, .76, -.86), (-.14, .46, -.66), (-.14, .44, -.50), r=(.13, .07, .045)), *leg((.15, 1.15, .60), (.15, .78, .78), (.15, .50, 1.18), (.15, .30, 1.34), r=(.19, .085, .05)), *leg((-.15, 1.15, .62), (-.15, .74, .52), (-.15, .40, .82), (-.15, .16, .84), r=(.19, .085, .05)))
    soft(s, body, N, lambda p, n: (DK, 2) if (p[1] < .58 and abs(p[2]) > .4) or (p[2] < -1.50) else (W1, 24), h=.03); s.hose([(0, 1.52, .84), (0, 1.58, 1.05), (0, 1.48, 1.35), (0, 1.36, 1.62)], [.05, .09, .10, .02], DK, 7, 24 if 0 else 2, sq=1.6)
    for a, b, c, d in ((1.60, -.55, 1.98, -1.08),): s.hose([(0, a + .04, b), (0, (a + c) / 2 + .10, (b + d) / 2 + .03), (0, c + .03, d + .06), (0, c - .01, d - .10)], [.03, .07, .06, .02], DK, 5, 2, sq=1.9)
    if rider:
        soft(s, join(.05, cap((0, 1.78, .22), (0, 2.02, -.28), .15, .14), cap((.14, 2.0, -.28), (.22, 1.82, -.52), .055, .045), cap((-.14, 2.0, -.28), (-.22, 1.82, -.52), .055, .045), cap((.22, 1.82, -.52), (.06, 1.76, -.82), .045, .03), cap((-.22, 1.82, -.52), (-.06, 1.76, -.82), .045, .03)), (230, 50)[far], W1, 8, h=.028); soft(s, join(.03, cap((.08, 1.78, .22), (.27, 1.62, -.22), .095, .075), cap((-.08, 1.78, .22), (-.27, 1.62, -.22), .095, .075), cap((.27, 1.62, -.22), (.29, 1.30, .08), .07, .05), cap((-.27, 1.62, -.22), (-.29, 1.30, .08), .07, .05)), (190, 40)[far], (.78, .78, .76), 2, h=.028)
        s.ball(0, 2.13, -.50, .095, .12, .11, W1, 10, 8, 5); s.ball(0, 2.19, -.49, .125, .125, .145, (.55, .06, .04), 2, 10, 5, -.05); [s.hose([(k * .29, 1.34, .06), (k * .29, 1.26, -.10)], .05, (.02, .02, .02), 5, 2) for k in (-1, 1)]; s.block(-.24, .24, 1.56, 1.63, -.24, .36, (.62, .60, .55), 2, True)
    s.up = 1.4; return s.done()


def cricketer(far, bat=False):
    """A cricketer in white with a blue cap; faces -x."""
    s = new(far, 54); import street; v, n, _, _, k, _, _, t = places.body('stand', 1); v = np.stack([v[:, 2], v[:, 1], -v[:, 0]], 1); n = np.stack([n[:, 2], n[:, 1], -n[:, 0]], 1); t = t if not far else t[:0]; K = k[t[:, 0]] if len(t) else []
    for q, c in zip(t, K): i = [q[0], q[1], q[2], q[2]]; s.quad(*v[i], n[i], [(0, 0), (.1, 0), (.1, .1), (.1, .1)], (.80, .79, .74) if c in (8, 9) else W1 if c == 10 else (.02, .05, .16), 2 if c != 10 else 10)
    if far: s.hose([(0, 0, .1), (0, .85, .06), (0, 1.42, 0)], [.09, .14, .17], (.80, .79, .74), 5, 2); s.ball(0, 1.63, 0, .1, .13, .1, W1, 10, 5, 3)
    s.ball(-.02, 1.70, 0, .115, .07, .115, (.02, .05, .20), 2, 8, 4, -.1); s.block(-.22, -.05, 1.68, 1.70, -.08, .08, (.02, .05, .20), 2, True)
    if bat: s.hose([(-.18, 1.0, -.1), (-.25, .78, -.14)], .025, (.05, .05, .05), 5, 2); s.bar((-.25, .78, -.14), (-.42, .10, -.22), .11, .05, (.62, .46, .26)); [s.block(-.13, -.06, .12, .62, z - .09, z + .09, (.78, .77, .72), 2, True) for z in (-.1, .12)]
    return s.done()


def pillar(far):
    """A sandstone pillar with four white horses springing from its base: the middle of the country."""
    s = new(far, 55); C, B = (.58, .36, .22), (.56, .52, .45); s.block(-3.5, 3.5, -.4, .35, -3.5, 3.5, B, 18); s.block(-2.9, 2.9, .35, .7, -2.9, 2.9, V(B, 1.1), 18); s.prism(0, 0, [(1.5, .7), (1.5, 1.4), (1.1, 1.6)], B, 2, 6); s.prism(0, 0, [(.72, 1.5), (.56, 7.6)], C, 2, 6); s.prism(0, 0, [(.56, 7.5), (.95, 7.75), (.95, 8.1), (.5, 8.2)], V(C, 1.2), 2, 6); s.ball(0, 8.65, 0, .5, .55, .5, C, 2, 12, 8); M = horse(far, False); v, n, uv, c, k, i, g, t = M
    for a in (.785, 2.356, 3.927, 5.498):
        ca, sa = np.cos(a), np.sin(a); up = .42   # reared up a little
        for q in range(0, len(v), 4): p = v[q:q + 4]; m = n[q:q + 4]; w = np.stack([p[:, 0], p[:, 1] * np.cos(up) - (p[:, 2] - .6) * np.sin(up), (p[:, 2] - .6) * np.cos(up) + p[:, 1] * np.sin(up)], 1); e = np.stack([m[:, 0], m[:, 1] * np.cos(up) - m[:, 2] * np.sin(up), m[:, 2] * np.cos(up) + m[:, 1] * np.sin(up)], 1); w[:, 2] -= 1.9; R_ = lambda u: np.stack([ca * u[:, 0] + sa * u[:, 2], u[:, 1], -sa * u[:, 0] + ca * u[:, 2]], 1); s.quad(*(R_(w) + [0, .55, 0]), R_(e), np.abs(uv[q:q + 4]), (.76, .74, .68), 2)
    s.up = 2; return s.done()


def scooter(far):
    """A parked scooter on its side stand, heading towards -z. Painted per copy."""
    from street import cap, egg, join
    s = new(far, 56); BK = (.02, .02, .022); n = (230, 50)[far]; lo, hi = (-.5, 0, -1), (.5, 1.4, 1.1)
    soft(s, join(.05, cap((0, .56, .30), (0, .60, .78), .165, .12), cap((0, .48, .20), (0, .46, .55), .17, .16)), n, W1, 24, h=.026, lo=lo, hi=hi); soft(s, join(.05, cap((0, .36, -.34), (0, .80, -.46), .165, .15), cap((0, .84, -.46), (0, .98, -.50), .12, .10), egg((0, .48, -.62), (.085, .12, .17))), n, W1, 24, h=.026, lo=lo, hi=hi); s.block(-.17, .17, .22, .30, -.40, .24, BK, 2, True); s.block(-.13, .13, .24, .44, .2, .6, BK, 2)
    soft(s, join(.03, cap((0, .78, .16), (0, .79, .66), .115, .10)), n // 3, BK, 2, h=.028, lo=lo, hi=hi); s.hose([(-.34, 1.02, -.40), (-.1, 1.0, -.47), (.1, 1.0, -.47), (.34, 1.02, -.40)], [.022, .03, .03, .022], BK, 6, 2); s.ball(0, .97, -.585, .085, .075, .04, (.75, .78, .8), 5, 10, 5)
    for k in (-1, 1): s.hose([(k * .22, 1.02, -.44), (k * .30, 1.20, -.42)], .010, GREY, 4, 5) if not far else None; s.ball(k * .32, 1.24, -.42, .055, .045, .014, GREY, 2, 8, 4)
    for z in (-.66, .62): s.hose([(-.045, .255, z), (-.04, .255, z), (.04, .255, z), (.045, .255, z)], [.20, .255, .255, .20], BK, 16, 2, True); s.hose([(-.05, .255, z), (.05, .255, z)], .13, STEEL, 10, 5, True)
    s.ball(0, .66, .90, .07, .05, .03, (.45, .03, .02), 2, 8, 4); s.block(-.09, .09, .44, .56, .86, .875, (.7, .7, .66), 2, True); s.hose([(.15, .30, .35), (.17, .30, .80)], [.045, .055], STEEL, 7, 5); s.hose([(-.12, .28, .1), (-.26, .01, .14)], .014, GREY, 4, 5); return s.done()


# ---------- animals and people of the fields ----------
def cow(far, kind='bull', graze=True):
    """An Indian bullock with hump and horns, or a water buffalo. Heads towards -z. Painted per copy."""
    from street import cap, egg, join
    s = new(far, 61); B = kind == 'buff'; hd = np.array([0, .62, -1.72] if graze else [0, 1.30, -1.58]); nk = np.array([0, 1.02, -.80]); q = [cap((0, .98, -.52), (0, 1.0, .62), .36, .35), egg((0, .86, .08), (.43 if B else .38, .42, .84)), egg((0, 1.02, .70), (.33, .34, .32)), cap(nk, nk + (hd - nk) * .72, .25, .16), cap(nk + (hd - nk) * .74, hd + (hd - nk) * .1 + [0, -.10, -.08], .155, .09)]
    if not B: q += [egg((0, 1.38, -.52), (.14, .20, .24)), cap((0, .78, -.70), nk + (hd - nk) * .5 + [0, -.18, 0], .07, .05)]
    for k in (-1, 1):
        q += [cap((k * .22, .82, -.58), (k * .20, .42, -.60), .125, .07), cap((k * .20, .42, -.60), (k * .19, .06, -.56), .062, .055), cap((k * .23, .84, .66), (k * .20, .46, .78), .155, .075), cap((k * .20, .46, .78), (k * .19, .06, .70), .064, .055)]; e = nk + (hd - nk) * .78; q += [cap(e + [k * .12, .06, 0], e + [k * .33, .0, .05], .045, .05)]
    soft(s, join(.07, *q), (620, 130)[far], lambda p, n: ((.05, .045, .04), 2) if p[1] < .09 else (W1, 24), h=.035, lo=(-.8, 0, -2.2), hi=(.8, 1.9, 1.4)); e = nk + (hd - nk) * .76 + [0, .10, 0]
    for k in (-1, 1): s.hose([e + [k * .08, .04, 0], e + [k * .24, .12, .0], e + [k * .32, .30, -.04], e + [k * .28, .46, -.08]] if not B else [e + [k * .09, .02, 0], e + [k * .30, .03, .14], e + [k * .38, .07, .32], e + [k * .30, .14, .44]], [.045, .04, .028, .008], (.10, .085, .07), 6, 2, sq=1 if not B else .8)
    s.hose([(0, 1.18, 1.0), (.02, .95, 1.10), (.03, .55, 1.08)], [.035, .025, .02], V(W1, .8), 5, 24); s.ball(.03, .44, 1.08, .045, .13, .045, (.03, .025, .02), 2, 6, 4); return s.done()


def buck(far, pose='stand', he=True):
    """A blackbuck: dark above, white below, with long twisted horns. Heads towards -z. Stands, or leaps (gather, stretch)."""
    from street import cap, egg, join
    s = new(far, 62); WH = (.74, .72, .66); L = {'stand': [(0, 0), (0, 0), (0, 0), (0, 0)], 'gather': [(.16, .30), (.10, .34), (-.22, -.42), (-.16, -.46)], 'stretch': [(-.26, -.56), (-.18, -.46), (.24, .58), (.18, .50)]}[pose]; up = 0 if pose == 'stand' else .05; q = [cap((0, .70, -.26), (0, .70, .28), .155, .15), egg((0, .69, -.28), (.15, .18, .17)), egg((0, .72, .32), (.145, .17, .17)), cap((0, .78, -.34), (0, 1.04, -.54), .085, .055), cap((0, 1.07, -.55), (0, .99, -.76), .058, .032), cap((.04, 1.10, -.53), (.13, 1.17, -.50), .022, .028), cap((-.04, 1.10, -.53), (-.13, 1.17, -.50), .022, .028)]; z0 = [-.34, -.32, .38, .36]
    for (a, b), z, k in zip(L, z0, (1, -1, 1, -1)): q += [cap((k * .075, .62, z), (k * .07, .36 + abs(a) * .2, z + a), .062, .03), cap((k * .07, .36 + abs(a) * .2, z + a), (k * .065, .05 + abs(b) * .28, z + b), .026, .019)]
    soft(s, join(.03, *q), (560, 110)[far], lambda p, n: ((WH, 2) if (p[1] < .635 + .02 * n[1] and abs(p[2]) < .47 and p[1] > .44) or (p[2] < -.72) or (abs(p[0]) < .05 and p[2] > .46) else ((.10, .07, .05), 2) if p[1] < .09 else (W1, 24)), h=.022, lo=(-.4, -.1, -1.1), hi=(.4, 1.4, 1.2))
    if he:
        for k in (-1, 1): u = np.linspace(0, 1, 15 if not far else 5); s.hose([(k * (.035 + .15 * w) + .028 * np.cos(w * 20) * (1 - .6 * w) * k, 1.12 + .50 * w, -.535 + .16 * w + .028 * np.sin(w * 20) * (1 - .6 * w)) for w in u], .020 * (1 - .72 * u), (.055, .045, .035), 5, 2)
    s.hose([(0, .80, .48), (0, .66, .54)], [.03, .012], (.06, .05, .04), 5, 2); return s.done()


def flamingo(far, feed=False):
    """A flamingo on the mudflat, looking about or feeding. Heads towards -z."""
    s = new(far, 63); PK, DP, PL = (.80, .44, .42), (.78, .16, .17), (.84, .62, .58); n = 7
    for k, (kx, kz) in zip((-1, 1), ((0, .05), (.02, -.10))): s.hose([(k * .05, .88, 0), (k * .05 + kx, .44, kz + .03), (k * .05 + kx * .5, .0, kz * .3)], [.030, .017, .014], DP, 4, 2); s.quad((k * .05 - .05, .01, -.12), (k * .05 + .05, .01, -.12), (k * .05 + .02, .01, .02), (k * .05 - .02, .01, .02), (0, 1, 0), [(0, 0), (.1, 0), (.1, .1), (0, .1)], DP, 2) if not far else None
    s.hose([(0, 1.08, -.34), (0, 1.07, -.22), (0, 1.05, -.02), (0, 1.00, .20), (0, .93, .42)], [.05, .135, .175, .13, .02], PK, n + 1, 24, sq=.95); [s.ball(k * .145, 1.03, .06, .045, .11, .26, DP if 0 else (.80, .32, .31), 24, n, 5) for k in (-1, 1)]
    neck = [(0, 1.08, -.30), (0, 1.16, -.46), (0, 1.34, -.47), (0, 1.50, -.36), (0, 1.66, -.38), (0, 1.72, -.50), (0, 1.68, -.60)] if not feed else [(0, 1.06, -.30), (0, 1.10, -.48), (0, .94, -.62), (0, .66, -.60), (0, .40, -.58), (0, .22, -.64), (0, .18, -.72)]; s.hose(neck, [.055, .042, .034, .032, .032, .045, .038], PL, 6, 24); a, b = np.array(neck[-2]), np.array(neck[-1]); s.ball(*((a + b) / 2), .042, .048, .066, PL, 24, 7, 5)
    d = (b - a) / np.linalg.norm(b - a); e = b + d * .09 + [0, -.02, 0]; s.hose([b, e], [.030, .026], (.80, .60, .55), 5, 2); s.hose([e, e + [0, -.09, -.01 if not feed else .05]], [.026, .008], (.03, .025, .025), 5, 2); return s.done()


def shed_(far):
    """A cattle shed: tin roof on posts, a feeding trough, straw, four buffaloes eating."""
    s = new(far, 64); WD, TN = (.25, .15, .085), (.34, .35, .36); s.block(-3.9, 3.9, -.3, .10, -8.2, 8.2, (.24, .19, .135), 0)
    for z in (-7.6, -2.55, 2.55, 7.6): [s.hose([(x, 0, z), (x, 3.0 if x else 4.4, z)], .10, WD, 6, 6) for x in (-3.5, 3.5)]; s.bar((-3.9, 2.95, z), (3.9, 2.95, z), .12, .14, WD, 2); [s.bar((k * 3.9, 2.95, z), (0, 4.45, z), .10, .12, WD, 2) for k in (-1, 1)]
    for k in (-1, 1): N = np.array([k * 1.6, 4.1, 0]); N /= np.linalg.norm(N); s.quad((k * 4.3, 2.86, -8.6), (k * 4.3, 2.86, 8.6), (0, 4.58, 8.6), (0, 4.58, -8.6), N, [(0, 0), (17, 0), (17, 4.5), (0, 4.5)], TN, 19); s.quad((k * 4.3, 2.82, -8.6), (k * 4.3, 2.82, 8.6), (0, 4.54, 8.6), (0, 4.54, -8.6), -N, [(0, 0), (17, 0), (17, 4.5), (0, 4.5)], V(TN, .7), 19)
    s.block(-2.6, -1.9, .1, .62, -7.4, 7.4, (.42, .38, .32), 0); s.block(-2.5, -2.0, .5, .72, -7.3, 7.3, (.42, .34, .13), 24); s.block(3.2, 3.4, .1, 1.5, -8, 8, (.44, .41, .36), 0); [s.ball(2.2, .1, z, 1.0, 1.0, 1.1, (.46, .37, .14), 24, 10, 5, 0) for z in (7.2,)]
    M = cow(far, 'buff', True); v, n, uv, c, k, i, g, t = M; C, S_ = 0., 1.
    for j, z in enumerate((-5.4, -2.0, 1.3, 4.6)):
        for q in range(0, len(v), 4): p = v[q:q + 4]; m = n[q:q + 4]; w = np.stack([p[:, 2] + .9, p[:, 1] + .1 + np.where(p[:, 2] < -1.0, .22, 0), z - p[:, 0]], 1); s.quad(*w, np.stack([m[:, 2], m[:, 1], -m[:, 0]], 1), np.abs(uv[q:q + 4]), tuple(np.array(c[q]) * (.045, .040, .037) * (1 if j != 2 else 1.6)) if k[q] == 24 else tuple(c[q]), 24 if k[q] == 24 else 2)
    s.up = 3; return s.done()


def topiary(far, giraffe=False):
    """A hedge cut into an elephant or a giraffe."""
    from street import cap, egg, join
    s = new(far, 65); q = [cap((0, 1.75, -.7), (0, 1.75, .8), .85, .80), egg((0, 2.25, -1.7), (.62, .68, .66)), cap((0, 2.0, -2.15), (0, 1.1, -2.5), .26, .18), cap((0, 1.1, -2.5), (0, .55, -2.3), .17, .13), cap((.55, 2.35, -1.5), (.95, 2.0, -1.4), .22, .30), cap((-.55, 2.35, -1.5), (-.95, 2.0, -1.4), .22, .30)] if not giraffe else [cap((0, 2.0, -.55), (0, 1.85, .7), .58, .55), cap((0, 2.3, -.8), (0, 4.2, -1.5), .36, .22), cap((0, 4.3, -1.5), (0, 4.1, -2.1), .24, .15)]
    for x in (-.42, .42): q += [cap((x, 1.3, z), (x, .1, z), .27 if not giraffe else .2, .24 if not giraffe else .17) for z in (-.8, .95)]
    soft(s, join(.12, *q), (900, 160)[far], lambda p, n: (V((.075, .15, .03), .75 + .5 * ((np.sin(p[0] * 9) * np.sin(p[1] * 8) * np.sin(p[2] * 7)) * .5 + .5)), 24), h=.07, lo=(-1.6, 0, -3.2), hi=(1.6, 5, 2)); s.block(-1.3, 1.3, -.4, .12, -1.6, 1.8, (.09, .15, .035), 24); return s.done()


def planter(far):
    """Somebody bent over in the paddy, setting out seedlings, under a cane hat. Faces -z."""
    from street import cap, egg, join
    s = new(far, 66); K = (1, .25)[far]; soft(s, join(.05, cap((.10, .86, .10), (.11, .44, .06), .10, .07), cap((-.10, .86, .10), (-.12, .44, .14), .10, .07), cap((0, .84, .12), (0, .52, .08), .17, .16)), 200 * K, W1, 9, h=.028, lo=(-.6, 0, -1), hi=(.6, 1.5, 1)); [s.hose([(x, .46, z), (x, .0, z)], [.055, .04], W1, 6, 10) for x, z in ((.11, .06), (-.12, .14))]
    soft(s, join(.05, cap((0, .92, .06), (0, 1.0, -.38), .145, .15), cap((.16, .98, -.40), (.20, .72, -.50), .055, .045), cap((-.16, .98, -.40), (-.20, .72, -.50), .055, .045)), 240 * K, W1, 8, h=.028, lo=(-.6, 0, -1.2), hi=(.6, 1.5, 1)); [s.hose([(x, .74, -.49), (x * .7, .34, -.62)], [.042, .03], W1, 5, 10) for x in (.20, -.20)]; s.ball(0, .99, -.62, .085, .105, .10, W1, 10, 8, 5); s.hose([(0, 1.20, -.66), (0, 1.03, -.62)], [.01, .30], (.50, .36, .17), 12, 24); s.hose([(0, 1.035, -.62), (0, 1.03, -.62)], [.30, .02], (.34, .24, .11), 12, 24)
    [s.hose([(.1 + .05 * i, .36, -.62), (.06 + .09 * i, .05, -.64)], [.02, .006], (.16, .34, .05), 4, 24) for i in (-1, 0, 1)] if not far else None; return s.done()


places.FAM.clear(); FAM = places.FAM
FAM['link'] = [('ppyl46', lambda f: pylon(f, 46., -12.2)), ('ppyl84', lambda f: pylon(f, 84., -16.2)), ('parch', arch_of_light), ('pdargah', dargah), ('pseafort', seafort), ('pquay', quaycrane), ('pship', ship), ('ptank', tank)]
FAM['land'] = [('psalt', salt), ('pdhaba', dhaba), ('ppump', pump), ('pstop', busstand), ('pmango', fruit), ('ptemk', konkantemple), ('pshrine', shrine)]
FAM['sam'] = [('ptoll', toll), ('pover', overpass), ('pturb', turbine), ('pblade', blades), ('psolar', solar), ('phillfort', hillfort), ('pminar', minar), ('pstupa', stupa), ('ptems', whitetemple), ('porange', lambda f: fruit(f, (.80, .27, .015), (.76, .33, .02), (.66, .36, .03))), ('ppillar', pillar)]
FAM['metro'] = [('mpier', mpier), ('mmast', mmast), ('mstop', mstop), ('mcar', mcar), ('mcab', lambda f: mcar(f, True)), ('mcrane', mcrane), ('mjet', mjet)]
FAM['sport'] = [('pstand', stand_), ('pfan0', fan), ('pfan1', lambda f: fan(f, True)), ('phorse', horse), ('pcrick0', cricketer), ('pcrick1', lambda f: cricketer(f, True))]
FAM['farm'] = [('pbull', cow), ('pbuck', buck), ('pdoe', lambda f: buck(f, 'stand', False)), ('pbuckg', lambda f: buck(f, 'gather')), ('pbucks', lambda f: buck(f, 'stretch')), ('pdoeg', lambda f: buck(f, 'gather', False)), ('pdoes', lambda f: buck(f, 'stretch', False)), ('pflam0', flamingo), ('pflam1', lambda f: flamingo(f, True)), ('pshed', shed_), ('ptopi0', topiary), ('ptopi1', lambda f: topiary(f, True)), ('pplant', planter), ('pscoot', scooter)]

if __name__ == '__main__': build(sys.argv[2:] or list(FAM))
