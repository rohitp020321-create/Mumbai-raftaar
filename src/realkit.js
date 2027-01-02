/* The kit all remade roads are built from: surfaces pulled along the road, photo materials, buildings and street things drawn many times over, lamp glows, and sun that follows you. */
import * as THREE from '../vendor/three.js';
import { G, LIB, mat } from './realgl.js';
import { STEP } from './track.js';
import { rng } from './sim.js';
import { AIR } from './geo.js';

export const CHUNK = 200;
export const UP = new THREE.Vector3(0, 1, 0);

/* Collects one kind of surface for one stretch of road. */
export class Sheet {
  constructor() { this.p = []; this.n = []; this.u = []; this.t = []; this.i = []; this.c = 0; }
  v(x, y, z, a, b, c, u, w, t, ao) { this.p.push(x, y, z); this.n.push(a * 32767, b * 32767, c * 32767, 0); this.u.push(u, w); this.t.push(t[0] * 255, t[1] * 255, t[2] * 255, ao * 255); return this.c++; }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(this.n), 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(Uint8ClampedArray.from(this.t)), 4, true)); if (this.m) g.setAttribute('mark', new THREE.BufferAttribute(new Uint8Array(this.m), 4, true)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

/* ---------- surfaces ---------- */
/* Warm light from the rows of street lamps: how much reaches a point s metres along and x metres across. */
export const POOL = `uniform vec4 uRoad; float pool(float x, float s, float row, float shift){ float d = mod(s + shift + 13.5, 27.) - 13.5, a = x - row, k = 70. / (70. + d * d + a * a * 1.3); return k * k * k; }
vec3 lamps(float x, float s){ return uLamp * uLit * (pool(x, s, -uRoad.x + 1.3, 0.) + pool(x, s, uRoad.z - 2., 14.) + pool(x, s, uRoad.z + 2., 14.) + pool(x, s, uRoad.w - 1.3, 0.)); }`;
export const STONE = `uniform sampler2D tC, tN; uniform vec4 uS; uniform float uStripe; void main(){
  vec3 v = normalize(cameraPosition - vP), n = normalize(vN); vec2 q = vUv * uS.x; vec3 c = texture2D(tC, q).rgb, b = texture2D(tN, q).rgb, wide = texture2D(tC, vUv * uS.x * .173 + .41).rgb; c *= mix(vec3(1.), wide / max(dot(wide, vec3(.333)), .02), .0) * (.62 + .38 * dot(wide, vec3(.333)) / uS.w);
  vec3 alb = c * vT.rgb; if (uStripe > .0) { float d = step(.5, fract(vUv.y / uStripe)), worn = smoothstep(.30, .46, c.g + .10 * b.b); alb = mix(c * .55, mix(vec3(.022), vec3(.60, .37, .035), d), worn * .92); }
  float rough = clamp(uS.y - (b.b - .5) * .5, .25, 1.); n = bump(n, vP, q, (b.rg - .5) * 2. * uS.z / (1. + length(cameraPosition - vP) * .02)); gl_FragColor = vec4(haze(shine(alb, n, v, rough, 0., vT.a, sunAt(vS)), vP), 1.); }`;
export const SEA = `uniform sampler2D tN; void main(){ vec3 d = vP - cameraPosition; float l = length(d); vec3 v = -d / l; vec2 p = vP.xz; float calm = 1. / (1. + l * .006);
  vec3 a = texture2D(tN, p * .047 + vec2(uT * .013, uT * .009)).rgb, b = texture2D(tN, p * .0131 + vec2(-uT * .0045, uT * .0062)).rgb, c = texture2D(tN, p * .21 + vec2(uT * .035, -uT * .028)).rgb;
  vec2 s = (a.rg - .5) * .55 + (b.rg - .5) * .75 + (c.rg - .5) * .35 * calm; s *= mix(.55, 1., calm); vec3 n = normalize(vec3(s.x, 1., s.y)); float nv = max(dot(n, v), .02), F = .02 + .98 * pow(1. - nv, 5.); vec3 r = reflect(-v, n), up = skyLight(vec3(0., 1., 0.)), deep = vec3(.010, .030, .036) * up * 1.6; r.y = abs(r.y) + .02;
  #ifdef OPEN
  /* far out one sees the faces of the waves that lean this way: they mirror a higher, bluer sky, and less of it */
  float far = 1. - calm; F = .02 + .98 * pow(1. - max(nv, .07 + .17 * far), 5.); r.y += .20 * far; deep = mix(vec3(.010, .034, .042), vec3(.011, .044, .064), far) * up * 1.9;
  #endif
  r = normalize(r); vec3 col = mix(deep, mirror(r, .12 + .30 * (1. - calm)), F); col += uSunC * glint(n, v, .16 + .12 * (1. - calm), vec3(.02)) * .8;
  float foam = smoothstep(.60, .80, a.b * .6 + b.b * .5) * calm; col = mix(col, vec3(.55) * skyLight(vec3(0., 1., 0.)), foam * .35);
  #ifdef OPEN
  gl_FragColor = vec4(haze(col, cameraPosition + d * mix(1., .5, far)), 1.); }
  #else
  gl_FragColor = vec4(haze(col, vP), 1.); }
  #endif`;

/* Buildings, lamps, people and street furniture. mark: kind, window number.
   kinds: 0 plaster, 1 window picture, 2 plain paint, 3 tower wall, 4 lamp, 5 metal, 6 bark, 7 leaves (own material), 8 shirt, 9 trousers, 10 skin, 11 hair and shoes, 12 printed board, 13 gold, 14 water.
   Only with FRONTS, the buildings of the other roads: 15 glass wall, 16 shop board, 17 roof tiles, 18 cut stone, 19 corrugated sheet, 20 second paint, 21 coloured light. Each copy can have a paint of its own. */
export const HOUSEV = `uniform mat4 uShadeM; uniform float uT; attribute vec4 tint, mark; varying vec3 vP, vN, vS; varying vec2 vUv; varying vec4 vT, vM;
#ifdef BLOOM
varying vec3 vB;
#endif
void main(){ mat4 m = modelMatrix; vec2 o = vec2(.37, .71);
  #ifdef USE_INSTANCING
  m = m * instanceMatrix; o = m[3].xz;
  #endif
  vec4 w = m * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(m) * normal); vUv = uv; vT = vec4(tint.rgb * tint.rgb, tint.a);
  #ifdef USE_INSTANCING_COLOR
  #ifdef BLOOM
  vB = instanceColor;
  #elif defined(HUES)
  vT.rgb *= instanceColor;
  #endif
  float k_ = mark.x * 255.; if (k_ < 1.5 || abs(k_ - 3.) < .5 || abs(k_ - 15.) < .5 || k_ > 19.5 || (abs(k_ - 18.) < .5 && mark.y < .002)) vT.rgb *= instanceColor;
  #endif
  #ifndef WIND
  if (mark.y * 255. > 98.5 && mark.y * 255. < 99.5 && mark.x < .021) { w.xyz += vN * distance(cameraPosition, vP) * .0007; vP = w.xyz; } /* ropes: never thinner than the screen can show */
  #endif
  #ifdef WIND
  float k = uv.x * uv.x * WIND; w.xyz += k * vec3(sin(uT * 1.7 + w.z * .31 + w.y * .8), sin(uT * 2.3 + w.x * .53 + uv.x * 3.) * .7, cos(uT * 1.3 + w.x * .27 + w.y * .6)); vP = w.xyz;
  #endif
  vM = vec4(mark.xy * 255., fract(o * vec2(.01371, .02917))); vS = (uShadeM * vec4(vP + vN * .08, 1.)).xyz; gl_Position = projectionMatrix * (viewMatrix * w); }`;
export const HOUSE = `uniform sampler2D tC, tW, tL, tP; uniform vec4 uTower[3]; varying vec4 vM;
#ifdef FRONTS
uniform sampler2D tS;
/* A line a metres to each side of d = 0, never thinner than what the screen can show. */
vec3 warmth(float a){ return fract(a * 7.3) < .55 ? vec3(1., .78, .50) : vec3(.78, .90, 1.); }
float bar(float d, float a, float w){ return clamp((a - d) / max(w, 1e-4) + .5, 0., 1.); }
/* Pierced stone, below zero where it is open: a lattice of stars, balusters, four-lobed openings, rows of pointed niches. */
float pierce(vec2 k, float id){ vec2 f = fract(k) - .5, a = abs(f); float y = f.y + .5; return id < .5 ? min(max(a.x, a.y), (a.x + a.y) * .7071) - .30 : id < 1.5 ? .13 + .19 * smoothstep(.02, .30, y) * smoothstep(.74, .34, y) + .14 * smoothstep(.80, .98, y) - a.x : id < 2.5 ? min(length(a - vec2(.15, 0.)), length(a - vec2(0., .15))) - .16 : max(max(a.x - .30, .07 - y), length(vec2(a.x + .16, max(y - .50, 0.))) - .46); }
float grime(vec2 q, float seed){ float s = dot(texture2D(tC, vec2(q.x / 5.3, q.y / 37.) + seed * .1).rgb, vec3(1.5)), g = dot(texture2D(tC, q / 19. + seed * .07).rgb, vec3(1.5)); return smoothstep(.5, 1.2, s) * .6 + smoothstep(.45, 1.25, g) * .4; }
#endif
const vec3 SHIRT[10] = vec3[10](vec3(.72, .70, .66), vec3(.10, .24, .48), vec3(.50, .04, .04), vec3(.62, .36, .04), vec3(.025, .025, .03), vec3(.05, .26, .17), vec3(.58, .16, .30), vec3(.30, .44, .58), vec3(.70, .48, .28), vec3(.20, .07, .28));
const vec3 TROUSER[5] = vec3[5](vec3(.035, .05, .10), vec3(.02, .02, .022), vec3(.30, .24, .15), vec3(.11, .11, .12), vec3(.07, .11, .20));
void main(){
  vec3 v = normalize(cameraPosition - vP), n = normalize(vN), alb, glow = vec3(0.); float kind = floor(vM.x + .5), id = floor(vM.y + .5), seed = vM.z * 97. + vM.w * 31., glass = 0., rough = .86, metal = 0., ao = vT.a, sun = sunAt(vS);
  if (kind == 1. || kind == 3.) { vec3 c, l; vec2 cell = vec2(0.);
    #ifdef FRONTS
    vec2 tq = vUv * 2.;
    #else
    vec2 tq = vUv;
    #endif
    if (kind == 3.) { vec4 t = uTower[int(id)]; vec2 k = tq / vec2(12.8, 6.4), f = fract(k), dx = dFdx(k) * t.zw, dy = dFdy(k) * t.zw; cell = floor(tq / 3.2) + 7.; f = vec2(t.x + f.x * t.z, 1. - t.y + f.y * t.w); c = textureGrad(tW, f, dx, dy).rgb; l = textureGrad(tL, f, dx, dy).rgb; }
    else { vec2 h = vUv / 32., q = vec2(h.x, 1. - h.y); c = texture2D(tW, q).rgb; l = texture2D(tL, q).rgb;
      #ifndef FRONTS
      if (h.y > .6 && h.x < (h.y > .8 ? .8 : .4)) cell = floor(h * 10.) + 3.;
      #endif
    }
    #ifdef FRONTS
    alb = c * mix(vec3(1.), vT.rgb * (kind == 1. ? 1. : .8) + (kind == 1. ? 0. : .2), kind == 1. ? l.b : 1. - l.g) * .94; if (kind == 1.) alb *= mix(1., .80 + .24 * grime(vP.xz + vP.y * vec2(.1, 1.), seed), l.b);
    #else
    alb = c * mix(vec3(1.), vT.rgb, .8) * .9;
    #endif
    glass = l.g; rough = mix(.8, .3, glass); float a = hash(vec2(id + cell.x * 3.1, seed + cell.y * 1.7)), b = hash(vec2(seed + cell.x, id * 1.3 + cell.y * 2.3)); vec3 warm = b < .62 ? vec3(1., .56, .22) : b < .86 ? vec3(1., .74, .46) : vec3(.72, .86, 1.);
    glow = warm * pow(l.r, 2.2) * step(a, .46) * (.5 + .9 * hash(vec2(a, b))) * uLit * 3.4;
    #ifdef FRONTS
    if (kind == 1. && id > 250.5) glow = mix(vec3(1., .74, .46), vec3(.80, .90, 1.), step(.62, b)) * pow(l.r, 2.2) * (uLit * 3.2 + .16);   /* shops and lobbies keep their lights on */
    #endif
    }
  #ifdef FRONTS
  else if (kind == 0. || kind == 20.) { vec2 q = vUv * 2.; vec3 paint = vT.rgb; if (kind == 20.) { float h = hash(vec2(seed, 3.7)); paint = h < .42 ? vec3(.74, .72, .66) : h < .74 ? vT.rgb * vec3(.46, .42, .38) : mix(vT.rgb, vec3(.34, .12, .06), .7); }
    float fine = dot(texture2D(tC, q / 2.9).rgb, vec3(1.5)), g = grime(q, seed); alb = paint * .76 * mix(1., fine, .5) * mix(vec3(.50, .49, .47), vec3(1.04), g); }
  else if (kind == 15.) { /* a wall of glass: panes that each lean a hair differently, floor bands between, rooms behind */
    vec2 q = vUv * 2., P = id < 1.5 ? vec2(1.6, 3.6) : vec2(1.28, 3.6), c = floor(q / P), f = q - c * P, w = fwidth(q); if (id > 2.5) { P = vec2(1.6, 40.); c = vec2(floor(q.x / P.x), 0.); f = vec2(q.x - c.x * P.x, 2.); }
    float band = id > 2.5 ? 0. : bar(f.y, .95, w.y), far = smoothstep(.35, .9, max(w.x / P.x, w.y / P.y)), line = max(bar(min(f.x, P.x - f.x), .035, w.x), id > 2.5 ? 0. : max(bar(min(f.y, P.y - f.y), .04, w.y), bar(abs(f.y - .95), .03, w.y))); line *= 1. - far * .75; band = mix(band, .26, far);
    vec2 room = vec2(floor(c.x / 3.) + id * 7., c.y); float a = hash(room + seed), b = hash(c + seed * 3.1), blind = mix(step(b, .24) * step(1.6 + a * 1.4, f.y), .11, far) * (1. - band), blur = smoothstep(.3, .95, max(w.x / (3. * P.x), w.y / P.y));
    vec3 tone = id < .5 ? vec3(.050, .075, .095) : id < 1.5 ? vec3(.045, .085, .070) : id < 2.5 ? vec3(.085, .065, .045) : vec3(.10, .15, .16), frame = id < 1.5 ? vec3(.30, .32, .33) : vec3(.05, .05, .052);
    alb = mix(mix(vec3(.022, .026, .030), vec3(.26, .25, .22), blind * .8), tone * vT.rgb * 1.5, band); alb = mix(alb, frame, line);
    vec3 m = normalize(n + (vec3(hash(c + 3.1 + seed), hash(c + 7.7 + seed), hash(c + 1.3 + seed)) - .5) * .022 * (1. - far)); float nv = max(dot(m, v), .02), F = mix(.20, 1., pow(1. - nv, 5.)); vec3 tint_ = mix(vec3(1.), vT.rgb * 1.25, .55);
    vec3 r = reflect(-v, m); r.y = max(r.y, -.25); glow = mix(warmth(a) * step(a, .40) * (.5 + .7 * mix(b, .5, far)), vec3(.90, .83, .74) * .34, blur) * (1. - band) * (1. - line) * mix(.25 + .75 * smoothstep(.6, 3.3, f.y), .66, far) * uLit * .62;
    vec3 c2 = alb * (skyLight(n) * ao + uSunC * sun * max(dot(n, uSun), 0.) * .5) + mirror(r, .05) * tint_ * F * (1. - line * .8) * (.30 + .70 * ao) + uSunC * sun * glint(m, v, .13, vec3(.16)) * (1. - line) * .8 + glow + alb * street(vP, n) * ao; gl_FragColor = vec4(haze(c2, vP), 1.); return; }
  else if (kind == 16.) { /* a shop board, another one for every shop */
    vec2 q = vUv * 2., dx = dFdx(q) / vec2(4., 8.), dy = dFdy(q) / vec2(4., 8.); float k = id > 250.5 ? 26. + floor(hash(vec2(seed, 2.3)) * 5.99) : floor(hash(vec2(seed + id * .37, id * 1.7)) * 25.99); vec2 u = (vec2(mod(k, 4.), floor(k / 4.)) + vec2(clamp(q.x, .004, .996), 1. - clamp(q.y, .01, .99))) / vec2(4., 8.); vec3 t = textureGrad(tS, vec2(u.x, 1. - u.y), dx, -dy).rgb; alb = t * t * .8; rough = .5; glow = alb * uLit * (.35 + 1.6 * step(hash(vec2(id, seed)), .6)); }
  else if (kind == 17.) { /* Mangalore tiles: every row lies over the one below */
    vec2 q = vUv * 2. / vec2(.235, .33), c = floor(q), f = fract(q); float far = smoothstep(.25, .9, max(fwidth(q.x), fwidth(q.y))), rise = sin(f.x * PI), t = hash(c + seed), moss = smoothstep(.75, 1.25, dot(texture2D(tC, vUv * .21 + seed * .1).rgb, vec3(1.5)));
    alb = vT.rgb * mix(vec3(.62, .58, .60), vec3(1.2, 1.1, 1.), t) * mix(.50, 1.1, smoothstep(0., .7, rise)) * mix(.45, 1., smoothstep(0., .16, f.y)); alb = mix(alb, vT.rgb * .78, far); alb = mix(mix(alb, vec3(.030, .034, .022), .62), alb, moss); n = bump(n, vP, vUv, vec2(-cos(f.x * PI) * .75, .22) * (1. - far)); rough = .8; }
  else if (kind == 18.) { /* cut stone in courses */
    vec2 B = id < .5 ? vec2(.84, .42) : vec2(.40, .21), q = vUv * 2., k; float row = floor(q.y / B.y); k = vec2(q.x / B.x + mod(row, 2.) * .5 + hash(vec2(row, 4.)) * .2, q.y / B.y); vec2 c = floor(k), f = fract(k) * B, w = fwidth(q); float far = smoothstep(.2, .7, max(w.x / B.x, w.y / B.y)), d = min(min(f.x, B.x - f.x), min(f.y, B.y - f.y)), joint = bar(d, .011, max(w.x, w.y)) * (1. - far), t = hash(c), u = hash(c + 17.), g = grime(q, seed);
    float grain = dot(texture2D(tC, q / 1.7 + t).rgb, vec3(1.5)); alb = vT.rgb * mix(mix(vec3(.66, .63, .62), vec3(1.16, 1.10, 1.), t), vec3(.92, .88, .83), far) * mix(vec3(1.), vec3(.86, .92, 1.02), u * .5) * mix(.62, 1.12, grain) * mix(.52, 1.05, g); alb = mix(alb, vT.rgb * .40, joint * .8); rough = .9;
    vec2 e = vec2(smoothstep(.03, .0, f.x) - smoothstep(.03, .0, B.x - f.x), smoothstep(.03, .0, f.y) - smoothstep(.03, .0, B.y - f.y)); n = bump(n, vP, q, (-e * .55 + (vec2(u, t) - .5) * .10) * (1. - far)); }
  else if (kind == 22.) { /* pierced and carved stone */
    vec2 q = vUv * 2., k = q / (id < .5 ? vec2(.5) : id < 1.5 ? vec2(.36, .96) : id < 2.5 ? vec2(.8) : vec2(.56, .9)); float w = max(fwidth(k.x), fwidth(k.y)), far = smoothstep(.3, .9, w), d = pierce(k, id); vec2 e = vec2(.03, 0.), g = vec2(pierce(k + e, id), pierce(k + e.yx, id)) - d; float hole = mix(smoothstep(w * .6 + .01, -w * .6 - .01, d), .42, far);
    alb = vT.rgb * mix(.62, 1.05, grime(q + vP.xz, seed)) * mix(1., .07, hole); ao *= 1. - .6 * hole; n = bump(n, vP, q, clamp(g / .03, -1.5, 1.5) * .7 * smoothstep(.14, .02, d) * (1. - hole) * (1. - far)); glow = vec3(1., .58, .26) * hole * uLit * .30; }
  else if (kind == 24.) { /* hide, feathers, cloth: each copy its own paint */
    float g = dot(texture2D(tC, vUv * 2. / 1.7 + seed).rgb, vec3(1.5)); alb = vT.rgb * mix(.82, 1.12, smoothstep(.5, 1.2, g)); rough = .72; }
  else if (kind == 25.) { alb = vT.rgb * .45; rough = .4; glow = vT.rgb * (.22 + 2.6 * uLit); } /* a lit panel in its own colour */
  else if (kind == 26.) { /* an earth bank with grass and scrub on it */
    vec2 q = vP.xz + vP.y * vec2(.8, -.5); float a = dot(texture2D(tC, q / 3.7).rgb + texture2D(tC, q.yx / 1.31 + .37).rgb, vec3(.75)), b = dot(texture2D(tC, q.yx / 11.).rgb, vec3(1.5)), c = dot(texture2D(tC, q / 47.).rgb, vec3(1.5)), g = smoothstep(1.02, 1.34, b * .55 + c * .45 + (a - 1.2) * .5); alb = mix(vec3(.15, .098, .052), vT.rgb * mix(.7, 1.15, clamp(c - .75, 0., 1.)), g) * mix(.42, 1.1, smoothstep(.85, 1.55, a)); n = bump(n, vP, q, (vec2(a, b) - 1.2) * .9); rough = .95; }
  else if (kind == 23.) { /* a clock: pale glass, black strokes and hands, lit from behind after dark */
    vec2 q = vUv * 4. - 1.; float r = length(q), a = atan(q.x, q.y) / 6.28318, w = fwidth(r) + .003, h = abs(fract(a * 12. + .5) - .5) / 12. * 6.28318 * r, m = abs(fract(a * 60. + .5) - .5) / 60. * 6.28318 * r, k = bar(h, .030, w) * step(.62, r) * step(r, .84) + bar(m, .008, w) * step(.80, r) * step(r, .88);
    vec2 A = vec2(-.50, .866), M = vec2(.866, .5); float s = clamp(dot(q, A), -.1, .48), t = clamp(dot(q, M), -.14, .74); k = clamp(k + bar(length(q - A * s), .045, w) + bar(length(q - M * t), .028, w) + smoothstep(.91 - w, .91 + w, r), 0., 1.); alb = mix(vec3(.80, .77, .67), vec3(.02, .02, .022), k); if (r > 1.01) alb = vec3(.30, .22, .13); rough = .5; glow = alb * uLit * 1.1 * step(r, .92); }
  else if (kind == 21.) { /* a line of coloured light along an edge, on about two buildings in three */
    float a = hash(vec2(seed, 8.1)), b = hash(vec2(seed, 2.9)); vec3 t = b < .26 ? vec3(.10, .72, 1.) : b < .46 ? vec3(1., .12, .55) : b < .64 ? vec3(1., .48, .08) : b < .82 ? vec3(.75, .88, 1.) : vec3(.42, .22, 1.); alb = vec3(.30, .31, .32); metal = .4; glow = t * step(a, .68) * uLit * uLit * 3.2; }
  else if (kind == 19.) { /* corrugated sheet, rusting from the overlaps */
    vec2 q = vUv * 2.; float p = q.x / .083, w = fwidth(p), k = 1. - smoothstep(.22, .75, w), lap = fract(q.x / .83), r = smoothstep(.92, .55, dot(texture2D(tC, vec2(q.x / 3.1, q.y / 9.) + seed).rgb, vec3(1.5)) - .35 * smoothstep(.06, .0, min(lap, 1. - lap))); alb = vT.rgb * (.92 + .14 * sin(p * 6.2832) * k) * (.8 + .3 * hash(vec2(floor(q.x / .83), seed))); alb = mix(alb, vec3(.16, .062, .026), r * .62); n = bump(n, vP, q, vec2(cos(p * 6.2832) * .62 * k, 0.)); metal = .25 * (1. - r); rough = mix(.45, .85, r); }
  #endif
  #ifndef FRONTS
  else if (kind == 0.) { vec2 q = vUv * 2.; vec3 c = texture2D(tC, q / 2.9).rgb, w = texture2D(tC, vec2(q.x / 7.3, q.y / 41.) + seed * .1).rgb, g = texture2D(tC, q / 17. + seed * .07).rgb; float s = dot(w, vec3(1.5)), d = dot(g, vec3(1.5)); alb = vT.rgb * .74 * mix(1., dot(c, vec3(1.5)), .65) * mix(.62, 1.06, smoothstep(.55, 1.25, s)) * mix(vec3(.80, .77, .72), vec3(1.04), smoothstep(.5, 1.3, d)); }
  #endif
  else if (kind == 6.) { /* palm bark: rings left by old leaves, streaks and lichen */
    float y = vUv.y * 6.5 + .12 * sin(vUv.x * 12.57) + .3 * hash(vec2(floor(vUv.y * 6.5), 3.)), r = fract(y), g = hash(floor(vec2(vUv.x * 18., vUv.y * 24.)) + 9.), q = texture2D(tC, vec2(vUv.x * .45, vUv.y * .22)).g * 2.4; alb = vT.rgb * mix(.45, 1.08, smoothstep(.0, .30, r)) * (.78 + .44 * g) * mix(.7, 1.15, q - .5); rough = .93; }
  else if (kind > 7.5 && kind < 10.5) { /* clothes and skin, different for everyone */
    float a = hash(vec2(seed, 1.7)), b = hash(vec2(seed, 5.1)), d = hash(vec2(seed, 9.3)); alb = kind < 8.5 ? SHIRT[int(a * 9.99)] : kind < 9.5 ? TROUSER[int(b * 4.99)] : mix(vec3(.36, .19, .105), vec3(.12, .058, .032), d); rough = kind > 9.5 ? .55 : .9; }
  else if (kind == 12.) { vec3 t = texture2D(tP, vUv).rgb; alb = t * t * .8; rough = .42; glow = alb * uLit * 1.1; }
  else if (kind == 13.) { float t = texture2D(tP, vUv).r; alb = vec3(1., .60, .17) * mix(.50, 1., t); metal = 1.; rough = mix(.38, .2, t); glow = vec3(1., .46, .07) * .34 * t; }
  else if (kind == 14.) { alb = vec3(.035, .030, .024); rough = .06; }
  else if (kind == 4.) { alb = vec3(.5); glow = vT.rgb * uLit * 14.; }
  else { alb = vT.rgb; if (kind == 5.) { metal = .8; rough = .42; } else rough = .55; }
  vec3 c = shine(alb, n, v, rough, metal, ao, sun) + glow + alb * (1. - metal) * (.35 + .65 * ao) * street(vP, n);
  if (glass > .01) { vec3 m = normalize(n + (vec3(hash(vec2(id, seed)), hash(vec2(seed, id)), hash(vec2(id + 3., seed))) - .5) * .05); float nv = max(dot(m, v), .02), F = .05 + .95 * pow(1. - nv, 5.); c = c * (1. - F * glass) + (mirror(reflect(-v, m), .08) * F * 1.5 + uSunC * sun * glint(m, v, .16, vec3(.05))) * glass * (.35 + .65 * ao); }
  gl_FragColor = vec4(haze(c, vP), 1.); }`;
/* Palm fronds and bushes: a picture with holes. Light comes through them as well as off them. */
export const LEAF = `uniform sampler2D tF; varying vec4 vM;
#ifdef BLOOM
varying vec3 vB;
#endif
void main(){
  vec4 t = texture2D(tF, vUv); vec2 d = fwidth(vUv) * vec2(1024., 768.); float a = t.a * (1. + max(0., .5 * log2(dot(d, d) * .5 + 1e-5)) * .30); a = (a - .46) / max(fwidth(a), .004) + .5; if (a < .08) discard;
  vec3 n = normalize(vN), v = normalize(cameraPosition - vP), alb = t.rgb * vT.rgb * mix(.82, 1.18, vM.w);
  #ifdef BLOOM
  { vec2 g = vUv * vec2(64., 48.), e = fract(g) - .5; alb = mix(alb, vB * mix(.6, 1.15, hash(floor(g) + 5.)), step(hash(floor(g) + floor(vM.w * 91.)), .46) * smoothstep(.55, .3, length(e))); }   /* a tree in flower */
  #endif
  float ao = vT.a, sun = sunAt(vS), f = dot(n, uSun), nv = abs(dot(n, v));
  vec3 c = alb * (street(vP, vec3(0., .6, 0.)) * mix(.4, 1., ao) + skyLight(n) * ao * 1.05 + uSunC * sun * mix(.45, 1., ao) * (max(f, 0.) * .85 + max(-f, 0.) * .55 * vec3(1.15, 1.2, .45) + .10)) + mirror(reflect(-v, n), .5) * (.02 + .18 * pow(max(0., 1. - nv), 4.)) * ao * .6;
  gl_FragColor = vec4(haze(c, vP), clamp(a, 0., 1.)); }`;
/* Lamp glow: a soft star that never gets smaller than a couple of dots, so the far shore still twinkles. */
export const HALOV = `attribute vec4 spot, hue; uniform vec2 uRim; uniform vec4 uFog; varying vec2 q; varying vec3 c; void main(){ q = position.xy * 2.; vec4 p = viewMatrix * vec4(spot.xyz, 1.); float l = length(p.xyz), r = max(spot.w, l * .0042), dim = spot.w / r; p.xyz *= 1. - min(.6, .1 * l) / l; p.xy += q * r; c = hue.rgb * hue.rgb * hue.a * 6. * max(dim * dim, .10) * mix(1., .22, 1. - exp(-pow(l * uFog.x, 1.35))); gl_Position = projectionMatrix * p; }`;
export const HALO = `uniform float uSoft; varying vec2 q; varying vec3 c; void main(){ float d = dot(q, q); if (d > 1.) discard; float f = 1. - d; gl_FragColor = vec4(c * (f * f * f * uSoft + pow(f, 24.) * 2.), 0.); }`;

/* Small builder for lamps, posts, railings and plain blocks, in the same form as the building file. */
export class Kit {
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
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(U.subarray(v * 2, (v + vn) * 2), x => x / 65535 * (head.span || 64)), 2)); g.setAttribute('tint', new THREE.BufferAttribute(C.slice(v * 4, (v + vn) * 4), 4, true)); g.setAttribute('mark', new THREE.BufferAttribute(m, 4, true)); g.setIndex(new THREE.BufferAttribute(I.slice(i, i + ni), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...lo).add(new THREE.Vector3(...hi)).multiplyScalar(0.5), Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2); g.userData.size = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]]; g.userData.plan = head.plan?.[name]; return g; });
  return out;
}

