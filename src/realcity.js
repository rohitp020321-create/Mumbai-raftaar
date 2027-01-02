/* Marine Drive, realistic: photo surfaces, real kerbs and walls, a proper sea. Same layout, lanes and distances as the normal one. */
import * as THREE from '../vendor/three.js';
import { G, LIB, mat } from './realgl.js';
import { PRE, POST, STEP } from './track.js';
import { rng } from './sim.js';
import { AIR } from './geo.js';

const MED = 1.8, CHUNK = 200, BEACH = 2560;

/* Collects one kind of surface for one stretch of road. */
class Sheet {
  constructor() { this.p = []; this.n = []; this.u = []; this.t = []; this.i = []; this.c = 0; }
  v(x, y, z, a, b, c, u, w, t, ao) { this.p.push(x, y, z); this.n.push(a * 32767, b * 32767, c * 32767, 0); this.u.push(u, w); this.t.push(t[0] * 255, t[1] * 255, t[2] * 255, ao * 255); return this.c++; }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(this.n), 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(Uint8ClampedArray.from(this.t)), 4, true)); if (this.m) g.setAttribute('mark', new THREE.BufferAttribute(new Uint8Array(this.m), 4, true)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/* ---------- surfaces ---------- */
/* Warm light from the rows of street lamps: how much reaches a point s metres along and x metres across. */
const POOL = `uniform vec4 uRoad; float pool(float x, float s, float row, float shift){ float d = mod(s + shift + 13.5, 27.) - 13.5, a = x - row, k = 70. / (70. + d * d + a * a * 1.3); return k * k * k; }
vec3 lamps(float x, float s){ return uLamp * uLit * (pool(x, s, -uRoad.x + 1.3, 0.) + pool(x, s, uRoad.z - 2., 14.) + pool(x, s, uRoad.z + 2., 14.) + pool(x, s, uRoad.w - 1.3, 0.)); }`;
const ROAD = `uniform sampler2D tA, tW; ${POOL}
/* How much of a dot of width w falls on a stripe of half-width h, and on dashes of length d every p metres. */
float bar(float x, float h, float w){ return max(0., min(x + w * .5, h) - max(x - w * .5, -h)) / w; }
float run(float y, float d, float p){ return floor(y / p) * d + min(fract(y / p) * p, d); }
void main(){
  vec3 v = normalize(cameraPosition - vP), n = normalize(vN); vec2 r = vUv; vec3 pools = lamps(r.x, r.y); vec2 fw = max(fwidth(vUv), vec2(.004)); if (r.x > uRoad.z) r.x = uRoad.y - r.x; float far = length(cameraPosition - vP), k = mod(floor(r.y / 72.), 2.) < .5 ? 1. : -1.;
  vec3 a = texture2D(tA, r / 2.6).rgb, b = texture2D(tA, r.yx / 9.7 + .37).rgb, w = texture2D(tW, vec2(r.x * k / 11.2 + .5, r.y / 72.)).rgb;
  float stone = a.b * 2. * mix(1., b.b * 2., .55), dirt = vT.a, dash = (run(r.y + fw.y * .5, 3., 9.) - run(r.y - fw.y * .5, 3., 9.)) / fw.y;
  float paint = bar(abs(r.x) - uRoad.x / 3.3, .065, fw.x) * dash + bar(abs(r.x) - uRoad.x + .36, .075, fw.x); paint = min(paint, 1.) * smoothstep(.20, .62, a.b + (w.r - .5) * .9 + b.b * .35);
  vec3 alb = vec3(.066, .065, .066) * pow(stone, 1.3) * pow(w.r * 2., 1.8); alb = mix(alb, vec3(.60, .59, .55) * (.74 + .26 * stone), paint * .9);
  float rough = clamp(.78 - (w.b - .5) * .62 - (stone - 1.) * .10 - paint * .16, .3, .96); n = bump(n, vP, r, (a.rg - .5) * mix(1.5, .5, paint) / (1. + far * .03));
  float sun = sunAt(vS); gl_FragColor = vec4(haze(shine(alb, n, v, rough, 0., dirt, sun) + alb * pools, vP), 1.); }`;
const STONE = `uniform sampler2D tC, tN; uniform vec4 uS; uniform float uStripe; void main(){
  vec3 v = normalize(cameraPosition - vP), n = normalize(vN); vec2 q = vUv * uS.x; vec3 c = texture2D(tC, q).rgb, b = texture2D(tN, q).rgb, wide = texture2D(tC, vUv * uS.x * .173 + .41).rgb; c *= mix(vec3(1.), wide / max(dot(wide, vec3(.333)), .02), .0) * (.62 + .38 * dot(wide, vec3(.333)) / uS.w);
  vec3 alb = c * vT.rgb; if (uStripe > .0) { float d = step(.5, fract(vUv.y / uStripe)), worn = smoothstep(.30, .46, c.g + .10 * b.b); alb = mix(c * .55, mix(vec3(.022), vec3(.60, .37, .035), d), worn * .92); }
  float rough = clamp(uS.y - (b.b - .5) * .5, .25, 1.); n = bump(n, vP, q, (b.rg - .5) * 2. * uS.z / (1. + length(cameraPosition - vP) * .02)); gl_FragColor = vec4(haze(shine(alb, n, v, rough, 0., vT.a, sunAt(vS)), vP), 1.); }`;
const SEA = `uniform sampler2D tN; void main(){ vec3 d = vP - cameraPosition; float l = length(d); vec3 v = -d / l; vec2 p = vP.xz; float calm = 1. / (1. + l * .006);
  vec3 a = texture2D(tN, p * .047 + vec2(uT * .013, uT * .009)).rgb, b = texture2D(tN, p * .0131 + vec2(-uT * .0045, uT * .0062)).rgb, c = texture2D(tN, p * .21 + vec2(uT * .035, -uT * .028)).rgb;
  vec2 s = (a.rg - .5) * .55 + (b.rg - .5) * .75 + (c.rg - .5) * .35 * calm; s *= mix(.55, 1., calm); vec3 n = normalize(vec3(s.x, 1., s.y)); float nv = max(dot(n, v), .02), F = .02 + .98 * pow(1. - nv, 5.); vec3 r = reflect(-v, n); r.y = abs(r.y) + .02; r = normalize(r);
  vec3 deep = vec3(.010, .030, .036) * skyLight(vec3(0., 1., 0.)) * 1.6, col = mix(deep, mirror(r, .12 + .30 * (1. - calm)), F); col += uSunC * glint(n, v, .16 + .12 * (1. - calm), vec3(.02)) * .8;
  float foam = smoothstep(.60, .80, a.b * .6 + b.b * .5) * calm; col = mix(col, vec3(.55) * skyLight(vec3(0., 1., 0.)), foam * .35); gl_FragColor = vec4(haze(col, vP), 1.); }`;

/* Buildings, lamps, people and street furniture. mark: kind, window number.
   kinds: 0 plaster, 1 window picture, 2 plain paint, 3 tower wall, 4 lamp, 5 metal, 6 bark, 7 leaves (own material), 8 shirt, 9 trousers, 10 skin, 11 hair and shoes, 12 printed board, 13 gold, 14 water. */
const HOUSEV = `uniform mat4 uShadeM; uniform float uT; attribute vec4 tint, mark; varying vec3 vP, vN, vS; varying vec2 vUv; varying vec4 vT, vM;
void main(){ mat4 m = modelMatrix; vec2 o = vec2(.37, .71);
  #ifdef USE_INSTANCING
  m = m * instanceMatrix; o = m[3].xz;
  #endif
  vec4 w = m * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(m) * normal); vUv = uv; vT = vec4(tint.rgb * tint.rgb, tint.a);
  #ifdef WIND
  float k = uv.x * uv.x * WIND; w.xyz += k * vec3(sin(uT * 1.7 + w.z * .31 + w.y * .8), sin(uT * 2.3 + w.x * .53 + uv.x * 3.) * .7, cos(uT * 1.3 + w.x * .27 + w.y * .6)); vP = w.xyz;
  #endif
  vM = vec4(mark.xy * 255., fract(o * vec2(.01371, .02917))); vS = (uShadeM * vec4(vP + vN * .08, 1.)).xyz; gl_Position = projectionMatrix * (viewMatrix * w); }`;
const HOUSE = `uniform sampler2D tC, tW, tL, tP; uniform vec4 uTower[3]; varying vec4 vM;
const vec3 SHIRT[10] = vec3[10](vec3(.72, .70, .66), vec3(.10, .24, .48), vec3(.50, .04, .04), vec3(.62, .36, .04), vec3(.025, .025, .03), vec3(.05, .26, .17), vec3(.58, .16, .30), vec3(.30, .44, .58), vec3(.70, .48, .28), vec3(.20, .07, .28));
const vec3 TROUSER[5] = vec3[5](vec3(.035, .05, .10), vec3(.02, .02, .022), vec3(.30, .24, .15), vec3(.11, .11, .12), vec3(.07, .11, .20));
void main(){
  vec3 v = normalize(cameraPosition - vP), n = normalize(vN), alb, glow = vec3(0.); float kind = floor(vM.x + .5), id = floor(vM.y + .5), seed = vM.z * 97. + vM.w * 31., glass = 0., rough = .86, metal = 0., ao = vT.a, sun = sunAt(vS);
  if (kind == 1. || kind == 3.) { vec3 c, l; vec2 cell = vec2(0.);
    if (kind == 3.) { vec4 t = uTower[int(id)]; vec2 k = vUv / vec2(12.8, 6.4), f = fract(k), dx = dFdx(k) * t.zw, dy = dFdy(k) * t.zw; cell = floor(vUv / 3.2) + 7.; f = vec2(t.x + f.x * t.z, 1. - t.y + f.y * t.w); c = textureGrad(tW, f, dx, dy).rgb; l = textureGrad(tL, f, dx, dy).rgb; }
    else { vec2 h = vUv / 32., q = vec2(h.x, 1. - h.y); c = texture2D(tW, q).rgb; l = texture2D(tL, q).rgb; if (h.y > .6 && h.x < (h.y > .8 ? .8 : .4)) cell = floor(h * 10.) + 3.; }
    alb = c * mix(vec3(1.), vT.rgb, .8) * .9; glass = l.g; rough = mix(.8, .3, glass); float a = hash(vec2(id + cell.x * 3.1, seed + cell.y * 1.7)), b = hash(vec2(seed + cell.x, id * 1.3 + cell.y * 2.3)); vec3 warm = b < .62 ? vec3(1., .56, .22) : b < .86 ? vec3(1., .74, .46) : vec3(.72, .86, 1.);
    glow = warm * pow(l.r, 2.2) * step(a, .46) * (.5 + .9 * hash(vec2(a, b))) * uLit * 3.4; }
  else if (kind == 0.) { vec2 q = vUv * 2.; vec3 c = texture2D(tC, q / 2.9).rgb, w = texture2D(tC, vec2(q.x / 7.3, q.y / 41.) + seed * .1).rgb, g = texture2D(tC, q / 17. + seed * .07).rgb; float s = dot(w, vec3(1.5)), d = dot(g, vec3(1.5)); alb = vT.rgb * .74 * mix(1., dot(c, vec3(1.5)), .65) * mix(.62, 1.06, smoothstep(.55, 1.25, s)) * mix(vec3(.80, .77, .72), vec3(1.04), smoothstep(.5, 1.3, d)); }
  else if (kind == 6.) { /* palm bark: rings left by old leaves, streaks and lichen */
    float y = vUv.y * 6.5 + .12 * sin(vUv.x * 12.57) + .3 * hash(vec2(floor(vUv.y * 6.5), 3.)), r = fract(y), g = hash(floor(vec2(vUv.x * 18., vUv.y * 24.)) + 9.), q = texture2D(tC, vec2(vUv.x * .45, vUv.y * .22)).g * 2.4; alb = vT.rgb * mix(.45, 1.08, smoothstep(.0, .30, r)) * (.78 + .44 * g) * mix(.7, 1.15, q - .5); rough = .93; }
  else if (kind > 7.5 && kind < 10.5) { /* clothes and skin, different for everyone */
    float a = hash(vec2(seed, 1.7)), b = hash(vec2(seed, 5.1)), d = hash(vec2(seed, 9.3)); alb = kind < 8.5 ? SHIRT[int(a * 9.99)] : kind < 9.5 ? TROUSER[int(b * 4.99)] : mix(vec3(.36, .19, .105), vec3(.12, .058, .032), d); rough = kind > 9.5 ? .55 : .9; }
  else if (kind == 12.) { vec3 t = texture2D(tP, vUv).rgb; alb = t * t * .8; rough = .42; glow = alb * uLit * 1.1; }
  else if (kind == 13.) { float t = texture2D(tP, vUv).r; alb = vec3(1., .60, .17) * mix(.50, 1., t); metal = 1.; rough = mix(.38, .2, t); glow = vec3(1., .46, .07) * .34 * t; }
  else if (kind == 14.) { alb = vec3(.035, .030, .024); rough = .06; }
  else if (kind == 4.) { alb = vec3(.5); glow = vT.rgb * uLit * 14.; }
  else { alb = vT.rgb; if (kind == 5.) { metal = .8; rough = .42; } else rough = .55; }
  vec3 c = shine(alb, n, v, rough, metal, ao, sun) + glow;
  if (glass > .01) { vec3 m = normalize(n + (vec3(hash(vec2(id, seed)), hash(vec2(seed, id)), hash(vec2(id + 3., seed))) - .5) * .05); float nv = max(dot(m, v), .02), F = .05 + .95 * pow(1. - nv, 5.); c = c * (1. - F * glass) + (mirror(reflect(-v, m), .08) * F * 1.5 + uSunC * sun * glint(m, v, .16, vec3(.05))) * glass * (.35 + .65 * ao); }
  gl_FragColor = vec4(haze(c, vP), 1.); }`;
/* Palm fronds and bushes: a picture with holes. Light comes through them as well as off them. */
const LEAF = `uniform sampler2D tF; varying vec4 vM; void main(){
  vec4 t = texture2D(tF, vUv); vec2 d = fwidth(vUv) * vec2(1024., 768.); float a = t.a * (1. + max(0., .5 * log2(dot(d, d) * .5 + 1e-5)) * .30); a = (a - .46) / max(fwidth(a), .004) + .5; if (a < .08) discard;
  vec3 n = normalize(vN), v = normalize(cameraPosition - vP), alb = t.rgb * vT.rgb * mix(.82, 1.18, vM.w); float ao = vT.a, sun = sunAt(vS), f = dot(n, uSun), nv = abs(dot(n, v));
  vec3 c = alb * (skyLight(n) * ao * 1.05 + uSunC * sun * mix(.45, 1., ao) * (max(f, 0.) * .85 + max(-f, 0.) * .55 * vec3(1.15, 1.2, .45) + .10)) + mirror(reflect(-v, n), .5) * (.02 + .18 * pow(max(0., 1. - nv), 4.)) * ao * .6;
  gl_FragColor = vec4(haze(c, vP), clamp(a, 0., 1.)); }`;
/* Lamp glow: a soft star that never gets smaller than a couple of dots, so the far shore still twinkles. */
const HALOV = `attribute vec4 spot, hue; uniform vec2 uRim; uniform vec4 uFog; varying vec2 q; varying vec3 c; void main(){ q = position.xy * 2.; vec4 p = viewMatrix * vec4(spot.xyz, 1.); float l = length(p.xyz), r = max(spot.w, l * .0042), dim = spot.w / r; p.xyz *= 1. - min(.6, .1 * l) / l; p.xy += q * r; c = hue.rgb * hue.rgb * hue.a * 6. * max(dim * dim, .10) * mix(1., .22, 1. - exp(-pow(l * uFog.x, 1.35))); gl_Position = projectionMatrix * p; }`;
const HALO = `varying vec2 q; varying vec3 c; void main(){ float d = dot(q, q); if (d > 1.) discard; float f = 1. - d; gl_FragColor = vec4(c * (f * f * f * .35 + pow(f, 24.) * 2.), 0.); }`;

/* Small builder for lamps, posts, railings and plain blocks, in the same form as the building file. */
class Kit {
  constructor() { this.p = []; this.n = []; this.u = []; this.t = []; this.m = []; this.i = []; this.c = 0; this.kind = 2; this.id = 0; }
  v(p, n, u, w, t, ao = 1) { this.p.push(...p); this.n.push(n[0] * 32767, n[1] * 32767, n[2] * 32767, 0); this.u.push(u, w); this.t.push(Math.sqrt(t[0]) * 255, Math.sqrt(t[1]) * 255, Math.sqrt(t[2]) * 255, ao * 255); this.m.push(this.kind, this.id, 0, 0); return this.c++; }
  quad(a, b, c, d, t, ao = 1, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) { const x = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], y = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n) || 1, m = n.map(q => q / l), k = [a, b, c, d].map((p, i) => this.v(p, m, uv[i][0], uv[i][1], t, Array.isArray(ao) ? ao[i] : ao)); this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
  box(x0, x1, y0, y1, z0, z1, t, { ao = [0.75, 1], bottom = false, uv } = {}) {
    const [l, h] = ao, A = [l, l, h, h], m = uv ? (a, b) => [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]] : () => undefined, X = x1 - x0, Z = z1 - z0, Y = y1 - y0, u = uv || 1;
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], t, A, m([0, 0], [Z, Y], u)); this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], t, A, m([0, 0], [Z, Y], u)); this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], t, A, m([0, 0], [X, Y], u)); this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], t, A, m([0, 0], [X, Y], u));
    const k = this.kind; if (k === 3) this.kind = 2; this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], k === 3 ? [0.2, 0.19, 0.17] : t, h); if (bottom) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], t, l); this.kind = k;
  }
  /* A round pipe along a list of points, with a radius at each. */
  pipe(pts, rad, t, n = 7, cap = true) {
    const P = pts.map(p => new THREE.Vector3(...p)), up = new THREE.Vector3(0, 0, 1), rows = []; let b0 = null;
    P.forEach((p, i) => { const d = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize(), a = (b0 || up).clone().cross(d).lengthSq() > 1e-4 ? (b0 || up) : new THREE.Vector3(1, 0, 0), s = new THREE.Vector3().crossVectors(a, d).normalize(), b = new THREE.Vector3().crossVectors(d, s); b0 = b; const r = Array.isArray(rad) ? rad[i] : rad; rows.push(Array.from({ length: n + 1 }, (_, k) => { const q = k / n * 6.28318, m = s.clone().multiplyScalar(Math.cos(q)).addScaledVector(b, Math.sin(q)); return this.v(p.clone().addScaledVector(m, r).toArray(), m.toArray(), k / n, i, t); })); });
    for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < n; k++) { const a = rows[i][k], b = rows[i][k + 1], c = rows[i + 1][k], d = rows[i + 1][k + 1]; this.i.push(a, b, d, a, d, c); }
    if (cap) { const e = rows[rows.length - 1]; for (let k = 1; k < n - 1; k++) this.i.push(e[0], e[k], e[k + 1]); }
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(this.n), 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(Uint8ClampedArray.from(this.t)), 4, true)); g.setAttribute('mark', new THREE.BufferAttribute(new Uint8Array(this.m), 4, true)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/* The building file: every design near and far. */
export function readCity(b) {
  const n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), V = head.vertices; let o = 4 + n; const up = x => (x + 3) & ~3, P = new Uint16Array(b, o, V * 3); o += up(V * 6); const D = new Uint8Array(b, o, V); o += up(V); const N = new Int8Array(b, o, V * 4); o += V * 4; const U = new Uint16Array(b, o, V * 2); o += V * 4; const C = new Uint8Array(b, o, V * 4); o += V * 4; const I = new Uint16Array(b, o, head.indices), out = {};
  for (const [name, sets] of Object.entries(head.sets)) out[name] = sets.map(({ v, vn, i, n: ni, lo, hi }) => {
    const g = new THREE.BufferGeometry(), p = new Float32Array(vn * 3), nor = new Int8Array(vn * 4), m = new Uint8Array(vn * 4); for (let k = 0; k < vn; k++) { for (let a = 0; a < 3; a++) { p[k * 3 + a] = lo[a] + P[(v + k) * 3 + a] / 65535 * (hi[a] - lo[a]); nor[k * 4 + a] = N[(v + k) * 4 + a]; } m[k * 4] = N[(v + k) * 4 + 3]; m[k * 4 + 1] = D[v + k]; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(U.subarray(v * 2, (v + vn) * 2), x => x / 65535 * 64), 2)); g.setAttribute('tint', new THREE.BufferAttribute(C.slice(v * 4, (v + vn) * 4), 4, true)); g.setAttribute('mark', new THREE.BufferAttribute(m, 4, true)); g.setIndex(new THREE.BufferAttribute(I.slice(i, i + ni), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...lo).add(new THREE.Vector3(...hi)).multiplyScalar(0.5), Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2); g.userData.size = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]]; return g; });
  return out;
}

