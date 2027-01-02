/* Landmarks and one-off things for the remade roads. The old recipes still say where each one stands; these put the models down. Mixed into RealRoad. */
import * as THREE from '../vendor/three.js';
import { Geo, rgb } from './geo.js';
import { signs } from './art.js';
import { Kit } from './realkit.js';

const PI = Math.PI, MED = 1.8, AT = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), is = (a, b) => Math.abs(a - b) < 0.02;
/* The recipe's own boxes for this spot are left out. sign: its printed boards stay. folk: so do its people. */
const done = (b, { sign = false, folk = true } = {}) => { b.solid.off = folk ? true : 2; b.sign.off = !sign; };
const ON = { turn: 0, room: false }, CRANES = ['#c8452b', '#2f6fb5', '#e9b93c'].map(rgb), HIDES = ['#e9dfcc', '#8a6242', '#f2f0ea', '#3a2f2a', '#b08a5e'].map(rgb), BUCK = [0.085, 0.052, 0.034], DOE = [0.46, 0.26, 0.11], COATS = ['#6a3f24', '#3a2418', '#8a5a34', '#b5b0a6', '#4a2c1c'].map(rgb), LIME = ['#e9e2d2', '#dcc9a0', '#cfd8c8', '#e3b898', '#b9cdd6'].map(rgb), SCOOTS = ['#c8452b', '#2466a8', '#e8e6df', '#3b3d42', '#d8a021', '#2c7d5b', '#8f979d'].map(rgb);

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
    if (is(x, this.beside(1, 4.3)) && !y) { if (!this.walled) { this.walled = true; const a = this.beside(1, 3.6), T = { layer: 'rock', tint: [1.25, 1.1, 0.92] }; this.ribbon('wall', this.start, this.end, [[a, -0.1, 0.55], [a + 0.18, 2.35, 1]], T); this.ribbon('wall', this.start, this.end, [[a + 0.12, 2.35, 0.7], [a + 0.06, 2.4, 0.9], [a + 0.06, 2.58, 1], [a + 0.9, 2.6, 1], [a + 1.4, 2.3, 0.7]], { layer: this.look.stone }); } done(b); }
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
    for (let i = 1; i <= n; i++) for (const d of [-1, 1]) for (const e of [-1, 1]) { const q = T.pos(s + d * reach * i / n, MX + e * (W - 1.6), 0.5), a = [o.x + Math.cos(o.h) * e * 0.55 + Math.sin(o.h) * d * 1.4, o.y + top + (H - top - 1) * i / n, o.z + Math.sin(o.h) * e * 0.55 - Math.cos(o.h) * d * 1.4], v = f => [a[0] + (q.x - a[0]) * f, a[1] + (q.y - a[1]) * f - Math.sin(f * PI) * reach * i / n * 0.008, a[2] + (q.z - a[2]) * f]; k.pipe([v(0), v(0.33), v(0.66), v(0.965)], 0.10, [0.66, 0.66, 0.63], 5, false); k.kind = 5; k.pipe([v(0.965), v(1)], 0.17, [0.2, 0.2, 0.21], 6, false); k.kind = 2; k.box(q.x - 0.4, q.x + 0.4, q.y - 0.5, q.y + 0.12, q.z - 0.4, q.z + 0.4, [0.44, 0.44, 0.42]); }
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

  /* ---------- animals and parked things ---------- */
  flamingo(g) { const q = this.q; this.home(q() < 0.6 ? 'pflam0' : 'pflam1', this.putAt(g, 0, -0.05, 0, 0, 0.86 + q() * 0.3)); g.off = true; },
  scooter(s, x, turn = 0) { const b = this.put(s, x, 0.2, turn); this.home('pscoot', this.putAt(b.solid, 0, 0, 0, (this.q() - 0.5) * 0.14), this.some(SCOOTS)); },
  /* Lorries at rest: drawn along with the traffic. */
  lorry(s, x, turn) { const p = this.track.pos(s, x, 0), o = new THREE.Group(), mix = this.route.mix, k = ['truck', 'truck', 'trailer', 'tanker', 'truck'].filter(n => mix[n]), n = k[(this.q() * k.length) | 0]; if (!n) return; o.position.set(p.x, p.y - 0.05, p.z); o.rotation.y = -(p.h + turn); o.userData = { real: true, fleet: n, v: 0, dark: 0 }; this.group.add(o); this.parked.push(o); },

  /* ---------- after the recipe: its moving things ---------- */
  extras: {
    weh() { for (const m of this.loose()) this.recast(m, 'mjet'); },
    samruddhi() { const all = this.loose(); all.filter(m => !m.castShadow).forEach(m => this.recast(m, 'pblade', PI)); all.filter(m => m.castShadow).forEach((m, j) => { const he = !((j >> 1) % 3); this.recast(m, he ? (j & 1 ? 'pbuckg' : 'pbucks') : j & 1 ? 'pdoeg' : 'pdoes', 0, he ? BUCK : DOE); }); },
    course() {
      const run = this.runners || [], n = run.length; if (!n) return; const T = this.track, q = {}, o = new THREE.InstancedMesh(this.store.city.phorse[0], this.mats.front, n), m = new THREE.Matrix4(), a = new THREE.Matrix4(); run.forEach((_, i) => o.setColorAt(i, new THREE.Color(...COATS[i % COATS.length]))); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; this.group.add(o); this.own.push(o);
      this.movers.push((t, dt, ps, cam) => { let near = 1e9; run.forEach(([s, x], i) => { const w = t * 2.15 + i * 0.37, u = (s + t * (15.6 + 0.35 * Math.sin(i * 2.4)) + Math.sin(t * 0.13 + i * 1.7) * 9) % T.len; T.pos(u, x, Math.abs(Math.sin(w * PI)) * 0.16 - 0.03, q); m.makeRotationY(-q.h).setPosition(q.x, q.y, q.z).multiply(a.makeRotationX(Math.sin(w * PI * 2) * 0.06)); o.setMatrixAt(i, m); if (cam) near = Math.min(near, Math.hypot(q.x - cam.position.x, q.z - cam.position.z)); }); o.instanceMatrix.needsUpdate = true; o.visible = near < 700; });
    },
  },
};
