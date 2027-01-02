/* Smoke, dust, sparks, coin glints and finish-line confetti for the realistic look.
   The game throws the same bits in both looks; here each kind moves and is drawn in its own way.
   Also the light that vehicles throw on the road at night. */
import * as THREE from '../vendor/three.js';
import { G, LIB } from './realgl.js';
/* Where a bit covers the picture it also clears the "this is scenery" mark, so the camera's blur leaves it sharp. */

const SPARK = 0, SMOKE = 1, GLINT = 2, PAPER = 3, MOST = 90;
/* The game tells them apart by colour. */
const KIND = { '#5a5a60': SMOKE, '#a9a9b0': SMOKE, '#8a6444': SMOKE, '#a08c70': SMOKE, '#a9b9c2': SMOKE, '#ffd23e': GLINT, '#ffb03a': GLINT, '#f7f5ef': GLINT, '#ff9a14': PAPER, '#ffcf2a': PAPER, '#ff7a1a': PAPER };

const VERT = `
attribute vec4 at, go, hue; attribute float seed; varying vec2 q; varying vec4 vHue; varying float vKind, vSeed, vNear; varying vec3 vP; uniform float uT;
mat2 turn(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
void main(){
  float age = 1. - hue.w, k = go.w; vec2 c = position.xy; q = c * 2.; vHue = hue; vKind = k; vSeed = seed; vec4 m = viewMatrix * vec4(at.xyz, 1.); vNear = -m.z;
  if (k < .5) { vec2 d = (viewMatrix * vec4(go.xyz, 0.)).xy; float l = length(d); d = l > 1e-3 ? d / l : vec2(0., 1.); m.xy += d * c.y * (at.w * .5 + min(l * .03, .6)) + vec2(-d.y, d.x) * c.x * max(at.w * .22, vNear * .0026); }
  else if (k < 1.5) m.xy += turn(seed * 6.28 + age * (seed - .5) * 2.5) * c * at.w * (1.2 + 5. * sqrt(age));
  else if (k < 2.5) m.xy += turn(seed * 3.) * c * max(at.w * 2.4, vNear * .006) * (1. - age * age);
  else { float t = uT * (5. + seed * 7.) + seed * 40.; vec3 e = vec3(c.x * cos(t), c.y * 1.5, c.x * sin(t)) * at.w * .7; e.xy = turn(seed * 6.28 + uT * (seed - .5) * 8.) * e.xy; m.xyz += e; }
  vP = (vec4(m.xyz - viewMatrix[3].xyz, 0.) * viewMatrix).xyz; gl_Position = projectionMatrix * m; }`;
const FRAG = `${LIB} uniform float uRoad; varying vec2 q; varying vec4 vHue; varying float vKind, vSeed, vNear; varying vec3 vP;
float soft(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
void main(){
  float life = vHue.w, r = length(q);
  if (vKind < .5) { float a = smoothstep(0., .7, 1. - abs(q.x)) * smoothstep(0., .5, 1. - abs(q.y)); a *= smoothstep(0., .25, life); gl_FragColor = vec4(mix(vec3(5., 1.1, .15), vHue.rgb * 16., life * life) * a, a); return; }
  if (vKind > 2.5) { float turn = abs(dot(normalize(cross(dFdx(vP), dFdy(vP))), uSun)); gl_FragColor = vec4(vHue.rgb * (skyLight(vec3(0., 1., 0.)) * .8 + uSunC * turn) * smoothstep(0., .1, life), 1.); return; }
  if (vKind > 1.5) { float a = max(0., 1. - r), ray = max(0., 1. - abs(q.x) * 9.) * max(0., 1. - abs(q.y)) + max(0., 1. - abs(q.y) * 9.) * max(0., 1. - abs(q.x)); a = (a * a * a * 1.2 + ray * .8) * smoothstep(0., .4, life); gl_FragColor = vec4(vHue.rgb * 3. * a, min(1., a)); return; }
  float n = soft(q * 1.9 + vSeed * 31.) * .62 + soft(q * 4.3 - vSeed * 17.) * .38, a = smoothstep(1., .1, r + (n - .5) * 1.1) * (.34 + .6 * n); a *= life * sqrt(life) * smoothstep(0., .08, 1. - life) * smoothstep(.5, 2.2, vNear) * smoothstep(-.02, .4, vP.y - uRoad);
  if (a < .004) discard; vec3 w = normalize((vec4(q + (n - .5) * .9, sqrt(max(.05, 1. - r * r)), 0.) * viewMatrix).xyz); float front = max(dot(w, uSun), 0.), through = pow(max(dot(normalize(vP - cameraPosition), uSun), 0.), 6.);
  gl_FragColor = vec4(haze(vHue.rgb * (skyLight(w) + uSunC * (front * .7 + .16 + through * .5)), vP) * a, a); }`;