/* Many copies of one thing. Close ones are drawn in full, far ones simply, ones behind the camera not at all. */
class Herd {
  /* levels: [{ geo, to, shadow, mirror }] from near to far; a mirror level is only for reflections. */
  constructor(world, mat, levels) { this.at = []; this.w = world; this.levels = levels.map(l => ({ ...l, mat: l.mat || mat })); }
  add(m) { this.at.push(m); }
  done() {
    const n = this.at.length; this.P = this.at.map(m => new THREE.Vector3().setFromMatrixPosition(m)); this.r = this.levels[0].geo.boundingSphere.radius + this.levels[0].geo.boundingSphere.center.length();
    for (const l of this.levels) { const m = l.mesh = new THREE.InstancedMesh(l.geo, l.mat, n); m.frustumCulled = false; m.castShadow = !!l.shadow; if (l.cut) m.customDepthMaterial = l.cut; m.receiveShadow = true; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.userData.key = ''; if (l.mirror) m.layers.set(2); this.w.group.add(m); this.w.own.push(m); } this.w.herds.push(this); return this;
  }
  /* wide: how far the picture opens to each side per metre ahead. rank: 0 weak phone, 1 middling, 2 strong, the only one with live shadows. */
  settle(eye, dir, wide, rank) {
    const R = this.r * Math.hypot(1, wide) + 1.5, near = [0.4, 0.65, 1][rank], real = this.levels.filter(l => !l.mirror), last = real[real.length - 1]; for (const l of this.levels) { l.n = 0; l.key = 0; l.reach = l.mirror ? l.to : l !== last ? l.to * near : rank || l.to > 320 ? l.to : l.to * 0.65; }
    for (let i = 0; i < this.at.length; i++) { const p = this.P[i], x = p.x - eye.x, z = p.z - eye.z, d = Math.hypot(x, z), ahead = x * dir.x + z * dir.z, on = ahead > -this.r && Math.abs(x * dir.z - z * dir.x) < Math.max(ahead, 0) * wide + R; let seen = false; for (const l of this.levels) { if (l.mirror) { if (rank > 1 && d < l.to) this.put(l, i); continue; } if (seen || d >= l.reach) continue; seen = true; if (on || rank > 1 && l.shadow && d < 70) this.put(l, i); } }
    for (const l of this.levels) { const m = l.mesh; m.count = l.n; m.visible = l.n > 0; if (m.userData.key !== l.key) { m.userData.key = l.key; m.instanceMatrix.needsUpdate = true; } }
  }
  put(l, i) { this.at[i].toArray(l.mesh.instanceMatrix.array, l.n * 16); l.n++; l.key = (l.key * 31 + i + 1) % 1000003; }
  get drawn() { return this.levels.reduce((a, l) => a + (l.mirror ? 0 : l.n * l.geo.index.count / 3), 0); }
}

