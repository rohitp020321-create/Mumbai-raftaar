/* Low-poly geometry builder. Many small coloured shapes are baked into one mesh,
   so a whole block of the city costs a handful of draw calls. */
import * as THREE from '../vendor/three.js';

const M = new THREE.Matrix4(), N = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

const flat = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };
const cache = {};
const prim = (k, make) => cache[k] || (cache[k] = flat(make()));
const soft = (k, make) => cache[k] || (cache[k] = (g => (g.index ? g.toNonIndexed() : g))(make()));
const box = () => prim('box', () => new THREE.BoxGeometry(1, 1, 1));
const cyl = (n, top) => prim(`c${n}_${top}`, () => new THREE.CylinderGeometry(0.5 * top, 0.5, 1, n, 1));
const ball = d => prim(`b${d}`, () => new THREE.IcosahedronGeometry(0.5, d));
const roundCyl = (n, top) => soft(`sc${n}_${top}`, () => new THREE.CylinderGeometry(0.5 * top, 0.5, 1, n, 1));
const roundBall = d => soft(`sb${d}`, () => new THREE.SphereGeometry(0.5, d * 5 + 4, d * 3 + 3));
const dome = n => prim(`d${n}`, () => new THREE.SphereGeometry(0.5, n, 5, 0, Math.PI * 2, 0, Math.PI / 2));
const ring = (r, t) => soft(`t${r}_${t}`, () => new THREE.TorusGeometry(r, t, 7, 24));

const colours = new Map();
export function rgb(c) {
  if (Array.isArray(c)) return c;
  let v = colours.get(c);
  if (!v) { const k = new THREE.Color(c); v = [k.r, k.g, k.b]; colours.set(c, v); }
  return v;
}
export const mixc = (a, b, t) => { a = rgb(a); b = rgb(b); return a.map((v, i) => v + (b[i] - v) * t); };

export class Geo {
  constructor(uv = false) { this.size = 0; this.cap = 0; this.p = this.n = this.c = null; this.t = null; this.uv = uv; this.round = false; this.shine = 0; this.lite = false; this.base = new THREE.Matrix4(); }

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
    this.n[q] = nx * 127; this.n[q + 1] = ny * 127; this.n[q + 2] = nz * 127; this.n[q + 3] = this.shine * 127;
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
  /* Fewer sides for things only seen from further off. */
  few(n) { return this.lite ? Math.max(4, Math.round(n * 0.6)) : n; }
  /* Same, but y is the bottom. */
  block(x, y, z, sx, sy, sz, c, o) { this.box(x, y + sy / 2, z, sx, sy, sz, c, o); }
  cyl(x, y, z, d, h, c, o = {}) { this.add((this.round ? roundCyl : cyl)(this.few(o.n || (this.round ? 12 : 8)), o.top ?? 1), this.m(x, y + h / 2, z, d, h, d, o), c, o.glow, o.shade); }
  ball(x, y, z, sx, sy, sz, c, o) { this.add(this.round && o?.d !== 0 ? roundBall(Math.max(1, (o?.d ?? 1) - (this.lite ? 1 : 0))) : ball(o?.d ?? 1), this.m(x, y, z, sx, sy, sz, o), c, o?.glow, o?.shade); }
  dome(x, y, z, d, h, c, o) { this.add(dome(o?.n || 10), this.m(x, y, z, d, h * 2, d, o), c, o?.glow, o?.shade); }
  ring(x, y, z, r, t, c, o) { this.add(ring(r, t), this.m(x, y, z, 1, 1, 1, { ry: Math.PI / 2, ...o }), c, o?.glow); }

  /* Tapered tube between two points: limbs, forks, cables, trunks. */
  tube(a, b, d1, d2, c, o = {}) {
    V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const l = V.length();
    Q.setFromUnitVectors(UP, V.divideScalar(l));
    const m = new THREE.Matrix4().compose(P.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, S.set(d1, l, d1));
    this.add((this.round ? roundCyl : cyl)(this.few(o.n || (this.round ? 8 : 6)), Math.round((d2 / d1) * 20) / 20), m, c, o.glow, o.shade);
  }