export class Bits {
  constructor() {
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = {}; for (const [k, n] of [['at', 4], ['go', 4], ['hue', 4], ['seed', 1]]) { const a = this.a[k] = new THREE.InstancedBufferAttribute(new Float32Array(MOST * n), n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
    this.u = { ...G, uRoad: { value: 0 } }; this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; this.c = new THREE.Color();
  }
  /* A bit has just been thrown: say what it is, and let smoke hang in the air. */
  born(b, colour) {
    const k = b.kind = KIND[colour] ?? SPARK, c = this.c.set(colour), r = Math.random; b.seed = r(); b.hue = [c.r, c.g, c.b];
    if (k === SMOKE) { b.l = 0.8 + r() * 0.8; b.v.multiplyScalar(0.55); b.v.y = 0.35 + r() * 0.8; b.s *= 1.15; } else if (k === PAPER) b.l = 1.2 + r() * 1.3; else if (k === SPARK) b.l *= 1.25; b.full = b.l;
  }
  /* The game has already moved every bit and pulled it down. Smoke floats, paper flutters, sparks bounce. move: the camera car's own speed. */
  step(bits, dt, road, move) {
    this.u.uRoad.value = road; const { at, go, hue, seed } = this.a; let n = 0;
    for (const b of bits) {
      if (b.l <= 0 || !b.hue) continue; const v = b.v, k = b.kind;
      if (k === SMOKE) { v.y += 11 * dt; v.multiplyScalar(Math.exp(-2.2 * dt)); } else if (k === PAPER) { v.y += 7.5 * dt; v.multiplyScalar(Math.exp(-1.6 * dt)); } else if (b.p.y < road + 0.03) { b.p.y = road + 0.03; v.y = Math.abs(v.y) * 0.4; v.x *= 0.8; v.z *= 0.8; }
      if (k === PAPER && b.p.y < road + 0.02) { b.p.y = road + 0.02; v.set(0, 0, 0); }
      at.setXYZW(n, b.p.x, b.p.y, b.p.z, b.s); go.setXYZW(n, v.x - move.x, v.y - move.y, v.z - move.z, k); hue.setXYZW(n, ...b.hue, Math.min(1, b.l / b.full)); seed.setX(n, b.seed); n++;
    }
    this.geo.instanceCount = n; this.mesh.visible = n > 0; if (n) for (const a of Object.values(this.a)) a.needsUpdate = true;
  }
}

/* After dark every vehicle lights the road: white ahead, a little red behind. On a wet road its lamps are mirrored as long streaks. */
const MANY = 200, GLARE_V = `attribute vec4 at, way, hue; uniform vec4 uFog; varying vec2 q; varying vec4 c; void main(){
  q = position.xy * 2.; float l = length(cameraPosition - at.xyz); c = vec4(hue.rgb * mix(1., .15, 1. - exp(-pow(l * uFog.x, 1.35))), hue.a); vec3 p;
  if (hue.a < .5) { vec3 f = vec3(way.x, 0., way.y); p = at.xyz + f * q.y * at.w + vec3(-f.z, 0., f.x) * q.x * way.z; }
  else { /* a mirrored lamp lies as deep under the road as the lamp stands above it, and shows where the line to it meets the road */
    vec3 m = vec3(at.x, 2. * at.w - at.y, at.z), to = cameraPosition - m; vec2 s = normalize(vec2(-to.z, to.x)); m.xz += s * q.x * (way.x + l * .0016); m.y = min(m.y + q.y * way.y * (1. + l * .035), at.w - .02); p = mix(cameraPosition, m, (cameraPosition.y - at.w) / max(cameraPosition.y - m.y, .01)); }
  gl_Position = projectionMatrix * (viewMatrix * vec4(p, 1.)); gl_Position.z -= .0005 * gl_Position.w; }`;
const GLARE = `varying vec2 q; varying vec4 c; void main(){ float a; if (c.a < .5) { float y = q.y * .5 + .5, x = q.x / mix(.30, 1., y); a = exp(-x * x * 2.6) * smoothstep(0., .10, y) * pow(1. - y, 1.5) * smoothstep(1., .8, abs(q.x)); } else { float y = 1. - q.y * q.y; a = exp(-q.x * q.x * 5.) * y * y; } gl_FragColor = vec4(c.rgb * a, 0.); }`;
export class Glare {
  constructor() {
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = ['at', 'way', 'hue'].map(k => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; });
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uFog: G.uFog }, vertexShader: GLARE_V, fragmentShader: GLARE, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.f = new THREE.Vector3(); this.n = 0;
  }
  one(at, way, hue) { if (this.n >= MANY) return; const i = this.n++; this.a[0].setXYZW(i, ...at); this.a[1].setXYZW(i, ...way); this.a[2].setXYZW(i, ...hue); }
  /* L: where the lamps are. k: how dark it is. wet: how much the road mirrors. mine: the player's own beam is real light already. */
  car(o, L, eye, k, wet, mine) {
    const p = o.position, d = Math.hypot(p.x - eye.x, p.z - eye.z); if (d > 340) return; const f = this.f.set(0, 0, -1).applyQuaternion(o.quaternion), l = Math.hypot(f.x, f.z) || 1, x = f.x / l, z = f.z / l, y = p.y + 0.05, seen = (eye.x - p.x) * x + (eye.z - p.z) * z > 0, brake = Math.min(1, o.userData.brake?.value ?? o.userData.brake ?? 0);
    if (!mine) { const a = 9 - L.nose, b = 0.055 * k; this.one([p.x + x * a, y, p.z + z * a, 9], [x, z, 3.4 + L.wide, 0], [b, b * 0.93, b * 0.8, 0]); } { const a = L.end + 1.9, b = (0.014 + 0.05 * brake) * k; this.one([p.x - x * a, y, p.z - z * a, 1.9], [-x, -z, L.wide + 1.1, 0], [b, b * 0.06, b * 0.03, 0]); }
    if (wet > 0) { const [a, h, c] = seen ? L.front : L.back, e = wet * k, u = -c; for (const s of a > 0.12 ? [-1, 1] : [0]) { const X = p.x + x * u - z * a * s, Z = p.z + z * u + x * a * s; this.one([X, p.y + h, Z, p.y], seen ? [0.34, 1.9, 0, 0] : [0.30, 1.1, 0, 0], seen ? [0.9 * e, 0.84 * e, 0.72 * e, 1] : [(0.42 + brake) * e, 0.03 * e, 0.015 * e, 1]); } }
  }
  show() { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const a of this.a) a.needsUpdate = true; this.n = 0; }
}
