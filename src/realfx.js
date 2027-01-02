/* Smoke, dust, sparks, coin glints and finish-line confetti for the realistic look.
   The game throws the same bits in both looks; here each kind moves and is drawn in its own way. */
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
