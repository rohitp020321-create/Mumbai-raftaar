/* The newer roads: Bandra to Juhu, the Coastal Road, NH 48, the Konkan highway, Lonavala Ghat and Atal Setu.
   These functions become part of World (world.js), which holds the shared pieces they are built from. */
import * as THREE from '../vendor/three.js';
import { mixc } from './geo.js';
import { PRE, STEP } from './track.js';
import { signs } from './art.js';

export const SKIES = {
  bandra: {
    sky: { seed: 51, sky: [[0, '#3a3f86'], [0.4, '#8a5f9e'], [0.72, '#ef8f7c'], [1, '#ffc27a']], haze: '#ffb07a',
      sun: { az: -72, el: 6, spread: 520, glow: 'rgba(255,190,110,.95)', r: 30, disc: '#fff0c0' }, clouds: { n: 26, spread: 380, light: '#ffc9a8', dark: '#a05f8c', alpha: 0.8 },
      skyline: [{ from: 0, to: 175, h: 70, color: '#8d5f7c', seed: 33, lights: '#ffd59a' }] },
    fog: ['#e79a80', 100, 720], hemi: ['#b9a6d8', '#8a5f58', 1.65], sun: ['#ffb070', 2.5, [-0.85, 0.42, -0.35]], night: 0.45,
    sea: { deep: '#4a4a78', hor: '#ffae86', sun: '#ffd9a0' }, ground: '#7d7464', lamps: '#ffcf8a',
  },
  coastal: {
    sky: { seed: 62, sky: [[0, '#1f6fc4'], [0.5, '#69b0e2'], [0.85, '#cfe8f0'], [1, '#f2efdf']], haze: '#eaf0ea',
      sun: { az: 48, el: 26, spread: 420, glow: 'rgba(255,248,215,.95)', r: 20, disc: '#ffffff' }, clouds: { n: 30, spread: 420, light: '#ffffff', dark: '#b7cfe0', alpha: 0.92 },
      skyline: [{ from: 5, to: 178, h: 110, color: '#9fb9c8', seed: 71 }, { from: -40, to: 4, h: 50, color: '#b3cbd6', seed: 72 }] },
    fog: ['#dbe9ec', 170, 1050], hemi: ['#d5e9f8', '#8a9a8c', 1.6], sun: ['#fff0d0', 2.8, [0.62, 0.72, -0.4]], night: 0,
    sea: { deep: '#156f8f', hor: '#c9e4e6', sun: '#fffbe6' }, ground: '#7f9a5c', lamps: '#fff3d6',
  },
  nh48: {
    sky: { seed: 77, sky: [[0, '#4d8fc9'], [0.5, '#9cc3d6'], [0.82, '#efe0ba'], [1, '#f4cf95']], haze: '#f0d3a0',
      sun: { az: -62, el: 24, spread: 460, glow: 'rgba(255,240,195,.95)', r: 24, disc: '#fffdf0' }, clouds: { n: 12, spread: 330, light: '#fffaf0', dark: '#d9bf9c', alpha: 0.7 },
      skyline: [{ from: 0, to: 178, h: 105, color: '#b9a888', kind: 'hills', seed: 19 }, { from: -170, to: -10, h: 30, color: '#cbb694', kind: 'hills', towers: 1, seed: 4 }] },
    fog: ['#ecd2a4', 130, 800], hemi: ['#dfe8ee', '#a88a5c', 1.5], sun: ['#ffe2ac', 2.9, [-0.72, 0.66, -0.35]], night: 0.04,
    ground: '#a69559', lamps: '#ffe3ae',
  },
  konkan: {
    sky: { seed: 88, sky: [[0, '#2f80c2'], [0.5, '#86bfdc'], [0.86, '#dcebe2'], [1, '#eef3dc']], haze: '#e4eedd',
      sun: { az: -52, el: 34, spread: 380, glow: 'rgba(255,255,230,.9)', r: 18, disc: '#ffffff' }, clouds: { n: 46, spread: 470, light: '#ffffff', dark: '#8fa9b8', alpha: 0.94 },
      skyline: [{ from: -178, to: 20, h: 110, color: '#7fa894', kind: 'hills', seed: 27 }, { from: -10, to: 178, h: 150, color: '#8fb3a6', kind: 'hills', seed: 28 }] },
    fog: ['#cfe2d6', 130, 860], hemi: ['#e2f0f4', '#6f8a4a', 1.75], sun: ['#fff3d2', 2.7, [-0.6, 0.85, -0.35]], night: 0,
    ground: '#6fae3c', lamps: '#fff1cc',
  },
  ghat: {
    sky: { seed: 93, sky: [[0, '#7d93a0'], [0.5, '#a9bbc0'], [1, '#dbe4e2']], haze: '#d6e0de',
      sun: { az: 30, el: 44, spread: 420, glow: 'rgba(255,255,245,.5)', r: 0, disc: '#fff' }, clouds: { n: 54, spread: 560, light: '#eef3f2', dark: '#a3b4b8', alpha: 0.7 },
      skyline: [{ from: -178, to: 178, h: 150, color: '#a8bcb6', kind: 'hills', seed: 37 }, { from: -90, to: 120, h: 95, color: '#93aca3', kind: 'hills', seed: 38 }] },
    fog: ['#c6d3d1', 35, 420], hemi: ['#e3edf0', '#56704a', 2.0], sun: ['#f4f6ea', 1.5, [0.4, 1, -0.3]], night: 0.35,
    ground: '#4f8338', lamps: '#ffe6b0', rain: true,
  },
  atal: {
    sky: { seed: 99, stars: true, sky: [[0, '#0b1338'], [0.45, '#223a78'], [0.75, '#6a5f9c'], [0.92, '#d97f86'], [1, '#ffb080']], haze: '#e2918a',
      sun: { az: -128, el: 1, spread: 460, glow: 'rgba(255,170,130,.7)', r: 0, disc: '#fff' }, clouds: { n: 20, spread: 300, light: '#d98a98', dark: '#4f4a84', alpha: 0.65 },
      skyline: [{ from: -178, to: -60, h: 90, color: '#2b2c56', lights: '#ffd08a', seed: 52 }, { from: 20, to: 120, h: 60, color: '#33335e', kind: 'hills', lights: '#ffc97a', towers: 0.8, seed: 53 }] },
    fog: ['#7a6488', 150, 1250], hemi: ['#8f97d8', '#5a4a60', 1.7], sun: ['#ffb9a0', 1.3, [-0.6, 0.45, 0.66]], night: 0.85,
    sea: { deep: '#16234f', hor: '#b07890', sun: '#ffb995' }, ground: '#4a5046', lamps: '#dfeaff',
  },
};

const LEAF = ['#4f8a3a', '#3f7a37', '#6a9a40', '#2f6b3a'], WALLS = ['#f0e2cc', '#e7c9ad', '#dfe3da', '#f2e6b8', '#d6c2b0', '#e9dcd6', '#c9d6d8', '#eec7a8'];
const BRIGHT = ['#5fa3b5', '#d98c6a', '#e9c46a', '#8fb996', '#c9b6a0', '#b0606a'], PICK = ['#d9252a', '#f6b90f', '#1666c5', '#12924f', '#f28a1a', '#e0408a'];

