/* Realistic cars: reads the small model files and paints them. One drawing call for the body, one for the glass, one per wheel. */
import * as THREE from '../vendor/three.js';
import { G, LIB } from './realgl.js';

/* name: [colour, metal, roughness, clear coat, glow] */
const LOOK = {
  paint: ['#d9252a', 0.45, 0.40, 1, 0], gloss: ['#060607', 0, 0.25, 1, 0], trim: ['#0b0b0c', 0, 0.55, 0, 0], panel: ['#08080a', 0, 0.28, 0.8, 0], pocket: ['#050506', 0, 0.8, 0, 0], gap: ['#020202', 0, 0.9, 0, 0], carbon: ['#101114', 0.25, 0.36, 0.7, 0],
  tail: ['#5c0604', 0, 0.25, 1, 1], dark: ['#030304', 0, 0.88, 0, 0], chrome: ['#b9bcc2', 1, 0.16, 0, 0], white: ['#e8eef5', 0, 0.3, 1, 2], drl: ['#e8eef5', 0, 0.3, 1, 3], mirror: ['#d8dce2', 1, 0.03, 0, 0], seat: ['#2a1512', 0, 0.7, 0, 0], plate: ['#ffffff', 0, 0.45, 0, 4], helmet: ['#e9e4d6', 0, 0.2, 1, 0],
  tyre: ['#131315', 0, 0.82, 0, 0], rim: ['#9da1a8', 1, 0.24, 0, 0], rimdark: ['#1c1d21', 0.9, 0.34, 0, 0], disc: ['#6f7277', 1, 0.38, 0, 0], caliper: ['#e2a100', 0, 0.3, 1, 0], glass: ['#06080a', 0, 0.02, 0, 0], lens: ['#0b0c0e', 0, 0.02, 0, 0],
  window: ['#07090b', 0, 0.06, 1, 0], lampf: ['#8f959c', 0.6, 0.22, 1, 0], paint2: ['#f0b21c', 0, 0.38, 1, 0], steel: ['#8d9095', 0.85, 0.42, 0, 0], sign0: ['#e9dcae', 0, 0.45, 0, 0], white0: ['#c8c4c0', 0, 0.2, 1, 0], litwin: ['#0a0b0d', 0, 0.08, 1, 5], board: ['#101012', 0, 0.4, 0, 6], advert: ['#ffffff', 0, 0.4, 0.3, 7],
  navy: ['#0c2a6e', 0, 0.35, 1, 0], sign1: ['#ffffff', 0, 0.35, 1, 8], beacon: ['#ffffff', 0, 0.2, 1, 9],
  /* what the other cars and the riders bring along */
  amber: ['#c9660a', 0, 0.22, 1, 0], glow: ['#5c0604', 0, 0.25, 1, 1], gold: ['#c99a3c', 1, 0.24, 0.6, 0], leather: ['#5b3216', 0, 0.5, 0.25, 0], case: ['#1d3a4c', 0, 0.36, 0.5, 0], canvas: ['#6b6442', 0, 0.9, 0, 0], ivory: ['#d8cba6', 0, 0.35, 0.5, 0], white1: ['#d9d6cc', 0, 0.6, 0, 0], glove: ['#151517', 0, 0.6, 0, 0], shirt: ['#2b3a52', 0, 0.8, 0, 0], skin: ['#8a5a3c', 0, 0.55, 0, 0], khaki: ['#a98a58', 0, 0.85, 0, 0],
  lemon: ['#e2c21c', 0, 0.45, 0.3, 0], chilli: ['#2c7a1f', 0, 0.35, 0.5, 0], marigold: ['#f08a10', 0, 0.8, 0, 0], rope: ['#b59a68', 0, 0.9, 0, 0], jerry: ['#4d5230', 0, 0.5, 0.3, 0], rubber: ['#161617', 0, 0.75, 0, 0], tarp: ['#d8c49f', 0, 0.92, 0, 0],
  jacket: ['#2b2f38', 0, 0.62, 0.10, 0], jacket2: ['#15171b', 0, 0.55, 0.15, 0], band: ['#d9252a', 0, 0.55, 0.15, 0], reflect: ['#c9cdd2', 0.5, 0.40, 0, 0], denim: ['#2c3b55', 0, 0.9, 0, 0], boot: ['#1d1a18', 0, 0.42, 0.3, 0], visor: ['#0a0d14', 0.35, 0.10, 1, 0], alu: ['#a3a6aa', 1, 0.40, 0, 0], blued: ['#8f7f86', 1, 0.30, 0, 0], spring: ['#c9ccd0', 1, 0.28, 0, 0], dial: ['#0c1012', 0, 0.2, 1, 0],
  hood: ['#e3a913', 0, 0.72, 0, 0], tarpb: ['#24589c', 0, 0.45, 0, 0], wood: ['#6d5138', 0, 0.8, 0, 0], sack: ['#b39f78', 0, 0.9, 0, 0], caliper2: ['#c41d16', 0, 0.5, 0, 0], art: ['#ffffff', 0, 0.42, 0.3, 10], brand: ['#ffffff', 0, 0.45, 0.2, 11],
};
const NAMES = Object.keys(LOOK), SEE = new Set(['glass', 'lens']), PAINT = NAMES.indexOf('paint'), PAINT2 = NAMES.indexOf('paint2');
/* Shared by all cars: the live mirror picture and whether to use it. */
export const carLight = { uLive: { value: null }, uNear: { value: 0 } };

