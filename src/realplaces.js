/* Landmarks and one-off things for the remade roads. The old recipes still say where each one stands; these put the models down. Mixed into RealRoad. */
import * as THREE from '../vendor/three.js';
import { Geo, rgb } from './geo.js';
import { signs } from './art.js';
import { Kit, Herd } from './realkit.js';

const PI = Math.PI, MED = 1.8, AT = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), is = (a, b) => Math.abs(a - b) < 0.02;
/* The recipe's own boxes for this spot are left out. sign: its printed boards stay. folk: so do its people. */
const done = (b, { sign = false, folk = true } = {}) => { b.solid.off = folk ? true : 2; b.sign.off = !sign; };
const FORT = ['#cdb48c', '#b99b74', '#d8c49f', '#a9876a', '#c9a987'], ON = { turn: 0, room: false }, CRANES = ['#c8452b', '#2f6fb5', '#e9b93c'].map(rgb), HIDES = ['#e9dfcc', '#8a6242', '#f2f0ea', '#3a2f2a', '#b08a5e'].map(rgb), BUCK = [0.085, 0.052, 0.034], DOE = [0.46, 0.26, 0.11], COATS = ['#6a3f24', '#3a2418', '#8a5a34', '#b5b0a6', '#4a2c1c'].map(rgb), LIME = ['#e9e2d2', '#dcc9a0', '#cfd8c8', '#e3b898', '#b9cdd6'].map(rgb), SCOOTS = ['#c8452b', '#2466a8', '#e8e6df', '#3b3d42', '#d8a021', '#2c7d5b', '#8f979d'].map(rgb);