export const ROADS = {
  /* ---------- pieces ---------- */
  one(list) { return list[(this.r() * list.length) | 0]; },
  out(side, d) { return side < 0 ? this.L - d : this.R + d; },
  /* On the inside of a bend, ground far from the road would fold over itself: pull it in. */
  tuck(s, side, x) {
    if (x < 30) return x; const c = this.folds ||= new Map(), key = Math.round(s / 5) * side * 2 + (side > 0 ? 1 : 0); let m = c.get(key);
    if (m === undefined) { let k = 0; for (let d = -90; d <= 90; d += 15) { const a = this.track.at(s + d - 6, {}).h, b = this.track.at(s + d + 6, {}).h; k = Math.max(k, side * (b - a) / 12 * (1 - Math.abs(d) / 180)); } m = 0.8 / Math.max(k, 0.0005) - (side < 0 ? -this.L : this.R); c.set(key, m); }
    const a = Math.max(24, m * 0.5), b = Math.max(12, m * 0.5); return x <= a ? x : a + b * (1 - Math.exp(-(x - a) / b));
  },
  /* A slope beside the road. N: distances out from the edge, high(s, i): height above the road at each. */
  slope(side, N, high, cols, { step = 15, s0 = -PRE, s1 = this.end - step, skip = () => false, trees = 0, size = [6, 5], tint = '#8a7a4a', from = 1, back = 0, gap = null } = {}) {
    const T = this.track, r = this.r, H = (s, i) => high(s, i) * this.tuck(s, side, N[i]) / N[i], P = (s, i) => { const p = T.pos(s, this.out(side, this.tuck(s, side, N[i])), H(s, i)); return [p.x, p.y, p.z]; }; /* ground pulled in on a bend gets lower too, so it never turns into a wall */
    for (let q = s0; q < s1; q += step) { let s = q, e = q + step; if (gap) { if (s >= gap[0] && e <= gap[1]) continue; if (s < gap[0]) e = Math.min(e, gap[0]); else s = Math.max(s, Math.min(e, gap[1])); } const g = this.block(s).solid; for (let i = 0; i < N.length - 1; i++) { g.base.identity(); const c = cols[Math.min(cols.length - 1, Math.floor(i * cols.length / (N.length - 1)))]; g.quad(P(s, i), P(s, i + 1), P(e, i + 1), P(e, i), mixc(c, tint, r() * 0.2)); }
      if (back) { const B = q => { const p = T.pos(q, this.out(side, this.tuck(q, side, back)), -1); return [p.x, p.y, p.z]; }, n = N.length - 1; g.quad(P(s, n), B(s), B(e), P(e, n), mixc(cols[cols.length - 1], tint, r() * 0.2)); } /* the far side of the hill, seen across a bend */ }
    if (trees) this.every(trees, s => {
      if (skip(s)) return; const i = Math.min(N.length - 2, from + ((r() * (N.length - 1 - from)) | 0)), u = r(), b = this.block(s), p = T.pos(s, this.out(side, this.tuck(s, side, N[i] + (N[i + 1] - N[i]) * u)));
      b.solid.at({ x: p.x, y: p.y + H(s, i) + (H(s, i + 1) - H(s, i)) * u - 0.5, z: p.z }, r() * 6); this.plainTrees = N[i] > 26; this.tree(b.solid, size[0] + r() * size[1]); this.plainTrees = false;
    }, s0 + 10, s1);
  },
  /* Flat cells of ground: paddy, salt pans. paint(r) gives [colour, shine]. */
  cells(side, x0, x1, wide, deep, y, pick, skip = () => false, bund = '#5d7a34') {
    const T = this.track, P = (s, x, h = 0) => { const p = T.pos(s, this.out(side, this.tuck(s, side, x)), y + h); return [p.x, p.y, p.z]; };
    for (let s = -PRE; s < this.end - deep; s += deep) { if (skip(s) || skip(s + deep)) continue; for (let x = x0; x < x1; x += wide) {
      const g = this.block(s).solid, [c, shine] = pick(this.r), m = Math.min(x + wide, x1); g.base.identity(); g.shine = shine; g.quad(P(s, x), P(s, m), P(s + deep, m), P(s + deep, x), c); g.shine = 0;
      if (x < 60) { g.quad(P(s, x, 0.02), P(s, m, 0.02), P(s + 0.9, m, 0.24), P(s + 0.9, x, 0.24), bund); g.quad(P(s, x, 0.02), P(s + deep, x, 0.02), P(s + deep, x + 0.8, 0.24), P(s, x + 0.8, 0.24), bund); }
    } }
  },
  shops(b, x, side, d, y = 0) {
    const S = signs().shops, g = b.solid, ry = side < 0 ? Math.PI / 2 : -Math.PI / 2, k = -side, lit = this.env.night > 0.3 ? 0.9 : 0.25;
    for (let z = -d / 2 + 2; z < d / 2 - 1.4; z += 4) {
      const c = this.one(PICK); g.box(x + k * 0.05, y + 1.5, z, 0.1, 2.6, 3.3, lit > 0.5 ? '#ffdf9e' : '#5b5248', { glow: lit > 0.5 ? 0.75 : 0.05 });
      for (const q of [-1.2, -0.4, 0.5, 1.2]) g.box(x + k * 0.16, y + 0.6 + this.r() * 0.9, z + q, 0.2, 0.9, 0.55, this.one(PICK), { glow: 0.12 }); g.box(x + k * 0.3, y + 0.45, z, 0.5, 0.9, 1.6, '#7b5a3c');
      b.sign.sign(x + k * 0.5, y + 3.25, z, 3.7, 0.8, this.one(S), lit, ry); g.box(x + k * 0.85, y + 2.72, z, 1.6, 0.06, 3.7, c, { rz: k * -0.22 });
    }
  },
  /* A block of flats with balconies towards the road and shops below. */
  flats(side, s, d, back, h, o = {}) {
    const w = o.w || 14, x = this.out(side, back + w / 2), b = this.put(s + d / 2, x, o.y || 0), t = o.tint || this.one(WALLS), f = -side * (w / 2), g = b.solid;
    this.slab(b, o.style || 0, w, d, h, t); const trim = mixc(t, '#fff', 0.4), n = Math.min(8, Math.floor((h - 5) / 3.2));
    if (!o.style) for (let i = 0; i < n; i++) { const y = 4.4 + i * 3.2; g.box(f - side * 0.55, y, d * 0.24, 1.1, 0.16, d * 0.3, trim); g.box(f - side * 1.06, y + 0.5, d * 0.24, 0.07, 0.9, d * 0.3, mixc(t, '#000', 0.28)); g.box(f - side * 0.55, y, -d * 0.24, 1.1, 0.16, d * 0.3, trim); g.box(f - side * 1.06, y + 0.5, -d * 0.24, 0.07, 0.9, d * 0.3, mixc(t, '#000', 0.28)); }
    if (o.shops !== false) { g.block(f - side * 0.2, 0, 0, 0.9, 4, d, mixc(t, '#000', 0.3)); this.shops(b, f - side * 0.65, side, d); } return b;
  },
  /* Tiled-roof village house with a verandah. */
  house(s, x, side, c = this.one(['#e9dcc4', '#8fb7c4', '#e7b98a', '#f0e6d2', '#9cc08a', '#d98c6a'])) {
    const r = this.r, w = 7 + r() * 3, d = 8 + r() * 5, b = this.put(s, x, -0.3, (r() - 0.5) * 0.5), g = b.solid, k = -side;
    g.block(0, 0, 0, w + 1.6, 0.6, d + 1, '#9c6a4a'); g.block(0, 0.6, 0, w, 3, d, c, { shade: 0.2 }); const back = g.push(g.m(0, 0, 0, 1, 1, 1, { ry: Math.PI / 2 })); g.gable(0, 3.5, 0, d + 1.8, 2.6, w + 2.4, '#a8492c', c); back();
    g.box(k * (w / 2 + 0.9), 3.0, 0, 2.2, 0.12, d + 1, '#96412a', { rz: k * -0.28 }); for (const z of [-d / 2, 0, d / 2]) g.block(k * (w / 2 + 1.6), 0.4, z, 0.16, 2.4, 0.16, '#6b4a30');
    g.box(k * (w / 2 + 0.03), 1.7, 0, 0.06, 2.1, 1.1, '#3a5a6a'); for (const z of [-d * 0.3, d * 0.3]) g.box(k * (w / 2 + 0.03), 2.0, z, 0.06, 1, 1, '#3a2c22');
    if (r() < 0.5) { g.block(k * (w / 2 + 4), 0, d * 0.2, 0.9, 0.9, 0.9, '#c96a3a'); g.ball(k * (w / 2 + 4), 1.3, d * 0.2, 0.7, 0.7, 0.7, '#3f8a3a', { d: 0 }); }
  },
  hut(s, x, side) {
    const r = this.r, d = 5 + r() * 3, h = 3 + ((r() * 2) | 0) * 2.7, g = this.put(s, x).solid, t = this.one(BRIGHT);
    g.block(0, 0, 0, 6, h, d, t, { shade: 0.2 }); for (let y = 0.6; y < h - 1; y += 2.7) { g.box(-side * 3.02, y + 0.9, -d * 0.22, 0.08, 1.9, 0.9, '#3a4550'); g.box(-side * 3.02, y + 1.2, d * 0.2, 0.08, 1, 1.3, '#ffd58a', { glow: this.env.night > 0.3 ? 0.7 : 0.1 }); } g.box(-side * 0.4, h + 0.22, 0, 7.2, 0.14, d + 0.4, r() < 0.5 ? '#2f7fd0' : '#8a8f94', { rz: side * -0.1 }); return d + 0.5;
  },
  scooter(s, x, turn = 0) {
    const g = this.put(s, x, 0.2, turn).solid, c = this.one(PICK); g.shine = 0.6; g.box(0, 0.48, 0.28, 0.28, 0.34, 0.72, c); g.box(0, 0.82, 0.22, 0.26, 0.1, 0.66, '#1d1e22'); g.box(0, 0.55, -0.42, 0.34, 0.62, 0.1, c, { rx: 0.25 }); g.box(0, 0.26, -0.12, 0.26, 0.06, 0.5, '#2a2c31'); g.tube([0, 0.3, -0.6], [0, 1.0, -0.42], 0.06, 0.06, '#2a2c31', { n: 4 }); g.box(0, 1.02, -0.42, 0.62, 0.05, 0.05, '#2a2c31'); g.ball(0, 0.94, -0.5, 0.18, 0.16, 0.12, '#f2f0ea', { d: 0 }); g.shine = 0;
    for (const z of [-0.62, 0.55]) g.cyl(0, 0.18, z, 0.44, 0.1, '#17181b', { n: 6, rz: Math.PI / 2 });
  },
  lorry(s, x, turn) {
    const b = this.put(s, x, 0, turn), g = b.solid, c = this.one(['#e07b22', '#c23a2b', '#2466a8', '#2c7d5b']); g.shine = 0.3; g.block(0, 0.6, -3.2, 2.3, 2.1, 1.8, c); g.box(0, 2.1, -4.12, 1.9, 0.7, 0.05, '#22303a'); g.block(0, 0.9, 0.9, 2.4, 2.1, 5.9, mixc(c, '#fff', 0.15)); g.box(0, 1.9, 0.9, 2.44, 0.14, 5.9, '#f7f3ea'); g.shine = 0;
    for (const k of [-1, 1]) for (const z of [-3, 1.6, 2.7]) g.cyl(k * 1.02, 0.33, z, 0.95, 0.3, '#17181b', { n: 10, rz: Math.PI / 2 }); b.sign.sign(0, 2.4, 3.88, 1.9, 0.44, signs().horn, 0.1);
  },
  /* Electricity poles with sagging wires. */
  wires(x, gap = 42, h = 8.6, skip = () => false, tall = false) {
    const T = this.track, arms = tall ? [-4.4, 4.4, 0] : [-0.8, 0, 0.8];
    this.every(gap, s => {
      if (skip(s)) return; const g = this.put(s, x, -0.3).solid, c = tall ? '#8f979d' : '#8b8578';
      if (tall) { for (const [a, b] of [[-2, -2], [2, -2], [2, 2], [-2, 2]]) g.tube([a, 0, b], [a * 0.18, h + 3, b * 0.18], 0.24, 0.16, c, { n: 3 }); for (let y = 2; y < h; y += 3.4) { const k = 2 - y / (h + 3) * 1.64; for (const q of [-1, 1]) { g.tube([-k, y, q * k], [k * 0.8, y + 3.2, q * k * 0.8], 0.1, 0.1, c, { n: 3 }); g.tube([q * k, y, -k], [q * k * 0.8, y + 3.2, k * 0.8], 0.1, 0.1, c, { n: 3 }); } } g.box(0, h, 0, 9.4, 0.3, 0.4, c); g.box(0, h - 4, 0, 7, 0.3, 0.4, c); }
      else { g.tube([0, 0, 0], [0, h + 0.5, 0], 0.26, 0.18, c, { n: 5 }); g.box(0, h, 0, 2, 0.12, 0.12, c); for (const a of arms) g.cyl(a, h + 0.05, 0, 0.1, 0.2, '#e9e7e1', { n: 5 }); }
      if (s + gap > this.end || skip(s + gap)) return; const w = this.block(s).solid; w.base.identity();
      for (const a of arms) { const at = u => { const p = T.pos(s + gap * u, x + a, -0.3 + h + (tall && !a ? 3 : 0.2) - Math.sin(u * Math.PI) * (tall ? 2.6 : 0.8)); return [p.x, p.y, p.z]; }; for (let i = 0; i < 4; i++) w.tube(at(i / 4), at((i + 1) / 4), 0.045, 0.045, '#33363b', { n: 3 }); }
    });
  },
  guard(side, s0 = -PRE, s1 = this.end) { /* steel crash rail */
    const x = this.out(side, 0.35); this.strip(s0, s1, [[x, 0.88, '#d9dde0'], [x + 0.06 * side, 0.68, '#a3abb1'], [x, 0.48, '#d9dde0'], [x, 0.38, null]]); this.every(5, s => { this.put(s, x + side * 0.12, 0).solid.block(0, 0, 0, 0.1, 0.8, 0.12, '#8f979d'); }, s0 + 2, s1);
  },
  parapet(side, s0, s1, c = '#d3d3cb') { const x = this.out(side, 0), k = side; this.strip(s0, s1, [[x, 0, c], [x + k * 0.2, 0.95, c], [x + k * 0.55, 0.95, '#9fa39c'], [x + k * 0.6, -1.6, null]]); },
  barrier() { const a = this.HW, b = a + 1.8, c = '#d9dcd8', d = '#a9b0b0'; this.strip(-PRE, this.end, [[a, 0, c], [a + 0.3, 0.85, c], [a + 0.6, 0.85, d], [a + 0.6, 0, d], [b - 0.6, 0, d], [b - 0.6, 0.85, c], [b - 0.3, 0.85, c], [b, 0]]); },
  /* Twin tubes, one for each side of the road, under a hill. */
  tunnel(s0, s1, hill, { rock = ['#5d8f3f', '#4c8038'], face = '#b9ad97', wide = 62 } = {}) {
    const { MX, L, R, r } = this, a = L - 1.1, b = MX - 0.2, mid = (a + b) / 2, half = (b - a) / 2, N = 10, T = this.track, top = 4.4, rise = 3.2;
    (this.tunnels ||= []).push([s0, s1]);
    for (const flip of [0, 1]) {
      const X = x => (flip ? 2 * MX - x : x), arc = Array.from({ length: N + 1 }, (_, i) => { const t = Math.PI * (1 - i / N); return [X(mid + Math.cos(t) * half), top + Math.sin(t) * rise, i % 2 ? '#787d80' : '#82878a']; });
      this.strip(s0, s1, [[X(a), 0, '#4f5458'], [X(a), 1.1, '#e2e6e2'], [X(a), 3.4, '#2f7f8c'], [X(a), 3.7, '#c9cfcc'], ...arc, [X(b), 3.7, '#2f7f8c'], [X(b), 3.4, '#e2e6e2'], [X(b), 1.1, '#4f5458'], [X(b), 0, null]], { glow: 0.16 });
      this.strip(s0, s1, [[X(L), 0, '#d9d5c6'], [X(L), 0.17, '#8b9094'], [X(a), 0.17, null]], { glow: 0.08 }); /* walkway along the wall */
      for (const k of [3, 7]) { const p = arc[k]; this.every(9, s => { const g = this.put(s, 0).solid; g.box(p[0], p[1] - 0.14, 0, 0.5, 0.1, 4.6, '#fff1cf', { glow: 2.2, rz: (k < 5 ? 0.6 : -0.6) * (flip ? -1 : 1) }); }, s0 + 4, s1 - 2); }
      this.every(18, s => { const g = this.put(s, 0).solid; g.box(X(a + 0.06), 2.2, 0, 0.06, 0.6, 0.9, '#3aff8a', { glow: 0.9 }); }, s0 + 30, s1 - 10);
    }
    const cover = x => { const d = Math.abs(x - MX) - (R - MX) - 4; return d < 0 ? 1 : Math.max(0, 1 - d / wide); }, lift = s => Math.pow(Math.max(0, Math.sin(Math.PI * (s - s0) / (s1 - s0))), 0.6);
    const high = (s, x) => { const c = cover(x); return -4 + c * (14.5 + hill * lift(s) * (0.7 + 0.3 * Math.sin(x * 0.07 + s * 0.02))) + (c > 0 && c < 1 ? 1.2 * Math.sin(x * 0.4 + s * 0.11) : 0); };
    const xs = []; for (let x = L - 4 - wide; x <= R + 4 + wide + 0.1; x += (R - L + 8 + wide * 2) / 22) xs.push(x);
    for (let s = s0; s < s1 - 0.1; s += 15) { const g = this.block(s).solid, e = Math.min(s1, s + 15), P = (q, x) => { const p = T.pos(q, x, high(q, x)); return [p.x, p.y, p.z]; }; for (let i = 0; i < xs.length - 1; i++) { g.base.identity(); g.quad(P(s, xs[i]), P(s, xs[i + 1]), P(e, xs[i + 1]), P(e, xs[i]), mixc(rock[(i + (s / 15 | 0)) % rock.length], '#8a7a4a', r() * 0.18)); } }
    this.every(7, s => { const x = L - wide * 0.8 + r() * (R - L + wide * 1.6), b2 = this.put(s, x, high(s, x) - 0.5, r() * 6); this.tree(b2.solid, 5 + r() * 5); }, s0 + 6, s1 - 6);
    for (const s of [s0, s1]) { /* portal wall with two arched mouths */
      const g = this.put(s, 0).solid, mouths = [mid, 2 * MX - mid], cuts = mouths.flatMap(m => [m - half, m + half]); for (let x = L - 4 - wide; x < R + 4 + wide; x += 1.1) cuts.push(x); cuts.sort((p, q) => p - q);
      for (let i = 1; i < cuts.length; i++) { const x0 = cuts[i - 1], x1 = cuts[i], m = mouths.find(m => Math.abs((x0 + x1) / 2 - m) < half), low = x => m === undefined ? -4 : top + Math.sqrt(Math.max(0, 1 - ((x - m) / half) ** 2)) * rise; if (x1 - x0 < 0.01 || cover(x0) <= 0) continue; const y0 = low(x0), y1 = low(x1); g.quad([x0, y0, 0], [x1, y1, 0], [x1, Math.max(y1 + 0.3, high(s, x1) + 0.9), 0], [x0, Math.max(y0 + 0.3, high(s, x0) + 0.9), 0], mixc(face, '#000', 0.06 + r() * 0.05)); }
      for (const m of [mid, 2 * MX - mid]) for (let i = 0; i < 12; i++) { const A = t => [m + Math.cos(t) * (half + 0.1), top + Math.sin(t) * (rise + 0.1)], [x0, y0] = A(Math.PI * i / 12), [x1, y1] = A(Math.PI * (i + 1) / 12); g.tube([x0, y0, s === s0 ? 0.3 : -0.3], [x1, y1, s === s0 ? 0.3 : -0.3], 0.55, 0.55, i % 2 ? '#e9dfc8' : '#d8ccb0', { n: 5 }); }
    }
  },
  inTunnel(s, pad = 0) { return (this.tunnels || []).some(([a, b]) => s > a - pad && s < b + pad); },
  water(s0, s1, y, c = '#5f8f94') { /* a river under the road */
    const T = this.track, P = (s, x, h) => { const p = T.pos(s, x, 0), q = T.at((s0 + s1) / 2).y; return [p.x, q + h, p.z]; };
    for (let s = s0; s < s1; s += 10) { const g = this.block(s).solid; g.base.identity(); g.shine = 0.85; for (const [a, b] of [[this.L - 260, this.L - 60], [this.L - 60, this.L + 2], [this.R - 2, this.R + 60], [this.R + 60, this.R + 260]]) g.quad(P(s, a, y), P(s, b, y), P(s + 10, b, y), P(s + 10, a, y), c); g.shine = 0; }
    const G = (s, x, h) => { const p = T.pos(s, x, h); return [p.x, p.y, p.z]; }, D = [[0, -0.06], [4, -0.3], [7, -1], [60, -1], [260, -1]]; /* metres off the road, height of the land there */
    for (const s of [s0, s1]) for (const side of [-1, 1]) for (let i = 0; i < D.length - 1; i++) {
      const g = this.block(s).solid, k = s === s0 ? 9 : -9, e = s - k * 0.2, [[u, m], [v, n]] = [D[i], D[i + 1]], a = this.out(side, u), b = this.out(side, v); g.base.identity();
      g.quad(G(e, a, m), G(e, b, n), P(s + k, b, y - 0.1), P(s + k, a, y - 0.1), '#8a6a44'); if (i > 1) g.quad(G(s - k * 3.4, a, m), G(s - k * 3.4, b, n), G(e, b, n), G(e, a, m), '#6a9a42');
    }
    for (const k of [-1, 1]) this.parapet(k, s0 - 12, s1 + 12, '#e6e2d2');
  },
  /* A white stream down a slope: moving water, spray at the bottom. path: points from the top down. */
  cascade(path, w) {
    this.fallMat ||= (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); const sheet = g.createLinearGradient(0, 0, 64, 0); for (const [at, a] of [[0, 0], [0.2, 0.42], [0.5, 0.55], [0.8, 0.42], [1, 0]]) sheet.addColorStop(at, `rgba(214,230,236,${a})`); g.fillStyle = sheet; g.fillRect(0, 0, 64, 256);
      for (let i = 0; i < 190; i++) { const x = 5 + this.r() * 53, y = this.r() * 256, w = 0.6 + this.r() * 1.8, h = 50 + this.r() * 110, a = 0.35 + this.r() * 0.5; for (const q of [y, y - 256]) { const s = g.createLinearGradient(0, q, 0, q + h); s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(0.35, `rgba(255,255,255,${a})`); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(x, q, w, h); } } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshBasicMaterial({ map: t, color: '#f2f8fa', transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }); this.own.push(t, m); this.movers.push(q => { t.offset.y = q * 0.9 % 1; }); return m; })();
    const p = [], uv = [], ix = []; path.forEach(([x, y, z, rx, rz], i) => { const k = w * (0.35 + 0.65 * i / (path.length - 1)); p.push(x - rx * k, y, z - rz * k, x + rx * k, y, z + rz * k); uv.push(0, -i * 0.5, 1, -i * 0.5); if (i) { const a = i * 2; ix.push(a - 2, a - 1, a + 1, a - 2, a + 1, a); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, this.fallMat); m.renderOrder = 3; this.group.add(m); this.own.push(g);
    const e = path[path.length - 1]; for (let i = 0; i < 5; i++) this.halos.push([e[0] + (this.r() - 0.5) * w * 2, e[1] + 0.5 + this.r() * 2, e[2] + (this.r() - 0.5) * w * 2, 6 + this.r() * 5, '#8fa3a8']);
  },

  /* ---------- Bandra to Juhu ---------- */
  bandra() {
    const { r, L, R } = this, tile = ['#b59a86', '#c2a894'], e = L - 6, beach = 3180;
    this.median('#c9c0ae'); this.kerb(-1, 6, tile); this.kerb(1, 4.4, ['#a79a8a', '#b4a796']); this.land(1, R + 4.4, R + 320, this.env.ground);
    this.strip(-PRE, beach, [[e, 0.2, '#d8cbb6'], [e, 0.85, '#e6dac4'], [e - 0.7, 0.85, '#9c8e80'], [e - 0.7, -1.4, '#6b5f5c'], [e - 16, -2.9, '#5a5054'], [e - 30, -4.2, null]]);
    this.strip(beach, this.end, [[e, 0.2, '#e0c294'], [e - 34, -0.7, '#d2ad78'], [e - 62, -3.5, null]]);
    this.every(4.2, s => { const g = this.put(s, e - 3 - r() * 15, -2.9 + r() * 0.5, r() * 6).solid, k = 1 + r() * 2.2; g.ball(0, 0, 0, 2 * k, 0.9 * k, 1.6 * k, this.one(['#4f474b', '#5f5558', '#433c42']), { d: 0 }); }, -PRE, beach);
    this.every(26, s => this.lamp(s, L - 0.7, 1, 7.5)); this.every(26, s => this.lamp(s + 13, R + 0.7, -1, 7.5));
    this.every(5, s => { if (r() < 0.6) { const sit = r() < 0.5 && s < beach, g = this.put(s, sit ? e - 0.3 : L - 1.6 - r() * 3.6, sit ? 0.85 : 0.2, 1.4).solid; this.person(g, 0, 0, sit); if (r() < 0.45) this.person(g, 0.6, 0.1, sit); } if (r() < 0.4) this.person(this.put(s, R + 2 + r() * 1.8, 0.2).solid, 0, 0); });
    this.every(19, (s, i) => { if (i % 3) this.tree(this.put(s, R + 3.5, 0.2).solid, 5.5 + r() * 2.5, undefined, r() < 0.4 ? this.one(['#e8542a', '#e0408a', '#f2b431']) : null); else this.palmTree(this.put(s, L - 5, 0.2).solid, 7 + r() * 2.5, r() - 0.5); });
    this.every(2.1, (s, i) => { if (i % 30 < 6) this.scooter(s, R + 1.2, -1.2); }, 200, this.end - 300);
    /* seaside homes and cafes, then towers behind */
    this.row(1, 0, -PRE + 20, this.end, s => {
      if (s > 1880 && s < 2420) return this.hut(s + 3, R + 9, 1);
      if (r() < 0.3) { const d = 15, b = this.put(s + d / 2, R + 13), g = b.solid, c = this.one(['#f2f0ea', '#f0d9b0', '#e9c7b0', '#cfe0d6']); /* old bungalow with a garden wall */ g.block(0, 0, 0, 11, 6.4, d - 3, c, { shade: 0.15 }); const q = g.push(g.m(0, 0, 0, 1, 1, 1, { ry: Math.PI / 2 })); g.gable(0, 6.4, 0, d - 1.6, 3, 12.6, '#a04a34', c); q(); g.box(-6.4, 3.1, 0, 2, 0.2, d - 4, '#6f4a34'); for (const z of [-4, 0, 4]) { g.block(-7.2, 0, z, 0.22, 3.1, 0.22, '#f2f0ea'); g.box(-5.55, 1.7, z * 0.9, 0.08, 1.7, 1.2, '#ffd58a', { glow: 0.6 }); g.box(-5.55, 4.7, z * 0.9, 0.08, 1.4, 1.2, '#4b5a66'); } g.block(-8.5, 0, 0, 0.3, 1.2, d, '#d9d1c0'); this.tree(this.put(s + d - 1, R + 7).solid, 7, undefined, '#e0408a'); return d + 1; }
      const d = 14 + r() * 8; this.flats(1, s, d, 5.4, 15 + r() * 12); return d + 1.4;
    });
    this.row(1, 0, -PRE + 30, this.end, s => { const d = 20 + r() * 12; this.slab(this.put(s + d / 2, R + 44 + r() * 14), r() < 0.35 ? 2 : 0, 18, d, 36 + r() * 62, this.one(WALLS)); return d + 12 + r() * 20; });
    /* Khar Danda: fishing huts on the sea side, boats pulled up, fish drying on lines */
    this.strip(1890, 2410, [[L - 6, 0.1, '#a58e6c'], [L - 30, -0.6, '#9a835f'], [L - 44, -3.5, null]]); this.row(-1, 0, 1900, 2390, s => this.hut(s + 3, L - 12, -1)); for (let i = 0; i < 6; i++) { const g = this.put(1930 + i * 80, L - 25, -0.4, 1 + r()).solid; g.hull([[-4, 1.5, 0.3], [-2.6, 0, 1.4], [3.2, 0, 1.8], [4, 1.1, 2.2], [-2, 0.95, 2.1]], this.one(PICK)); } for (let i = 0; i < 9; i++) this.boat(1700 + i * 110, L - 70 - r() * 90);
    /* Juhu: food stalls, palms, kites, families on the sand */
    this.every(15, s => { this.stall(s, L - 9 - r() * 6, -1); this.palmTree(this.put(s + 7, L - 8 - r() * 9, 0).solid, 8 + r() * 3, r() - 0.5); const g = this.put(s + 5, L - 16 - r() * 22, -0.3).solid; this.person(g, 0, 0); this.person(g, 1, 0.5); if (r() < 0.35) { const k = this.one(PICK), x = -6 - r() * 10, y = 14 + r() * 12; g.tri([x, y, 0], [x - 0.9, y - 1.2, 0], [x + 0.9, y - 1.2, 0], k, 0.4); g.tri([x - 0.9, y - 1.2, 0], [x, y - 2.8, 0], [x + 0.9, y - 1.2, 0], k, 0.4); g.tube([x, y - 1, 0], [0, 1.2, 0], 0.02, 0.02, '#fff', { n: 3 }); } }, beach + 20, this.end - 60);
    for (const s of [620, 1560, 2600, 3300]) this.hoarding(s, R + 5.4, 1, 19); this.birds('#fff3ea', 12, 900, -40, 18); this.birds('#fff3ea', 10, 2900, -50, 16);
  },

  /* ---------- Coastal Road ---------- */
  coastal() {
    const { r, L, R } = this, t0 = 560, t1 = 1640, clear = s => this.inTunnel(s, 14), sea = (a, b) => {
      this.kerb(-1, 7, ['#c9bfae', '#d3cabb'], a, b); this.strip(a, b, [[L - 7, 0.2, '#e3dccb'], [L - 7, 1.0, '#efe9da'], [L - 7.6, 1.0, '#a9a294'], [L - 7.6, -1, '#7a756e'], [L - 18, -4.2, null]]);
      this.kerb(1, 2, '#c9c4b6', a, b); this.strip(a, b, [[R + 2, 0.1, '#7fae4c'], [R + 24, 0.2, '#74a346'], [R + 320, 0, null]], { step: 15 });
      this.every(4, s => { const g = this.put(s, L - 9 - r() * 6, -2.4 - r() * 1.2, r() * 6).solid, k = 0.8 + r(); g.ball(0, 0, 0, 1.8 * k, 1.1 * k, 1.6 * k, this.one(['#8d8780', '#7a756e', '#9c958c']), { d: 0 }); }, a, b);
      this.every(5, s => { if (r() < 0.45) this.person(this.put(s, L - 1.4 - r() * 5, 0.2).solid, 0, 0); }, a + 5, b); this.every(16, s => { this.palmTree(this.put(s, L - 5.6, 0.2).solid, 7 + r() * 2, r() - 0.5); this.tree(this.put(s + 6, R + 6 + r() * 14).solid, 5 + r() * 4, undefined, r() < 0.5 ? this.one(['#f2b431', '#e0408a', '#e8542a']) : null); }, a + 8, b);
      this.every(36, s => this.lamp(s, this.MX, 1, 10, 2, 0.5), a + 10, b);
    };
    this.barrier(); sea(-PRE, t0); sea(t1, this.end); this.tunnel(t0, t1, 30, { face: '#d8d0bf' });
    /* Malabar Hill: old money on top of the tunnel */
    this.row(1, 0, t0 + 60, t1 - 90, s => { const d = 18 + r() * 8; this.slab(this.put(s + d / 2, this.MX + (r() - 0.5) * 50, 24), r() < 0.5 ? 2 : 0, 16, d, 30 + r() * 60, this.one(WALLS)); return d + 26 + r() * 30; });
    for (const back of [34, 76]) for (const [a, b] of [[-PRE + 20, t0 - 20], [t1 + 20, this.end]]) this.row(1, 0, a, b, s => { const d = 22 + r() * 12, gl = r() < 0.45; this.slab(this.put(s + d / 2, R + back + r() * 12), gl ? 2 : 0, 20, d, 50 + r() * 110, gl ? '#d6e6ee' : this.one(WALLS)); return d + 12 + r() * 22; });
    /* the dargah on its islet, joined to the shore by a causeway */
    { const b = this.put(2860, L - 120, -3.4), g = b.solid, w = '#f7f5ef', s = '#e6e2d6'; g.cyl(0, -1, 0, 62, 2.6, '#8d8678', { n: 14, top: 0.9 }); g.block(0, 1.6, 0, 40, 1, 34, s); g.block(0, 2.6, 0, 18, 7, 18, w); g.cyl(0, 9.6, 0, 10, 2.4, s, { n: 14 }); g.shine = 0.3; g.dome(0, 12, 0, 10.6, 7.6, w, { n: 16 }); g.shine = 0; g.tube([0, 19, 0], [0, 22, 0], 0.3, 0.05, '#c9a13a'); for (const x of [-8.5, 8.5]) for (const z of [-8.5, 8.5]) { g.cyl(x, 9.6, z, 2, 1.4, s, { n: 8 }); g.dome(x, 11, z, 2.3, 1.8, w, { n: 8 }); } g.cyl(15, 2.6, -11, 3, 24, w, { n: 10, top: 0.8 }); g.cyl(15, 17, -11, 4, 0.8, s, { n: 10 }); g.dome(15, 26.6, -11, 2.8, 2.6, w, { n: 10 }); for (let z = -6; z <= 6; z += 4) g.box(9.06, 5, z, 0.1, 4, 2, '#8fa9a4'); g.block(-13, 2.6, 8, 10, 4, 12, '#eef0e6'); g.box(66, 1.2, 0, 76, 0.9, 5, '#a49c8c'); for (let i = 0; i < 24; i++) this.person(g, 20 + r() * 80, (r() - 0.5) * 3, false); }
    for (let i = 0; i < 12; i++) this.boat(i < 3 ? i * 180 : 1750 + i * 230, L - 60 - r() * 150); this.birds('#ffffff', 14, 2300, -40, 16);
  },

  /* ---------- NH 48 ---------- */
  nh48() {
    const { r, L, R } = this, dust = '#b59a68', towns = [[-PRE + 10, 300], [1180, 1560], [4560, this.end]], stops = [[1120, -1, 26], [3250, 1, 26]];
    for (let s = 330, i = 0; s < this.end - 100; s += 520, i++) stops.push([s, i % 2 ? -1 : 1, 40]);
    const clear = (s, k, d = 0) => !stops.some(([q, side, w]) => side === k && s + d > q - w && s < q + w), town = s => towns.some(([a, b]) => s > a - 8 && s < b + 20);
    this.median('#b3aa93'); for (const k of [-1, 1]) { const x = this.out(k, 0); this.strip(-PRE, this.end, [[x, 0, '#5a5a5c'], [x + k * 2, -0.02, dust], [x + k * 9, -0.3, null]]); }
    /* salt pans and creek on the left, Tungareshwar hills on the right */
    this.cells(-1, 9, 230, 22, 26, -0.6, q => { const k = q(); return k < 0.5 ? ['#9fb8bb', 0.8] : k < 0.72 ? ['#e6e3d8', 0.25] : ['#a79a72', 0.05]; }, undefined, '#8d7a52');
    this.every(17, s => { if (r() < 0.6 && !town(s) && clear(s, -1)) { const g = this.put(s, L - 14 - r() * 46, -0.6).solid, k = 2 + r() * 3; g.cyl(0, 0, 0, k * 1.6, k * 0.8, '#fbfaf5', { n: 8, top: 0.08 }); if (r() < 0.3) this.person(g, k, 1); } });
    const N = [9, 24, 46, 66, 90, 120, 156, 196], lift = (s, i) => i < 2 ? -0.3 - i * 0.3 : Math.pow((i - 1) / 6, 1.2) * (46 + 24 * Math.sin(s / 260) + 16 * Math.sin(s / 83 + 2)) + 3 * Math.sin(s / 31 + i * 2);
    this.slope(1, N, lift, ['#a9a05a', '#93984e', '#7f8c48', '#6f7f44'], { trees: 6, tint: '#b08a55', from: 2, back: 270 });
    this.every(13, s => { const k = r() < 0.5 ? -1 : 1; if (clear(s, k)) this.tree(this.put(s, this.out(k, 6 + r() * 3), -0.2).solid, 4.5 + r() * 4, this.one(['#7f8f3c', '#93983f', '#5f7f38'])); });
    this.every(34, s => this.lamp(s, this.MX, 1, 10, 2, 0.42)); this.guard(-1); this.wires(R + 27, 96, 25, undefined, true); this.wires(L - 7.5, 44);
    /* roadside dhabas with lorries parked outside */
    this.every(520, (s, i) => {
      const k = i % 2 ? -1 : 1, x = this.out(k, 21), b = this.put(s, x, -0.3), g = b.solid; this.strip(s - 34, s + 34, [[this.out(k, 2), 0, '#c2a877'], [this.out(k, 30), -0.1, null]]);
      g.block(0, 0, 0, 10, 4, 22, '#e9b98a'); g.box(-k * 6, 4, 0, 6, 0.2, 24, '#b8442c', { rz: k * 0.1 }); for (const z of [-11, -4, 4, 11]) g.block(-k * 8.7, 0, z, 0.24, 3.8, 0.24, '#12924f'); b.sign.sign(-k * 9, 4.9, 0, 13, 2.6, signs().dhaba, 0.3, -k * Math.PI / 2); b.sign.sign(-k * 8, 5.4, 12.2, 8, 1.6, signs().dhaba, 0.3);
      for (let z = -9; z < 10; z += 4.5) { g.block(-k * 6.4, 0, z, 1, 0.75, 2, '#8a5a34'); this.person(g, -k * 7.3, z, true); this.person(g, -k * 5.6, z + 0.5, true); } this.lorry(s - 22, this.out(k, 8), 0.1); this.lorry(s - 32, this.out(k, 12), 0.1); this.lorry(s + 25, this.out(k, 9), -0.1);
    }, 330, this.end - 100);
    for (const [s, k] of [[1120, -1], [3250, 1]]) { /* petrol pump */
      const b = this.put(s, this.out(k, 14), 0), g = b.solid; this.strip(s - 22, s + 22, [[this.out(k, 1), 0.02, '#8f8f8c'], [this.out(k, 26), 0.02, null]]); g.box(0, 6.4, 0, 14, 1.1, 22, '#f7f5ef'); g.box(0, 6.4, 0, 14.1, 0.4, 22.1, '#f28a1a', { glow: 0.3 }); for (const z of [-7, 7]) { g.block(0, 0, z, 0.7, 6, 0.7, '#d9dcd8'); g.block(0, 0, z - 2, 0.8, 1.9, 1.2, '#1d3f8f'); g.box(-k * 0.42, 1.3, z - 2, 0.06, 0.6, 0.8, '#bfe6ff', { glow: 0.5 }); } b.sign.sign(-k * 7.1, 6.4, 0, 6.4, 1.1, signs().pump, 0.5, -k * Math.PI / 2); b.sign.sign(0, 6.4, 11.1, 6.4, 1.1, signs().pump, 0.5); g.block(k * 9, 0, 0, 5, 3.6, 12, '#e9e7e1');
    }
    /* towns: Vasai at the start, Virar at 1250, Manor near the end */
    for (const [a, b] of towns) for (const k of [-1, 1]) this.row(k, 0, a, b, s => { const d = 15 + r() * 8; if (r() < 0.25 || !clear(s, k, d)) return 12; this.flats(k, s, d, 9 + r() * 2, 12 + r() * 16); return d + 4 + r() * 10; });
    for (const s of [640, 1420, 2300, 2960, 3900]) this.hoarding(s, R + 9, 1, 7);
    /* bullocks grazing */
    this.every(140, s => { const k = r() < 0.5 ? -1 : 1; if (!clear(s, k)) return; const g = this.put(s, this.out(k, 6 + r() * 2), -0.2, r() * 6).solid, c = this.one(['#e9dfcc', '#8a6242', '#f2f0ea', '#3a2f2a']); g.ball(0, 1.05, 0, 0.72, 0.8, 1.7, c); g.ball(0, 1.45, -0.5, 0.4, 0.4, 0.5, c, { d: 0 }); g.ball(0, 1.35, -1.1, 0.34, 0.36, 0.62, c, { d: 0 }); for (const x of [-0.22, 0.22]) { for (const z of [-0.55, 0.55]) g.block(x, 0, z, 0.14, 0.8, 0.14, c); g.tube([x * 0.5, 1.5, -1.05], [x * 1.5, 1.85, -1.15], 0.07, 0.03, '#d9d1c0', { n: 4 }); } }, 200);
  },

  /* ---------- Mumbai-Konkan Highway ---------- */
  konkan() {
    const { r, L, R } = this, rivers = [[1520, 1640], [3600, 3740]], wet = (s, p = 12) => rivers.some(([a, b]) => s > a - p && s < b + p), red = '#8a5a40';
    this.median('#b6b09a'); for (const k of [-1, 1]) { const x = this.out(k, 0); this.strip(-PRE, this.end, [[x, 0, '#6a5a50'], [x + k * 0.8, -0.02, red], [x + k * 4, -0.25, '#73a044'], [x + k * 7, -0.9, null]]); }
    /* paddy on both sides, some of it flooded and mirroring the sky */
    const field = q => { const k = q(); return k < 0.2 ? ['#7fa8a0', 0.8] : k < 0.5 ? ['#74ad46', 0] : k < 0.8 ? ['#64a040', 0] : ['#8db550', 0]; };
    this.cells(-1, 7, 96, 14, 19, -0.95, field, s => wet(s, 6)); this.cells(1, 7, 82, 14, 17, -0.95, field, s => wet(s, 6));
    for (const [a, b] of rivers) { this.water(a, b, -5.2, '#7f9a84'); for (let i = 0; i < 4; i++) { const g = this.put(a + 30 + i * 18, (i % 2 ? L - 20 : R + 20) + r() * 20 * (i % 2 ? -1 : 1), -4.6, 1 + r()).solid; g.hull([[-3, 0.9, 0.2], [-2, 0, 0.9], [2, 0, 0.9], [3, 0.9, 0.2]], '#5a4632'); this.person(g, 0, 0); } }
    const hill = (k, big) => (s, i) => i < 1 ? -0.95 : Math.pow(i / 7, 1.15) * (big + 26 * Math.sin(s / 240 + k) + 18 * Math.sin(s / 97 + k * 2)) + 4 * Math.sin(s / 41 + i * 1.7), green = ['#6a9a42', '#55883c', '#447638', '#396835'];
    this.slope(-1, [96, 112, 128, 146, 166, 188, 212, 240], hill(-1, 66), green, { step: 20, trees: 7, from: 0, size: [7, 5], back: 330 }); this.slope(1, [82, 96, 110, 126, 146, 168, 192, 220], hill(1, 84), green, { step: 20, trees: 7, from: 0, size: [7, 5], back: 310 });
    /* people bent over planting rice */
    this.every(24, s => { if (wet(s)) return; const k = r() < 0.5 ? -1 : 1; for (let i = 0; i < 4; i++) { const g = this.put(s + r() * 8, this.out(k, 12 + r() * 26), -0.95, r() * 6).solid, c = this.one(PICK); for (const x of [-0.14, 0.14]) { g.block(x, 0, 0, 0.17, 0.8, 0.2, '#8a5f46'); g.tube([x * 1.4, 0.95, -0.75], [x * 1.2, 0.1, -0.95], 0.1, 0.08, '#8a5f46', { n: 4 }); } g.ball(0, 1.02, -0.35, 0.56, 0.46, 1.15, c, { d: 0 }); g.cyl(0, 0.92, -1.05, 0.85, 0.3, '#ecd3a0', { n: 7, top: 0.1 }); } });
    /* villages: tiled houses, coconut palms, mango trees */
    const village = s => Math.sin(s / 150) > -0.2;
    for (const k of [-1, 1]) { this.every(21, s => { if (wet(s, 22)) return; if (village(s + k * 60) && r() < 0.8) { this.strip(s - 8, s + 8, [[this.out(k, 4), -0.24, '#a5683e'], [this.out(k, 24), -0.5, null]], { step: 8 }); this.house(s, this.out(k, 14 + r() * 4), k); } else this.tree(this.put(s, this.out(k, 7 + r() * 5), -0.4).solid, 7 + r() * 4); }); this.every(8.5, s => { if (!wet(s) && r() < 0.66) this.palmTree(this.put(s, this.out(k, 6 + r() * 20), -0.6).solid, 8 + r() * 4.5, r() * 1.4 - 0.7); }); }
    this.every(9, s => { if (village(s) && r() < 0.5 && !wet(s)) this.person(this.put(s, this.out(r() < 0.5 ? -1 : 1, 2 + r()), -0.1).solid, 0, 0); }); this.wires(R + 5, 40, 8.6, s => wet(s, 4)); this.guard(-1);
    /* ST stand, mango stalls, a village temple with a tank */
    for (const s of [980, 2420, 4260]) { const b = this.put(s, L - 7, -0.2), g = b.solid; g.block(0, 0, 0, 3.4, 0.3, 9, '#b9b3a0'); g.block(-1.5, 0.3, 0, 0.2, 2.5, 8.6, '#e9b93c'); g.box(0.3, 2.95, 0, 4.4, 0.2, 9.4, '#c8452b'); for (const z of [-4, 4]) g.block(1.5, 0.3, z, 0.16, 2.6, 0.16, '#596069'); for (let i = 0; i < 5; i++) this.person(g, -0.6 + r(), -3.4 + i * 1.7, i % 2 > 0); }
    this.every(330, s => { const g = this.put(s, R + 3.2, -0.1).solid; g.block(0, 0, 0, 1.6, 0.9, 3, '#8a5a34'); for (let i = 0; i < 9; i++) g.ball(-0.5 + (i % 3) * 0.5, 1.05, -1 + ((i / 3) | 0) * 1, 0.42, 0.36, 0.5, i % 2 ? '#f6b431' : '#f28a1a', { d: 0 }); g.tube([0, 0.9, 1.4], [0, 2.6, 1.4], 0.06, 0.06, '#596069', { n: 4 }); g.cyl(0, 2.4, 0.4, 3.6, 0.7, this.one(PICK), { n: 8, top: 0.05 }); this.person(g, 1.2, 0); }, 260);
    { const b = this.put(2200, L - 15, -0.6), g = b.solid; g.block(0, 0, 0, 12, 0.9, 14, '#8a8378'); g.block(0, 0.9, 0, 7, 4.4, 9, '#f7f5ef'); g.gable(0, 5.3, 0, 10, 2.6, 11, '#a8492c', '#f7f5ef'); for (let i = 0; i < 5; i++) g.cyl(0, 6.6 + i * 1.2, -2, 4 - i * 0.7, 1.2, i % 2 ? '#f28a1a' : '#f7f5ef', { n: 8 }); g.ball(0, 13, -2, 0.8, 1, 0.8, '#e0b030', { glow: 0.3 }); g.tri([0, 15, -2], [0, 13.8, -2], [1.6, 14.4, -2], '#f28a1a'); for (let i = 0; i < 5; i++) { g.cyl(4.6, 0.9, 5.4, 1.2 - i * 0.16, 0.9 + i * 0.8, '#3c3a38', { n: 8 }); } }
    for (const s of [460, 1900, 3050, 4400]) this.hoarding(s, R + 7, 1, 6); this.birds('#ffffff', 14, 1400, -40, 14); this.birds('#ffffff', 12, 3400, 46, 14);
  },

  /* ---------- Lonavala Ghat ---------- */
  ghat() {
    const { r, L, R, track: T } = this, t0 = 1890, t1 = 2180, inside = s => s > t0 - 15 && s < t1 + 1;
    this.barrier(); this.strip(-PRE, this.end, [[L, 0, '#6f6a60'], [L - 1, 0.05, '#5f7f45'], [L - 2.6, -0.1, null]]);
    /* cut basalt on the left, rising into cloud */
    const N = [2.6, 4.2, 6.5, 11, 18, 28, 42, 60, 84], H = [-0.1, 2.6, 6.4, 8.6, 17, 25, 41, 60, 84], open = s => (s < 200 ? Math.max(0.04, (s - 88) / 112) : s > 3520 ? Math.max(0.04, 1 - (s - 3520) / 125) : 1), cliff = (s, i) => i ? H[i] * (0.72 + 0.22 * Math.sin(s / 73) + 0.12 * Math.sin(s / 27 + i)) * open(s) + (i < 5 ? 0.9 * Math.sin(s * 1.7 + i * 2.3) * open(s) : 0) : -0.1;
    this.slope(-1, N, cliff, ['#4b4846', '#625d57', '#4f7a3a', '#565248', '#477a36', '#3f7033', '#386630', '#345f2f'], { step: 10, skip: inside, gap: [t0, t1], trees: 4.2, from: 3, size: [5, 5], tint: '#6a6a58', back: 140 });
    this.every(5, s => { if (inside(s) || open(s) < 0.5) return; const i = 1 + ((r() * 2) | 0), g = this.put(s, L - N[i] - 0.3, cliff(s, i) * (0.2 + r() * 0.8), r() * 6).solid; if (r() < 0.55) g.ball(0, 0, 0, 1.6 + r() * 2, 1 + r() * 1.6, 2 + r() * 2, this.one(['#4f4a47', '#5f5952', '#6a645a']), { d: 0 }); else g.ball(0, 0, 0, 1.6, 1.1, 2, this.one(LEAF), { d: 0, shade: 0.4 }); });
    /* the valley on the right, falling away into mist */
    const V = [0.7, 3, 10, 24, 44, 70, 100, 140], D = [-0.1, -0.5, -6, -18, -33, -47, -56, -60], deep = s => (s < 200 ? Math.max(0.03, s / 200) : s > 3500 ? Math.max(0.03, 1 - (s - 3500) / 220) : 1);
    this.slope(1, V, (s, i) => D[i] * deep(s) * (0.85 + 0.15 * Math.sin(s / 60)) + (i > 2 ? 2 * Math.sin(s / 21 + i) : 0), ['#5f8a45', '#4f8338', '#457a35', '#3f7033', '#3a6a33'], { step: 10, skip: inside, gap: [t0, t1], trees: 4.5, from: 1, size: [6, 6] });
    this.parapet(1, -PRE, t0, '#e9e5d6'); this.parapet(1, t1, this.end, '#e9e5d6'); this.every(3, (s, i) => { if (!inside(s)) this.put(s, R + 0.32, 0.95).solid.block(0, 0, 0, 0.45, 0.22, 1.4, i % 2 ? '#1d1e22' : '#f6c21a'); });
    this.tunnel(t0, t1, 26, { rock: ['#477a36', '#3f7033', '#5f5b50'], face: '#8d877c', wide: 66 });
    /* waterfalls */
    for (const [s, w] of [[330, 5], [640, 4], [905, 6.5], [1215, 7], [1560, 4.5], [2440, 6], [2760, 4.5], [3040, 7], [3330, 5]]) { const path = []; for (let i = 7; i >= 0; i--) { const d = this.tuck(s, -1, N[i]), p = T.pos(s, L - d + 0.25, cliff(s, i) * d / N[i] + 0.3, {}); path.push([p.x, p.y, p.z, Math.sin(p.h), -Math.cos(p.h)]); } this.cascade(path, w);
      for (let q = s - w; q < s + w; q += 1.5) { /* the water runs off in the roadside drain */ const g = this.block(q).solid, P = (a, x, y) => { const p = T.pos(a, x, y); return [p.x, p.y, p.z]; }; g.base.identity(); g.shine = 0.9; g.quad(P(q, L - 2.9, 0.05), P(q, L - 0.8, 0.07), P(q + 1.5, L - 0.8, 0.07), P(q + 1.5, L - 2.9, 0.05), '#9fb9bd'); g.shine = 0; } }
    this.every(44, s => { if (!inside(s)) this.lamp(s, L - 0.6, 1, 8); }); for (const s of [90, 1120, 2300]) { const b = this.put(s, L - 2, 0.2, 0.3); b.solid.tube([0, 0, -0.1], [0, 2.4, -0.1], 0.12, 0.12, '#596069', { n: 4 }); b.sign.sign(0, 3, 0, 3.6, 1.04, signs().ghat, 0.3); }
    /* hot corn and chikki at the viewpoints, and day trippers */
    for (const s of [1040, 1290, 2290, 3420]) { this.stall(s, L - 2.2, -1); for (let i = 0; i < 4; i++) this.person(this.put(s + 4 + i * 1.3, L - 1.6 - r(), 0.1).solid, 0, 0); }
    /* Khopoli below, Lonavala above */
    for (const [a, b] of [[-PRE + 10, 60], [3660, this.end]]) for (const k of [-1, 1]) this.row(k, 0, a, b, s => { const d = 14 + r() * 7; this.flats(k, s, d, 5 + r() * 2, 9 + r() * 7); return d + 3 + r() * 8; });
  },

  /* ---------- Atal Setu ---------- */
  atal() {
    const { r, L, R, HW, MX, track: T } = this, len = T.len, on = 300, off = len - 260, c = '#d6d9dc', d = '#9fa6ad'; this.barrier();
    for (const [x, k] of [[L, -1], [R, 1]]) { this.strip(-PRE, this.end, [[x, 0, c], [x + k * 0.25, 1.0, c], [x + k * 0.6, 1.0, d], [x + k * 0.9, -2, d], [x + k * 5, -3, null]]); this.strip(-PRE, this.end, [[x + k * 0.3, 1.35, '#e6e9ec'], [x + k * 0.42, 1.42, null]]); }
    this.strip(on - 60, off + 60, [[L + 4, -3, '#7f858c'], [R - 4, -3, null]]); this.every(5, s => { for (const x of [L - 0.4, R + 0.4]) this.put(s, x, 1).solid.block(0, 0, 0, 0.08, 0.4, 0.08, '#e6e9ec'); });
    this.every(20, s => { for (const [x, k] of [[L - 0.02, '#ffd23e'], [HW + 0.02, '#ff5a3a']]) this.put(s, x, 0.5).solid.box(0, 0, 0, 0.08, 0.12, 0.2, k, { glow: 1.5 }); });
    /* steel view screens where the bridge passes the research centre */
    this.every(4, s => { const g = this.put(s, L - 0.5, 1).solid; g.block(0, 0, 0, 0.14, 2.6, 0.14, '#5b6570'); g.box(0, 1.4, 2, 0.05, 2.2, 3.7, s % 8 < 4 ? '#8fa9bd' : '#7d98ae', { glow: 0.05 }); }, 2450, 3150);
    this.every(60, s => { const y = T.at(s).y; for (const x of [0, HW * 2 + 1.8]) { const g = this.put(s, x, -3).solid; g.block(0, -1.8, 0, HW * 1.5, 1.8, 3.6, d); g.block(0, -y - 5, 0, HW * 0.8, y + 4, 2.8, c, { shade: 0.2 }); g.block(0, -y - 2.4, 0, HW * 1.5, 1.8, 6, d); } }, on, off);
    this.every(36, s => this.lamp(s + 18, MX, 1, 10.5, 2, 0.6));
    /* big arches of light over the navigation channel */
    for (let i = 0; i < 9; i++) { const g = this.put(2500 + i * 44, MX).solid, w = R - MX + 1.4; for (let k = 0; k < 12; k++) { const A = t => [Math.cos(t) * w, 1 + Math.sin(t) * 13, 0]; g.tube(A(Math.PI * k / 12), A(Math.PI * (k + 1) / 12), 0.5, 0.5, '#d9dee4', { n: 5 }); g.tube(A(Math.PI * k / 12).map((v, q) => (q === 1 ? v - 0.32 : v)), A(Math.PI * (k + 1) / 12).map((v, q) => (q === 1 ? v - 0.32 : v)), 0.14, 0.14, ['#ff9a3a', '#f4f6ff', '#3ad88a'][(i / 3) | 0], { n: 4, glow: 1.6 }); } }
    /* Sewri: mudflats, flamingos, docks */
    this.strip(-PRE, on, [[L - 0.9, -0.3, '#4f4a48'], [L - 40, -1.6, '#57504c'], [L - 120, -3.9, null]], { step: 15 }); this.strip(-PRE, on + 30, [[R + 0.9, -0.3, this.env.ground], [R + 240, -0.3, null]], { step: 15 });
    this.every(7, s => { for (let i = 0; i < 2; i++) this.flamingo(this.put(s + r() * 6, L - 60 - r() * 70, -3.1, r() * 6).solid); }, -PRE, 700); this.birds('#ff9fae', 20, 500, -50, 18);
    this.row(1, 0, -PRE + 10, 230, s => { const D2 = 20 + r() * 14; if (r() < 0.45) { const g = this.put(s + 9, R + 26).solid; g.shine = 0.3; g.cyl(0, 0, 0, 16, 13, '#c9ccd0', { n: 16 }); g.cyl(0, 13, 0, 16, 1.6, '#aab0b6', { n: 16, top: 0.1 }); g.cyl(0, 6, 0, 16.1, 0.5, '#d9252a', { n: 16 }); g.shine = 0; return 22; } this.slab(this.put(s + D2 / 2, R + 30), 3, 24, D2, 11 + r() * 7, '#b9a58c'); return D2 + 6; });
    const quay = (s, x, k) => { const g = this.put(s, x, -3.4).solid; for (const z of [-8, 8]) for (const q of [-7, 7]) g.block(q, 0, z, 1.3, 36, 1.3, k); for (const z of [-8, 8]) g.box(0, 15, z, 15, 1.2, 1.2, k); g.box(12, 36.5, 0, 72, 2, 3, k); g.box(-16, 35, 0, 7, 4, 6, '#e9e7e1'); g.tube([0, 37, 0], [0, 52, 0], 1.3, 1, k, { n: 4 }); g.tube([0, 52, 0], [44, 38, 0], 0.4, 0.4, k, { n: 3 }); g.tube([0, 52, 0], [-22, 38, 0], 0.4, 0.4, k, { n: 3 }); g.ball(0, 53, 0, 1.2, 1.2, 1.2, '#ff3a22', { glow: 1.8 }); for (const q of [-20, 10, 40]) g.ball(q, 35, 0, 1, 1, 1, '#fff2cc', { glow: 2 }); };
    for (let i = 0; i < 4; i++) quay(430 + i * 90, R + 170, i % 2 ? '#c8452b' : '#2f6fb5'); for (let i = 0; i < 5; i++) quay(3900 + i * 100, R + 260, i % 2 ? '#e9b93c' : '#2f6fb5');
    const ship = (s, x, turn, k) => { const g = this.put(s, x, -3.6, turn).solid; g.hull([[-62, 9, 1], [-48, -1, 9], [52, -1, 13], [58, 8, 14], [-44, 8, 14]], k); g.box(0, 2, 0, 13.2, 1, 104, '#8a2a20'); for (let z = -38; z < 30; z += 7) for (let y = 0; y < 2 + r() * 4; y++) g.box(0, 9.5 + y * 2.6, z, 12, 2.5, 6.4, this.one(['#c8452b', '#2466a8', '#2c7d5b', '#d8a021', '#d9dcd8'])); g.block(0, 8, 42, 12, 15, 8, '#f2f0ea'); for (let y = 11; y < 22; y += 3) g.box(0, y, 42, 12.2, 0.9, 7, '#ffe6a8', { glow: 1.4 }); g.block(0, 23, 44, 4, 5, 4, '#d9252a'); g.ball(0, 30, 42, 1, 1, 1, '#ffffff', { glow: 2 }); };
    ship(1350, L - 190, 0.5, '#24303e'); ship(2150, R + 200, 1.2, '#1f4a63'); ship(3300, L - 230, 2.4, '#3a2a30'); ship(4700, L - 210, 0.2, '#24303e');
    /* Elephanta, a dark hill on the water with a few lamps */
    { const g = this.put(3350, R + 430, -4).solid; g.ball(0, 0, 0, 300, 120, 420, '#2c4438', { d: 2, shade: 0.3 }); g.ball(40, 0, 160, 220, 80, 260, '#2f4a3a', { d: 2, shade: 0.3 }); for (let i = 0; i < 14; i++) g.ball(-120 - r() * 20, 12 + r() * 18, (r() - 0.5) * 240, 1.3, 1.3, 1.3, '#ffcf7a', { glow: 2 }); }
    for (let i = 0; i < 16; i++) this.boat(700 + i * 290 + r() * 90, i % 2 ? L - 50 - r() * 110 : R + 50 + r() * 100);
    /* Ulwe: hills, mangroves and new towers */
    for (const k of [-1, 1]) { const x = this.out(k, 0.9); this.strip(off, this.end, [[x, -0.4, '#43523c'], [x + k * 60, -0.8, '#3a4a38'], [x + k * 200, -0.6, null]], { step: 15 }); this.every(6, s => this.tree(this.put(s, this.out(k, 5 + r() * 24), -0.6).solid, 5 + r() * 4), off + 30, this.end); this.row(k, 0, off + 90, this.end, s => { const q = 20 + r() * 8; this.slab(this.put(s + q / 2, this.out(k, 48 + r() * 20), -0.6), 0, 18, q, 44 + r() * 56, this.one(WALLS)); return q + 16 + r() * 20; }); }
  },
};
