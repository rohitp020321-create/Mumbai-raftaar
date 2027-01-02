/* Plants for the remade roads. Far trees are pictures, taken from the near models once when the game starts; grass, weeds, bushes and crops are cards with holes. */
import * as THREE from '../vendor/three.js';
import { mat } from './realgl.js';
import { HELP } from './realland.js';

/* ---------- pictures of trees ---------- */
/* Sixteen squares of 13 m: single trees from a few sides, then two groups twice as wide. */
const ONE = 13, FOOT = 0.3, SHOTS = [['tree0', 0], ['tree0', 1.7], ['tree0', 3.6], ['tree0', 5.1], ['tree1', 0.4], ['tree1', 2.1], ['tree1', 4.2], ['tree1', 5.5], ['palm0', 0], ['palm1', 1], ['palm2', 2], ['palm0', 3.2]];
const WOODS = [[[-8.6, 1.5, 0.72, 0, 1], [-5.2, -1.5, 0.95, 1, 2], [-1.4, 1, 0.8, 0, 4], [1.6, -2, 1.06, 1, 0.3], [5, 1.4, 0.86, 0, 3], [8.6, -0.5, 0.74, 1, 5]], [[-8.4, 0, 0.82, 1, 0.7], [-4.4, 1.5, 0.7, 0, 2.2], [-1.2, -1, 0.92, 2, 1], [2, 1, 0.84, 1, 4], [5.6, -1.5, 0.9, 3, 2], [8.5, 1, 0.72, 0, 5]]];
export const TREES = [0, 1, 2, 3, 4, 5, 6, 7], PALMS = [8, 9, 10, 11], GROUPS = [12, 14];
const SHOT_V = 'attribute vec4 tint, mark; varying vec3 n; varying vec2 u; varying vec4 t; void main(){ n = normalize(mat3(modelMatrix) * normal); u = uv; t = vec4(tint.rgb * tint.rgb, tint.a); gl_Position = projectionMatrix * (viewMatrix * (modelMatrix * vec4(position, 1.))); }';
const SHOT = `uniform sampler2D tF; uniform float leafy, facing; varying vec3 n; varying vec2 u; varying vec4 t; void main(){ vec3 c = t.rgb; if (leafy > .5) { vec4 p = texture2D(tF, u); if (p.a < .42) discard; c *= p.rgb; } else c *= .72; gl_FragColor = vec4(facing > .5 ? normalize(n) * .5 + .5 : sqrt(c), facing > .5 ? t.a : 1.); }`;
/* Two sheets: colour with cover, and which way each leaf faces with how open it is. */
export function shoot(renderer, store) {
  const N = 1024, make = () => new THREE.WebGLRenderTarget(N, N, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), sheets = [make(), make()], u = { tF: { value: store.leaf }, facing: { value: 0 } }, wood = new THREE.ShaderMaterial({ uniforms: { ...u, leafy: { value: 0 } }, vertexShader: SHOT_V, fragmentShader: SHOT }), leaf = new THREE.ShaderMaterial({ uniforms: { ...u, leafy: { value: 1 } }, vertexShader: SHOT_V, fragmentShader: SHOT, side: THREE.DoubleSide });
  const scene = new THREE.Scene(), cam = new THREE.Camera(), back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Vector4() } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, .999, 1.); }', fragmentShader: 'uniform vec4 c; void main(){ gl_FragColor = c; }', depthWrite: false })); back.frustumCulled = false; back.renderOrder = -1;
  const flat = (w, h) => { const m = cam.projectionMatrix; m.set(2 / w, 0, 0, 0, 0, 2 / h, 0, -1 - 2 * -FOOT / h, 0, 0, -1 / 30, 0, 0, 0, 0, 1); cam.projectionMatrixInverse.copy(m).invert(); }, grown = (name, x, z, size, yaw) => ['', 'leaf'].map(p => { const m = new THREE.Mesh(store.street[name + p][0], p ? leaf : wood); m.position.set(x, 0, z); m.scale.setScalar(size); m.rotation.y = yaw; m.frustumCulled = false; return m; });
  const views = SHOTS.map(([name, yaw], i) => [i % 4, i >> 2, 1, grown(name, 0, 0, 1, yaw)]); WOODS.forEach((w, i) => views.push([i * 2, 3, 2, w.flatMap(([x, z, size, kind, yaw]) => grown(['tree0', 'tree1', 'palm0', 'palm2'][kind], x, z, size, yaw))])); const clear = renderer.autoClear, shade = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
  sheets.forEach((rt, k) => { u.facing.value = k; back.material.uniforms.c.value.set(...(k ? [0.5, 0.8, 0.7, 0.8] : [0.25, 0.32, 0.17, 0])); views.forEach(([i, j, wide, list], q) => { scene.children.length = 0; scene.add(back, ...list); flat(ONE * wide, ONE); rt.viewport.set(i * 256, j * 256, 256 * wide, 256); rt.scissor.copy(rt.viewport); rt.scissorTest = true; rt.texture.generateMipmaps = q === views.length - 1; renderer.setRenderTarget(rt); renderer.clear(true, true, false); renderer.render(scene, cam); }); });
  renderer.setRenderTarget(null); renderer.autoClear = clear; renderer.shadowMap.autoUpdate = shade; for (const m of [wood, leaf, back.material]) m.dispose(); return sheets.map(s => s.texture);
}