const VERT = `uniform mat4 uShadeM; uniform vec4 uA[${NAMES.length}], uB[${NAMES.length}]; attribute vec4 part; varying vec3 vP, vS; centroid varying vec3 vN; varying vec2 vUv; varying vec4 vA, vB; varying float vAo;
#ifdef FLEET
attribute vec3 axle; attribute vec4 iA, iB, iC; varying vec4 vI, vC;
#endif
void main(){ mat4 m = modelMatrix; vec3 p = position, f = normal;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix;
  #endif
  int k = int(part.y * 255. + .5); vA = uA[k]; vB = uB[k]; vAo = part.x; vUv = uv;
  #ifdef FLEET
  /* wheels turn here; colour, lamps, plates and boards come with each vehicle */
  if (axle.z > .5) { float c = cos(iB.x), s = sin(iB.x); vec2 d = p.yz - axle.xy; p.yz = axle.xy + vec2(d.x * c - d.y * s, d.x * s + d.y * c); f.yz = vec2(f.y * c - f.z * s, f.y * s + f.z * c); }
  if (k == ${PAINT}) vA = vec4(iA.rgb, .12); else if (k == ${PAINT2}) { vec3 q = mod(floor(iC.w / vec3(65536., 256., 1.)), 256.) / 255.; vA = vec4(q * q, .05); } vI = vec4(iA.w, iB.yzw); int g = int(vB.z + .5); vC = vec4(0.);
  /* where each picture sits on the shared sheet: plates, route boards, posters, lorry tails, company names, the police badge */
  vec2 cut = vec2(uv.x, 1. - uv.y); if (g == 4) vUv = (vec2(mod(iC.x, 4.), floor(iC.x / 4.)) + cut) * vec2(.25, .03125); else if (g == 6) vUv = vec2(0., .09375) + (vec2(mod(iC.y, 2.), floor(iC.y / 2.)) + vec2(.01, .05) + cut * vec2(.98, .90)) * vec2(.5, .046875); else if (g == 7) vUv = vec2(0., .46875) + (vec2(mod(iC.z, 2.), floor(iC.z / 2.)) + vec2(.01, .04) + cut * vec2(.98, .92)) * vec2(.5, .0625);
  else if (g == 8) vUv = vec2(cut.x * .5, .96875 + cut.y * .03125); else if (g == 10) vUv = vec2(0., .65625) + (vec2(mod(iC.z, 2.), floor(iC.z / 2.)) + vec2(.01, .03) + cut * vec2(.98, .94)) * vec2(.5, .078125); else if (g == 11) { float c = mod(iC.z, 4.); vUv = vec2(0., .890625) + (vec2(mod(c, 2.), floor(c / 2.)) + vec2(.01, .04) + cut * vec2(.98, .92)) * vec2(.5, .0390625); }
  #else
  /* a car of its own has one picture: plate above, name below */
  if (vB.z > 7.5 && vB.z < 8.5) vUv.y = uv.y * .5; else if (vB.z > 3.5 && vB.z < 4.5) vUv.y = .5 + uv.y * .5;
  #endif
  vec4 w = m * vec4(p, 1.); vP = w.xyz; vN = normalize(mat3(m) * f); vS = (uShadeM * vec4(vP + vN * .05, 1.)).xyz; gl_Position = projectionMatrix * (viewMatrix * w); }`;
