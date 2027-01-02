/* Scenery for the roads only cars race on: three for drifting, two closed circuits. Mixed into World, like roads.js.
   These roads bend hard and the circuits come back on themselves, so anything big asks spare() for room first. */
import { Geo, mixc } from './geo.js';
import { signs } from './art.js';

export const CIRCUIT_SKIES = {
  bkc: {
    sky: { seed: 61, stars: true, sky: [[0, '#050816'], [0.5, '#111a3a'], [0.82, '#2b2a58'], [1, '#6b4a78']], haze: '#54426c',
      sun: { az: 20, el: -2, spread: 400, glow: 'rgba(190,120,220,.5)', r: 0, disc: '#fff' }, clouds: { n: 16, spread: 300, light: '#55487a', dark: '#1e2044', alpha: 0.6 },
      skyline: [{ from: -180, to: 180, h: 104, color: '#141a34', lights: '#bfe0ff', seed: 62 }] },
    fog: ['#33305a', 90, 720], hemi: ['#7f92e0', '#4a3a58', 1.7], sun: ['#c9b6ff', 0.9, [0.5, 0.8, -0.4]], night: 1, ground: '#34343f', lamps: '#dfeaff',
  },
  malabar: {
    sky: { seed: 64, stars: true, sky: [[0, '#141c44'], [0.5, '#3b3f78'], [0.8, '#a2607c'], [1, '#f0935c']], haze: '#c77c68',
      sun: { az: -62, el: 2, spread: 440, glow: 'rgba(255,170,100,.85)', r: 20, disc: '#ffe0b0' }, clouds: { n: 20, spread: 320, light: '#e08a80', dark: '#5a4a78', alpha: 0.7 },
      skyline: [{ from: 10, to: 178, h: 74, color: '#2b2a4c', lights: '#ffc97a', seed: 65 }] },
    fog: ['#7c5a70', 90, 700], hemi: ['#a796d0', '#5a4844', 1.7], sun: ['#ffb482', 1.5, [-0.8, 0.45, -0.4]], night: 0.7,
    sea: { deep: '#16234a', hor: '#b87a78', sun: '#ffb070' }, ground: '#4b6a3c', lamps: '#ffcf8a',
  },
  aarey: {
    sky: { seed: 67, sky: [[0, '#6f9aa0'], [0.55, '#b3cbb8'], [1, '#e8eccf']], haze: '#dfe6c8',
      sun: { az: 34, el: 20, spread: 430, glow: 'rgba(255,246,200,.9)', r: 0, disc: '#fff' }, clouds: { n: 22, spread: 380, light: '#f6f6e2', dark: '#a9bda8', alpha: 0.7 },
      skyline: [{ from: -180, to: 180, h: 92, color: '#9fb795', kind: 'hills', seed: 68 }] },
    fog: ['#d3ddbd', 40, 420], hemi: ['#e6f0dc', '#6a6a3c', 1.8], sun: ['#fff0c4', 2.3, [0.5, 0.8, -0.5]], night: 0.05, ground: '#5f8a3c', lamps: '#fff1cc',
  },
  oval: {
    sky: { seed: 71, sky: [[0, '#2a78c4'], [0.5, '#7fb9de'], [0.86, '#d8ecec'], [1, '#f6ecd2']], haze: '#e6ecdc',
      sun: { az: -50, el: 32, spread: 380, glow: 'rgba(255,250,220,.95)', r: 18, disc: '#ffffff' }, clouds: { n: 24, spread: 400, light: '#ffffff', dark: '#bcd0da', alpha: 0.9 },
      skyline: [{ from: -180, to: 180, h: 62, color: '#b3bfc0', seed: 72 }] },
    fog: ['#dfe6da', 140, 900], hemi: ['#e2eef6', '#8a8a5c', 1.7], sun: ['#fff2d2', 2.7, [-0.6, 0.85, -0.4]], night: 0, ground: '#6f9a44', lamps: '#fff',
  },
  course: {
    sky: { seed: 74, sky: [[0, '#1766bf'], [0.5, '#5aa9e0'], [0.86, '#c4e4ee'], [1, '#eef4ea']], haze: '#e3eee8',
      sun: { az: 44, el: 42, spread: 360, glow: 'rgba(255,255,240,.95)', r: 18, disc: '#ffffff' }, clouds: { n: 28, spread: 420, light: '#ffffff', dark: '#b9d0de', alpha: 0.95 },
      skyline: [{ from: -180, to: 180, h: 96, color: '#a9bfcb', seed: 75 }] },
    fog: ['#d8e6e4', 180, 1100], hemi: ['#deeefa', '#86a05c', 1.7], sun: ['#fff6e0', 2.7, [0.55, 0.9, -0.45]], night: 0, ground: '#76a548', lamps: '#fff',
  },
};

