/* Low-poly geometry builder. Many small coloured shapes are baked into one mesh,
   so a whole block of the city costs a handful of draw calls. */
import * as THREE from '../vendor/three.js';

const M = new THREE.Matrix4(), N = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

const flat = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };
const cache = {};
const prim = (k, make) => cache[k] || (cache[k] = flat(make()));
const box = () => prim('box', () => new THREE.BoxGeometry(1, 1, 1));
const cyl = (n, top) => prim(`c${n}_${top}`, () => new THREE.CylinderGeometry(0.5 * top, 0.5, 1, n, 1));
const ball = d => prim(`b${d}`, () => new THREE.IcosahedronGeometry(0.5, d));
const dome = n => prim(`d${n}`, () => new THREE.SphereGeometry(0.5, n, 5, 0, Math.PI * 2, 0, Math.PI / 2));
const ring = (r, t) => prim(`t${r}_${t}`, () => new THREE.TorusGeometry(r, t, 6, 18));

const colours = new Map();
export function rgb(c) {
  if (Array.isArray(c)) return c;
  let v = colours.get(c);
  if (!v) { const k = new THREE.Color(c); v = [k.r, k.g, k.b]; colours.set(c, v); }
  return v;
}
export const mixc = (a, b, t) => { a = rgb(a); b = rgb(b); return a.map((v, i) => v + (b[i] - v) * t); };

export class Geo {
  constructor(uv = false) { this.size = 0; this.cap = 0; this.p = this.n = this.c = null; this.t = null; this.uv = uv; this.base = new THREE.Matrix4(); }

  /* Vertices go straight into typed arrays: a route is about a million of them. */
  room(k) {
    if (this.size + k <= this.cap) return;
    const cap = this.cap = Math.max(this.cap * 2, this.size + k, 384);
    const grow = (old, T, w) => { const a = new T(cap * w); if (old) a.set(old); return a; };
    this.p = grow(this.p, Float32Array, 3); this.n = grow(this.n, Int8Array, 4); this.c = grow(this.c, Uint8Array, 4); if (this.uv) this.t = grow(this.t, Float32Array, 2);
  }
  /* Colours are stored as square roots in 8 bits, so dark tones keep their detail. */
  vert(x, y, z, nx, ny, nz, r, g, b, glow, u, v) {
    const i = this.size++, p = i * 3, q = i * 4;
    this.p[p] = x; this.p[p + 1] = y; this.p[p + 2] = z;
    this.n[q] = nx * 127; this.n[q + 1] = ny * 127; this.n[q + 2] = nz * 127;
    this.c[q] = Math.min(255, Math.sqrt(r) * 255); this.c[q + 1] = Math.min(255, Math.sqrt(g) * 255); this.c[q + 2] = Math.min(255, Math.sqrt(b) * 255); this.c[q + 3] = Math.min(255, glow * 100);
    if (this.t) { this.t[i * 2] = u; this.t[i * 2 + 1] = v; }
  }

  /* Origin at pos, heading h (0 looks along -z, + turns right). */
  at(pos, h = 0) { this.base.makeRotationY(-h).setPosition(pos.x, pos.y, pos.z); return this; }
  push(m) { const old = this.base; this.base = old.clone().multiply(m); return () => { this.base = old; }; }

