/* The realistic look: sky light, reflections, shadows, materials and the film finish.
   Loaded only when that look is switched on (see real.js). Nothing here touches the normal game. */
import * as THREE from '../vendor/three.js';

const V3 = () => ({ value: new THREE.Vector3() });
/* One set of values shared by every material, so changing the light once changes it everywhere. */
export const G = {
  uT: { value: 0 }, uEnv: { value: null }, uSun: V3(), uSunC: V3(), uSH: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) }, uFog: { value: new THREE.Vector4(0.0011, 1, 0.9, 0) },
  uShade: { value: null }, uShadeM: { value: new THREE.Matrix4() }, uShadePx: { value: new THREE.Vector4(1 / 2048, 1 / 1024, 1, 0) }, uLamp: V3(), uLit: { value: 1 },
  uStreet: { value: null }, uStreetO: { value: new THREE.Vector4(0, 0, 0, 0) }, uStreetA: V3(),
};

export const LIB = `
#define PI 3.14159265
uniform float uT, uLit; uniform samplerCube uEnv; uniform vec3 uSun, uSunC, uSH[9], uLamp; uniform vec4 uFog, uShadePx, uStreetO; uniform vec3 uStreetA; uniform sampler2D uStreet; uniform highp sampler2DShadow uShade;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float hash(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/* Soft light arriving from the whole sky and the ground, by the way a surface faces. */
vec3 skyLight(vec3 n){ return max(vec3(0.), uSH[0] + uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x + uSH[4] * (n.x * n.y) + uSH[5] * (n.y * n.z) + uSH[6] * (3. * n.z * n.z - 1.) + uSH[7] * (n.x * n.z) + uSH[8] * (n.x * n.x - n.y * n.y)); }
/* What a surface mirrors. Rougher surfaces read blurrier copies of the sky. */
float lodOf(float rough){ float x = 1. - rough; return 5. * (1. - x * x); }
vec3 mirror(vec3 r, float rough){ return textureLod(uEnv, r, lodOf(rough)).rgb; }
vec2 dfg(float rough, float nv){ vec4 r = rough * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y; return vec2(-1.04, 1.04) * a + r.zw; }
float hideSpec(float nv, float ao, float rough){ return clamp(pow(nv + ao, exp2(-16. * rough - 1.)) - 1. + ao, 0., 1.); }
vec3 glint(vec3 n, vec3 v, float rough, vec3 f0){
  vec3 h = normalize(uSun + v); float nl = max(dot(n, uSun), 0.), nh = max(dot(n, h), 0.), vh = max(dot(v, h), 0.), nv = max(dot(n, v), 1e-3), a = max(rough * rough, .003), a2 = a * a, d = nh * nh * (a2 - 1.) + 1.;
  float D = a2 / (PI * d * d), Vis = .5 / (nl * sqrt(nv * nv * (1. - a2) + a2) + nv * sqrt(nl * nl * (1. - a2) + a2) + 1e-4); return (f0 + (1. - f0) * pow(1. - vh, 5.)) * (min(D * Vis * nl, 40.) * PI); }
/* 1 in sunshine, 0 in shadow, with a soft edge. */
float sunAt(vec3 q){
  vec2 e = min(q.xy, 1. - q.xy); float m = min(e.x, e.y); if (m <= 0. || q.z >= 1.) return 1.; vec2 d = uShadePx.xy * uShadePx.z; float z = q.z, s = texture(uShade, vec3(q.xy, z)) * .2;
  s += (texture(uShade, vec3(q.xy + d, z)) + texture(uShade, vec3(q.xy - d, z)) + texture(uShade, vec3(q.xy + vec2(d.x, -d.y), z)) + texture(uShade, vec3(q.xy + vec2(-d.x, d.y), z))) * .085;
  d *= 1.9; s += (texture(uShade, vec3(q.xy + vec2(d.x, 0.), z)) + texture(uShade, vec3(q.xy - vec2(d.x, 0.), z)) + texture(uShade, vec3(q.xy + vec2(0., d.y), z)) + texture(uShade, vec3(q.xy - vec2(0., d.y), z))) * .115;
  return mix(1., s, smoothstep(0., .06, m) * uShadePx.w); }
/* Distance fades into whatever the sky looks like behind it. */
vec3 haze(vec3 c, vec3 p){ vec3 d = p - cameraPosition; float l = length(d); d /= l; float f = (1. - exp(-pow(l * uFog.x, 1.35))) * uFog.z; vec3 h = textureLod(uEnv, normalize(vec3(d.x, max(d.y, 0.) * .6 + .06, d.z)), 3.4).rgb * uFog.y; return mix(c, h, f); }
/* Light from street lamps and shop fronts, out of a small map that travels with the camera (see RealRoad.glow). past: what to use beyond its edge. */
vec3 street(vec3 p, vec3 n, vec3 past){ if (uStreetO.z <= 0.) return past; vec2 q = (p.xz - uStreetO.xy) * uStreetO.z, e = min(q, 1. - q); float m = smoothstep(0., .08, min(e.x, e.y)); if (m <= 0.) return past; vec4 t = textureLod(uStreet, q, 0.); float h = max(0., p.y - uStreetO.w - (t.a * 96. - 32.) - 5.); return mix(past, t.rgb * t.rgb * 4. * (.62 + .38 * n.y) / (1. + h * h * .02), m); }
vec3 street(vec3 p, vec3 n){ float h = max(0., p.y - cameraPosition.y - 4.); return street(p, n, uStreetA * (.62 + .38 * n.y) / (1. + h * h * .02)); }
/* Lay a bump picture over a surface without needing stored tangents. */
vec3 bump(vec3 n, vec3 p, vec2 uv, vec2 b){ vec3 dp1 = dFdx(p), dp2 = dFdy(p); vec2 d1 = dFdx(uv), d2 = dFdy(uv); vec3 p2 = cross(dp2, n), p1 = cross(n, dp1), t = p2 * d1.x + p1 * d2.x, u = p2 * d1.y + p1 * d2.y; float k = inversesqrt(max(max(dot(t, t), dot(u, u)), 1e-20)); return normalize(t * (b.x * k) + u * (b.y * k) + n); }
/* Everything that is not a car: colour, facing, gloss, how open to the sky, how sunny. */
vec3 shine(vec3 alb, vec3 n, vec3 v, float rough, float metal, float ao, float sun){
  float nv = clamp(dot(n, v), .001, 1.), nl = max(dot(n, uSun), 0.); vec3 f0 = mix(vec3(.04), alb, metal), dif = alb * (1. - metal), r = reflect(-v, n); vec2 k = dfg(rough, nv);
  return dif * (skyLight(n) * ao + uSunC * (nl * sun)) + mirror(r, rough) * (f0 * k.x + k.y) * hideSpec(nv, ao, rough) + uSunC * sun * glint(n, v, rough, f0); }
`;
/* Strips, buildings and anything standing still or drawn many times over. */
export const VERT = `
uniform mat4 uShadeM; varying vec3 vP, vN, vS; varying vec2 vUv; attribute vec4 tint; varying vec4 vT;
void main(){ mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix;
  #endif
  vec4 w = m * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(m) * normal); vUv = uv; vT = tint; vS = (uShadeM * vec4(vP + vN * .06, 1.)).xyz; gl_Position = projectionMatrix * (viewMatrix * w); }`;