const FRAG = `${LIB} uniform samplerCube uLive; uniform float uNear, uFade, uBrake, uSelf, uIn; uniform sampler2D tPlate; varying vec3 vP, vS; centroid varying vec3 vN; varying vec2 vUv; varying vec4 vA, vB; varying float vAo;
#ifdef FLEET
varying vec4 vI, vC;
#endif
/* The live picture of the street near the car, or the plain sky on lighter settings. */
/* indoors: how deep in a tunnel this vehicle is, 0 outside. */
float indoors = 0.;
vec3 seen(vec3 r, float rough){ return uNear * uSelf < .5 ? mirror(r, rough) * (1. - .92 * indoors) + vec3(1., .84, .60) * .10 * indoors : textureLod(uLive, r, clamp(log2(rough * rough * 190. + .5), 0., 6.5)).rgb; }
vec3 skin(vec3 alb, vec3 n, vec3 v, float rough, float metal, float ao, float sun, float coat){ float nv = clamp(dot(n, v), .001, 1.), nl = max(dot(n, uSun), 0.); vec3 f0 = mix(vec3(.04 * (1. - coat)), alb, metal), r = reflect(-v, n); vec2 k = dfg(rough, nv); k.y *= mix(1., metal * .25, coat);
  return alb * (1. - metal) * ((skyLight(n) * (1. - .94 * indoors) + vec3(1., .84, .60) * indoors * (.34 + .22 * n.y) + street(vP, n) * (1. - indoors)) * ao + uSunC * (nl * sun)) + seen(r, rough) * (f0 * k.x + k.y) * hideSpec(nv, ao, rough) + uSunC * sun * glint(n, v, rough, f0); }
/* Into a bus: rows of seats, some taken, seen from the side or from behind. */
float row(vec2 p, float back, float s, float w){
  float wide = mix(.78, .48, back), u = p.x / wide + .5 * back; vec2 c = vec2((fract(u) - .5) * wide, p.y); float taken = step(hash(vec2(floor(u), s)), .58);
  float seat = smoothstep(w, -w, max(abs(c.x - .2 * (1. - back)) - mix(.05, .205, back), c.y - .93)), body = smoothstep(w, -w, (length((c - vec2(0., .52)) / vec2(mix(.15, .21, back), .44)) - 1.) * .2), head = smoothstep(w, -w, length((c - vec2(0., 1.09)) * vec2(1., .84)) - .102);
  return max(seat, max(body, head) * taken); }
vec3 inside(vec2 uv, vec3 v, vec3 n, vec3 p, float seed){
  float back = step(.89, uv.x), y = uv.y * 2., into = max(.14, dot(v, n)), D = mix(2.35, 9., back), px = length(p - cameraPosition) * .0011; vec2 a = vec2(mix((uv.x / .875 - .5) * 12., (uv.x - .9) * 25. - 1.25, back), y), k = vec2(dot(v, normalize(vec3(n.z, 0., -n.x))), -v.y) / into, f = a + k * D;
  vec3 air = skyLight(vec3(0., 1., 0.)) * .09 + vec3(1., .80, .55) * uLit * .62, c = vec3(.40, .41, .37) * air * .6; float up = k.y > .001 ? (1.74 - y) / k.y : 99.;
  /* the far wall and its windows, or the windscreen at the other end */
  float gap = mix(smoothstep(.46, .44, abs(fract(f.x / 1.2) - .5)), step(abs(f.x), 1.), back) * smoothstep(.48, .52, f.y) * smoothstep(1.38, 1.34, f.y); c = mix(c, textureLod(uEnv, vec3(-v.x, max(-v.y, .02), -v.z), 2.5).rgb * .5, gap); c *= smoothstep(-.6, .7, f.y);
  if (up < D) { vec2 q = mix(vec2(up - 1.17, a.x + k.x * up), vec2(a.x + k.x * up, up), back); float w = px * (1. + up) + .01, lamp = smoothstep(.055 + w, .055 - w, abs(abs(q.x) - .52)) * smoothstep(.5, .46, abs(fract(q.y / 1.5) - .5)); c = vec3(.62, .60, .54) * air * .85 + vec3(1., .90, .72) * lamp * uLit * 3.4; }
  for (int i = 0; i < 3; i++) { float z = i == 0 ? mix(1.95, 3.9, back) : i == 1 ? mix(1.5, 2.2, back) : mix(.45, .6, back); if (z > up) continue; vec2 q = a + k * z; float s = floor(seed * 91.) + float(i) * 7., m = row(q, back, s, px * (1. + z) + .006) * mix(1., smoothstep(1.16, 1.12, abs(q.x)) * smoothstep(.10, .14, abs(q.x)), back), h = hash(vec2(floor(q.x / mix(.78, .48, back) + .5 * back), s + 3.));
    c = mix(c, mix(vec3(.10, .055, .04), mix(vec3(.30, .07, .06), vec3(.06, .13, .24), step(.5, h)), smoothstep(1.0, .9, q.y)) * air * (.5 + .5 * smoothstep(.2, 1.1, q.y)), m); }
  return c * vec3(.74, .80, .77); }
void main(){
  #ifdef FLEET
  float seed = vI.x, brake = vI.y, fade = vI.z; indoors = vI.w;
  #else
  float seed = .3, brake = uBrake, fade = uFade; indoors = uIn;
  #endif
  if (fade > 0. && ign(gl_FragCoord.xy) < fade) discard;
  vec3 v = normalize(cameraPosition - vP), n = normalize(vN), alb = vA.rgb, glow = vec3(0.); if (dot(n, v) < 0.) n = normalize(n - v * dot(n, v) * 1.02);
  vec3 a = dFdx(n), b = dFdy(n); float wide = min(.18, .4 * (dot(a, a) + dot(b, b))), rough = sqrt(vB.x * vB.x + wide), nv = clamp(dot(n, v), .001, 1.), sun = sunAt(vS) * mix(smoothstep(.12, .6, vAo), 1., uShadePx.w) * (1. - indoors), F = .04 + .96 * pow(1. - nv, 5.) * (1. - wide * 4.4); vec3 r = reflect(-v, n);
  /* on a sharp curve a whole street squeezes into a pixel or two: blur the mirror picture to match, or it sparkles */
  vec3 rx = dFdx(r), ry = dFdy(r); float t = sqrt(.0009 + max(wide, .36 * min(1., sqrt(max(dot(rx, rx), dot(ry, ry))))));
  #ifdef SEE
  /* glass: a bright mirror at a slant, a dark window face on */
  float s = smoothstep(0., .5, vAo); vec3 c = seen(r, t) * F + uSunC * sun * glint(n, v, .05, vec3(.04)); float al = clamp(vB.w + F, 0., 1.); c += alb * (skyLight(n) * (1. - .9 * indoors) + street(vP, n)) * al; c = haze(c, vP); gl_FragColor = vec4(c, al);
  #else
  if (vB.z > 8.5 && vB.z < 9.5) { /* police light bar: red and blue take turns, two quick flashes each */
    float side = step(.5, vUv.x), t = fract(uT * 1.35 + side * .5 + seed), on = step(t, .07) + step(.14, t) * step(t, .21) + step(.28, t) * step(t, .35); alb = mix(vec3(.32, .012, .008), vec3(.008, .03, .36), side); glow = mix(vec3(13., .30, .12), vec3(.16, .75, 15.), side) * (.03 + on); }
  else if (vB.z > 6.5) { alb = texture2D(tPlate, vUv).rgb; alb *= alb; } else if (vB.z > 5.5) { vec3 t = texture2D(tPlate, vUv).rgb; alb = vec3(.01); glow = t * t * (1.2 + 1.6 * uLit); }
  else if (vB.z > 4.5) { glow = inside(vUv, v, n, vP, seed); alb = vec3(.004); }
  else if (vB.z > 3.5) { alb = texture2D(tPlate, vUv).rgb; alb *= alb; } else if (vB.z > 2.5) glow = vec3(5., 5.5, 6.2); else if (vB.z > 1.5) glow = vec3(4.2, 4.1, 3.9) * mix(.15, 1., uLit); else if (vB.z > .5) glow = vec3(3.1, .10, .05) * (.06 + .8 * uLit + brake * 3.4);
  vec3 c = skin(alb, n, v, rough, vA.a, vAo, sun, vB.y);
  if (vB.y > 0.) { float h = hideSpec(nv, vAo, .05); c = c * (1. - F * vB.y) + (seen(r, t) * F * h + uSunC * sun * glint(n, v, max(sqrt(.0009 + wide), .07), vec3(.05))) * vB.y; }
  /* an edge thinner than a pixel must not flash at full sun, or it turns into a row of dots */
  c = min(c, mix(vec3(60.), uSunC * .2 + .25, smoothstep(.03, .15, wide)));
  gl_FragColor = vec4(haze(c + glow, vP), 0.);
  #endif
}`;

