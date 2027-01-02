/* The cars you can drive, your rivals' and the police jeep. Front is -z, like everything in models.js.
   Wheels are separate so they can spin and steer. */
import * as THREE from '../vendor/three.js';
import { Geo, mixc } from './geo.js';
import { plate } from './art.js';
import { car, wheel } from './models.js';

const DARK = '#1b1c20', METAL = '#a9adb3', TAIL = '#ff2a1c', LAMP = '#fff3cf';
/* L, W: size. r: wheel radius. z: axles. The rest shapes the body in car(). */
export const LOOKS = {
  classic: { L: 4.0, W: 1.6, H: 1.5, bonnet: 0.95, boot: 0.8, tail: 0.66, r: 0.3, tyre: 0.18, z: [-1.28, 1.28], hub: '#dfe2e5', bumper: '#c5c9ce' },
  hatch: { L: 3.5, W: 1.5, H: 1.46, bonnet: 0.7, boot: 0.1, tail: 0.8, r: 0.28, tyre: 0.18, z: [-1.08, 1.05], hub: '#b9bdc2' },
  tuner: { L: 4.3, W: 1.75, H: 1.28, waist: 0.84, bonnet: 1.15, boot: 0.5, tail: 0.68, r: 0.34, tyre: 0.27, z: [-1.38, 1.32], hub: '#e8c34a' },
  super: { L: 4.4, W: 1.9, H: 1.12, waist: 0.74, bonnet: 0.85, boot: 1.25, tail: 0.6, r: 0.35, tyre: 0.32, z: [-1.38, 1.32], hub: '#3a3d44' },
  jeep: { L: 3.9, W: 1.75, H: 1.8, r: 0.42, tyre: 0.3, z: [-1.22, 1.18], hub: '#8d9298' },
  police: { L: 4.4, W: 1.8, H: 1.8, waist: 1.08, bonnet: 1.05, boot: 0.08, tail: 0.88, r: 0.34, tyre: 0.24, z: [-1.4, 1.38], hub: '#c5c9ce' },
};

