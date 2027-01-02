"""Photographed skies -> small game files: python -I sky.py evening|day out_folder
   <name>.webp     the sky from straight up to 4 degrees under the horizon, 2048 wide, sun turned to where the game wants it
   <name>-k.png    how much brighter than a picture each part really is (128 wide)
   <name>.json     soft light from every side (9 numbers x rgb), for shading."""
import sys, json, time, numpy as np, cv2
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import cg
import os, hdr
WORK = os.path.abspath(os.environ.get('WORK') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'work'))
name, out = sys.argv[1:3]; T0 = time.time()
W, LOW, K = 2048, 4.0, 5.0
SET = dict(evening=dict(src='enviropacks/package/asset/hdris/the_sky_is_on_fire_2k.hdr', sun=59.6, to=-72.0, gain=1.0), day=dict(src='mavrodiev/package/HDRIs/kloofendal_48d_partly_cloudy_puresky_2k.hdr', sun=34.1, to=-135.0, gain=.55))[name]
a = hdr.read(WORK + '/pictures/' + SET['src']).astype(np.float32); H = W // 2; rows = int(round((90 + LOW) / 180 * H)); row = lambda e: int(round((90 - e) / 180 * H)); col = lambda az: int(round((az / 360 + .5) * W)) % W


def fill(a, mask, give):
    """Where mask is set, take the detail of `give` and bend it to meet the sky around the hole."""
    h, w = mask.shape; idx = -np.ones((h, w), int); ys, xs = np.nonzero(mask); idx[ys, xs] = np.arange(len(ys)); n = len(ys); R, C, V = [], [], []; b = np.zeros((n, 3)); me = np.arange(n); deg = np.zeros(n)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        y, x = ys + dy, (xs + dx) % w; ok = (y >= 0) & (y < h); yy = np.clip(y, 0, h - 1); j = np.where(ok, idx[yy, x], -2); deg += ok; b += np.where(ok[:, None], give[ys, xs] - give[yy, x], 0); ins = j >= 0; R.append(me[ins]); C.append(j[ins]); V.append(-np.ones(ins.sum())); ed = ok & (j == -1); b[ed] += a[yy[ed], x[ed]]
    A = coo_matrix((np.concatenate(V + [deg]), (np.concatenate(R + [me]), np.concatenate(C + [me]))), (n, n)).tocsr(); o = a.copy()
    for c in range(3): o[ys, xs, c] = cg(A, b[:, c], x0=give[ys, xs, c], rtol=1e-4, maxiter=1500)[0]
    return o


L = np.log(np.maximum(a[:rows], 1e-3))
if name == 'evening':
    az = (np.arange(W) / W - .5) * 360; el = 90 - (np.arange(rows) + .5) / H * 180; top = np.full(W, -9.)
    def over(a0, a1, e):  # everything from az a0 to a1 is hidden up to elevation e
        q = (az >= a0) & (az <= a1); top[q] = np.maximum(top[q], e)
    over(-180, -152, 11); over(-170, -141, 17); over(-143, -108, 14); over(-113, -90, 18.5); over(-99.5, -93, 32); over(-96, -50, 15); over(-52, -36, 12.5); over(-40, -26, 8.5); over(-30, -8, 4.2); over(151, 161, 13); over(160, 180, 11.5); over(138, 180, 3.5); over(-180, 180, .9)
    hole = el[:, None] < top[None]
    # lend the cloud bank over the open sea, mirrored about its edge, softened a little
    d = np.where(az > 137, az - 137, np.where(az < -8, az + 360 - 137, 0)); tri = np.abs((d + 50) % 100 - 50); other = np.where(d > 0, 137 - tri, az)
    xs = ((other / 360 + .5) * W).astype(int) % W; src = L[:, xs]; flat = cv2.GaussianBlur(src, (0, 0), 40, sigmaY=9); src = flat * .45 + src * .55
    src[el < .9] = src[np.argmax(el < .9) - 1]; L = fill(L, hole, src)
    # the joins get a light blur so no edge of the old skyline is left
    soft = cv2.GaussianBlur(L, (0, 0), 5); e = cv2.GaussianBlur((hole & ~cv2.erode(hole.astype(np.uint8), np.ones((15, 15))).astype(bool)).astype(np.float32), (0, 0), 4)[..., None]; L = L * (1 - e) + soft * e
