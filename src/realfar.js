/* What lies on the horizon of the remade roads: ridges of hills and a far city, all out of one narrow picture wrapped round the camera. One draw. */
import * as THREE from '../vendor/three.js';
import { mat } from './realgl.js';
import { rng } from './sim.js';

/* What stands where, by direction: degrees from the way the road runs as a whole, left is negative, 180 is behind.
   hills: [from, to, height in degrees, which ridge: 0 near 1 middle 2 far, flat tops]; city: [from, to, how built up 0 to 1]. */
const ALL = [-180, 180], LEFT = [-165, -12], RIGHT = [12, 165];
const HORIZON = {
  palm: { hills: [[20, 170, 2.6, 1], [0, 180, 3.4, 2], [-170, -40, 1.5, 2]], city: [[-160, -20, 0.5], [0, 175, 0.75]] },
  sobo: { hills: [[35, 150, 1.1, 2]], city: [[-180, 8, 0.9], [150, 180, 0.9]] },
  sealink: { hills: [], city: [[-14, 180, 1], [-180, -168, 1]] },
  ghodbunder: { hills: [[-180, 0, 5.5, 1], [10, 175, 2.4, 2], [-180, 0, 6.5, 2]], city: [[0, 180, 0.7]] },
  weh: { hills: [[20, 160, 2.6, 2], [30, 120, 1.8, 1]], city: [[...ALL, 0.9]] },
  bandra: { hills: [], city: [[-8, 180, 0.9], [-180, -172, 0.9]] },
  coastal: { hills: [], city: [[-10, 180, 1], [-180, -170, 1]] },
  nh48: { hills: [[...ALL, 2.2, 2], [15, 165, 3.4, 1], [-60, 20, 2.4, 1]], city: [[-180, -150, 0.4], [150, 180, 0.4]], dry: true },
  konkan: { hills: [[...ALL, 4.2, 2], [...ALL, 3.0, 1], [20, 160, 4.4, 1]], city: [] },
  ghat: { hills: [[...ALL, 7, 2], [...ALL, 5, 1]], city: [] },
  atal: { hills: [[-60, 130, 2.4, 2], [-20, 80, 2.6, 1]], city: [[10, 90, 0.6], [140, 180, 0.9], [-180, -120, 0.9]] },
  samruddhi: { hills: [[...ALL, 1.5, 2, 1], [-170, -30, 1.9, 1, 1], [60, 150, 1.6, 1, 1]], city: [], dry: true },
  bkc: { hills: [], city: [[...ALL, 1]] },
  malabar: { hills: [], city: [[-20, 180, 1], [-180, -150, 1]] },
  aarey: { hills: [[...ALL, 3.0, 2], [40, 170, 3.8, 1]], city: [[-170, -20, 0.5]] },
  oval: { hills: [], city: [[...ALL, 0.9]] },
  course: { hills: [], city: [[...ALL, 1]] },
};
const VERT = 'varying vec3 d; void main(){ d = position; vec4 q = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 900., 1.); gl_Position = vec4(q.xy, q.w * .99999, q.w); }';
const FRAG = `uniform sampler2D tF, tV; uniform vec3 uHill, uFar; varying vec3 d;
float ridge(float a, int i){ vec4 t = textureLod(tF, vec2(a, .5), 0.); return (i == 0 ? t.b : i == 1 ? t.g : t.r) * 9.; }
void main(){
  vec3 v = normalize(d); float a = atan(v.x, -v.z) * .15915494 + .5, e = degrees(asin(v.y)), w = fwidth(e) * .8 + .003; vec4 o = vec4(0.); vec3 side = vec3(-v.z, 0., v.x);
  for (int i = 0; i < 3; i++) {
    float h = ridge(a, i), l = i == 0 ? 1300. : i == 1 ? 820. : 540., q = float(i + 1); if (h < .06) continue; vec4 n = textureLod(tV, vec2(a * 9. * q, q * .37), 0.), m = textureLod(tV, vec2(a * 41. * q, q * .11 + e * .02), 0.); h += ((n.r - .5) * .9 + (m.r - .5) * .35) * min(1., h * .5);
    float s = (ridge(a + .002, i) - ridge(a - .002, i)) * 1.1, g = textureLod(tV, vec2(a * 34. * q + e * .05, e * .07 * q), 0.).r; vec3 N = normalize(-v * .55 + vec3(0., .75, 0.) - side * (s + (g - .5) * 2.2)); vec3 alb = mix(uHill, uFar, float(2 - i) * .3) * mix(.55, 1.35, g);
    o = mix(o, vec4(haze(alb * (skyLight(N) + uSunC * max(dot(N, uSun), 0.)), cameraPosition + v * l), 1.), smoothstep(h + w, h - w, e)); }
  for (int j = 0; j < 2; j++) {
    float q = float(j), N = j == 0 ? 640. : 372., l = j == 0 ? 1250. : 800., u = a * N, c = floor(u), f = fract(u) - .5, D = textureLod(tF, vec2((c + .5) / N, .5), 0.).a, r = hash(vec2(c, 3. + q)), z = hash(vec2(c, 9. + q)), k = fract(r * 17.), H = step(z, D * .86) * (j == 0 ? .5 + 2.7 * r * r * r : .5 + 4.4 * r * r * r * r) * D; if (H <= 0.) continue;
    float W = .24 + .24 * k, b = min(fwidth(u), .5) * .8, top = H * (1. - .12 * step(W * .55, abs(f)) * step(.5, z / max(D, .01))), in_ = smoothstep(top + w, top - w, e) * smoothstep(W + b, W - b, abs(f)); if (in_ <= 0.) continue;
    vec3 n = normalize(-v + side * (f > (k - .5) * .4 ? .9 : -.9)), alb = mix(vec3(.30, .29, .27), vec3(.16, .20, .24), step(.7, k)) * mix(.8, 1.1, hash(vec2(floor(f * 7.), floor(e * 9.)) + c)); vec2 y = vec2(floor(f * 9.), floor(e * (j == 0 ? 22. : 13.))); vec3 glow = mix(vec3(1., .66, .34), vec3(.75, .88, 1.), step(.72, hash(y + c * 1.3))) * step(.66, hash(y * 1.7 + c)) * uLit * .42;
    o = mix(o, vec4(haze(alb * (skyLight(n) + uSunC * max(dot(n, uSun), 0.)) + glow, cameraPosition + v * l), 1.), in_); }
  if (o.a < .004) discard; gl_FragColor = o; }`;