/* A tree far away: one picture that always faces you, lit by the way its leaves face. spot: foot and size. look: which picture, 1 mirrored + 2 hidden close by. hue: paint, then how much of it is flowers. */
const FAR_V = `attribute vec4 spot, hue; attribute vec2 look; uniform float uNear; varying vec3 vP, vR, vF; varying vec2 vUv, vQ; varying vec4 vH;
void main(){ vec3 p = spot.xyz, d = cameraPosition - p; d.y = 0.; float l = max(length(d), .01), wide = look.x > 11.5 ? 2. : 1., flip = mod(look.y, 2.) > .5 ? -1. : 1.; vF = d / l; vR = vec3(vF.z, 0., -vF.x); if (look.y > 1.5 && l < uNear) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vec2 q = position.xy; vec3 w = p + (vR * q.x * wide + vec3(0., 1., 0.) * (q.y - ${(FOOT / ONE).toFixed(4)})) * ${ONE.toFixed(1)} * spot.w; vP = w; vUv = (vec2(mod(look.x, 4.), floor(look.x / 4.)) + vec2((q.x * flip + .5) * wide, q.y) * vec2(.992, .992) + .004) / 4.; vR *= flip; vH = hue * vec4(2., 2., 2., 1.); vQ = vec2(fract(spot.x * .137 + spot.z * .071), q.y); gl_Position = projectionMatrix * (viewMatrix * vec4(w, 1.)); }`;
const FAR = `uniform sampler2D tC, tN; varying vec3 vR, vF; varying vec2 vQ; varying vec4 vH;
void main(){ vec4 c = texture2D(tC, vUv), m = texture2D(tN, vUv); vec2 d = fwidth(vUv) * 1024.; float a = c.a * (1. + max(0., .5 * log2(dot(d, d) * .5 + 1e-5)) * .22); a = (a - .46) / max(fwidth(a), .004) + .5; if (a < .08) discard;
  vec3 k = m.xyz * 2. - 1., n = normalize(vR * k.x + vec3(0., 1., 0.) * k.y + vF * k.z), v = normalize(cameraPosition - vP), alb = c.rgb * c.rgb * mix(vec3(1.), vH.rgb, smoothstep(.02, .10, c.g - c.r * .8)) * mix(.84, 1.16, vQ.x); if (vH.a > .02) { vec2 g = vUv * 260., e = fract(g) - .5; alb = mix(alb, vH.rgb * .5, step(hash(floor(g) + vQ.x * 91.), vH.a) * smoothstep(.02, .10, c.g - c.r * .8)); }
  float ao = m.a * mix(.55, 1., smoothstep(.0, .5, vQ.y)), f = dot(n, uSun), nv = abs(dot(n, v)); vec3 o = alb * (street(vP, vec3(0., .5, 0.)) * .7 + skyLight(n) * ao * 1.05 + uSunC * mix(.45, 1., ao) * (max(f, 0.) * .85 + max(-f, 0.) * .40 * vec3(1.15, 1.2, .45) + .08)) + mirror(reflect(-v, n), .6) * (.02 + .12 * pow(max(0., 1. - nv), 4.)) * ao * .5; gl_FragColor = vec4(haze(o, vP), clamp(a, 0., 1.)); }`;
