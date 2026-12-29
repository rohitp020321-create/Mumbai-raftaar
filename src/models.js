/* Bikes, riders and Mumbai traffic. Front is -z, ground is y = 0, back faces the camera. */
import * as THREE from '../vendor/three.js';
import { Geo, mixc } from './geo.js';
import { signs, plate } from './art.js';

const TYRE = '#1b1c1f', METAL = '#a9adb3', DARK = '#2a2c31', TAIL = '#ff2a1c', AMBER = '#ff9a1f', LAMP = '#fff3cf';
const SKIN = '#9a6440';

function wheel(g, x, z, r, w, hub = '#c9ccd0') {
  g.cyl(x, r - w / 2, z, r * 2, w, TYRE, { n: 12, rz: Math.PI / 2 });
  g.cyl(x + Math.sign(x) * 0.012, r - w / 2, z, r * 1.15, w, hub, { n: 8, rz: Math.PI / 2 });
}
function plates(d, text, y, z, w = 0.42, x = 0) { d.sign(x, y, z, w, w * 0.47, plate(text), 0.12); }

/* ---------- bikes ---------- */
const SHAPES = {
  commuter: { seat: 0.8, lean: 0.12, bar: 0.98, barW: 0.7, tail: 0.86, tyre: 0.1, peg: [0.36, 0.08], fat: 0.9 },
  street: { seat: 0.82, lean: 0.34, bar: 0.98, barW: 0.72, tail: 0.98, tyre: 0.15, peg: [0.4, 0.26], fat: 1 },
  classic: { seat: 0.78, lean: 0.06, bar: 1.04, barW: 0.78, tail: 0.84, tyre: 0.14, peg: [0.36, 0.02], fat: 1.12 },
  sport: { seat: 0.84, lean: 0.62, bar: 0.9, barW: 0.6, tail: 1.08, tyre: 0.19, peg: [0.46, 0.36], fat: 1.05 },
};
export function makeBike({ kind, paint, jacket = '#24262b', helmet = '#f7f3ea', plateText }, mat, signMat) {
  const s = SHAPES[kind], f = s.fat, g = new Geo(), d = new Geo(true), group = new THREE.Group();
  const dk = mixc(paint, '#000', 0.35), R = 0.31;
  /* frame, engine, exhaust */
  g.tube([0, 0.95, -0.5], [0, 0.42, -0.1], 0.09, 0.08, DARK);
  g.hull([[-0.34, 0.26, 0.24], [0.2, 0.24, 0.26], [0.26, 0.5, 0.26], [-0.02, 0.62, 0.3], [-0.36, 0.56, 0.26]], kind === 'sport' ? DARK : '#5a5e66');
  for (const x of [-0.16, 0.16]) g.box(x, 0.42, -0.06, 0.05, 0.2, 0.24, METAL);
  for (const x of [-1, 1]) {
    g.tube([x * 0.13, R, 0.68], [x * 0.12, 0.42, 0.14], 0.07, 0.08, kind === 'classic' ? METAL : DARK);
    g.tube([x * 0.14, 0.4, 0.6], [x * 0.13, s.tail - 0.08, 0.42], 0.06, 0.05, kind === 'sport' ? DARK : '#d3a02a');
    g.tube([x * 0.11, R, -0.7], [x * 0.1, s.bar - 0.04, -0.48], 0.065, 0.075, METAL);
  }
  if (kind === 'sport') { g.tube([0.2, 0.32, 0.1], [0.24, 0.62, 0.72], 0.1, 0.13, METAL, { n: 8 }); g.tube([0.24, 0.62, 0.72], [0.243, 0.635, 0.75], 0.1, 0.1, '#111', { n: 8 }); }
  else { g.tube([0.2, 0.28, -0.1], [0.23, 0.36, 0.86], 0.08, kind === 'classic' ? 0.12 : 0.11, '#c5c9ce', { n: 8 }); g.tube([0.23, 0.36, 0.86], [0.23, 0.362, 0.885], 0.08, 0.08, '#111', { n: 8 }); }
  /* tank */
  g.hull([[-0.42, 0.74, 0.2 * f], [0.02, 0.7, 0.2 * f], [0.06, 0.84, 0.24 * f], [-0.12, 0.98, 0.3 * f], [-0.36, 0.98, 0.32 * f], [-0.48, 0.88, 0.22 * f]], paint, { side: dk });
  if (kind === 'classic') { g.box(0, 0.9, -0.2, 0.345, 0.07, 0.24, '#d8dade'); g.box(0, 0.905, -0.2, 0.35, 0.02, 0.22, '#b88a2c'); }
  /* seat and tail */
  g.hull([[-0.02, s.seat - 0.09, 0.2], [0.66, s.tail - 0.1, 0.2], [0.7, s.tail - 0.01, 0.22], [0.36, s.seat + 0.02, 0.27], [0, s.seat, 0.22]], '#1d1e22');
  if (kind === 'sport' || kind === 'street') {
    g.hull([[0.34, s.seat - 0.1, 0.26], [0.86, s.tail - 0.05, 0.13], [0.88, s.tail + 0.02, 0.14], [0.52, s.tail + 0.05, 0.24], [0.36, s.seat + 0.02, 0.28]], paint, { side: dk });
    g.box(0, s.tail - 0.02, 0.885, 0.15, 0.05, 0.03, TAIL, { glow: 1.4 });
  } else {
    for (const x of [-0.13, 0.13]) g.box(x, s.seat - 0.17, 0.32, 0.06, 0.2, 0.34, paint);
    g.tube([-0.13, s.tail + 0.02, 0.62], [-0.13, s.tail + 0.06, 0.92], 0.03, 0.03, METAL); g.tube([0.13, s.tail + 0.02, 0.62], [0.13, s.tail + 0.06, 0.92], 0.03, 0.03, METAL);
    g.tube([-0.13, s.tail + 0.06, 0.92], [0.13, s.tail + 0.06, 0.92], 0.03, 0.03, METAL);
    g.box(0, s.tail - 0.1, 0.84, 0.17, 0.09, 0.06, TAIL, { glow: 1.4 });
  }
  g.hull([[0.72, 0.5, 0.16], [0.98, 0.42, 0.16], [1.0, 0.46, 0.16], [0.86, s.tail - 0.1, 0.14], [0.74, s.tail - 0.1, 0.14]], kind === 'classic' ? paint : DARK);
  for (const x of [-0.19, 0.19]) { g.box(x, s.tail - 0.14, 0.82, 0.08, 0.05, 0.05, AMBER, { glow: 0.35 }); }
  plates(d, plateText, s.tail - 0.25, 1.03, 0.3); g.box(0, s.tail - 0.25, 1.018, 0.3, 0.141, 0.014, '#8d9096');
  /* front mudguard, bars, mirrors, headlight */
  g.hull([[-0.98, 0.56, 0.14], [-0.44, 0.6, 0.14], [-0.5, 0.68, 0.14], [-0.8, 0.7, 0.15]], paint);
  const by = s.bar, bw = s.barW / 2;
  g.tube([-bw, by, -0.34], [bw, by, -0.34], 0.035, 0.035, DARK); g.tube([-bw - 0.02, by, -0.34], [-bw + 0.12, by, -0.34], 0.05, 0.05, '#111'); g.tube([bw + 0.02, by, -0.34], [bw - 0.12, by, -0.34], 0.05, 0.05, '#111');
  for (const x of [-1, 1]) { g.tube([x * (bw - 0.12), by, -0.36], [x * (bw - 0.02), by + 0.2, -0.42], 0.018, 0.018, DARK); g.box(x * (bw + 0.02), by + 0.22, -0.42, 0.14, 0.08, 0.03, DARK); g.box(x * (bw + 0.02), by + 0.22, -0.4, 0.12, 0.062, 0.01, '#9fc3d8', { glow: 0.12 }); }
  g.box(0, by - 0.02, -0.4, 0.2, 0.05, 0.12, DARK, { rx: 0.5 }); g.box(0, by + 0.012, -0.385, 0.15, 0.02, 0.08, '#7fe0c8', { rx: 0.5, glow: 0.7 });
  if (kind === 'sport') {
    g.hull([[-0.98, 0.72, 0.16], [-0.5, 0.5, 0.36], [-0.34, 0.9, 0.42], [-0.52, 1.06, 0.36], [-0.8, 0.94, 0.28]], paint, { side: dk });
    g.hull([[-0.4, 0.28, 0.3], [0.16, 0.24, 0.3], [0.1, 0.56, 0.36], [-0.5, 0.72, 0.38]], paint, { side: dk });
    g.hull([[-0.8, 0.95, 0.24], [-0.5, 1.06, 0.34], [-0.44, 1.2, 0.24], [-0.56, 1.16, 0.24]], '#4b6472');
    g.box(0, 0.82, -0.94, 0.2, 0.06, 0.05, LAMP, { glow: 1.6 });
  } else { g.ball(0, by - 0.12, -0.62, 0.24, 0.24, 0.22, kind === 'classic' ? '#c5c9ce' : paint); g.ball(0, by - 0.12, -0.69, 0.19, 0.19, 0.1, LAMP, { glow: 1.6 }); }

  /* wheels spin on their own */
  const mk = w => { const q = new Geo(); q.ring(0, 0, 0, R - w * 0.42, w * 0.46, TYRE); q.ring(0, 0, 0, R - w * 0.9 - 0.01, 0.025, METAL); q.cyl(0, -0.05, 0, 0.12, 0.1, METAL, { rz: Math.PI / 2 }); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; q.tube([0, 0, 0], [0, Math.cos(a) * (R - w), Math.sin(a) * (R - w)], 0.035, 0.025, METAL, { n: 4 }); } return q.build(mat); };
  const wf = mk(s.tyre * 0.8), wr = mk(s.tyre); wf.position.set(0, R, -0.7); wr.position.set(0, R, 0.68);

  /* rider: a separate mesh so a crash can throw them off */
  const q = new Geo(), L = s.lean, hip = [0, s.seat + 0.1, 0.24], ch = [0, s.seat + 0.1 + 0.5 * Math.cos(L), 0.24 - 0.55 * Math.sin(L) - 0.05];
  const pants = '#31415c', jd = mixc(jacket, '#000', 0.3), stripe = mixc(paint, '#fff', 0.15);
  q.ball(0, hip[1], hip[2] + 0.02, 0.36, 0.26, 0.34, pants);
  q.hull([[hip[2] - 0.12, hip[1] - 0.02, 0.28], [hip[2] + 0.12, hip[1] - 0.02, 0.3], [ch[2] + 0.17, ch[1] - 0.06, 0.42], [ch[2] + 0.1, ch[1] + 0.09, 0.36], [ch[2] - 0.1, ch[1] + 0.09, 0.32], [ch[2] - 0.14, ch[1] - 0.12, 0.38]], jacket, { side: jd });
  { /* stripe across the back */
    const a = t => [hip[2] + 0.125 + (ch[2] + 0.17 - hip[2] - 0.12) * t, hip[1] - 0.02 + (ch[1] - 0.04 - hip[1]) * t];
    const [z0, y0] = a(0.62), [z1, y1] = a(0.84);
    q.quad([-0.19, y0, z0 + 0.012], [0.19, y0, z0 + 0.012], [0.202, y1, z1 + 0.012], [-0.202, y1, z1 + 0.012], stripe, 0.12);
  }
  for (const x of [-1, 1]) {
    const kn = [x * 0.24, s.seat - 0.06, -0.14], ft = [x * 0.21, s.peg[0], s.peg[1]], sh = [x * 0.2, ch[1] + 0.02, ch[2]], hd = [x * (bw - 0.05), by + 0.03, -0.33];
    const el = [x * (bw + 0.02), (sh[1] + hd[1]) / 2 - 0.06, (sh[2] + hd[2]) / 2 + 0.05];
    q.tube([x * 0.1, hip[1], hip[2]], kn, 0.18, 0.13, pants, { n: 7 }); q.tube(kn, [ft[0], ft[1] + 0.06, ft[2]], 0.13, 0.09, pants, { n: 7 });
    q.box(ft[0], ft[1], ft[2] - 0.05, 0.1, 0.1, 0.27, '#1d1e22');
    q.tube(sh, el, 0.145, 0.11, jacket, { n: 7 }); q.tube(el, hd, 0.11, 0.08, jd, { n: 7 }); q.ball(...hd, 0.1, 0.1, 0.12, '#1d1e22', { d: 0 });
    q.ball(sh[0], sh[1], sh[2], 0.17, 0.16, 0.18, jacket);
  }
  const hy = ch[1] + 0.26, hz = ch[2] - 0.1 - L * 0.06;
  q.cyl(0, ch[1] + 0.05, hz + 0.05, 0.12, 0.12, SKIN);
  q.ball(0, hy, hz, 0.28, 0.31, 0.33, helmet, { d: 2 }); q.ball(0, hy + 0.012, hz - 0.03, 0.276, 0.165, 0.312, '#15181d', { d: 2 });
  q.ball(0, hy + 0.004, hz + 0.002, 0.085, 0.328, 0.35, stripe, { d: 2 }); q.ball(0, hy - 0.105, hz + 0.004, 0.235, 0.085, 0.285, '#1d1e22', { d: 2 });
  const rider = q.build(mat), body = g.build(mat), sign = d.build(signMat);
  group.add(body, sign, wf, wr, rider);
  group.userData = { wf, wr, rider };
  return group;
}