  /* A rounded body pulled along a path in the middle plane. Each section is [z, y, width, thickness].
     p: 2 is an oval, 4 nearly a box. top: how much the upper half leans in. Shaded smooth. */
  loft(secs, col, { n = 14, p = 2.4, top = 0, glow = 0, x = 0 } = {}) {
    n = this.few(n); const k = rgb(col), e = this.base.elements, rows = secs.length, P = [], W = [], pw = v => Math.sign(v) * Math.pow(Math.abs(v), 2 / p);
    for (let i = 0; i < rows; i++) {
      const s = secs[i], a = secs[Math.max(0, i - 1)], b = secs[Math.min(rows - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tz = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
      for (let j = 0; j < n; j++) { const t = j / n * Math.PI * 2, u = pw(Math.sin(t)) / 2, v = pw(Math.cos(t)) / 2; P.push([x + u * s[2] * (v > 0 ? 1 - top * v * 2 : 1), s[1] + v * s[3] * tz, s[0] - v * s[3] * ty]); }
    }
    const at = (i, j) => P[i * n + (j + n) % n], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) {
      const a = sub(at(i, j + 1), at(i, j - 1)), b = sub(at(Math.min(rows - 1, i + 1), j), at(Math.max(0, i - 1), j)), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const f = Math.hypot(...c) || 1, q = at(i, j), s = (q[0] - x) * c[0] + (q[1] - secs[i][1]) * c[1] + (q[2] - secs[i][0]) * c[2] < 0 ? -1 / f : 1 / f; W.push([c[0] * s, c[1] * s, c[2] * s]);
    }
    const put = (q, m) => { const [a, b, c] = q, [d, f, g] = m; this.vert(e[0] * a + e[4] * b + e[8] * c + e[12], e[1] * a + e[5] * b + e[9] * c + e[13], e[2] * a + e[6] * b + e[10] * c + e[14], e[0] * d + e[4] * f + e[8] * g, e[1] * d + e[5] * f + e[9] * g, e[2] * d + e[6] * f + e[10] * g, k[0], k[1], k[2], glow, 0, 0); };
    this.room((rows - 1) * n * 6 + n * 6);
    /* Corner order must agree with the outward normals, or the far side gets lit instead. */
    const face = (A, B, C) => { const u = sub(B[0], A[0]), v = sub(C[0], A[0]), m = A[1], d = (u[1] * v[2] - u[2] * v[1]) * m[0] + (u[2] * v[0] - u[0] * v[2]) * m[1] + (u[0] * v[1] - u[1] * v[0]) * m[2]; put(...A); if (d < 0) { put(...C); put(...B); } else { put(...B); put(...C); } }, pt = (i, j) => [at(i, j), W[i * n + j % n]];
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < n; j++) { const a = pt(i, j), b = pt(i, j + 1), c = pt(i + 1, j + 1), d = pt(i + 1, j); face(a, b, c); face(a, c, d); }
    for (const i of [0, rows - 1]) { const o = secs[i], q = secs[i ? i - 1 : 1], l = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1, m = [0, (o[1] - q[1]) / l, (o[0] - q[0]) / l]; for (let j = 0; j < n; j++) face([[x, o[1], o[0]], m], [at(i, j), m], [at(i, j + 1), m]); }
  }
  /* A mudguard or wheel arch: part of a hoop round an axle at (y, z). Angles in turns, 0 is the back, 0.25 the top. */
  fender(x, y, z, r, a0, a1, w, c, n = 8) {
    const q = t => { const a = t * Math.PI * 2; return [y + Math.sin(a) * r, z + Math.cos(a) * r]; };
    for (let i = 0; i < n; i++) { const [y0, z0] = q(a0 + (a1 - a0) * i / n), [y1, z1] = q(a0 + (a1 - a0) * (i + 1) / n), h = w / 2, d = 0.035;
      const a = [x - h, y0, z0], b = [x + h, y0, z0], e = [x + h, y1, z1], f = [x - h, y1, z1]; this.quad(a, b, e, f, c);
      for (const s of [-1, 1]) this.quad([x + s * h, y0, z0], [x + s * h, y1, z1], [x + s * h, y1 - (y1 - y) / r * d, z1 - (z1 - z) / r * d], [x + s * h, y0 - (y0 - y) / r * d, z0 - (z0 - z) / r * d], c); }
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
    this.room(0); set('position', this.p, 3); { const ib = new THREE.InterleavedBuffer(this.n.slice(0, n * 4), 4); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 0, true)); g.setAttribute('gloss', new THREE.InterleavedBufferAttribute(ib, 1, 3, true)); } set('color', this.c, 4, true); if (this.t) set('uv', this.t, 2);
    this.p = this.n = this.c = this.t = null; this.size = this.cap = 0;
    g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  }
}

