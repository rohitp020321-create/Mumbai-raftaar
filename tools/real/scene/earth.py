"""Ground photos for every road, one small picture each, so a road loads only those it needs: python -I earth.py out_folder
   All are public domain (Poly Haven and ambientCG, CC0). Each comes out 512 x 512, even in brightness from edge to edge so it does not show as tiles, and repeats without a seam. earth.json: average colour, size on the ground in metres."""
import sys, json, os, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); WORK = os.path.abspath(os.environ.get('WORK') or os.path.join(HERE, '..', 'work')); SRC = WORK + '/pictures/mavrodiev/package/Textures/'; out = sys.argv[1]
# name: file, metres across, how much to even out, contrast
ALL = dict(
    grass=('PolyHaven/leafy_grass', 2.6, .85, 1.0), turf=('PolyHaven/forrest_ground_01', 3.0, .85, 1.0), redmud=('PolyHaven/brown_mud_leaves_01', 3.2, .6, 1.0), stony=('PolyHaven/rocky_trail', 2.6, .85, 1.0), dust=('PolyHaven/coast_sand_01', 3.0, .8, 1.0),
    rock=('PolyHaven/rock_face_03', 5.5, .55, 1.0), moss=('PolyHaven/mossy_rock', 4.5, .6, 1.0), cliff=('ambientCG/Rock020', 5.0, .6, 1.0), cement=('PolyHaven/plaster_grey_04', 3.4, .5, 1.15), paving=('PolyHaven/concrete_pavement_02', 2.4, .6, 1.0), blocks=('ambientCG/PavingStones038', 2.2, .6, 1.0), flags=('PolyHaven/large_floor_tiles_02', 2.4, .6, 1.0), panel=('ambientCG/Concrete008', 6.0, .7, 1.0), tar=('PolyHaven/clean_asphalt', 2.2, .8, 1.3))
def find(p):
    d, n = os.path.split(SRC + p); c = [f for r, _, fs in os.walk(d) for f in (os.path.join(r, q) for q in fs) if n.lower() in f.lower() and ('diff' in f.lower() or 'color' in f.lower()) and f.lower().endswith(('.jpg', '.png'))]; return sorted(c, key=len)[0]
info = {}; S = 512; sheet = []
for name, (p, metres, even, con) in ALL.items():
    a = cv2.imread(find(p)).astype(np.float32) / 255; a = a[:min(a.shape[:2]), :min(a.shape[:2])]; a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); a = cv2.resize(a, (S, S), interpolation=cv2.INTER_AREA); m = a.mean((0, 1)); w = np.concatenate([np.concatenate([a] * 3, 1)] * 3, 0); low = cv2.GaussianBlur(w, (0, 0), S / 7)[S:2 * S, S:2 * S]; a = a * (1 - even + even * m / np.maximum(low, 1e-3)); a = m * (np.maximum(a, 1e-4) / m) ** con; a *= m / a.mean((0, 1))
    b = np.clip(np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 0) ** (1 / 2.4) - .055), 0, 1); u = (b * 255 + .5).astype(np.uint8); cv2.imwrite(f'{out}/g-{name}.webp', u, [cv2.IMWRITE_WEBP_QUALITY, 72]); info[name] = dict(mean=[round(float(x), 4) for x in m[::-1]], size=metres); print(name, 'KB', os.path.getsize(f'{out}/g-{name}.webp') // 1024, 'mean', info[name]['mean']); sheet.append(cv2.resize(np.tile(u, (2, 2, 1)), (480, 480)))
json.dump(info, open(f'{out}/earth.json', 'w'))
while len(sheet) % 5: sheet.append(sheet[0] * 0)
cv2.imwrite(f'{WORK}/earth.png', np.vstack([np.hstack(sheet[i:i + 5]) for i in range(0, len(sheet), 5)]))