/* ---------- traffic ---------- */
const CARS = ['#e9e7e1', '#b9bdc2', '#7b1f26', '#24477c', '#4b4f56', '#c9542b', '#e9e7e1', '#2f6b57', '#d8c9a4'];

function car(g, d, c, o) {
  const { L, W, H, bonnet, boot, roof = c, tail = 0.62, waist = 0.92 } = o, a = -L / 2, b = L / 2, dk = mixc(c, '#000', 0.22);
  g.hull([[a + 0.06, 0.24, W * 0.92], [b - 0.05, 0.26, W * 0.92], [b, 0.55, W], [b - 0.06, waist, W * 0.96], [a + 0.25, waist - 0.08, W * 0.94], [a, 0.6, W * 0.97]], c, { side: dk });
  const ws = a + bonnet, wr = b - boot;
  g.hull([[ws, waist - 0.06, W * 0.92], [wr, waist - 0.03, W * 0.92], [wr - 0.3 * (boot > 0.5 ? 1.5 : 0.7), H - 0.06, W * 0.78], [ws + 0.62, H - 0.06, W * 0.78]], '#22303a');
  g.hull([[ws + 0.55, H - 0.07, W * 0.8], [wr - 0.2 * (boot > 0.5 ? 1.7 : 0.8), H - 0.07, W * 0.8], [wr - 0.36 * (boot > 0.5 ? 1.3 : 0.8), H, W * 0.72], [ws + 0.7, H, W * 0.72]], roof);
  for (const x of [-1, 1]) { /* pillars */
    g.tube([x * W * 0.455, waist - 0.05, wr], [x * W * 0.39, H - 0.05, wr - 0.3 * (boot > 0.5 ? 1.5 : 0.7)], 0.1, 0.09, roof, { n: 4 });
    g.tube([x * W * 0.455, waist - 0.05, ws], [x * W * 0.39, H - 0.05, ws + 0.62], 0.07, 0.07, roof, { n: 4 });
    g.box(x * W * 0.4, tail + 0.08, b - 0.005, W * 0.15, 0.16, 0.06, TAIL, { glow: 0.95 }); g.box(x * W * 0.4, tail - 0.03, b + 0.002, W * 0.15, 0.06, 0.05, AMBER, { glow: 0.3 });
    g.box(x * W * 0.38, 0.62, a + 0.03, W * 0.16, 0.13, 0.08, LAMP, { glow: 1.4 });
    g.box(x * (W * 0.5 + 0.06), waist + 0.04, ws + 0.35, 0.14, 0.11, 0.08, dk);
    for (const z of [a + 0.72, b - 0.72]) wheel(g, x * (W / 2 - 0.08), z, 0.3, 0.2);
  }
  g.box(0, 0.36, b + 0.01, W * 0.96, 0.15, 0.1, o.bumper || DARK); g.box(0, 0.36, a, W * 0.96, 0.15, 0.1, o.bumper || DARK);
  plates(d, o.plate, 0.56, b + 0.035, 0.46);
}