export const EXTRA = {
  classic(g, d, o, c, k) {
    g.shine = 0.9; g.round = true; for (const z of [-2.02, 2.03]) g.box(0, 0.45, z, o.W * 0.96, 0.07, 0.06, '#dfe2e5');
    for (const x of [-1, 1]) g.box(x * (o.W / 2 + 0.006), 0.72, 0.1, 0.02, 0.035, o.L * 0.8, '#dfe2e5');
    for (let i = 0; i < 5; i++) g.box(0, 0.5 + i * 0.035, -2.03, 0.62, 0.012, 0.03, '#dfe2e5');
    g.shine = 0.4; g.box(0, 1.555, 0.1, 1.05, 0.035, 1.0, METAL); g.block(-0.15, 1.57, 0.05, 0.62, 0.24, 0.42, '#8a4b2b'); g.block(0.32, 1.57, 0.2, 0.3, 0.16, 0.5, '#2f6fb5'); g.shine = 0;
  },
  hatch(g, d, o, c, k) {
    g.round = true; g.shine = 0.5; g.box(0, 1.42, 1.62, 1.1, 0.05, 0.28, mixc(c, '#000', 0.2)); for (const x of [-0.16, 0.16]) g.box(x, 0.875, -1.42, 0.14, 0.012, 0.62, k, { rx: 0.06 });
    for (const x of [-0.16, 0.16]) g.box(x, 1.465, 0.35, 0.14, 0.012, 1.3, k); g.shine = 0;
  },
  tuner(g, d, o, c, k) {
    const b = o.L / 2, w = o.W; g.round = true; g.shine = 0.6;
    for (const x of [-0.55, 0.55]) g.tube([x, 0.78, b - 0.35], [x, 1.16, b - 0.22], 0.07, 0.05, DARK); g.box(0, 1.19, b - 0.18, w * 0.98, 0.045, 0.36, k, { rx: 0.1 }); for (const x of [-1, 1]) g.box(x * w * 0.49, 1.17, b - 0.18, 0.03, 0.2, 0.4, k);
    g.box(0, 0.2, -b - 0.02, w * 0.98, 0.05, 0.36, DARK); for (const x of [-1, 1]) { g.box(x * (w / 2 + 0.02), 0.22, 0, 0.07, 0.11, 1.9, k); g.cyl(x * 0.5, 0.235, b + 0.02, 0.15, 0.16, METAL, { rx: Math.PI / 2, n: 12 }); g.cyl(x * 0.5, 0.235, b + 0.035, 0.11, 0.16, '#0c0d0f', { rx: Math.PI / 2, n: 12 }); for (const z of o.z) g.fender(x * (w / 2 - 0.02), o.r, z, o.r + 0.09, -0.02, 0.52, 0.16, mixc(c, '#000', 0.25)); }
    g.box(0, 0.3, b + 0.03, 0.72, 0.12, 0.1, DARK); g.box(0, 0.79, -1.3, 0.5, 0.09, 0.5, DARK, { rx: 0.05 });
    /* a flame down each side */
    for (const x of [-1, 1]) for (let i = 0; i < 4; i++) g.box(x * (w / 2 + 0.006), 0.5 + i * 0.05, -0.75 + i * 0.28, 0.014, 0.035, 1.2 - i * 0.18, k);
    g.shine = 0;
  },
  super(g, d, o, c, k) {
    const b = o.L / 2, w = o.W; g.round = true; g.shine = 0.6;
    for (const x of [-1, 1]) { /* hips, intakes, quad pipes */
      g.ball(x * w * 0.36, 0.58, o.z[1] - 0.05, 0.56, 0.46, 1.5, c, { d: 2 }); g.ball(x * w * 0.37, 0.52, o.z[0], 0.5, 0.42, 1.25, c, { d: 2 });
      g.box(x * (w / 2 + 0.005), 0.52, 0.35, 0.05, 0.22, 0.62, '#0e0f12', { rx: -0.35 }); g.box(x * (w / 2 + 0.01), 0.2, 0, 0.1, 0.08, 2.0, DARK);
      for (const q of [0.14, 0.3]) { g.cyl(x * q, 0.39, b + 0.05, 0.13, 0.12, METAL, { rx: Math.PI / 2, n: 12 }); g.cyl(x * q, 0.39, b + 0.065, 0.09, 0.12, '#0c0d0f', { rx: Math.PI / 2, n: 12 }); }
      g.tube([x * 0.62, 0.72, b - 0.32], [x * 0.66, 0.93, b - 0.2], 0.06, 0.05, DARK);
    }
    for (let i = 0; i < 5; i++) g.box(0, 0.83 - i * 0.022, 0.98 + i * 0.17, 0.86, 0.025, 0.1, '#0e0f12', { rx: 0.14 });
    g.box(0, 0.95, b - 0.17, w * 0.86, 0.04, 0.3, DARK, { rx: 0.12 }); g.box(0, 0.63, b + 0.005, w * 0.72, 0.045, 0.05, TAIL, { glow: 1.3 }); g.box(0, 0.2, -b - 0.02, w * 0.94, 0.04, 0.3, DARK);
    for (let x = -0.55; x < 0.6; x += 0.22) g.box(x, 0.24, b - 0.02, 0.03, 0.16, 0.3, DARK); g.box(0, 0.68, -1.5, 0.16, 0.012, 1.1, k, { rx: 0.1 }); g.shine = 0;
  },
  police(g, d, o) {
    const w = o.W; g.shine = 0.5; for (const x of [-1, 1]) { g.box(x * (w / 2 + 0.008), 0.72, 0, 0.02, 0.2, o.L * 0.92, '#1f4fae'); g.box(x * (w / 2 + 0.01), 0.58, 0, 0.02, 0.05, o.L * 0.92, '#d9252a'); }
    g.box(0, 1.87, -0.1, 1.15, 0.08, 0.26, DARK); g.box(-0.3, 1.96, -0.1, 0.46, 0.13, 0.22, '#ff2a24', { glow: 1.2 }); g.box(0.3, 1.96, -0.1, 0.46, 0.13, 0.22, '#2f6bff', { glow: 1.2 });
    d.sign(0, 1.0, o.L / 2 + 0.03, 0.95, 0.24, plate('POLICE'), 0.5); g.tube([-0.7, 0.55, -2.34], [0.7, 0.55, -2.34], 0.08, 0.08, METAL); for (const x of [-0.45, 0.45]) g.tube([x, 0.35, -2.3], [x, 0.85, -2.3], 0.07, 0.07, METAL); g.shine = 0;
  },
};