/* What each road's recipe draws by hand, known by where it stands. Called for every spot the recipe picks. */
export const SPOTS = {
  sealink(s, x, y, turn, b) { if (s === 330 && is(x, this.L - 95)) { this.landmark('pseafort', b); done(b); } },
  bandra(s, x, y, turn, b) {
    if (is(x, this.R + 13) && !y && !turn) this.raise(b, 'bun', 1, { x: -5.4, d: 14, h: 7.4, paint: this.some(LIME) });
    else if (is(x, this.L - 25) && is(y, -0.4)) { this.many(this.q() < 0.3 ? 'boat1' : 'boat0', [110, 700]).add(this.putAt(b.solid, 0, 0.35, 0)); done(b); }
  },
  coastal(s, x, y, turn, b) { if (s === 2860 && is(x, this.L - 120)) { this.landmark('pdargah', b, 0, 0.35); this.folk(b, 34, [20, 104], 1.86, [-2, 2]); this.folk(b, 16, [-18, 19], 2.96, [-15, 15]); done(b, { folk: false }); } },
  nh48(s, x, y, turn, b) {
    const k = this.hand, q = this.q;
    if (is(y, -0.6) && k < 0 && !turn && x > this.L - 60.1 && x < this.L - 13.9) { const n = 2 + ((q() * 4) | 0); for (let i = 0; i < n; i++) this.home('psalt', this.putAt(b.solid, (q() - 0.5) * 1.5, 0, (i - n / 2) * 3.9, q() * 6, 0.85 + q() * 0.75)); done(b); }
    else if (is(y, -0.3) && is(x, this.out(k, 21))) { for (const d of [4.3, 11.8]) b.solid.tube([-k * d, d < 5 ? 3.5 : 0, 12.12], [-k * d, 6.2, 12.12], 0.12, 0.12, '#596069', { n: 5 }); this.landmark('pdhaba', b, -8.8, 0.25); this.shop(b.solid.base, -k * 7, 0, [1, 0.72, 0.42], 1.4, 14); done(b, { sign: true }); }
    else if ((s === 1120 || s === 3250) && is(x, this.out(k, 14))) { this.landmark('ppump', b, -7, 0.04); done(b, { sign: true }); }
    else if (is(y, -0.2) && turn) { this.home('pbull', this.putAt(b.solid, 0, 0, 0, 0, 0.9 + q() * 0.14), this.some(HIDES)); done(b); }
  },
  konkan(s, x, y, turn, b) {
    if (is(y, -0.95) && turn) { this.home('pplant', this.putAt(b.solid, 0, -0.04, 0, 0, 0.94 + this.q() * 0.12)); done(b); }
    else if (is(y, -0.2) && is(x, this.L - 7)) { this.landmark('pstop', b, -1.8); done(b); }
    else if (is(y, -0.1) && is(x, this.R + 3.2)) { this.landmark('pmango', b); done(b); }
    else if (s === 2200 && is(x, this.L - 15)) { this.landmark('ptemk', b); done(b); }
    else if (is(y, -4.6)) { this.many('boat0', [110, 600]).add(this.putAt(b.solid, 0, 0.25, 0, 0, 0.8)); done(b, { folk: false }); }
  },
  atal(s, x, y, turn, b) {
    const { R, MX } = this;
    if (is(y, -3.4) && (is(x, R + 170) || is(x, R + 260))) { const a = x < R + 200; this.landmark('pquay', b, 0, 0, 0, { turn: 0, paint: CRANES[a ? (Math.round((s - 430) / 90) % 2 ? 0 : 1) : Math.round((s - 3900) / 100) % 2 ? 2 : 1] }); done(b); }
    else if (is(y, -3.6) && turn) { this.landmark('pship', b, 0, 0, 0, ON); done(b); }
    else if (is(x, R + 26)) { this.landmark('ptank', b); done(b); }
    else if (is(x, MX) && s >= 2500 && s < 2860 && (s - 2500) % 44 < 0.01) { const c = [[1, 0.42, 0.10], [0.86, 0.92, 1], [0.10, 0.80, 0.34]][((s - 2500) / 132) | 0]; this.landmark('parch', b, 0, 0, 0, { ...ON, paint: c }); for (let i = 1; i < 12; i += 2) { const a = PI * i / 12; this.halo(b, Math.cos(a) * 16.4, 0.7 + Math.sin(a) * 12.7, 0, 5, c); } this.glowAt(b, 0, 6, 0, c, 30); done(b); }
    else if (is(x, R + 430)) done(b);
  },
  samruddhi(s, x, y, turn, b) {
    const { R, L, MX, q } = this, k = this.hand, out = d => this.out(k, d), on = (a, d) => s === a && is(x, out(d));
    if (is(y, -0.6) && s < 760 && k * (x - out(42.9)) >= 0 && k * (x - out(55.1)) <= 0) this.raise(b, 'shed', k, { x: -k * 13, d: (s - this.rowS) * 2, h: 8.5, w: 26, paint: this.some(LIME).map(v => 0.5 + v * 0.5), loose: 1.1 });
    else if (is(x, MX) && s === 250) { this.landmark('ptoll', b, 0, 0, 0, ON); done(b, { sign: true }); }
    else if (is(x, MX) && (s === 560 || s === 2890)) { this.landmark('pover', b, 0, 0, 0, ON); done(b); }
    else if (turn && !this.plainTrees && s > 1040 && s < 1262 && y < -4) { const h = this.stock('house'); if (h.length) { this.home(this.some(h)[0], this.putAt(b.solid, 0, 0.3, 0), this.some(LIME)); done(b); } }
    else if (Math.abs(x - MX) > 90 && (y === 22 || y === -1) && is((s - 2760) % 168, 0)) { this.landmark('pturb', b, 0, 0, 0, { turn: PI }); done(b); }
    else if (on(3150, 31)) { this.landmark('ptems', b); done(b); }
    else if (on(4300, 196)) { this.landmark('phillfort', b); done(b); }
    else if (on(4150, 74)) { this.landmark('pminar', b); done(b); }
    else if (is(y, -0.5) && k > 0 && s >= 4450 && s < 4630 && is((x - out(13)) % 8, 0)) { this.home('psolar', this.putAt(b.solid)); done(b); }
    else if (is(y, -0.56) && turn) { const he = q() < 0.35; this.home(he ? 'pbuck' : 'pdoe', this.putAt(b.solid, 0, 0, 0, 0, 0.95 + q() * 0.1), he ? BUCK : DOE); done(b); }
    else if (is(y, 11.7)) { const he = x < MX; this.home(he ? 'pbuck' : 'pdoe', this.putAt(b.solid), he ? BUCK : DOE); done(b); }
    else if (on(6240, 52)) { this.landmark('pstupa', b, 0, 0.3); done(b); }
    else if (on(6348, 7.5)) { this.landmark('ppillar', b); done(b); }
    else if (is(y, -0.2) && is(x, out(4)) && s > 5500 && s < 6000) { for (const z of [-2.5, 2.1]) this.landmark('porange', b, -0.2, 0.1, z); done(b); }
  },
  weh(s, x, y, turn, b) { const k = this.hand, d = (s - this.rowS) * 2; if (is(x, this.out(k, 17)) && !y && d > 5.9 && d < 11.1) this.raise(b, 'hut', k, { x: -k * 4, d, h: 3 + ((this.q() * 2) | 0) * 2.8, paint: this.some(LIME), loose: 1.1 }); },
  ghodbunder(s, x, y, turn, b) { if (s === 2500 && is(x, this.L - 9)) { this.landmark('pshrine', b, 0, 0.1, 0, { turn: 3 }); this.shop(b.solid.base, 3.4, 1.5, [1, 0.62, 0.3], 1.2, 9); done(b); } },
  malabar(s, x, y, turn, b) {
    if (is(x, this.beside(1, 4.3)) && !y) { if (!this.walled) { this.walled = true; const a = this.beside(1, 3.6), T = { layer: 'moss', tint: [1.0, 0.94, 0.9] }; this.ribbon('wall', this.start, this.end, [[a, -0.1, 0.55], [a + 0.18, 2.35, 1]], T); this.ribbon('wall', this.start, this.end, [[a + 0.12, 2.35, 0.7], [a + 0.06, 2.4, 0.9], [a + 0.06, 2.58, 1], [a + 0.9, 2.6, 1], [a + 1.4, 2.3, 0.7]], { layer: this.look.stone }); } done(b); }
    else if (is(x, this.beside(1, 8.4)) && is(y, 2.6)) { this.home(Math.round((s % 1160 - 220) / 9) % 2 ? 'ptopi1' : 'ptopi0', this.putAt(b.solid, 0, 0, 0, PI / 2)); done(b); }
  },
  aarey(s, x, y, turn, b) { if (!y && is(x, this.beside(this.hand, 15))) { this.landmark('pshed', b); done(b); } },
  course(s, x, y, turn, b) { if (!y && s >= 420 && s < 481 && x > this.R + 13.4 && x < this.R + 19.6) { (this.runners ||= []).push([s, x]); done(b); } },
};

