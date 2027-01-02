/* Surfaces for every remade road but Marine Drive: ground made of photos that melt into each other, paving and concrete, roads with any number of lanes
   (dry, wet, concrete or mud), tunnels, still and falling water, and one honest material for the small leftover shapes of the old recipes. */
import * as THREE from '../vendor/three.js';
import { rng } from './sim.js';

/* Every ground photo: roughness, how bumpy, and how much it varies between lush and dry. Size in metres and average colour come from earth.json. */
const LAY = { lawn: [0.95, 0.9, 1], grass: [0.95, 0.9, 0.5], turf: [0.95, 0.9, 0.5], redmud: [0.9, 1.1, 0], stony: [0.9, 1.2, 0], dust: [0.94, 0.8, 0], rock: [0.86, 1.2, 0], moss: [0.9, 1.1, 0.25], cliff: [0.82, 1.3, 0], cement: [0.8, 0.5, 0], paving: [0.78, 0.6, 0], blocks: [0.8, 0.9, 0], flags: [0.74, 0.6, 0], panel: [0.72, 0.4, 0], tar: [0.84, 0.5, 0], canopy: [0.95, 2.2, 0.4], paddy: [0.9, 1, 0.6], sand: [0.95, 0.9, 0] };
export const MAXLAY = 8;

