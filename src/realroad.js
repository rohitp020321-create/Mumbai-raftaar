/* Every remade road but Marine Drive. The old recipes (world.js, roads.js, tracks.js) still say what stands where; here the pieces they ask for are made of better stuff. */
import * as THREE from '../vendor/three.js';
import { World, ENV } from './world.js';
import { Geo, rgb, mixc } from './geo.js';
import { atlasTex } from './art.js';
import { G, mat } from './realgl.js';
import { Kit, Herd, Stage, CHUNK, UP, HOUSE, HOUSEV, LEAF } from './realkit.js';
import { LAND, LANDV, WALL, STEEL, ROADS, MUD, TUBE, POND, LEFT, LEFTV, FALL, MIST, MISTV, ROADSIDE, MAXLAY, packGround, clouds } from './realland.js';
import { PRE, POST, STEP } from './track.js';
import { rng } from './sim.js';
import { carLight } from './realcar.js';
import { signs as boards } from './realsigns.js';
import { Woods, Bed, TREES, PALMS, GROUPS, cards, rocky, stone } from './realgreen.js';
import { PLACES, SPOTS } from './realplaces.js';
import { horizon } from './realfar.js';

const MED = 1.8, BLOCK = 150, old = World.prototype, lum = c => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* What a colour in an old recipe means on the ground. */
const sort = c => { const [r, g, b] = c, M = Math.max(r, g, b), s = M ? (M - Math.min(r, g, b)) / M : 0, l = lum(c); return s < 0.22 ? l < 0.035 ? 'dark' : 'grey' : g >= r && g > b * 1.12 ? 'green' : b > r && b >= g * 0.9 ? 'blue' : r > g * 1.75 ? 'red' : l > 0.33 ? 'sand' : 'brown'; };
/* Wall paints: flats, lime-washed village houses, painted huts. */
const WALLS = ['#f0e2cc', '#e7c9ad', '#dfe3da', '#f2e6b8', '#d6c2b0', '#e9dcd6', '#c9d6d8', '#eec7a8', '#e3a98c', '#b9cfc0', '#f1ead8', '#d9d4c8'], LIME = ['#e9dcc4', '#8fb7c4', '#e7b98a', '#f0e6d2', '#9cc08a', '#d98c6a', '#f2ede0', '#f0d9a0'], BRIGHT = ['#5fa3b5', '#d98c6a', '#e9c46a', '#8fb996', '#c9b6a0', '#b0606a', '#e6ddcc', '#7f9fc4'];
const USUAL = { green: 0.21, brown: 0.19, red: 0.13, sand: 0.5, grey: 0.27, dark: 0.02, blue: 0.2 };

/* How each road looks: its sky, and which photo stands for which kind of ground. */
const LUSH = [[0, 5, 0.9], [1, 4, 1.15], [5, 1.6, 1.2], [6, 1.1, 1.2], [4, 1, 1], [7, 0.45, 1.8], [8, 0.35, 2.1], [9, 0.05, 5]], DRY = [[3, 5, 1], [2, 2.5, 1.5], [0, 2, 0.85], [11, 0.35, 2.4], [4, 0.5, 0.9]];
const BASE = { pave: 'paving', stone: 'cement', wall: 'panel', rock: 'rock', crag: 'moss', green: 'grass', wood: 'canopy', brown: 'dust', red: 'redmud', sand: 'sand', grey: 'cement', dark: 'tar', blue: 'cement', dry: [1.25, 1.08, 0.8], top: 'tar' };
export const LOOKS = {
  palm: { sky: 'sunrise', places: 'farm', green: 'turf', homes: 'towers', weeds: [[0, 5, 0.85], [2, 2, 1.4], [4, 1, 0.95], [7, 0.3, 1.7], [10, 0.12, 3]], thick: 0.34 },
  sobo: { sky: 'gold', pave: 'flags', green: 'lawn', wood: 'lawn', brown: 'cement', homes: 'stone', places: 'fort clock sport' },
  sealink: { sky: 'noon', pave: 'panel', homes: 'towers glass', places: 'link' },
  ghodbunder: { sky: 'lowcloud', mist: [[-1, 50, 120, 28, 56, 60, 14, 0.5, 90]], places: 'land metro', pave: 'blocks', green: 'lawn', brown: 'redmud', homes: 'towers', weeds: LUSH, thick: 0.6, trees: 9 },
  weh: { sky: 'monsoon', places: 'metro', pave: 'blocks', green: 'lawn', brown: 'redmud', homes: 'towers glass village flats', weeds: LUSH, thick: 0.3 },
  bandra: { sky: 'pink', places: 'farm', pave: 'paving', green: 'turf', homes: 'flats village towers glass' },
  coastal: { sky: 'sunday', places: 'link', pave: 'blocks', green: 'lawn', homes: 'towers glass', weeds: [[0, 3, 0.6], [7, 1, 1.5], [8, 1, 1.6], [4, 1, 0.8]], thick: 0.04 },
  nh48: { sky: 'hot', places: 'land farm', pave: 'cement', green: 'grass', brown: 'dust', top: 'concrete', homes: 'flats village', weeds: DRY, thick: 0.28, trees: 15, leaf: [1.05, 0.98, 0.72] },
  konkan: { sky: 'rainclear', mist: [[-1, 70, 150, 26, 60, 60, 12, 0.42, 120], [1, 70, 150, 26, 60, 60, 12, 0.42, 120]], places: 'land farm', pave: 'redmud', green: 'lawn', brown: 'redmud', homes: 'village', weeds: LUSH, thick: 0.6, trees: 9 },
  ghat: { sky: 'mist', cut: 'cliff', boulder: 'cliff', mist: [[-1, 30, 75, 26, 62, 46, 13, 0.55, 46], [1, 40, 120, -30, -8, 60, 15, 0.6, 42], [1, 150, 320, -30, 20, 130, 34, 0.55, 90]], pave: 'cement', green: 'lawn', rock: 'cliff', brown: 'redmud', homes: 'flats village', weeds: [[1, 4, 1.15], [5, 3, 1.3], [0, 4, 0.9], [6, 0.8, 1.2], [7, 0.3, 1.7], [8, 0.4, 2]], thick: 0.6, trees: 8 },
  atal: { sky: 'blue', places: 'link farm', pave: 'panel', green: 'turf', homes: 'towers village', weeds: [[0, 4, 0.9], [8, 1, 2.2], [10, 0.5, 2.6]], thick: 0.14 },
  samruddhi: { sky: 'storm', places: 'sam farm', pave: 'cement', green: 'grass', brown: 'stony', sand: 'grass', low: 'turf', top: 'concrete', homes: 'flats village towers glass', weeds: [[2, 4, 1.5], [3, 2.2, 1], [0, 3, 0.9], [4, 1.4, 1], [11, 0.15, 2.2]], thick: 0.34, trees: 10 },
  bkc: { sky: 'night', damp: true, pave: 'blocks', green: 'lawn', brown: 'cement', homes: 'glass towers' },
  malabar: { sky: 'dusk', places: 'farm', pave: 'flags', green: 'turf', homes: 'towers flats glass', weeds: [[1, 2, 1], [5, 2, 1.1], [8, 1.4, 1.8], [7, 0.8, 1.6], [0, 3, 0.8]], thick: 0.22, trees: 9 },
  aarey: { sky: 'forest', places: 'farm', pave: 'redmud', green: 'lawn', brown: 'redmud', top: 'mud', weeds: [[1, 4, 1.2], [5, 4, 1.35], [0, 3, 0.95], [6, 1.8, 1.3], [7, 0.4, 1.8], [8, 0.6, 2.1], [4, 0.6, 1]], thick: 0.75, trees: 8 },
  oval: { sky: 'sunday', pave: 'flags', green: 'lawn', brown: 'dust', homes: 'stone towers glass flats', places: 'clock sport' },
  course: { sky: 'sunday', pave: 'blocks', green: 'lawn', brown: 'dust', homes: 'towers glass', places: 'sport' },
};

/* The old shape builder, except that it can be told to leave things out: once a library building stands on a plot, the recipe's own boxes for it are skipped. */
class Quiet extends Geo {
  add(...a) { if (!this.off) super.add(...a); } loft(...a) { if (!this.off) super.loft(...a); } tri(...a) { if (!this.off) super.tri(...a); } quad(...a) { if (!this.off) super.quad(...a); }
}
/* One stretch's leftover shapes. Flat pieces laid straight into the world are ground, and go to the ground builder. */
class Patch extends Quiet {
  constructor(world, s) { super(); this.world = world; this.s = s; }
  ball(x, y, z, sx, sy, sz, c, o) { if (this.off || o?.d === 0 && !o.glow && this.world.wild(this, x, y, z, sx, sy, sz, rgb(c))) return; super.ball(x, y, z, sx, sy, sz, c, o); }
  quad(a, b, c, d, col, glow = 0, uv) { if (this.off) return; const e = this.base.elements; if (!glow && e[0] === 1 && !e[12] && !e[13] && !e[14]) this.world.tile(this.s, a, b, c, d, rgb(col), this.shine); else super.quad(a, b, c, d, col, glow, uv); }
}
/* One stretch's walls and small built things, placed like the old shapes. */
class Lot extends Kit {
  constructor() { super(); this.base = new THREE.Matrix4(); }
  at(p, h = 0) { this.base.makeRotationY(-h).setPosition(p.x, p.y, p.z); return this; }
  v(p, n, u, w, t, ao) { const e = this.base.elements; return super.v([e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]], [e[0] * n[0] + e[4] * n[1] + e[8] * n[2], e[1] * n[0] + e[5] * n[1] + e[9] * n[2], e[2] * n[0] + e[6] * n[1] + e[10] * n[2]], u, w, t, ao); }
}