/* One small file per car: a header, then places with baked shade, facings, picture spots and triangles. */
export function readModel(b) {
  const n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), v = head.vertices; let o = 4 + n; const P = new Uint16Array(b, o, v * 4); o += v * 8; const N = new Int16Array(b, o, v * 4); o += v * 8; const U = new Uint16Array(b, o, v * 2); o += v * 4; const I = head.wide ? new Uint32Array(b, o, head.indices) : new Uint16Array(b, o, head.indices), { lo, hi } = head;
  const geo = (group, want) => {
    const ps = head.groups[group].filter(p => want(p[0])), nv = ps.reduce((a, p) => a + p[2], 0), ni = ps.reduce((a, p) => a + p[4], 0); if (!ni) return null;
    const pos = new Float32Array(nv * 3), nor = new Int16Array(nv * 4), uv = new Uint16Array(nv * 2), part = new Uint8Array(nv * 4), ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let a = 0, t = 0;
    for (const [name, v0, vn, i0, c] of ps) { const id = NAMES.indexOf(name); for (let i = 0; i < vn; i++) { const q = (v0 + i) * 4; for (let k = 0; k < 3; k++) pos[(a + i) * 3 + k] = lo[k] + P[q + k] / 65535 * (hi[k] - lo[k]); part[(a + i) * 4] = P[q + 3] >> 8; part[(a + i) * 4 + 1] = id; } nor.set(N.subarray(v0 * 4, (v0 + vn) * 4), a * 4); uv.set(U.subarray(v0 * 2, (v0 + vn) * 2), a * 2); for (let i = 0; i < c; i++) ix[t + i] = I[i0 + i] + a; a += vn; t += c; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('part', new THREE.BufferAttribute(part, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); return g;
  };
  const kept = {}, get = (group, tag = '', want = () => true) => kept[group + tag] ||= head.groups[group] ? geo(group, want) : null;
  return { head, get, body: o => get('body', `s${o || ''}`, n => !SEE.has(n) && !(o || '').includes(n)), glass: () => get('body', 'g', n => SEE.has(n)), wheels: () => head.wheels.map(w => ({ ...w, spin: get(w.name), still: get(`${w.name}-still`) })) };
}

/* All the everyday vehicles in one file: a list of where each starts, then the models. */
export function readFleet(b) { const n = new DataView(b).getUint32(0, true), ix = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), out = {}; for (const [k, [o, l]] of Object.entries(ix)) out[k] = readModel(b.slice(4 + n + o, 4 + n + o + l));
  /* the police drive the same SUV, with its own band, name and lights on top */
  if (out.polkit) for (const f of ['', '_far']) { const car = out[`suv${f}`], kit = out[`polkit${f}`], kept = {}; out[`police${f}`] = { ...car, body: o => kept[o || ''] ||= fuse(car.body(o), kit.body()) }; delete out[`polkit${f}`]; } return out; }
function fuse(a, b) {
  const g = new THREE.BufferGeometry(), n = a.attributes.position.count; for (const k of ['position', 'normal', 'uv', 'part']) { const p = a.attributes[k], q = b.attributes[k], t = new p.array.constructor(p.array.length + q.array.length); t.set(p.array); t.set(q.array, p.array.length); g.setAttribute(k, new THREE.BufferAttribute(t, p.itemSize, p.normalized)); }
  const i = a.index.array, j = b.index.array, t = new (n + b.attributes.position.count > 65535 ? Uint32Array : Uint16Array)(i.length + j.length); t.set(i); for (let k = 0; k < j.length; k++) t[i.length + k] = j[k] + n; g.setIndex(new THREE.BufferAttribute(t, 1)); g.computeBoundingSphere(); return g;
}