function bus(g, d, c, o) {
  const L = o.L, W = 2.5, H = o.H, a = -L / 2, b = L / 2, cream = o.band;
  g.hull([[a, 0.4, W], [b, 0.4, W], [b, H - 0.15, W], [b - 0.15, H, W * 0.94], [a + 0.15, H, W * 0.94], [a, H - 0.15, W]], c);
  const deck = (y, h) => {
    for (const x of [-1, 1]) { g.box(x * (W / 2 + 0.005), y, 0, 0.03, h, L - 0.7, '#25323b'); for (let z = a + 1.4; z < b - 0.6; z += 1.35) g.box(x * (W / 2 + 0.012), y, z, 0.03, h, 0.1, c); }
    g.box(0, y, b + 0.005, W * 0.78, h, 0.03, '#25323b'); g.box(0, y, a - 0.005, W * 0.9, h, 0.03, '#25323b');
  };
  deck(1.95, 0.8); if (o.double) deck(3.55, 0.8);
  g.box(0, 1.35, 0, W + 0.03, 0.16, L + 0.03, cream); if (o.double) g.box(0, 2.75, 0, W + 0.03, 0.16, L + 0.03, cream);
  g.box(0, 0.42, b + 0.04, W, 0.2, 0.14, DARK); g.box(0, 0.42, a - 0.04, W, 0.2, 0.14, DARK);
  for (const x of [-1, 1]) {
    g.box(x * 1.02, 0.95, b + 0.02, 0.26, 0.34, 0.05, TAIL, { glow: 0.95 }); g.box(x * 1.02, 0.7, b + 0.02, 0.26, 0.12, 0.05, AMBER, { glow: 0.35 });
    g.box(x * 0.95, 0.75, a - 0.02, 0.34, 0.2, 0.05, LAMP, { glow: 1.4 });
    for (const z of [a + 2, b - 2.4]) wheel(g, x * (W / 2 - 0.14), z, 0.48, 0.3);
  }
  d.sign(0, o.double ? 2.98 : 2.58, b + 0.03, 1.5, 0.33, signs().best[o.sign], 1.1); plates(d, o.plate, 0.66, b + 0.12, 0.5);
  if (o.ad != null) d.sign(0, 1.12, b + 0.035, 1.6, 0.5, signs().ads[o.ad], 0.15);
}