export class Woods {
  constructor() { this.p = []; this.l = []; this.h = []; }
  /* near: a real model stands here too, so the picture steps back when you come close. */
  add(x, y, z, size, cell, hue = [1, 1, 1], { near = false, bloom = 0, flip = false } = {}) { this.p.push(x, y, z, size); this.l.push(cell, (flip ? 1 : 0) + (near ? 2 : 0)); this.h.push(hue[0] * 127, hue[1] * 127, hue[2] * 127, bloom * 255); }
  build(pics) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(this.p), 4)); g.setAttribute('look', new THREE.InstancedBufferAttribute(new Uint8Array(this.l), 2)); g.setAttribute('hue', new THREE.InstancedBufferAttribute(new Uint8Array(Uint8ClampedArray.from(this.h)), 4, true)); g.instanceCount = this.p.length / 4;
    const m = new THREE.Mesh(g, mat(FAR, { tC: { value: pics[0] }, tN: { value: pics[1] }, uNear: { value: 130 } }, { vert: FAR_V, set: { side: THREE.DoubleSide, alphaToCoverage: true } })); m.frustumCulled = false; m.layers.enable(2); return m;
  }
}

/* ---------- small plants ---------- */
/* Places on the sheet: 0 grass, 1 broad grass, 2 tall grass in seed, 3 dry grass, 4 weeds with yellow flowers, 5 fern, 6 taro, 7 lantana, 8 dark bush, 9 banana, 10 reeds, 11 thorn bush; strips 12 rice, 13 cotton, 14 onions, 15 mustard. */
const CARD_V = `attribute vec4 spot, look; uniform mat4 uShadeM; uniform float uT, uReach; varying vec3 vP, vN, vS; varying vec2 vUv, vQ; varying vec4 vT;
void main(){ vec3 p = spot.xyz; float cell = floor(look.x * 255. + .5), a = look.y * 6.28319, l = length(cameraPosition - p), reach = uReach * (1. + max(0., spot.w - 1.6) * .55), grow = 1. - smoothstep(.72, 1., l / reach); if (grow <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  #ifdef ROWS
  vec2 size = vec2(4., 1.) * spot.w, o = vec2(mod(cell - 12., 2.) * .5, cell > 13.5 ? 0. : .125), s = vec2(.5, .125);
  #else
  vec2 size = vec2(spot.w), o = vec2(mod(cell, 4.) * .25, 1. - .25 * (floor(cell / 4.) + 1.)), s = vec2(.25); a += position.z * 1.5708;
  #endif
  vec2 q = position.xy; size.y *= .75 + .5 * look.w; vec3 d = vec3(cos(a), 0., sin(a)), w = p + d * q.x * size.x + vec3(0., q.y * size.y * grow, 0.); w += q.y * q.y * vec3(sin(uT * 1.7 + p.x * .7 + p.z * .4), 0., cos(uT * 1.3 + p.x * .3 + p.z * .6)) * .05 * min(size.y, 1.6);
  vP = w; vN = vec3(-d.z, 0., d.x); vUv = o + (vec2(q.x + .5, q.y) * .99 + .005) * s; vQ = vec2(q.y, look.z); vT = vec4(1.); vS = (uShadeM * vec4(p + vec3(0., size.y * (.25 + .5 * q.y), 0.), 1.)).xyz; gl_Position = projectionMatrix * (viewMatrix * vec4(w, 1.)); }`;
