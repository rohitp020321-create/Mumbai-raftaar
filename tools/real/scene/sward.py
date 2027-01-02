"""Ground covers we draw ourselves, seen from above: green grass, treetops, rice. python -I sward.py out_folder
   lawn: 1.6 m of monsoon grass; canopy: 26 m of forest; paddy: 3 m of rice in rows over dark water. Each repeats without a seam. Adds its line to earth.json (run earth.py first)."""
import sys, json, os, numpy as np, cv2
out = sys.argv[1]; WORK = os.path.abspath(os.environ.get('WORK') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'work')); S = 512; K = 3; N = S * K
def wrap(draw, x, y, r):
    """Draw again over the far edge whatever hangs over this one."""
    for dx in (0, -N, N):
        for dy in (0, -N, N):
            if -r < x + dx < N + r and -r < y + dy < N + r: draw(x + dx, y + dy)
def noise(s, k): q = np.random.default_rng(k).standard_normal((S, S)).astype(np.float32); b = cv2.GaussianBlur(np.tile(q, (3, 3)), (0, 0), s)[S:2 * S, S:2 * S]; return b / b.std()
def lawn():
    R = np.random.default_rng(4); im = np.full((N, N, 3), (.012, .020, .006), np.float32); px = N / 1.6; n = 15000; pale = noise(30, 1)
    for i in range(n):
        d = i / n; x, y = R.uniform(0, N, 2); a = R.uniform(0, 6.283); l = R.uniform(.05, .15) * px; w = R.uniform(.0022, .0048) * px; bend = R.uniform(-.9, .9); t = np.linspace(0, 1, 6); ang = a + bend * t; p = np.stack([np.cumsum(np.cos(ang)), np.cumsum(np.sin(ang))], 1) * l / 6
        dry = R.random() < .10 + .05 * pale[int(y / K) % S, int(x / K) % S]; c = np.array((.20, .17, .065) if dry else (.050, .105, .020) if R.random() < .5 else (.085, .140, .028)) * (.30 + .85 * d ** 1.4) * R.uniform(.75, 1.25)
        def draw(X, Y, p=p, w=w, c=c):
            q = p + (X, Y)
            for j in range(5): cv2.line(im, tuple(int(v * 16) for v in q[j]), tuple(int(v * 16) for v in q[j + 1]), tuple(float(v) for v in c * (.72 + .09 * j)), max(1, int(round(w * (1 - j / 6)))), cv2.LINE_AA, 4)
        wrap(draw, x, y, l)
    for i in range(700):  # clover and small weeds
        x, y = R.uniform(0, N, 2); r = R.uniform(.006, .013) * px; c = np.array((.045, .11, .025)) * R.uniform(.7, 1.3); a0 = R.uniform(0, 6)
        for j in range(3): wrap(lambda X, Y, j=j: cv2.ellipse(im, (int(X + np.cos(a0 + j * 2.09) * r), int(Y + np.sin(a0 + j * 2.09) * r)), (int(r * .8), int(r * .6)), np.degrees(a0 + j * 2.09), 0, 360, tuple(float(v) for v in c * (.9 + .15 * j)), -1, cv2.LINE_AA), x, y, r * 3)
    return im, 1.6