const BUILD = {
  taxi(g, d, v, pl) { car(g, d, '#1d1e22', { L: 4, W: 1.6, H: 1.52, bonnet: 0.95, boot: 0.75, roof: '#f6c21a', plate: pl, bumper: '#b9bdc2', tail: 0.66 }); g.box(0, 1.57, -0.1, 0.42, 0.13, 0.2, '#f7f3ea', { glow: 0.5 }); g.box(0, 1.55, 0.2, 1.05, 0.03, 0.9, '#8c9096'); },
  hatch(g, d, v, pl) { car(g, d, CARS[v % 9], { L: 3.7, W: 1.65, H: 1.5, bonnet: 0.75, boot: 0.12, plate: pl, tail: 0.8 }); },
  sedan(g, d, v, pl) { car(g, d, CARS[(v + 3) % 9], { L: 4.5, W: 1.75, H: 1.45, bonnet: 1.05, boot: 0.8, plate: pl, tail: 0.68 }); },
  suv(g, d, v, pl) { car(g, d, CARS[(v + 1) % 9], { L: 4.6, W: 1.85, H: 1.82, bonnet: 1.05, boot: 0.08, waist: 1.08, plate: pl, tail: 0.88 }); for (const x of [-0.7, 0.7]) g.box(x, 1.86, 0.4, 0.05, 0.05, 2.2, METAL); },
  auto(g, d, v, pl) {
    const y = '#f6c21a', k = '#1d1e22';
    g.hull([[-0.75, 0.3, 1.0], [1.25, 0.3, 1.3], [1.33, 0.55, 1.32], [1.25, 0.95, 1.32], [0.3, 0.9, 1.32], [-0.6, 0.55, 1.2]], k);
    g.hull([[-1.3, 0.45, 0.4], [-0.8, 0.32, 0.9], [-0.72, 1.0, 1.0], [-1.12, 0.95, 0.5]], k);
    g.hull([[-0.9, 1.62, 1.1], [1.18, 1.62, 1.3], [1.24, 1.72, 1.28], [0.9, 1.84, 1.1], [-0.6, 1.82, 1.0]], y);
    g.hull([[0.95, 0.95, 1.32], [1.32, 0.95, 1.3], [1.2, 1.66, 1.28], [0.9, 1.66, 1.28]], y); g.box(0, 1.36, 1.28, 0.78, 0.36, 0.06, '#22303a', { rx: -0.16 });
    for (const x of [-1, 1]) {
      g.tube([x * 0.48, 0.98, -0.78], [x * 0.52, 1.65, -0.6], 0.05, 0.05, k, { n: 4 }); g.tube([x * 0.63, 0.9, 0.35], [x * 0.62, 1.65, 0.35], 0.05, 0.05, k, { n: 4 });
      wheel(g, x * 0.58, 0.85, 0.23, 0.14); g.box(x * 0.54, 0.74, 1.32, 0.16, 0.2, 0.05, TAIL, { glow: 0.95 }); g.box(x * 0.54, 0.58, 1.33, 0.16, 0.07, 0.05, AMBER, { glow: 0.3 });
    }
    wheel(g, 0.01, -1.02, 0.23, 0.14); g.box(0, 0.8, -1.2, 0.18, 0.16, 0.08, LAMP, { glow: 1.4 });
    g.box(0, 1.0, 0.6, 1.1, 0.5, 0.16, '#6b3b2b'); g.ball(0, 1.42, -0.2, 0.2, 0.24, 0.22, '#1b1310'); g.box(0, 1.1, -0.2, 0.42, 0.42, 0.24, '#b98d57');
    plates(d, pl, 0.7, 1.345, 0.36);
  },
  tempo(g, d, v, pl) {
    const c = ['#e9e7e1', '#2b6cb0', '#f0b429'][v % 3];
    g.hull([[-2.3, 0.4, 1.6], [-1.0, 0.4, 1.65], [-1.0, 1.9, 1.5], [-1.75, 1.9, 1.45], [-2.3, 1.1, 1.6]], c); g.box(0, 1.45, -2.0, 1.4, 0.55, 0.3, '#22303a', { rx: -0.6 });
    g.block(0, 0.65, 0.65, 1.7, 0.12, 3.2, DARK); g.block(0, 0.75, 0.65, 1.68, 1.2, 3.15, mixc(c, '#8a6a3f', 0.5)); g.hull([[-0.85, 1.95, 1.7], [2.2, 1.95, 1.7], [1.9, 2.3, 1.3], [-0.6, 2.3, 1.3]], ['#2f6fb5', '#3c7f4c', '#b0502c'][v % 3]);
    for (let x = -0.7; x < 0.8; x += 0.35) g.box(x, 1.35, 2.25, 0.05, 1.15, 0.04, DARK);
    for (const x of [-1, 1]) { wheel(g, x * 0.72, -1.55, 0.32, 0.2); wheel(g, x * 0.72, 1.4, 0.32, 0.24); g.box(x * 0.72, 0.55, 2.28, 0.2, 0.14, 0.05, TAIL, { glow: 0.95 }); g.box(x * 0.6, 0.75, -2.32, 0.22, 0.16, 0.05, LAMP, { glow: 1.4 }); }
    d.sign(0, 0.86, 2.29, 1.2, 0.26, signs().horn, 0.1); plates(d, pl, 0.52, 2.3, 0.42);
  },
  truck(g, d, v, pl) {
    const c = ['#e07b22', '#c23a2b', '#d8a021'][v % 3], L = 7.6, a = -L / 2, b = L / 2;
    g.block(0, 0.6, a + 0.95, 2.35, 2.0, 1.8, c); g.box(0, 2.05, a - 0.01, 2.0, 0.75, 0.05, '#22303a'); g.block(0, 2.6, a + 0.9, 2.4, 0.35, 1.7, '#1f5fa8'); g.box(0, 2.78, a, 1.9, 0.24, 0.05, '#f7f3ea');
    g.block(0, 0.85, 0.95, 2.4, 0.2, 5.7, DARK); g.block(0, 1.05, 0.95, 2.4, 1.55, 5.65, c); g.box(0, 1.85, 0.95, 2.43, 0.14, 5.68, '#f7f3ea'); g.box(0, 1.2, 0.95, 2.43, 0.12, 5.68, '#1f5fa8');
    for (let i = 0; i < 9; i++) g.ball((i * 0.77) % 1.6 - 0.8, 2.6, -1.4 + i * 0.58, 1.0, 0.55, 0.9, i % 2 ? '#c9b48c' : '#b89f74', { d: 0 });
    for (const x of [-1, 1]) {
      for (const z of [a + 1.0, 1.7, 2.7]) wheel(g, x * 1.03, z, 0.48, 0.3); g.box(x * 0.95, 0.72, b + 0.03, 0.28, 0.2, 0.05, TAIL, { glow: 0.95 }); g.box(x * 0.85, 1.0, a - 0.02, 0.3, 0.22, 0.05, LAMP, { glow: 1.4 });
      g.box(x * 0.62, 1.52, b + 0.0, 0.7, 0.5, 0.05, x > 0 ? '#2e8b57' : '#1f5fa8'); g.ball(x * 0.62, 1.52, b + 0.03, 0.34, 0.34, 0.05, '#f6c21a'); g.box(x * 0.7, 0.35, b + 0.02, 0.55, 0.5, 0.04, '#17181b');
    }
    d.sign(0, 2.24, b - 0.01, 1.9, 0.44, signs().horn, 0.12); d.sign(-0.35, 0.95, b + 0.04, 0.55, 0.26, signs().stop, 0.1); plates(d, pl, 0.95, b + 0.04, 0.5, 0.34);
  },
  tanker(g, d, v, pl) {
    const L = 7, a = -L / 2, b = L / 2, c = v % 2 ? '#e9e7e1' : '#d9772b';
    g.block(0, 0.6, a + 0.9, 2.3, 1.9, 1.7, c); g.box(0, 1.95, a - 0.01, 1.9, 0.7, 0.05, '#22303a'); g.block(0, 0.75, 0.9, 1.2, 0.25, 5.2, DARK);
    g.cyl(0, 1.9 - 2.5, 0.95, 2.2, 5, '#3787c8', { n: 12, rx: Math.PI / 2 }); 
    for (const z of [-1.2, 0.9, 3.0]) g.cyl(0, 1.9 - 0.06, z, 2.26, 0.12, '#f7f3ea', { n: 12, rx: Math.PI / 2 });
    g.block(0, 3.0, 0.9, 0.7, 0.2, 1.2, DARK); g.tube([0, 0.95, b - 0.1], [0, 0.8, b + 0.12], 0.2, 0.2, METAL);
    for (const x of [-1, 1]) { for (const z of [a + 1.0, 1.4, 2.4]) wheel(g, x * 1.0, z, 0.46, 0.3); g.box(x * 0.95, 0.72, b + 0.0, 0.3, 0.2, 0.05, TAIL, { glow: 0.95 }); g.box(x * 0.85, 0.95, a - 0.02, 0.3, 0.2, 0.05, LAMP, { glow: 1.4 }); }
    g.box(0, 0.72, b - 0.03, 2.2, 0.14, 0.06, DARK); d.sign(0, 1.95, b + 0.03, 1.4, 0.42, signs().tanker, 0.1); plates(d, pl, 0.5, b + 0.02, 0.46);
  },
  bus(g, d, v, pl) { bus(g, d, '#cf2027', { L: 10.5, H: 3.05, band: '#f2e6c9', sign: v % 6, plate: pl, ad: v % 8 }); },
  ddbus(g, d, v, pl) { bus(g, d, '#cf2027', { L: 9.6, H: 4.4, band: '#f2e6c9', sign: (v + 2) % 6, plate: pl, double: true, ad: (v + 3) % 8 }); },
  nmmt(g, d, v, pl) { bus(g, d, '#2a9bb8', { L: 10.5, H: 3.05, band: '#f7f5ef', sign: 4, plate: pl, ad: v % 8 }); },
  tmt(g, d, v, pl) { bus(g, d, '#e8e4d8', { L: 10.5, H: 3.05, band: '#2e8b57', sign: (v + 1) % 6, plate: pl, ad: (v + 5) % 8 }); },
};