  add(g, m, col, glow = 0, shade = 0) {
    M.multiplyMatrices(this.base, m); N.getNormalMatrix(M);
    const p = g.attributes.position.array, n = g.attributes.normal.array, e = M.elements, q = N.elements;
    const [r, gg, b] = rgb(col); this.room(p.length / 3);
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i], y = p[i + 1], z = p[i + 2];
      const a = n[i], c = n[i + 1], d = n[i + 2];
      let nx = q[0] * a + q[3] * c + q[6] * d, ny = q[1] * a + q[4] * c + q[7] * d, nz = q[2] * a + q[5] * c + q[8] * d;
      const l = Math.hypot(nx, ny, nz) || 1;
      const f = shade ? 1 - shade * (0.5 - y) : 1;
      this.vert(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14], nx / l, ny / l, nz / l, r * f, gg * f, b * f, glow, 0, 0);
    }
  }
  m(x, y, z, sx, sy, sz, o) {
    E.set(o?.rx || 0, o?.ry || 0, o?.rz || 0);
    return new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E), S.set(sx, sy, sz));
  }
  box(x, y, z, sx, sy, sz, c, o) { this.add(box(), this.m(x, y, z, sx, sy, sz, o), c, o?.glow, o?.shade); }
  /* Same, but y is the bottom. */
  block(x, y, z, sx, sy, sz, c, o) { this.box(x, y + sy / 2, z, sx, sy, sz, c, o); }
  cyl(x, y, z, d, h, c, o = {}) { this.add(cyl(o.n || 8, o.top ?? 1), this.m(x, y + h / 2, z, d, h, d, o), c, o.glow, o.shade); }
  ball(x, y, z, sx, sy, sz, c, o) { this.add(ball(o?.d ?? 1), this.m(x, y, z, sx, sy, sz, o), c, o?.glow, o?.shade); }
  dome(x, y, z, d, h, c, o) { this.add(dome(o?.n || 10), this.m(x, y, z, d, h * 2, d, o), c, o?.glow, o?.shade); }
  ring(x, y, z, r, t, c, o) { this.add(ring(r, t), this.m(x, y, z, 1, 1, 1, { ry: Math.PI / 2, ...o }), c, o?.glow); }

  /* Tapered tube between two points: limbs, forks, cables, trunks. */
  tube(a, b, d1, d2, c, o = {}) {
    V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const l = V.length();
    Q.setFromUnitVectors(UP, V.divideScalar(l));
    const m = new THREE.Matrix4().compose(P.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, S.set(d1, l, d1));
    this.add(cyl(o.n || 6, Math.round((d2 / d1) * 20) / 20), m, c, o.glow, o.shade);
  }

  tri(a, b, c, col, glow = 0, uv) {
    const e = this.base.elements, w = [a, b, c].map(v => [
      e[0] * v[0] + e[4] * v[1] + e[8] * v[2] + e[12], e[1] * v[0] + e[5] * v[1] + e[9] * v[2] + e[13], e[2] * v[0] + e[6] * v[1] + e[10] * v[2] + e[14]]);
    const ux = w[1][0] - w[0][0], uy = w[1][1] - w[0][1], uz = w[1][2] - w[0][2];
    const vx = w[2][0] - w[0][0], vy = w[2][1] - w[0][1], vz = w[2][2] - w[0][2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1, k = rgb(col);
    this.room(3);
    for (let i = 0; i < 3; i++) this.vert(w[i][0], w[i][1], w[i][2], nx / l, ny / l, nz / l, k[0], k[1], k[2], glow, uv ? uv[i][0] : 0, uv ? uv[i][1] : 0);
  }
  quad(a, b, c, d, col, glow = 0, uv) {
    this.tri(a, b, c, col, glow, uv && [uv[0], uv[1], uv[2]]);
    this.tri(a, c, d, col, glow, uv && [uv[0], uv[2], uv[3]]);
  }
  /* Upright picture, facing +z (towards a rider coming up behind). */
  sign(x, y, z, w, h, r, glow = 0, ry = 0) {
    const c = Math.cos(ry) * w / 2, s = -Math.sin(ry) * w / 2;
    this.quad([x - c, y - h / 2, z - s], [x + c, y - h / 2, z + s], [x + c, y + h / 2, z + s], [x - c, y + h / 2, z - s], '#fff', glow,
      [[r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1]]);
  }
  /* Side profile [[z, y, width], ...] pulled out to its width: car bodies, tanks, seats. Convex. */
  hull(pts, c, o = {}) {
    const x = o.x || 0, n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      this.quad([x - a[2] / 2, a[1], a[0]], [x + a[2] / 2, a[1], a[0]], [x + b[2] / 2, b[1], b[0]], [x - b[2] / 2, b[1], b[0]], c, o.glow);
      if (i > 0 && i < n - 1) for (const s of [-1, 1]) {
        const f = q => [x + s * q[2] / 2, q[1], q[0]];
        this.tri(f(pts[0]), f(a), f(b), o.side || c, o.glow);
      }
    }
  }
  /* Pitched roof, ridge along x. */
  gable(x, y, z, w, h, d, c, wall) {
    const a = w / 2, b = d / 2;
    this.quad([x - a, y, z + b], [x + a, y, z + b], [x + a, y + h, z], [x - a, y + h, z], c);
    this.quad([x - a, y, z - b], [x + a, y, z - b], [x + a, y + h, z], [x - a, y + h, z], c);
    for (const s of [-a, a]) this.tri([x + s, y, z - b], [x + s, y, z + b], [x + s, y + h, z], wall || c);
  }

  build(mat) {
    const g = new THREE.BufferGeometry(), n = this.size, set = (name, a, w, norm) => g.setAttribute(name, new THREE.BufferAttribute(a.slice(0, n * w), w, norm));
    this.room(0); set('position', this.p, 3); set('normal', this.n, 4, true); set('color', this.c, 4, true); if (this.t) set('uv', this.t, 2);
    this.p = this.n = this.c = this.t = null; this.size = this.cap = 0;
    g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }
}

/* Lambert, plus a per-vertex glow (kept in the colour's alpha) so lamps, tail lights and
   signs need no extra mesh. */
export function paint(opts = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, ...opts });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= vColor.rgb; vGlow = vColor.a * 2.55; vColor.a = 1.0;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;');
  };
  m.customProgramCacheKey = () => 'glow';
  return m;
}
