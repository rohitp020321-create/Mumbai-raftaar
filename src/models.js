/* Bikes, riders and Mumbai traffic. Front is -z, ground is y = 0, back faces the camera. */
import * as THREE from '../vendor/three.js';
import { Geo, mixc } from './geo.js';
import { signs, plate } from './art.js';
import { LOOKS, EXTRA } from './cars.js';

const TYRE = '#1b1c1f', METAL = '#a9adb3', DARK = '#2a2c31', TAIL = '#ff2a1c', AMBER = '#ff9a1f', LAMP = '#fff3cf';
const SKIN = '#9a6440';

export function wheel(g, x, z, r, w, hub = '#c9ccd0') {
  const s = Math.sign(x) || 1, was = [g.round, g.shine]; g.round = true;
  g.cyl(x, r - w / 2, z, r * 2, w, TYRE, { n: 16, rz: Math.PI / 2 }); g.cyl(x + s * 0.008, r - w / 2, z, r * 1.34, w, '#0f1012', { n: 14, rz: Math.PI / 2 });
  g.shine = 0.6; g.cyl(x + s * 0.014, r - w / 2, z, r * 1.14, w, hub, { n: 12, rz: Math.PI / 2 }); g.shine = 0;
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.box(x + s * (w / 2 + 0.014), r + Math.cos(a) * r * 0.36, z + Math.sin(a) * r * 0.36, 0.02, r * 0.16, r * 0.16, '#2a2c31', { rx: a }); }
  g.cyl(x + s * 0.03, r - w / 2, z, r * 0.3, w, METAL, { n: 8, rz: Math.PI / 2 }); [g.round, g.shine] = was;
}
function plates(d, text, y, z, w = 0.42, x = 0) { d.sign(x, y, z, w, w * 0.47, plate(text), 0.12); }