export class RealWorld {
  constructor(track, store, sky) {
    Object.assign(this, { track, route: track.route, store, sky, group: new THREE.Group(), own: [], movers: [], herds: [], spots: [], tris: 0, dim: 0 }); this.r = rng(77); const HW = this.HW = track.half; this.MX = HW + MED / 2; this.L = -HW; this.R = HW * 3 + MED; this.start = -PRE; this.end = track.len + POST - 30;
    this.sheets = new Map(); this.lights(); this.surfaces(); this.roads(); this.leftSide(); this.rightSide(); this.green(); this.water(); this.bake(); this.streetLamps(); this.houses(); this.palms(); this.crowd(); this.rocks(); this.boats(); this.beach(); this.boards(); this.stadium(); this.skyline(); this.halos();
  }
  keep(...o) { this.own.push(...o); return o[0]; }

  lights() {
    const s = this.store.set, d = this.sky.dir, { group } = this; const sky = this.store.info.up, hemi = new THREE.HemisphereLight(new THREE.Color(...sky), new THREE.Color(...sky).multiplyScalar(0.25), 2.6), sun = new THREE.DirectionalLight(new THREE.Color(...s.sunC), 3.1); sun.position.copy(d); group.add(hemi, sun, sun.target); this.sun = sun; this.hemi = hemi; this.base = [sun.intensity, hemi.intensity];
    const q = sun.shadow.camera; this.low = d.y < 0.35; if (this.low) { q.left = -62; q.right = 62; q.top = 30; q.bottom = -13; } else { q.left = -48; q.right = 48; q.top = 30; q.bottom = -30; } q.near = 20; q.far = 420; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; G.uShadeM.value = sun.shadow.matrix;
    AIR.skyTop.value.setRGB(...sky).multiplyScalar(0.8); AIR.skyLow.value.setRGB(...sky); AIR.skyDown.value.setRGB(...sky).multiplyScalar(0.12); AIR.sunDir.value.copy(d); AIR.sunCol.value.setRGB(...s.sunC);
    group.add(this.sky.dome); this.sky.dome.layers.enable(2);
  }
  surfaces() {
    const t = this.store, v = x => ({ value: x }), stone = (c, n, size, rough, bumpy, mean, stripe = 0, side) => this.keep(mat(STONE, { tC: v(t[c]), tN: v(t[n]), uS: v(new THREE.Vector4(1 / size, rough, bumpy, mean)), uStripe: v(stripe) }, { set: side ? { side: THREE.DoubleSide } : {} }));
    this.mats = { road: this.keep(mat(ROAD, { tA: v(t.asphalt), tW: v(t.wear), uRoad: v(new THREE.Vector4(this.HW, this.HW * 2 + MED, this.MX, this.R)) })), house: this.keep(mat(HOUSE, { tC: v(t.plasterC), tW: v(t.winC), tL: v(t.winL), uTower: v(t.towers), tP: v(t.prints) }, { vert: HOUSEV })), leaf: this.keep(mat(LEAF, { tF: v(t.leaf) }, { vert: HOUSEV, defines: { WIND: '.09' }, set: { side: THREE.DoubleSide, alphaToCoverage: true } })), bush: this.keep(mat(LEAF, { tF: v(t.leaf) }, { vert: HOUSEV, set: { side: THREE.DoubleSide, alphaToCoverage: true } })), cut: this.keep(new THREE.MeshDepthMaterial({ map: t.leaf, alphaTest: 0.4, side: THREE.DoubleSide })), halo: this.keep(new THREE.ShaderMaterial({ uniforms: { uRim: v(new THREE.Vector2(1, 1)), uFog: G.uFog }, vertexShader: HALOV, fragmentShader: HALO, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false })), slabs: stone('slabsC', 'slabsN', 2.4, 0.78, 0.8, 0.2), plaster: stone('plasterC', 'plasterN', 2.6, 0.86, 0.9, 0.22), kerb: stone('plasterC', 'plasterN', 2.1, 0.72, 0.8, 0.22, 1.8), sand: stone('sandC', 'sandN', 2.5, 0.95, 1, 0.12), bed: stone('bedC', 'bedN', 1.8, 0.95, 1, 0.1) };
  }