const VARY = 'varying vec3 vP, vN, vS; varying vec2 vUv; varying vec4 vT;';
export function mat(frag, uniforms = {}, o = {}) { return new THREE.ShaderMaterial({ uniforms: { ...G, ...uniforms }, vertexShader: o.vert || VERT, fragmentShader: LIB + VARY + frag, ...o.set, defines: o.defines || {} }); }

/* ---------- the sky ---------- */
const SKY = `uniform sampler2D tSky, tK; uniform vec4 uSky; uniform vec3 uFloor;
vec3 skyAt(vec3 d){ vec2 q = vec2(atan(d.x, -d.z) * .15915494 + .5, (degrees(asin(clamp(d.y, -1., 1.))) + uSky.x) / (90. + uSky.x)); q.y = max(q.y, .004); vec3 c = texture2D(tSky, q).rgb * exp2(texture2D(tK, q).r * uSky.y) * uSky.z; return max(vec3(0.), mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1. + uSky.w)); }`;
const FULL = 'varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0., 1.); }';
/* The six faces of a mirror box, in the order graphics chips expect. */
const FACE = 'uniform int uF; vec3 faceDir(vec2 q){ vec2 s = q * 2. - 1.; return normalize(uF == 0 ? vec3(1., -s.y, -s.x) : uF == 1 ? vec3(-1., -s.y, s.x) : uF == 2 ? vec3(s.x, 1., s.y) : uF == 3 ? vec3(s.x, -1., -s.y) : uF == 4 ? vec3(s.x, -s.y, 1.) : vec3(-s.x, -s.y, -1.)); }';