/* ---------- bikes ---------- */
const SHAPES = {
  commuter: { seat: 0.8, lean: 0.12, bar: 0.98, barW: 0.7, tail: 0.86, tyre: 0.1, peg: [0.36, 0.08], fat: 0.9 },
  street: { seat: 0.82, lean: 0.34, bar: 0.98, barW: 0.72, tail: 0.98, tyre: 0.15, peg: [0.4, 0.26], fat: 1 },
  classic: { seat: 0.78, lean: 0.06, bar: 1.04, barW: 0.78, tail: 0.84, tyre: 0.14, peg: [0.36, 0.02], fat: 1.12 },
  sport: { seat: 0.84, lean: 0.62, bar: 0.9, barW: 0.6, tail: 1.08, tyre: 0.19, peg: [0.46, 0.36], fat: 1.05 },
};
export function makeBike({ kind, paint, accent, jacket = '#24262b', helmet = '#f7f3ea', plateText, lite = false }, mat, signMat) {
  const s = SHAPES[kind], f = s.fat, g = new Geo(), d = new Geo(true), group = new THREE.Group(), sport = kind === 'sport', classic = kind === 'classic';
  const dk = mixc(paint, '#000', 0.35), pale = accent || mixc(paint, '#fff', 0.55), R = 0.31, on = v => { g.shine = v; }; g.round = true; g.lite = lite;
  /* frame, engine, exhaust */
  on(0.25); g.tube([0, 0.97, -0.5], [0, 0.44, -0.12], 0.08, 0.07, DARK); g.tube([0, 0.9, -0.44], [0, s.seat - 0.06, 0.3], 0.07, 0.06, DARK); g.tube([0, 0.44, -0.3], [0, 0.3, 0.2], 0.06, 0.06, DARK); g.tube([0, 0.34, 0.24], [0, s.seat - 0.1, 0.36], 0.06, 0.06, DARK);
  on(0.55); g.cyl(0, 0.24, 0.06, 0.32, 0.28, '#6b7078', { n: 16, rz: Math.PI / 2 }); g.cyl(0, 0.27, -0.13, 0.25, 0.24, '#5a5e66', { n: 14, rz: Math.PI / 2 });
  for (const x of [-1, 1]) g.cyl(x * 0.145, 0.33, 0.06, 0.2, 0.05, classic ? '#d8dade' : '#8d9298', { n: 14, rz: Math.PI / 2 });
  for (let i = 0; i < 6; i++) g.box(0, 0.47 + i * 0.034, -0.12 + i * 0.004, 0.23 - i * 0.008, 0.014, 0.24, '#7d828a', { rx: -0.1 }); g.box(0, 0.56, -0.12, 0.16, 0.22, 0.17, '#4b4f56', { rx: -0.1 }); g.box(0, 0.68, -0.12, 0.2, 0.05, 0.2, METAL, { rx: -0.1 });
  for (const x of [-1, 1]) {
    on(0.5); g.tube([x * 0.125, R, 0.68], [x * 0.11, 0.42, 0.14], 0.055, 0.07, classic ? METAL : DARK);
    const A = [x * 0.15, 0.42, 0.6], B = [x * 0.13, s.tail - 0.1, 0.42]; g.tube(A, B, 0.035, 0.035, METAL); for (let i = 1; i < 8; i++) { const u = 0.12 + i * 0.1; g.ball(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u, 0.075, 0.022, 0.075, sport ? '#d9252a' : '#d3a02a', { d: 0 }); }
    on(0.9); g.tube([x * 0.1, R, -0.7], [x * 0.098, (R + s.bar) / 2, -0.59], 0.07, 0.07, sport ? '#c99a2e' : DARK); g.tube([x * 0.098, (R + s.bar) / 2, -0.59], [x * 0.095, s.bar, -0.46], 0.05, 0.05, METAL);
  }
  on(0.9); g.tube([0.07, 0.6, -0.24], [0.13, 0.36, -0.36], 0.05, 0.05, METAL); g.tube([0.13, 0.36, -0.36], [0.19, 0.24, -0.02], 0.05, 0.055, METAL);
  if (sport) { g.tube([0.19, 0.24, -0.02], [0.21, 0.36, 0.3], 0.055, 0.08, METAL); g.tube([0.21, 0.36, 0.3], [0.25, 0.66, 0.76], 0.12, 0.13, '#8f949b', { n: 12 }); g.tube([0.25, 0.655, 0.755], [0.252, 0.67, 0.775], 0.09, 0.09, '#0c0c0d', { n: 10 }); }
  else { g.tube([0.19, 0.24, -0.02], [0.215, 0.3, 0.28], 0.055, 0.07, METAL); g.tube([0.215, 0.3, 0.28], [0.235, 0.38, 0.9], 0.1, classic ? 0.11 : 0.12, '#d5d9dd', { n: 12 }); g.tube([0.235, 0.38, 0.9], [0.235, 0.382, 0.915], 0.075, 0.075, '#0c0c0d', { n: 10 }); g.box(0.28, 0.36, 0.5, 0.02, 0.07, 0.3, '#33363b', { rx: -0.12 }); }
  on(0.2); g.tube([-0.14, 0.3, 0.1], [-0.13, R + 0.05, 0.66], 0.05, 0.05, '#17181b'); /* chain guard */ g.tube([-0.12, 0.28, 0.2], [-0.26, 0.05, 0.28], 0.03, 0.03, DARK);
  /* tank, with a badge on each side and a filler cap */
  on(0.85); g.loft([[-0.5, 0.86, 0.1 * f, 0.1], [-0.44, 0.88, 0.25 * f, 0.19], [-0.32, 0.895, 0.34 * f, 0.25], [-0.16, 0.885, 0.34 * f, 0.26], [0, 0.845, 0.25 * f, 0.2], [0.08, 0.81, 0.17 * f, 0.12]], paint, { n: 18, p: 2.5, top: 0.1 });
  g.loft([[-0.42, 0.872, 0.262 * f, 0.055], [-0.32, 0.872, 0.352 * f, 0.06], [-0.16, 0.86, 0.352 * f, 0.055], [-0.02, 0.83, 0.262 * f, 0.03]], classic ? '#e3c060' : pale, { n: 12, p: 2.5 }); g.cyl(0, 1.005, -0.26, 0.09, 0.025, METAL, { n: 12 });
  if (classic) g.loft([[-0.42, 0.81, 0.24, 0.05], [-0.25, 0.8, 0.345 * f, 0.05], [-0.06, 0.79, 0.28, 0.05]], '#e2e4e8', { n: 12 });
  /* seat and tail */
  on(0.12); g.loft([[-0.02, s.seat - 0.05, 0.17, 0.08], [0.12, s.seat - 0.045, 0.26, 0.11], [0.32, s.seat - 0.03, 0.27, 0.11], [0.46, (s.seat + s.tail) / 2, 0.23, 0.1], [0.66, s.tail - 0.04, 0.2, 0.08], [0.72, s.tail - 0.03, 0.12, 0.05]], '#191a1d', { n: 14, p: 2.8 });
  if (sport || kind === 'street') {
    on(0.85); g.loft([[0.26, s.seat - 0.1, 0.2, 0.14], [0.42, s.seat - 0.06, 0.28, 0.17], [0.62, s.tail - 0.07, 0.25, 0.14], [0.82, s.tail - 0.03, 0.16, 0.09], [0.9, s.tail - 0.01, 0.1, 0.05]], paint, { n: 14, p: 2.5 });
    on(0.6); g.box(0, s.tail - 0.02, 0.9, 0.17, 0.045, 0.03, TAIL, { glow: 1.4 }); for (const x of [-1, 1]) g.box(x * 0.126, s.tail - 0.08, 0.62, 0.015, 0.03, 0.26, pale, { rx: -0.1 });
  } else {
    on(0.8); for (const x of [-1, 1]) { g.ball(x * 0.115, s.seat - 0.17, 0.26, 0.09, 0.22, 0.34, paint, { d: 2 }); on(0.9); g.tube([x * 0.12, s.tail - 0.03, 0.56], [x * 0.13, s.tail + 0.07, 0.9], 0.028, 0.028, METAL); on(0.8); }
    on(0.9); g.tube([-0.13, s.tail + 0.07, 0.9], [0.13, s.tail + 0.07, 0.9], 0.028, 0.028, METAL); on(0.6); g.ball(0, s.tail - 0.1, 0.85, 0.18, 0.1, 0.08, TAIL, { glow: 1.4, d: 2 });
  }
  on(0.8); g.fender(0, R, 0.68, R + 0.05, sport ? 0.02 : -0.02, sport ? 0.2 : 0.3, s.tyre + 0.06, sport ? DARK : classic ? paint : DARK, 9); g.fender(0, R, -0.7, R + 0.045, 0.08, classic ? 0.5 : 0.42, s.tyre * 0.8 + 0.055, paint, 10);
  on(0.5); for (const x of [-1, 1]) { g.tube([x * 0.08, s.tail - 0.14, 0.8], [x * 0.19, s.tail - 0.14, 0.82], 0.02, 0.02, DARK, { n: 5 }); g.ball(x * 0.21, s.tail - 0.14, 0.82, 0.075, 0.05, 0.05, AMBER, { glow: 0.45 }); }
  on(0.1); g.box(0, s.tail - 0.15, 0.95, 0.05, 0.14, 0.16, DARK, { rx: 0.5 }); plates(d, plateText, s.tail - 0.25, 1.03, 0.3); g.box(0, s.tail - 0.25, 1.018, 0.3, 0.141, 0.014, '#8d9096');
  /* bars, levers, mirrors, clocks, headlight */
  const by = s.bar, bw = s.barW / 2;
  on(0.7); g.tube([-0.12, by, -0.42], [0.12, by, -0.42], 0.035, 0.035, METAL); for (const x of [-1, 1]) {
    on(0.7); g.tube([x * 0.12, by, -0.42], [x * bw, by, -0.33], 0.032, 0.032, DARK); on(0); g.tube([x * (bw + 0.03), by, -0.325], [x * (bw - 0.11), by, -0.35], 0.045, 0.048, '#111'); on(0.8); g.tube([x * (bw - 0.1), by + 0.005, -0.38], [x * (bw + 0.03), by - 0.01, -0.4], 0.014, 0.012, METAL, { n: 5 });
    g.tube([x * (bw - 0.12), by, -0.36], [x * (bw - 0.02), by + 0.2, -0.42], 0.016, 0.016, DARK, { n: 5 }); g.ball(x * (bw + 0.02), by + 0.22, -0.42, 0.15, 0.1, 0.045, DARK, { d: 2 }); on(1); g.ball(x * (bw + 0.02), by + 0.22, -0.405, 0.125, 0.08, 0.03, '#86aec6', { d: 2 });
  }
  on(0.5); for (const x of classic || kind === 'commuter' ? [-0.06, 0.06] : [0]) { g.cyl(x, by, -0.43, x ? 0.11 : 0.15, 0.06, DARK, { n: 14, rx: 0.5 }); g.cyl(x, by + 0.028, -0.42, x ? 0.09 : 0.125, 0.04, '#7fe0c8', { n: 14, rx: 0.5, glow: 0.6 }); }
  if (sport) {
    on(0.9); g.loft([[-1.0, 0.76, 0.1, 0.06], [-0.9, 0.8, 0.24, 0.17], [-0.72, 0.85, 0.37, 0.28], [-0.52, 0.86, 0.43, 0.34], [-0.36, 0.84, 0.41, 0.28]], paint, { n: 18, p: 2.6 });
    for (const x of [-1, 1]) { g.loft([[-0.6, 0.7, 0.05, 0.26], [-0.38, 0.6, 0.07, 0.42], [-0.1, 0.45, 0.07, 0.4], [0.14, 0.36, 0.05, 0.22], [0.24, 0.33, 0.03, 0.08]], paint, { n: 12, p: 3, x: x * 0.185 }); g.box(x * 0.224, 0.56, -0.24, 0.012, 0.045, 0.42, pale, { rx: 0.5 }); g.box(x * 0.224, 0.49, -0.2, 0.012, 0.02, 0.38, '#17181b', { rx: 0.5 }); }
    g.loft([[-0.5, 0.33, 0.2, 0.14], [-0.2, 0.25, 0.3, 0.16], [0.14, 0.23, 0.28, 0.14], [0.26, 0.24, 0.16, 0.06]], dk, { n: 12 });
    on(1); g.loft([[-0.82, 0.95, 0.14, 0.03], [-0.68, 1.04, 0.28, 0.035], [-0.54, 1.13, 0.29, 0.03], [-0.47, 1.18, 0.2, 0.02]], '#33505f', { n: 12 });
    for (const x of [-1, 1]) g.ball(x * 0.08, 0.81, -0.94, 0.12, 0.05, 0.08, LAMP, { glow: 1.6, d: 2 });
  } else {
    on(0.9); g.ball(0, by - 0.11, -0.6, 0.23, 0.23, 0.24, classic ? '#d8dbe0' : paint, { d: 2 }); g.ball(0, by - 0.11, -0.68, 0.19, 0.19, 0.1, LAMP, { glow: 1.6, d: 2 }); if (classic) g.ring(0, by - 0.11, -0.69, 0.095, 0.012, METAL, { ry: 0 });
    if (kind === 'street') { g.loft([[-0.74, by + 0.0, 0.16, 0.03], [-0.62, by + 0.1, 0.24, 0.03], [-0.5, by + 0.18, 0.2, 0.02]], '#22303a', { n: 12 }); for (const x of [-1, 1]) g.loft([[-0.5, 0.84, 0.04, 0.12], [-0.36, 0.78, 0.07, 0.24], [-0.12, 0.74, 0.05, 0.14], [0, 0.73, 0.02, 0.05]], paint, { n: 10, x: x * 0.17 }); }
  }

  /* wheels spin on their own */
  const mk = (w, front) => {
    const q = new Geo(); q.round = true; q.lite = lite; q.shine = 0.06; q.ring(0, 0, 0, R - w * 0.42, w * 0.46, TYRE); q.shine = 0.8; q.ring(0, 0, 0, R - w * 0.9 - 0.01, 0.022, classic ? '#d5d9dd' : sport ? '#c9a13a' : METAL); q.cyl(0, -0.06, 0, 0.1, 0.12, METAL, { n: 10, rz: Math.PI / 2 });
    if (classic) for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; q.tube([i % 2 ? 0.04 : -0.04, 0, 0], [0, Math.cos(a) * (R - w * 0.9), Math.sin(a) * (R - w * 0.9)], 0.012, 0.01, METAL, { n: 4 }); }
    else for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; for (const o of [-0.09, 0.09]) q.tube([0, Math.cos(a) * 0.04, Math.sin(a) * 0.04], [0, Math.cos(a + o) * (R - w), Math.sin(a + o) * (R - w)], 0.034, 0.024, sport ? '#c9a13a' : METAL, { n: 5 }); }
    for (const x of front && sport ? [-0.07, 0.07] : [0.06]) q.ring(x, 0, 0, 0.115, 0.018, '#9aa0a6'); return q.build(mat);
  };
  const wf = mk(s.tyre * 0.8, true), wr = mk(s.tyre); wf.position.set(0, R, -0.7); wr.position.set(0, R, 0.68); wf.rotation.order = 'YXZ';

  /* rider: a separate mesh so a crash can throw them off, and a separate head that looks into the bend */
  const q = new Geo(), L = s.lean, hip = [0, s.seat + 0.1, 0.24], ch = [0, s.seat + 0.1 + 0.5 * Math.cos(L), 0.24 - 0.55 * Math.sin(L) - 0.05]; q.round = true; q.lite = lite; q.shine = 0.04;
  const pants = '#2c3b55', pd = '#223048', jd = mixc(jacket, '#000', 0.3), stripe = mixc(paint, '#fff', 0.15), mid = [(hip[1] + ch[1]) / 2, (hip[2] + ch[2]) / 2 + 0.035 + L * 0.06];
  q.ball(0, hip[1] - 0.02, hip[2] + 0.02, 0.36, 0.25, 0.33, pants, { d: 2 });
  q.loft([[hip[2] + 0.01, hip[1] - 0.06, 0.31, 0.24], [hip[2], hip[1] + 0.05, 0.31, 0.24], [mid[1], mid[0], 0.35, 0.25], [ch[2] + 0.02, ch[1] - 0.07, 0.42, 0.26], [ch[2] - 0.01, ch[1] + 0.02, 0.4, 0.22], [ch[2] - 0.04, ch[1] + 0.09, 0.22, 0.15]], jacket, { n: 16, p: 2.5 });
  { /* a bright band and a smaller one across the shoulders */
    const a = (u, w, h, c, gl) => { const z = mid[1] + (ch[2] + 0.02 - mid[1]) * u, y = mid[0] + (ch[1] - 0.07 - mid[0]) * u, k = [(ch[2] - mid[1]), (ch[1] - mid[0])], l = Math.hypot(...k); q.loft([[z - k[0] / l * h, y - k[1] / l * h, w, 0.268], [z + k[0] / l * h, y + k[1] / l * h, w + 0.016, 0.272]], c, { n: 16, p: 2.5, glow: gl }); };
    a(0.62, 0.395, 0.045, stripe, 0.12); a(0.2, 0.365, 0.012, '#e9ecee', 0.25);
  }
  for (const x of [-1, 1]) {
    const kn = [x * 0.25, s.seat - 0.05, -0.15], ft = [x * 0.21, s.peg[0], s.peg[1]], sh = [x * 0.2, ch[1] + 0.02, ch[2]], hd = [x * (bw - 0.05), by + 0.03, -0.345];
    const el = [x * (bw + 0.03), (sh[1] + hd[1]) / 2 - 0.07, (sh[2] + hd[2]) / 2 + 0.06];
    q.tube([x * 0.1, hip[1] - 0.01, hip[2]], kn, 0.19, 0.145, pants, { n: 10 }); q.ball(...kn, 0.155, 0.155, 0.16, pd, { d: 2 }); q.tube(kn, [ft[0], ft[1] + 0.07, ft[2] + 0.01], 0.14, 0.095, pants, { n: 10 });
    q.shine = 0.25; q.tube([ft[0], ft[1] + 0.16, ft[2] - 0.01], [ft[0], ft[1] + 0.02, ft[2] + 0.02], 0.115, 0.11, '#1d1e22', { n: 9 }); q.ball(ft[0], ft[1], ft[2] - 0.06, 0.105, 0.1, 0.27, '#1d1e22', { d: 2 }); q.box(ft[0], ft[1] - 0.045, ft[2] - 0.05, 0.095, 0.02, 0.25, '#0c0c0d'); q.shine = 0.04;
    q.tube(sh, el, 0.15, 0.115, jacket, { n: 10 }); q.ball(...el, 0.122, 0.122, 0.13, jd, { d: 2 }); q.tube(el, hd, 0.115, 0.08, jacket, { n: 10 }); q.tube([hd[0] + (el[0] - hd[0]) * 0.28, hd[1] + (el[1] - hd[1]) * 0.28, hd[2] + (el[2] - hd[2]) * 0.28], hd, 0.1, 0.085, '#17181b', { n: 8 });
    q.ball(...hd, 0.095, 0.085, 0.12, '#17181b', { d: 2 }); q.ball(sh[0], sh[1], sh[2], 0.18, 0.17, 0.2, jacket, { d: 2 });
  }
  const hy = ch[1] + 0.26, hz = ch[2] - 0.1 - L * 0.06;
  q.cyl(0, ch[1] + 0.05, hz + 0.05, 0.12, 0.14, '#17181b');
  const k = new Geo(); k.round = true; k.lite = lite; k.shine = 0.85; k.ball(0, 0, 0, 0.275, 0.31, 0.335, helmet, { d: 3 }); k.ball(0, 0.004, 0.002, 0.08, 0.322, 0.347, stripe, { d: 3 }); k.ball(0, -0.07, -0.05, 0.245, 0.15, 0.27, helmet, { d: 2 });
  k.shine = 1; k.ball(0, 0.012, -0.03, 0.278, 0.15, 0.308, '#10151c', { d: 3 }); k.shine = 0.1; k.ball(0, -0.115, 0.006, 0.225, 0.08, 0.27, '#17181b', { d: 2 }); k.box(0, 0.145, 0.07, 0.07, 0.022, 0.13, '#17181b', { rx: 0.35 });
  const rider = q.build(mat), head = k.build(mat), body = g.build(mat), sign = d.build(signMat); head.position.set(0, hy, hz); head.rotation.order = 'YXZ'; rider.add(head);
  group.add(body, sign, wf, wr, rider); for (const m of [body, wf, wr, rider, head]) m.castShadow = m.receiveShadow = true;
  group.userData = { wf, wr, rider, head };
  return group;
}

