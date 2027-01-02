"""Bijli V12: our own mid-engined supercar. All the numbers that give it its shape."""
import numpy as np
from clay import *

WF, WR, R = -1.38, 1.32, 0.35   # wheel centres and radius, as in the game
Z0, Z1 = -2.25, 2.20
I = np.interp

# ---- core: bonnet, doors, tail. Half-width by height (columns) and length (rows)
_z = [-2.3, -1.9, -1.5, -1.1, -.8, -.5, -.2, .1, .4, .7, 1.0, 1.4, 1.8, 2.3]
_y = [.10, .20, .32, .44, .56, .68, .78, .92]
SIDE = Table(_y, _z, np.array([
    [.80, .82, .83, .83, .82, .79, .75, .66],
    [.82, .84, .84, .84, .83, .80, .76, .67],
    [.84, .85, .85, .84, .83, .81, .77, .69],
    [.865, .870, .855, .845, .845, .840, .805, .715],
    [.890, .895, .868, .852, .858, .870, .838, .740],
    [.905, .908, .872, .850, .858, .880, .848, .748],
    [.908, .908, .866, .840, .850, .880, .850, .750],
    [.908, .905, .856, .826, .838, .876, .850, .752],
    [.908, .900, .842, .808, .820, .866, .850, .758],
    [.905, .892, .825, .788, .798, .845, .842, .760],
    [.900, .880, .815, .780, .788, .825, .828, .760],
    [.890, .870, .815, .785, .790, .815, .815, .755],
    [.870, .860, .820, .800, .800, .810, .800, .735],
    [.850, .850, .830, .815, .810, .800, .775, .700]]).T)

_x = [0, .20, .40, .58, .74, .88, 1.04]
TOP = Table(_z, _x, np.array([
    [.405, .402, .390, .368, .335, .290, .215],
    [.548, .545, .534, .512, .478, .430, .345],
    [.650, .647, .636, .616, .586, .545, .470],
    [.728, .724, .712, .692, .664, .628, .565],
    [.778, .774, .764, .750, .734, .712, .655],
    [.812, .808, .800, .790, .780, .764, .712],
    [.832, .828, .818, .806, .796, .780, .730],
    [.846, .842, .832, .820, .808, .792, .742],
    [.856, .853, .844, .832, .820, .804, .754],
    [.860, .858, .850, .838, .826, .808, .756],
    [.858, .856, .850, .838, .824, .804, .750],
    [.838, .836, .830, .820, .806, .784, .728],
    [.816, .815, .811, .803, .790, .768, .712],
    [.826, .825, .822, .814, .800, .776, .717]]), even=True)

# ---- front wing: its own crest and side, ending in an outlet behind the wheel
FCREST = curve([-2.3, -2.1, -1.9, -1.7, -1.5, -1.3, -1.1, -.9, -.7, -.4, 0], [.330, .465, .590, .690, .758, .792, .800, .796, .786, .768, .74])
FMID = curve([-2.3, -1.9, -1.5, -1.1, -.7, -.3], [.66, .72, .765, .785, .79, .79])
FSIDE = Table(_y, [-2.3, -1.95, -1.65, -1.38, -1.1, -.85, -.5, -.1], np.array([
    [.885, .905, .915, .912, .895, .855, .800, .690],
    [.915, .938, .948, .946, .932, .898, .848, .740],
    [.930, .954, .966, .966, .954, .922, .874, .766],
    [.934, .958, .972, .973, .962, .930, .882, .775],
    [.930, .950, .962, .963, .952, .922, .874, .768],
    [.922, .938, .946, .946, .936, .908, .862, .758],
    [.905, .915, .920, .918, .908, .888, .850, .745],
    [.880, .885, .885, .885, .880, .868, .838, .735]]).T)
FEND = curve([.1, .3, .48, .60, .68, .74, .80, .9], [-.975, -.945, -.905, -.855, -.775, -.62, -.36, .0])     # rear edge of the front wing, sweeping back into the door line

# ---- rear haunch: starts at the door with the air intake behind it
RCREST = curve([.1, .4, .7, 1.0, 1.25, 1.5, 1.8, 2.05, 2.3], [.775, .800, .842, .886, .906, .902, .874, .850, .842])
RMID = curve([.1, .5, .9, 1.3, 1.7, 2.3], [.80, .800, .800, .790, .765, .70])
RSIDE = Table(_y, [.3, .6, .9, 1.15, 1.4, 1.7, 2.0, 2.3], np.array([
    [.895, .890, .880, .878, .880, .880, .856, .760],
    [.920, .925, .925, .922, .918, .905, .872, .775],
    [.940, .955, .962, .962, .956, .938, .902, .804],
    [.948, .968, .980, .984, .978, .958, .922, .824],
    [.948, .970, .984, .988, .984, .964, .926, .826],
    [.938, .958, .972, .978, .974, .952, .910, .806],
    [.915, .935, .948, .954, .950, .926, .880, .772],
    [.880, .900, .912, .918, .914, .890, .842, .730]]).T)