  sheet(key, s) { const i = Math.floor((s - this.start) / CHUNK), k = `${key}|${i}`; let a = this.sheets.get(k); if (!a) this.sheets.set(k, a = new Sheet()); return a; }
  /* Pull a cross-section along the road. Points are [x, y, openness 0..1]. smooth: one rounded surface instead of flat faces. */
  pull(key, s0, s1, pts, { tint = [1, 1, 1], smooth = false, step = STEP, flip = false, across = false, x0 = 0 } = {}) {
    const T = this.track, q = {}, n = pts.length, N = [], U = [0]; for (let i = 1; i < n; i++) U.push(U[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (let i = 0; i < n - 1; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; N.push(flip ? [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] : [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]); }
    for (let c0 = s0; c0 < s1 - 0.01;) {
      const c1 = Math.min(s1, this.start + (Math.floor((c0 - this.start) / CHUNK + 1e-6) + 1) * CHUNK), g = this.sheet(key, c0 + 0.01), rows = Math.max(1, Math.round((c1 - c0) / step)), per = smooth ? n : (n - 1) * 2, base = g.c;
      for (let j = 0; j <= rows; j++) { const s = c0 + (c1 - c0) * j / rows; T.at(s, q); const cs = Math.cos(q.h), sn = Math.sin(q.h), put = (i, m) => { const p = pts[i]; g.v(q.x + cs * p[0], q.y + p[1], q.z + sn * p[0], cs * m[0], m[1], sn * m[0], across ? p[0] - x0 : U[i], s, tint, p[2] ?? 1); };
        if (smooth) for (let i = 0; i < n; i++) { const a = N[Math.max(0, i - 1)], b = N[Math.min(n - 2, i)], l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1; put(i, [(a[0] + b[0]) / l, (a[1] + b[1]) / l]); } else for (let i = 0; i < n - 1; i++) { put(i, N[i]); put(i + 1, N[i]); } }
      for (let j = 0; j < rows; j++) for (let i = 0; i < n - 1; i++) { const a = base + j * per + (smooth ? i : i * 2), b = a + per; if (flip) g.i.push(a, b, b + 1, a, b + 1, a + 1); else g.i.push(a, b + 1, b, a, a + 1, b + 1); }
      c0 = c1;
    }
  }

  roads() {
    const { HW } = this, c = HW * 2 + MED, row = (x0, s) => [-HW, -HW + 0.5, -HW * 0.4, HW * 0.4, HW - 0.5, HW].map((x, i) => [x0 + x, 0, i === 0 || i === 5 ? 0.55 : 1]);
    this.pull('road', this.start, this.end, row(0), { across: true }); this.pull('road', this.start, this.end, row(c), { across: true });
    const a = HW, b = HW + MED, h = 0.3, kerb = (x, s) => [[x, 0, 0.5], [x + s * 0.015, h - 0.05, 0.9], [x + s * 0.06, h, 1], [x + s * 0.24, h, 1], [x + s * 0.25, h - 0.06, 0.6]];
    this.pull('kerb', this.start, this.end, kerb(a, 1), { flip: false }); this.pull('kerb', this.start, this.end, kerb(b, -1), { flip: true }); this.pull('bed', this.start, this.end, [[a + 0.24, h - 0.05, 0.6], [this.MX, h + 0.02, 1], [b - 0.24, h - 0.05, 0.6]], { tint: [0.56, 0.48, 0.38] });
  }
  leftSide() {
    const { L } = this, h = 0.2, e = L - 6.9, s0 = this.start, s1 = this.end, sea = Math.min(BEACH, s1);
    this.pull('kerb', s0, s1, [[L - 0.34, h, 1], [L - 0.06, h, 1], [L - 0.012, h - 0.05, 0.9], [L, 0, 0.5]]); this.pull('slabs', s0, s1, [[e, h, 0.5], [e + 0.5, h, 0.95], [L - 2.5, h, 1], [L - 0.34, h, 1]], { across: true });
    /* the long low wall everyone sits on */
    this.pull('plaster', s0, sea, [[e - 1.5, -4.5, 0.4], [e - 1.22, 0.3, 0.9], [e - 1.2, 0.62, 1], [e - 1.13, 0.72, 1], [e - 0.9, 0.76, 1], [e - 0.1, 0.76, 1], [e - 0.02, 0.72, 1], [e, 0.64, 0.95], [e, h, 0.5]], { smooth: false, tint: [1.35, 1.3, 1.22].map(x => x / 1.5) }); this.e = e;
    /* Girgaon Chowpatty: the wall ends and the sand begins */
    if (sea < s1) { this.pull('kerb', sea, s1, [[e - 0.3, 0.05, 0.6], [e - 0.28, 0.26, 1], [e - 0.02, 0.26, 1], [e, h, 0.6]]); this.pull('sand', sea - 14, s1, [[e - 75, -4.2, 1], [e - 52, -2.9, 1], [e - 34, -0.9, 1], [e - 20, -0.05, 1], [e - 8, 0.14, 1], [e - 0.3, 0.16, 0.8]], { smooth: true, across: true, step: 6 }); }
  }
  rightSide() { const { R } = this, h = 0.2; this.pull('kerb', this.start, this.end, [[R, 0, 0.5], [R + 0.012, h - 0.05, 0.9], [R + 0.06, h, 1], [R + 0.34, h, 1]]); this.pull('slabs', this.start, this.end, [[R + 0.34, h, 1], [R + 3, h, 1], [R + 5.4, h, 0.8]], { across: true }); this.pull('slabs', this.start, Math.min(BEACH - 20, this.end), [[R + 5.4, 0.1, 0.8], [R + 34, 0.1, 1]], { step: 10, across: true, tint: [0.66, 0.64, 0.6] }); this.pull('bed', this.start, Math.min(BEACH - 20, this.end), [[R + 34, 0.1, 1], [R + 420, 0.1, 1]], { step: 25, across: true, tint: [0.3, 0.36, 0.2] }); this.pull('bed', BEACH - 20, this.end, [[R + 5.4, 0.1, 0.8], [R + 60, 0.1, 1], [R + 420, 0.1, 1]], { step: 25, across: true, tint: [0.3, 0.36, 0.2] });
    const a = BEACH - 20, x = R + 5.5; if (a < this.end) { this.pull('plaster', a, this.end, [[x, 0.1, 0.5], [x, 0.55, 0.9], [x, 1.62, 1]], { tint: [0.92, 0.84, 0.7] }); this.pull('plaster', a, this.end, [[x - 0.05, 1.62, 0.7], [x - 0.05, 1.74, 1], [x + 0.27, 1.74, 1], [x + 0.27, 1.62, 0.7]], { tint: [1, 0.97, 0.9] }); } }
  water() {
    const n = 128, d = new Uint8Array(n * n * 4), w = []; const r = rng(5); for (let i = 0; i < 26; i++) { const k = 1 + Math.floor(r() * r() * 11), a = (r() - 0.5) * 2.4 + 0.5; w.push([Math.round(Math.cos(a) * k) || 1, Math.round(Math.sin(a) * k), r() * 6.3, 1 / Math.pow(k, 1.15)]); }
    const H = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let h = 0; for (const [a, b, c, m] of w) { const s = Math.sin((a * x + b * y) / n * 6.28318 + c); h += m * (1 - Math.abs(s)) * 1.4 + m * s * 0.3; } H[y * n + x] = h; }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = (a, b) => H[((y + b + n) % n) * n + (x + a + n) % n], i = (y * n + x) * 4; d[i] = Math.max(0, Math.min(255, 128 + (q(-1, 0) - q(1, 0)) * 150)); d[i + 1] = Math.max(0, Math.min(255, 128 + (q(0, -1) - q(0, 1)) * 150)); d[i + 2] = Math.max(0, Math.min(255, 128 + (q(0, 0) - 2.9) * 60)); d[i + 3] = 255; }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; this.keep(t);
    const g = new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2); g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(16).fill(255), 4, true)); const m = this.keep(mat(SEA, { tN: { value: t } })), q = new THREE.Mesh(g, m); q.position.y = -3.2; q.renderOrder = 10; q.frustumCulled = false; this.sea = q; this.keep(g); this.group.add(q); q.layers.enable(2);
  }

  bake() {
    const near = new Set(['road', 'slabs', 'plaster', 'bed', 'sand']); this.meshes = [];
    for (const [k, s] of this.sheets) { const key = k.split('|')[0], g = this.keep(s.build()), m = new THREE.Mesh(g, this.mats[key]); m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = key === 'plaster' || key === 'kerb'; m.userData.far = key === 'bush' ? 420 : 1500; if (near.has(key)) m.layers.enable(2); this.tris += s.i.length / 3; this.group.add(m); this.meshes.push(m); } this.sheets.clear();
  }
  /* Where something stands: s metres along, x across, turned with the road. */
  spot(s, x, y = 0, turn = 0, size = 1) { const q = this.track.at(s, {}), c = Math.cos(q.h), n = Math.sin(q.h); return new THREE.Matrix4().compose(new THREE.Vector3(q.x + c * x, q.y + y, q.z + n * x), new THREE.Quaternion().setFromAxisAngle(UP, -q.h + turn), new THREE.Vector3(size, size, size)); }
  halo(m, x, y, z, r, hue, k = 1) { const p = new THREE.Vector3(x, y, z).applyMatrix4(m); this.spots.push([p.x, p.y, p.z, r, ...hue, k]); }
  every(step, f, a = this.start, b = this.end) { for (let s = Math.ceil(a / step) * step, i = 0; s < b; s += step, i++) f(s, i); }

  /* Low bushes down the middle of the road: crossed pictures, a few triangles each. */
  green() {
    const r = rng(23), T = this.track, q = {}; for (let s = this.start + 2; s < this.end - 2; s += 0.62 + r() * 0.3) {
      const k = Math.abs((s + 13.5 + 13) % 27 - 13.5); if (k < 0.7 || Math.sin(s * 0.11) + Math.sin(s * 0.037 + 2) < -1.15) continue; const x = this.MX + (r() - 0.5) * 0.5, g = this.sheet('bush', s), h = 0.55 + r() * 0.42, w = 0.62 + r() * 0.35, u = r() < 0.5 ? 0 : 0.5, t = 0.72 + r() * 0.28, a0 = r() * 3.14; T.at(s, q); const cs = Math.cos(q.h), sn = Math.sin(q.h), X = q.x + cs * x, Y = q.y + 0.28, Z = q.z + sn * x; g.m ||= [];
      for (let i = 0; i < 3; i++) { const a = a0 + i * 1.047, dx = Math.cos(a) * w, dz = Math.sin(a) * w, b = g.c, f = r() < 0.5; for (const [e, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const l = Math.hypot(e * dx * 0.7, 0.55 + y * 0.5, e * dz * 0.7); g.v(X + e * dx, Y + y * h, Z + e * dz, e * dx * 0.7 / l, (0.55 + y * 0.5) / l, e * dz * 0.7 / l, u + 0.004 + (f ? 1 - e : 1 + e) / 2 * 0.492, 0.3387 + y * 0.3187, [t, t, t], 0.45 + y * 0.55); g.m.push(7, 0, 0, 0); } g.i.push(b, b + 1, b + 2, b, b + 2, b + 3); } }
  }
  /* Two or three versions of the same thing, drawn with the building material. */
  herd(name, to, o = {}) { const g = this.store.street[name], l = to.map((d, i) => ({ geo: g[Math.min(i, g.length - 1)], to: d, shadow: i === 0 || i === 1 && o.long, cut: o.cut })); if (o.mirror) l.push({ geo: g[g.length - 1], to: o.mirror, mirror: true }); return new Herd(this, o.mat || this.mats.house, l); }
  palms() {
    const r = rng(41), T = [0, 1, 2].map(i => [this.herd(`palm${i}`, [40, 130, 750], { long: true, mirror: 70 }), this.herd(`palm${i}leaf`, [40, 130, 750], { long: true, mirror: 70, mat: this.mats.leaf, cut: this.mats.cut })]), put = (s, x) => { const m = this.spot(s, x, 0.15, r() * 6.3, 0.86 + r() * 0.3); for (const h of T[(r() * 3) | 0]) h.add(m); };
    this.every(15.5, s => put(s + r() * 4, this.R + 3 + r() * 1.2)); this.every(31, s => put(s + 8 + r() * 8, this.L - 8.6 - r() * 9), BEACH + 10, this.end); for (const [a, b] of T) { if (a.at.length) { a.done(); b.done(); } }
    const q = [0, 1].map(i => [this.herd(`tree${i}`, [45, 150, 800], { long: true, mirror: 60 }), this.herd(`tree${i}leaf`, [45, 150, 800], { long: true, mirror: 60, mat: this.mats.leaf, cut: this.mats.cut })]), tree = (s, x) => { const m = this.spot(s, x, 0.1, r() * 6.3, 0.85 + r() * 0.35); for (const h of q[(r() * 2) | 0]) h.add(m); };
    this.every(9.5, s => { tree(s + r() * 3, this.R + 8.4 + r() * 2.5); if (r() < 0.6) tree(s + r() * 6, this.R + 17 + r() * 14); }, BEACH - 10, this.end); this.every(62, s => tree(s + r() * 20, this.R + 27 + r() * 6), this.start + 60, BEACH - 40); for (const [a, b] of q) if (a.at.length) { a.done(); b.done(); }
  }
  crowd() {
    const r = rng(19), names = ['stand', 'walk', 'kurta', 'run', 'sit', 'sitw'], H = Object.fromEntries(names.map(n => [n, this.herd(n, [38, 260])])), e = this.e, sea = Math.min(BEACH - 4, this.end), put = (n, s, x, y, t) => H[n].add(this.spot(s, x, y, t, 0.94 + r() * 0.12)), pick = (...a) => a[(r() * a.length) | 0];
    /* -90 degrees faces the road from the left pavement, +90 the sea */
    this.every(4.6, s => { if (r() > 0.7) return; const q = s + r() * 2; if (r() < 0.66) { if (q > sea) return; const road = r() < 0.45, x = road ? e - 0.02 : e - 1.12, t = (road ? -1.57 : 1.57) + (r() - 0.5) * 0.3; put(pick('sit', 'sitw'), q, x - (road ? 0.22 : -0.22), 0.76, t); if (r() < 0.55) put(pick('sit', 'sitw'), q + 0.56 + r() * 0.2, x - (road ? 0.22 : -0.22), 0.76, t + (r() - 0.5) * 0.3); } else { const n = pick('stand', 'walk', 'walk', 'kurta', 'run'), x = this.L - 1.6 - r() * 4.2, t = n === 'stand' ? r() * 6.3 : r() < 0.5 ? 0 : 3.14; put(n, q, x, 0.2, t); if (r() < 0.5) put(pick('kurta', 'walk'), q + r() * 0.3, x + 0.62, 0.2, t); } }, this.start + 120);
    this.every(8.5, s => { if (r() < 0.55) { const n = pick('stand', 'walk', 'kurta', 'walk'); put(n, s + r() * 5, this.R + 1.7 + r() * 3, 0.2, n === 'stand' ? r() * 6.3 : r() < 0.5 ? 0 : 3.14); } }, this.start + 120);
    this.every(3.2, s => { if (r() < 0.6) put(pick('stand', 'walk', 'kurta', 'stand'), s, this.e - 3 - r() * 24, 0.02, r() * 6.3); }, BEACH + 20, this.end - 120); for (const h of Object.values(H)) h.done();
  }
  /* The concrete tetrapods that break the waves below the wall. */
  rocks() { const r = rng(8), H = [0, 1, 2].map(i => this.herd(`tetra${i}`, [34, 190])), b = Math.min(BEACH - 16, this.end); for (const [step, x, y] of [[1.75, 2.9, -0.62], [1.9, 4.6, -1.2], [2.3, 6.5, -2.1]]) this.every(step, s => H[(r() * 3) | 0].add(this.spot(s + r() * 0.7, this.e - x - r() * 0.8, y - r() * 0.45, r() * 6.3, 0.95 + r() * 0.25)), this.start + 100, b); H.forEach(h => h.done()); }
  boats() {
    const r = rng(12), g = this.store.street; for (let i = 0; i < 11; i++) { const k = i % 3 === 1 ? 1 : 0, p = this.track.pos(200 + i * 285 + r() * 80, this.L - 62 - r() * 170), m = new THREE.Mesh(g[`boat${k}`][0], this.mats.house), o = r() * 9; m.position.set(p.x, -3.1, p.z); m.rotation.y = r() * 6.3; m.layers.enable(2); this.group.add(m); this.movers.push(t => { m.rotation.z = Math.sin(t * 0.9 + o) * 0.05; m.rotation.x = Math.sin(t * 0.7 + o * 2) * 0.03; m.position.y = -3.1 + Math.sin(t * 1.1 + o) * 0.12; }); if (!k) this.spots.push([p.x, 1.2, p.z, 1.1, 1, 0.72, 0.4, 0.8]); }
  }
  beach() {
    if (this.end < BEACH) return; const r = rng(31), S = [0, 1, 2].map(i => this.herd(`stall${i}`, [60, 420])), B = this.herd('balloons', [50, 300]); this.every(17, (s, i) => { const m = this.spot(s, this.e - 3.4 - r() * 5, 0.08, Math.PI + (r() - 0.5) * 0.3); S[i % 3].add(m); for (const z of [-0.8, 0.8]) this.halo(m, -0.55, 2.0, z, 0.55, [1, 0.72, 0.42]); if (r() < 0.6) B.add(this.spot(s + 7, this.e - 3 - r() * 9, 0.05, r() * 6.3)); }, BEACH + 30, this.end - 200); [...S, B].forEach(h => h.at.length && h.done());
  }
  /* Something built here once: a mesh of its own, standing at s, x. */
  plant(kit, m, near = true) { const o = new THREE.Mesh(this.keep(kit.build()), this.mats.house); o.applyMatrix4(m); o.castShadow = o.receiveShadow = true; if (near) o.layers.enable(2); this.group.add(o); this.tris += kit.i.length / 3; return o; }
  /* Overhead signs at the start, the finish and before each place, and two big hoardings. */
  boards() {
    const { HW, MX } = this, steel = [0.16, 0.17, 0.18], gantry = (s, c, w, h) => { const k = new Kit(), a = -HW - 1.1, b = MX, y = 6.1; k.kind = 5; for (const x of [a, b]) { k.pipe([[x, 0, 0], [x, 3, 0], [x, y + 1.25, 0]], 0.13, steel, 8); k.box(x - 0.28, x + 0.28, 0.1, 0.34, -0.28, 0.28, steel); } for (const q of [y, y + 1.1]) for (const z of [-0.28, 0.28]) k.pipe([[a, q, z], [(a + b) / 2, q, z], [b, q, z]], 0.05, steel, 5, false); const n = 11; for (let i = 0; i < n; i++) { const x0 = a + (b - a) * i / n, x1 = a + (b - a) * (i + 1) / n; for (const z of [-0.28, 0.28]) k.pipe([[x0, i % 2 ? y : y + 1.1, z], [x1, i % 2 ? y + 1.1 : y, z]], 0.028, steel, 4, false); k.pipe([[x0, y + 1.1, -0.28], [x1, y + 1.1, 0.28]], 0.024, steel, 4, false); }
      const m = (a + b) / 2, [u0, v0, u1, v1] = c; k.kind = 2; k.box(m - w / 2 - 0.05, m + w / 2 + 0.05, y - 0.2, y - 0.1 + h, 0.34, 0.4, [0.2, 0.2, 0.2]); k.kind = 12; k.quad([m - w / 2, y - 0.15, 0.41], [m + w / 2, y - 0.15, 0.41], [m + w / 2, y - 0.15 + h, 0.41], [m - w / 2, y - 0.15 + h, 0.41], [1, 1, 1], 1, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); this.plant(k, this.spot(s, 0)); };
    const cell = (i, n = 2, h = 128, y = 0) => { const a = i % n / n, t = 1 - (y + ((i / n) | 0) * h) / 1024; return [a, t - h / 1024, a + 1 / n, t]; }; this.route.places.forEach(([s], i) => { if (s > 200) gantry(s - 30, cell(i), 6.4, 1.6); }); gantry(6, cell(6), 7.2, 1.8); gantry(this.track.len, cell(7), 7.2, 1.8);
    [420, 1500].forEach((s, i) => { const k = new Kit(), [u0, v0, u1, v1] = cell(i, 2, 256, 512), x0 = -5.6, x1 = 2.9; k.kind = 5; k.pipe([[0, 0, 0], [0, 4, 0], [0, 7.6, 0]], [0.36, 0.34, 0.3], steel, 10, false); for (const y of [7.4, 9.4, 11.4]) k.box(x0 + 0.2, x1 - 0.2, y, y + 0.14, -0.34, -0.1, steel); k.kind = 2; k.box(x0 - 0.12, x1 + 0.12, 7.2, 11.72, -0.1, 0.06, [0.05, 0.05, 0.055], { bottom: true }); k.kind = 12; k.quad([x0, 7.34, 0.07], [x1, 7.34, 0.07], [x1, 11.58, 0.07], [x0, 11.58, 0.07], [1, 1, 1], 1, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); k.kind = 5; for (const x of [-4.5, -2.2, 0.1, 2.2]) { k.pipe([[x, 7.2, 0], [x, 7.0, 0.9], [x, 7.12, 1.3]], 0.03, steel, 4, false); k.kind = 4; k.box(x - 0.2, x + 0.2, 7.1, 7.2, 1.2, 1.4, [1, 0.9, 0.75]); k.kind = 5; } this.plant(k, this.spot(s, this.R + 3.6, 0.1, 0.12)); });
  }
  /* Floodlight masts of the cricket ground behind Churchgate. */
  stadium() { for (const s of [1080, 1190]) for (const x of [64, 128]) { const k = new Kit(), c = [0.55, 0.56, 0.58]; k.kind = 5; for (const a of [-1.3, 1.3]) for (const b of [-1.3, 1.3]) k.pipe([[a * 1.5, 0, b * 1.5], [a, 24, b], [a * 0.7, 46, b * 0.7]], 0.17, c, 5, false); for (let y = 3; y < 45; y += 4.2) { const q = 1.95 - y * 0.022; for (const [a, b, d, e] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) k.pipe([[a * q, y, b * q], [d * q * 0.95, y + 4, e * q * 0.95]], 0.07, c, 3, false); } k.box(-0.5, 0.5, 45, 53, -5.5, 5.5, [0.25, 0.25, 0.27], { bottom: true }); k.kind = 4; for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) k.quad([-0.55, 45.5 + i * 1.25, -5 + j * 1.3], [-0.55, 45.5 + i * 1.25, -4.1 + j * 1.3], [-0.55, 46.4 + i * 1.25, -4.1 + j * 1.3], [-0.55, 46.4 + i * 1.25, -5 + j * 1.3], [0.9, 0.95, 1]); const m = this.spot(s, this.R + x); this.plant(k, m, false); this.halo(m, -1, 49, 0, 9, [0.85, 0.92, 1], 1.6); } }

  streetLamps() {
    const dark = [0.055, 0.058, 0.062], make = (two, lite) => { const k = new Kit(), n = lite ? 4 : 8; k.kind = 5; k.pipe([[0, 0, 0], [0, 0.55, 0], [0, 0.6, 0], [0, 8.2, 0]], [0.15, 0.14, 0.095, 0.055], dark, n, false); for (const d of two ? [1, -1] : [1]) { k.pipe(Array.from({ length: lite ? 3 : 6 }, (_, i, m = lite ? 2 : 5) => [d * 2.0 * Math.sin(i / m * 1.45), 8.2 + 0.85 * (1 - Math.cos(i / m * 1.5)) * 1.05, 0]), 0.045, dark, lite ? 4 : 6); k.box(...(d > 0 ? [1.9, 2.75] : [-2.75, -1.9]), 8.98, 9.1, -0.15, 0.15, dark, { ao: [1, 1] }); k.kind = 4; const a = d > 0 ? 1.95 : -2.7; k.quad([a, 8.97, -0.12], [a + 0.75, 8.97, -0.12], [a + 0.75, 8.97, 0.12], [a, 8.97, 0.12], [1, 0.62, 0.28]); k.kind = 5; } return this.keep(k.build()); };
    const one = [make(false), make(false, true)], two = [make(true), make(true, true)], herd = g => new Herd(this, this.mats.house, [{ geo: g[0], to: 110, shadow: true }, { geo: g[1], to: 700 }, { geo: g[1], to: 60, mirror: true }]), A = herd(one), B = herd(two), amber = [1, 0.66, 0.34], put = (h, s, x, y, turn, n) => { const m = this.spot(s, x, y, turn); h.add(m); for (const d of n) this.halo(m, d * 2.3, 8.95, 0, 1.5, amber); };
    this.every(27, s => { put(A, s, this.L - 0.7, 0.2, 0, [1]); put(B, s + 13, this.MX, 0.32, 0, [1, -1]); put(A, s, this.R + 0.8, 0.2, Math.PI, [1]); }); A.done(); B.done();
  }
  houses() {
    const { city } = this.store, r = this.r, names = Object.keys(city), set = names.map(n => new Herd(this, this.mats.house, n[0] === 'd' ? [{ geo: city[n][0], to: 170, shadow: true }, { geo: city[n][1], to: 1300 }, { geo: city[n][1], to: 110, mirror: true }] : [{ geo: city[n][0], to: 1500, shadow: true }, { geo: city[n][1], to: 150, mirror: true }])), deco = names.map((n, i) => i).filter(i => names[i][0] === 'd'), tall = names.map((n, i) => i).filter(i => names[i][0] === 't'); let last = [-1, -1, -1];
    for (let s = this.start + 20; s < 2540;) { let k; do k = deco[(r() * deco.length) | 0]; while (last.includes(k)); last = [last[1], last[2], k]; const d = city[names[k]][0].userData.size[2]; set[k].add(this.spot(s + d / 2, this.R + 7.4)); s += d + 2.2 + r() * 2.4; }
    for (let s = this.start + 10; s < this.end;) { const k = tall[(r() * tall.length) | 0], d = city[names[k]][0].userData.size[2]; set[k].add(this.spot(s + d / 2, this.R + 46 + r() * 30, 0, 0)); s += d + 10 + r() * 24; } set.forEach(h => h.at.length && h.done());
  }
  /* Across the water: Malabar Hill ahead, Nariman Point behind, and lamps along the shore. */
  skyline() {
    const r = rng(91), tower = (k, x, y, z, w, d, h, a) => { k.kind = 3; k.id = [0, 1, 2, 0][(r() * 4) | 0]; const g = new Kit(); g.kind = 3; g.id = k.id; const t = 0.55 + r() * 0.4; g.box(-w / 2, w / 2, 0, h, -d / 2, d / 2, [t, t * (0.92 + r() * 0.08), t * (0.84 + r() * 0.12)], { uv: 1, ao: [0.9, 1] }); if (r() < 0.5) { g.kind = 2; g.box(-w / 5, w / 5, h, h + 3 + r() * 7, -d / 5, d / 5, [0.3, 0.29, 0.27]); } const c = Math.cos(a), s = Math.sin(a), b = k.c; for (let i = 0; i < g.c; i++) { const px = g.p[i * 3], pz = g.p[i * 3 + 2], nx = g.n[i * 4], nz = g.n[i * 4 + 2]; k.p.push(x + px * c + pz * s, y + g.p[i * 3 + 1], z - px * s + pz * c); k.n.push(nx * c + nz * s, g.n[i * 4 + 1], -nx * s + nz * c, 0); } k.u.push(...g.u); k.t.push(...g.t); k.m.push(...g.m); k.i.push(...g.i.map(i => i + b)); k.c += g.c; };
    const E = this.track.pos(this.end, this.L - 40), place = (pts, count, low, high, hill) => { const k = new Kit(), C = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1]))), q = new THREE.Vector3(); k.kind = 2; const N = 48, tr = [0.045, 0.06, 0.03]; let old = null; for (let i = 0; i <= N; i++) { const u = i / N, p = C.getPointAt(u), t = C.getTangentAt(u), nx = -t.z, nz = t.x, e = Math.sin(Math.PI * Math.min(1, u * 1.15)) * hill * (0.85 + 0.25 * Math.sin(u * 17)), row = [[p.x - nx * 6, -4, p.z - nz * 6], [p.x, 2, p.z], [p.x + nx * 60, 2 + e * 0.55, p.z + nz * 60], [p.x + nx * 170, 2 + e, p.z + nz * 170], [p.x + nx * 420, 2 + e * 0.9, p.z + nz * 420]].map((v, j) => k.v(v, [nx * -0.3, 0.9, nz * -0.3], j, u, j < 2 ? [0.12, 0.10, 0.08] : tr)); if (old) for (let j = 0; j < 4; j++) k.i.push(old[j], row[j], row[j + 1], old[j], row[j + 1], old[j + 1], old[j], row[j + 1], row[j], old[j], old[j + 1], row[j + 1]); old = row; }
      for (let i = 0; i < count; i++) { const u = r(), p = C.getPointAt(u, q), t = C.getTangentAt(u), b = 20 + r() * r() * 330, e = Math.sin(Math.PI * Math.min(1, u * 1.15)) * hill * Math.min(1, b / 150); tower(k, p.x - t.z * b, e * 0.85, p.z + t.x * b, 18 + r() * 16, 16 + r() * 14, low + Math.pow(r(), 2.2) * (high - low), Math.atan2(t.x, t.z) + (r() - 0.5) * 0.5); }
      for (let i = 0; i < 110; i++) { const p = C.getPointAt(i / 110); this.spots.push([p.x, 7, p.z, 1.4, 1, 0.66, 0.34, 1]); } const m = new THREE.Mesh(this.keep(k.build()), this.mats.house); m.layers.enable(2); m.frustumCulled = false; this.group.add(m); this.tris += k.i.length / 3; };
    place([[E.x + 60, E.z - 20], [E.x - 160, E.z + 190], [E.x - 300, E.z + 620], [E.x - 330, E.z + 1050], [E.x - 250, E.z + 1400]], 130, 24, 150, 42);
    const S = this.track.pos(this.start, this.L - 10); place([[S.x - 20, S.z + 420], [S.x + 20, S.z + 240], [S.x + 10, S.z + 60], [S.x + 4, S.z - 2]].map(p => [p[0], p[1]]), 46, 40, 130, 0);
  }
  halos() {
    if (!this.store.set.lit) return; const n = this.spots.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4); this.spots.forEach((q, i) => { a.set(q.slice(0, 4), i * 4); b.set(q.slice(4, 8), i * 4); }); const g = this.keep(new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('spot', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('hue', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n; const m = new THREE.Mesh(g, this.mats.halo); m.frustumCulled = false; m.renderOrder = 30; m.layers.enable(2); this.group.add(m);
  }

  /* Keep the sun's shadow picture over the stretch ahead, moving in whole steps so edges do not crawl. */
  light(at, ahead) {
    const s = this.sun, d = this.sky.dir, far = this.low ? 34 : 22, f = (this.fx ||= new THREE.Vector3()).crossVectors(d, UP).normalize(), u = (this.fy ||= new THREE.Vector3()).crossVectors(f, d), px = 124 / 2048, t = (this.ft ||= new THREE.Vector3()).set(at.x + ahead.x * far, at.y, at.z + ahead.z * far);
    const a = Math.round(t.dot(f) / px) * px, b = Math.round(t.dot(u) / px) * px, c = t.dot(d); t.set(0, 0, 0).addScaledVector(f, a).addScaledVector(u, b).addScaledVector(d, c); s.target.position.copy(t); s.position.copy(t).addScaledVector(d, 220);
  }
  update(cam, t, dt, ps) { G.uT.value = t; if (this.sea) { this.sea.position.x = Math.round(cam.position.x / 50) * 50; this.sea.position.z = Math.round(cam.position.z / 50) * 50; } for (const m of this.meshes) { const c = m.geometry.boundingSphere; m.visible = c.center.distanceTo(cam.position) - c.radius < m.userData.far; } for (const f of this.movers) f(t, dt, ps, cam); const d = cam.getWorldDirection(this.fwd ||= new THREE.Vector3()), l = Math.hypot(d.x, d.z) || 1; d.x /= l; d.z /= l; const wide = 1.12 / cam.projectionMatrix.elements[0]; for (const h of this.herds) h.settle(cam.position, d, wide, this.rank ?? 2); }
  dispose() { for (const o of this.own) o.dispose?.(); this.sky.dome.removeFromParent(); this.group.removeFromParent(); }
}
const UP = new THREE.Vector3(0, 1, 0);

/* Every sign on this road in one picture: places, start and finish, two hoardings, the coin's face and the barricade's stripes. */
export function prints(route) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), say = (t, X, Y, w, size, hue, f = 'Teko') => { x.font = `700 ${size}px ${f}, sans-serif`; x.fillStyle = hue; x.fillText(t, X, Y, w); }, box = (i, h = 128, y = 0) => [i % 2 * 512, y + (i >> 1) * h]; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#111'; x.fillRect(0, 0, 1024, 1024);
  route.places.forEach(([, en, mr], i) => { const [X, Y] = box(i); x.fillStyle = '#e9eee9'; x.fillRect(X, Y, 512, 128); x.fillStyle = '#0c5a34'; x.fillRect(X + 7, Y + 7, 498, 114); say(mr, X + 232, Y + 38, 420, 42, '#f2f4ee', 'Mukta'); say(en, X + 232, Y + 88, 420, 62, '#f2f4ee'); x.fillStyle = '#f2f4ee'; x.beginPath(); x.moveTo(X + 462, Y + 26); x.lineTo(X + 490, Y + 62); x.lineTo(X + 471, Y + 62); x.lineTo(X + 471, Y + 104); x.lineTo(X + 453, Y + 104); x.lineTo(X + 453, Y + 62); x.lineTo(X + 434, Y + 62); x.fill(); });
  const chk = (X, Y, n) => { for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#f4f2ec' : '#0e0e10'; x.fillRect(X + i * 16, Y + j * 16, 16, 16); } }; { const [X, Y] = box(6); x.fillStyle = '#0e0e10'; x.fillRect(X, Y, 512, 128); x.fillStyle = '#f6b90f'; x.fillRect(X, Y, 512, 6); x.fillRect(X, Y + 122, 512, 6); say(route.name.toUpperCase(), X + 256, Y + 54, 470, 84, '#f6b90f'); say(route.local, X + 256, Y + 100, 470, 32, '#f4f2ec', 'Mukta'); } { const [X, Y] = box(7); x.fillStyle = '#0e0e10'; x.fillRect(X, Y, 512, 128); chk(X, Y, 5); chk(X + 432, Y, 5); say('FINISH', X + 256, Y + 72, 330, 118, '#f4f2ec'); }
  const A = [['#0d3b66', '#faf0ca', 'Chhatri House', 'Umbrellas. June to September.', '#f4a300'], ['#8c1c13', '#fff3e0', 'Masala & Sons', 'Since your nani was young', '#f6b90f']]; A.forEach(([bg, fg, a, b, k], i) => { const X = i * 512, Y = 512; const g = x.createLinearGradient(X, Y, X + 512, Y + 256); g.addColorStop(0, bg); g.addColorStop(1, '#101014'); x.fillStyle = g; x.fillRect(X, Y, 512, 256); x.fillStyle = k; x.beginPath(); if (i) { x.arc(X + 412, Y + 128, 74, 0, 6.3); x.fill(); x.fillStyle = bg; x.beginPath(); x.arc(X + 412, Y + 128, 56, 0, 6.3); x.fill(); x.fillStyle = '#e07a1f'; x.beginPath(); x.arc(X + 412, Y + 128, 46, 0, 6.3); x.fill(); } else { x.arc(X + 410, Y + 130, 84, Math.PI, 0); x.fill(); x.fillStyle = fg; x.fillRect(X + 406, Y + 130, 8, 74); x.fillStyle = bg; for (const q of [-56, 0, 56]) { x.beginPath(); x.arc(X + 410 + q, Y + 132, 28, Math.PI, 0); x.fill(); } } say(a, X + 168, Y + 104, 300, 92, fg); say(b, X + 168, Y + 172, 300, 28, fg, 'Mukta'); });
  /* coin face at the bottom left: bright metal, darker round the symbol */
  x.fillStyle = '#fff'; x.fillRect(0, 768, 256, 256); x.strokeStyle = '#555'; x.lineWidth = 13; x.beginPath(); x.arc(128, 896, 101, 0, 6.3); x.stroke(); say('₹', 128, 905, 200, 176, '#555', 'Mukta'); for (let i = -2; i < 12; i++) { x.fillStyle = i % 2 ? '#f2f0ea' : '#c31a1d'; x.beginPath(); x.moveTo(256 + i * 48, 768); x.lineTo(304 + i * 48, 768); x.lineTo(256 + i * 48, 832); x.lineTo(208 + i * 48, 832); x.fill(); } x.fillStyle = '#f6b90f'; x.fillRect(256, 832, 768, 192); say('GO SLOW', 512, 890, 440, 90, '#141416'); say('हळू चालवा', 512, 972, 440, 64, '#141416', 'Mukta'); x.fillStyle = '#fff'; x.fillRect(0, 768, 24, 24);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}