const CARD = `${HELP} uniform sampler2D tF; uniform vec3 uTint; varying vec2 vQ;
void main(){ vec4 t = texture2D(tF, vUv); vec2 d = fwidth(vUv) * 1024.; float a = t.a * (1. + max(0., .5 * log2(dot(d, d) * .5 + 1e-5)) * .26); a = (a - .44) / max(fwidth(a), .004) + .5; if (a < .08) discard;
  vec3 v = normalize(cameraPosition - vP), n = normalize(vec3(0., 1., 0.) + vN * sign(dot(vN, v)) * .45), alb = t.rgb * uTint * mix(vec3(.78, .82, .8), vec3(1.2, 1.12, .98), vQ.y); float ao = mix(.30, 1., smoothstep(0., .75, vQ.x)), sun = sunAt(vS), back = pow(max(dot(-v, uSun), 0.), 3.);
  #ifdef WET
  alb *= .82;
  #endif
  vec3 c = alb * (skyLight(n) * ao + uSunC * sun * mix(.35, 1., ao) * (max(dot(n, uSun), 0.) * .8 + .12 + back * .5) + street(vP, n) * mix(.3, 1., ao) + beam(vP, n) * .8) + mirror(reflect(-v, n), .6) * .015 * ao; gl_FragColor = vec4(haze(c, vP), clamp(a, 0., 1.)); }`;
/* Cards for one stretch of road. rows: long strips of crop instead of single plants. */
export class Bed {
  constructor(rows) { this.rows = rows; this.p = []; this.l = []; }
  add(x, y, z, size, cell, turn, tone, tall) { this.p.push(x, y, z, size); this.l.push(cell, ((turn / 6.28319) % 1 + 1) % 1 * 255, tone * 255, tall * 255); }
  get n() { return this.p.length / 4; }
  build(m) {
    const g = new THREE.InstancedBufferGeometry(), P = [], I = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let k = 0; k < (this.rows ? 1 : 2); k++) { P.push(-0.5, 0, k, 0.5, 0, k, 0.5, 1, k, -0.5, 1, k); I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    g.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(this.p), 4)); g.setAttribute('look', new THREE.InstancedBufferAttribute(new Uint8Array(this.l), 4, true)); g.instanceCount = this.n; for (let i = 0; i < this.p.length; i += 4) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], this.p[i + a]); hi[a] = Math.max(hi[a], this.p[i + a]); } g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...lo).add(new THREE.Vector3(...hi)).multiplyScalar(0.5), Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + 4); const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
  }
}
export const cards = (flora, side, tint, rows, wet) => mat(CARD, { ...side, tF: { value: flora }, uTint: { value: new THREE.Vector3(...tint) }, uReach: { value: 130 } }, { vert: CARD_V, set: { side: THREE.DoubleSide, alphaToCoverage: true }, defines: { ...(rows ? { ROWS: '' } : {}), ...(wet ? { WET: '' } : {}) } });

/* ---------- rocks ---------- */
/* Boulders with a photo laid on from three sides. uLayer: which ground photo. */
const ROCK_V = `uniform mat4 uShadeM; varying vec3 vP, vN, vS; varying vec2 vUv; varying vec4 vT; void main(){ mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix;
  #endif
  vec4 w = m * vec4(position, 1.); vP = w.xyz; vN = normalize(transpose(inverse(mat3(m))) * normal); vUv = vec2(position.y, 0.); vT = vec4(1.);
  #ifdef USE_INSTANCING_COLOR
  vT.rgb = instanceColor;
  #endif
  vS = (uShadeM * vec4(vP + vN * .08, 1.)).xyz; gl_Position = projectionMatrix * (viewMatrix * w); }`;