/* ---------- traffic ---------- */
const CARS = ['#e9e7e1', '#b9bdc2', '#7b1f26', '#24477c', '#4b4f56', '#c9542b', '#e9e7e1', '#2f6b57', '#d8c9a4'];

/* loose: the wheels are made separately (cars.js). */
export function car(g, d, c, o) {
  const { L, W, H, bonnet, boot, roof = c, tail = 0.62, waist = 0.92 } = o, a = -L / 2, b = L / 2, dk = mixc(c, '#000', 0.22), ws = a + bonnet, wr = b - boot, up = waist - 0.92, cab = 0.3 * (boot > 0.5 ? 1.5 : 0.7); g.round = true;
  g.shine = 0.75; g.loft([[a, 0.5, W * 0.72, 0.3], [a + 0.1, 0.53 + up / 2, W * 0.92, 0.46 + up], [a + 0.45, 0.555 + up / 2, W * 0.99, 0.58 + up], [ws, 0.585 + up / 2, W, 0.66 + up], [0, 0.6 + up / 2, W, 0.68 + up], [wr - 0.1, 0.6 + up / 2, W, 0.68 + up], [b - 0.35, 0.6 + up / 2, W * 0.99, 0.66 + up], [b - 0.07, 0.585 + up / 2, W * 0.93, 0.56 + up], [b, 0.56 + up / 2, W * 0.78, 0.4 + up]], c, { n: 20, p: 4.2 });
  g.shine = 1; g.hull([[ws, waist - 0.06, W * 0.9], [wr, waist - 0.03, W * 0.9], [wr - cab, H - 0.06, W * 0.76], [ws + 0.62, H - 0.06, W * 0.76]], '#18242d');
  g.shine = 0.75; g.loft([[ws + 0.5, H - 0.07, W * 0.7, 0.04], [ws + 0.68, H - 0.05, W * 0.8, 0.1], [(ws + wr) / 2, H - 0.04, W * 0.82, 0.12], [wr - cab - 0.06, H - 0.06, W * 0.8, 0.1], [wr - cab + 0.08, H - 0.1, W * 0.7, 0.04]], roof, { n: 16, p: 3.2 });
  const mx = (ws + wr) / 2 + 0.05;
  for (const x of [-1, 1]) { /* pillars, doors, lamps, mirrors */
    g.shine = 0.6; g.tube([x * W * 0.45, waist - 0.05, wr], [x * W * 0.38, H - 0.06, wr - cab], 0.1, 0.08, roof, { n: 6 }); g.tube([x * W * 0.45, waist - 0.05, ws], [x * W * 0.38, H - 0.06, ws + 0.62], 0.07, 0.07, roof, { n: 6 }); g.tube([x * W * 0.455, waist - 0.05, mx], [x * W * 0.385, H - 0.06, mx], 0.07, 0.06, '#15171a', { n: 6 });
    g.shine = 0; for (const z of [ws + 0.28, mx, wr - 0.12]) g.box(x * W * 0.499, 0.6 + up / 2, z, 0.008, 0.46, 0.014, mixc(c, '#000', 0.6)); g.box(x * W * 0.497, 0.33, 0, 0.02, 0.1, L * 0.56, '#17181b');
    g.shine = 0.8; for (const z of [mx - 0.2, wr - 0.3]) g.box(x * (W * 0.5 + 0.004), 0.75 + up, z, 0.02, 0.03, 0.15, '#c5c9ce');
    g.shine = 0.7; g.ball(x * W * 0.385, tail + 0.06, b - 0.035, W * 0.19, 0.2, 0.12, TAIL, { glow: 0.95, d: 2 }); g.ball(x * W * 0.385, tail - 0.08, b - 0.025, W * 0.17, 0.08, 0.1, AMBER, { glow: 0.3, d: 1 });
    g.ball(x * W * 0.36, 0.64 + up * 0.7, a + 0.07, W * 0.2, 0.15, 0.16, LAMP, { glow: 1.4, d: 2 }); g.shine = 0.75; g.ball(x * (W * 0.5 + 0.07), waist + 0.05, ws + 0.38, 0.17, 0.13, 0.11, dk, { d: 2 });
    if (o.loose) for (const z of o.z) { g.shine = 0; g.cyl(x * (W / 2 - 0.1), o.r - 0.09, z, o.r * 2 + 0.14, 0.18, '#0d0e10', { n: 16, rz: Math.PI / 2 }); }
    else for (const z of [a + 0.72, b - 0.72]) { g.shine = 0; g.cyl(x * (W / 2 - 0.075), 0.31 - 0.08, z, 0.74, 0.16, '#0d0e10', { n: 16, rz: Math.PI / 2 }); wheel(g, x * (W / 2 - 0.07), z, 0.3, 0.19); }
  }
  g.shine = 0.3; g.loft([[b - 0.14, 0.36, W * 0.95, 0.2], [b + 0.02, 0.36, W * 0.94, 0.19], [b + 0.06, 0.36, W * 0.8, 0.13]], o.bumper || DARK, { p: 4, n: 12 }); g.loft([[a + 0.14, 0.36, W * 0.95, 0.2], [a - 0.02, 0.36, W * 0.94, 0.19], [a - 0.06, 0.36, W * 0.8, 0.13]], o.bumper || DARK, { p: 4, n: 12 });
  g.box(0, 0.55 + up / 2, a + 0.0, W * 0.44, 0.13, 0.05, '#101113'); g.box(0, waist - 0.02, wr - 0.02, W * 0.6, 0.015, 0.05, '#101113'); g.tube([W * 0.3, 0.27, b - 0.1], [W * 0.3, 0.27, b + 0.06], 0.06, 0.06, METAL);
  g.round = false; g.shine = 0; plates(d, o.plate, 0.56, b + 0.07, 0.46);
}