LEAD = curve([.1, .24, .40, .56, .70, .78, .9], [.93, .875, .800, .720, .635, .56, .40])     # slant of the haunch's front edge

# ---- nose and tail, seen from above and from the side
NOSE = curve([0, .3, .5, .65, .75, .84, .91, .97, 1.05], [0, .022, .065, .125, .195, .295, .415, .575, .84])
NLEAN = curve([.08, .16, .28, .36, .42, .50, .7], [.105, .066, .030, .008, .0, .018, .10])
TAIL = curve([0, .35, .55, .7, .8, .88, .94, 1.0, 1.06], [0, .012, .034, .070, .110, .165, .235, .345, .52])
TLEAN = curve([.10, .24, .36, .48, .60, .70, .78, .84, .92], [.060, .030, .016, .030, .050, .044, .016, .002, .0])

# ---- cabin
ROOF = curve([-1.20, -1.0, -.8, -.6, -.4, -.2, 0, .2, .4, .6, .8, 1.0, 1.3, 1.6, 1.9, 2.2],
             [.630, .728, .824, .916, .998, 1.060, 1.098, 1.116, 1.115, 1.096, 1.062, 1.020, .950, .884, .832, .80])
CABW = curve([-1.3, -1.0, -.7, -.4, -.1, .2, .5, .8, 1.1, 1.4, 1.7, 2.1], [.56, .660, .722, .752, .763, .760, .738, .695, .635, .565, .495, .42])
TUMBLE = curve([.70, .80, .90, 1.0, 1.1, 1.2], [-.045, 0, .064, .146, .242, .35])
ENGINE = curve([.5, .62, .8, 1.0, 1.3, 1.6, 1.9, 2.1], [.865, .860, .848, .832, .806, .784, .790, .806])   # floor of the gap between the buttresses
GAPW = curve([.5, .7, 1.0, 1.4, 1.8, 2.1], [.455, .440, .415, .370, .325, .30])

# ---- outlines of the openings and lamps
TAILBOX = outline([[0, .742, 0], [.60, .750, .2], [.872, .764, .03], [.900, .700, .03], [.80, .628, .05], [.52, .575, .08], [.335, .505, .05], [.285, .362, .03], [0, .358, 0], [-.05, .358, 0], [-.05, .742, 0]])
FRONTL = outline([[.37, .332, .02], [.60, .352, .1], [.828, .372, .03], [.868, .322, .03], [.815, .195, .03], [.475, .165, .03]])
FRONTM = outline([[-.1, .272, 0], [.285, .276, .02], [.335, .168, .02], [-.1, .165, 0]])
LAMP = outline([[.545, -1.985, .02], [.700, -1.955, .08], [.830, -1.835, .08], [.893, -1.650, .010], [.862, -1.645, .015], [.775, -1.765, .08], [.665, -1.868, .06], [.552, -1.930, .02]])
VENT = outline([[.150, -1.435, .02], [.430, -1.375, .03], [.455, -1.215, .03], [.130, -1.290, .02]])
CORNER = outline([[.735, .530, .02], [.845, .560, .02], [.870, .400, .03], [.800, .300, .03], [.740, .330, .02]])


def hyp(*a): return np.sqrt(1 + sum(q * q for q in a))


def walls(tab, x, y, z):
    v, a, b = tab.all(y, z); s = x - v
    for w, r in ((WF, .402), (WR, .410)):        # a raised lip round each wheel arch
        d = np.hypot(y - R, z - w); s = s - .012 * np.exp(-((d - r) / .026) ** 2)
    return s / hyp(a, b)