/* A ring for one road. bearing: which way the road runs, in radians. */
export function horizon(id, bearing, clouds, { hill, far } = {}) {
  const H = HORIZON[id]; if (!H || !H.hills.length && !H.city.length) return null; const n = 1024, d = new Uint8Array(n * 4), r = rng(id.length * 77 + id.charCodeAt(0)), B = bearing * 180 / Math.PI, wave = Array.from({ length: 3 }, () => Array.from({ length: 9 }, (_, i) => [Math.round(2 + i * 2.7 + r() * 3), r() * 6.28, 1 / (1 + i * 0.75)]));
  const soft = (x, a, b, e = 12) => { const k = (q, lo, hi) => Math.max(0, Math.min(1, (q - lo) / (hi - lo))); if (b - a >= 359) return 1; return Math.min(k(x, a - e / 2, a + e), k(b + e / 2 - x, 0, 1.5 * e)); };
  for (let i = 0; i < n; i++) {
    const az = ((i + 0.5) / n - 0.5) * 360; let x = ((az - B) % 360 + 540) % 360 - 180; const hs = [0, 0, 0]; for (const [a, b, h, k, flat] of H.hills) { let m = 0, s = 0; for (const [f, p, g] of wave[k]) { m += Math.sin(az * Math.PI / 180 * f + p) * g; s += g; } m = m / s; m = flat ? Math.max(0.1, Math.min(0.62, 0.45 + m * 2.2)) : 0.55 + m * 1.15; hs[k] = Math.max(hs[k], h * Math.max(0.05, m) * soft(x, a, b)); }
    let c = 0; for (const [a, b, k] of H.city) c = Math.max(c, k * soft(x, a, b, 8)); d.set([Math.min(255, hs[0] / 9 * 255), Math.min(255, hs[1] / 9 * 255), Math.min(255, hs[2] / 9 * 255), c * 255], i * 4); }
  const t = new THREE.DataTexture(d, n, 1); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  const g = new THREE.BufferGeometry(), p = [], ix = [], N = 64, lo = Math.tan(-1.5 * Math.PI / 180), hi = Math.tan(11.5 * Math.PI / 180); for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; p.push(Math.sin(a), lo, -Math.cos(a), Math.sin(a), hi, -Math.cos(a)); if (i < N) ix.push(i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const dry = H.dry, V = c => ({ value: new THREE.Vector3(...c) }), m = mat(FRAG, { tF: { value: t }, tV: { value: clouds }, uHill: V(hill || (dry ? [0.155, 0.125, 0.075] : [0.055, 0.075, 0.032])), uFar: V(far || (dry ? [0.16, 0.14, 0.10] : [0.07, 0.085, 0.055])) }, { vert: VERT, set: { side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 21; o.layers.enable(2); o.userData.trash = [t, g, m]; return o;
}