export const PLACES = {
  /* A model with its front towards the road, x metres behind the spot the recipe chose, y up, z along. turn: its own facing, if not the road's. */
  landmark(name, b, x = 0, y = 0, z = 0, { turn = this.hand < 0 ? PI : 0, size = 1, room = true, paint } = {}) { const g = this.store.city[name]; if (!g) return null; const m = this.putAt(b.solid, 0, 0, 0, turn, size).multiply(AT(x, y, z)); this.home(name, m, paint); const [W, D] = g[0].userData.plan; if (room) this.claim(m, D / 2, Math.hypot(W, D) * 0.5); return m; },
  /* People here and there over a patch, in the spot's own frame. */
  folk(b, n, [x0, x1], y, [z0, z1]) { const q = this.q; for (let i = 0; i < n; i++) this.many(this.some(['stand', 'walk', 'kurta', 'kurta']), [38, 260]).add(this.putAt(b.solid, x0 + q() * (x1 - x0), y, z0 + q() * (z1 - z0), q() * 6.3, 0.94 + q() * 0.12)); },
  /* A lamp's light falling on the ground round a spot. */
  glowAt(b, x, y, z, c, reach) { const L = this.store.set.lit; if (L < 0.2) return; const p = new THREE.Vector3(x, y, z).applyMatrix4(b.solid.base); this.glowers.push([p.x, p.y, p.z, ...c.map(v => v * L), reach]); },
  /* Moving things the recipe has made so far, which are not part of any stretch. */
  loose() { return this.group.children.filter(m => m.isMesh && m.material === this.mats.solid); },
  /* One of them, given its new body: the old one is kept for its movements only. */
  recast(m, name, turn = 0, paint) { const o = this.solo(name, turn, paint); o.castShadow = m.castShadow; m.layers.mask = 0; m.add(o); return o; },
  solo(name, turn = 0, paint) { const o = new THREE.InstancedMesh(this.store.city[name][0], this.mats.front, 1); o.setMatrixAt(0, new THREE.Matrix4().makeRotationY(turn)); if (paint) o.setColorAt(0, new THREE.Color(...paint)); o.receiveShadow = true; this.own.push(o); return o; },

  /* ---------- South Mumbai ---------- */
  gateway(b) { this.landmark('pgate', b, -6.5, 0, 0, { turn: PI / 2 }); },
  hotel(b) { this.landmark('pgrand', b, -10); this.landmark('pannexe', b, -3, 0, 72); },
  clockTower(b) { this.landmark('pclock', b, -15); },
  domedHall(b) { this.landmark('pdome', b, -13); },
  fountain(b) { this.landmark('pfount', b); },
  csmt(b) { this.landmark('pterm', b, -11); },

  /* ---------- bridges ---------- */
  pylon(s, H, reach, n) {
    const { HW, MX, track: T } = this, W = HW * 2 + MED / 2 + 2.6, top = H * 0.62, b = this.put(s, MX), o = T.pos(s, MX), k = new Kit(); this.landmark(H < 60 ? 'ppyl46' : 'ppyl84', b, 0, 0, 0, ON); this.halo(b, 0, H + 1.8, 0, 6, [1, 0.16, 0.08]);
    for (let i = 1; i <= n; i++) for (const d of [-1, 1]) for (const e of [-1, 1]) { const q = T.pos(s + d * reach * i / n, MX + e * (W - 1.6), 0.5), a = [o.x + Math.cos(o.h) * e * 0.55 + Math.sin(o.h) * d * 1.4, o.y + top + (H - top - 1) * i / n, o.z + Math.sin(o.h) * e * 0.55 - Math.cos(o.h) * d * 1.4], v = f => [a[0] + (q.x - a[0]) * f, a[1] + (q.y - a[1]) * f - Math.sin(f * PI) * reach * i / n * 0.008, a[2] + (q.z - a[2]) * f]; k.id = 99; k.pipe([v(0), v(0.33), v(0.66), v(0.965)], 0.10, [0.66, 0.66, 0.63], 5, false); k.id = 0; k.kind = 5; k.pipe([v(0.965), v(1)], 0.17, [0.2, 0.2, 0.21], 6, false); k.kind = 2; k.box(q.x - 0.4, q.x + 0.4, q.y - 0.5, q.y + 0.12, q.z - 0.4, q.z + 0.4, [0.44, 0.44, 0.42]); }
    this.plant(k, new THREE.Matrix4());
  },

  /* ---------- the metro, on its own road above the median ---------- */
  metro(s0, s1, ready = true, y = 9.2) {
    const { MX, track: T } = this, c = '#b9beba', d = '#9aa19e', e = { step: 10 }, deck = (a, b) => { this.strip(a, b, [[MX - 4.3, y + 1.5, c], [MX - 4.3, y + 2.5, c], [MX - 4.55, y + 2.5, c], [MX - 4.75, y + 1.35, d], [MX - 2.7, y + 0.04, d], [MX + 2.7, y + 0.04, d], [MX + 4.75, y + 1.35, c], [MX + 4.55, y + 2.5, c], [MX + 4.3, y + 2.5, c], [MX + 4.3, y + 1.5, null]], e); this.strip(a, b, [[MX - 4.3, y + 1.5, c], [MX + 4.3, y + 1.5, null]], e); };
    this.every(30, s => this.landmark('mpier', this.put(s, MX, 0.3), 0, 0, 0, ON), s0, s1);
    if (!ready) { this.every(30, (s, i) => { if (i % 5 < 3) { deck(s, Math.min(s1, s + 30)); return; } const g = this.put(s, MX, y).solid; for (let j = 0; j < 14; j++) { const a = j / 14 * PI * 2; g.tube([Math.cos(a) * 1.4, 0, Math.sin(a) * 0.6], [Math.cos(a) * 1.5, 1.7 + (j % 3) * 0.25, Math.sin(a) * 0.65], 0.05, 0.05, '#8a4a30', { n: 3 }); } }, s0, s1); return; }
    deck(s0 - 10, s1 + 10); for (const x of [-2.5, 2.5]) this.ribbon('steel', s0 - 10, s1 + 10, [[MX + x, y + 7.33, 1], [MX + x + 0.025, y + 7.36, 1]], { tint: [0.16, 0.13, 0.11], step: 10 }); const stop = s => ((s - s0 - 150) % 300 + 300) % 300, at = s => s > s0 + 100 && (stop(s) < 40 || stop(s) > 260);
    this.every(30, s => { if (!at(s)) this.landmark('mmast', this.put(s, MX, y + 1.5), 0, 0, 0, ON); }, s0 + 15, s1); this.every(300, s => this.landmark('mstop', this.put(s, MX, y + 1.5), 0, 0, 0, ON), s0 + 150, s1);
    /* a train that runs the line */
    const cars = ['mcab', 'mcar', 'mcar', 'mcab'].map((n, i) => { const m = new THREE.Group(); m.rotation.order = 'YXZ'; m.add(this.solo(n, i === 3 ? PI : 0)); m.children[0].castShadow = true; this.group.add(m); return m; }), q = {}; this.movers.push(t => { const l = s1 - s0 - 90, u = (t * 24) % (l * 1.2); cars.forEach((m, i) => { const s = s0 + 50 + u - i * 18.3; m.visible = s < s1 && s > s0; T.pos(s, MX - 1.9, y + 1.9, q); m.position.set(q.x, q.y, q.z); m.rotation.set(0, -q.h, 0); }); });
  },
  crane(s) { this.landmark('mcrane', this.put(s, this.R + 20), 0, 0, 0, { turn: 0 }); },

  /* ---------- race day ---------- */
  stand(s, x, side, len = 46) {
    const q = this.q, b = this.put(s, x), k = len / 50, m = this.putAt(b.solid, 0, 0, 0, side < 0 ? PI : 0), S = signs().ads; this.home('pstand', m.clone().scale(new THREE.Vector3(1, 1, k))); this.claim(m, 5, len * 0.5); for (const z of [-len / 3.2, 0, len / 3.2]) b.sign.sign(-side * 0.3, 0.58, z, 8, 0.9, S[(this.r() * S.length) | 0], 0.15, side < 0 ? PI / 2 : -PI / 2);
    for (let i = 0; i < 7; i++) for (let z = -len / 2 + 0.9; z < len / 2 - 0.6; z += 0.62) if (q() < 0.8) { const up = q() < 0.2; this.home(up ? 'pfan1' : 'pfan0', m.clone().multiply(AT(i * 1.5 + (up ? 0.42 : 0.86), 1 + i * 0.85, z + (q() - 0.5) * 0.14))); }
  },
  cricket(x, z) {
    const r = this.r, q = this.q, m = AT(x, 0, z), g = new Geo(); g.box(0, 0.02, 0, 3.2, 0.03, 21, '#c9b27c'); for (const k of [-1, 1]) { for (const a of [-0.11, 0, 0.11]) g.block(a, 0, k * 10, 0.045, 0.72, 0.045, '#e8d9ae'); g.box(0, 0.04, k * 8.9, 2.7, 0.01, 0.06, '#ffffff'); } for (let i = 0; i < 60; i++) { const a = i / 60 * PI * 2, c = (i + 1) / 60 * PI * 2; g.tube([Math.cos(a) * 46, 0.07, Math.sin(a) * 46], [Math.cos(c) * 46, 0.07, Math.sin(c) * 46], 0.16, 0.16, '#eceadf', { n: 4 }); }
    const o = g.build(this.mats.solid); o.position.set(x, 0, z); this.group.add(o); this.own.push(o.geometry); const man = (a, b, bat) => this.home(bat ? 'pcrick1' : 'pcrick0', m.clone().multiply(AT(a, 0, b)).multiply(new THREE.Matrix4().makeRotationY(Math.atan2(b, -a) + PI)), undefined); man(0.7, 9.2, true); man(0.9, -8.8, true); man(-0.8, -12); man(0.2, 13); for (let i = 0; i < 9; i++) { const a = i * 0.7 + r(), d = 16 + r() * 22; man(Math.cos(a) * d, Math.sin(a) * d); }
  },

  /* ---------- squares and gardens ---------- */
  /* A lawn beside the road inside a low stone edge, from a to b metres off the road's edge. */
  lawn(k, s0, s1, a, b, { y = 0.1, fence = false, trees = 0, palms = 0, tall = 8 } = {}) {
    const q = this.q, p = this.out(k, a), o = this.out(k, b), l = Math.min(p, o), r = Math.max(p, o), C = [0.42, 0.39, 0.33], edge = (x, e) => this.ribbon('wall', s0, s1, [[x, -0.06, 0.6], [x + e * 0.02, y + 0.13, 1], [x + e * 0.28, y + 0.13, 1], [x + e * 0.3, y - 0.03, 0.7]], { layer: this.look.stone }); this.strip(s0, s1, [[l, y, '#5f8a3c'], [r, y, null]], { step: 10 }); edge(l, 1); edge(r, -1); for (const s of [s0, s1]) { const g = this.put(s, (l + r) / 2).lot; g.kind = 2; g.box(-(r - l) / 2, (r - l) / 2, -0.06, y + 0.13, -0.14, 0.14, C); }
    if (fence) { const h = this.railing(), m = 2.4; for (const x of [l + 0.14, r - 0.14]) for (let s = s0 + m / 2; s < s1; s += m) h.add(this.spot(s, x, y + 0.1)); for (const s of [s0, s1]) for (let x = l + m / 2; x < r; x += m) h.add(this.spot(s, x, y + 0.1, PI / 2)); }
    for (const [n, f] of [[trees, b => this.tree(b.solid, tall * (0.85 + q() * 0.35), null, q() < 0.12 ? '#e8542a' : null)], [palms, b => this.palmTree(b.solid, tall * (0.9 + q() * 0.3))]]) if (n) { for (const x of [l + 1.6, r - 1.6]) for (let s = s0 + 2; s < s1 - 1; s += n * (0.85 + q() * 0.3)) f(this.put(s, x, y)); for (const s of [s0 + 1.8, s1 - 1.8]) for (let x = l + n; x < r - n * 0.6; x += n * (0.85 + q() * 0.3)) f(this.put(s, x, y)); }
  },
  /* A ring of grass and flowers round a fountain. */
  ring(s, x, r0, r1) {
    const q = this.q, T = this.track, c = T.pos(s, x, 0.1), n = 28, G = rgb('#5f8a3c'), at = (i, r) => [c.x + Math.cos(i / n * 2 * PI) * r, c.y, c.z + Math.sin(i / n * 2 * PI) * r], k = this.put(s, x).lot; k.kind = 2; for (let i = 0; i < n; i++) { this.tile(s, at(i, r0), at(i, r1), at(i + 1, r1), at(i + 1, r0), G); for (const [r, e] of [[r0, -0.24], [r1, 0.24]]) { const A = j => [Math.cos(j / n * 2 * PI), Math.sin(j / n * 2 * PI)], [a, b] = A(i), [f, g] = A(i + 1), P = (u, v, m, y) => [u * m, y, v * m], t = [0.45, 0.42, 0.36], up = (w, h, y, d) => e > 0 ? k.quad(w, h, y, d, t) : k.quad(h, w, d, y, t); k.quad(P(f, g, Math.max(r, r + e), 0.26), P(a, b, Math.max(r, r + e), 0.26), P(a, b, Math.min(r, r + e), 0.26), P(f, g, Math.min(r, r + e), 0.26), t); up(P(f, g, r + e, -0.06), P(a, b, r + e, -0.06), P(a, b, r + e, 0.26), P(f, g, r + e, 0.26)); } }
    for (let i = 0; i < r1 * 6; i++) { const a = i / (r1 * 6) * 2 * PI, r = r0 + 0.5 + (r1 - r0 - 1) * (i % 2 ? 0.25 : 0.8); this.sprout(c.x + Math.cos(a) * r, c.y - 0.05, c.z + Math.sin(a) * r, 0.6 + q() * 0.35, q() < 0.7 ? 8 : 4); }
  },
  /* Iron railings on a stone base, in lengths of 2.4 metres. */
  railing() {
    let h = this.flock.get('railing'); if (h) return h; const make = far => { const k = new Kit(), I = [0.035, 0.04, 0.04]; k.box(-0.13, 0.13, 0, 0.26, -1.2, 1.2, [0.42, 0.39, 0.33]); k.kind = 5; for (const y of [0.42, 1.22]) k.box(-0.018, 0.018, y, y + 0.05, -1.2, 1.2, I); k.kind = 2; if (!far) for (let i = 0; i < 12; i++) k.box(-0.011, 0.011, 0.26, 1.36, -1.1 + i * 0.2 - 0.011, -1.1 + i * 0.2 + 0.011, I); k.box(-0.05, 0.05, 0.26, 1.42, -1.25, -1.15, I); return this.keep(k.build()); }; this.flock.set('railing', h = new Herd(this, this.mats.house, [{ geo: make(false), to: 75, shadow: true }, { geo: make(true), to: 320 }])); return h;
  },
  /* Stone bollards with a chain's sag between them, along the edge of a square. */
  bollards(k, s0, s1, a) { const h = this.thing('bollard', () => { const g = new Kit(), C = [0.40, 0.37, 0.31]; g.pipe([[0, 0, 0], [0, 0.1, 0], [0, 0.12, 0], [0, 0.62, 0], [0, 0.66, 0], [0, 0.74, 0], [0, 0.82, 0]], [0.17, 0.17, 0.12, 0.10, 0.13, 0.12, 0.02], C, 8); g.kind = 5; g.pipe([[0, 0.56, 0], [0, 0.40, 0.55], [0, 0.36, 1.1], [0, 0.40, 1.65], [0, 0.56, 2.2]], 0.022, [0.06, 0.06, 0.06], 4); return g; }, 120); for (let s = s0; s < s1; s += 2.2) h.add(this.spot(s, this.out(k, a), a < 5 ? 0.2 : -0.04, PI)); },
  /* Pigeons on the ground round a place. */
  pigeons(b, x, z, r, n) {
    const q = this.q, h = this.thing('pigeon', () => { const g = new Kit(), C = [0.17, 0.18, 0.21]; g.kind = 24; g.pipe([[0, 0.13, 0.20], [0, 0.135, 0.10], [0, 0.15, 0], [0, 0.17, -0.07], [0, 0.22, -0.10], [0, 0.265, -0.11], [0, 0.285, -0.125], [0, 0.275, -0.17]], [0.012, 0.045, 0.072, 0.066, 0.038, 0.034, 0.028, 0.004], C, 6); g.kind = 2; for (const e of [-1, 1]) g.box(e * 0.03 - 0.006, e * 0.03 + 0.006, 0, 0.09, -0.01, 0.01, [0.45, 0.12, 0.10]); return g; }, 95);
    for (let i = 0; i < n; i++) { const a = q() * 6.3, d = r * Math.sqrt(q()), m = this.putAt(b.solid, x + Math.cos(a) * d, 0, z + Math.sin(a) * d, q() * 6.3, 0.95 + q() * 0.3); h.add(m, this.some([[1, 1, 1], [0.7, 0.7, 0.75], [1.3, 1.3, 1.3], [0.45, 0.45, 0.5], [3.4, 3.3, 3.2]])); }
  },
  /* Houses behind an open place, one row after another. */
  behind(k, s0, s1, a, n = 1, style = 3) { const q = this.q; for (let j = 0; j < n; j++) for (let s = s0 + q() * 8; s < s1;) { const d = 18 + q() * 16, x = this.out(k, a + j * 30 + 8.5); this.slab(this.put(s + d / 2, x), style, 17, d, 14 + q() * 12 + j * 12, this.some(FORT)); s += d + 1.5 + (q() < 0.2 ? 9 : 0); } },

  /* ---------- animals and parked things ---------- */
  flamingo(g) { const q = this.q; this.home(q() < 0.6 ? 'pflam0' : 'pflam1', this.putAt(g, 0, -0.05, 0, 0, 0.86 + q() * 0.3)); g.off = true; },
  scooter(s, x, turn = 0) { const b = this.put(s, x, 0.2, turn); this.home('pscoot', this.putAt(b.solid, 0, 0, 0, (this.q() - 0.5) * 0.14), this.some(SCOOTS)); },
  /* Lorries at rest: drawn along with the traffic. */
  lorry(s, x, turn) { const mix = this.route.mix, k = ['truck', 'truck', 'trailer', 'tanker', 'truck'].filter(n => mix[n]); if (k.length) this.rest(this.some(k), s, x, turn); },
  rest(n, s, x, turn = 0, y = 0) { if (!this.route.mix[n]) return; const p = this.track.pos(s, x, y), o = new THREE.Group(); o.position.set(p.x, p.y - 0.05, p.z); o.rotation.y = -(p.h + turn); o.userData = { real: true, fleet: n, v: 0, dark: 0 }; this.group.add(o); this.parked.push(o); },

  /* ---------- after the recipe: its moving things ---------- */
  extras: {
    sobo() {
      const { q, L, R } = this, cabs = (k, s, n, a) => { for (let i = 0; i < n; i++) this.rest('taxi', s + i * 5.4, this.out(k, a), 0, a < 5 ? 0.25 : 0); };
      /* the square at the arch, and the hotel's front garden */
      const b = this.put(120, R + 46, 0.02); for (const [x, z, r, n] of [[-22, -14, 6, 34], [-16, 12, 5, 26], [-30, 30, 4, 16]]) this.pigeons(b, x, z, r, n); this.folk(b, 34, [-38, -12], 0, [-46, 46]); this.folk(b, 12, [-10, 8], 0, [-34, -26]); for (const z of [-30, 34]) this.many('balloons', [60, 300]).add(this.putAt(b.solid, -26, 0, z, 1)); this.bollards(1, 30, 215, 5.3); this.lawn(1, 18, 62, 12, 30, { palms: 9, tall: 9 }); this.lawn(1, 172, 214, 12, 30, { palms: 9, tall: 9 });
      this.lawn(-1, 52, 98, 7, 13.5, { palms: 11, tall: 9 }); this.lawn(-1, 112, 158, 7, 13.5, { palms: 11, tall: 9 }); for (const [a, e] of [[53, 97], [113, 157]]) this.hedge(L - 8.1, a, e, { y: 0.1, tall: 0.8, wide: 0.2, gap: 0.5, bare: -9 }); this.behind(-1, -40, 290, 92, 2);
      /* the green by the clock tower */
      this.lawn(1, 768, 866, 7, 96, { fence: true, trees: 11, tall: 11 }); { const g = this.put(817, R + 52, 0.1); [[0, 9, 1], [0.8, -9], [-0.7, -13], [12, 16], [-15, 12], [22, -4], [-24, -8], [14, -22], [-13, -26], [5, 30]].forEach(([x, z, bat]) => this.home(bat ? 'pcrick1' : 'pcrick0', this.putAt(g.solid, x, 0, z, Math.atan2(z, -x) + PI))); } this.behind(1, 745, 905, 103, 2); cabs(1, 776, 4, 1.25);
      /* gardens either side of the domed hall */
      this.lawn(-1, 852, 880, 7, 52, { fence: true, trees: 10, palms: 14, tall: 8 }); this.lawn(-1, 950, 978, 7, 52, { fence: true, trees: 10, palms: 14, tall: 8 }); this.behind(-1, 840, 990, 78, 2);
      /* the fountains' square */
      for (const [s, x] of [[1600, L - 19], [1570, R + 20]]) { this.ring(s, x, 7.4, 9.8); const g = this.put(s, x, 0); this.pigeons(g, 11, 6, 3, 14); this.folk(g, 9, [-13, 13], 0, [11, 16]); } this.bollards(-1, 1564, 1676, 5.3); this.bollards(1, 1506, 1636, 5.3); this.behind(-1, 1540, 1700, 70); this.behind(1, 1480, 1660, 70);
      /* the station's forecourt */
      cabs(-1, 2700, 5, 7.4); this.lawn(-1, 2592, 2650, 7, 15, { trees: 12, tall: 8 }); this.lawn(-1, 2842, 2900, 7, 15, { trees: 12, tall: 8 }); { const g = this.put(2745, L - 12, 0); this.pigeons(g, 0, 20, 4, 22); this.folk(g, 26, [-4, 4], 0, [-60, 60]); } this.behind(-1, 2560, 2935, 104, 1);
    },
    weh() { for (const m of this.loose()) this.recast(m, 'mjet'); },
    samruddhi() { const all = this.loose(); all.filter(m => !m.castShadow).forEach(m => this.recast(m, 'pblade', PI)); all.filter(m => m.castShadow).forEach((m, j) => { const he = !((j >> 1) % 3); this.recast(m, he ? (j & 1 ? 'pbuckg' : 'pbucks') : j & 1 ? 'pdoeg' : 'pdoes', 0, he ? BUCK : DOE); }); },
    course() {
      const run = this.runners || [], n = run.length; if (!n) return; const T = this.track, q = {}, o = new THREE.InstancedMesh(this.store.city.phorse[0], this.mats.front, n), m = new THREE.Matrix4(), a = new THREE.Matrix4(); run.forEach((_, i) => o.setColorAt(i, new THREE.Color(...COATS[i % COATS.length]))); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; this.group.add(o); this.own.push(o);
      this.movers.push((t, dt, ps, cam) => { let near = 1e9; run.forEach(([s, x], i) => { const w = t * 2.15 + i * 0.37, u = (s + t * (15.6 + 0.35 * Math.sin(i * 2.4)) + Math.sin(t * 0.13 + i * 1.7) * 9) % T.len; T.pos(u, x, Math.abs(Math.sin(w * PI)) * 0.16 - 0.03, q); m.makeRotationY(-q.h).setPosition(q.x, q.y, q.z).multiply(a.makeRotationX(Math.sin(w * PI * 2) * 0.06)); o.setMatrixAt(i, m); if (cam) near = Math.min(near, Math.hypot(q.x - cam.position.x, q.z - cam.position.z)); }); o.instanceMatrix.needsUpdate = true; o.visible = near < 700; });
    },
  },
};