function bus(g, d, c, o) {
  const L = o.L, W = 2.5, H = o.H, a = -L / 2, b = L / 2, cream = o.band; g.shine = 0.5;
  g.hull([[a, 0.4, W], [b, 0.4, W], [b, H - 0.15, W], [b - 0.15, H, W * 0.94], [a + 0.15, H, W * 0.94], [a, H - 0.15, W]], c);
  const deck = (y, h) => { g.shine = 0.95;
    for (const x of [-1, 1]) { g.box(x * (W / 2 + 0.005), y, 0, 0.03, h, L - 0.7, '#25323b'); for (let z = a + 1.4; z < b - 0.6; z += 1.35) g.box(x * (W / 2 + 0.012), y, z, 0.03, h, 0.1, c); }
    g.box(0, y, b + 0.005, W * 0.78, h, 0.03, '#25323b'); g.box(0, y, a - 0.005, W * 0.9, h, 0.03, '#25323b'); g.shine = 0.5;
  };
  deck(1.95, 0.8); if (o.double) deck(3.55, 0.8);
  g.box(0, 1.35, 0, W + 0.03, 0.16, L + 0.03, cream); if (o.double) g.box(0, 2.75, 0, W + 0.03, 0.16, L + 0.03, cream);
  g.box(0, 0.42, b + 0.04, W, 0.2, 0.14, DARK); g.box(0, 0.42, a - 0.04, W, 0.2, 0.14, DARK);
  for (const x of [-1, 1]) {
    g.box(x * 1.02, 0.95, b + 0.02, 0.26, 0.34, 0.05, TAIL, { glow: 0.95 }); g.box(x * 1.02, 0.7, b + 0.02, 0.26, 0.12, 0.05, AMBER, { glow: 0.35 });
    g.box(x * 0.95, 0.75, a - 0.02, 0.34, 0.2, 0.05, LAMP, { glow: 1.4 });
    for (const z of [a + 2, b - 2.4]) wheel(g, x * (W / 2 - 0.14), z, 0.48, 0.3);
  }
  g.shine = 0.2; for (const z of [-L * 0.28, L * 0.1]) g.block(0, H - 0.02, z, 1.3, 0.2, 1.5, '#d9dcd8'); g.box(-(W / 2 + 0.02), 1.5, a + 0.9, 0.04, 2.1, 0.95, '#1a242b'); g.box(-(W / 2 + 0.04), 1.5, a + 0.9, 0.03, 2.1, 0.05, cream);
  for (const x of [-1, 1]) { g.tube([x * 1.2, 2.3, a], [x * 1.5, 2.2, a - 0.25], 0.04, 0.04, DARK, { n: 4 }); g.box(x * 1.5, 2.0, a - 0.25, 0.16, 0.36, 0.06, DARK); g.box(x * (W / 2 + 0.01), 0.86, 0, 0.03, 0.05, L - 0.4, mixc(c, '#000', 0.35)); for (const z of [a + 2, b - 2.4]) { g.cyl(x * (W / 2 - 0.145), 0.33, z, 1.16, 0.3, '#0d0e10', { n: 16, rz: Math.PI / 2 }); } } g.shine = 0;
  d.sign(0, o.double ? 2.98 : 2.58, b + 0.03, 1.5, 0.33, signs().best[o.sign], 1.1); plates(d, o.plate, 0.66, b + 0.12, 0.5);
  if (o.ad != null) d.sign(0, 1.12, b + 0.035, 1.6, 0.5, signs().ads[o.ad], 0.15);
}