export function makeVehicle(kind, v, prefix, mat, signMat) {
  const g = new Geo(), d = new Geo(true);
  BUILD[kind](g, d, v, `${prefix}|${String.fromCharCode(65 + (v * 7) % 26, 65 + (v * 11 + 3) % 26)} ${1000 + (v * 2731) % 8999}`);
  const group = new THREE.Group();
  group.add(g.build(mat), d.build(signMat));
  return group;
}

/* ---------- things on the road ---------- */
export function makeItems(mat) {
  const out = {}, one = f => { const g = new Geo(); f(g); return g.build(mat); };
  out.vada = one(g => { /* soft pav, a fat batata vada, red garlic chutney and a fried chilli */
    const pav = '#d98f3c', crumb = '#f3d9a4', o = { glow: 0.35 };
    g.hull([[-0.36, 0.0, 0.62], [0.36, 0.0, 0.62], [0.42, 0.1, 0.76], [0.38, 0.2, 0.74], [-0.38, 0.2, 0.74], [-0.42, 0.1, 0.76]], crumb, o);
    g.hull([[-0.38, 0.44, 0.74], [0.38, 0.44, 0.74], [0.44, 0.56, 0.8], [0.32, 0.74, 0.62], [-0.32, 0.74, 0.62], [-0.44, 0.56, 0.8]], pav, o);
    g.hull([[-0.3, 0.735, 0.58], [0.3, 0.735, 0.58], [0.2, 0.78, 0.4], [-0.2, 0.78, 0.4]], '#e9ab58', o);
    g.ball(0, 0.32, 0, 0.98, 0.36, 0.98, '#e8a01c', { d: 2, glow: 0.4 }); g.ball(0, 0.4, 0, 0.9, 0.16, 0.9, '#c8321a', { d: 1, glow: 0.35 });
    g.tube([-0.05, 0.8, 0.1], [0.3, 0.9, -0.08], 0.11, 0.05, '#3f9b3a', o); g.tube([0.3, 0.9, -0.08], [0.42, 1.0, -0.1], 0.04, 0.03, '#2c6b2a', o);
  });
  out.coin = one(g => { g.cyl(0, -0.04, 0, 0.56, 0.08, '#ffc22e', { n: 16, rx: Math.PI / 2, glow: 0.55 }); g.cyl(0, -0.05, 0, 0.4, 0.1, '#ffe08a', { n: 14, rx: Math.PI / 2, glow: 0.5 }); });
  out.barricade = one(g => {
    for (const y of [0.45, 0.85]) for (let i = 0; i < 5; i++) g.box(-0.44 + i * 0.22, y, 0, 0.22, 0.26, 0.05, i % 2 ? '#f7f5ef' : '#d9252a', { glow: 0.12 });
    for (const x of [-0.5, 0.5]) { g.tube([x, 0, 0.25], [x, 1.05, 0], 0.06, 0.06, '#f6b90f', { n: 4 }); g.tube([x, 0, -0.25], [x, 1.05, 0], 0.06, 0.06, '#f6b90f', { n: 4 }); }
    g.ball(0, 1.12, 0, 0.18, 0.2, 0.18, '#ff7a1a', { glow: 1.5 });
    for (const [x, z] of [[-0.1, 5], [0.1, 9]]) { g.cyl(x, 0, z, 0.36, 0.62, '#f06a1d', { top: 0.2, glow: 0.12 }); g.block(x, 0, z, 0.42, 0.04, 0.42, '#17181b'); }
  });
  out.pothole = one(g => { /* broken edge, dark hole, muddy water */
    const n = 17, k = [1, 0.95, 0.9, 0.97, 1.05, 1.08, 1.0, 0.93, 0.96, 1.04, 1.1, 1.04, 0.95, 0.9, 0.94, 1.02, 1.05];
    const ringOf = (r, y, c, turn = 0) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = r * k[(i + turn) % n], q = r * k[(i + 1 + turn) % n]; g.tri([0, y, 0], [Math.cos(b) * q, y, Math.sin(b) * q * 1.25], [Math.cos(a) * p, y, Math.sin(a) * p * 1.25], c); } };
    ringOf(1.1, 0.02, '#77706a'); ringOf(0.95, 0.03, '#1f1b19', 1); ringOf(0.74, 0.04, '#5b5145', 2); ringOf(0.55, 0.05, '#8a9a9f', 4);
    for (let i = 0; i < 7; i++) g.ball(Math.cos(i * 2.4) * (1.1 + i % 3 * 0.12), 0.04, Math.sin(i * 2.4) * 1.35, 0.14, 0.1, 0.16, '#8a837b', { d: 0 });
  });
  return out;
}