/* An open 4x4, all flat panels. */
function jeep(g, d, o, c, k, text) {
  const w = o.W, a = -o.L / 2, b = o.L / 2, dk = mixc(c, '#000', 0.25); g.shine = 0.45;
  g.hull([[a + 0.1, 0.52, w * 0.62], [-0.45, 0.52, w * 0.72], [-0.45, 1.06, w * 0.7], [a + 0.1, 1.0, w * 0.58]], c); g.hull([[-0.5, 0.48, w * 0.86], [b - 0.05, 0.5, w * 0.86], [b, 1.02, w * 0.88], [-0.5, 1.06, w * 0.88]], c);
  g.box(0, 1.045, 0.75, w * 0.74, 0.05, 2.0, '#15171a'); g.box(0, 0.78, a + 0.08, w * 0.6, 0.42, 0.05, dk); for (let i = -3; i <= 3; i++) g.box(i * 0.11, 0.78, a + 0.05, 0.045, 0.34, 0.03, '#101113');
  g.shine = 1; g.box(0, 1.34, -0.42, w * 0.82, 0.46, 0.035, '#8fb0bd', { rx: 0.14 }); g.shine = 0.4; for (const x of [-1, 1]) g.tube([x * w * 0.42, 1.06, -0.48], [x * w * 0.42, 1.6, -0.38], 0.07, 0.06, DARK); g.tube([-w * 0.42, 1.6, -0.38], [w * 0.42, 1.6, -0.38], 0.07, 0.07, DARK);
  /* roll bars, canvas roof, lamps on top */
  for (const z of [0.5, b - 0.18]) { for (const x of [-1, 1]) g.tube([x * w * 0.42, 1.0, z], [x * w * 0.4, 1.76, z], 0.08, 0.08, DARK); g.tube([-w * 0.4, 1.76, z], [w * 0.4, 1.76, z], 0.08, 0.08, DARK); }
  for (const x of [-1, 1]) g.tube([x * w * 0.4, 1.62, -0.38], [x * w * 0.4, 1.76, 0.5], 0.06, 0.06, DARK); g.box(0, 1.8, 0.12, w * 0.84, 0.05, 1.05, k, { rx: -0.1 }); for (const x of [-0.5, -0.17, 0.17, 0.5]) { g.cyl(x, 1.78, -0.42, 0.2, 0.1, DARK, { rx: Math.PI / 2, n: 12 }); g.ball(x, 1.83, -0.47, 0.17, 0.17, 0.06, LAMP, { glow: 1.5 }); }
  for (const x of [-1, 1]) {
    for (const [z, l] of [[o.z[0], 1.1], [o.z[1], 1.05]]) { g.box(x * w * 0.42, 0.94, z, w * 0.2, 0.06, l, dk); g.box(x * w * 0.42, 0.84, z - l / 2 - 0.05, w * 0.2, 0.06, 0.26, dk, { rx: -0.9 }); g.box(x * w * 0.42, 0.84, z + l / 2 + 0.05, w * 0.2, 0.06, 0.26, dk, { rx: 0.9 }); }
    g.box(x * w * 0.46, 0.42, -0.02, 0.18, 0.06, 1.2, DARK); g.ball(x * w * 0.37, 0.8, a + 0.06, 0.26, 0.26, 0.12, LAMP, { glow: 1.4 }); g.box(x * w * 0.39, 0.72, b + 0.02, 0.18, 0.22, 0.05, TAIL, { glow: 1 }); g.box(x * (w * 0.5), 1.18, -0.5, 0.17, 0.2, 0.05, DARK);
    g.box(x * 0.34, 1.2, 0.42, 0.46, 0.62, 0.12, '#5b3a28', { rx: -0.12 }); g.box(x * 0.34, 0.98, 0.18, 0.46, 0.12, 0.44, '#5b3a28');
  }
  for (const z of [a - 0.06, b + 0.07]) g.box(0, 0.5, z, w * 0.9, 0.14, 0.12, '#2a2c31'); g.round = true; const q = g.push(g.m(0, 0.98, b + 0.17, 1, 1, 1, { ry: Math.PI / 2 })); g.cyl(0, -0.37, 0, 0.74, 0.2, '#15161a', { n: 16, rz: Math.PI / 2 }); q(); g.cyl(0, 0.98 - 0.11, b + 0.17, 0.74, 0.22, '#15161a', { n: 16, rx: Math.PI / 2 }); g.cyl(0, 0.98 - 0.12, b + 0.18, 0.34, 0.24, METAL, { n: 12, rx: Math.PI / 2 }); g.round = false;
  for (const x of [-0.34]) { /* the driver, in the open */ g.round = true; g.shine = 0; g.ball(x, 1.3, 0.24, 0.44, 0.6, 0.28, '#2b2f38', { d: 2 }); g.shine = 0.8; g.ball(x, 1.66, 0.18, 0.27, 0.29, 0.3, '#f7f3ea', { d: 2 }); g.shine = 0; g.round = false; }
  d.sign(0.5, 0.62, b + 0.045, 0.42, 0.2, plate(text), 0.12); g.shine = 0;
}

export function makeCar({ look, paint, accent, plateText, lite = false, neon }, mat, signMat) {
  const o = LOOKS[look], g = new Geo(), d = new Geo(true), group = new THREE.Group(), k = accent || mixc(paint, '#fff', 0.6); g.lite = lite;
  if (look === 'jeep') jeep(g, d, o, paint, k, plateText); else { car(g, d, paint, { ...o, roof: look === 'classic' || look === 'hatch' ? k : look === 'tuner' ? DARK : paint, plate: plateText, loose: true }); EXTRA[look]?.(g, d, o, paint, k); }
  const body = g.build(mat), sign = d.build(signMat), shell = new THREE.Group(); shell.add(body, sign); group.add(shell);
  const wheels = [], axle = (z, x) => { const w = new Geo(), q = w.push(w.m(0, -o.r, 0, 1, 1, 1, {})); w.lite = lite; wheel(w, x * 0.001, 0, o.r, o.tyre, o.hub); q(); const m = w.build(mat), turn = new THREE.Group(); turn.position.set(x * (o.W / 2 - o.tyre / 2 + 0.03), o.r, z); turn.add(m); m.castShadow = true; group.add(turn); wheels.push({ turn, m, front: z < 0 }); };
  for (const z of o.z) for (const x of [-1, 1]) axle(z, x);
  body.castShadow = body.receiveShadow = true; group.userData = { car: true, shell, wheels, o, neon };
  return group;
}