def canopy():
    R = np.random.default_rng(9); px = N / 26.; H = np.zeros((N, N), np.float32); C = np.full((N, N, 3), (.006, .010, .004), np.float32); pts = []
    while len(pts) < 62:
        p = R.uniform(0, 26, 2); r = R.uniform(1.5, 3.1)
        if all(np.hypot(*(np.abs((p - q + 13) % 26 - 13))) > .72 * (r + s) for q, s in pts): pts.append((p, r))
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) / px; base = [(.040, .072, .016), (.052, .088, .020), (.030, .058, .015), (.070, .096, .024), (.045, .066, .022)]
    for (cx, cy), r in pts:
        dx, dy = (xx - cx + 13) % 26 - 13, (yy - cy + 13) % 26 - 13; d = np.hypot(dx, dy) / r; a = np.arctan2(dy, dx); edge = 1 + .10 * np.sin(a * 5 + cx) + .07 * np.sin(a * 11 + cy * 3); h = np.where(d < edge, r * .9 * np.sqrt(np.maximum(0, 1 - (d / edge) ** 2)) + r * .4, 0); m = h > H; H[m] = h[m]; C[m] = np.array(base[int(R.integers(5))]) * R.uniform(.8, 1.2)
    # sprays of leaves: small dabs, brighter on the side of each crown that faces up and left
    g = H - cv2.GaussianBlur(H, (0, 0), .35 * px); im = C * .30
    for i in range(26000):
        x, y = R.uniform(0, N, 2); xi, yi = int(x), int(y); h = H[yi, xi]
        if h <= 0: continue
        r = R.uniform(.05, .13) * px; k = np.clip(.45 + .55 * i / 26000 + .35 * g[yi, xi], .15, 1.5) * R.uniform(.65, 1.3); c = C[yi, xi] * k * 1.5; an = R.uniform(0, 180)
        wrap(lambda X, Y: cv2.ellipse(im, (int(X), int(Y)), (int(r) + 1, int(r * .55) + 1), an, 0, 360, tuple(float(v) for v in c), -1, cv2.LINE_AA), x, y, r * 2)
    return im, 26.
def paddy():
    R = np.random.default_rng(6); px = N / 3.; im = np.full((N, N, 3), (.016, .020, .014), np.float32); im *= (1 + .3 * cv2.resize(noise(20, 3), (N, N)))[..., None].clip(.4, 1.8)
    hills = [(c * .2 + R.uniform(-.02, .02), r * .1667 + R.uniform(-.02, .02)) for c in range(15) for r in range(18)]; blades = [(cx, cy, R.uniform(0, 6.283), R.uniform(.07, .17), R.random()) for cx, cy in hills for _ in range(26)]; R.shuffle(blades); n = len(blades)
    for i, (cx, cy, a, l, u) in enumerate(blades):
        x, y = cx * px, cy * px; c = np.array((.060, .145, .020) if u < .7 else (.115, .175, .030)) * (.35 + .85 * i / n) * R.uniform(.8, 1.2); e = (np.cos(a) * l * px, np.sin(a) * l * px); m = (e[0] * .55 - e[1] * .10, e[1] * .55 + e[0] * .10)
        def draw(X, Y): cv2.line(im, (int((X) * 16), int(Y * 16)), (int((X + m[0]) * 16), int((Y + m[1]) * 16)), tuple(float(v) for v in c * .8), 3, cv2.LINE_AA, 4); cv2.line(im, (int((X + m[0]) * 16), int((Y + m[1]) * 16)), (int((X + e[0]) * 16), int((Y + e[1]) * 16)), tuple(float(v) for v in c), 2, cv2.LINE_AA, 4)
        wrap(draw, x, y, l * px)
    return im, 3.
info = json.load(open(f'{out}/earth.json')); see = []
for name, f in (('lawn', lawn), ('canopy', canopy), ('paddy', paddy)):
    im, size = f(); a = np.maximum(cv2.resize(im, (S, S), interpolation=cv2.INTER_AREA), 0); m = a.mean((0, 1)); b = np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055).clip(0, 1); u = (b[..., ::-1] * 255 + .5).astype(np.uint8); cv2.imwrite(f'{out}/g-{name}.webp', u, [cv2.IMWRITE_WEBP_QUALITY, 70]); info[name] = dict(mean=[round(float(x), 4) for x in m], size=size); print(name, 'KB', os.path.getsize(f'{out}/g-{name}.webp') // 1024, info[name]); see.append(np.tile(u, (2, 2, 1)))
json.dump(info, open(f'{out}/earth.json', 'w')); cv2.imwrite(f'{WORK}/sward.png', cv2.resize(np.hstack(see), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA))