export class RealRoad extends Stage {
  constructor(track, store, sky) {
    super(); const route = track.route, loop = track.loop, HW = track.half, two = !!route.oncoming; Object.assign(this, { track, route, store, sky, env: ENV[route.id], look: { ...BASE, ...LOOKS[route.id] }, group: new THREE.Group(), blocks: [], own: [], movers: [], herds: [], spots: [], halos: [], sheets: new Map(), flock: new Map(), patches: [], layers: [], posts: [], glowers: [], parked: [], falls: [], spray: [], swap: SPOTS[route.id], tunnels: [], woods: new Woods(), beds: new Map(), plots: [], stones: [[], [], []], tris: 0, dim: 0, HW, MX: HW + MED / 2, L: -HW, R: two ? HW * 3 + MED : HW, start: loop ? 0 : -PRE, stop: loop ? track.len : track.len + POST, end: loop ? track.len : track.len + POST - 30 });
    const seed = route.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7); this.r = rng(seed); this.q = rng(seed + 1); for (let s = this.start; s < this.stop; s += BLOCK) this.blocks.push({ s, solid: new Patch(this, s), sign: new Quiet(true), lot: new Lot(), pool: new Geo(true), fac: [0, 1, 2, 3].map(() => new Geo(true)) });
    this.trace(); this.lights(); this.surfaces(); this[route.id](); this.furniture(); this.flat = null; this.extras?.[route.id]?.call(this); this.roads(); if (this.env.sea) Stage.prototype.water.call(this); this.bake(); for (const h of this.flock.values()) if (h.at.length) h.done(); Stage.prototype.halos.call(this);
    const w = this.way, far = horizon(route.id, loop ? 0 : Math.atan2(w.x[w.n - 1] - w.x[0], w.z[0] - w.z[w.n - 1]), this.fog, this.look); if (far) { this.keep(...far.userData.trash); this.group.add(far); }
    const b = this.tunnels.flat(); ROADSIDE.uBore.value.set(b[0] ?? 1e7, b[1] ?? -1e7, b[2] ?? 1e7, b[3] ?? -1e7);
  }

  /* ---------- where things are ---------- */
  trace() { const T = this.track, n = Math.ceil((this.stop - this.start) / 5) + 1, w = this.way = { n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), h: new Float32Array(n) }, q = {}; for (let i = 0; i < n; i++) { T.at(this.start + i * 5, q); w.x[i] = q.x; w.y[i] = q.y; w.z[i] = q.z; w.h[i] = q.h; } }
  /* Metres along and across of a place in the world, searched for from a little before s. */
  where(x, z, s, back = 60, ahead = 220) {
    const w = this.way, c = Math.round((s - this.start) / 5), loop = this.track.loop, at = i => loop ? ((i % w.n) + w.n) % w.n : clamp(i, 0, w.n - 1); let best = 1e18, k = 0; const look = i => { const j = at(i), a = x - w.x[j], b = z - w.z[j], d = a * a + b * b; if (d < best) { best = d; k = i; } }; for (let i = c - back / 5; i <= c + ahead / 5; i += 3) look(i); for (let i = k - 2, e = k + 2; i <= e; i++) look(i);
    const j = at(k), h = w.h[j], a = x - w.x[j], b = z - w.z[j]; return { s: this.start + j * 5 + a * Math.sin(h) - b * Math.cos(h), x: a * Math.cos(h) + b * Math.sin(h), y: w.y[j] };
  }
  /* The stretch s is on, ready to draw: whatever was told to be left out before is over. */
  block(s) { const { track: T } = this, b = this.blocks[clamp(Math.floor(((T.loop ? ((s % T.len) + T.len) % T.len : s) - this.start) / BLOCK), 0, this.blocks.length - 1)]; b.solid.off = b.sign.off = false; return b; }
  put(s, x, y = 0, turn = 0) { const b = this.block(s); this.hand = x < (this.L + this.R) / 2 ? -1 : 1; const p = this.track.pos(s, x, y); if (this.flat) p.y = y + this.flat(s); for (const g of [b.solid, b.sign, b.lot, b.pool, ...b.fac]) g.at(p, p.h + turn); this.swap?.(s, x, y, turn, b); return b; }
  /* Plots side by side. Remembers where the one being built begins. */
  row(side, back, s0, s1, f) { old.row.call(this, side, back, s0, s1, s => { this.rowS = s; return f(s); }); }
  /* A place relative to whatever the recipe is building just now. */
  putAt(g, x = 0, y = 0, z = 0, turn = 0, size = 1) { return g.base.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, turn), new THREE.Vector3(size, size, size))); }
  every(gap, f, s0 = this.start + 20, s1 = this.end) { for (let s = s0, i = 0; s < s1; s += gap, i++) f(s, i); }
  halo(b, x, y, z, size, col, k) { if (b.elements) super.halo(b, x, y, z, size, col, k); else super.halo(b.solid.base, x, y, z, size * 0.29, rgb(col).map(Math.sqrt), 1); }
  many(name, to, o, key = name) { let h = this.flock.get(key); if (!h) this.flock.set(key, h = this.herd(name, to, o)); return h; }
  layer(name) { let i = this.layers.indexOf(name); if (i < 0) { if (this.layers.length >= MAXLAY) return 0; i = this.layers.push(name) - 1; } return i; }
  some(list) { return list[(this.q() * list.length) | 0]; }

  /* ---------- materials ---------- */
  surfaces() {
    const t = this.store, v = x => ({ value: x }), wet = this.route.wet ? { WET: '', RAIN: '' } : this.look.damp ? { WET: '' } : {}; this.fog = t.clouds ||= clouds(); this.side = { ...ROADSIDE, tV: v(this.fog) };
    const left = (o, d = {}) => this.keep(mat(LEFT, { ...this.side, tC: v(t.plasterC), ...o }, { vert: LEFTV, set: { side: THREE.DoubleSide }, defines: d })); this.mats = { ...this.paints(t.prints), solid: left({}), sign: left({ tS: v(null) }, { SIGN: '' }) }; this.keep(t.boards = boards(this.route)); this.mats.front = this.keep(mat(HOUSE, { tC: v(t.plasterC), tW: v(t.froC), tL: v(t.froL), uTower: v(t.frontTowers), tP: v(t.prints), tS: v(t.boards) }, { vert: HOUSEV, defines: { FRONTS: '' } })); this.mats.body = this.mats.solid; this.wet = wet;
    const leafy = d => this.keep(mat(LEAF, { tF: v(t.leaf) }, { vert: HOUSEV, defines: { WIND: '.09', ...d }, set: { side: THREE.DoubleSide, alphaToCoverage: true } })); this.mats.leaf = leafy({ HUES: '' }); this.mats.bloom = leafy({ BLOOM: '' });
  }
  grounds() {
    const t = this.store, v = x => ({ value: x }), { look, HW, MX, wet, side } = this, two = { set: { side: THREE.DoubleSide }, vert: LANDV, defines: wet }; if (!this.layers.length) this.layer('cement'); if (look.top === 'mud') { this.layer('redmud'); this.layer(look.green); this.layer('stony'); } const P = packGround(this.layers, t.ground, t.earth); this.keep(P.c, P.n);
    const stack = { ...side, tG: v(P.c), tN: v(P.n), uLay: v(P.lay), uMean: v(P.mean) }, rows = this.rows(), ways = { ...side, uRow: v(rows), uRoad: v(new THREE.Vector4(HW, MX * 2, this.route.oncoming ? MX : 1e6, 0)), uLanes: v(this.route.lanes), tA: v(t.asphalt), tW: v(t.wear), uEye: this.eye = v(new THREE.Vector3()), ...carLight };
    this.stack = stack; Object.assign(this.mats, { land: this.keep(mat(LAND, { ...stack, uDry: v(new THREE.Vector3(...look.dry)) }, two)), wall: this.keep(mat(WALL, stack, two)), steel: this.keep(mat(STEEL, side, { ...two, defines: {} })), tube: this.keep(mat(TUBE, { ...side, tC: v(t.plasterC) }, { ...two, defines: {} })), pond: this.keep(mat(POND, { tN: v(this.ripple()) }, { ...two, defines: {} })), road: look.top === 'mud' ? this.keep(mat(MUD, { ...stack, ...carLight, uEye: this.eye, uRoad: ways.uRoad, uTwo: v(new THREE.Vector3(this.layer('redmud'), this.layer(look.green), this.layer('stony'))) }, { vert: LANDV })) : this.keep(mat(ROADS, ways, { vert: LANDV, defines: { ...wet, ...(look.top === 'concrete' ? { CONCRETE: '' } : {}) } })) });
  }
  ripple() { const t = this.store; return t.waves ||= Stage.waves(); }
  /* Street lamps stand in rows. The road shader lights the four longest rows by itself, everything else gets its light here. */
  rows() {
    const R = new Map(); for (const p of this.posts) { const k = Math.round(p.a); if (p.a < this.L - 9 || p.a > this.R + 9) continue; if (!R.has(k)) R.set(k, []); R.get(k).push(p); } const out = [...R.values()].filter(l => l.length > 3).sort((a, b) => b.length - a.length).slice(0, 4).map(l => { const s = l.map(p => p.s).sort((a, b) => a - b), d = s.slice(1).map((x, i) => x - s[i]).sort((a, b) => a - b), gap = d[d.length >> 1]; return new THREE.Vector4(l[0].a, gap, s[0], 1); }); while (out.length < 4) out.push(new THREE.Vector4(0, 30, 0, 0)); return out;
  }
  lampAt() { const C = 30, grid = new Map(); for (const p of this.posts) { const k = `${Math.floor(p.x / C)},${Math.floor(p.z / C)}`; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p); } return (x, z) => { let e = 0; const i = Math.floor(x / C), j = Math.floor(z / C); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const p of grid.get(`${i + a},${j + b}`) || []) { const k = 90 / (90 + 0.85 * ((p.x - x) ** 2 + (p.z - z) ** 2)); e += k * k; } return e / 1.5; }; }

  /* ---------- ground ---------- */
  tile(s, a, b, c, d, col, shine = 0) { this.patches.push({ s, q: [a, b, c, d], col, shine, plot: !!this.plot }); }
  soil(col, up, off, plot, deep) { const k = this.look, n = sort(col); if (deep && k.low && n === 'green' && up > 0.5) return k.low; if (plot) return n === 'green' ? 'paddy' : n === 'brown' || n === 'red' ? k.red : k.sand; if (n === 'grey' && k.cut && up < 0.7 && off > 1) return k.cut; if (n === 'green') return up < 0.5 ? k.crag : off > 30 ? k.wood : k.green; return up < 0.62 && n !== 'grey' && n !== 'dark' ? k.rock : k[n]; }
  soils() {
    const C = new Map(), key = p => ((Math.round(p[0] * 10) + 2e5) * 16384 + Math.round(p[1] * 10) + 8000) * 524288 + Math.round(p[2] * 10) + 2e5, list = [];
    for (const t of this.patches) {
      const [a, b, c, d] = t.q, x = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], y = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n); if (l < 0.02) continue; const mx = (a[0] + b[0] + c[0] + d[0]) / 4, mz = (a[2] + b[2] + c[2] + d[2]) / 4, w = this.where(mx, mz, t.s); t.at = w.s;
      t.off = w.x < this.L ? this.L - w.x : w.x > this.R ? w.x - this.R : 0; const sg = n[1] < 0 ? -1 : 1; t.flip = sg < 0; t.n = n.map(v => v / l * sg); if (t.shine > 0.7) { t.pond = true; list.push(t); continue; }
      const cls = sort(t.col); t.k = this.layer(this.soil(t.col, t.n[1], t.off, t.plot, w.y - t.q[0][1] > 7)); const f = clamp(0.45 + 0.55 * lum(t.col) / USUAL[cls], 0.6, 1.5); t.t = f; t.w = t.q.map(p => { const k = key(p); let e = C.get(k); if (!e) C.set(k, e = { n: [0, 0, 0], t: 0, c: 0, w: {} }); for (let i = 0; i < 3; i++) e.n[i] += t.n[i]; e.t += f; e.c++; e.w[t.k] = (e.w[t.k] || 0) + 1; return e; }); list.push(t);
    }
    for (const t of list) {
      const g = this.sheet(t.pond ? 'pond' : 'land', t.at), steep = t.n[1] < 0.6, P = t.q; g.m ||= []; let A = t.k, B = t.k; if (!t.pond && !t.plot) { const sum = {}; for (const e of t.w) for (const k in e.w) if (+k !== t.k) sum[k] = (sum[k] || 0) + e.w[k]; let best = 0; for (const k in sum) if (sum[k] > best) { best = sum[k]; B = +k; } if (B < A) [A, B] = [B, A]; }
      const ix = P.map((p, i) => {
        if (t.pond) { g.m.push(0, 0, 0, 0); const c = t.col.map(v => Math.min(1, v * 0.5)); return g.v(p[0], p[1], p[2], 0, 1, 0, p[0], p[2], c, 1); }
        const e = t.w[i], l = Math.hypot(...e.n) || 1, m = e.n.map(v => v / l), same = !t.plot && m[0] * t.n[0] + m[1] * t.n[1] + m[2] * t.n[2] > 0.45, n = same ? m : t.n, f = (t.plot ? t.t : e.t / e.c) / 2, wa = e.w[A] || 0, wb = e.w[B] || 0, mix = A === B ? 0 : wb / Math.max(wa + wb, 1e-6); g.m.push(A, B, mix * 255, 0); const u = steep ? this.where(p[0], p[2], t.at - 20, 20, 60).s : p[0]; return g.v(p[0], p[1], p[2], n[0], n[1], n[2], u, steep ? p[1] : p[2], [f, f, f], 1);
      }), D = (i, j) => Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1], P[i][2] - P[j][2]), T = D(0, 2) <= D(1, 3) ? [0, 1, 2, 0, 2, 3] : [0, 1, 3, 1, 2, 3]; t.tri = T; for (let i = 0; i < 6; i += 3) g.i.push(ix[T[i]], ix[T[i + (t.flip ? 2 : 1)]], ix[T[i + (t.flip ? 1 : 2)]]);
    }
    this.sow(list); this.pour(list); this.patches = [];
  }

  /* Scatter plants over the ground tiles beside the road, thick near it and thinner further off. */
  sow(list) {
    const { weeds: W, thick = 0.4, green, wood, brown, red, rock, crag } = this.look, q = this.q, grid = new Map(), C = 24; for (const [x, z, r] of this.plots) for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) { const k = `${i},${j}`; if (!grid.has(k)) grid.set(k, []); grid.get(k).push([x, z, r]); }
    const kind = { [green]: 1, [wood]: 1, [crag]: 0.55, [rock]: 0.22, [brown]: 0.16, [red]: 0.16 }, sum = W?.reduce((a, w) => a + w[1], 0), pick = () => { let k = q() * sum; for (const w of W) if ((k -= w[1]) < 0) return w; return W[0]; };
    for (const t of list) {
      const name = this.layers[t.k], P = t.q; if (t.pond || t.off > 46 || this.inTunnel(t.at, 4)) continue; const A = (a, b, c) => Math.hypot((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2, area = A(P[0], P[1], P[2]) + A(P[0], P[2], P[3]), at = (u, v) => [0, 1, 2].map(i => (P[0][i] * (1 - u) + P[1][i] * u) * (1 - v) + (P[3][i] * (1 - u) + P[2][i] * u) * v);
      if (t.plot) { if (name !== 'paddy' || t.off > 40) continue; const d = [P[3][0] - P[0][0], P[3][2] - P[0][2]], l = Math.hypot(...d), w = Math.hypot(P[1][0] - P[0][0], P[1][2] - P[0][2]), yaw = Math.atan2(d[1], d[0]), n = Math.round(w / 1.25), m = Math.max(1, Math.round(l / 3.8)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = at((i + 0.5 + (q() - 0.5) * 0.3) / n, (j + 0.5) / m); this.sprout(p[0], p[1] - 0.04, p[2], 0.86 + q() * 0.2, 12, yaw + (q() - 0.5) * 0.08, true); } continue; }
      if (!W || !kind[name] || this.walled && t.off < 5.5 && t.n[1] < 0.75) continue; const many = area * thick * kind[name] * (t.off < 9 ? 1 : Math.exp(-(t.off - 9) / 13)); for (let i = Math.floor(many + q()); i > 0; i--) {
        const p = at(q(), q()), w = this.where(p[0], p[2], t.at, 30, 30); if (w.x > this.L - 0.35 && w.x < this.R + 0.35) continue; const near = grid.get(`${Math.floor(p[0] / C)},${Math.floor(p[2] / C)}`); if (near && near.some(([x, z, r]) => (x - p[0]) ** 2 + (z - p[2]) ** 2 < r * r)) continue;
        const [cell, , size] = pick(), edge = Math.min(Math.abs(w.x - this.L), Math.abs(w.x - this.R)), dry = kind[name] < 0.2; this.sprout(p[0], p[1] - 0.05, p[2], (dry && cell < 2 ? 0.7 : 1) * size * (0.7 + q() * 0.6) * Math.min(1, 0.4 + edge * 0.35), dry && cell !== 11 && q() < 0.5 ? 3 : cell); }
    }
  }
  /* ---------- things pulled along the road ---------- */
  /* Points are [x, y, openness, y is absolute]. */
  ribbon(key, s0, s1, pts, { layer, code = 0, tint = [1, 1, 1], smooth = false, step = STEP, u0 = 0 } = {}) {
    const T = this.track, q = {}, n = pts.length, N = [], U = [u0], la = layer ? this.layer(layer) : code, co = layer ? code : 0, t = tint.map(v => Math.min(1, v / 2)); let run = 0, mid = 0; for (let i = 0; i < n; i++) { mid += pts[i][0]; if (i) { U.push(U[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); run += pts[i][0] - pts[i - 1][0]; } } const sg = Math.abs(run) > 0.02 ? Math.sign(run) : mid < 0 ? -1 : 1;
    for (let i = 0; i < n - 1; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; N.push([-(b[1] - a[1]) / l * sg, (b[0] - a[0]) / l * sg]); }
    for (let c0 = s0; c0 < s1 - 0.01;) {
      const c1 = Math.min(s1, this.start + (Math.floor((c0 - this.start) / CHUNK + 1e-6) + 1) * CHUNK), g = this.sheet(key, c0 + 0.01), rows = Math.max(1, Math.round((c1 - c0) / step)), per = smooth ? n : (n - 1) * 2, base = g.c; g.m ||= [];
      for (let j = 0; j <= rows; j++) { const s = c0 + (c1 - c0) * j / rows; T.at(s, q); const cs = Math.cos(q.h), sn = Math.sin(q.h), put = (i, m) => { const p = pts[i]; g.m.push(la, co, 0, 0); g.v(q.x + cs * p[0], p[3] ? p[1] : q.y + p[1], q.z + sn * p[0], cs * m[0], m[1], sn * m[0], U[i], s, t, p[2] ?? 1); };
        if (smooth) for (let i = 0; i < n; i++) { const a = N[Math.max(0, i - 1)], b = N[Math.min(n - 2, i)], l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1; put(i, [(a[0] + b[0]) / l, (a[1] + b[1]) / l]); } else for (let i = 0; i < n - 1; i++) { put(i, N[i]); put(i + 1, N[i]); } }
      for (let j = 0; j < rows; j++) for (let i = 0; i < n - 1; i++) { const a = base + j * per + (smooth ? i : i * 2), b = a + per; if (sg < 0) g.i.push(a, b, b + 1, a, b + 1, a + 1); else g.i.push(a, b + 1, b, a, a + 1, b + 1); } c0 = c1;
    }
  }
  /* A photo tinted towards a recipe's colour, never all the way. */
  hue(col, layer, k = 0.55) { const m = this.store.earth[layer]?.mean || [0.3, 0.3, 0.3], l = lum(col), c = col.map(v => l + (v - l) * k); return c.map((v, i) => clamp(v * 0.85 / Math.max(m[i], 0.02), 0.2, 1.95)); }
  strip(s0, s1, pts, o = {}) {
    const step = o.step || STEP, T = this.track; if (pts.length > 20) this.crops(s0, s1, pts);
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1], c = p[2]; if (!c) continue; const A = [p[0], p[1], 1, p[3]], B = [q[0], q[1], 1, q[3]], w = Math.abs(q[0] - p[0]), h = Math.abs(q[1] - p[1]);
      if (Array.isArray(c) && typeof c[0] === 'string') { const a = rgb(c[0]), n = sort(a), z = rgb(c[1]); if (Math.max(...a.map((v, j) => Math.abs(v - z[j]))) < 0.12) { const pave = w > 0.8 && w > h ? this.look.pave : this.look.stone; this.ribbon('wall', s0, s1, [A, B], { layer: pave, tint: this.hue(a, pave, 0.25).map(v => 0.6 + v * 0.4), step }); continue; } this.ribbon('wall', s0, s1, [A, B], { layer: this.look.stone, code: n === 'grey' ? 2 : n === 'red' ? 3 : 1, step }); continue; }
      const col = rgb(c), n = sort(col);
      if (this.boring) { this.ribbon('tube', s0, s1, [A, B], { code: h > w * 3 || lum(col) > 0.6 ? 1 : 0, tint: col.map(v => v * 1.1), step: 5, u0: i * 1.3 }); continue; }
      if (o.glow) { const a = {}, b = {}; for (let s = s0; s < s1 - 0.01; s += step) { const g = this.block(s).solid, at = (e, k) => [e.x + Math.cos(e.h) * k[0], k[3] ? k[1] : e.y + k[1], e.z + Math.sin(e.h) * k[0]]; g.base.identity(); T.at(s, a); T.at(Math.min(s1, s + step), b); g.quad(at(a, A), at(a, B), at(b, B), at(b, A), col, o.glow); } continue; }
      if (n === 'green' || (n === 'brown' || n === 'red' || n === 'sand') && w > 2.4 && w > h) { const a = {}, b = {}, at = (e, k) => [e.x + Math.cos(e.h) * k[0], k[3] ? k[1] : e.y + k[1], e.z + Math.sin(e.h) * k[0]], cuts = Math.max(1, Math.ceil(w / 22)), mid = k => [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, 1, A[3]]; for (let s = s0; s < s1 - 0.01; s += step) { T.at(s, a); T.at(Math.min(s1, s + step), b); for (let j = 0; j < cuts; j++) { const k = mid(j / cuts), m = mid((j + 1) / cuts); this.tile(s, at(a, k), at(a, m), at(b, m), at(b, k), col); } } continue; }
      const layer = n === 'dark' ? 'tar' : w > 1.6 && w > h && h < 0.3 && !o.plain ? this.look.grey : this.look.wall; this.ribbon('wall', s0, s1, [[A[0], A[1], h > w && A[1] < B[1] ? 0.7 : 1, A[3]], [B[0], B[1], h > w && B[1] < A[1] ? 0.7 : 1, B[3]]], { layer, tint: this.hue(col, layer), step: Math.min(step, 10) });
    }
  }
  /* Ploughed strips with a ridge every second point: what grows on them follows from their colours. */
  crops(s0, s1, pts) {
    const q = this.q, e = {}, T = this.track, c = pts.map(p => p[2] && rgb(p[2])), top = c[1] && sort(c[1]) !== 'brown' ? c[1] : c[2]; if (!top) return; const kind = top[0] > top[1] * 0.9 && top[1] > 0.3 ? 15 : sort(top) !== 'green' ? -1 : top[1] > 0.36 ? 14 : 13; if (kind < 0) return;
    for (let i = 1; i < pts.length - 1; i += 2) { const x = pts[i][0], off = x < this.L ? this.L - x : x - this.R; if (off > 34) break; for (let s = s0 + 1.9; s < s1 - 1; s += 3.8) { T.pos(s, x + (q() - 0.5) * 0.2, pts[i][1] - 0.03, e); this.sprout(e.x, e.y, e.z, (kind === 14 ? 0.8 : 1.05) * (0.9 + q() * 0.2), kind, e.h - Math.PI / 2, true); } }
  }
  /* A kerb stone with a rounded edge, then the pavement. */
  kerb(side, w, col, s0 = this.start, s1 = this.end) {
    if (Array.isArray(col)) col = col[0]; const x = side < 0 ? this.L : this.R, k = side, h = 0.2, { look } = this, code = 2; this.ribbon('wall', s0, s1, [[x, 0, 0.5], [x + k * 0.012, h - 0.05, 0.9], [x + k * 0.06, h, 1], [x + k * 0.34, h, 1]], { layer: look.stone, code }); if (w > 0.5) this.ribbon('wall', s0, s1, [[x + k * 0.34, h, 1], [x + k * w * 0.6, h, 1], [x + k * w, h, 0.8]], { layer: look.pave, tint: this.hue(rgb(col), look.pave, 0.25).map(v => 0.6 + v * 0.4) }); this.ribbon('wall', s0, s1, [[x + k * w, h, 0.8], [x + k * w, -0.06, 0.5]], { layer: look.stone });
  }
  median(col, plants = true) {
    const a = this.HW, b = a + MED, h = 0.3, { look, start: s0, end: s1 } = this, edge = (x, k) => [[x, 0, 0.5], [x + k * 0.015, h - 0.05, 0.9], [x + k * 0.06, h, 1], [x + k * 0.24, h, 1], [x + k * 0.25, h - 0.06, 0.6]]; this.ribbon('wall', s0, s1, edge(a, 1), { layer: look.stone, code: 1 }); this.ribbon('wall', s0, s1, edge(b, -1), { layer: look.stone, code: 1 }); this.ribbon('wall', s0, s1, [[a + 0.24, h - 0.05, 0.6], [this.MX, h + 0.02, 1], [b - 0.24, h - 0.05, 0.6]], plants ? { layer: look.brown, tint: [0.6, 0.6, 0.6] } : { layer: look.stone }); if (plants) this.hedge(this.MX, s0 + 2, s1 - 2);
  }
  /* Low bushes in a row: crossed pictures, a few triangles each. */
  hedge(x0, s0, s1, { y = 0.28, tall = 1, wide = 0.5, gap = 0.62, bare = -1.15 } = {}) {
    const r = this.q, T = this.track, q = {}; for (let s = s0; s < s1; s += gap + r() * 0.3) {
      if (this.inTunnel(s, 3) || Math.sin(s * 0.11) + Math.sin(s * 0.037 + 2) < bare) continue; const x = x0 + (r() - 0.5) * wide, g = this.sheet('bush', s), h = (0.55 + r() * 0.42) * tall, w = (0.62 + r() * 0.35) * (0.6 + tall * 0.4), u = r() < 0.5 ? 0 : 0.5, t = 0.72 + r() * 0.28, a0 = r() * 3.14; T.at(s, q); const cs = Math.cos(q.h), sn = Math.sin(q.h), X = q.x + cs * x, Y = q.y + y, Z = q.z + sn * x; g.m ||= [];
      for (let i = 0; i < 3; i++) { const a = a0 + i * 1.047, dx = Math.cos(a) * w, dz = Math.sin(a) * w, b = g.c, f = r() < 0.5; for (const [e, k] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const l = Math.hypot(e * dx * 0.7, 0.55 + k * 0.5, e * dz * 0.7); g.v(X + e * dx, Y + k * h, Z + e * dz, e * dx * 0.7 / l, (0.55 + k * 0.5) / l, e * dz * 0.7 / l, u + 0.004 + (f ? 1 - e : 1 + e) / 2 * 0.492, 0.3387 + k * 0.3187, [t, t, t], 0.45 + k * 0.55); g.m.push(7, 0, 0, 0); } g.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    }
  }
  barrier() { const a = this.HW, b = a + MED, W = { layer: this.look.wall, tint: [0.95, 0.94, 0.9] }; this.ribbon('wall', this.start, this.end, [[a, 0, 0.6], [a + 0.18, 0.1, 0.8], [a + 0.32, 0.36, 1], [a + 0.4, 0.86, 1], [a + 0.62, 0.88, 1], [a + 0.66, 0.1, 0.35], [b - 0.66, 0.1, 0.35], [b - 0.62, 0.88, 1], [b - 0.4, 0.86, 1], [b - 0.32, 0.36, 1], [b - 0.18, 0.1, 0.8], [b, 0, 0.6]], W); }
  /* Steel crash rail: a folded beam on posts. */
  guard(side, s0 = this.start, s1 = this.end) {
    const x = this.out(side, 0.35), k = -side, P = [[0, 0.45], [0.035, 0.47], [0.085, 0.52], [0.085, 0.575], [0.02, 0.63], [0.02, 0.665], [0.085, 0.72], [0.085, 0.775], [0.035, 0.83], [0, 0.85]]; this.ribbon('steel', s0, s1, P.map(([a, y]) => [x + k * a, y, 1]), { smooth: true, tint: [0.62, 0.64, 0.66] }); const h = this.thing('railpost', () => { const g = new Kit(); g.kind = 5; g.box(-0.05, 0.05, 0, 0.82, -0.06, 0.06, [0.3, 0.31, 0.32]); return g; }, 130); this.every(4, s => h.add(this.spot(s, x + side * 0.07)), s0 + 2, s1);
  }
  /* A small thing built here once and repeated. */
  thing(name, make, far, o = {}) { let h = this.flock.get(name); if (!h) { const geo = this.keep(make().build()); this.flock.set(name, h = new Herd(this, this.mats.house, [{ geo, to: far, shadow: true }, ...(o.mirror ? [{ geo, to: o.mirror, mirror: true }] : [])])); } return h; }
  /* Water down a slope. path: places from the top down. It is laid on the ground once that is finished. */
  cascade(path, w) { this.falls.push([path, w]); }
  /* Height of the finished ground at a place in the world, the one nearest to y. */
  floor(list) {
    const C = 10, G = new Map(); for (const t of list) { if (t.pond) continue; const X = t.q.map(p => p[0]), Z = t.q.map(p => p[2]); for (let i = Math.floor(Math.min(...X) / C); i <= Math.floor(Math.max(...X) / C); i++) for (let j = Math.floor(Math.min(...Z) / C); j <= Math.floor(Math.max(...Z) / C); j++) { const k = i * 65536 + j; if (!G.has(k)) G.set(k, []); G.get(k).push(t); } }
    return (x, z, y, reach = 14) => { let best = null, off = reach; for (const t of G.get(Math.floor(x / C) * 65536 + Math.floor(z / C)) || []) for (let i = 0; i < 6; i += 3) { const a = t.q[t.tri[i]], b = t.q[t.tri[i + 1]], c = t.q[t.tri[i + 2]], d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-6) continue; const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d; if (u < -0.002 || v < -0.002 || u + v > 1.002) continue; const h = a[1] * u + b[1] * v + c[1] * (1 - u - v); if (Math.abs(h - y) < off) { off = Math.abs(h - y); best = h; } } return best; };
  }
  /* The waterfalls, hugging the rock: wet stone at the edges, a sheet of water, and a looser one flung clear of it, with spray at the foot. */
  pour(list) {
    if (!this.falls.length) return; const at = this.floor(list), q = this.q, E = [-1, -0.62, -0.28, 0, 0.28, 0.62, 1], m = E.length, F = this.keep(mat(FALL, { tV: { value: this.fog } }, { set: { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 } }));
    const lie = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(); for (const s of this.stones) for (const [M] of s) { const e = M.elements, x = e[12], z = e[14], h = at(x, z, e[13], 30); if (h === null) continue; const u = at(x + 1, z, h) ?? h, v = at(x, z + 1, h) ?? h; e[12] = e[13] = e[14] = 0; M.premultiply(lie.makeRotationFromQuaternion(turn.setFromUnitVectors(UP, up.set(h - u, 1, h - v).normalize()))); M.setPosition(x - up.x * 0.3, h - up.y * 0.3, z - up.z * 0.3); } /* boulders settle into the slope */
    for (const [path, w] of this.falls) {
      const P = [], ph = q() * 6; let run = 0; path.forEach((a, i) => { const b = path[i + 1]; if (!b) { P.push([...a, run]); return; } const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / 1.3)); for (let j = 0; j < n; j++) P.push([...a.map((v, k) => v + (b[k] - v) * j / n), run + l * j / n]); run += l; }); const N = P.length, p = [], uv = [], ix = [];
      for (const top of [0, 1]) P.forEach(([x, y, z, rx, rz, r], i) => { const k = w * (0.36 + 0.64 * i / N) * (1 + 0.16 * Math.sin(r * 0.37 + ph)) * (top ? 0.62 : 1.3), o = w * (0.18 * Math.sin(r * 0.19 + ph * 2) + 0.07 * Math.sin(r * 0.6 + ph)); E.forEach((e, j) => { const X = x + rx * (o + e * k), Z = z + rz * (o + e * k); p.push(X, at(X, Z, y) ?? y, Z); uv.push((e + 1) / 2 + top * 2, r + top * 9); if (i && j) { const c = (top * N + i) * m + j; ix.push(c - m - 1, c - m, c, c - m - 1, c, c - 1); } }); });
      const g = this.keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const A = g.attributes.position, B = g.attributes.normal; for (let i = 0; i < A.count; i++) { const k = B.getY(i) < 0 ? -1 : 1, e = E[i % m], l = i < N * m ? 0.10 : 0.34 + 0.3 * (1 - e * e); B.setXYZ(i, B.getX(i) * k, B.getY(i) * k, B.getZ(i) * k); A.setXYZ(i, A.getX(i) + B.getX(i) * l, A.getY(i) + B.getY(i) * l, A.getZ(i) + B.getZ(i) * l); } g.computeBoundingSphere();
      const M = new THREE.Mesh(g, F); M.renderOrder = 3; M.userData.far = 900; this.group.add(M); this.meshes.push(M); const e = P[N - 1], c = P[(N * 0.72) | 0]; this.spray.push([e[0], e[1] + w * 0.35, e[2], w * 1.5, w * 0.62, 0.62, q(), 0.10], [e[0], e[1] + w * 0.8, e[2], w * 2.1, w * 1.1, 0.34, q(), 0.07], [c[0], c[1] + 1, c[2], w * 1.3, w * 0.9, 0.26, q(), 0.08]);
    }
  }
  /* Spray at the falls, and mist that hangs about the hills where the look asks for it: [side, from, to, low, high, wide, tall, thick, every, (start, end)], in metres from the road's edge and above it. */
  mists() {
    const q = this.q, S = this.spray, o = {}; for (const [k, x0, x1, y0, y1, w, h, a, gap, s0 = this.start + 20, s1 = this.end] of this.look.mist || []) for (let s = s0 + q() * gap; s < s1; s += gap * (0.6 + q() * 0.8)) { if (this.inTunnel(s, 20)) continue; this.track.pos(s, this.out(k, x0 + (x1 - x0) * q()), y0 + (y1 - y0) * q(), o); S.push([o.x, o.y, o.z, w * (0.7 + q() * 0.6), h * (0.7 + q() * 0.6), a * (0.6 + q() * 0.5), q(), 0.004 + q() * 0.004]); }
    if (!S.length) return; const g = this.keep(new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('spot', new THREE.InstancedBufferAttribute(Float32Array.from(S.flatMap(v => v.slice(0, 4))), 4)); g.setAttribute('kind', new THREE.InstancedBufferAttribute(Float32Array.from(S.flatMap(v => v.slice(4))), 4)); g.instanceCount = S.length;
    const m = this.mist = new THREE.Mesh(g, this.keep(mat(MIST, { tV: { value: this.fog } }, { vert: MISTV, set: { transparent: true, depthWrite: false, side: THREE.DoubleSide } }))); m.frustumCulled = false; m.renderOrder = 5; this.group.add(m); this.movers.push(() => { m.visible = (this.rank ?? 2) > 0; });
  }
  tunnel(...a) { this.boring = true; old.tunnel.apply(this, a); this.boring = false; }
  cells(...a) { this.plot = true; old.cells.apply(this, a); this.plot = false; }
  water(...a) { old.water.apply(this, a); }
  /* One wide sheet of ground under everything. */
  plain(col, y = -0.14) { const n = 1500, p = this.track.pos((this.start + this.stop) / 2, 0), c = rgb(col), k = 20; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) { const x = a => p.x - n + a * 2 * n / k, z = b => p.z - n + b * 2 * n / k; this.patches.push({ s: this.start, q: [[x(i), y, z(j)], [x(i), y, z(j + 1)], [x(i + 1), y, z(j + 1)], [x(i + 1), y, z(j)]], col: c, shine: 0 }); } }

  /* ---------- buildings ---------- */
  /* Designs that are here for this road, with their plots: length along the road, depth, height to the roof. */
  stock(kinds) { const c = this.store.city; return (this.shelf ||= {})[kinds] ||= kinds.split(' ').flatMap(p => Object.keys(c).filter(n => n.startsWith(p) && c[n][0].userData.plan).map(n => [n, ...c[n][0].userData.plan])); }
  /* Stand the design nearest in size on a plot of d by h metres, its front at x, stretched a little to fit. The recipe's own boxes for it are then left out. */
  raise(b, kinds, side, { x = 0, y = 0, z = 0, d, h, w, paint, turn = 0, loose = 1.22 } = {}) {
    const list = this.stock(kinds); if (!list.length) return null; let best, e = 1e9; for (const q of list) { const k = Math.abs(Math.log(q[1] / d)) * 1.2 + Math.abs(Math.log(q[3] / h)) + this.q() * 0.22; if (k < e) { e = k; best = q; } }
    const fit = (v, a) => clamp(v, 1 / a, a), [n, W, D, H] = best, m = this.putAt(b.solid, x, y, z, (side < 0 ? Math.PI : 0) + turn).scale(new THREE.Vector3(w ? clamp(w / D, 0.8, 1.12) : 1, fit(h / H, loose), fit(d / W, 1.2))); this.home(n, m, paint); this.claim(m, D / 2, Math.hypot(W, D) * 0.46); this.spill(n, m, W); b.solid.off = b.sign.off = true; return best;
  }
  /* Light from shops and lobbies, lying on the pavement in front. */
  spill(name, m, W) { const k = { gls: 0.85, tow: 0.35, fla: 0.5, sto: 0.4, bun: 0.18, hou: 0.2, hut: 0.25 }[name.slice(0, 3)]; if (!k) return; const n = Math.max(1, Math.round(W / 8)); for (let i = 0; i < n; i++) this.shop(m, -1.6, ((i + 0.5) / n - 0.5) * W, this.q() < 0.6 ? [1, 0.74, 0.46] : [0.85, 0.93, 1], k * (0.5 + this.q()), 12); }
  shop(m, x, z, c, k, reach) { const L = this.store.set.lit; if (L < 0.2) return; const p = new THREE.Vector3(x, 0, z).applyMatrix4(m); this.glowers.push([p.x, p.y, p.z, ...c.map(v => v * k * L), reach]); }
  claim(m, x, r) { const p = new THREE.Vector3(x, 0, 0).applyMatrix4(m); this.plots.push([p.x, p.z, r]); }
  /* A wall paint from a recipe, a little faded or fresh. */
  paint(tint) { const q = this.q, k = 0.86 + q() * 0.2, w = (q() - 0.5) * 0.08; return rgb(tint).map((v, i) => clamp(v * k * (1 + w * (1 - i)), 0.02, 1)); }
  walls(k, pts, y0, h, tint, id) { const r = this.q, V = Math.floor(r() * 9) * 6.4; let u = Math.floor(r() * 9) * 12.8; k.kind = 3; k.id = id; const n = pts.length; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = l < 3 ? l : Math.max(1, Math.round(l / 3.2)) * 3.2; k.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y0 + h, q[1]], [p[0], y0 + h, p[1]], tint, [0.7, 0.7, 1, 1], [[u, V], [u + d, V], [u + d, V + h], [u, V + h]]); u += d; } k.kind = 2; }
  tower(b, style, pts, h, tint, y0 = 0) { const k = b.lot, c = rgb(tint).map(v => v * 0.8); let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } if (a > 0) pts = pts.slice().reverse(); this.walls(k, pts, y0, h, c, [0, 1, 2, 0][style]); const t = [0.2, 0.19, 0.17]; for (let i = 1; i < pts.length - 1; i++) { const q = [pts[0], pts[i], pts[i + 1]].map(p => k.v([p[0], y0 + h, p[1]], [0, 1, 0], 0, 0, t, 1)); k.i.push(q[0], q[1], q[2]); } }
  slab(b, style, w, d, h, tint, o = {}) {
    if (this.raise(b, style === 3 ? (this.stock('sto').length ? 'sto' : 'shed') : style === 2 ? 'gls' : h < 31 ? 'flat' : 'tow', this.hand, { x: (o.x || 0) - this.hand * w / 2, y: o.y, z: o.z, d, h, w, paint: this.paint(tint) })) return;
    const x = o.x || 0, z = o.z || 0, y = o.y || 0, k = b.lot, r = this.q, c = rgb(tint).map(v => v * 0.75); this.tower(b, style, [[x - w / 2, z - d / 2], [x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2]], h, tint, y); if (o.bare) return; k.kind = 2; const t = y + h, e = 0.15; for (const [a, b2, c2, d2] of [[x - w / 2 - e, x + w / 2 + e, z - d / 2 - e, z - d / 2 + e], [x - w / 2 - e, x + w / 2 + e, z + d / 2 - e, z + d / 2 + e], [x - w / 2 - e, x - w / 2 + e, z - d / 2, z + d / 2], [x + w / 2 - e, x + w / 2 + e, z - d / 2, z + d / 2]]) k.box(a, b2, t - 0.35, t + 1, c2, d2, c); const q = Math.min(5, w * 0.35); k.box(x + w * 0.18 - q / 2, x + w * 0.18 + q / 2, t, t + 3.2, z - d * 0.1 - q / 2, z - d * 0.1 + q / 2, c.map(v => v * 0.9)); for (let i = 0; i < 2 + r() * 2; i++) { const a = x + (r() - 0.5) * w * 0.7, f = z + (r() - 0.5) * d * 0.7; k.pipe([[a, t, f], [a, t + 1.7, f], [a, t + 1.85, f]], [0.75, 0.75, 0.3], r() < 0.7 ? [0.02, 0.02, 0.022] : [0.05, 0.16, 0.4], 10); }
  }
  deco(b, w, d, h, tint, side) { const c = this.store.city; let best = null, e = 1e9; for (const n of Object.keys(c)) if (n[0] === 'd') { const g = c[n][0].userData.size, k = Math.abs(g[2] - d) + Math.abs(g[1] - h) * 0.2 + this.q() * 5; if (k < e) { e = k; best = n; } } this.home(best, this.putAt(b.solid, -side * w / 2, 0, 0, side < 0 ? Math.PI : 0)); }
  /* A building from the library, drawn in full close by. paint: this copy's own wall colour. */
  home(name, m, paint) {
    const g = this.store.city[name], own = !!g[0].userData.plan; let h = this.flock.get(name); if (!h) { const [a, b] = !own ? [170, 1500] : /^[mp]/.test(name) ? [clamp(g[0].boundingSphere.radius * 22, 45, 190), clamp(g[0].boundingSphere.radius * 220, 300, 2600)] : /^tow|^gls/.test(name) ? [150, g[2] ? 520 : 3200] : /^hou|^hut|^shed|^bun/.test(name) ? [120, 1000] : [125, 1500]; this.flock.set(name, h = new Herd(this, own ? this.mats.front : this.mats.house, [{ geo: g[0], to: a, shadow: true }, { geo: g[1], to: b }, ...(g[2] ? [{ geo: g[2], to: 3200 }] : []), { geo: g[1], to: 110, mirror: true }])); } h.add(m, paint);
  }
  flats(side, s, d, back, h, o = {}) { const w = o.w || 14, b = this.put(s + d / 2, this.out(side, back + w / 2), o.y || 0); return this.raise(b, o.style === 2 ? 'gls' : 'flat', side, { x: -side * w / 2, d, h, w, paint: this.paint(o.tint || this.some(WALLS)) }) ? b : old.flats.call(this, side, s, d, back, h, o); }
  /* Tiled village house, turned a little. */
  house(s, x, side) { const r = this.r, w = 7 + r() * 3, d = 8 + r() * 5, b = this.put(s, x, -0.3); if (!this.raise(b, 'house', side, { x: -side * w / 2, d, h: r() < 0.25 ? 6.7 : 3.6, paint: this.paint(this.some(LIME)), turn: (r() - 0.5) * 0.5, loose: 1.06 })) old.house.call(this, s, x, side); }
  hut(s, x, side) { const list = this.stock('hut'); if (!list.length) return old.hut.call(this, s, x, side); const [n, W] = this.some(list), k = 0.92 + this.q() * 0.16, b = this.put(s, x - side * 3), m = this.putAt(b.solid, 0, 0, 0, side < 0 ? Math.PI : 0).scale(new THREE.Vector3(1, 0.95 + this.q() * 0.1, k)); this.home(n, m, this.paint(this.some(BRIGHT))); this.claim(m, 3, 4.4); return W * k + 0.25; }

  /* ---------- trees, people, street things ---------- */
  /* One tree: the real model close by, its picture further off. size: times the model's own height. */
  grow(kind, k, m, size, hue, bloom) {
    const q = this.q, e = m.elements, palm = kind === 'palm', cell = palm ? [[8, 11][(q() * 2) | 0], 9, 10][k] : TREES[k * 4 + ((q() * 4) | 0)], near = !this.plainTrees; this.woods.add(e[12], e[13], e[14], size, cell, bloom || hue, { near, flip: q() < 0.5, bloom: bloom ? 0.42 : 0 }); if (!near) return;
    const to = palm ? [40, 130] : [45, 130]; this.many(`${kind}${k}`, to, { long: true, mirror: 60 }).add(m); this.many(`${kind}${k}leaf`, to, { long: true, mirror: 60, mat: bloom ? this.mats.bloom : this.mats.leaf, cut: this.mats.cut }, `${kind}${k}leaf${bloom ? 'F' : ''}`).add(m, bloom || hue);
  }
  /* Every tree a slightly different green. */
  green() { const q = this.q, a = this.look.leaf || [1, 1, 1], w = (q() - 0.5) * 0.34, l = 0.84 + q() * 0.3; return [a[0] * l * (1 + w), a[1] * l, a[2] * l * (1 - w)]; }
  palmTree(g, h) { const k = (this.q() * 3) | 0, size = h / [8.6, 7.2, 10][k]; this.grow('palm', k, this.putAt(g, 0, -0.1, 0, this.q() * 6.3, size), size, this.green()); }
  tree(g, h, col, flower) { const k = (this.q() * 2) | 0, size = h / [8.3, 9.8][k] * (0.95 + this.q() * 0.2); this.grow('tree', k, this.putAt(g, 0, -0.1, 0, this.q() * 6.3, size), size, this.green(), flower ? rgb(flower).map(v => v * 0.8) : null); }
  /* A wooded slope: the ground as the recipe has it, then whole trees near the road and groups of trees as pictures above. */
  slope(side, N, high, cols, o = {}) {
    old.slope.call(this, side, N, high, cols, { ...o, trees: 0 }); if (!o.trees) return; const { step = 15, s0 = this.start, s1 = this.end - step, skip = () => false, from = 1, size = [6, 5] } = o; this.forest(side, N, (s, i) => high(s, i) * this.tuck(s, side, N[i]) / N[i], { s0: s0 + 6, s1, skip, from, size });
  }
  forest(side, N, H, { s0 = this.start + 6, s1 = this.end - 15, skip = () => false, from = 1, size = [6, 5], wood = this.look.trees || 11 } = {}) {
    const q = this.q, e = {}, T = this.track, wide = wood > 12 ? 0.35 : -0.75; for (let i = from; i < N.length - 1; i++) {
      const w = N[i + 1] - N[i], far = N[i] > 34, gap = far ? wood * 1.35 : wood, n = Math.max(1, Math.round(w / gap)); for (let j = 0; j < n; j++) for (let s = s0 + q() * gap; s < s1; s += gap * (0.6 + q() * 0.8)) {
        const u = (j + q()) / n, x = N[i] + w * u; if (skip(s) || Math.sin(s * 0.023 + x * 0.05) + Math.sin(s * 0.051 - x * 0.033 + 1.7) + (q() - 0.5) * 1.2 < wide) continue; T.pos(s, this.out(side, this.tuck(s, side, x)), 0, e); const y = e.y + H(s, i) + (H(s, i + 1) - H(s, i)) * u;
        if (far && q() < 0.62) this.woods.add(e.x, y - 1.3, e.z, 0.72 + q() * 0.5, GROUPS[(q() * 1.7) | 0], this.green(), { flip: q() < 0.5 }); else { this.plainTrees = far; const b = this.block(s).solid; b.at({ x: e.x, y: y - 0.5, z: e.z }, 0); this.tree(b, size[0] + q() * size[1], null, q() < 0.03 ? this.some(['#e8542a', '#f2b431', '#c65ab0']) : null); this.plainTrees = false; } }
    }
  }
  /* Round green blobs of the old recipes become bushes, grey ones boulders. Says whether it took the shape over. */
  wild(g, x, y, z, sx, sy, sz, c) {
    const q = this.q, n = sort(c), e = this.putAt(g, x, y - sy / 2, z).elements, big = Math.max(sx, sz); if (n === 'green' && big > 0.35 && big < 0.9 && sy > 0.25 && y < 1.6) { this.sprout(e[12], e[13] - 0.05, e[14], big * (0.95 + q() * 0.4), q() < 0.6 ? 8 : 4); return true; } if (big < 0.9 || sy < 0.3) return false; if (n === 'green' && y < 1.6) { const k = big > 3.4 ? Math.ceil(big * 0.9) : 1, cos = Math.cos, a = q() * 6.3; for (let i = 0; i < k; i++) { const r = k > 1 ? big * 0.42 * Math.sqrt((i + 0.5) / k) : 0, t = a + i * 2.4; this.sprout(e[12] + cos(t) * r, e[13] - 0.1, e[14] + Math.sin(t) * r, Math.max(sy * 1.15, k > 1 ? 2.2 : big * 0.95) * (0.85 + q() * 0.3), q() < 0.8 ? 8 : 7); } return true; }
    if ((n === 'sand' || n === 'brown' || n === 'green') && big < 1.4 && y < 1.6) { this.sprout(e[12], e[13], e[14], 1.1 + q() * 0.5, q() < 0.75 ? 3 : 2); return true; } if (big > 1.1 && (n === 'grey' || n === 'dark' || n === 'brown')) { this.rock(g, x, y, z, sx, sy, sz); return true; } return false;
  }
  rock(g, x, y, z, sx, sy, sz) { this.layer(this.look.boulder || 'rock'); const q = this.q, l = 0.75 + q() * 0.5; this.stones[(q() * 3) | 0].push([this.putAt(g, x, y, z, q() * 6.3).scale(new THREE.Vector3(sx * 1.08, sy * 1.15, sz * 1.08)), [l * (1 + (q() - 0.5) * 0.12), l, l * (1 - (q() - 0.5) * 0.12)]]); }
  /* One small plant. */
  sprout(x, y, z, size, cell, turn = this.q() * 6.28, rows = false) { const k = `${rows ? 'r' : 'p'}${Math.floor(x / 160)},${Math.floor(z / 160)}`; let b = this.beds.get(k); if (!b) this.beds.set(k, b = new Bed(rows)); b.add(x, y, z, size, cell, turn, this.q(), this.q()); }
  person(g, x, z, sit) { if (g.off === 2) return; const q = this.q, n = sit ? this.some(['sit', 'sitw']) : this.some(['stand', 'walk', 'kurta', 'stand']); this.many(n, [38, 260]).add(this.putAt(g, x, sit ? 0.4 : 0, z, sit ? 0 : q() * 6.3, 0.94 + q() * 0.12)); }
  lamp(s, x, side, h = 8.5, arms = 1, base = 0.2) {
    const two = arms === 2, size = h / 9.05, b = this.put(s, x, base), m = this.putAt(b.solid, 0, 0, 0, !two && side < 0 ? Math.PI : 0, size), name = two ? 'lamp2' : 'lamp1'; let H = this.flock.get(name); if (!H) { const g = [this.keep(this.post(two, false)), this.keep(this.post(two, true))]; this.flock.set(name, H = new Herd(this, this.mats.house, [{ geo: g[0], to: 110, shadow: true }, { geo: g[1], to: 800 }, { geo: g[1], to: 60, mirror: true }])); } H.add(m);
    for (const k of two ? [1, -1] : [1]) { super.halo(m, k * 2.3, 8.95, 0, 1.5, this.store.set.hue || [1, 0.66, 0.34]); const p = new THREE.Vector3(k * 2.3, 0, 0).applyMatrix4(m); this.posts.push({ s, a: x + (two ? k : side) * 2.3 * size, x: p.x, z: p.z }); const S = this.store.set; this.glowers.push([p.x, p.y, p.z, ...S.lamp.map(v => v * S.lit * 1.02), 90 * size]); }
  }
  stall(s, x, side) { const m = this.spot(s, x, 0.15, side < 0 ? Math.PI : 0); this.many(`stall${(this.q() * 3) | 0}`, [60, 420]).add(m); for (const z of [-0.8, 0.8]) super.halo(m, -0.55, 2, z, 0.55, [1, 0.72, 0.42]); this.shop(m, -1.2, 0, [1, 0.68, 0.38], 0.5, 7); const g = this.put(s, x, 0.2).solid; for (let i = 0; i < 3; i++) this.person(g, -side * (1.5 + this.q()), -1.5 + i * 1.3 + this.q() * 0.5); }
  boat(s, x) { const r = this.q, k = r() < 0.35 ? 1 : 0, p = this.track.pos(s, x), m = new THREE.Mesh(this.store.street[`boat${k}`][0], this.mats.house), o = r() * 9; m.position.set(p.x, -3.1, p.z); m.rotation.y = r() * 6.3; m.layers.enable(2); this.group.add(m); this.movers.push(t => { m.rotation.z = Math.sin(t * 0.9 + o) * 0.05; m.rotation.x = Math.sin(t * 0.7 + o * 2) * 0.03; m.position.y = -3.1 + Math.sin(t * 1.1 + o) * 0.12; }); }
  /* Steel frames with boards: start, finish, places. Recipes may ask for more, with a picture from the old sheet of signs. */
  gantry(s, sign, w = 7.6, glow = 0.25) { const a = -this.HW - 1.1, b = this.route.oncoming ? this.MX : this.HW + 1.1; this.frame(s, sign.a ? null : sign, w, sign.a ? w / sign.a : 1.7, a, b); if (sign.a) this.put(s, (a + b) / 2).sign.sign(0, 6.1 - 0.15 + w / sign.a / 2, 0.42, w, w / sign.a, sign, glow); }
  furniture() {
    const { track: T, route } = this, cell = (i, n = 2, h = 128, y = 0) => { const a = i % n / n, t = 1 - (y + ((i / n) | 0) * h) / 1024; return [a, t - h / 1024, a + 1 / n, t]; }, a = -this.HW - 1.1, b = route.oncoming ? this.MX : this.HW + 1.1; this.flat = null; this.frame(6, cell(T.loop ? 7 : 6), 7.2, 1.8, a, b); if (!T.loop) this.frame(T.len, cell(7), 7.2, 1.8, a, b); route.places.forEach(([s], i) => { if (s > 200 && !this.inTunnel(s - 30, 12) && (!T.loop || s < T.len - 100)) this.frame(s - 30, cell(i), 6.4, 1.6, a, b); });
    /* chevrons on tight bends, on the outside */
    const turn = { 1: this.chevron(1), [-1]: this.chevron(-1) }; this.every(14, s => { const k = T.at(s).k; if (Math.abs(k) < 0.0026 || this.inTunnel(s)) return; const out = k > 0 ? -1 : 1, x = out < 0 ? this.L - 0.35 : (route.oncoming ? this.HW + 0.5 : this.R + 0.35); turn[out].add(this.spot(s, x, 0.1)); }, 60, T.len);
  }
  /* Yellow arrows on black that point round the bend. out: which side of the road they stand on. */
  chevron(out) { return this.thing(`chevron${out}`, () => { const k = new Kit(), d = -out; k.kind = 5; k.pipe([[0, 0, 0], [0, 0.5, 0], [0, 1.55, 0]], 0.035, [0.3, 0.31, 0.32], 6); k.kind = 2; k.box(-0.36, 0.36, 0.86, 1.56, 0.035, 0.055, [0.72, 0.42, 0.02], { ao: [1, 1], bottom: true }); for (const x of [-0.16, 0.14]) { const p = [[x - d * 0.09, 0.92], [x + d * 0.1, 1.21], [x - d * 0.09, 1.5], [x - d * 0.24, 1.5], [x - d * 0.05, 1.21], [x - d * 0.24, 0.92]], q = p.map(([a, y]) => k.v([a, y, 0.062], [0, 0, 1], 0, 0, [0.012, 0.012, 0.014], 1)); for (const t of [[0, 1, 4], [0, 4, 5], [1, 2, 3], [1, 3, 4]]) { const [i, j, l] = t.map(n => q[n]), A = p[t[0]], B = p[t[1]], C = p[t[2]], f = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); k.i.push(i, ...(f > 0 ? [j, l] : [l, j])); } } return k; }, 260); }
  garland() {}

  /* ---------- putting it together ---------- */
  roads() { const { HW } = this, row = x0 => [-HW, -HW + 0.5, -HW * 0.4, HW * 0.4, HW - 0.5, HW].map((x, i) => [x0 + x, 0, i === 0 || i === 5 ? 0.55 : 1]); this.pull('road', this.start, this.end, row(0), { across: true }); if (this.route.oncoming) this.pull('road', this.start, this.end, row(this.MX * 2), { across: true }); }
  bake() {
    const t = this.store; this.meshes = []; this.soils(); this.mists(); if (t.set.lit && this.posts.length) { const at = this.lampAt(); for (const s of this.sheets.values()) if (s.m) for (let i = 0; i < s.c; i++) s.m[i * 4 + 3] = Math.min(255, at(s.p[i * 3], s.p[i * 3 + 2]) * 255); } this.grounds();
    const how = { road: [1, 0, 2600], land: [1, 1, 4000], wall: [1, 1, 1300], steel: [0, 1, 500], tube: [1, 0, 1400], pond: [1, 0, 4000], bush: [0, 0, 420] }; for (const [k, s] of this.sheets) { const key = k.split('|')[0], [mirror, cast, far] = how[key], m = new THREE.Mesh(this.keep(s.build()), this.mats[key]); m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = !!cast; m.userData.far = far; if (mirror) m.layers.enable(2); this.tris += s.i.length / 3; this.group.add(m); this.meshes.push(m); } this.sheets.clear();
    this.mats.sign.uniforms.tS.value = atlasTex(); const add = (m, far, mirror) => { m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true; m.userData.far = far; if (mirror) m.layers.enable(2); this.keep(m.geometry); this.group.add(m); this.meshes.push(m); return m; };
    for (const b of this.blocks) { if (b.solid.size) { this.tris += b.solid.size / 3; this.shaded(add(b.solid.build(this.mats.solid), 1600, true), b.s); } if (b.sign.size) { this.tris += b.sign.size / 3; this.shaded(add(b.sign.build(this.mats.sign), 700, true), b.s); } if (b.lot.c) { this.tris += b.lot.i.length / 3; add(new THREE.Mesh(b.lot.build(), this.mats.house), 2600, true); } } this.blocks = []; this.plants(); const S = this.store.set; if (this.posts.length) G.uStreetA.value.set(...S.lamp).multiplyScalar(S.lit * 0.3);
  }
  plants() {
    const t = this.store, { wet, side } = this, tint = (this.look.leaf || [1, 1, 1]).map(v => v * 0.92); if (this.woods.p.length) { const m = this.trees = this.woods.build(t.far); this.keep(m.geometry, m.material); this.group.add(m); this.tris += this.woods.p.length / 2; }
    const M = {}; this.green_ = []; for (const b of this.beds.values()) { const k = b.rows ? 'rows' : 'tufts', w = M[k] ||= this.keep(cards(t.flora, side, tint, b.rows, this.route.wet)), m = b.build(w); this.keep(m.geometry); m.matrixAutoUpdate = false; this.group.add(m); this.green_.push(m); this.tris += b.n * (b.rows ? 2 : 4); } this.tufts = Object.values(M);
    if (this.stones.some(a => a.length)) { const m = this.keep(rocky(this.stack, side, this.layer(this.look.boulder || 'rock'), MAXLAY, this.env.sea ? -3.2 : -99, this.route.wet)); this.stones.forEach((list, i) => { if (!list.length) return; const near = t[`stone${i}`] ||= stone(i * 2.7 + 1, 3), far = t[`pebble${i}`] ||= stone(i * 2.7 + 1, 1), h = new Herd(this, m, [{ geo: near, to: 55, shadow: true }, { geo: far, to: 420 }]); for (const [a, hue] of list) h.add(a, hue); h.done(); }); }
    this.woods = this.beds = this.stones = null;
  }
  /* Light from lamps and shop fronts on everything near, as a small map that travels with the camera: colour, and how high the ground is there. */
  glow(cam) {
    const list = this.glowers; if (!list.length) return; const n = 128, u = 2, size = n * u, d = this.fwd, cx = Math.round((cam.position.x + d.x * 80) / u), cz = Math.round((cam.position.z + d.z * 80) / u), was = this.mapAt; if (was && Math.abs(cx - was[0]) < 5 && Math.abs(cz - was[1]) < 5) return; this.mapAt = [cx, cz]; const first = !this.store.map, T = this.store.map ||= new THREE.DataTexture(new Uint8Array(n * n * 4), n, n); if (first) T.magFilter = T.minFilter = THREE.LinearFilter;
    const px = T.image.data, A = this.acc ||= new Float32Array(n * n * 4), H = this.acd ||= new Float32Array(n * n), x0 = (cx - n / 2) * u, z0 = (cz - n / 2) * u, y0 = Math.round(cam.position.y) - 2; A.fill(0); H.fill(y0);
    for (const [x, y, z, r, g, b, h] of list) { const R = Math.sqrt(h) * 3.4, edge = (1 / (1 + 0.85 * 3.4 * 3.4)) ** 2; if (x < x0 - R || x > x0 + size + R || z < z0 - R || z > z0 + size + R) continue; const i0 = Math.max(0, Math.ceil((x - R - x0) / u - 0.5)), i1 = Math.min(n - 1, Math.floor((x + R - x0) / u - 0.5)), j0 = Math.max(0, Math.ceil((z - R - z0) / u - 0.5)), j1 = Math.min(n - 1, Math.floor((z + R - z0) / u - 0.5));
      for (let j = j0; j <= j1; j++) { const e = z0 + (j + 0.5) * u - z; for (let i = i0; i <= i1; i++) { const f = x0 + (i + 0.5) * u - x, k = h / (h + 0.85 * (e * e + f * f)), m = k * k - edge; if (m <= 0) continue; const o = (j * n + i) * 4; A[o] += r * m; A[o + 1] += g * m; A[o + 2] += b * m; if (m > A[o + 3]) { A[o + 3] = m; H[j * n + i] = y; } } } }
    for (let i = 0; i < n * n; i++) { const o = i * 4; for (let k = 0; k < 3; k++) px[o + k] = Math.sqrt(Math.min(1, A[o + k] / 4)) * 255; px[o + 3] = clamp((H[i] - y0 + 32) / 96, 0, 1) * 255; } T.needsUpdate = true; G.uStreet.value = T; G.uStreetO.value.set(x0, z0, 1 / size, y0);
  }
  /* How far into a tunnel a place is, as dimness: 0 outside, 1 deep in. s: metres along, roughly. */
  darkAt(p, s) { if (!this.tunnels.some(([a, b]) => s > a - 700 && s < b + 200)) return 0; const w = this.where(p.x, p.z, s, 130, 640).s; for (const [a, b] of this.tunnels) if (w > a && w < b) return 1 - Math.exp(-0.085 * Math.min(w - a, b - w)); return 0; }
  /* Leftover shapes inside a tunnel know how deep they are. */
  shaded(m, s) { if (!this.tunnels.some(([a, b]) => s < b + 20 && s + BLOCK > a - 20)) return; const p = m.geometry.attributes.position, d = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const w = this.where(p.getX(i), p.getZ(i), s); if (w.x < this.L - 2 || w.x > this.R + 2 || p.getY(i) > w.y + 7.4) continue; for (const [a, b] of this.tunnels) d[i] = Math.max(d[i], Math.min(w.s - a, b - w.s)); } m.geometry.setAttribute('dark', new THREE.BufferAttribute(d, 1)); }
  update(cam, t, dt, ps) { const want = this.tunnels.length && this.inTunnel(ps, -4) ? 1 : 0; this.dim += (want - this.dim) * Math.min(1, dt * 3.5); super.update(cam, t, dt, ps); this.glow(cam);
    const k = this.rank ?? 2, reach = [0, 85, 130][k]; if (this.trees) this.trees.material.uniforms.uNear.value = k ? 130 : 84.5; for (const m of this.tufts) m.uniforms.uReach.value = reach; for (const m of this.green_) { const c = m.geometry.boundingSphere; m.visible = k > 0 && c.center.distanceTo(cam.position) - c.radius < reach * 1.9; } }
}
Object.assign(RealRoad.prototype, PLACES);
for (const k of Object.getOwnPropertyNames(old)) if (k !== 'constructor' && !(k in RealRoad.prototype)) RealRoad.prototype[k] = old[k];