else:
    n = row(.6); L[n:] = L[n - 1]
sky = np.exp(L) * SET['gain']; sky = np.roll(sky, int(round((SET['to'] - SET['sun']) / 360 * W)), 1)
# picture x 2^(k*K): k is smooth, the picture never clips
lum = sky.max(-1); small = cv2.resize(cv2.dilate(lum, np.ones((17, 17))), (128, 33), interpolation=cv2.INTER_AREA); k = np.clip(np.log2(np.maximum(cv2.GaussianBlur(small, (0, 0), 1.0, borderType=cv2.BORDER_REPLICATE) * 1.18, .25)) / K, 0, 1); k8 = np.round(k * 255).astype(np.uint8); cv2.imwrite(f'{out}/{name}-k.png', k8)
up = cv2.resize(k8.astype(np.float32) / 255, (W, rows), interpolation=cv2.INTER_LINEAR); lin = np.clip(sky / np.exp2(up * K)[..., None], 0, 1); s = np.where(lin <= .0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - .055)
from PIL import Image
Image.fromarray((s * 255 + np.random.default_rng(1).random(s.shape)).clip(0, 255).astype(np.uint8)).save(f'{out}/{name}.webp', quality=94, method=6)
# soft light: nine numbers per colour, with the ground as a dim warm floor
Y, X = np.meshgrid((np.arange(rows) + .5) / H * np.pi, ((np.arange(W) + .5) / W - .5) * 2 * np.pi, indexing='ij'); d = np.stack([np.sin(Y) * np.sin(X), np.cos(Y), -np.sin(Y) * np.cos(X)], -1); dw = np.sin(Y) * (np.pi / H) * (2 * np.pi / W); up_ = d[..., 1] > 0; cap = np.minimum(sky, 14.)
E = (cap * (np.maximum(d[..., 1], 0) * dw)[..., None]).sum((0, 1)) / np.pi; floor = E * np.array([.13, .12, .115])
th, ph = np.meshgrid((np.arange(64) + .5) / 64 * np.pi / 2 + np.pi / 2, (np.arange(128) + .5) / 128 * 2 * np.pi, indexing='ij'); g = np.stack([np.sin(th) * np.sin(ph), np.cos(th), -np.sin(th) * np.cos(ph)], -1); gw = np.sin(th) * (np.pi / 128) * (2 * np.pi / 128)
D = np.concatenate([d[up_], g.reshape(-1, 3)]); Lw = np.concatenate([cap[up_] * dw[up_][:, None], floor * gw.ravel()[:, None]]); x, y, z = D.T
B = np.stack([np.full(len(D), .282095), .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)], 1); A = np.array([np.pi] + [2.094395] * 3 + [.785398] * 5); sh = (B.T @ Lw) * A[:, None] / np.pi
json.dump(dict(sh=np.round(sh, 4).tolist(), low=LOW, k=K, floor=np.round(floor, 4).tolist(), up=np.round(E, 4).tolist()), open(f'{out}/{name}.json', 'w'))
print(name, sky.shape, 'max', round(float(sky.max()), 1), 'up light', E.round(3), 'KB', os.path.getsize(f'{out}/{name}.webp') // 1024, os.path.getsize(f'{out}/{name}-k.png'), round(time.time() - T0, 1), 's')
v = sky * .9; v = v / (1 + v); cv2.imwrite(f'{WORK}/pano_{name}.png', cv2.cvtColor((v ** (1 / 2.2) * 255).astype(np.uint8), cv2.COLOR_RGB2BGR))