/* One photo made ready: colour with height in the fourth channel, and the slopes worked out from that height. */
function ready(pic, n) {
  const cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(pic, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data, N = n * n, c = new Uint8Array(N * 4), m = new Uint8Array(N * 4), H = new Float32Array(N); let s = 0, q = 0;
  for (let i = 0; i < N; i++) { const h = H[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; s += h; q += h * h; } const mid = s / N, dev = Math.sqrt(Math.max(1e-5, q / N - mid * mid)), put = v => Math.max(0, Math.min(255, v));
  for (let y = 0; y < n; y++) { const up = ((y + n - 1) % n) * n, dn = ((y + 1) % n) * n; for (let x = 0; x < n; x++) { const i = y * n + x, a = i * 4, e = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], f = H[dn + x] - H[up + x]; c[a] = d[a]; c[a + 1] = d[a + 1]; c[a + 2] = d[a + 2]; c[a + 3] = m[a + 2] = put(127 + (H[i] - mid) / dev * 46); m[a] = put(128 - e / dev * 60); m[a + 1] = put(128 + f / dev * 60); m[a + 3] = 255; } } return { c, m };
}
const done = new Map();
/* The photos one road needs, in one stack. */
export function packGround(names, pics, info, n = 512) {
  const N = n * n * 4, c = new Uint8Array(N * names.length), m = new Uint8Array(N * names.length), lay = [], mean = []; names.forEach((name, k) => { const key = name + n; let a = done.get(key); if (!a) done.set(key, a = ready(pics[name], n)); c.set(a.c, k * N); m.set(a.m, k * N); const [rough, bumpy, green] = LAY[name] || [0.9, 0.8, 0]; lay.push(new THREE.Vector4(1 / (info[name]?.size || 2.5), rough, bumpy, green)); mean.push(new THREE.Vector3(...(info[name]?.mean || [0.2, 0.2, 0.2]))); });
  const stack = (data, srgb) => { const t = new THREE.DataTexture(data, n, n); t.isDataTexture = false; t.isDataArrayTexture = true; t.isArrayTexture = true; t.layerUpdates = new Set(); t.image = { data, width: n, height: n, depth: names.length }; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.wrapR = THREE.ClampToEdgeWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.unpackAlignment = 1; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  while (lay.length < MAXLAY) { lay.push(new THREE.Vector4(1, 1, 0, 0)); mean.push(new THREE.Vector3(1, 1, 1)); } return { c: stack(c, true), n: stack(m), lay, mean };
}
/* Soft random patches in four sizes, repeating without a seam: dry and lush ground, damp, puddles, grime. */
export function clouds() {
  const n = 256, d = new Uint8Array(n * n * 4), r = rng(77); [[[4, 1], [8, 0.6], [16, 0.35], [32, 0.2]], [[3, 1], [7, 0.7], [15, 0.4], [31, 0.25], [63, 0.15]], [[8, 1], [16, 0.8], [32, 0.5], [64, 0.3]], [[32, 1], [64, 0.8], [128, 0.5]]].forEach((oct, k) => {
    const a = new Float32Array(n * n); for (const [f, w] of oct) { const v = Float32Array.from({ length: f * f }, r); for (let y = 0; y < n; y++) { const Y = y / n * f, j = Y | 0, t = Y - j, ty = t * t * (3 - 2 * t), j1 = (j + 1) % f; for (let x = 0; x < n; x++) { const X = x / n * f, i = X | 0, u = X - i, tx = u * u * (3 - 2 * u), i1 = (i + 1) % f; a[y * n + x] += w * ((v[j * f + i] * (1 - tx) + v[j * f + i1] * tx) * (1 - ty) + (v[j1 * f + i] * (1 - tx) + v[j1 * f + i1] * tx) * ty); } } }
    let m = 0, q = 0; for (const v of a) { m += v; q += v * v; } m /= n * n; const s = Math.sqrt(q / (n * n) - m * m); for (let i = 0; i < n * n; i++) d[i * 4 + k] = Math.max(0, Math.min(255, 127.5 + (a[i] - m) / s * 52));
  });
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/* Shared by all of them: the player's headlamps, and where the tunnels run (metres along: in, out, in, out). */
export const ROADSIDE = { uBeamP: { value: new THREE.Vector4(0, 0, 0, 0) }, uBeamD: { value: new THREE.Vector4(0, 0, -1, 0) }, uBore: { value: new THREE.Vector4(1e7, -1e7, 1e7, -1e7) } };
export const HELP = `uniform vec4 uBeamP, uBeamD, uBore;
vec3 beam(vec3 p, vec3 n){ if (uBeamP.w <= 0.) return vec3(0.); vec3 d = p - uBeamP.xyz; float z = dot(d, uBeamD.xyz); if (z < .5) return vec3(0.); float x = dot(d.xz, vec2(-uBeamD.z, uBeamD.x)), a = x / (z + 1.5), up = d.y / z;
  float w = exp(-a * a * 6.5) * smoothstep(.5, 5., z) * exp(-z / 30.) * mix(1., .06, smoothstep(-.014, .03, up)), f = mix(max(dot(n, -d / length(d)), 0.) * 1.5, 1., clamp(n.y, 0., 1.)); return vec3(1., .92, .78) * uBeamP.w * w * f; }
/* How much daylight reaches a point s metres along: 1 outside, fading quickly past each tunnel mouth. */
float open(float s){ float d = max(min(s - uBore.x, uBore.y - s), min(s - uBore.z, uBore.w - s)); return d > 0. ? exp(-d * .085) : 1.; }
const vec3 INDOOR = vec3(1., .84, .60);
`;
export const LANDV = `uniform mat4 uShadeM; varying vec3 vP, vN, vS; varying vec2 vUv; attribute vec4 tint, mark; varying vec4 vT, vM;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv; vT = vec4(tint.rgb * 2., tint.a); vM = vec4(mark.xy * 255., mark.zw); vec3 e = dot(vN, cameraPosition - vP) < 0. ? -vN : vN; vS = (uShadeM * vec4(vP + e * .07, 1.)).xyz; gl_Position = projectionMatrix * (viewMatrix * w); }`;
const STACK = `uniform sampler2DArray tG, tN; uniform sampler2D tV; uniform vec4 uLay[${MAXLAY}]; uniform vec3 uMean[${MAXLAY}]; varying vec4 vM;`;

/* Open ground. mark: two photos, how much of the second, light from street lamps. */
export const LAND = `${HELP} ${STACK} uniform vec3 uDry;
void main(){
  vec3 v = cameraPosition - vP; float far = length(v); v /= far; vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; int a = int(vM.x + .5), b = int(vM.y + .5); vec2 dx = dFdx(vUv), dy = dFdy(vUv);
  vec4 z = texture2D(tV, vP.xz / 61.), y = texture2D(tV, vP.zx / 283. + .3), q = texture2D(tV, vP.xz / 9.7), la = uLay[a], lb = uLay[b];
  vec4 ca = textureGrad(tG, vec3(vUv * la.x, a), dx * la.x, dy * la.x); vec3 na = textureGrad(tN, vec3(vUv * la.x, a), dx * la.x, dy * la.x).rgb, alb = ca.rgb / uMean[a], mean = uMean[a]; float w = 0., high = ca.a;
  if (a != b) { vec4 cb = textureGrad(tG, vec3(vUv * lb.x, b), dx * lb.x, dy * lb.x); vec3 nb = textureGrad(tN, vec3(vUv * lb.x, b), dx * lb.x, dy * lb.x).rgb; float t = vM.z, k = 4. * t * (1. - t); w = smoothstep(.36, .64, t + ((z.b - .5) * .8 + (q.b - .5) * .7 + (cb.a - ca.a) * .5) * k); alb = mix(alb, cb.rgb / uMean[b], w); na = mix(na, nb, w); high = mix(high, cb.a, w); mean = mix(mean, uMean[b], w); }
  vec4 L = mix(la, lb, w); float big = (z.r - .5) * .55 + (y.g - .5) * .75; alb = mix(vec3(1.), alb, .35 + .65 * exp(-far * .004)) * mean * vT.rgb * (1. + big * .55); alb = mix(alb, alb * uDry, clamp(L.w * (.25 + (y.r - .5) * 1.5 + (z.g - .5) * .9), 0., 1.));
  #ifdef WET
  { float damp = smoothstep(.35, .75, z.b * .5 + (1. - high) * .6); alb *= mix(.78, .52, damp); L.y = mix(L.y, .42, damp * .8); }
  #endif
  float rough = clamp(L.y - (high - .5) * .25, .2, 1.), sun = sunAt(vS); n = bump(n, vP, vUv, (na.rg - .5) * 2. * L.z / (1. + far * .022));
  vec3 c = shine(alb, n, v, rough, 0., vT.a, sun); c += alb * L.w * uSunC * sun * .35 * pow(max(dot(-v, uSun), 0.), 4.); c += alb * (street(vP, n, uLamp * uLit * vM.w * 1.5) + beam(vP, n)); gl_FragColor = vec4(haze(c, vP), 1.); }`;

/* Kerbs, pavements, walls and bridge concrete. uv: metres across or up, metres along. mark: photo, painted stripes (1 yellow and black, 2 white and black, 3 red and white), -, lamp light. */
export const WALL = `${HELP} ${STACK}
void main(){ vec3 v = cameraPosition - vP; float far = length(v); v /= far; vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; int a = int(vM.x + .5), code = int(vM.y + .5); vec4 L = uLay[a]; vec2 q = vUv * L.x; vec4 p = texture(tG, vec3(q, a)); vec3 b = texture(tN, vec3(q, a)).rgb, c = p.rgb / uMean[a]; float wide = dot(texture(tG, vec3(vUv * L.x * .173 + .41, a)).rgb / uMean[a], vec3(.333)); vec4 z = texture2D(tV, vUv / 13.);
  vec3 alb = c * uMean[a] * (.62 + .38 * wide) * vT.rgb * (.84 + .32 * z.g); float up = 1. - clamp(n.y, 0., 1.);
  /* rain streaks down anything upright */
  alb *= mix(1., .60 + .66 * texture2D(tV, vec2(vUv.y / 2.3, vUv.x / 31.)).a, up * .6);
  if (code > 0) { float d = step(.5, fract(vUv.y / 1.8)), worn = smoothstep(.22, .46, p.a * .5 + z.b * .35 + .08); vec3 A = code == 1 ? vec3(.60, .37, .035) : code == 2 ? vec3(.62, .60, .56) : vec3(.48, .028, .022), B = code == 3 ? vec3(.64, .62, .58) : vec3(.022); alb = mix(alb * .6, mix(A, B, d) * (.8 + .4 * z.a) * (.8 + .2 * p.a), worn * .94); }
  float rough = clamp(L.y - (p.a - .5) * .3, .25, 1.);
  #ifdef WET
  { float damp = smoothstep(.3, .7, z.b * .6 + n.y * .35); alb *= mix(.8, .5, damp); rough = mix(rough, .3, damp); }
  #endif
  n = bump(n, vP, q, (b.rg - .5) * 2. * L.z / (1. + far * .02)); float o = open(vUv.y), sun = sunAt(vS) * smoothstep(.75, 1., o); vec3 col = shine(alb, n, v, rough, 0., vT.a * mix(.06, 1., o), sun) + alb * (street(vP, n, uLamp * uLit * vM.w * 1.5) * o + beam(vP, n) + INDOOR * (1. - o) * .6); gl_FragColor = vec4(mix(col, haze(col, vP), o), 1.); }`;
/* Crash rails and railings. */
export const STEEL = `${HELP} uniform sampler2D tV; varying vec4 vM; void main(){ vec3 v = normalize(cameraPosition - vP), n = normalize(vN); if (!gl_FrontFacing) n = -n; float d = texture2D(tV, vUv / 3.1).g; vec3 alb = vT.rgb * mix(.7, 1.1, d); float o = open(vUv.y), sun = sunAt(vS) * smoothstep(.75, 1., o), rough = mix(.5, .34, d); vec3 c = shine(alb, n, v, rough, .75, vT.a * mix(.12, 1., o), sun) + alb * (street(vP, n, uLamp * uLit * vM.w * 1.5) * o + beam(vP, n)); gl_FragColor = vec4(mix(c, haze(c, vP), o), 1.); }`;

/* The road. uv: metres across from the middle of your side, metres along. uRoad: half width, where the far side's mirror line is, the middle of the divider. uRow: rows of lamps (across, gap, first one, strength). */
export const ROADS = `${HELP} uniform sampler2D tA, tW, tV; uniform samplerCube uLive; uniform float uNear; uniform vec3 uEye; uniform vec4 uRoad, uRow[4]; uniform float uLanes;
vec3 lamps(float x, float s){ float e = 0.; for (int i = 0; i < 4; i++) { vec4 r = uRow[i]; if (r.w <= 0.) continue; float d = mod(s - r.z + r.y * .5, r.y) - r.y * .5, a = x - r.x, k = 90. / (90. + (d * d + a * a) * .85); e += r.w * k * k; } return uLamp * uLit * e; }
#ifdef WET
/* Street lamps mirrored in a wet road: long streaks, because a nearly flat look stretches every ripple. across and along: which way those run in the world. */
vec3 streaks(vec2 r, vec3 n, vec3 v, mat2 M, float rough){ float e = 0.; vec3 R = reflect(-v, n); vec2 q = r + M * R.xz * (8.7 / max(R.y, .05)); float a = max(rough, .09), a2 = a * a * a * a;
  for (int i = 0; i < 4; i++) { vec4 w = uRow[i]; if (w.w <= 0.) continue; float k0 = floor((q.y - w.z) / w.y + .5); for (float j = -1.; j < 1.5; j++) { float y = w.z + (k0 + j) * w.y, g = clamp((y - q.y) / (1.5 * w.y), -1., 1.); g = 1. - g * g; vec2 o = (vec2(w.x, y) - r) * M; vec3 L = vec3(o.x, 8.7, o.y); float d2 = dot(L, L); L *= inversesqrt(d2); vec3 h = normalize(L + v); float nh = max(dot(n, h), 0.), t = nh * nh * (a2 - 1.) + 1., F = .02 + .98 * pow(1. - max(dot(v, h), 0.), 5.); e += min(a2 / (t * t) * F / max(dot(n, v), .06) * .25, 30.) * g * g * 75. / d2; } }
  return uLamp * uLit * e; }
#endif
float bar(float x, float h, float w){ return max(0., min(x + w * .5, h) - max(x - w * .5, -h)) / w; }
float run(float y, float d, float p){ return floor(y / p) * d + min(fract(y / p) * p, d); }
vec3 seen(vec3 p, vec3 r, float rough){ vec3 m = mirror(r, rough); if (uNear < .5) return m; vec3 d = normalize(p + r * 30. - uEye); return textureLod(uLive, d, clamp(log2(rough * rough * 190. + .5), 0., 6.5)).rgb; }
void main(){
  vec3 v = normalize(cameraPosition - vP), n = normalize(vN); vec2 r = vUv; vec3 pools = street(vP, vec3(0., 1., 0.), lamps(r.x, r.y)); vec2 fw = max(fwidth(vUv), vec2(.004)), gx = dFdx(vUv), gy = dFdy(vUv); if (r.x > uRoad.z) r.x = uRoad.y - r.x; float far = length(cameraPosition - vP), k = mod(floor(r.y / 72.), 2.) < .5 ? 1. : -1.;
  vec3 a = texture2D(tA, r / 2.6).rgb, b = texture2D(tA, r.yx / 9.7 + .37).rgb; float N = uLanes, u = r.x / 3.4 + N * .5, lane = clamp(floor(u), 0., N - 1.), f = (u - lane - .5) * 3.4, slot = N < 3.5 ? lane - 1. : lane < .5 ? -1. : lane > N - 1.5 ? 1. : 0.;
  vec2 wq = vec2((slot * 3.4 + f) * k / 11.2 + .5, r.y / 72. + (N > 3.5 ? lane * .27 : 0.)), wd = vec2(1. / 11.2, 1. / 72.); vec3 w = textureGrad(tW, wq, gx * wd, gy * wd).rgb; vec4 z = texture2D(tV, vP.xz / 23.), y = texture2D(tV, vP.xz / 6.1 + .2);
  float stone = a.b * 2. * mix(1., b.b * 2., .55), dash = (run(r.y + fw.y * .5, 3., 9.) - run(r.y - fw.y * .5, 3., 9.)) / fw.y, e = floor(u + .5), paint = e > .5 && e < N - .5 ? bar((u - e) * 3.4, .065, fw.x) * dash : 0.; paint = min(paint + bar(abs(r.x) - uRoad.x + .36, .075, fw.x), 1.) * smoothstep(.20, .62, a.b + (w.r - .5) * .9 + b.b * .35);
  vec3 alb = vec3(.066, .065, .066) * pow(stone, 1.3) * pow(w.r * 2., 1.8); float rough = clamp(.78 - (w.b - .5) * .62 - (stone - 1.) * .10 - paint * .16, .3, .96), bumpy = 1.5;
  #ifdef CONCRETE
  { /* pale slabs cast in place: saw cuts, darker wheel tracks, a broom finish */ float q = (abs(f) - .82) / .34, track = exp(-q * q), cut = max(bar(mod(r.y + 2.25, 4.5) - 2.25, .012, fw.y), bar(1.7 - abs(f), .010, fw.x)); alb = vec3(.285, .275, .255) * mix(.82, 1.12, stone * .5) * mix(1., .70, track * (.55 + .45 * z.r)) * mix(.84, 1.12, hash(vec2(floor((r.y + 2.25) / 4.5), lane))) * (1. - .5 * cut); rough = .74 - track * .1; bumpy = .6; }
  #endif
  alb = mix(alb, vec3(.60, .59, .55) * (.74 + .26 * stone), paint * .9); vec2 bm = (a.rg - .5) * mix(bumpy, .5, paint) / (1. + far * .03); float o = open(vUv.y), sun = sunAt(vS) * smoothstep(.75, 1., o), ao = vT.a; vec3 c;
  #ifdef WET
  { float low = 1. - clamp((abs(f) - .5) * 1.1, 0., 1.), pud = smoothstep(.56, .70, z.b * .62 + y.r * .22 + low * .05 + smoothstep(.9, .1, uRoad.x - abs(r.x)) * .22) * o; float film = mix(.72, 1., pud) * mix(.35, 1., o); alb *= mix(1., .42, film); rough = mix(rough, mix(.30 - .10 * w.b, .045, pud), film);
    vec2 drop = vec2(0.);
    #ifdef RAIN
    for (int i = 0; i < 2; i++) { vec2 p = vP.xz * (i == 0 ? 2.1 : 3.3) + float(i) * 7.3, g = floor(p), h = fract(p) - .5; float t = fract(uT * 1.3 + hash(g)), d = length(h), w2 = sin((d - t * .5) * 46.) * smoothstep(.09, .0, abs(d - t * .5)) * (1. - t); drop += h / max(d, .03) * w2; }
    #endif
    bm *= 1. - pud; n = bump(n, vP, r, bm); n = normalize(n + vec3(drop.x, 0., drop.y) * .10 * pud / (1. + far * .06) + vec3(y.r - .5, 0., y.g - .5) * .022);
    float nv = clamp(dot(n, v), .001, 1.), nl = max(dot(n, uSun), 0.), F = .02 + .98 * pow(1. - nv, 5.); vec3 R = reflect(-v, n); R.y = abs(R.y); c = alb * (skyLight(n) * ao * mix(.15, 1., o) + uSunC * nl * sun) + seen(vP, R, rough) * mix(.04, F, film) * mix(1., .85, pud) * mix(.25, 1., o) + uSunC * sun * glint(n, v, max(rough, .12), vec3(.03)); if (uLit > .1) { vec2 jx = dFdx(vP.xz), jy = dFdy(vP.xz); float det = jx.x * jy.y - jx.y * jy.x; c += streaks(vUv, n, v, mat2(gx, gy) * mat2(jy.y, -jx.y, -jy.x, jx.x) * (1. / det), rough) * o; } }
  #else
  n = bump(n, vP, r, bm); c = shine(alb, n, v, rough, 0., ao * mix(.05, 1., o), sun);
  #endif
  c += alb * (pools * o + beam(vP, n) + INDOOR * (1. - o) * (.62 + .22 * cos((r.y - uBore.x - 4.) * .698))); gl_FragColor = vec4(mix(c, haze(c, vP), o), 1.); }`;

/* A forest track of wet clay: streaks and wandering ruts where wheels ran, broken puddles in the low parts, stones showing through, grass creeping in from the edges. uTwo: the mud, grass and stones photos. */
export const MUD = `${HELP} ${STACK} uniform vec4 uRoad; uniform vec3 uTwo, uEye; uniform samplerCube uLive; uniform float uNear;
void main(){ vec3 v = cameraPosition - vP; float far = length(v); v /= far; vec3 n = normalize(vN); vec2 r = vUv; vec4 z = texture2D(tV, vec2(r.x / 19., r.y / 33.)), y = texture2D(tV, vec2(r.x / 6.1, r.y / 11.) + .2), s = texture2D(tV, vec2(r.x / 4.7, r.y / 71.)), t = texture2D(tV, vec2(r.x / 2.3 + .4, r.y / 26.)), w = texture2D(tV, vec2(.37, r.y / 90.));
  float x = r.x + (w.r - .5) * 1.5 + (z.g - .5) * .5, lane = (fract(x / 3.4 + .5) - .5) * 3.4, j = (abs(lane) - .76) / .27, rut = exp(-j * j) * smoothstep(.25, .62, s.g * .5 + z.b * .5), line = smoothstep(.50, .66, s.a * .55 + t.g * .45), deep = clamp(rut * .8 + line * .35, 0., 1.);
  int ia = int(uTwo.x + .5), ib = int(uTwo.y + .5), ic = int(uTwo.z + .5); vec4 A = uLay[ia], B = uLay[ib], C = uLay[ic], ca = texture(tG, vec3(r * A.x, ia)), cb = texture(tG, vec3(r * B.x, ib)), cc = texture(tG, vec3(r * C.x, ic)); vec3 na = texture(tN, vec3(r * A.x, ia)).rgb, nb = texture(tN, vec3(r * B.x, ib)).rgb, nc = texture(tN, vec3(r * C.x, ic)).rgb;
  float side = uRoad.x - abs(r.x), edge = smoothstep(1.5, -.1, side), g = smoothstep(.50, .66, edge * .95 + (1. - abs(lane) / 1.7) * smoothstep(.50, .72, z.r) * .42 + (y.b - .5) * .7 + (cb.a - ca.a) * .22 - deep * .5), st = smoothstep(.48, .62, z.g * .5 + y.r * .3 + (cc.a - ca.a) * .35);
  float la = dot(ca.rgb, vec3(.3, .59, .11)), lc = dot(cc.rgb, vec3(.3, .59, .11)); vec3 clay = vec3(.135, .078, .045) * (.35 + .65 * la / dot(uMean[ia], vec3(.3, .59, .11))) * mix(.78, 1.2, t.r), grit = mix(vec3(.15, .105, .07), cc.rgb, .35) * (.3 + .7 * lc / dot(uMean[ic], vec3(.3, .59, .11))), alb = mix(mix(clay, grit, st * .8), ca.rgb * .8, smoothstep(.62, .8, y.g) * (1. - deep) * .6); alb *= mix(1.15, .62, deep); alb = mix(alb, cb.rgb * vec3(.95, .9, .8), g);
  float low = deep * .34 + z.b * .44 + y.r * .34 - g * .5 - edge * .1, pud = smoothstep(.655, .69, low), wet = smoothstep(.40, .64, low) * (1. - g); alb *= mix(1., .50, wet); alb = mix(alb, vec3(.060, .040, .024), pud * .8); float rough = mix(mix(.92, .46, wet), .05, pud), sun = sunAt(vS);
  vec2 b = (mix(mix(na, nc, st), nb, g).rg - .5) * 2.6 + vec2((t.a - .5) * 1.1 + sign(lane) * sign(abs(lane) - .76) * rut * .5, (y.a - .5) * .5); n = bump(n, vP, r, b * (1. - pud) / (1. + far * .02) + (texture2D(tV, vP.xz / 3. + uT * .02).rg - .5) * .03 * pud);
  float nv = clamp(dot(n, v), .001, 1.), nl = max(dot(n, uSun), 0.), F = .02 + .98 * pow(1. - nv, 5.); vec3 R = reflect(-v, n); R.y = abs(R.y); vec3 m = uNear < .5 ? mirror(R, max(rough, .06)) * .55 : textureLod(uLive, normalize(vP + R * 24. - uEye), clamp(log2(rough * rough * 190. + .5), 0., 6.5)).rgb;
  vec3 c = alb * (skyLight(n) * vT.a + uSunC * nl * sun) + m * mix(.03 * wet, F, max(pud, wet * .35)) + uSunC * sun * glint(n, v, max(rough, .12), vec3(.03)) * max(wet * .5, pud) + alb * beam(vP, n); gl_FragColor = vec4(haze(c, vP), 1.); }`;

/* Inside a tunnel: tiled lower wall, grimy concrete above, strips of light every 9 m, daylight only near the mouths. uv: metres round the arch, metres along. mark.x: 1 tiles, 0 concrete. */
export const TUBE = `${HELP} uniform sampler2D tC, tV; varying vec4 vM; void main(){ vec3 v = normalize(cameraPosition - vP), n = normalize(vN); if (!gl_FrontFacing) n = -n; float s = vUv.y, o = open(s), beat = (s - uBore.x - 4.) * .698, lamp = .62 + .38 * cos(beat); vec3 c = texture2D(tC, vUv / 2.9).rgb * 4.4, alb = vT.rgb * mix(vec3(1.), c, .55); vec4 z = texture2D(tV, vec2(vUv.x / 9., s / 37.)); alb *= .7 + .6 * z.g;
  bool tile = vM.x > .5; if (tile) { vec2 q = vUv / vec2(.6, 1.2), f = abs(fract(q) - .5), w = fwidth(q); float j = max(smoothstep(.5 - .012 - w.x, .5, f.x), smoothstep(.5 - .008 - w.y, .5, f.y)); alb = vT.rgb * (.88 + .18 * hash(floor(q))) * mix(1., .5, j * .7) * (.8 + .4 * z.r); }
  float rough = tile ? .22 : .85, nv = max(dot(n, v), .02), F = .04 + .96 * pow(1. - nv, 5.); vec3 c2 = alb * (INDOOR * lamp * (.55 + .5 * vT.a) + skyLight(n) * o * .8 + beam(vP, n)); if (tile) c2 += INDOOR * F * (.10 + .8 * pow(max(0., cos(beat)), 6.)); gl_FragColor = vec4(mix(c2, haze(c2, vP), o), 1.); }`;

/* Still water: ponds, flooded fields, rivers, salt pans. tint: the colour of its mud. */
export const POND = `uniform sampler2D tN; void main(){ vec3 d = vP - cameraPosition; float l = length(d); vec3 v = -d / l; vec2 p = vP.xz; float calm = 1. / (1. + l * .012); vec3 a = texture2D(tN, p * .11 + vec2(uT * .011, uT * .008)).rgb, b = texture2D(tN, p * .29 + vec2(-uT * .013, uT * .01)).rgb; vec2 s = ((a.rg - .5) * .09 + (b.rg - .5) * .06) * (.4 + calm); vec3 n = normalize(vec3(s.x, 1., s.y)); float nv = max(dot(n, v), .02), F = .02 + .98 * pow(1. - nv, 5.); vec3 r = reflect(-v, n); r.y = abs(r.y); float sun = sunAt(vS); vec3 body = vT.rgb * (skyLight(vec3(0., 1., 0.)) + uSunC * max(uSun.y, 0.) * sun) * .55; vec3 c = mix(body, mirror(r, .07), F) + uSunC * sun * glint(n, v, .1, vec3(.02)) * .6; gl_FragColor = vec4(haze(c, vP), 1.); }`;

/* Anything still drawn by the old shape builder: flat paint made believable with grime, real brightness and real light. dark: metres inside a tunnel. */
export const LEFTV = `uniform mat4 uShadeM; attribute vec4 color; attribute float gloss, dark; varying vec3 vP, vN, vS; varying vec2 vUv; varying vec4 vT; varying vec2 vG;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv; vT = vec4(color.rgb * color.rgb, color.a * 2.55); vG = vec2(gloss, dark); vec3 e = dot(vN, cameraPosition - vP) < 0. ? -vN : vN; vS = (uShadeM * vec4(vP + e * .06, 1.)).xyz; gl_Position = projectionMatrix * (viewMatrix * w); }`;
export const LEFT = `${HELP} uniform sampler2D tC, tV; varying vec2 vG;
#ifdef SIGN
uniform sampler2D tS;
#endif
void main(){ vec3 v = normalize(cameraPosition - vP), n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 alb = vT.rgb; float l = dot(alb, vec3(.2126, .7152, .0722)); alb = mix(vec3(l), alb, .84) * .78;
  #ifdef SIGN
  alb = texture2D(tS, vUv).rgb * .8; float rough = .45;
  #else
  vec3 w = abs(n); vec2 q = w.y > .7 ? vP.xz : vec2(w.x > w.z ? vP.z : vP.x, vP.y); float c = dot(texture2D(tC, q / 2.9).rgb, vec3(1.5)), rough = mix(.84, .22, vG.x); alb *= mix(1., c, .55) * mix(.72, 1.08, texture2D(tV, w.y > .7 ? q / 11. : vec2(q.x / 3.1, q.y / 37.)).g);
  #endif
  float ao = .86 + .14 * n.y, o = vG.y > 0. ? exp(-vG.y * .085) : 1., sun = sunAt(vS) * smoothstep(.75, 1., o); vec3 k = shine(alb, n, v, rough, 0., ao * mix(.10, 1., o), sun) + alb * (vT.a * mix(.9, 2.6, max(uLit, 1. - o)) * (1. + step(1.5, vT.a) * 3.) + street(vP, n) * o + beam(vP, n) + INDOOR * (1. - o) * .5); gl_FragColor = vec4(mix(k, haze(k, vP), o), 1.); }`;

/* Falling water: streaks that run down the sheet, thin at the sides. uv: across 0 to 1, metres down. */
export const FALL = `uniform sampler2D tV; void main(){ float L = step(1.5, vUv.x), x = vUv.x - 2. * L, y = vUv.y, e = abs(x * 2. - 1.); vec4 a = texture2D(tV, vec2(x * .55 + L * .4, y * .020 - uT * .23)), b = texture2D(tV, vec2(x * 1.5 + .3, y * .043 - uT * .44)), s = texture2D(tV, vec2(x * .5 + .7, y * .019));
  float rim = smoothstep(mix(.78, 1., L), mix(.30, .25, L), e + (s.g - .5) * .5), m = rim * smoothstep(.36, .66, a.b * .34 + b.a * .30 + b.r * .12 + rim * .22 - L * .05) * mix(.96, .78, L), wet = smoothstep(1., .66, e + (s.r - .5) * .35) * .66 * (1. - L), k = m + wet * (1. - m); if (k < .02) discard;
  vec3 n = normalize(vN), v = normalize(cameraPosition - vP), l = skyLight(normalize(vec3(n.x, .8, n.z))) + uSunC * .26 * sunAt(vS), water = vec3(.80, .84, .86) * l * (.70 + .62 * b.b), rock = vec3(.020, .021, .019) * l + mirror(reflect(-v, n), .3) * .05; gl_FragColor = vec4(haze(mix(rock, water, m / k), vP), k); }`;
/* Mist: soft cards that turn to the eye and drift. spot: where, and how wide. kind: how high, how thick, which, how quick. */
export const MISTV = `attribute vec4 spot, kind; varying vec3 vP, vN, vS; varying vec2 vUv; varying vec4 vT; void main(){ vec3 d = cameraPosition - spot.xyz; float l = length(d.xz); vec2 r = vec2(d.z, -d.x) / max(l, .01); vec3 w = spot.xyz + vec3(r.x * position.x * spot.w, position.y * kind.x, r.y * position.x * spot.w); vP = w; vN = vec3(0., 1., 0.); vS = vec3(0.); vUv = position.xy; vT = vec4(kind.yzw, smoothstep(spot.w * .22 + 2., spot.w * .7 + 8., l) * smoothstep(1100., 750., l)); gl_Position = vT.w > .002 ? projectionMatrix * (viewMatrix * vec4(w, 1.)) : vec4(2., 2., 2., 1.); }`;
export const MIST = `uniform sampler2D tV; void main(){ vec2 q = vUv; float t = uT * vT.z, s = vT.y * 7., a = texture2D(tV, vec2(q.x * .20 + s - t, q.y * .12 + s * .7)).r, b = texture2D(tV, vec2(q.x * .43 - s - t * 1.8, q.y * .27 + s * 1.9 - t * .5)).g, f = smoothstep(1., .18, length(q)), k = f * smoothstep(.28, .80, a * .60 + b * .40 + (f - .6) * .30) * vT.x * vT.w; if (k < .004) discard; gl_FragColor = vec4(haze(vec3(.84, .87, .90) * (skyLight(vec3(0., 1., 0.)) * .80 + uSunC * .10), vP), k); }`;