const ROCK = lays => `${HELP} uniform sampler2DArray tG, tN; uniform sampler2D tV; uniform vec4 uLay[${lays}]; uniform vec3 uMean[${lays}]; uniform float uLayer, uSea;
void main(){ vec3 v = cameraPosition - vP; float far = length(v); v /= far; vec3 n = normalize(vN), w = abs(n); int a = int(uLayer + .5); vec4 L = uLay[a]; vec2 q = (w.y > max(w.x, w.z) ? vP.xz : w.x > w.z ? vP.zy : vP.xy) * L.x * 1.4; vec4 c = texture(tG, vec3(q, a)); vec3 b = texture(tN, vec3(q, a)).rgb; vec4 z = texture2D(tV, vP.xz / 7.); vec3 alb = mix(c.rgb, uMean[a], .25) * vT.rgb * mix(.72, 1.15, z.g) * mix(1., mix(.75, 1.15, c.a), .5); float ao = mix(.45, 1., smoothstep(-.45, .35, vUv.x)) * mix(.75, 1., c.a), rough = L.y;
  alb = mix(alb, alb * vec3(.72, .86, .5), smoothstep(.5, .9, n.y) * smoothstep(.45, .7, z.b) * step(uSea, -50.)); float damp = smoothstep(uSea + 1.5, uSea + .5, vP.y + (z.r - .5) * .8); alb *= mix(1., .38, damp); rough = mix(rough, .28, damp);
  #ifdef WET
  alb *= .6; rough = .4;
  #endif
  n = bump(n, vP, q, (b.rg - .5) * 2.2 * L.z / (1. + far * .03)); gl_FragColor = vec4(haze(shine(alb, n, v, rough, 0., ao, sunAt(vS)) + alb * (beam(vP, n) + street(vP, n)), vP), 1.); }`;
export const rocky = (stack, side, layer, lays, sea, wet) => mat(ROCK(lays), { ...side, ...stack, uLayer: { value: layer }, uSea: { value: sea } }, { vert: ROCK_V, defines: wet ? { WET: '' } : {} });
/* A ball knocked about into a stone one metre across, flat side down. fine: how often its faces are split. */
export function stone(seed, fine) {
  const g = new THREE.IcosahedronGeometry(0.5, fine), p = g.attributes.position, n = new Float32Array(p.count * 3), v = new THREE.Vector3(), cut = Array.from({ length: 9 }, (_, i) => { const a = Math.sin(seed * 91.7 + i * 12.9898) * 43758.5453, b = Math.sin(seed * 17.3 + i * 78.233) * 12543.123, y = (a - Math.floor(a)) * 1.7 - 0.7, t = (b - Math.floor(b)) * 6.283, r = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y))); return [r * Math.cos(t), y, r * Math.sin(t), 0.33 + 0.11 * ((a * 7) - Math.floor(a * 7))]; });
  const shape = d => { const l = d.length(); d.multiplyScalar(1 / l); let r = 0.5 + 0.045 * Math.sin(d.x * 7 + seed) * Math.sin(d.y * 6 + seed * 2) + 0.03 * Math.sin(d.z * 13 + seed * 3); for (const [x, y, z, k] of cut) { const q = d.x * x + d.y * y + d.z * z; if (q > 0.01) r = Math.min(r, k / q); } return d.multiplyScalar(r); }, a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); t.set(-v.z, 0, v.x); if (t.lengthSq() < 1e-4) t.set(1, 0, 0); t.normalize(); s.crossVectors(v, t); const e = 0.10; a.copy(v).addScaledVector(t, e); b.copy(v).addScaledVector(t, -e); shape(a).sub(shape(b)); const c = new THREE.Vector3().copy(v).addScaledVector(s, e), f = new THREE.Vector3().copy(v).addScaledVector(s, -e); shape(c).sub(shape(f)); c.crossVectors(a, c).normalize(); if (c.dot(v) < 0) c.negate(); n.set([c.x, c.y, c.z], i * 3); shape(v); p.setXYZ(i, v.x, v.y, v.z); }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.deleteAttribute('uv'); if (!g.index) g.setIndex(Array.from({ length: p.count }, (_, i) => i)); g.computeBoundingSphere(); return g;
}