/* Many copies of one thing. Close ones are drawn in full, far ones simply, ones behind the camera not at all. */
export class Herd {
  /* levels: [{ geo, to, shadow, mirror }] from near to far; a mirror level is only for reflections. */
  constructor(world, mat, levels) { this.at = []; this.hue = []; this.w = world; this.levels = levels.map(l => ({ ...l, mat: l.mat || mat })); }
  /* hue: this copy's own paint, as light from 0 to 1. */
  add(m, hue) { if (hue) this.hue[this.at.length] = hue; this.at.push(m); }
  done() {
    const n = this.at.length; this.P = this.at.map(m => new THREE.Vector3().setFromMatrixPosition(m)); this.r = this.levels[0].geo.boundingSphere.radius + this.levels[0].geo.boundingSphere.center.length();
    for (const l of this.levels) { const m = l.mesh = new THREE.InstancedMesh(l.geo, l.mat, n); m.frustumCulled = false; m.castShadow = !!l.shadow; if (l.cut) m.customDepthMaterial = l.cut; m.receiveShadow = true; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (this.hue.length) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); } m.userData.key = ''; if (l.mirror) m.layers.set(2); this.w.group.add(m); this.w.own.push(m); } this.w.herds.push(this); return this;
  }
  /* wide: how far the picture opens to each side per metre ahead. rank: 0 weak phone, 1 middling, 2 strong, the only one with live shadows. */
  settle(eye, dir, wide, rank) {
    const R = this.r * Math.hypot(1, wide) + 1.5, near = [0.4, 0.65, 1][rank], real = this.levels.filter(l => !l.mirror), last = real[real.length - 1]; for (const l of this.levels) { l.n = 0; l.key = 0; l.reach = l.mirror ? l.to : l !== last ? l.to * near : rank || l.to > 320 ? l.to : l.to * 0.65; }
    for (let i = 0; i < this.at.length; i++) { const p = this.P[i], x = p.x - eye.x, z = p.z - eye.z, d = Math.hypot(x, z), ahead = x * dir.x + z * dir.z, on = ahead > -this.r && Math.abs(x * dir.z - z * dir.x) < Math.max(ahead, 0) * wide + R; let seen = false; for (const l of this.levels) { if (l.mirror) { if (rank > 1 && d < l.to) this.put(l, i); continue; } if (seen || d >= l.reach) continue; seen = true; if (on || rank > 1 && l.shadow && d < 70) this.put(l, i); } }
    for (const l of this.levels) { const m = l.mesh; m.count = l.n; m.visible = l.n > 0; if (m.userData.key !== l.key) { m.userData.key = l.key; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
  }
  put(l, i) { this.at[i].toArray(l.mesh.instanceMatrix.array, l.n * 16); if (l.mesh.instanceColor) l.mesh.instanceColor.array.set(this.hue[i] || [1, 1, 1], l.n * 3); l.n++; l.key = (l.key * 31 + i + 1) % 1000003; }
  get drawn() { return this.levels.reduce((a, l) => a + (l.mirror ? 0 : l.n * l.geo.index.count / 3), 0); }
}

/* What every remade road has in common. Needs: track, store, sky, group, own, herds, spots, movers, sheets, start, end. */
export class Stage {
  /* Materials every road shares: buildings and street things, leaves, lamp glows. */
  paints(prints) {
    const t = this.store, v = x => ({ value: x }); return { house: this.keep(mat(HOUSE, { tC: v(t.plasterC), tW: v(t.winC), tL: v(t.winL), uTower: v(t.towers), tP: v(prints) }, { vert: HOUSEV })), leaf: this.keep(mat(LEAF, { tF: v(t.leaf) }, { vert: HOUSEV, defines: { WIND: '.09' }, set: { side: THREE.DoubleSide, alphaToCoverage: true } })), bush: this.keep(mat(LEAF, { tF: v(t.leaf) }, { vert: HOUSEV, set: { side: THREE.DoubleSide, alphaToCoverage: true } })), cut: this.keep(new THREE.MeshDepthMaterial({ map: t.leaf, alphaTest: 0.4, side: THREE.DoubleSide })), halo: this.keep(new THREE.ShaderMaterial({ uniforms: { uRim: v(new THREE.Vector2(1, 1)), uFog: G.uFog, uSoft: v(t.set.halo ?? 0.35) }, vertexShader: HALOV, fragmentShader: HALO, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false })) };
  }
  keep(...o) { this.own.push(...o); return o[0]; }
  lights() {
    G.uStreetO.value.set(0, 0, 0, 0); G.uStreetA.value.set(0, 0, 0); const s = this.store.set, d = this.sky.dir, { group } = this; const sky = this.store.info.up, hemi = new THREE.HemisphereLight(new THREE.Color(...sky), new THREE.Color(...sky).multiplyScalar(0.25), 2.6), sun = new THREE.DirectionalLight(new THREE.Color(...s.sunC), 3.1); sun.position.copy(d); group.add(hemi, sun, sun.target); this.sun = sun; this.hemi = hemi; this.base = [sun.intensity, hemi.intensity];
    const q = sun.shadow.camera; this.low = d.y < 0.35; if (this.low) { q.left = -62; q.right = 62; q.top = 30; q.bottom = -13; } else { q.left = -48; q.right = 48; q.top = 30; q.bottom = -30; } q.near = 20; q.far = 420; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; G.uShadeM.value = sun.shadow.matrix;
    AIR.skyTop.value.setRGB(...sky).multiplyScalar(0.8); AIR.skyLow.value.setRGB(...sky); AIR.skyDown.value.setRGB(...sky).multiplyScalar(0.12); AIR.sunDir.value.copy(d); AIR.sunCol.value.setRGB(...s.sunC);
    group.add(this.sky.dome); this.sky.dome.layers.enable(2);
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
  /* A picture of small waves that repeats without a seam. */
  static waves() {
    const n = 128, d = new Uint8Array(n * n * 4), w = []; const r = rng(5); for (let i = 0; i < 26; i++) { const k = 1 + Math.floor(r() * r() * 11), a = (r() - 0.5) * 2.4 + 0.5; w.push([Math.round(Math.cos(a) * k) || 1, Math.round(Math.sin(a) * k), r() * 6.3, 1 / Math.pow(k, 1.15)]); }
    const H = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let h = 0; for (const [a, b, c, m] of w) { const s = Math.sin((a * x + b * y) / n * 6.28318 + c); h += m * (1 - Math.abs(s)) * 1.4 + m * s * 0.3; } H[y * n + x] = h; }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = (a, b) => H[((y + b + n) % n) * n + (x + a + n) % n], i = (y * n + x) * 4; d[i] = Math.max(0, Math.min(255, 128 + (q(-1, 0) - q(1, 0)) * 150)); d[i + 1] = Math.max(0, Math.min(255, 128 + (q(0, -1) - q(0, 1)) * 150)); d[i + 2] = Math.max(0, Math.min(255, 128 + (q(0, 0) - 2.9) * 60)); d[i + 3] = 255; }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  water() {
    const t = this.store.waves ||= Stage.waves();
    const g = new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2); g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(16).fill(255), 4, true)); const m = this.keep(mat(SEA, { tN: { value: t } }, { defines: this.look ? { OPEN: '' } : {} })), q = new THREE.Mesh(g, m); q.position.y = -3.2; q.renderOrder = 10; q.frustumCulled = false; this.sea = q; this.keep(g); this.group.add(q); q.layers.enable(2);
  }
  bake() {
    const near = new Set(['road', 'slabs', 'plaster', 'bed', 'sand']); this.meshes = [];
    for (const [k, s] of this.sheets) { const key = k.split('|')[0], g = this.keep(s.build()), m = new THREE.Mesh(g, this.mats[key]); m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = key === 'plaster' || key === 'kerb'; m.userData.far = key === 'bush' ? 420 : 1500; if (near.has(key)) m.layers.enable(2); this.tris += s.i.length / 3; this.group.add(m); this.meshes.push(m); } this.sheets.clear();
  }
  /* Where something stands: s metres along, x across, turned with the road. */
  spot(s, x, y = 0, turn = 0, size = 1) { const q = this.track.at(s, {}), c = Math.cos(q.h), n = Math.sin(q.h); return new THREE.Matrix4().compose(new THREE.Vector3(q.x + c * x, q.y + y, q.z + n * x), new THREE.Quaternion().setFromAxisAngle(UP, -q.h + turn), new THREE.Vector3(size, size, size)); }
  halo(m, x, y, z, r, hue, k = 1) { const p = new THREE.Vector3(x, y, z).applyMatrix4(m); this.spots.push([p.x, p.y, p.z, r, ...hue, k]); }
  every(step, f, a = this.start, b = this.end) { for (let s = Math.ceil(a / step) * step, i = 0; s < b; s += step, i++) f(s, i); }
  /* Two or three versions of the same thing, drawn with the building material. */
  herd(name, to, o = {}) { const g = this.store.street[name], l = to.map((d, i) => ({ geo: g[Math.min(i, g.length - 1)], to: d, shadow: i === 0 || i === 1 && o.long, cut: o.cut })); if (o.mirror) l.push({ geo: g[g.length - 1], to: o.mirror, mirror: true }); return new Herd(this, o.mat || this.mats.house, l); }
  /* Something built here once: a mesh of its own, standing at s, x. */
  plant(kit, m, near = true) { const o = new THREE.Mesh(this.keep(kit.build()), this.mats.house); o.applyMatrix4(m); o.castShadow = o.receiveShadow = true; if (near) o.layers.enable(2); this.group.add(o); this.tris += kit.i.length / 3; return o; }
  /* One street lamp with its arm towards +x, or an arm each way. lite: fewer sides, for far away. */
  post(two, lite) { const dark = [0.055, 0.058, 0.062], k = new Kit(), n = lite ? 4 : 8; k.kind = 5; k.pipe([[0, 0, 0], [0, 0.55, 0], [0, 0.6, 0], [0, 8.2, 0]], [0.15, 0.14, 0.095, 0.055], dark, n, false); for (const d of two ? [1, -1] : [1]) { k.pipe(Array.from({ length: lite ? 3 : 6 }, (_, i, m = lite ? 2 : 5) => [d * 2.0 * Math.sin(i / m * 1.45), 8.2 + 0.85 * (1 - Math.cos(i / m * 1.5)) * 1.05, 0]), 0.045, dark, lite ? 4 : 6); k.box(...(d > 0 ? [1.9, 2.75] : [-2.75, -1.9]), 8.98, 9.1, -0.15, 0.15, dark, { ao: [1, 1] }); k.kind = 4; const a = d > 0 ? 1.95 : -2.7; k.quad([a, 8.97, -0.12], [a + 0.75, 8.97, -0.12], [a + 0.75, 8.97, 0.12], [a, 8.97, 0.12], [1, 0.62, 0.28]); k.kind = 5; } return k.build(); }
  /* A steel frame over the road from a to b with a board w by h metres in the middle. c: the board's place on the sheet of prints. */
  frame(s, c, w, h, a, b) {
    const k = new Kit(), y = 6.1, steel = [0.16, 0.17, 0.18]; k.kind = 5; for (const x of [a, b]) { k.pipe([[x, 0, 0], [x, 3, 0], [x, y + 1.25, 0]], 0.13, steel, 8); k.box(x - 0.28, x + 0.28, 0.1, 0.34, -0.28, 0.28, steel); } for (const q of [y, y + 1.1]) for (const z of [-0.28, 0.28]) k.pipe([[a, q, z], [(a + b) / 2, q, z], [b, q, z]], 0.05, steel, 5, false); const n = 11; for (let i = 0; i < n; i++) { const x0 = a + (b - a) * i / n, x1 = a + (b - a) * (i + 1) / n; for (const z of [-0.28, 0.28]) k.pipe([[x0, i % 2 ? y : y + 1.1, z], [x1, i % 2 ? y + 1.1 : y, z]], 0.028, steel, 4, false); k.pipe([[x0, y + 1.1, -0.28], [x1, y + 1.1, 0.28]], 0.024, steel, 4, false); }
    const m = (a + b) / 2; k.kind = 2; k.box(m - w / 2 - 0.05, m + w / 2 + 0.05, y - 0.2, y - 0.1 + h, 0.34, 0.4, [0.2, 0.2, 0.2]); if (c) { const [u0, v0, u1, v1] = c; k.kind = 12; k.quad([m - w / 2, y - 0.15, 0.41], [m + w / 2, y - 0.15, 0.41], [m + w / 2, y - 0.15 + h, 0.41], [m - w / 2, y - 0.15 + h, 0.41], [1, 1, 1], 1, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); } this.plant(k, this.spot(s, 0));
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