/* Where a vehicle's head and tail lamps are, [x, y, z] of the one on the right, found from the parts that glow. */
function lampsOf(model) {
  if (model.lamps) return model.lamps; const g = model.body(), P = g.attributes.position.array, A = g.attributes.part.array, sum = { 1: [0, 0, 0, 0], 2: [0, 0, 0, 0] }; g.computeBoundingBox(); const b = g.boundingBox;
  for (let i = 0; i < A.length / 4; i++) { const c = LOOK[NAMES[A[i * 4 + 1]]]?.[4]; if (c !== 1 && c !== 2 && c !== 3) continue; const s = sum[c === 1 ? 1 : 2]; s[0] += Math.abs(P[i * 3]); s[1] += P[i * 3 + 1]; s[2] += P[i * 3 + 2]; s[3]++; }
  const at = (s, x, y, z) => s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : [x, y, z], w = b.max.x; return model.lamps = { back: at(sum[1], w * 0.75, 0.8, b.max.z), front: at(sum[2], w * 0.7, 0.7, b.min.z), wide: w, nose: b.min.z, end: b.max.z };
}
/* Body and four wheels as one piece, each wheel remembering its axle so it can turn while drawn in one go. */
function whole(m) {
  const list = [[m.body(), 0]]; for (const w of m.wheels()) { w.spin.computeBoundingBox(); const r = w.spin.boundingBox.max.y; for (const x of w.x ? [-1, 1] : [1]) list.push([w.spin, { x: x * w.x, y: r, z: w.z, f: x }]); }
  const nv = list.reduce((a, [g]) => a + g.attributes.position.count, 0), ni = list.reduce((a, [g]) => a + g.index.count, 0), P = new Float32Array(nv * 3), N = new Int16Array(nv * 4), U = new Uint16Array(nv * 2), A = new Uint8Array(nv * 4), X = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, t = 0;
  for (const [g, w] of list) { const p = g.attributes.position.array, n = g.attributes.normal.array, c = p.length / 3, s = w ? w.f : 1; for (let i = 0; i < c; i++) { const a = (v + i) * 3; P[a] = p[i * 3] * s + (w ? w.x : 0); P[a + 1] = p[i * 3 + 1] + (w ? w.y : 0); P[a + 2] = p[i * 3 + 2] * s + (w ? w.z : 0); N[(v + i) * 4] = n[i * 4] * s; N[(v + i) * 4 + 1] = n[i * 4 + 1]; N[(v + i) * 4 + 2] = n[i * 4 + 2] * s; if (w) { X[a] = w.y; X[a + 1] = w.z; X[a + 2] = 1; } } U.set(g.attributes.uv.array, v * 2); A.set(g.attributes.part.array, v * 4); const ix = g.index.array; for (let i = 0; i < ix.length; i++) I[t + i] = ix[i] + v; v += c; t += ix.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setAttribute('part', new THREE.BufferAttribute(A, 4, true)); g.setAttribute('axle', new THREE.BufferAttribute(X, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}

const HUES = ['#e9e7e1', '#b9bdc2', '#7b1f26', '#24477c', '#3b3f45', '#a8482a', '#dedcd6', '#2a5a4c', '#c9b98f', '#17191d', '#8a1418', '#6d7278'], WHITE = ['MH 01 BT 4412', 'MH 02 DN 7306', 'MH 03 CK 1985', 'MH 04 GE 2210', 'MH 43 AR 9071', 'MH 01 CV 0786', 'MH 12 PF 5540', 'MH 02 EX 3129'], YELLOW = ['MH 01 BD 6624', 'MH 01 AT 8120', 'MH 02 BQ 2357', 'MH 04 LA 5036'];
const BOARDS = ['132  Colaba', '66  Sion', '1 LTD  Mahim', '33  Worli', 'TAXI', '203  Juhu', '505  Vashi', 'TAXI', '24  Belapur', '71  Nerul', '65  Thane Stn', '80  Kolshet', 'मुंबई - चिपळूण', 'मुंबई - लोणावळा', 'पनवेल - महाड', 'ठाणे - शहापूर'];
const ADS = [['#0f6e6a', '#ffffff', 'Chhatri House', 'Umbrellas. June to September.'], ['#7a1f4b', '#ffe9c7', 'Masala & Sons', 'Since your nani was young'], ['#14305c', '#ffffff', 'Kala Ghoda Books', 'Read more. Honk less.'], ['#c75b12', '#fff6e6', 'Irani Chai', 'One more cup, please'], ['#2d5a1e', '#f4ffe8', 'Alphonso Direct', 'Ratnagiri to your door'], ['#101114', '#f6b90f', 'Mumbai Raftaar', 'Race you to Chowpatty']];
const TAILS = [['#e9a413', '#a3161a', '#1c5a34', 'HORN OK PLEASE', 'धीरे चलो, घर पर कोई है'], ['#17508f', '#ffd24a', '#c8201c', 'HORN OK PLEASE', 'Use dipper at night'], ['#a8201c', '#fff1c9', '#f0b429', 'AWAAZ DO', 'फिर मिलेंगे'], ['#1d6b45', '#ffe28a', '#d9411e', 'HORN OK PLEASE', 'माझी मुंबई'], ['#d9601a', '#fff6e0', '#123a6b', 'OK BYE BYE', 'Keep distance, keep friends'], ['#5b2a7a', '#ffd76a', '#1c8a7a', 'HORN OK PLEASE', 'आईचा आशीर्वाद']];
const NAMES_ = [['#f2efe4', '#123a6b', 'KONKAN LINES'], ['#f2efe4', '#0d5c87', 'पाणी  WATER'], ['#123a6b', '#f2efe4', 'DECCAN CARGO'], ['#f2efe4', '#7a1a16', 'ARABIAN STAR']];
/* Body colour and trim colour for each kind, and which boards and plates it may carry. */
const DRESS = { taxi: [[['#121214', '#f0b21c']], [4], 1], bus: [[['#b5121a', '#f0b21c']], [0, 1, 2, 3, 5], 1], ddbus: [[['#b5121a', '#f0b21c']], [0, 1, 2, 3], 1], nmmt: [[['#1f86a3', '#f2f0e8']], [6, 8, 9], 1], tmt: [[['#dcd8c9', '#2e8b57']], [10, 11], 1], st: [[['#a3191b', '#efdfae']], [12, 13, 14, 15], 1], auto: [[['#141416', '#e3a913'], ['#16211a', '#e3a913'], ['#141416', '#e3a913']], [4], 1],
  tempo: [[['#e6e3da', '#c8351f'], ['#d9a514', '#a3161a'], ['#2a68a8', '#f0ead6'], ['#c9ccce', '#1d5f9c']], [4], 1], truck: [[['#d2611a', '#f0c24a'], ['#1f5fa8', '#f0b429'], ['#a3221c', '#f0c24a'], ['#1e7a4a', '#f3dc9a'], ['#dda01c', '#a3221c']], [4], 1], tanker: [[['#2f7fc0', '#e9e3d3'], ['#3a8f8a', '#e0812a'], ['#c9c6bb', '#1f5fa8']], [4], 1, [1]], trailer: [[['#9a3a24', '#e6e3da'], ['#215a94', '#e3a913'], ['#28694e', '#e6e3da'], ['#70737a', '#c8351f'], ['#a8792a', '#24477c']], [4], 1, [0, 2, 3]], police: [[['#eef0ee', '#f0b21c']], [4], 0] };
/* One picture with every plate, route board, poster, lorry tail and company name. */
function wall() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 2048; const x = c.getContext('2d'), say = (t, X, Y, w, size, hue, f = 'Teko') => { x.font = `700 ${size}px ${f}, Mukta, sans-serif`; x.fillStyle = hue; x.fillText(t, X, Y, w); }, hindi = t => /[\u0900-\u097f]/.test(t) ? 'Mukta' : 'Teko'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 2048);
  [...WHITE, ...YELLOW].forEach((t, i) => { const X = i % 4 * 256, Y = (i >> 2) * 64; x.fillStyle = i < 8 ? '#f2f2ec' : '#f4b81a'; x.fillRect(X, Y, 256, 64); x.strokeStyle = '#1a1a1a'; x.lineWidth = 3; x.strokeRect(X + 4, Y + 4, 248, 56); say(t, X + 128, Y + 36, 232, 52, '#141416'); });
  BOARDS.forEach((t, i) => { const X = i % 2 * 512, Y = 192 + (i >> 1) * 96, h = hindi(t); if (t === 'TAXI') { x.fillStyle = '#f3e6b2'; x.fillRect(X, Y, 512, 96); say(t, X + 256, Y + 54, 400, 96, '#16161a'); } else { x.fillStyle = '#0a0a0b'; x.fillRect(X, Y, 512, 96); say(t, X + 256, Y + (h === 'Teko' ? 54 : 50), 470, h === 'Teko' ? 84 : 60, '#ff9d1e', h); } });
  ADS.forEach(([bg, fg, a, b], i) => { const X = i % 2 * 512, Y = 960 + (i >> 1) * 128; x.fillStyle = bg; x.fillRect(X, Y, 512, 128); say(a, X + 256, Y + 50, 470, 78, fg); say(b, X + 256, Y + 102, 470, 30, fg, 'Mukta'); });
  TAILS.forEach(([bg, fg, two, a, b], i) => { const X = i % 2 * 512, Y = 1344 + (i >> 1) * 160; x.fillStyle = bg; x.fillRect(X, Y, 512, 160); x.lineWidth = 9; x.strokeStyle = two; x.strokeRect(X + 10, Y + 9, 492, 142); x.lineWidth = 2; x.strokeStyle = fg; x.strokeRect(X + 20, Y + 19, 472, 122);
    for (const q of [62, 450]) { for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4; x.fillStyle = k % 2 ? two : fg; x.beginPath(); x.ellipse(X + q + Math.cos(t) * 15, Y + 112 + Math.sin(t) * 15, 11, 7, t, 0, 7); x.fill(); } x.fillStyle = bg; x.beginPath(); x.arc(X + q, Y + 112, 7, 0, 7); x.fill(); } say(a, X + 256, Y + 64, 440, 74, fg); say(b, X + 256, Y + 114, 290, 26, fg, 'Mukta'); });
  NAMES_.forEach(([bg, fg, a], i) => { const X = i % 2 * 512, Y = 1824 + (i >> 1) * 80; x.fillStyle = bg; x.fillRect(X, Y, 512, 80); say(a, X + 256, Y + (hindi(a) === 'Teko' ? 46 : 44), 480, hindi(a) === 'Teko' ? 84 : 58, fg, hindi(a)); });
  badge(x, 0, 1984, 512, 64); const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; return t;
}
function badge(x, X, Y, w, h) { x.fillStyle = '#0c2a6e'; x.fillRect(X, Y, w, h); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${h * 1.02}px Teko, sans-serif`; x.fillText('POLICE', X + w * 0.27, Y + h * 0.57, w * 0.44); x.font = `700 ${h * 0.74}px Mukta, sans-serif`; x.fillStyle = '#f6c21c'; x.fillText('पोलीस', X + w * 0.76, Y + h * 0.52, w * 0.38); }

const BODY = { nmmt: 'bus', tmt: 'bus' };
/* Every car, cab and bus on the road, drawn together: full close up, simple further away. */
export class Fleet {
  constructor(models) {
    this.own = []; const u = { ...G, uA: { value: lookA() }, uB: { value: lookB() }, uFade: { value: 0 }, uBrake: { value: 0 }, uSelf: { value: 0 }, tPlate: { value: wall() }, uLive: { value: null }, uNear: { value: 0 } }; this.mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, defines: { FLEET: '' } }); this.group = new THREE.Group(); this.kinds = {}; this.v = new THREE.Vector3();
    this.add(models);
  }
  /* Newly loaded vehicles. Town buses share one body and differ in colour and boards. */
  add(models) { for (const k of Object.keys(models).filter(k => !k.endsWith('_far') && !this.kinds[k])) { const near = whole(models[k]), far = whole(models[`${k}_far`]), W = models[k].wheels().at(-1); this.kinds[k] = { lamps: lampsOf(models[k]), r: W.spin.boundingBox.max.y, near: this.herd(near, 12), far: this.herd(far, 40), seen: this.herd(far, 12, true) }; }
  }
  herd(geo, n, mirror = false) { const g = geo.clone(); for (const a of ['iA', 'iB', 'iC']) { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(a, b); } const m = new THREE.InstancedMesh(g, this.mat, n); m.frustumCulled = false; m.count = 0; m.max = n; m.castShadow = !mirror; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (mirror) m.layers.set(2); this.group.add(m); this.own.push(m, g); return m; }
  has(kind) { return (BODY[kind] || kind) in this.kinds; }
  lamps(kind) { return this.kinds[BODY[kind] || kind].lamps; }
  /* A stand-in the game can move about; the drawing happens here. */
  proxy(kind, v) { const o = new THREE.Group(); o.userData = { real: true, fleet: kind, v }; return o; }
  draw(list, cam, near, dt) {
    for (const k of Object.values(this.kinds)) for (const h of ['near', 'far', 'seen']) k[h].count = 0; const e = cam.position, d = cam.getWorldDirection(this.v), dx = d.x, dz = d.z;
    for (const o of list) {
      if (!o.visible || !o.parent) continue; const u = o.userData, K = this.kinds[BODY[u.fleet] || u.fleet], x = o.position.x - e.x, z = o.position.z - e.z, l = Math.hypot(x, z); if (!u.rgb) { const q = n => (Math.random() * n) | 0, [sets, boards, yellow, names] = DRESS[u.fleet] || [null, [4], 0], [a, b] = sets ? sets[q(sets.length)] : [HUES[q(HUES.length)], '#f0b21c']; u.seed = Math.random(); u.cell = [yellow ? 8 + q(4) : q(8), boards[q(boards.length)], names ? names[q(names.length)] : q(6), parseInt(b.slice(1), 16)]; u.rgb = deep(a); u.roll = 0; }
      if (u.px !== undefined) { const m = Math.hypot(o.position.x - u.px, o.position.z - u.pz); if (m < 6) { u.roll -= m / K.r; const v = dt > 0 ? m / dt : 0; u.brake = (u.brake || 0) * 0.9 + (u.was - v > 0.12 && dt > 0 ? 0.1 : 0); u.was = v; } } u.px = o.position.x; u.pz = o.position.z;
      if (l > 620) continue; o.updateMatrix(); const ahead = x * dx + z * dz; if (ahead > -16 || l < 30) this.put(l < near ? K.near : K.far, o, u); if (l < 45) this.put(K.seen, o, u);
    }
    for (const k of Object.values(this.kinds)) for (const h of ['near', 'far', 'seen']) { const m = k[h]; m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; for (const a of ['iA', 'iB', 'iC']) m.geometry.attributes[a].needsUpdate = true; } }
  }
  put(m, o, u) { const i = m.count; if (i >= m.max) return; m.count++; o.matrix.toArray(m.instanceMatrix.array, i * 16); const g = m.geometry.attributes; g.iA.setXYZW(i, ...u.rgb, u.seed); g.iB.setXYZW(i, u.roll % 6.2831853, Math.min(1, u.brake || 0), [0, 0.3, 0.55, 0.78][u.veil || 0], u.dark || 0); g.iC.setXYZW(i, ...u.cell); }
  dispose() { for (const o of this.own) o.dispose(); this.mat.dispose(); this.group.removeFromParent(); }
}

/* Indian number plate: MH 01 over BR 0007. */
function plateOf(text = 'MH 01|BR 0007') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f4f4ef'; x.fillRect(0, 0, 512, 128); x.strokeStyle = '#1a1a1a'; x.lineWidth = 6; x.strokeRect(7, 7, 498, 114); x.fillStyle = '#1c3f94'; x.fillRect(18, 60, 34, 44); x.fillStyle = '#fff'; x.font = '700 17px Mukta, sans-serif'; x.textAlign = 'center'; x.fillText('IND', 35, 98); x.fillStyle = '#141416'; x.font = '700 104px Teko, sans-serif'; x.textBaseline = 'middle'; x.fillText(text.replace('|', ' '), 278, 72, 430); badge(x, 0, 128, 512, 128);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
/* Swap between the full and the simpler model. */
export function thin(o, on) { const u = o.userData; if (!u.swaps || u.thin === on) return; u.thin = on; for (const [m, a, b] of u.swaps) m.geometry = on ? b : a; }
const LIN = new THREE.Color(), rgb = c => { LIN.set(c); return [LIN.r, LIN.g, LIN.b]; };

const deep = c => rgb(c).map(x => x * 0.72);
const lookA = (paint = LOOK.paint[0]) => NAMES.map(n => { const [c, m] = LOOK[n]; return new THREE.Vector4(...(n === 'paint' ? deep(paint) : rgb(c)), m); }), lookB = () => NAMES.map(n => { const l = LOOK[n]; return new THREE.Vector4(l[2], l[3], l[4], n === 'glass' ? 0.86 : n === 'lens' ? 0.12 : 0); });

/* A car you can steer: body, glass and wheels move on their own. leave: parts not wanted. less: a simpler model of the same car, for far away and for weak phones. */
export function makeRealCar(model, { paint = '#d9252a', plateText, self = true, size, leave = '', roof, less } = {}) {
  const own = { uA: { value: lookA(paint) }, uB: { value: lookB() }, uFade: { value: 0 }, uBrake: { value: 0 }, uIn: { value: 0 }, uSelf: { value: self ? 1 : 0 }, tPlate: { value: plateOf(plateText) }, ...carLight }, u = { ...G, ...own }; if (roof) { own.uA.value[NAMES.indexOf('paint2')].set(...rgb(roof), 0.1); own.uA.value[NAMES.indexOf('tarp')].set(...rgb(roof), 0); }
  const solid = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }), clear = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, defines: { SEE: '' }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const g = new THREE.Group(), shell = new THREE.Group(), body = new THREE.Mesh(model.body(leave), solid), pane = model.glass(), wheels = [], thin = less?.wheels(), swaps = less ? [[body, body.geometry, less.body(leave)]] : [], o = { L: 4.4, W: 1.9, H: 1.12, r: 0.35, tyre: 0.32, tail: 0.6, ...size }; body.castShadow = body.receiveShadow = true; shell.add(body); if (pane) { const glass = new THREE.Mesh(pane, clear); glass.renderOrder = 2; shell.add(glass); } g.add(shell);
  for (const [i, w] of model.wheels().entries()) { w.spin.computeBoundingBox(); const r = o.r = w.spin.boundingBox.max.y; for (const x of [-1, 1]) { const turn = new THREE.Group(), m = new THREE.Mesh(w.spin, solid), side = new THREE.Group(), roll = new THREE.Group(); if (thin?.[i]?.spin) swaps.push([m, w.spin, thin[i].spin]); side.rotation.y = x < 0 ? Math.PI : 0; m.castShadow = true; turn.position.set(x * (w.x || 0.972 - w.w / 2), r, w.z); roll.add(side); side.add(m); turn.add(roll); if (w.still) { const keep = new THREE.Group(); keep.rotation.y = x < 0 ? Math.PI : 0; keep.add(new THREE.Mesh(w.still, solid)); turn.add(keep); } g.add(turn); wheels.push({ turn, m: roll, front: w.z < 0 }); } }
  g.userData = { car: true, real: true, shell, wheels, o, lamps: lampsOf(model), mats: [solid, clear], brake: own.uBrake, inside: own.uIn, swaps, thin: false }; return g;
}

/* A bike and its rider. The fork turns about its own slanted axis, the wheels roll inside it, and the rider and the head are free to move. */
export function makeRealBike(model, { paint = '#d9252a', accent, jacket = '#2b2f38', helmet = '#f7f3ea', plateText, self = true, less } = {}) {
  const own = { uA: { value: lookA(paint) }, uB: { value: lookB() }, uFade: { value: 0 }, uBrake: { value: 0 }, uIn: { value: 0 }, uSelf: { value: self ? 1 : 0 }, tPlate: { value: plateOf(plateText) }, ...carLight }, u = { ...G, ...own }, hue = (n, c, k = 1) => { const a = own.uA.value[NAMES.indexOf(n)], [r, g, b] = rgb(c); a.set(r * k, g * k, b * k, a.w); }; hue('paint2', accent || '#f0b21c'); hue('jacket', jacket); hue('jacket2', jacket, 0.3); hue('helmet', helmet, 0.9); hue('band', paint, 0.85);
  const solid = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }), clear = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, defines: { SEE: '' }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const g = new THREE.Group(), { at, axis, tail } = model.head.bike, swaps = [], lean = new THREE.Vector3(...axis), part = (name, into, geo = model.get(name), thin = less?.get(name)) => { const m = new THREE.Mesh(geo, solid); m.castShadow = m.receiveShadow = true; if (thin) swaps.push([m, geo, thin]); into.add(m); return m; }, place = (o, a) => { o.position.set(...a); return o; };
  part('body', g, model.body(), less?.body()); const pane = model.glass(); if (pane) { const m = new THREE.Mesh(pane, clear); m.renderOrder = 2; g.add(m); }
  const steer = place(new THREE.Group(), at.steer), front = new THREE.Group(), wr = place(new THREE.Group(), at.rear), rider = new THREE.Group(), head = place(new THREE.Group(), at.head); part('steer', steer); part('front', front); steer.add(front); part('rear', wr); part('rider', rider); part('head', head); head.rotation.order = 'YXZ'; rider.add(head); g.add(steer, wr, rider);
  /* the game turns the wheel as if it stood upright; here that turn goes to the whole fork */
  let y = 0; const wf = { rotation: { get x() { return front.rotation.x; }, set x(v) { front.rotation.x = v; }, get y() { return y; }, set y(v) { y = v; steer.quaternion.setFromAxisAngle(lean, v); } } };
  g.userData = { real: true, bike: true, wf, wr, rider, head, tail, lamps: lampsOf(model), mats: [solid, clear], brake: own.uBrake, inside: own.uIn, swaps, thin: false }; return g;
}