def skin(x, y, z):
    """The whole body before anything is cut out of it."""
    v, c, d = TOP.all(z, x); t = (y - v) / hyp(c, d)
    core = rmax(walls(SIDE, x, y, z), t, I(z, [-2.2, -.8, -.4, .6, 1.2], [.06, .05, .028, .028, .05]))
    q = x - FMID(z); ft = (y - FCREST(z) + 1.05 * q * q + np.where(q > 0, 1.2 * q ** 3, 0)) / hyp(FCREST(z, 1), 2.1 * q)
    wing = rmax(walls(FSIDE, x, y, z), ft, .075); wing = rmax(wing, (z - FEND(y)) / hyp(FEND(y, 1)), .010)
    q = x - RMID(z); rt = (y - RCREST(z) + .85 * q * q + np.where(q > 0, 1.4 * q ** 3, 0)) / hyp(RCREST(z, 1), 1.7 * q)
    rear = rmax(walls(RSIDE, x, y, z), rt, .070); rear = rmax(rear, (LEAD(y) - z) / hyp(LEAD(y, 1)), .012)
    f = rmin(rmin(core, wing, .016), rear, .020)
    n = (Z0 + NOSE(x) + NLEAN(y) - z) / hyp(np.clip(NOSE(x, 1), 0, 3), NLEAN(y, 1)); e = (z - Z1 + TAIL(x) + TLEAN(y)) / hyp(np.clip(TAIL(x, 1), 0, 3), TLEAN(y, 1))
    f = rmax(f, n, .040); f = rmax(f, e, .016)
    return rmin(f, cabin(x, y, z, e), .026), e, n


def belly(y, z): return rmax(.115 - y, .100 + np.maximum(z - 1.60, 0) * .40 - y, .02)


def cabin(x, y, z, e):
    k = z - .42 * x * x * I(z, [-1.2, -.2, .5], [1, .6, 0]); p = ROOF(k) - .11 * x * x; r = (y - p) / hyp(ROOF(k, 1), .22 * x)
    yy = np.maximum(y, .70); s = (x - CABW(z) + TUMBLE(yy)) / hyp(TUMBLE(yy, 1), CABW(z, 1))
    c = rmax(r, s, I(z, [-1, -.4, .3, 1.0, 1.6], [.06, .085, .11, .07, .05]), 2.4)
    return np.maximum(np.maximum(c, .68 - y), e + .02)


def bay(x, y, z):
    """The gap between the buttresses: engine cover below, small rear window in front."""
    g = rmax((ENGINE(z) - y) / hyp(ENGINE(z, 1)), x - GAPW(z) - .25 * (y - .9), .012); g = rmax(g, (.585 + .55 * (1.0 - y)) - z, .02); return rmax(g, z - 1.86, .06)


def wells(x, y, z):
    o = 9.0
    for w, r, d in ((WF, .392, .60), (WR, .400, .56)): o = np.minimum(o, rmax(np.hypot(y - R, z - w) - r, d - x, .03))
    return o


def duct(x, y, z):
    top = I(z, [.5, .7, 1.2], [.715, .700, .66]); bot = I(z, [.6, .9, 1.3], [.27, .255, .27])
    d = rmax(x - RSIDE.at(y, z) + .026, .775 - x, .03); d = rmax(d, rmax(y - top, bot - y, .04), .05); return rmax(rmax(d, z - 1.02, .05), LEAD(y) - .25 - z, .01)


def prism(a, b, pts, near, k, r=.006):
    """Inside an outline and less than k below a surface (near is 0 on it, negative under it)."""
    near = np.asarray(near); w = (near > -k - .05) & (near < .05); o = np.full(near.shape, .2)
    if w.any(): o[w] = -poly_dist(np.broadcast_to(a, near.shape)[w], np.broadcast_to(b, near.shape)[w], pts)
    return rmax(o, -near - k, r)


def cuts(x, y, z, e, n):
    """Openings, negative inside, by name."""
    v, c, d = TOP.all(z, x); t = np.where((z < -1.0) & (x < .6), (y - v) / hyp(c, d), -9.0)
    return dict(wells=wells(x, y, z), duct=duct(x, y, z), bay=bay(x, y, z), belly=belly(y, z), tail=prism(x, y, TAILBOX, e, .035), corner=prism(x, y, CORNER, e, .06),
                frontl=prism(x, y, FRONTL, n, .12), frontm=prism(x, y, FRONTM, n, .10), vent=prism(x, z, VENT, t, .05))


SHARP = dict(wells=.010, duct=.008, bay=.012, belly=.018, tail=.007, corner=.007, frontl=.010, frontm=.008, vent=.007)


def solid(x, y, z, full=False):
    x, y, z = np.broadcast_arrays(np.abs(x), y, z) if np.ndim(x) < 3 else (np.abs(x), y, z); f, e, n = skin(x, y, z); f = np.broadcast_to(f, np.broadcast_shapes(np.shape(x), np.shape(y), np.shape(z))); e, n = np.broadcast_to(e, f.shape), np.broadcast_to(n, f.shape)
    c = cuts(x, y, z, e, n); o = f
    for k, v in c.items(): o = rmax(o, (v if k == 'belly' else -v), SHARP[k])
    return (o, f, c) if full else o


BOX = ((-.018, 1.05), (.06, 1.17), (-2.32, 2.28))