/* Things on the road, in the same light as everything else. */
export function realItems(world) {
  const M = world.mats.house, out = {}, one = (k, n) => { const m = new THREE.Mesh(world.keep(k.build()), M); m.castShadow = true; out[n] = m; };
  { const k = new Kit(), n = 28, w = [1, 0.72, 0.25]; k.kind = 13; const P = [[0, 0.036], [0.225, 0.036], [0.245, 0.048], [0.275, 0.048], [0.29, 0.032]]; for (const f of [1, -1]) for (let i = 0; i < n; i++) { const a = i / n * 6.28318, b = (i + 1) / n * 6.28318; for (let j = 0; j < 4; j++) { const q = (t, [r, z]) => [Math.cos(t) * r * f, Math.sin(t) * r, z * f], uv = (t, [r]) => [0.125 + Math.cos(t) * r * 0.4, 0.125 + Math.sin(t) * r * 0.4]; k.quad(q(a, P[j]), q(a, P[j + 1]), q(b, P[j + 1]), q(b, P[j]), w, 1, [uv(a, P[j]), uv(a, P[j + 1]), uv(b, P[j + 1]), uv(b, P[j])]); } } for (let i = 0; i < n; i++) { const a = i / n * 6.28318, b = (i + 1) / n * 6.28318, r = 0.29, d = 0.01; k.quad([Math.cos(a) * r, Math.sin(a) * r, 0.032], [Math.cos(a) * r, Math.sin(a) * r, -0.032], [Math.cos(b) * r, Math.sin(b) * r, -0.032], [Math.cos(b) * r, Math.sin(b) * r, 0.032], w, 1, [[d, 0.24], [d, 0.24], [d, 0.24], [d, 0.24]]); } one(k, 'coin'); }
  { const m = new THREE.Mesh(world.store.street.vada[0], M); m.castShadow = true; out.vada = m; }
  { const k = new Kit(), y = [0.55, 0.36, 0.02]; k.kind = 2; for (const x of [-0.72, 0.72]) for (const z of [0.3, -0.3]) k.pipe([[x, 0.02, z], [x, 0.62, z * 0.35], [x, 1.18, 0]], 0.024, y, 6); for (const h of [0.34, 0.74, 1.16]) k.pipe([[-0.74, h, 0.02], [0, h, 0.02], [0.74, h, 0.02]], 0.022, y, 6); for (const f of [1, -1]) { k.kind = 12; const z = 0.06 * f; k.quad([-0.7 * f, 0.76, z], [0.7 * f, 0.76, z], [0.7 * f, 1.14, z], [-0.7 * f, 1.14, z], [1, 1, 1], 1, [[0.29, 0.01], [0.71, 0.01], [0.71, 0.18], [0.29, 0.18]]); k.quad([-0.7 * f, 0.38, z], [0.7 * f, 0.38, z], [0.7 * f, 0.62, z], [-0.7 * f, 0.62, z], [1, 1, 1], 1, [[0.3, 0.1885], [0.68, 0.1885], [0.68, 0.249], [0.3, 0.249]]); k.kind = 2; } k.kind = 4; k.pipe([[0, 1.18, 0], [0, 1.25, 0], [0, 1.33, 0], [0, 1.36, 0]], [0.06, 0.075, 0.06, 0.02], [1, 0.34, 0.03], 8); k.kind = 2; for (const [x, z] of [[-0.1, 5], [0.1, 9]]) { k.box(x - 0.2, x + 0.2, 0, 0.05, z - 0.2, z + 0.2, [0.03, 0.03, 0.03]); for (const [a, b, r0, r1, c] of [[0.05, 0.24, 0.15, 0.115, [0.85, 0.13, 0.015]], [0.24, 0.36, 0.115, 0.093, [0.8, 0.8, 0.78]], [0.36, 0.48, 0.093, 0.07, [0.85, 0.13, 0.015]], [0.48, 0.56, 0.07, 0.056, [0.8, 0.8, 0.78]], [0.56, 0.7, 0.056, 0.03, [0.85, 0.13, 0.015]]]) k.pipe([[x, a, z], [x, b, z]], [r0, r1], c, 12, a > 0.5); } one(k, 'barricade'); }
  /* A broken patch: crumbled lip, dark drop, mud, and a puddle that holds the sky. No two edges run alike. */
  { const k = new Kit(), n = 48, r = rng(5), chip = Array.from({ length: 6 }, () => Array.from({ length: n }, () => r() - 0.5)), ring = [[1.2, 0.003, [0.062, 0.06, 0.058], 1, 0, 0.16], [1.0, 0.016, [0.085, 0.08, 0.075], 1, 0, 0.09], [0.9, 0.008, [0.022, 0.019, 0.017], 0.4, 0, 0.05], [0.72, 0.009, [0.055, 0.044, 0.033], 0.7, 0, 0.1], [0.6, 0.011, [0.05, 0.04, 0.03], 1, 14, 0.02], [0, 0.011, [0.05, 0.04, 0.03], 1, 14, 0]];
    for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) { const [, , ca, oa] = ring[j], [, , cb, ob, kd] = ring[j + 1], p = (q, h) => { const [l, y, , , , w] = ring[h], t = q / n * 6.28318, m = l * (0.92 + 0.11 * Math.sin(2 * t + 1) + 0.07 * Math.sin(3 * t + 2.2 + h * 0.2) + 0.035 * Math.sin(5 * t + 0.4 + h * 0.5) + w * chip[h][q % n]); return [Math.cos(t) * m, y, Math.sin(t) * m * 1.25]; }; k.kind = kd; const P = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)], O = [oa, ob, ob, oa], ix = P.map((q, h) => k.v(q, [0, 1, 0], q[0] / 2 + 2, q[2] / 2 + 2, h === 0 || h === 3 ? ca : cb, O[h])); k.i.push(ix[0], ix[1], ix[2], ix[0], ix[2], ix[3]); } one(k, 'pothole'); out.pothole.castShadow = false; }
  return out;
}