const PAV = ['#8f8a86', '#9a9591'], STONE = ['#cdb48c', '#b99b74', '#d8c49f', '#a9876a', '#c9a987'], WALLS = ['#f0e2cc', '#e7c9ad', '#dfe3da', '#f2e6b8', '#d6c2b0', '#e9dcd6', '#c9d6d8'];
const NEON = ['#39e6ff', '#ff4fb0', '#ffd23e', '#7a6bff', '#4dffa6'], FLAG = ['#d9252a', '#f6b90f', '#1666c5', '#12924f', '#f28a1a', '#e0408a', '#f2f0ea'];
const pick = (r, a) => a[(r() * a.length) | 0];

export const CIRCUITS = {
  /* Is a circle of this radius, x metres to the right at s, clear of every part of the road? */
  spare(s, x, rad) {
    const T = this.track; if (!this.path) { this.path = []; for (let q = this.start; q < this.stop; q += 8) { const p = T.pos(q, 0); this.path.push([p.x, p.z]); } }
    const p = T.pos(s, x), m = (this.HW + rad) ** 2; return this.path.every(([a, b]) => (a - p.x) ** 2 + (b - p.z) ** 2 > m);
  },
  beside(side, d) { return side < 0 ? this.L - d : this.R + d; },
  /* One wide sheet of ground under everything. */
  plain(col, y = -0.14) { const g = new Geo(), n = 700, p = this.track.pos((this.start + this.stop) / 2, 0), d = this.track.loop ? 60 : n; g.quad([p.x - n - d, y, p.z - n - d], [p.x - n - d, y, p.z + n + d], [p.x + n + d, y, p.z + n + d], [p.x + n + d, y, p.z - n - d], col); const m = g.build(this.mats.solid); m.receiveShadow = true; this.group.add(m); this.own.push(m.geometry); },
  /* Red and white kerbs, then a wall of tyres on the outside of every real bend. */
  curbs(w = 4, col = PAV) {
    for (const k of [-1, 1]) { const x = this.beside(k, 0), a = ['#d9252a', '#f3efe4']; this.strip(this.start, this.end, [[x, 0.02, a], [x + k * 0.9, 0.1, a], [x + k * 0.92, 0.1, col], [x + k * w, 0.1, col], [x + k * w, -0.16, null]]); }
    this.every(1.5, (s, i) => { const k = this.track.at(s).k; if (Math.abs(k) < 0.006) return; const out = k > 0 ? -1 : 1, g = this.put(s, this.beside(out, 1.7), 0.1).solid, c = (i >> 2) % 2 ? '#d9252a' : '#f2f0ea'; for (let y = 0; y < 3; y++) g.cyl(0, y * 0.3, 0, 1.25, 0.29, y === 1 ? c : '#1b1c20', { n: 8 }); }, this.start, this.end);
  },
  /* People behind a rail, thick at the bends where the action is. */
  crowd(d, gap = 2.2, rail = true) {
    const r = this.r; for (const side of [-1, 1]) {
      if (rail) { const x = this.beside(side, d - 0.7); this.strip(this.start, this.end, [[x, 1.1, '#e9ecee'], [x + side * 0.08, 1.0, '#e9ecee'], [x, 0.9, null]]); this.every(4, s => this.put(s, x, 0.1).solid.block(0, 0, 0, 0.08, 1.0, 0.08, '#8f979d')); }
      this.every(gap, s => { const k = Math.abs(this.track.at(s).k); if (r() > (k > 0.006 ? 0.8 : 0.16)) return; const x = this.beside(side, d + r() * 1.6); if (!this.spare(s, x, 2)) return; const g = this.put(s, x, 0.1, side * -1.4).solid; this.person(g, 0, 0); if (r() < 0.12) { const c = pick(r, FLAG); g.tube([0.3, 1, 0], [0.5, 2.9, 0], 0.04, 0.04, '#d9dcd8', { n: 3 }); g.box(0.9, 2.6, 0, 0.8, 0.5, 0.03, c, { rz: 0.15 }); } });
    }
  },
  /* Chequered line across the road. */
  line(s) { const w = this.HW * 2, n = Math.round(w / 0.85); for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) this.put(s + j * 0.85, 0, 0.012).solid.box(-this.HW + (i + 0.5) * w / n, 0, 0, w / n, 0.01, 0.85, (i + j) % 2 ? '#15161a' : '#f4f2ea'); },
  banners(s, x, side) { const r = this.r, g = this.put(s, x).solid; g.tube([0, 0, 0], [0, 5.4, 0], 0.1, 0.08, '#d9dcd8', { n: 5 }); const c = pick(r, FLAG); g.box(side * 0.5, 4.2, 0, 0.9, 2.2, 0.04, c); g.box(side * 0.5, 4.2, 0, 0.3, 1.4, 0.06, mixc(c, '#fff', 0.6)); },
  stand(s, x, side, len = 46) { /* covered grandstand, packed */
    const r = this.r, b = this.put(s, x), g = b.solid, k = -side; for (let i = 0; i < 7; i++) { g.block(side * i * 1.5, 0, 0, 1.5, 1 + i * 0.85, len, i % 2 ? '#d5d8d6' : '#c3c8c8'); for (let z = -len / 2 + 0.6; z < len / 2; z += 0.95) if (r() < 0.82) { const c = pick(r, FLAG), y = 1 + i * 0.85; g.block(side * i * 1.5, y, z, 0.42, 0.62, 0.42, c); g.ball(side * i * 1.5, y + 0.78, z, 0.25, 0.28, 0.25, '#7d4e30', { d: 0 }); } }
    for (let z = -len / 2; z <= len / 2 + 0.1; z += len / 5) g.tube([side * 10.4, 0, z], [side * 9.4, 11.6, z], 0.34, 0.26, '#8f979d', { n: 5 }); g.box(side * 4.4, 11.5, 0, 13, 0.3, len + 2, '#c4191f', { rz: k * -0.1 }); g.box(k * 2.2, 11.0, 0, 0.2, 0.8, len + 2, '#f6b90f'); const S = signs().ads; for (const z of [-len / 3.2, 0, len / 3.2]) b.sign.sign(k * 0.84, 0.5, z, 8, 0.9, S[(r() * S.length) | 0], 0.15, side < 0 ? Math.PI / 2 : -Math.PI / 2);
  },
  cricket(x, z) { /* a match, at a place in the world */
    const r = this.r, g = new Geo(), man = (a, b, c = '#f4f2ea') => { g.block(a, 0, b, 0.34, 0.85, 0.24, '#e9e7e0'); g.block(a, 0.85, b, 0.44, 0.6, 0.26, c); g.ball(a, 1.62, b, 0.24, 0.27, 0.24, '#7d4e30', { d: 0 }); g.ball(a, 1.72, b, 0.3, 0.14, 0.34, c === '#f4f2ea' ? '#1f4fae' : '#f4f2ea', { d: 0 }); };
    g.box(0, 0.02, 0, 3.2, 0.03, 21, '#d3bf8c'); for (const k of [-1, 1]) { for (const q of [-0.13, 0, 0.13]) g.block(q, 0, k * 10, 0.05, 0.72, 0.05, '#f2e6c0'); } man(0.7, 9.2); man(0.9, -8.8); man(-0.8, -12); man(0.2, 13); for (let i = 0; i < 9; i++) { const a = i * 0.7 + r(), d = 16 + r() * 22; man(Math.cos(a) * d, Math.sin(a) * d); } for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2; g.ball(Math.cos(a) * 46, 0.1, Math.sin(a) * 46, 0.7, 0.3, 0.7, '#f4f2ea', { d: 0 }); }
    const m = g.build(this.mats.solid); m.position.set(x, 0, z); m.castShadow = true; this.group.add(m); this.own.push(m.geometry);
  },

  /* ---------- BKC by Night ---------- */
  bkc() {
    const { r } = this, glass = ['#c2dbe6', '#9fb9d8', '#d6e6ee', '#b6a9dc']; this.plain(this.env.ground); this.curbs(5); this.line(6.9); this.crowd(5.4);
    for (const k of [-1, 1]) this.every(26, s => this.lamp(s + (k > 0 ? 13 : 0), this.beside(k, 1.1), -k, 9, 1, 0.1));
    for (const side of [-1, 1]) {
      this.row(side, 0, this.start + 20, this.end, s => {
        const d = 24 + r() * 14, w = 20, x = this.beside(side, 11 + w / 2 + r() * 6), h = 26 + r() * 62; if (!this.spare(s + d / 2, x, 19)) return 12; const b = this.put(s + d / 2, x), g = b.solid, n = pick(r, NEON), f = -side * (w / 2 + 0.12);
        this.slab(b, 2, w, d, h, pick(r, glass)); g.block(0, 0, 0, w + 1.6, 4.6, d + 1.6, '#20222c'); g.box(f - side * 0.75, 3.4, 0, 0.12, 0.22, d + 1.4, n, { glow: 1.7 }); g.box(f - side * 0.72, 1.7, 0, 0.1, 2.3, d * 0.8, '#ffe9c0', { glow: 0.75 });
        for (const z of [-d / 2, d / 2]) if (r() < 0.6) g.box(f, 4.6 + h / 2, z * 0.99, 0.16, h, 0.2, n, { glow: 1.5 }); if (r() < 0.5) g.box(0, h + 1.1, 0, w + 0.8, 0.3, d + 0.8, n, { glow: 1.5 }); return d + 5 + r() * 12;
      });
      this.row(side, 0, this.start + 30, this.end, s => { const d = 26 + r() * 16, x = this.beside(side, 64 + r() * 30), h = 60 + r() * 84; if (!this.spare(s, x, 28)) return 18; const b = this.put(s + d / 2, x); this.slab(b, r() < 0.7 ? 2 : 0, 24, d, h, pick(r, glass)); if (r() < 0.4) { b.solid.tube([0, h, 0], [0, h + 16, 0], 0.5, 0.2, '#8f979d'); this.halo(b, 0, h + 16, 0, 5, '#ff3a30'); } return d + 20 + r() * 20; });
      this.every(15, s => { const x = this.beside(side, 8.4 + r() * 1.5); if (this.spare(s, x, 4)) this.palmTree(this.put(s, x).solid, 6.5 + r() * 2, r() - 0.5); });
      this.every(38, s => { if (r() < 0.55) this.banners(s, this.beside(side, 3.6), side); });
    }
    for (const s of [330, 930, 1560, 2300]) this.hoarding(s, this.R + 7.5, 1, 9);
  },

  /* ---------- Malabar Hill: the sea below on the left, old flats and trees above on the right ---------- */
  malabar() {
    const { r, L, R } = this, T = this.track, G = ['#58753e', '#4b6a3c', '#3f5c36'], rise = s => T.at(s).y; this.curbs(3.4, ['#a79a8a', '#b4a796']); this.line(6.9); this.crowd(3.7, 2.8);
    this.slope(-1, [3.4, 9, 20, 40, 75, 130], (s, i) => [0, -0.12, -0.32, -0.6, -0.9, -1][i] * (rise(s) + 4.6), G, { trees: 5, size: [5, 4], from: 1 });
    this.slope(1, [3.4, 5.4, 16, 34, 60, 110], (s, i) => [0, 2.4, 4.5, 8, 13, 16][i], G, { trees: 6, size: [6, 5], from: 1, back: 180 });
    this.every(3, s => { if (r() < 0.9) this.put(s, this.beside(1, 4.3), 0).solid.block(0, 0, 0, 1.3, 2.5, 3.02, pick(r, ['#9a8a74', '#8d7e6a', '#a39580'])); });
    this.every(25, s => this.lamp(s, L - 0.9, 1, 7.5, 1, 0.1));
    this.row(1, 0, this.start + 30, this.end, s => { const d = 16 + r() * 8, x = this.beside(1, 20 + r() * 6), h = 18 + r() * 34; if (r() < 0.25 || !this.spare(s + d / 2, x, 18)) return 10; const b = this.put(s + d / 2, x, 3.6), t = pick(r, WALLS); if (r() < 0.4) this.deco(b, 15, d, h, t, 1); else this.slab(b, 0, 15, d, h, t); return d + 6 + r() * 16; });
    this.row(1, 0, this.start + 40, this.end, s => { const d = 20 + r() * 10, x = this.beside(1, 56 + r() * 20); if (!this.spare(s, x, 26)) return 16; this.slab(this.put(s + d / 2, x, 8), r() < 0.3 ? 2 : 0, 18, d, 44 + r() * 56, pick(r, WALLS)); return d + 14 + r() * 18; });
    for (const [s, side] of [[1380, 1], [2540, 1]]) { /* the hedge animals of the Hanging Gardens */ for (let i = 0; i < 4; i++) { const g = this.put(s + i * 9, this.beside(side, 8.4), 2.6).solid, c = ['#4f8a3a', '#3f7a37'][i % 2]; g.ball(0, 1.5, 0, 1.2, 1.2, 2.2, c, { d: 1 }); g.ball(0, 2.3, -1.2, 0.8, 0.9, 0.9, c, { d: 1 }); if (i % 2) g.tube([0, 2.4, -1.2], [0, 3.8, -1.5], 0.4, 0.3, c); else g.tube([0, 2, -1.6], [0, 0.9, -2], 0.3, 0.2, c); for (const [a, q] of [[-0.35, -0.7], [0.35, -0.7], [-0.35, 0.7], [0.35, 0.7]]) g.block(a, 0, q, 0.3, 1, 0.3, c); } }
    for (let i = 0; i < 7; i++) this.boat(200 + i * 380, L - 170 - r() * 120);
  },

  /* ---------- Aarey Rally: mud, big trees, cattle sheds ---------- */
  aarey() {
    const { r } = this, leaf = ['#4f8a3a', '#3f7a37', '#5d943c', '#2f6b3a', '#7a9a3c'];
    for (const k of [-1, 1]) { const x = this.beside(k, 0), g = ['#6a9440', '#5f8a3c', '#638f3e']; this.strip(this.start, this.end, [[x, 0, '#7a6a3c'], [x + k * 1.2, 0.18, g[0]], [x + k * 7, 0.05, g[1]], [x + k * 22, -0.3, g[2]], [x + k * 34, -0.5, null]]); }
    this.slope(-1, [20, 45, 90, 170], (s, i) => [-0.2, 1, 4, 9][i], ['#5f8a3c', '#57823a'], { trees: 4, size: [9, 7], from: 0 }); this.slope(1, [20, 45, 90, 170], (s, i) => [-0.2, 1, 4, 9][i], ['#5f8a3c', '#57823a'], { trees: 4, size: [9, 7], from: 0 });
    for (const side of [-1, 1]) {
      this.every(7, s => { const x = this.beside(side, 3.6 + r() * 14); if (r() < 0.85 && this.spare(s, x, 2.6)) this.tree(this.put(s, x, -0.1, r() * 6).solid, 7 + r() * 7, pick(r, leaf), r() < 0.08 ? '#e8542a' : null); });
      this.every(1.7, s => { const g = this.put(s, this.beside(side, 0.7 + r() * 3), 0.1, r() * 6).solid, w = 0.5 + r() * 0.9; g.ball(0, 0.15, 0, w, 0.5 + r() * 0.5, w, pick(r, leaf), { d: 0, shade: 0.4 }); });
      this.every(3.2, s => { if (((s / 130) | 0) % 2) return; const g = this.put(s, this.beside(side, 2.4), 0).solid; g.block(0, 0, 0, 0.12, 1.1, 0.12, '#8a6a46'); for (const y of [0.5, 0.95]) g.box(0, y, 1.6, 0.06, 0.1, 3.2, '#a5835a'); });
      this.every(150, s => { const x = this.beside(side, 15); if (!this.spare(s, x, 9)) return; const g = this.put(s, x, 0).solid; /* a tabela with its buffaloes */ for (const z of [-7, 0, 7]) for (const q of [-3, 3]) g.block(q, 0, z, 0.3, 3, 0.3, '#8a6a46'); g.gable(0, 3, 0, 7.6, 1.6, 16, '#8f979d', '#8a6a46'); for (let i = 0; i < 4; i++) { const z = -5 + i * 3.4, c = r() < 0.7 ? '#26221f' : '#efe7d8'; g.ball(0.4, 1.0, z, 1.9, 0.95, 0.85, c, { d: 1 }); g.ball(-0.9, 1.15, z, 0.65, 0.5, 0.4, c, { d: 1 }); for (const a of [-0.2, 1]) for (const b of [-0.25, 0.25]) g.block(a, 0, z + b, 0.16, 0.7, 0.16, c); } }, this.start + 90 + (side > 0 ? 60 : 0));
      this.every(46, s => { if (r() < 0.5 && this.spare(s, this.beside(side, 4), 2)) for (let i = 0; i < 3; i++) this.person(this.put(s + i, this.beside(side, 3.4 + r()), 0.1, side * -1.4).solid, 0, 0); if (r() < 0.6) this.banners(s + 12, this.beside(side, 1.7), side); });
    }
  },

  /* ---------- Oval Maidan Circuit ---------- */
  oval() {
    const { r } = this, T = this.track; this.plain(this.env.ground); this.curbs(4.4); this.line(6.9); this.crowd(4.8);
    /* outside the lap, the old stone of Fort and the curved fronts of Churchgate; inside it, the maidan */
    const ring = (back, make) => this.row(-1, 0, 4, this.end, s => { const d = 18 + r() * 12, x = this.L - back; return this.spare(s + d / 2, x, 13) ? (make(s, d, x), d + 2) : 7; });
    ring(20, (s, d, x) => { const b = this.put(s + d / 2, x), h = 15 + r() * 9; if (s < 620) { this.deco(b, 16, d, h, pick(r, ['#f3ead6', '#f0d9b0', '#e9c7b0', '#cfe0d6', '#f2c9a0']), -1); return; } const t = pick(r, STONE), g = b.solid; this.slab(b, 3, 17, d, h, t, { bare: true }); g.gable(0, h, 0, 18.2, 5, d + 0.8, '#9a4a35', t); g.block(9.3, 0, 0, 2.2, 4, d + 0.2, mixc(t, '#fff', 0.12)); for (let z = -d / 2 + 1.6; z < d / 2 - 0.5; z += 3.2) g.box(10.45, 1.7, z, 0.06, 2.9, 2.3, '#6a5238'); if (r() < 0.4) { g.cyl(6.4, h, d / 2 - 2.4, 4.6, 5, t, { n: 8 }); g.dome(6.4, h + 5, d / 2 - 2.4, 5, 3.4, '#8d3f34'); } });
    this.row(-1, 0, 10, this.end, s => { const d = 22 + r() * 12, x = this.L - 52 - r() * 16; if (!this.spare(s, x, 24)) return 14; this.slab(this.put(s + d / 2, x), r() < 0.35 ? 2 : 0, 18, d, 30 + r() * 50, pick(r, WALLS)); return d + 10 + r() * 20; });
    for (const side of [-1, 1]) this.every(13, s => { const x = this.beside(side, 7.4 + r() * 1.2); if (this.spare(s, x, 5)) this.palmTree(this.put(s, x).solid, 8 + r() * 3, r() - 0.5); });
    this.every(9, s => { const x = this.R + 13 + r() * 9; if (this.spare(s, x, 7) && r() < 0.6) this.tree(this.put(s, x).solid, 7 + r() * 5, undefined, r() < 0.2 ? '#e8542a' : null); });
    this.clockTower(this.put(1010, this.L - 26)); this.stand(130, this.L - 7, -1, 60);
    { const X = [], Z = []; for (const [a, b] of this.path) { X.push(a); Z.push(b); } const cx = X.reduce((a, b) => a + b) / X.length, cz = Z.reduce((a, b) => a + b) / Z.length, free = (x, z, d) => this.path.every(([a, b]) => Math.hypot(a - x, b - z) > d); let n = 0; for (let i = 0; i < 400 && n < 3; i++) { const x = cx + (r() - 0.5) * 420, z = cz + (r() - 0.5) * 420, inside = this.path.reduce((w, [a, b], k) => { const [c, d] = this.path[(k + 1) % this.path.length]; return w + Math.atan2((a - x) * (d - z) - (b - z) * (c - x), (a - x) * (c - x) + (b - z) * (d - z)); }, 0); if (Math.abs(inside) > 5 && free(x, z, 74) && (this.pitch ||= []).every(([a, b]) => Math.hypot(a - x, b - z) > 96)) { this.pitch.push([x, z]); this.cricket(x, z); n++; } } }
    for (const s of [360, 900, 1400]) if (this.spare(s, this.L - 9, 6)) this.hoarding(s, this.L - 9, -1, 7);
  },

  /* ---------- Mahalaxmi Circuit ---------- */
  course() {
    const { r } = this; this.plain(this.env.ground); this.curbs(4.4); this.line(6.9); this.crowd(4.8);
    for (const s of [70, 124, 178, 232, 286]) this.stand(s, this.L - 7, -1, 50);
    /* the horses' own track, white rails and all, just inside the lap */
    const x = this.R + 12; this.strip(0, this.end, [[x, -0.05, '#b98a5a'], [x + 9, -0.05, null]]); for (const q of [x, x + 9]) { this.strip(0, this.end, [[q, 1.15, '#ffffff'], [q + 0.1, 1.05, '#ffffff'], [q, 0.98, null]]); this.every(5, s => this.put(s, q, -0.05).solid.block(0, 0, 0, 0.09, 1.1, 0.09, '#ffffff'), 0); }
    for (let i = 0; i < 9; i++) { const g = this.put(420 + i * 7 + r() * 4, x + 1.5 + r() * 6).solid, c = pick(r, ['#5a3a24', '#3a2418', '#8a5a34', '#e9e2d6']); g.ball(0, 1.35, 0, 0.62, 0.72, 1.9, c, { d: 1 }); g.tube([0, 1.5, -0.8], [0, 2.1, -1.25], 0.36, 0.26, c); g.ball(0, 2.15, -1.45, 0.24, 0.28, 0.62, c, { d: 1 }); for (const [a, b] of [[-0.18, -0.7], [0.18, -0.9], [-0.18, 0.8], [0.18, 0.6]]) g.block(a, 0, b, 0.12, 1.15, 0.14, c); g.ball(0, 2.0, 0.1, 0.34, 0.6, 0.4, pick(r, FLAG), { d: 1 }); g.ball(0, 2.45, -0.05, 0.24, 0.26, 0.26, pick(r, FLAG), { d: 1 }); }
    for (const side of [-1, 1]) { this.every(11, s => { const d = side < 0 ? 9 + r() * 8 : 26 + r() * 10, q = this.beside(side, d); if ((side < 0 && s < 320) || !this.spare(s, q, 7) || r() < 0.25) return; this.tree(this.put(s, q).solid, 7 + r() * 6, undefined, r() < 0.25 ? pick(r, ['#e8542a', '#f2b431', '#e0408a']) : null); }); this.every(36, s => this.banners(s, this.beside(side, 3.5), side)); }
    this.row(-1, 0, 10, this.end, s => { const d = 20 + r() * 12, q = this.L - 46 - r() * 20; if (!this.spare(s, q, 26)) return 16; this.slab(this.put(s + d / 2, q), r() < 0.45 ? 2 : 0, 20, d, 50 + r() * 90, pick(r, WALLS)); return d + 14 + r() * 22; });
    this.row(-1, 0, 30, this.end, s => { const d = 24 + r() * 12, q = this.L - 110 - r() * 50; if (!this.spare(s, q, 30)) return 20; this.slab(this.put(s + d / 2, q), r() < 0.5 ? 2 : 0, 24, d, 90 + r() * 110, pick(r, WALLS)); return d + 24 + r() * 30; });
    for (const s of [700, 1240, 2080]) if (this.spare(s, this.L - 9, 6)) this.hoarding(s, this.L - 9, -1, 7);
  },
};