export class Sky {
  /* pic: { base, k } textures; info: the json made with them. */
  constructor(pic, info, set) {
    pic.base.colorSpace = THREE.SRGBColorSpace; pic.base.generateMipmaps = false; pic.base.minFilter = THREE.LinearFilter; pic.base.wrapS = THREE.RepeatWrapping; pic.k.generateMipmaps = false; pic.k.minFilter = THREE.LinearFilter; pic.k.wrapS = THREE.RepeatWrapping;
    this.info = info; this.set = set; this.u = { tSky: { value: pic.base }, tK: { value: pic.k }, uSky: { value: new THREE.Vector4(info.low, info.k, set.gain, set.vivid || 0) }, uFloor: { value: new THREE.Vector3(...info.floor).multiplyScalar(set.gain * set.floor) } };
    const a = set.sun[0] * Math.PI / 180, e = set.sun[1] * Math.PI / 180; this.dir = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    const c = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...this.u, uSun: G.uSun, uDisc: { value: new THREE.Vector4(...set.disc) } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = (projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.)).xyww; }',
      fragmentShader: `${SKY} uniform vec3 uSun; uniform vec4 uDisc; varying vec3 d; void main(){ vec3 v = normalize(d), c = skyAt(v); float s = max(dot(v, uSun), 0.); c += uDisc.rgb * (smoothstep(.99988, .99993, s) * uDisc.w + pow(s, 900.) * .9 + pow(s, 60.) * .05); gl_FragColor = vec4(min(c, vec3(24.)), 1.); }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 24), c); this.dome.frustumCulled = false; this.dome.renderOrder = 20;
  }
  dispose() { this.dome.removeFromParent(); this.dome.geometry.dispose(); this.dome.material.dispose(); this.env?.dispose(); this.u.tSky.value.dispose(); this.u.tK.value.dispose(); }
  /* Put this sky's light on everything. */
  use(renderer) {
    const { info, set } = this, B = [.282095, .488603, .488603, .488603, 1.092548, 1.092548, .315392, 1.092548, .546274]; info.sh.forEach((c, i) => { const l = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, k = set.calm || 0; G.uSH.value[i].set(...c.map(v => v + (l - v) * k)).multiplyScalar(B[i] * set.gain * set.fill); }); /* calm: how much colour to take out of the light */
    G.uSun.value.copy(this.dir); G.uSunC.value.set(...set.sunC); G.uFog.value.set(...set.fog); G.uLamp.value.set(...set.lamp); G.uLit.value = set.lit;
    this.env?.dispose(); this.env = this.box(renderer); G.uEnv.value = this.env.texture;
  }
  box(renderer) {
    const make = () => new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }), raw = make(), out = make(), F = { uF: { value: 0 } };
    const scene = new THREE.Scene(), cam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad); const o = { depthTest: false, depthWrite: false, vertexShader: FULL };
    const draw = (rt, m, lod = 0) => { quad.material = m; rt.viewport.set(0, 0, 256 >> lod, 256 >> lod); for (let i = 0; i < 6; i++) { F.uF.value = i; rt.texture.generateMipmaps = !lod && i === 5; renderer.setRenderTarget(rt, i, lod); renderer.render(scene, cam); } rt.viewport.set(0, 0, 256, 256); };
    const first = new THREE.ShaderMaterial({ ...o, uniforms: { ...F, ...this.u }, fragmentShader: `${SKY} ${FACE} varying vec2 q; void main(){ vec3 d = faceDir(q); gl_FragColor = vec4(min(mix(uFloor, skyAt(vec3(d.x, max(d.y, 0.), d.z)), smoothstep(-.03, .015, d.y)), vec3(30.)), 1.); }` });
    const blur = new THREE.ShaderMaterial({ ...o, uniforms: { ...F, t: { value: raw.texture }, a: { value: 0 } }, fragmentShader: `uniform samplerCube t; uniform float a; ${FACE} varying vec2 q;
      float vdc(uint b){ b = (b << 16u) | (b >> 16u); b = ((b & 0x55555555u) << 1u) | ((b & 0xAAAAAAAAu) >> 1u); b = ((b & 0x33333333u) << 2u) | ((b & 0xCCCCCCCCu) >> 2u); b = ((b & 0x0F0F0F0Fu) << 4u) | ((b & 0xF0F0F0F0u) >> 4u); b = ((b & 0x00FF00FFu) << 8u) | ((b & 0xFF00FF00u) >> 8u); return float(b) * 2.3283064365386963e-10; }
      void main(){ vec3 n = faceDir(q), u = abs(n.y) < .99 ? vec3(0., 1., 0.) : vec3(1., 0., 0.), s = normalize(cross(u, n)), b = cross(n, s), c = vec3(0.); float w = 0.;
        for (int i = 0; i < 96; i++) { float x = float(i) / 96., y = vdc(uint(i)), p = 6.2831853 * x, ct = sqrt((1. - y) / (1. + (a * a - 1.) * y)), st = sqrt(1. - ct * ct); vec3 h = s * (st * cos(p)) + b * (st * sin(p)) + n * ct, l = 2. * ct * h - n; float nl = dot(n, l);
          if (nl > 0.) { float d = ct * ct * (a * a - 1.) + 1., D = a * a / (3.14159265 * d * d), lod = clamp(.5 * log2(393216. * 4. / (12.566 * 96.) / max(D, 1e-4)) + .6, 0., 7.); c += textureLod(t, l, lod).rgb * nl; w += nl; } }
        gl_FragColor = vec4(c / w, 1.); }` });
    draw(raw, first); draw(out, first); for (let l = 1; l <= 5; l++) { const r = 1 - Math.sqrt(1 - l / 5); blur.uniforms.a.value = Math.max(r * r, 0.01); draw(out, blur, l); }
    renderer.setRenderTarget(null); raw.dispose(); first.dispose(); blur.dispose(); quad.geometry.dispose(); return out;
  }
}

/* ---------- the camera: glow, film response, a touch of movement blur ---------- */
const pass = (uniforms, body) => new THREE.ShaderMaterial({ uniforms, vertexShader: FULL, fragmentShader: 'varying vec2 q;' + body, depthTest: false, depthWrite: false });
const T = () => ({ value: null }), V2 = () => ({ value: new THREE.Vector2() });
export class Film {
  constructor(renderer) {
    this.r = renderer; this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad); this.key = '';
    this.down = pass({ t: T(), p: V2(), first: { value: 0 } }, `uniform sampler2D t; uniform vec2 p; uniform float first; vec3 s(float x, float y){ vec3 c = texture2D(t, q + vec2(x, y) * p).rgb; return first > .5 ? min(vec3(12.), max(vec3(0.), c)) : c; }
      void main(){ vec3 a = s(-2., 2.), b = s(0., 2.), c = s(2., 2.), d = s(-2., 0.), e = s(0., 0.), f = s(2., 0.), g = s(-2., -2.), h = s(0., -2.), i = s(2., -2.), j = s(-1., 1.), k = s(1., 1.), l = s(-1., -1.), m = s(1., -1.); gl_FragColor = vec4(e * .125 + (a + c + g + i) * .03125 + (b + d + f + h) * .0625 + (j + k + l + m) * .125, 1.); }`);
    this.up = pass({ t: T(), p: V2() }, `uniform sampler2D t; uniform vec2 p; vec3 s(float x, float y){ return texture2D(t, q + vec2(x, y) * p).rgb; } void main(){ gl_FragColor = vec4((s(0., 0.) * 4. + (s(1., 0.) + s(-1., 0.) + s(0., 1.) + s(0., -1.)) * 2. + s(1., 1.) + s(-1., 1.) + s(1., -1.) + s(-1., -1.)) / 16., 1.); }`); this.up.blending = THREE.AdditiveBlending; this.up.transparent = true;
    this.mix = pass({ t: T(), b: T(), z: T(), uExp: { value: 1 }, uGlow: { value: 0.06 }, uBack: { value: new THREE.Matrix4() }, uMove: { value: 0 }, uTime: { value: 0 }, uTone: { value: new THREE.Vector4(1, 1, 1, 1) } }, `uniform sampler2D t, b, z; uniform float uExp, uGlow, uMove, uTime; uniform mat4 uBack; uniform vec4 uTone;
      vec3 curve(vec3 x){ vec3 a = x * x, c = a * a; return 15.5 * c * a - 40.14 * c * x + 31.96 * c - 6.868 * a * x + .4298 * a + .1191 * x - .00232; }
      /* AgX: bright colours ease towards white the way film does, instead of clipping. */
      vec3 film(vec3 c){ c = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104) * max(c, vec3(0.)); c = clamp((log2(max(c, vec3(1e-6))) + 12.47393) / 16.5, 0., 1.); c = curve(c);
        float l = dot(c, vec3(.2126, .7152, .0722)); c = pow(max(c, vec3(0.)), vec3(uTone.y)) * uTone.x; l = dot(c, vec3(.2126, .7152, .0722)); c = l + uTone.z * (c - l); return mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116) * c; }
      void main(){ vec4 s = texture2D(t, q); vec3 c = max(vec3(0.), s.rgb);
        /* Edges of a car thinner than a pixel catch the sun in one pixel and miss it in the next: a row of dots. So near the camera no car pixel may outshine the second brightest beside it. */
        if (s.a < .6 && texture2D(z, q).r < .997) { ivec2 P = ivec2(gl_FragCoord.xy); float m = 0., n = 0.; for (int i = 0; i < 9; i++) if (i != 4) { vec3 k = texelFetch(t, P + ivec2(i % 3, i / 3) - 1, 0).rgb; float l = max(k.r, max(k.g, k.b)); if (l > m) { n = m; m = l; } else n = max(n, l); } float l = max(c.r, max(c.g, c.b)); c *= min(1., (n * 1.1 + .01) / max(l, 1e-4)); }
        if (uMove > 0.) { float d = texture2D(z, q).r; vec4 w = uBack * vec4(vec3(q, d) * 2. - 1., 1.); vec2 o = (w.xy / w.w * .5 + .5 - q) * uMove * s.a; float l = length(o); if (l > .0008) { o *= min(1., .045 / l); float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5, n = 1.; for (int i = 1; i < 8; i++) { vec4 k = texture2D(t, q + o * ((float(i) + g) / 8. - .5)); c += max(vec3(0.), k.rgb) * k.a; n += k.a; } c /= n; } }
        c = mix(c, texture2D(b, q).rgb, uGlow) * uExp; vec2 e = q - .5; c *= 1. - dot(e, e) * .55; c = film(c);
        float g = fract(sin(dot(gl_FragCoord.xy + uTime * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5; gl_FragColor = vec4(clamp(c + g * uTone.w, 0., 1.), 1.); }`);
  }
  size(w, h, samples) {
    const k = [w, h, samples].join(); if (k === this.key) return; this.free(); this.key = k; const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples }); this.main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.chain = []; for (let i = 1; i <= 6; i++) this.chain.push(new THREE.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), o));
  }
  free() { if (this.main) { this.main.depthTexture.dispose(); this.main.dispose(); for (const c of this.chain) c.dispose(); this.main = null; } this.key = ''; }
  run(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene, cam, { samples = 4, exp = 1, glow = 0.06, move = 0, tone, t = 0 } = {}) {
    const r = this.r, s = r.getDrawingBufferSize(new THREE.Vector2()); this.size(s.x, s.y, samples); r.setRenderTarget(this.main); r.render(scene, cam); const auto = r.shadowMap.autoUpdate, clear = r.autoClear; r.shadowMap.autoUpdate = false;
    let from = this.main; this.chain.forEach((c, i) => { const u = this.down.uniforms; u.t.value = from.texture; u.p.value.set(1 / from.width, 1 / from.height); u.first.value = i ? 0 : 1; this.run(this.down, c); from = c; });
    r.autoClear = false; for (let i = this.chain.length - 1; i > 0; i--) { const u = this.up.uniforms; u.t.value = this.chain[i].texture; u.p.value.set(1 / this.chain[i].width, 1 / this.chain[i].height); this.run(this.up, this.chain[i - 1]); } r.autoClear = clear;
    /* Where each point was a moment ago: old camera times the way back out of this one. */
    const u = this.mix.uniforms, now = (this.vp ||= new THREE.Matrix4()).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), inv = (this.inv ||= new THREE.Matrix4()).copy(now).invert(); if (!this.old) this.old = now.clone(); u.uBack.value.multiplyMatrices(this.old, inv); this.old.copy(now);
    u.t.value = this.main.texture; u.b.value = this.chain[0].texture; u.z.value = this.main.depthTexture; u.uExp.value = exp; u.uGlow.value = glow / 6; u.uMove.value = move; u.uTime.value = t % 7; if (tone) u.uTone.value.set(...tone); this.run(this.mix, null); r.shadowMap.autoUpdate = auto;
  }
}