/* What shiny things mirror, and how the picture is styled. Shared by every painted surface. */
export const AIR = {
  skyTop: { value: new THREE.Color() }, skyLow: { value: new THREE.Color() }, skyDown: { value: new THREE.Color() },
  sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, grit: { value: 0.5 }, mirror: { value: 1 },
};
const NOISE = `
  uniform vec3 skyTop, skyLow, skyDown, sunDir, sunCol; uniform float grit, mirror; varying vec3 vAt;
  float h21(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
  vec3 airAt(vec3 d){ vec3 c = mix(skyDown, skyLow, smoothstep(-.22, .03, d.y)); return mix(c, skyTop, smoothstep(.03, .75, d.y)); }
  vec3 shineOn(vec3 col, float g, vec3 n, vec3 v){
    vec3 r = inverseTransformDirection(reflect(-v, n), viewMatrix); float f = g * (.1 + .62 * pow(1. - min(abs(dot(n, v)), 1.), 4.));
    return mix(col, airAt(r), clamp(f * mirror, 0., .92)) + sunCol * pow(max(dot(r, sunDir), 0.), 140.) * g * mirror;
  }`;

/* Lambert, plus a per-vertex glow (kept in the colour's alpha) so lamps, tail lights and signs need no
   extra mesh, and a per-vertex gloss (kept beside the normal) for paint, chrome and glass.
   kind: 'body' for moving things, 'city' adds weathering, 'facade' makes the dark window glass shine, 'road' and 'wet' for tarmac. */
export function paint(opts = {}, kind = 'body') {
  const plain = kind === 'road' || kind === 'wet', m = new THREE.MeshLambertMaterial({ vertexColors: !plain, side: plain ? THREE.FrontSide : THREE.DoubleSide, ...opts });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, AIR);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying float vGlow, vGloss; varying vec3 vAt; ${plain ? '' : 'attribute float gloss;'}`)
      .replace('#include <color_vertex>', plain ? 'vGlow = 0.; vGloss = 0.;' : '#include <color_vertex>\nvColor.rgb *= vColor.rgb; vGlow = vColor.a * 2.55; vColor.a = 1.0; vGloss = gloss;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.)).xyz;');
    const look = {
      body: '', facade: 'float shiny = (1. - smoothstep(.05, .2, dot(sampledDiffuseColor.rgb, vec3(.33)))) * .75; diffuseColor.rgb *= 1. - grit * .22 * vn(vec2(vAt.x + vAt.z, vAt.y) * .35);',
      city: 'vec2 gp = vAt.xz * .9 + vAt.y * vec2(.7, 1.1); diffuseColor.rgb *= 1. - grit * (.2 * vn(gp) + .12 * vn(gp * 5.3) - .1);',
      road: 'float far = clamp(length(vViewPosition) / 60., 0., 1.), big = vn(vAt.xz * .16), fine = vn(vAt.xz * 9.); diffuseColor.rgb *= 1. + grit * ((big - .5) * .32 + (fine - .5) * .34 * (1. - far)); float shiny = .05 * grit;',
      wet: 'float pud = smoothstep(.52, .74, vn(vAt.xz * vec2(.33, .21)) * .7 + vn(vAt.xz * 1.1) * .3); diffuseColor.rgb *= 1. - .5 * pud; float shiny = .3 + .5 * pud;',
    }[kind];
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vGlow, vGloss;${NOISE}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${look}`)
      .replace('#include <opaque_fragment>', `float gl = ${/shiny/.test(look) ? 'max(vGloss, shiny)' : 'vGloss'}; if (gl > .01) outgoingLight = shineOn(outgoingLight, gl, normal, normalize(vViewPosition));\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'paint-' + kind;
  return m;
}