const BUILD = {
  taxi(g, d, v, pl) { car(g, d, '#1d1e22', { L: 4, W: 1.6, H: 1.52, bonnet: 0.95, boot: 0.75, roof: '#f6c21a', plate: pl, bumper: '#b9bdc2', tail: 0.66 }); g.box(0, 1.57, -0.1, 0.42, 0.13, 0.2, '#f7f3ea', { glow: 0.5 }); g.box(0, 1.55, 0.2, 1.05, 0.03, 0.9, '#8c9096'); },
  hatch(g, d, v, pl) { car(g, d, CARS[v % 9], { L: 3.7, W: 1.65, H: 1.5, bonnet: 0.75, boot: 0.12, plate: pl, tail: 0.8 }); },
  sedan(g, d, v, pl) { car(g, d, CARS[(v + 3) % 9], { L: 4.5, W: 1.75, H: 1.45, bonnet: 1.05, boot: 0.8, plate: pl, tail: 0.68 }); },
  suv(g, d, v, pl) { car(g, d, CARS[(v + 1) % 9], { L: 4.6, W: 1.85, H: 1.82, bonnet: 1.05, boot: 0.08, waist: 1.08, plate: pl, tail: 0.88 }); for (const x of [-0.7, 0.7]) g.box(x, 1.86, 0.4, 0.05, 0.05, 2.2, METAL); },
  auto(g, d, v, pl) {
    const y = '#f6c21a', k = '#1d1e22'; g.shine = 0.55;
    g.hull([[-0.75, 0.3, 1.0], [1.25, 0.3, 1.3], [1.33, 0.55, 1.32], [1.25, 0.95, 1.32], [0.3, 0.9, 1.32], [-0.6, 0.55, 1.2]], k);
    g.hull([[-1.3, 0.45, 0.4], [-0.8, 0.32, 0.9], [-0.72, 1.0, 1.0], [-1.12, 0.95, 0.5]], k);
    g.hull([[-0.9, 1.62, 1.1], [1.18, 1.62, 1.3], [1.24, 1.72, 1.28], [0.9, 1.84, 1.1], [-0.6, 1.82, 1.0]], y);
    g.hull([[0.95, 0.95, 1.32], [1.32, 0.95, 1.3], [1.2, 1.66, 1.28], [0.9, 1.66, 1.28]], y); g.shine = 1; g.box(0, 1.36, 1.28, 0.78, 0.36, 0.06, '#22303a', { rx: -0.16 }); g.hull([[-1.02, 1.0, 0.86], [-0.99, 1.0, 0.86], [-0.68, 1.64, 1.0], [-0.72, 1.64, 1.0]], '#7f9fae'); g.shine = 0.4; g.box(0, 1.16, 1.325, 1.1, 0.03, 0.02, '#d9252a'); g.box(0, 0.88, 1.335, 1.24, 0.05, 0.03, METAL); g.box(0, 0.36, 1.34, 1.2, 0.07, 0.07, METAL);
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
    g.hull([[-2.3, 0.4, 1.6], [-1.0, 0.4, 1.65], [-1.0, 1.9, 1.5], [-1.75, 1.9, 1.45], [-2.3, 1.1, 1.6]], c); g.shine = 1; g.box(0, 1.45, -2.0, 1.4, 0.55, 0.3, '#22303a', { rx: -0.6 }); g.shine = 0.2;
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
  /* the red State Transport bus of the villages and ghats */
  st(g, d, v, pl) { bus(g, d, '#b9201f', { L: 10.2, H: 3.1, band: '#f0e2b8', sign: 6 + v % 3, plate: pl }); g.block(0, 3.08, 0.8, 1.9, 0.08, 6, METAL); for (const x of [-0.95, 0.95]) g.box(x, 3.3, 0.8, 0.05, 0.3, 6, METAL); for (let i = 0; i < 6; i++) g.ball((i * 0.61) % 1.3 - 0.65, 3.3, -1.4 + i * 0.85, 0.8, 0.5, 0.8, ['#c9b48c', '#2f6fb5', '#d9772b'][i % 3], { d: 1 }); for (const x of [-0.5, 0.5]) for (let y = 0.8; y < 3.1; y += 0.34) g.box(x * 0.5 + 0.75, y, 5.18, 0.05, 0.04, 0.05, METAL); },
  /* container lorry for the highways */
  trailer(g, d, v, pl) {
    const L = 11, a = -L / 2, b = L / 2, c = ['#c8452b', '#2466a8', '#2c7d5b'][v % 3], k = ['#f0b429', '#e9e7e1', '#d9252a'][v % 3]; g.shine = 0.5;
    g.hull([[a, 0.5, 2.4], [a + 2.1, 0.5, 2.4], [a + 2.1, 3.0, 2.35], [a + 0.5, 3.05, 2.3], [a + 0.05, 2.2, 2.4]], k); g.shine = 1; g.box(0, 2.2, a + 0.16, 2.1, 0.85, 0.06, '#22303a', { rx: -0.24 }); g.shine = 0.3;
    g.block(0, 0.85, 1.1, 2.3, 0.28, 8.7, DARK); g.block(0, 1.15, 1.2, 2.5, 2.65, 8.5, c); for (let z = -2.9; z < 5.4; z += 0.42) for (const x of [-1.26, 1.26]) g.box(x, 2.48, z, 0.04, 2.5, 0.2, mixc(c, '#000', 0.18));
    for (const x of [-1, 1]) { g.box(x * 0.62, 2.45, b - 0.03, 1.16, 2.5, 0.05, mixc(c, '#fff', 0.06)); g.tube([x * 0.25, 1.2, b + 0.03], [x * 0.25, 3.7, b + 0.03], 0.05, 0.05, '#d9dcd8', { n: 5 }); g.tube([x * 0.9, 1.2, b + 0.03], [x * 0.9, 3.7, b + 0.03], 0.05, 0.05, '#d9dcd8', { n: 5 }); for (const z of [a + 1.1, a + 3.4, 2.5, 3.6, 4.7]) wheel(g, x * 1.03, z, 0.5, 0.32); g.box(x * 0.95, 0.78, b + 0.02, 0.34, 0.2, 0.05, TAIL, { glow: 0.95 }); g.box(x * 0.9, 0.95, a - 0.01, 0.32, 0.24, 0.05, LAMP, { glow: 1.4 }); }
    g.box(0, 0.55, b - 0.02, 2.4, 0.14, 0.08, '#d9252a'); g.box(0, 0.55, b + 0.022, 0.5, 0.14, 0.01, '#f7f5ef'); d.sign(0, 0.98, b + 0.02, 1.0, 0.24, signs().horn, 0.12); plates(d, pl, 0.34, b + 0.02, 0.46); g.shine = 0;
  },
  bus(g, d, v, pl) { bus(g, d, '#cf2027', { L: 10.5, H: 3.05, band: '#f2e6c9', sign: v % 6, plate: pl, ad: v % 8 }); },
  ddbus(g, d, v, pl) { bus(g, d, '#cf2027', { L: 9.6, H: 4.4, band: '#f2e6c9', sign: (v + 2) % 6, plate: pl, double: true, ad: (v + 3) % 8 }); },
  police(g, d, v) { const o = LOOKS.police; car(g, d, '#f2f3f0', { ...o, plate: 'MH 01|POLICE 100' }); EXTRA.police(g, d, o); },
  nmmt(g, d, v, pl) { bus(g, d, '#2a9bb8', { L: 10.5, H: 3.05, band: '#f7f5ef', sign: 4, plate: pl, ad: v % 8 }); },
  tmt(g, d, v, pl) { bus(g, d, '#e8e4d8', { L: 10.5, H: 3.05, band: '#2e8b57', sign: (v + 1) % 6, plate: pl, ad: (v + 5) % 8 }); },
};

export function makeVehicle(kind, v, prefix, mat, signMat) {
  const g = new Geo(), d = new Geo(true);
  v = v | 0; BUILD[kind](g, d, v, `${prefix}|${String.fromCharCode(65 + (v * 7) % 26, 65 + (v * 11 + 3) % 26)} ${1000 + (v * 2731) % 8999}`);
  const group = new THREE.Group();
  const body = g.build(mat); body.castShadow = body.receiveShadow = true; group.add(body, d.build(signMat));
  return group;
}

/* ---------- things on the road ---------- */
export function makeItems(mat) {
  const out = {}, one = f => { const g = new Geo(); f(g); const m = g.build(mat); m.castShadow = true; return m; };
  out.vada = one(g => { /* soft pav, a fat batata vada, red garlic chutney and a fried chilli */
    const pav = '#d98f3c', crumb = '#f3d9a4', o = { glow: 0.35 };
    g.hull([[-0.36, 0.0, 0.62], [0.36, 0.0, 0.62], [0.42, 0.1, 0.76], [0.38, 0.2, 0.74], [-0.38, 0.2, 0.74], [-0.42, 0.1, 0.76]], crumb, o);
    g.hull([[-0.38, 0.44, 0.74], [0.38, 0.44, 0.74], [0.44, 0.56, 0.8], [0.32, 0.74, 0.62], [-0.32, 0.74, 0.62], [-0.44, 0.56, 0.8]], pav, o);
    g.hull([[-0.3, 0.735, 0.58], [0.3, 0.735, 0.58], [0.2, 0.78, 0.4], [-0.2, 0.78, 0.4]], '#e9ab58', o);
    g.ball(0, 0.32, 0, 0.98, 0.36, 0.98, '#e8a01c', { d: 2, glow: 0.4 }); g.ball(0, 0.4, 0, 0.9, 0.16, 0.9, '#c8321a', { d: 1, glow: 0.35 });
    g.tube([-0.05, 0.8, 0.1], [0.3, 0.9, -0.08], 0.11, 0.05, '#3f9b3a', o); g.tube([0.3, 0.9, -0.08], [0.42, 1.0, -0.1], 0.04, 0.03, '#2c6b2a', o);
  });
  out.coin = one(g => { g.round = true; g.shine = 0.7; g.cyl(0, -0.04, 0, 0.56, 0.08, '#ffc22e', { n: 20, rx: Math.PI / 2, glow: 0.55 }); g.cyl(0, -0.05, 0, 0.4, 0.1, '#ffe08a', { n: 14, rx: Math.PI / 2, glow: 0.5 }); });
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

/* Endless Ride: the arch where one road ends and the next begins, and the flag that marks a distance to beat. */
export function makeGate(half, mat, signMat, sign = 'next') {
  const g = new Geo(), d = new Geo(true), o = new THREE.Group(), a = half + 0.8, next = signs()[sign], w = Math.min(10.4, half * 1.7), c = ['#17181b', '#ffc21a'];
  for (const x of [-a, a]) for (let i = 0; i < 8; i++) g.block(x, i * 0.95, 0, 0.5, 0.95, 0.5, c[i % 2]);
  g.box(0, 7.4, 0, a * 2 + 0.5, w / next.a + 0.5, 0.3, c[0]); d.sign(0, 7.4, 0.2, w, w / next.a, next, 0.5);
  for (let i = 0; i < 22; i++) { const x = (i - 10.5) * a / 11, y = 7.4 - w / next.a / 2 - 0.25; g.tri([x - a / 24, y, 0.1], [x + a / 24, y, 0.1], [x, y - 0.7, 0.1], ['#ff8a1c', '#ffc21a', '#e8413a'][i % 3]); }
  for (let i = 0; i < 16; i++) for (const z of [0, 1]) g.box((i - 7.5) * half / 8, 0.035, z * 0.7 - 0.35, half / 8, 0.03, 0.7, (i + z) % 2 ? '#f7f5ef' : '#17181b');
  o.add(g.build(mat), d.build(signMat)); return o;
}
export function makeFlag(half, mat) {
  const g = new Geo(), x = -half - 0.6, c = '#7fd8ff'; g.tube([x, 0, 0], [x, 5.2, 0], 0.13, 0.1, '#f2f4f5', { n: 6 }); g.ball(x, 5.25, 0, 0.26, 0.26, 0.26, '#ffc21a', { d: 0 });
  g.tri([x, 5.1, 0], [x, 3.5, 0], [x + 2.5, 4.3, 0], c, 0.35); g.box(0, 0.035, 0, half * 2, 0.03, 0.4, c, { glow: 0.6 }); return g.build(mat);
}
