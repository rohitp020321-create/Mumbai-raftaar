/* Builds one route: road, sky, sea, city and landmarks, baked into 150 m blocks. */
import * as THREE from '../vendor/three.js';
import { Geo, paint, mixc, AIR } from './geo.js';
import { ROADS, SKIES } from './roads.js';
import { CIRCUITS, CIRCUIT_SKIES } from './tracks.js';
import { PRE, POST, STEP } from './track.js';
import { rng } from './sim.js';
import { facades, road, dirt, sky, glowDot, signs, board, atlasTex, TILE } from './art.js';

const BLOCK = 150, MED = 1.8;

export const ENV = {
  ...SKIES, ...CIRCUIT_SKIES,
  marine: {
    sky: { seed: 4, stars: true, sky: [[0, '#070c22'], [0.5, '#12264d'], [0.76, '#2f4a78'], [0.9, '#8a5f7c'], [1, '#e8875a']], haze: '#c97a5c',
      sun: { az: -78, el: -1, spread: 420, glow: 'rgba(255,170,90,.75)', r: 0, disc: '#fff' }, clouds: { n: 14, spread: 230, light: '#b0687a', dark: '#4a4670', alpha: 0.6 },
      skyline: [{ from: -150, to: -28, h: 62, color: '#1b2036', kind: 'hills', towers: 0.9, lights: '#ffc46a', seed: 3 }, { from: 10, to: 170, h: 70, color: '#1a2038', lights: '#ffc97a', seed: 8 }] },
    fog: ['#4a4560', 90, 900], hemi: ['#6f86c8', '#4a3a44', 1.5], sun: ['#ffb98a', 0.9, [-1, 0.5, -0.4]], night: 0.95,
    sea: { deep: '#08152c', hor: '#7d5566', sun: '#ffa868' }, ground: '#3b3a40', lamps: '#ffc06a',
  },
  palm: {
    sky: { seed: 9, sky: [[0, '#3b79b4'], [0.45, '#86b9d2'], [0.78, '#f3d6b0'], [1, '#ffb27e']], haze: '#ffc495',
      sun: { az: 38, el: 7, spread: 460, glow: 'rgba(255,226,160,.95)', r: 24, disc: '#fff6d8' }, clouds: { n: 16, spread: 330, light: '#fff0dc', dark: '#e9a58c', alpha: 0.75 },
      skyline: [{ from: -140, to: -20, h: 46, color: '#c99d94', kind: 'hills', seed: 5 }, { from: 0, to: 160, h: 74, color: '#cf9c8c', seed: 12 }] },
    fog: ['#f6c39c', 120, 760], hemi: ['#cfe3f2', '#a08664', 1.7], sun: ['#ffd9a0', 2.5, [0.7, 0.42, -0.75]], night: 0.05,
    sea: { deep: '#5b8f9c', hor: '#ffc79b', sun: '#fff0c4' }, ground: '#8f9a58', lamps: '#ffe0a8',
  },
  sobo: {
    sky: { seed: 14, sky: [[0, '#2f6fb3'], [0.5, '#86b7d6'], [0.85, '#f8dcA4'.toLowerCase()], [1, '#ffcf87']], haze: '#ffd795',
      sun: { az: -58, el: 14, spread: 420, glow: 'rgba(255,232,170,.95)', r: 22, disc: '#fffbe8' }, clouds: { n: 18, spread: 360, light: '#fff7e4', dark: '#e5b48c', alpha: 0.8 },
      skyline: [{ from: -180, to: 180, h: 58, color: '#d2b08a', seed: 21 }] },
    fog: ['#f3cf98', 90, 620], hemi: ['#dfe9f2', '#a07f58', 1.6], sun: ['#ffdca0', 2.8, [-0.8, 0.6, -0.35]], night: 0.08,
    ground: '#8d8272', lamps: '#ffd9a0',
  },
  sealink: {
    sky: { seed: 2, sky: [[0, '#0f5db5'], [0.5, '#4a9fdc'], [0.86, '#b9e0f1'], [1, '#e3f3f7']], haze: '#dff1f6',
      sun: { az: -35, el: 38, spread: 330, glow: 'rgba(255,255,240,.95)', r: 18, disc: '#ffffff' }, clouds: { n: 26, spread: 420, light: '#ffffff', dark: '#b9d3e4', alpha: 0.95 },
      skyline: [{ from: 20, to: 175, h: 96, color: '#a9c5d3', seed: 31 }, { from: -26, to: 30, h: 60, color: '#b5ced9', kind: 'hills', towers: 1, seed: 6 }] },
    fog: ['#d5ebf2', 200, 1200], hemi: ['#d8ecfa', '#7ea3a8', 1.7], sun: ['#fff4dc', 2.7, [-0.55, 0.9, -0.5]], night: 0,
    sea: { deep: '#0f6d86', hor: '#bfe0e6', sun: '#ffffff' }, ground: '#8c9489', lamps: '#fff',
  },
  ghodbunder: {
    sky: { seed: 17, sky: [[0, '#6e98ab'], [0.55, '#a9c4c4'], [1, '#dbe5da']], haze: '#d3e0d6',
      sun: { az: 60, el: 32, spread: 420, glow: 'rgba(255,255,235,.6)', r: 0, disc: '#fff' }, clouds: { n: 34, spread: 420, light: '#f3f7f1', dark: '#a6bcb9', alpha: 0.75 },
      skyline: [{ from: -170, to: 10, h: 120, color: '#a3bfae', kind: 'hills', seed: 7 }, { from: 0, to: 170, h: 60, color: '#b9cdc4', kind: 'hills', towers: 1, seed: 15 }] },
    fog: ['#cbdad0', 70, 560], hemi: ['#e6f0ee', '#5f7a4a', 2.0], sun: ['#fff6dc', 1.8, [0.6, 0.9, -0.3]], night: 0.12,
    ground: '#5d8f3f', lamps: '#fff1cc',
  },
  weh: {
    sky: { seed: 23, sky: [[0, '#48525e'], [0.55, '#6b7680'], [1, '#9aa3a8']], haze: '#929ca2',
      sun: { az: 0, el: 40, spread: 300, glow: 'rgba(220,226,230,.35)', r: 0, disc: '#fff' }, clouds: { n: 44, spread: 520, light: '#8a949d', dark: '#4f5964', alpha: 0.7 },
      skyline: [{ from: -180, to: 180, h: 90, color: '#7d878f', seed: 41, lights: '#ffd9a0' }] },
    fog: ['#8c969c', 45, 480], hemi: ['#c9d6e2', '#5c6468', 2.0], sun: ['#dfe8f0', 1.0, [-0.3, 1, -0.2]], night: 0.6,
    ground: '#565c55', lamps: '#ffd08a', rain: true,
  },
};

const DECO = ['#f3ead6', '#f0d9b0', '#e9c7b0', '#cfe0d6', '#e8e2d6', '#f2c9a0', '#d7dfe6'];
const HOMES = ['#f0e2cc', '#e7c9ad', '#dfe3da', '#f2e6b8', '#d6c2b0', '#e9dcd6', '#c9d6d8', '#eec7a8'];
const FORT = ['#cdb48c', '#b99b74', '#d8c49f', '#a9876a', '#c9a987'];
const GLASS = ['#d6e6ee', '#c2dbe6', '#e0e6e2'];
const LEAF = ['#4f8a3a', '#3f7a37', '#6a9a40', '#2f6b3a'];
const KURTA = ['#d9252a', '#f6b90f', '#1666c5', '#f2f0ea', '#12924f', '#e0408a', '#24262b', '#f28a1a'];

const cache = {};
export function materials() {
  if (cache.solid) return cache;
  signs();
  cache.solid = paint({}, 'city'); cache.body = paint(); cache.sign = paint({ map: atlasTex() });
  /* see-through steps, for anything that comes between the camera and your bike */
  cache.ghost = [0.7, 0.42, 0.2].map(opacity => { const o = { transparent: true, opacity, depthWrite: false, forceSinglePass: true }; return { body: paint(o), sign: paint({ ...o, map: atlasTex() }) }; });
  cache.dot = glowDot();
  return cache;
}
export function bindAtlas() { const m = materials(), t = atlasTex(); for (const s of [m.sign, ...m.ghost.map(g => g.sign)]) if (s.map !== t) { s.map = t; s.needsUpdate = true; } }

export class World {
  constructor(track) {
    const route = track.route, env = ENV[route.id], mats = materials();
    Object.assign(this, { track, route, env, mats, group: new THREE.Group(), blocks: [], movers: [], halos: [], own: [] });
    this.r = rng(route.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
    this.HW = track.half; this.MX = this.HW + MED / 2;
    this.L = -this.HW; this.R = route.oncoming ? this.HW * 3 + MED : this.HW;
    this.start = track.loop ? 0 : -PRE; this.stop = track.loop ? track.len : track.len + POST;
    for (let s = this.start; s < this.stop; s += BLOCK) this.blocks.push({ s, solid: new Geo(), sign: new Geo(true), pool: new Geo(true), fac: [0, 1, 2, 3].map(() => new Geo(true)) });
    this.end = track.loop ? track.len : track.len + POST - 30;

    this.lights();
    this.roads();
    this[route.id]();
    this.furniture();
    bindAtlas();
    this.bake();
  }

  /* ---------- placing ---------- */
  block(s) { return this.blocks[Math.max(0, Math.min(this.blocks.length - 1, Math.floor(((this.track.loop ? ((s % this.track.len) + this.track.len) % this.track.len : s) - this.start) / BLOCK)))]; }
  put(s, x, y = 0, turn = 0) {
    const b = this.block(s), p = this.track.pos(s, x, y);
    if (this.flat) p.y = y + this.flat(s);
    for (const g of [b.solid, b.sign, b.pool, ...b.fac]) g.at(p, p.h + turn);
    return b;
  }
  halo(b, x, y, z, size, col) { const e = b.solid.base.elements; this.halos.push([e[0] * x + e[8] * z + e[12], y + e[13], e[2] * x + e[10] * z + e[14], size, col]); }

  /* Pull a cross-section along the road. Points are [x, y, colour of the face that starts here]. */
  strip(s0, s1, pts, o = {}) {
    const T = this.track, a = {}, b = {}, step = o.step || STEP;
    for (let s = s0; s < s1 - 0.01; s += step) {
      const g = this.block(s).solid; g.base.identity();
      T.at(s, a); T.at(Math.min(s1, s + step), b);
      const w = (q, p) => [q.x + Math.cos(q.h) * p[0], p[3] ? p[1] : q.y + p[1], q.z + Math.sin(q.h) * p[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const p = pts[i], q = pts[i + 1]; if (!p[2]) continue;
        const col = Array.isArray(p[2]) && typeof p[2][0] === 'string' ? p[2][Math.floor(s / step) & 1] : p[2];
        g.quad(w(a, p), w(a, q), w(b, q), w(b, p), col, o.glow || 0);
      }
    }
  }
  every(gap, f, s0 = this.start + 20, s1 = this.end) { for (let s = s0, i = 0; s < s1; s += gap, i++) f(s, i); }

  /* ---------- shared pieces ---------- */
  lights() {
    const { env, group } = this;
    const [a, b, i] = env.hemi, [c, k, d] = env.sun;
    group.add(new THREE.HemisphereLight(a, b, i));
    const sun = new THREE.DirectionalLight(c, k); sun.position.set(...d); group.add(sun, sun.target); this.sun = sun; this.hemi = group.children[0]; this.base = [k, i]; this.dim = 0;
    sun.shadow.mapSize.set(1024, 1024); const q = sun.shadow.camera; q.left = -34; q.right = 34; q.top = 34; q.bottom = -34; q.near = 40; q.far = 300; sun.shadow.normalBias = 0.04; sun.shadow.bias = -0.0003; sun.shadow.intensity = env.night > 0.5 ? 0.45 : env.rain ? 0.5 : 0.8;
    const stops = env.sky.sky; AIR.skyTop.value.set(stops[1][1]); AIR.skyLow.value.set(env.sky.haze); AIR.skyDown.value.set(env.ground).multiplyScalar(0.45); AIR.sunDir.value.set(...d).normalize(); AIR.sunCol.value.set(c).multiplyScalar(k * 0.5);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1800, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshBasicMaterial({ map: sky(env.sky), side: THREE.BackSide, fog: false, depthWrite: false }));
    dome.renderOrder = -10; group.add(dome); this.dome = dome; this.own.push(dome.material.map, dome.material, dome.geometry);
    if (env.sea) this.addSea(env.sea);
  }
  addSea(c) {
    const col = v => new THREE.Color(v), mat = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, deep: { value: col(c.deep) }, hor: { value: col(c.hor) }, sun: { value: col(c.sun) }, fog: { value: col(this.env.fog[0]) },
        dir: { value: new THREE.Vector3(...this.env.sun[2]).normalize() }, far: { value: this.env.fog[2] * 1.5 } },
      vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `varying vec3 w; uniform float t, far; uniform vec3 deep, hor, sun, fog, dir;
        void main(){
          vec3 v = cameraPosition - w; float d = length(v); v /= d;
          vec2 p = w.xz; float k = 1. / (1. + d * .012);
          float a = sin(p.x*.22 + p.y*.09 + t*1.1) + .7*sin(p.x*-.13 + p.y*.31 + t*1.5) + .5*sin(p.x*.61 - p.y*.47 + t*2.2) + .35*sin(p.x*1.3 + p.y*1.1 - t*2.9);
          float b = cos(p.x*.17 - p.y*.24 + t*1.2) + .6*cos(p.x*.42 + p.y*.38 - t*1.9) + .4*cos(p.x*1.1 - p.y*.9 + t*2.6);
          vec3 n = normalize(vec3(a*.13*k, 1., b*.13*k));
          float f = pow(1. - max(dot(n, v), 0.), 2.6);
          vec3 c = mix(deep, hor, clamp(f, 0., 1.) * .85);
          vec3 q = reflect(-dir, n);
          c += sun * pow(max(dot(q, v), 0.), 90.) * .9 + sun * pow(max(dot(q, v), 0.), 9.) * .12;
          c += vec3(1.) * smoothstep(1.55, 2.3, a) * .10 * k;
          c = mix(c, fog, smoothstep(far*.25, far, d));
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200), mat); m.rotation.x = -Math.PI / 2; m.position.y = -3.2; m.renderOrder = -5;
    this.group.add(m); this.sea = m; this.own.push(mat, m.geometry);
  }

  roads() {
    const { track: T, route, HW } = this, n = Math.floor((this.end - this.start) / STEP);
    const map = (route.rough ? dirt : road)(route.lanes, route.wet, Math.round(route.potholes * 9)), mat = paint({ map }, route.wet ? 'wet' : 'road');
    if (route.wet) { mat.emissive = new THREE.Color('#9fb0bd'); mat.emissiveIntensity = 0.05; }
    this.own.push(map, mat);
    for (const flip of route.oncoming ? [0, 1] : [0]) {
      for (let i0 = 0; i0 < n; i0 += 60) {
        const p = [], uv = [], nn = [], ix = [], m = Math.min(60, n - i0), q = {};
        for (let j = 0; j <= m; j++) {
          const s = (i0 + j) * STEP + this.start, c = flip ? HW * 2 + MED : 0; T.at(s, q);
          for (const e of [-1, 1]) {
            p.push(q.x + Math.cos(q.h) * (c + e * HW), q.y, q.z + Math.sin(q.h) * (c + e * HW));
            uv.push(flip ? (1 - e) / 2 : (1 + e) / 2, s / 9 * (flip ? -1 : 1)); nn.push(0, 1, 0);
          }
          if (j < m) { const a = j * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
        const q2 = new THREE.Mesh(g, mat); q2.receiveShadow = true; this.group.add(q2); this.own.push(g);
      }
    }
  }
  median(col = '#c9c4b6', plants = true) {
    const a = this.HW, b = a + MED, k = ['#f6c21a', '#1d1e22'];
    this.strip(this.start, this.end, [[a, 0, k], [a, 0.42, col], [b, 0.42, k], [b, 0]]);
    if (plants) this.every(6.5, s => {
      const g = this.put(s, this.MX, 0.42).solid, c = LEAF[(this.r() * 4) | 0];
      g.ball(0, 0.32, 0, 1.1, 0.8, 1.5, c, { d: 0, shade: 0.4 }); if (this.r() < 0.4) g.ball(0.1, 0.66, 0.2, 0.4, 0.3, 0.4, this.r() < 0.5 ? '#e0408a' : '#f28a1a', { d: 0 });
    });
  }
  kerb(side, w, col, s0 = this.start, s1 = this.end) {
    const x = side < 0 ? this.L : this.R, k = ['#f3efe4', '#2a2b2f'];
    this.strip(s0, s1, [[x, 0, k], [x, 0.2, col], [x + side * w, 0.2, col], [x + side * w, -0.05]]);
  }
  land(side, x0, x1, col, y = -0.04) { const s = side; this.strip(this.start, this.end, [[s * x0, y, col], [s * x1, y, null]], { step: 25 }); }

  tower(b, style, pts, h, tint, y0 = 0, cap = '#b9b1a2') {
    const g = b.fac[style], n = pts.length; let u = ((this.r() * 8) | 0) / 8; const v = ((this.r() * 8) | 0) / 8;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const du = l < 3 ? l / TILE : Math.max(1, Math.round(l / 3.2)) / 8;
      g.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y0 + h, q[1]], [p[0], y0 + h, p[1]], tint, 0, [[u, v], [u + du, v], [u + du, v + h / TILE], [u, v + h / TILE]]);
      u += du;
    }
    for (let i = 1; i < n - 1; i++) b.solid.tri([pts[0][0], y0 + h, pts[0][1]], [pts[i][0], y0 + h, pts[i][1]], [pts[i + 1][0], y0 + h, pts[i + 1][1]], cap);
  }
  slab(b, style, w, d, h, tint, o = {}) {
    const x = o.x || 0, z = o.z || 0, y = o.y || 0;
    this.tower(b, style, [[x - w / 2, z - d / 2], [x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2]], h, tint, y, o.cap);
    if (o.bare) return;
    const g = b.solid, trim = mixc(tint, '#fff', 0.35);
    g.block(x, y + h, z, w + 0.5, 0.9, d + 0.5, trim);
    g.block(x + w * 0.18, y + h + 0.9, z - d * 0.1, Math.min(5, w * 0.35), 3, Math.min(5, d * 0.35), mixc(tint, '#000', 0.12));
    for (let i = 0; i < 2 + this.r() * 3; i++) g.cyl(x + (this.r() - 0.5) * w * 0.7, y + h + 0.9, z + (this.r() - 0.5) * d * 0.7, 1.7, 1.9, this.r() < 0.7 ? '#1f2126' : '#2f6fb5', { n: 7 });
  }
  /* Art Deco: rounded corner on the road side, fins and bands. */
  deco(b, w, d, h, tint, side) {
    const r = Math.min(5, w * 0.35), pts = [], a = w / 2, c = d / 2, f = -side;
    pts.push([-f * a, -c], [f * (a - r), -c]);
    for (let i = 1; i <= 5; i++) { const t = i / 6 * Math.PI / 2; pts.push([f * (a - r + Math.sin(t) * r), -c + r - Math.cos(t) * r]); }
    pts.push([f * a, -c + r], [f * a, c - r]);
    for (let i = 1; i <= 5; i++) { const t = i / 6 * Math.PI / 2; pts.push([f * (a - r + Math.cos(t) * r), c - r + Math.sin(t) * r]); }
    pts.push([f * (a - r), c], [-f * a, c]);
    this.tower(b, 1, pts, h, tint);
    const g = b.solid, k = mixc(tint, '#fff', 0.4), e = ['#c8694a', '#3d8a86', '#d8a13a', '#5a6fa8'][(this.r() * 4) | 0];
    g.block(f * (a - 0.4), 0, 0, 1.4, h + 4.5, 2.2, k); g.block(f * (a + 0.1), 0, 0, 0.8, h + 6, 0.8, e); g.block(0, h, 0, w * 0.8, 1, d * 0.86, k);
    g.block(f * (a - 1), 0, 0, 3.5, 0.5 + 3.2, d * 0.5, mixc(tint, '#000', 0.25)); if (this.env.night > 0.5) g.block(f * (a + 0.6), 3.3, 0, 0.7, 0.35, d * 0.5, '#ffcf7a', { glow: 1 });
    for (let i = 0; i < 2; i++) g.cyl((this.r() - 0.5) * w * 0.5, h + 1, (this.r() - 0.5) * d * 0.6, 1.6, 1.8, '#1f2126', { n: 7 });
  }
  palmTree(g, h, lean = 0) {
    g.tube([0, 0, 0], [lean * 0.4, h * 0.55, 0.1], 0.42, 0.3, '#8b7355'); g.tube([lean * 0.4, h * 0.55, 0.1], [lean, h, 0.2], 0.3, 0.22, '#9a8262');
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + lean, c = Math.cos(a), s = Math.sin(a), L = 2.5, k = i % 2 ? '#4c8a3c' : '#3b7534', w = 0.42;
      const A = [lean, h, 0.2], B = [lean + c * L * 0.55, h + 0.55, 0.2 + s * L * 0.55], C = [lean + c * L, h - 0.75, 0.2 + s * L];
      g.tri(A, [B[0] - s * w, B[1] - 0.12, B[2] + c * w], B, k); g.tri(A, B, [B[0] + s * w, B[1] - 0.12, B[2] - c * w], k);
      g.tri([B[0] - s * w, B[1] - 0.12, B[2] + c * w], C, B, k); g.tri(B, C, [B[0] + s * w, B[1] - 0.12, B[2] - c * w], k);
    }
  }
  tree(g, h, c = LEAF[(this.r() * 4) | 0], flower) {
    g.tube([0, 0, 0], [0.1, h * 0.5, 0], 0.4, 0.26, '#6b5138', { n: 5 });
    const w = h * 0.7; g.ball(0, h * 0.68, 0, w, h * 0.5, w, c, { d: 0, shade: 0.45 }); g.ball(w * 0.32, h * 0.56, w * 0.2, w * 0.66, h * 0.34, w * 0.7, mixc(c, '#000', 0.14), { d: 0, shade: 0.4 });
    g.ball(-w * 0.28, h * 0.8, -w * 0.12, w * 0.6, h * 0.34, w * 0.6, mixc(c, '#fff', 0.1), { d: 0, shade: 0.35 }); if (!this.plainTrees) { g.ball(w * 0.18, h * 0.84, -w * 0.26, w * 0.46, h * 0.26, w * 0.46, mixc(c, '#ffe27a', 0.14), { d: 0, shade: 0.35, ry: 1 }); g.ball(-w * 0.34, h * 0.56, w * 0.24, w * 0.5, h * 0.28, w * 0.5, mixc(c, '#000', 0.22), { d: 0, shade: 0.35, ry: 2 }); }
    if (flower) for (let i = 0; i < 4; i++) g.ball((this.r() - 0.5) * w, h * (0.6 + this.r() * 0.32), (this.r() - 0.5) * w, w * 0.3, h * 0.14, w * 0.3, flower, { d: 0 });
  }
  lamp(s, x, side, h = 8.5, arms = 1, base = 0.2) {
    const b = this.put(s, x, base), g = b.solid, c = this.env.lamps, on = this.env.night > 0.3;
    g.tube([0, 0, 0], [0, h, 0], 0.2, 0.12, '#596069', { n: 5 });
    for (const k of arms === 2 ? [-1, 1] : [side]) {
      g.tube([0, h - 0.2, 0], [k * 1.9, h + 0.25, 0], 0.09, 0.07, '#596069', { n: 4 }); g.box(k * 2.1, h + 0.22, 0, 0.8, 0.12, 0.26, on ? c : '#d9dcd8', { glow: on ? 1.8 : 0 });
      if (on) {
        this.halo(b, k * 2.1, h + 0.1, 0, 5.2, c);
        const L = this.route.wet ? 9 : 6.5, W = this.route.wet ? 2.6 : 5.5, T = this.track, cx = k * 2.8, up = z => (this.flat ? 0 : T.at(s - z).y - T.at(s).y) + 0.05 - base;
        for (let i = 0; i < 4; i++) { /* in pieces, so the light lies on the road even on a slope */
          const v = i / 4, w = v + 0.25, a = L - 2 * L * v, e = a - L / 2;
          b.pool.quad([cx - W, up(a), a], [cx + W, up(a), a], [cx + W, up(e), e], [cx - W, up(e), e], '#fff', 0, [[0, v], [1, v], [1, w], [0, w]]);
        }
      }
    }
  }
  person(g, x, z, sit) {
    const r = this.r, k = KURTA[(r() * 8) | 0], h = 0.94 + r() * 0.14, y = sit ? -0.42 : 0;
    const leg = ['#31415c', '#4b4036', '#24262b', k][(r() * 4) | 0]; for (const q of [-0.08, 0.08]) g.block(x + q, y, z + (sit ? 0 : q * 0.9), 0.13, 0.8 * h, 0.17, leg); for (const q of [-0.25, 0.25]) g.box(x + q, y + 1.06 * h, z + q * 0.3, 0.1, 0.56 * h, 0.13, mixc(k, '#000', 0.16), { rz: q * 0.5 }); g.block(x, y + 0.78 * h, z, 0.42, 0.6 * h, 0.25, k); g.ball(x, y + 1.54 * h, z, 0.23, 0.27, 0.24, SKINS[(r() * 3) | 0], { d: 0 }); g.ball(x, y + 1.6 * h, z + 0.02, 0.25, 0.22, 0.25, '#17120f', { d: 0 });
  }
  hoarding(s, x, side, h = 9) {
    const b = this.put(s, x, 0, side * 0.24), g = b.solid, S = signs();
    for (const k of [-3.2, 3.2]) g.tube([k, 0, 0.3], [k, h + 4, 0.3], 0.28, 0.24, '#5b6068', { n: 5 });
    g.box(0, h + 1.9, -0.05, 9.4, 4.8, 0.2, '#3a3e45'); b.sign.sign(0, h + 1.9, 0.1, 9, 4.5, S.ads[(this.r() * S.ads.length) | 0], this.env.night > 0.4 ? 0.55 : 0.08);
    g.box(0, h - 0.7, 0.5, 9.4, 0.12, 0.8, '#5b6068');
  }
  stall(s, x, side) {
    const b = this.put(s, x, 0.2, side * -0.5), g = b.solid;
    g.block(0, 0, 0, 2.2, 0.95, 1.1, '#2f6fb5'); g.block(0, 0.95, 0, 2.4, 0.08, 1.3, '#c5c9ce'); for (const k of [-1.1, 1.1]) g.tube([k, 0.9, -0.5], [k, 2.3, -0.5], 0.06, 0.06, '#596069', { n: 4 });
    b.sign.sign(0, 2.35, 0.62, 2.6, 0.62, signs().stall, 0.5); g.box(0, 2.66, 0, 2.9, 0.08, 1.8, '#d9252a', { rx: 0.12 }); g.ball(-0.5, 1.15, 0.1, 0.7, 0.3, 0.7, '#e2a653', { d: 0 }); g.cyl(0.5, 1.0, 0.1, 0.5, 0.3, '#4b4f56', {});
    this.person(g, 0.1, -0.9); this.person(g, -1.0, 1.3); this.person(g, 0.8, 1.5);
  }
  gantry(s, sign, w = 7.6, glow = 0.25) {
    const b = this.put(s, 0), g = b.solid, a = this.HW + 0.7, h = 6.6;
    for (const x of [-a, this.route.oncoming ? this.MX : a]) g.tube([x, 0, 0], [x, h + 1.6, 0], 0.34, 0.3, '#7c838b', { n: 6 });
    const x1 = this.route.oncoming ? this.MX : a; for (const y of [h, h + 1.2]) g.tube([-a, y, 0], [x1, y, 0], 0.16, 0.16, '#7c838b', { n: 4 });
    g.box(0, h + 0.8, 0.08, w + 0.2, w / sign.a + 0.2, 0.1, '#50565e'); b.sign.sign(0, h + 0.8, 0.2, w, w / sign.a, sign, glow);
  }
  /* Marigold toran strung under a gantry. */
  garland(s) {
    const g = this.put(s, 0).solid, a = this.HW + 0.7, x1 = this.route.oncoming ? this.MX : a, n = 6, w = (x1 + a) / n;
    for (let k = 0; k < n; k++) for (let i = 0; i <= 7; i++) { const u = i / 7; g.ball(-a + (k + u) * w, 6.3 - Math.sin(u * Math.PI) * 0.75, 0.25, 0.34, 0.3, 0.3, (i + k) % 2 ? '#ff9a14' : '#ffcf2a', { d: 0, glow: 0.25 }); }
    for (let k = 0; k <= n; k++) for (let i = 0; i < 4; i++) g.ball(-a + k * w, 6 - i * 0.3, 0.25, 0.3, 0.28, 0.28, i === 3 ? '#4c8a3c' : '#ff9a14', { d: 0, glow: 0.25 });
  }
  /* Rows of buildings beside the road. pick(row, s) builds one and returns its length along the road. */
  row(side, x, s0, s1, make) { for (let s = s0, i = 0; s < s1; i++) { const l = make(s, i); s += l; } }

  furniture() {
    const S = signs(), { track: T, route } = this;
    this.flat = null;
    if (T.loop) { this.gantry(6, S.finish, 10, 0.4); this.garland(6); } else { this.gantry(6, S.start, 10); this.gantry(T.len, S.finish, 10, 0.4); this.garland(6); this.garland(T.len); }
    for (const [s, en, mr] of route.places.slice(1, -1)) this.gantry(s - 30, board(en, mr), 6.6);
    /* chevrons on tight bends, on the outside */
    this.every(14, s => {
      const k = T.at(s).k; if (Math.abs(k) < 0.0026) return;
      const out = k > 0 ? -1 : 1, x = out < 0 ? this.L - 0.35 : (route.oncoming ? this.HW + 0.5 : this.R + 0.35), b = this.put(s, x, 0.3), r = S.chev;
      b.solid.tube([0, 0, 0], [0, 1.0, 0], 0.08, 0.08, '#596069', { n: 4 }); b.sign.sign(0, 1.15, 0.05, 0.95, 0.72, k > 0 ? r : { ...r, u0: r.u1, u1: r.u0 }, 0.35);
    }, 60, T.len);
  }

  /* ---------- Marine Drive ---------- */
  marine() {
    const { r, L, R } = this, tile = ['#a59a92', '#b3a89f'];
    this.median(); this.kerb(-1, 6.5, tile); const e = L - 6.5;
    this.strip(-PRE, this.end, [[e, 0.2, '#cfc5b8'], [e, 0.75, '#ddd3c5'], [e - 1.1, 0.75, '#8f8780'], [e - 1.1, -1.2, '#6d6864'], [e - 7, -4.5, null]]);
    this.kerb(1, 5, tile); this.land(1, R + 5, R + 320, this.env.ground);
    this.every(3.4, s => { const g = this.put(s, e - 2 - r() * 4, -1.6 - r() * 1.4).solid, c = r() < 0.5 ? '#8c8681' : '#77726e'; for (let i = 0; i < 3; i++) { const a = r() * 6.3, k = r() - 0.3; g.tube([0, 0, 0], [Math.cos(a) * 1.3, k * 1.5, Math.sin(a) * 1.3], 0.75, 0.5, c, { n: 5 }); } });
    this.every(27, s => this.lamp(s, L - 0.7, 1, 9)); this.every(27, s => this.lamp(s + 13, this.MX, 1, 9, 2, 0.42)); this.every(27, s => this.lamp(s, R + 0.8, -1, 9));
    this.every(5.5, s => { if (r() < 0.62) { const sit = r() < 0.6, g = this.put(s, sit ? e - 0.4 : L - 2 - r() * 3.5, sit ? 0.75 : 0.2, 1.4).solid; this.person(g, 0, 0, sit); if (r() < 0.5) this.person(g, 0.6, 0.1, sit); } });
    this.every(31, s => this.palmTree(this.put(s, R + 3.2, 0.2).solid, 6.5 + r() * 2.5, r() - 0.5));
    this.row(1, 0, -PRE + 30, 2560, s => { const d = 17 + r() * 8, w = 15, h = 17 + r() * 5; this.deco(this.put(s + d / 2, R + 7 + w / 2), w, d, h, DECO[(r() * 7) | 0], 1); return d + 3; });
    this.row(1, 0, -PRE + 30, this.end, s => { const d = 24 + r() * 14, h = 34 + r() * 60; this.slab(this.put(s + d / 2, R + 52 + r() * 14), r() < 0.35 ? 2 : 0, 18, d, h, HOMES[(r() * 8) | 0]); return d + 14 + r() * 22; });
    /* the tall white tower at Nariman Point */
    { const b = this.put(-60, R + 24), g = b.solid; this.slab(b, 2, 22, 26, 88, '#f2f0ea'); g.block(-11.2, 78, 0, 0.6, 8, 14, '#d9252a', { glow: 0.8 }); g.tube([0, 90, 0], [0, 108, 0], 0.7, 0.2, '#d9dcd8'); }
    /* stadium floodlights behind Churchgate */
    for (const s of [1080, 1190]) for (const x of [64, 128]) { const b = this.put(s, R + x), g = b.solid; g.tube([0, 0, 0], [0, 46, 0], 1.8, 1.1, '#aab0b6', { n: 6 }); g.box(0, 49, 0, 1, 8, 11, '#fff7e0', { glow: 1.9 }); this.halo(b, 0, 49, 0, 26, '#fff2cc'); }
    /* Chowpatty: beach, bhel stalls, balloons */
    this.strip(2560, this.end, [[e - 1.2, 0.55, '#d8b684'], [e - 30, -0.4, '#cfa971'], [e - 60, -3.4, null]]);
    this.every(17, s => { this.stall(s, L - 9.5 - r() * 7, -1); const g = this.put(s + 6, L - 14 - r() * 12, 0).solid; this.person(g, 0, 0); this.person(g, 1.2, 0.6); for (let i = 0; i < 5; i++) { const x = (r() - 0.5) * 1.2, y = 2.6 + r() * 1.1; g.ball(x, y, 0, 0.42, 0.5, 0.42, KURTA[(r() * 8) | 0], { glow: 0.3 }); } }, 2590, this.end - 200);
    for (let i = 0; i < 9; i++) this.boat(250 + i * 330 + r() * 80, L - 70 - r() * 160);
    for (const s of [420, 1500]) this.hoarding(s, R + 6, 1, 8);
  }
  boat(s, x) {
    const p = this.track.pos(s, x), g = new Geo(), c = KURTA[(this.r() * 5) | 0];
    g.hull([[-4, 1.5, 0.3], [-2.6, -0.4, 1.4], [3.2, -0.4, 1.8], [4, 1.1, 2.2], [-2, 0.95, 2.1]], c); g.block(0, 0.9, 1.4, 1.5, 1.4, 2.0, '#f2f0ea'); g.tube([0, 1, -0.6], [0, 5.2, -0.6], 0.14, 0.1, '#6b5138'); g.tri([0, 5, -0.6], [0, 3.8, -0.6], [0, 4.3, 0.9], '#f28a1a'); if (this.env.night > 0.5) g.ball(0, 5.3, -0.6, 0.4, 0.4, 0.4, '#ffd27a', { glow: 1.8 });
    const m = g.build(this.mats.solid); m.position.set(p.x, -3, p.z); m.rotation.y = this.r() * 6; this.group.add(m); this.own.push(m.geometry);
    const o = this.r() * 9; this.movers.push(t => { m.rotation.z = Math.sin(t * 0.9 + o) * 0.05; m.position.y = -3 + Math.sin(t * 1.1 + o) * 0.15; });
  }

  /* ---------- Palm Beach Road ---------- */
  palm() {
    const { r, L, R } = this;
    this.median('#b9b3a0'); this.kerb(-1, 3.5, '#c4b29a'); this.kerb(1, 4, '#c4b29a');
    this.strip(-PRE, this.end, [[L - 3.5, 0.2, '#93a052'], [L - 12, -0.6, '#7f7a50'], [L - 40, -2.6, '#6b6748'], [L - 75, -3.7, null]]); this.land(1, R + 4, R + 320, this.env.ground);
    this.every(13, (s, i) => { this.palmTree(this.put(s, L - 2.2, 0.2).solid, 7.5 + r() * 2, r() - 0.5); if (i % 2) this.palmTree(this.put(s, R + 2.2, 0.2).solid, 7.5 + r() * 2, r() - 0.5); });
    this.every(40, s => this.lamp(s, this.MX, 1, 9, 2, 0.42));
    this.every(5, s => { const x = L - 26 - r() * 34, g = this.put(s, x, -2.6).solid, w = 5 + r() * 5, c = mixc('#4b7a3a', '#6f8c3c', r()); g.ball(0, 1.1, 0, w, 3 + r() * 2, w, c, { d: 0, shade: 0.5 }); for (let i = 0; i < 3; i++) { const a = r() * 6.3; g.tube([Math.cos(a) * w * 0.3, 0.6, Math.sin(a) * w * 0.3], [Math.cos(a) * w * 0.5, -1, Math.sin(a) * w * 0.5], 0.14, 0.1, '#5a4632', { n: 3 }); } });
    /* flamingos on the mudflats, and a flock in the air */
    this.every(9, s => { const n = r() < 0.3 ? 5 : 1; for (let i = 0; i < n; i++) this.flamingo(this.put(s + r() * 8, L - 66 - r() * 60, -3.2, r() * 6).solid); });
    this.birds('#ff9fae', 24, 600, -46, 20); this.birds('#ffb4bd', 18, 2300, -60, 24);
    this.every(8, s => { if (r() < 0.4) this.person(this.put(s, r() < 0.7 ? L - 2.8 : R + 3, 0.2).solid, 0, 0); });
    const tw = (s, x) => { const d = 20 + r() * 8, h = 45 + r() * 65, b = this.put(s + d / 2, R + x), t = HOMES[(r() * 8) | 0]; this.slab(b, 0, 18, d, h, t); b.solid.block(0, 0, 0, 24, 5, d + 6, mixc(t, '#000', 0.15)); for (const k of [-d / 2 + 2, d / 2 - 2]) b.solid.block(-9.3, 5, k, 0.9, h, 1.8, ['#c8694a', '#3d8a86', '#d8a13a'][(r() * 3) | 0]); return d; };
    this.row(1, 0, -PRE + 20, this.end, s => tw(s, 34) + 16 + r() * 26); this.row(1, 0, -PRE + 40, this.end, s => tw(s, 82 + r() * 20) + 20 + r() * 30);
    this.every(11, s => this.tree(this.put(s, R + 10 + r() * 6).solid, 5 + r() * 3, undefined, r() < 0.35 ? '#e8542a' : null));
    for (const s of [700, 1500, 2300, 3050]) this.hoarding(s, R + 7, 1, 7);
  }
  flamingo(g) { const p = '#ff93a5', q = '#ffc4cc'; g.tube([0, 0, 0], [0, 1.0, 0], 0.05, 0.05, '#e86a7e', { n: 3 }); g.tube([0.16, 0, 0], [0.12, 1.0, 0], 0.05, 0.05, '#e86a7e', { n: 3 }); g.ball(0.06, 1.2, 0, 0.42, 0.42, 0.85, p, { d: 0 }); g.tube([0.06, 1.3, -0.35], [0.06, 1.95, -0.55], 0.11, 0.09, q, { n: 4 }); g.tube([0.06, 1.95, -0.55], [0.06, 1.75, -0.85], 0.1, 0.05, q, { n: 4 }); }
  birds(c, n, s, x, y) {
    const p = this.track.pos(s, x, y), at = new THREE.Group(), list = [];
    for (let i = 0; i < n; i++) { const g = new Geo(); g.tri([0, 0, -0.5], [0, 0, 0.5], [-1.3, 0.35, 0.2], c, 0.2); g.tri([0, 0, -0.5], [0, 0, 0.5], [1.3, 0.35, 0.2], c, 0.2); g.tube([0, 0, -1.1], [0, 0, 1], 0.12, 0.16, c, { n: 3 }); const m = g.build(this.mats.solid); const k = Math.ceil(i / 2) * (i % 2 ? 1 : -1); m.position.set(k * 1.7 + this.r(), this.r() * 1.5, Math.abs(k) * 1.6 + this.r()); at.add(m); list.push(m); this.own.push(m.geometry); }
    at.position.set(p.x, p.y, p.z); at.rotation.y = -p.h - 0.5; this.group.add(at);
    this.movers.push(t => { const u = (t * 7) % 420 - 160; at.position.set(p.x + Math.sin(p.h + 0.5) * u, p.y + Math.sin(t * 0.4) * 2, p.z - Math.cos(p.h + 0.5) * u); for (let i = 0; i < list.length; i++) list[i].scale.y = Math.sin(t * 7 + i) * 2.2; });
  }

  /* ---------- South Mumbai ---------- */
  sobo() {
    const { r, L, R } = this, pav = ['#b7a88e', '#aa9b82'];
    this.kerb(-1, 5, pav); this.kerb(1, 5, pav); this.land(-1, -L + 5, 260, this.env.ground); this.land(1, R + 5, 260, this.env.ground);
    const rows = (side, back = 0) => (s0, s1) => this.row(side, 0, s0, s1, s => {
      const d = 18 + r() * 16, w = 17, h = 14 + r() * 8, x = side * (this.HW + 5.5 + back + w / 2), t = FORT[(r() * 5) | 0], b = this.put(s + d / 2, x), g = b.solid, tiled = r() < 0.5;
      this.slab(b, 3, w, d, h, t, { bare: tiled }); const f = -side * (w / 2);
      g.block(f - side * 0.9, 0, 0, 2.2, 4, d + 0.2, mixc(t, '#fff', 0.12)); for (let z = -d / 2 + 1.6; z < d / 2 - 0.5; z += 3.2) { g.box(f - side * 2.03, 1.7, z, 0.06, 2.9, 2.3, '#6a5238'); if (r() < 0.3) for (let y = 0.5; y < 3; y += 0.28) g.box(f - side * 2.07, y, z, 0.05, 0.2, 2.2, '#8d959a'); else { g.box(f - side * 2.05, 2.5, z, 0.06, 1.1, 2.1, '#ffd791', { glow: 0.55 }); for (const q of [-0.7, 0, 0.7]) g.box(f - side * 2.12, 0.9 + r() * 0.5, z + q, 0.2, 1, 0.5, KURTA[(r() * 8) | 0], { glow: 0.1 }); } }
      { const S = signs().shops, ry = side < 0 ? Math.PI / 2 : -Math.PI / 2; for (let z = -d / 2 + 2.6; z < d / 2 - 2; z += 5.2) b.sign.sign(f - side * 2.08, 3.6, z, 3.3, 0.66, S[(r() * S.length) | 0], 0.2, ry); }
      if (tiled) g.gable(0, h, 0, w + 1.2, 5, d + 0.8, '#9a4a35', t);
      if (r() < 0.35) { g.cyl(f + side * 2.4, h, d / 2 - 2.4, 4.6, 5, t, { n: 8 }); g.dome(f + side * 2.4, h + 5, d / 2 - 2.4, 5, 3.4, r() < 0.5 ? '#8d3f34' : '#c9b48c'); g.tube([f + side * 2.4, h + 8.2, d / 2 - 2.4], [f + side * 2.4, h + 10.4, d / 2 - 2.4], 0.2, 0.05, '#c9a13a'); }
      for (const y of [4.3, 8.6]) if (h > y + 4) g.box(f - side * 0.7, y, 0, 1.5, 0.25, d * 0.7, '#6f4a34');
      return d + 1.2 + (r() < 0.2 ? 9 : 0);
    });
    const left = rows(-1), right = rows(1), end = this.end;
    left(300, 850); left(980, 1560); left(1680, 2560); left(2930, end); right(230, 760); right(880, 1500); right(1640, end);
    rows(-1, 34)(1562, 1676); rows(1, 34)(1504, 1636); /* the square around the fountain */
    this.every(15, (s, i) => { const k = i % 2 ? 1 : -1; if ((k > 0 && s < 210)) return; this.tree(this.put(s, k * (this.HW + 3.7), 0.2).solid, 6.5 + r() * 2.5, undefined, r() < 0.3 ? '#e8542a' : null); });
    this.every(30, s => this.lamp(s, L - 0.6, 1, 6.5)); this.every(4.2, s => { if (r() < 0.55) this.person(this.put(s, (r() < 0.5 ? -1 : 1) * (this.HW + 1 + r() * 2), 0.2).solid, 0, 0); });
    this.every(95, s => this.stall(s, L - 2.6, -1), 260);
    /* Gateway plaza and harbour on the right, the grand hotel on the left */
    this.gateway(this.put(120, R + 46, 0.2, Math.PI / 2)); this.strip(-PRE, 320, [[R + 70, -0.02, '#4f8190'], [420, -0.02, null]], { step: 25 });
    this.every(6, s => { for (let i = 0; i < 2; i++) this.person(this.put(s + r() * 4, R + 8 + r() * 26, 0.05).solid, 0, 0); }, 40, 210);
    this.hotel(this.put(105, L - 30));
    this.clockTower(this.put(900, R + 30)); this.domedHall(this.put(915, L - 28));
    this.fountain(this.put(1600, L - 19)); this.fountain(this.put(1570, R + 20));
    this.csmt(this.put(2745, L - 34));
    for (const s of [520, 1300, 2300]) this.hoarding(s, R + 5.4, 1, 17);
  }
  gateway({ solid: g }) {
    const c = '#d6b27a', d = '#b98f58', y = '#e6c892';
    g.block(0, -0.2, 0, 44, 0.5, 26, '#c4b08e');
    for (const x of [-15, -7.6, 7.6, 15]) g.block(x, 0, 0, x * x > 100 ? 7 : 5.2, 17, 13, c, { shade: 0.15 });
    g.block(0, 13.6, 0, 15, 9.4, 12.6, c); g.block(0, 17, 0, 38, 5.6, 13.4, c);
    for (let i = 0; i < 9; i++) { const a = Math.PI * i / 8, b = Math.PI * (i + 1) / 8; if (i < 8) for (const z of [-6.8, 6.8]) g.quad([Math.cos(a) * 5, 8.5 + Math.sin(a) * 6, z], [Math.cos(b) * 5, 8.5 + Math.sin(b) * 6, z], [Math.cos(b) * 6.2, 8.5 + Math.sin(b) * 7.4, z], [Math.cos(a) * 6.2, 8.5 + Math.sin(a) * 7.4, z], y); }
    for (const x of [-11.3, 11.3]) for (const z of [-6.6, 6.6]) { g.box(x, 6, z, 4.2, 9, 0.3, '#6e5232'); g.box(x, 13.4, z, 5.4, 2.4, 0.3, d); }
    g.block(0, 22.6, 0, 39.4, 0.9, 14.4, y); g.block(0, 16.6, 0, 39, 0.6, 14, y); for (let x = -18; x <= 18; x += 2) g.block(x, 23.5, 7, 1, 1, 0.6, c);
    for (const x of [-7.6, 7.6]) for (const z of [-5, 5]) { g.cyl(x, 0, z, 4, 27, c, { n: 8 }); g.cyl(x, 26, z, 5, 0.8, y, { n: 8 }); g.dome(x, 27, z, 4, 3, d, { n: 8 }); g.tube([x, 30, z], [x, 32.4, z], 0.3, 0.05, '#c9a13a'); }
  }
  hotel(b) {
    const g = b.solid, st = '#b9ab98', red = '#b4503c', W = 20, D = 92;
    this.slab(b, 3, W, D, 24, st, { bare: true }); g.block(0, 24, 0, W + 1, 0.9, D + 1, '#e4d8c2');
    g.gable(0, 24.9, 0, W, 5, W, red, st); const back = g.push(g.m(0, 0, 0, 1, 1, 1, { ry: Math.PI / 2 })); g.gable(0, 24.9, 0, D, 5.5, W, red, st); back();
    g.cyl(4, 24, 0, 15, 9, st, { n: 12 }); g.cyl(4, 32.5, 0, 16, 1, '#e4d8c2', { n: 12 }); g.dome(4, 33.5, 0, 15, 12, red, { n: 14 }); g.cyl(4, 45, 0, 2.6, 3, '#e4d8c2', { n: 8 }); g.dome(4, 48, 0, 2.8, 2, red, { n: 8 }); g.tube([4, 50, 0], [4, 54, 0], 0.3, 0.05, '#c9a13a');
    for (const z of [-D / 2 + 4, -20, 20, D / 2 - 4]) { g.cyl(W / 2 - 1, 0, z, 7.6, 29, st, { n: 10 }); g.cyl(W / 2 - 1, 28.4, z, 8.4, 0.9, '#e4d8c2', { n: 10 }); g.dome(W / 2 - 1, 29.3, z, 7.6, 6, red, { n: 10 }); g.tube([W / 2 - 1, 35, z], [W / 2 - 1, 38, z], 0.25, 0.05, '#c9a13a'); }
    this.slab({ ...b }, 0, 18, 26, 74, '#d8d0c2', { x: -6, z: -72 }); g.block(W / 2 + 2, 0, 0, 5, 5, 16, '#e4d8c2');
  }
  clockTower({ solid: g, sign: d }) {
    const c = '#c6a877', k = '#a78958'; g.block(0, 0, 0, 30, 14, 34, c); g.gable(0, 14, 0, 30, 7, 34, '#8a4a38', c);
    g.block(-9, 0, 12, 10, 34, 10, c, { shade: 0.15 }); g.block(-9, 34, 12, 8.6, 18, 8.6, c); for (const y of [12, 23, 34, 46]) g.block(-9, y, 12, 10.8, 0.8, 10.8, '#e2cfa4');
    d.sign(-9, 41, 16.5, 5.6, 5.6, signs().clock, 0.25); d.sign(-13.5, 41, 12, 5.6, 5.6, signs().clock, 0.25, -Math.PI / 2); g.cyl(-9, 52, 12, 9, 7, k, { n: 8 }); g.cyl(-9, 59, 12, 9, 13, c, { n: 8, top: 0.05 });
    for (const x of [-13, -5]) for (const z of [8, 16]) { g.block(x, 34, z, 1.3, 20, 1.3, k); g.cyl(x, 54, z, 1.6, 4, c, { n: 5, top: 0.05 }); }
  }
  domedHall(b) { const g = b.solid, c = '#d8cbb0'; this.slab(b, 3, 26, 40, 15, c, { bare: true }); g.block(0, 15, 0, 27, 1, 41, '#efe5cd'); g.cyl(0, 16, 0, 16, 7, c, { n: 12 }); g.dome(0, 23, 0, 17, 13, '#efe9da', { n: 14 }); g.cyl(0, 35.5, 0, 2, 3, c, {}); for (const z of [-17, 17]) { g.cyl(9, 16, z, 5, 3, c, {}); g.dome(9, 19, z, 5.2, 4, '#efe9da', { n: 8 }); } }
  fountain({ solid: g }) { g.cyl(0, 0, 0, 13, 0.8, '#b7a88e', { n: 12 }); g.cyl(0, 0.7, 0, 11.6, 0.16, '#5fa3b5', { n: 12 }); g.cyl(0, 0.8, 0, 4, 2.4, '#e9dfc8', { top: 0.7 }); g.cyl(0, 3.2, 0, 5.4, 0.5, '#e9dfc8', { n: 10 }); g.cyl(0, 3.7, 0, 2, 2, '#e9dfc8', { top: 0.6 }); g.block(0, 5.6, 0, 0.8, 2, 0.6, '#d8cbb0'); g.ball(0, 8, 0, 0.7, 0.8, 0.7, '#d8cbb0'); for (let i = 0; i < 8; i++) { const a = i * 0.785; g.tube([Math.cos(a) * 1.4, 3.8, Math.sin(a) * 1.4], [Math.cos(a) * 4.4, 0.9, Math.sin(a) * 4.4], 0.1, 0.16, '#dff1f6', { n: 3 }); } }
  csmt(b) {
    const g = b.solid, d = b.sign, c = '#c99f68', k = '#a8794a', y = '#ecd5a4', D = 116, X = 11;
    this.slab(b, 3, 22, D, 21, c, { bare: true }); g.block(0, 21, 0, 23.4, 1.1, D + 1.4, y); g.block(0, 13.4, 0, 23, 0.6, D + 1, y);
    const back = g.push(g.m(0, 0, 0, 1, 1, 1, { ry: Math.PI / 2 })); g.gable(0, 22, 0, D, 7, 22, '#7c4a3a', c); back();
    g.block(4, 0, 0, 19, 31, 19, c, { shade: 0.12 }); g.block(4, 31, 0, 20.4, 1, 20.4, y); g.cyl(4, 32, 0, 16, 8, c, { n: 8 }); g.cyl(4, 40, 0, 17, 0.9, y, { n: 8 }); g.dome(4, 40.9, 0, 15.6, 14, '#b9a583', { n: 8 }); g.cyl(4, 54, 0, 3, 3.4, y, { n: 8 }); g.cyl(4, 57.4, 0, 2.6, 5, k, { n: 8, top: 0.05 });
    b.sign.sign(X + 2.9, 24.6, 0, 6.4, 6.4, signs().clock, 0.3, Math.PI / 2);
    for (const z of [-9, 9]) for (const x of [-5, 13]) { g.block(x, 0, z, 2.6, 36, 2.6, k); g.cyl(x, 36, z, 3, 6.5, c, { n: 6, top: 0.05 }); }
    for (const z of [-D / 2 + 6, -30, 30, D / 2 - 6]) { g.block(X - 1, 0, z, 9, 28, 9, c, { shade: 0.12 }); g.block(X - 1, 28, z, 10, 0.8, 10, y); g.cyl(X - 1, 28.8, z, 9, 9, '#7c4a3a', { n: 4, top: 0.05, ry: Math.PI / 4 }); for (const o of [-4, 4]) g.cyl(X + 3, 28.8, z + o, 1.5, 4.5, k, { n: 5, top: 0.05 }); g.box(X + 3.6, 9, z, 0.2, 8, 4, '#4a3524'); g.box(X + 3.6, 21, z, 0.2, 5, 3, '#4a3524'); }
    for (let z = -50; z <= 50; z += 4) if (Math.abs(z) > 11) { g.box(X + 0.15, 4.4, z, 0.3, 6.2, 2.4, '#4a3524'); g.block(X + 0.6, 0, z + 2, 0.9, 21, 0.7, y); }
  }

  /* ---------- Bandra-Worli Sea Link ---------- */
  sealink() {
    const { r, L, R, HW } = this, len = this.track.len, c = '#d9dcd8', dk = '#a9b0b0', on = 230, off = len - 210;
    const a = HW, b = a + MED; this.strip(-PRE, this.end, [[a, 0, c], [a + 0.3, 0.85, c], [a + 0.6, 0.85, dk], [a + 0.6, 0, dk], [b - 0.6, 0, dk], [b - 0.6, 0.85, c], [b - 0.3, 0.85, c], [b, 0]]);
    const rail = (x, k) => this.strip(-PRE, this.end, [[x, 0, c], [x + k * 0.25, 0.8, c], [x + k * 0.6, 0.8, dk], [x + k * 0.9, -1.7, dk], [x + k * 5, -2.6, null]]); rail(L, -1); rail(R, 1);
    this.strip(on - 60, off + 60, [[L - 5.5 + 9, -2.6, '#7f8a8c'], [R - 3.5, -2.6, null]]);
    for (const x of [L - 0.35, R + 0.35]) this.strip(-PRE, this.end, [[x, 1.12, '#eef0ec'], [x + 0.1, 1.18, null]]);
    this.every(5, s => { for (const x of [L - 0.35, R + 0.35]) this.put(s, x, 0.8).solid.block(0, 0, 0, 0.08, 0.36, 0.08, '#eef0ec'); });
    this.every(45, s => { const y = this.track.at(s).y; for (const x of [0, HW * 2 + MED]) { const g = this.put(s, x, -2.6).solid; g.block(0, -1.4, 0, HW * 1.5, 1.4, 3, dk); g.block(0, -y - 4, 0, HW * 0.9, y + 3, 2.4, c, { shade: 0.2 }); g.block(0, -y - 2.6, 0, HW * 1.5, 1.6, 5, dk); } }, on, off);
    this.every(45, s => { this.lamp(s + 20, this.MX, 1, 9, 2, 0.5); });
    this.pylon(850, 46, 95, 7); this.pylon(1890, 84, 165, 9); this.pylon(2270, 84, 165, 9);
    /* land at both ends */
    this.strip(-PRE, on, [[L - 0.9, -0.2, '#8f9488'], [L - 26, -0.6, '#7d7f78'], [L - 40, -4, null]], {}); this.strip(-PRE, on + 40, [[R + 0.9, -0.2, this.env.ground], [R + 300, -0.2, null]], { step: 25 });
    this.strip(off, this.end, [[R + 0.9, -0.2, this.env.ground], [R + 300, -0.2, null]], { step: 25 }); this.strip(off, this.end, [[L - 0.9, -0.2, '#7f9a56'], [L - 60, -0.4, '#c9b48c'], [L - 90, -4, null]], {});
    const city = (s0, s1) => { this.row(1, 0, s0, s1, s => { const d = 24 + r() * 12; this.slab(this.put(s + d / 2, R + 26), r() < 0.5 ? 2 : 0, 20, d, 50 + r() * 90, r() < 0.5 ? GLASS[(r() * 3) | 0] : HOMES[(r() * 8) | 0]); return d + 12; }); this.every(12, s => this.palmTree(this.put(s, R + 5).solid, 7 + r() * 2, r() - 0.5), s0, s1); };
    city(-PRE + 20, 190); city(off + 60, this.end); this.every(11, s => this.palmTree(this.put(s, L - 6 - r() * 20, -0.4).solid, 7 + r() * 3, r() - 0.5), off + 40, this.end);
    /* Worli fort and fishing village on the point */
    { const b = this.put(330, L - 95, -3.5), g = b.solid; g.cyl(0, -1, 0, 80, 3.4, '#8b7a5e', { n: 12, top: 0.85 }); g.block(0, 2.4, 0, 30, 6, 24, '#8a7a66'); for (const x of [-15, 15]) for (const z of [-12, 12]) g.cyl(x, 2.4, z, 7, 8, '#7a6b58', { n: 8, top: 0.85 }); for (let i = 0; i < 16; i++) { const q = r() * 6.3, k = 22 + r() * 10; g.block(Math.cos(q) * k, 2.4, Math.sin(q) * k, 5, 3 + r() * 3, 5, ['#4f93b8', '#e9c46a', '#d98c6a', '#8fb996', '#e8e2d6'][(r() * 5) | 0]); } }
    for (let i = 0; i < 16; i++) this.boat(400 + i * 210 + r() * 90, (i % 2 ? L - 30 - r() * 120 : R + 30 + r() * 120));
    this.birds('#ffffff', 14, 1300, 40, 16);
  }
  pylon(s, H, reach, n) {
    const { HW, MX } = this, y = this.track.at(s).y, W = HW * 2 + MED / 2 + 2.6, c = '#e6e5dd', b = this.put(s, MX), g = b.solid, top = H * 0.62;
    for (const k of [-1, 1]) { g.tube([k * W * 0.86, -y - 4, 0], [k * W, 0, 0], 4.6, 4.2, c, { n: 4 }); g.tube([k * W, 0, 0], [k * 1.6, top, 0], 4.2, 3.2, c, { n: 4 }); }
    g.block(0, top - 2, 0, 5.4, H - top + 2, 4.2, c); g.block(0, H, 0, 3.6, 2.6, 3, '#c9c9c0'); g.block(0, -4, 0, W * 2, 2, 4, c); g.ball(0, H + 3.4, 0, 0.9, 0.9, 0.9, '#ff3a22', { glow: 1.6 });
    /* cables, drawn in world space because the deck may curve */
    const T = this.track, o = T.pos(s, MX), id = new THREE.Matrix4();
    for (let i = 1; i <= n; i++) for (const dir of [-1, 1]) for (const k of [-1, 1]) {
      const q = T.pos(s + dir * reach * i / n, MX + k * (W - 1.6), 0.7), g2 = this.block(s).solid; g2.base = id.clone();
      g2.tube([o.x + Math.cos(o.h) * k * 1.2, o.y + top + (H - top - 1) * i / n, o.z + Math.sin(o.h) * k * 1.2], [q.x, q.y, q.z], 0.3, 0.3, '#f4f3ec', { n: 3 });
    }
  }

  /* ---------- Ghodbunder Road ---------- */
  ghodbunder() {
    const { r, L, R, HW } = this, G = this.env.ground;
    this.median('#a9a592', true); this.kerb(-1, 2.4, '#9b9482'); this.kerb(1, 3, '#9b9482');
    /* Yeoor hills on the left */
    const T = this.track, N = [2.4, 9, 18, 30, 44, 60, 78, 98, 120], hill = (s, i) => i < 2 ? -0.1 - 0.0 * i : Math.pow((i - 1) / 7, 1.25) * (42 + 22 * Math.sin(s / 170 + 1) + 14 * Math.sin(s / 61)) + (i > 2 ? 3 * Math.sin(s / 23 + i * 2.1) : 0);
    const P = (s, i) => { const p = T.pos(s, L - N[i], hill(s, i)); return [p.x, p.y, p.z]; };
    for (let s = -PRE; s < this.end - 15; s += 15) { const g = this.block(s).solid; for (let i = 0; i < 8; i++) { g.base.identity(); const k = mixc(['#6a9a40', '#5d8f3f', '#4c8038', '#437534'][Math.min(3, i >> 1)], '#8a7a4a', r() * 0.18); g.quad(P(s, i), P(s, i + 1), P(s + 15, i + 1), P(s + 15, i), k); } }
    this.every(4.5, s => { const i = 1 + ((r() * 6.9) | 0), x = N[i] + r() * 6, p = T.pos(s, L - x), y = hill(s, i) + (hill(s, i + 1) - hill(s, i)) * (x - N[i]) / (N[i + 1] - N[i]); const b = this.block(s); b.solid.at({ x: p.x, y: p.y + y - 0.4, z: p.z }, r() * 6); this.tree(b.solid, 6 + r() * 5); });
    /* open land, towers and a creek glimpse on the right */
    this.strip(-PRE, this.end, [[R + 3, -0.05, G], [R + 40, -0.4, '#6b9a48'], [R + 150, -6, null]], { step: 15 });
    this.every(9, s => { this.tree(this.put(s, R + 5 + r() * 9, -0.2).solid, 5 + r() * 4, undefined, r() < 0.2 ? '#f2b431' : null); });
    this.row(1, 0, -PRE + 20, this.end, s => { if (r() < 0.25) return 40; const d = 20 + r() * 8, h = 48 + r() * 60, b = this.put(s + d / 2, R + 32 + r() * 26, -2), t = HOMES[(r() * 8) | 0]; this.slab(b, 0, 18, d, h, t); b.solid.block(0, 0, 0, 24, 6, d + 5, mixc(t, '#000', 0.2)); for (const k of [-d / 2 + 2, d / 2 - 2]) b.solid.block(-9.3, 6, k, 0.9, h - 4, 1.8, ['#c8694a', '#3d8a86', '#5a6fa8'][(r() * 3) | 0]); return d + 18 + r() * 34; });
    this.every(38, s => this.lamp(s, L - 0.7, 1, 9)); this.every(75, s => this.stall(s, L - 3.4, -1), 90); this.every(9, s => { if (r() < 0.35) this.person(this.put(s, r() < 0.5 ? L - 1.6 : R + 1.8, 0.2).solid, 0, 0); });
    /* half-built metro on the median */
    this.metro(300, 1650, false); this.crane(980); this.crane(1500);
    for (const s of [420, 1250, 2150, 2850, 3500]) this.hoarding(s, R + 7, 1, 7);
    { const b = this.put(2500, L - 9, 0, 0.5), g = b.solid; /* roadside temple */ g.block(0, 0, 0, 7, 0.6, 7, '#e9e2d2'); g.block(0, 0.6, 0, 5, 4, 5, '#f28a1a'); for (let i = 0; i < 6; i++) g.block(0, 4.6 + i * 1.1, 0, 4.6 - i * 0.7, 1.1, 4.6 - i * 0.7, i % 2 ? '#f6b90f' : '#f2f0ea'); g.ball(0, 11.7, 0, 0.9, 1.1, 0.9, '#e0b030', { glow: 0.3 }); g.tri([0, 13.4, 0], [0, 12.4, 0], [1.4, 12.9, 0], '#f28a1a'); g.box(0, 2.2, 2.52, 1.8, 3, 0.1, '#3a2418'); }
  }
  metro(s0, s1, done = true, y = 9.2) {
    const { MX, HW } = this, c = '#b9beba', d = '#9aa19e';
    this.every(30, s => { const g = this.put(s, MX, 0.3).solid; g.cyl(0, 0, 0, 1.75, y - 1.6, c, { n: 8, shade: 0.15 }); g.hull([[-1, y - 1.7, 1.8], [1, y - 1.7, 1.8], [1.2, y - 0.4, 8], [1.2, y, 8.4], [-1.2, y, 8.4], [-1.2, y - 0.4, 8]], c); }, s0, s1);
    if (!done) { this.every(30, (s, i) => { if (i % 5 < 3) this.strip(s, Math.min(s1, s + 30), [[MX - 4.4, y + 1.7, c], [MX - 4.6, y + 1.2, d], [MX - 2.4, y + 0.3, d], [MX + 2.4, y + 0.3, d], [MX + 4.6, y + 1.2, c], [MX + 4.4, y + 1.7, c], [MX - 4.4, y + 1.7, null]], { step: 15 }); else { const g = this.put(s, MX, y).solid; for (const k of [-1, 0, 1]) g.tube([k, 0, 0], [k, 2.4, 0], 0.08, 0.08, '#a5573a', { n: 3 }); } }, s0, s1); return; }
    this.strip(s0 - 10, s1 + 10, [[MX - 4.5, y + 2.5, c], [MX - 4.7, y + 1.2, d], [MX - 2.4, y + 0.3, d], [MX + 2.4, y + 0.3, d], [MX + 4.7, y + 1.2, c], [MX + 4.5, y + 2.5, c], [MX + 4.3, y + 1.4, c], [MX - 4.3, y + 1.4, c], [MX - 4.5, y + 2.5, null]]);
    this.every(300, s => { const g = this.put(s, MX, y + 1.4).solid; g.block(0, 0, 0, 15, 0.4, 70, '#c9cdc9'); for (const k of [-7, 7]) { g.block(k, 0.4, 0, 0.3, 3, 70, '#8fb0bd'); for (let z = -30; z <= 30; z += 12) g.block(k, 0, z, 0.6, 7, 0.6, '#d9dcd8'); } g.hull([[-36, 7, 16], [36, 7, 16], [36, 7.8, 9], [-36, 7.8, 9]], '#c23a2b'); g.block(0, -1.4, 0, 15.4, 1.4, 70, '#d9dcd8'); }, s0 + 150, s1);
    /* a train that runs the line */
    const cars = Array.from({ length: 4 }, () => { const g = new Geo(); g.hull([[-9, 0.3, 2.7], [9, 0.3, 2.7], [9, 3.2, 2.7], [8.8, 3.7, 2.2], [-8.8, 3.7, 2.2], [-9, 3.2, 2.7]], '#d5dadd'); g.box(0, 2.2, 0, 2.74, 1.0, 16.5, '#22303a'); for (let z = -7; z < 8; z += 2.3) g.box(0, 2.2, z, 2.76, 0.8, 1.7, '#ffeec2', { glow: 0.8 }); g.box(0, 1.2, 0, 2.75, 0.4, 17.9, '#c23a2b'); const m = g.build(this.mats.solid); this.group.add(m); this.own.push(m.geometry); return m; });
    const q = {}; this.movers.push((t, dt, ps) => { const L = s1 - s0 - 90, u = (t * 24) % (L * 1.2); cars.forEach((m, i) => { const s = s1 - 10 - u - i * 18.6; m.visible = s > s0; this.track.pos(s, MX + 1.8, y + 1.4, q); m.position.set(q.x, q.y, q.z); m.rotation.set(0, -q.h, 0); }); });
  }
  crane(s) { const g = this.put(s, this.R + 20).solid, c = '#f6b90f'; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.tube([x, 0, z], [x, 58, z], 0.3, 0.3, c, { n: 3 }); for (let y = 2; y < 58; y += 4) { g.box(0, y, 1, 2, 0.2, 0.2, c); g.box(0, y, -1, 2, 0.2, 0.2, c); g.tube([-1, y, 1], [1, y + 4, 1], 0.16, 0.16, c, { n: 3 }); } g.box(-14, 58, 0, 48, 1, 1, c); g.box(9, 57, 0, 5, 3, 3, '#7c838b'); g.block(0, 58, 0, 2, 7, 2, c); g.tube([0, 65, 0], [-34, 58.5, 0], 0.2, 0.2, '#50565e', { n: 3 }); g.tube([-26, 57.5, 0], [-26, 34, 0], 0.14, 0.14, '#50565e', { n: 3 }); g.box(-26, 33, 0, 5, 1, 1.4, '#a5573a'); }

  /* ---------- Western Express Highway ---------- */
  weh() {
    const { r, L, R, HW, track: T } = this, G = this.env.ground, up = s => T.at(s).y > 0.35;
    this.median('#aeb2ab', false);
    const runs = []; let from = null; for (let s = -PRE; s < this.end; s += STEP) { const u = up(s); if (u && from == null) from = s; if (!u && from != null) { runs.push([from, s]); from = null; } }
    /* ground level at the sides, always at y = 0 */
    for (const k of [-1, 1]) { const x = k < 0 ? -L : R; this.strip(-PRE, this.end, [[k * (x + 0.05), -0.06, '#4a4f52', 1], [k * (x + 9), -0.06, '#7e7c70', 1], [k * (x + 12), 0.05, G, 1], [k * (x + 260), 0.05, null, 1]], { step: 10 }); }
    /* flyover sides and crash barriers */
    const c = '#b4b9b6', kb = ['#f6c21a', '#1d1e22'];
    for (const [x, k] of [[L, -1], [R, 1]]) this.strip(-PRE, this.end, [[x, 0, c], [x + k * 0.2, 0.85, c], [x + k * 0.5, 0.85, '#8f9694'], [x + k * 0.55, -0.1, '#8f9694'], [x + k * 0.55, -0.06, null, 1]]);
    for (const [a, b] of runs) for (const [x, k] of [[L, -1], [R, 1]]) this.strip(a, b, [[x + k * 0.56, 0.6, kb], [x + k * 0.56, 0.3, null]]);
    this.every(28, s => { const y = T.at(s).y; this.lamp(s, L - 0.7, 1, 9.5, 1, 0.3); this.lamp(s + 14, R + 0.7, -1, 9.5, 1, 0.3); });
    this.flat = () => 0;
    const clear = s => !this.route.places.some(p => Math.abs(p[0] - 30 - s) < 12);
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? L : R;
      /* low homes with blue monsoon sheets, then towers */
      this.row(side, 0, -PRE + 20, this.end, s => { const d = 6 + r() * 5; if (r() < 0.3) { this.tree(this.put(s + 3, x0 + side * (15 + r() * 4)).solid, 7 + r() * 4); return 8; } const g = this.put(s + d / 2, x0 + side * 17).solid, h = 3 + ((r() * 3) | 0) * 2.8, t = ['#5fa3b5', '#d98c6a', '#e9c46a', '#8fb996', '#c9b6a0', '#b0606a'][(r() * 6) | 0]; g.block(0, 0, 0, 8, h, d, t, { shade: 0.2 }); for (let y = 0.6; y < h - 1; y += 2.8) { g.box(-side * 4.02, y + 0.9, -d * 0.22, 0.08, 1.9, 1, '#3a4550'); g.box(-side * 4.02, y + 1.2, d * 0.2, 0.08, 1, 1.4, r() < 0.5 ? '#ffd58a' : '#3a4550', { glow: r() < 0.5 ? 0.6 : 0 }); } g.box(-side * 0.6, h + 0.25, 0, 9.4, 0.14, d + 0.5, r() < 0.7 ? '#2f7fd0' : '#8a8f94', { rz: side * -0.1 }); if (r() < 0.5) g.cyl(1, h + 0.3, 0, 1.4, 1.5, '#1f2126', { n: 6 }); return d + 0.6; });
      this.row(side, 0, -PRE + 30, this.end, s => { const d = 20 + r() * 14, gl = r() < 0.4; this.slab(this.put(s + d / 2, x0 + side * (38 + r() * 10)), gl ? 2 : 0, 18, d, 26 + r() * 70, gl ? GLASS[(r() * 3) | 0] : HOMES[(r() * 8) | 0]); return d + 10 + r() * 22; });
      this.every(210, s => this.hoarding(s + (side > 0 ? 100 : 0), x0 + side * 10.5, side, 9), 90);
    }
    this.every(16, s => { if (r() < 0.6) { const g = this.put(s, L - 10.5, 0.05).solid; this.person(g, 0, 0); if (r() < 0.6) { const k = KURTA[(r() * 8) | 0]; g.cyl(0, 1.95, 0, 1.3, 0.35, k, { n: 8, top: 0.1 }); g.tube([0, 1.2, 0], [0, 2, 0], 0.05, 0.05, '#222', { n: 3 }); } } });
    this.flat = null;
    this.metro(1950, 2320); this.metro(2640, 3200); this.metro(3860, this.end - 60);
    /* a jet on its way into the airport at Vile Parle */
    const g = new Geo(), w = '#f2f0ea'; g.tube([0, 0, -17], [0, 0, 12], 3.8, 3.8, w, { n: 10 }); g.ball(0, 0, -17, 3.8, 3.8, 6, w); g.tube([0, 0, 12], [0, 0.9, 20], 3.8, 1.1, w, { n: 10 });
    for (const k of [-1, 1]) { g.quad([k * 1.6, -0.8, -5], [k * 17, 0.5, 5], [k * 17, 0.5, 7.4], [k * 1.6, -0.8, 3], '#c5cad0'); g.quad([k * 0.5, 0.9, 15], [k * 6.4, 1.3, 19], [k * 6.4, 1.3, 20.6], [k * 0.5, 0.9, 19.5], '#c5cad0'); g.tube([k * 5.6, -1.5, -3.4], [k * 5.6, -1.5, 0.6], 2, 1.6, '#8c939b', { n: 8 }); g.tube([k * 2, -1.5, 1], [k * 2, -3.4, 1], 0.3, 0.3, '#444', {}); g.cyl(k * 2, -4.2, 1, 1.3, 0.6, '#1b1c1f', { rz: 0 }); g.ball(k * 17, 0.5, 6, 0.8, 0.8, 0.8, k < 0 ? '#ff3a22' : '#3aff6a', { glow: 1.8 }); g.ball(k * 2, -1, -9, 1, 1, 1, '#fff7e0', { glow: 1.9 }); }
    g.quad([0, 1.4, 13], [0, 8.4, 19], [0, 8.4, 21.6], [0, 1.4, 19.5], '#d9252a'); const jet = g.build(this.mats.solid); this.group.add(jet); this.own.push(jet.geometry);
    const p = T.pos(1180, 0); this.movers.push((t, dt, ps) => { const u = (ps - 860) * 1.7; jet.visible = u > -300 && u < 700; jet.position.set(p.x + 300 - u, 36 + Math.max(0, 60 - u * 0.12), p.z - 40 + u * 0.1); jet.rotation.y = Math.PI / 2 + 0.1; });
  }

  /* ---------- finish ---------- */
  bake() {
    const { env, mats, group } = this, F = facades();
    const fac = F.map(f => paint({ map: f.map, emissiveMap: f.lit, emissive: new THREE.Color('#ffffff'), emissiveIntensity: env.night }, 'facade'));
    const pool = new THREE.MeshBasicMaterial({ map: mats.dot, color: env.lamps, transparent: true, opacity: this.route.wet ? 0.3 : 0.34, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    /* Pushed back a little, more so at a slant, so pavements do not speckle themselves with shadow. */
    const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 8 });
    this.own.push(...fac, pool, depth); this.tris = 0;
    this.meshes = [];
    for (const b of this.blocks) {
      const add = (g, m, o = 0) => { if (!g.size) return; this.tris += g.size / 3; const q = g.build(m); q.renderOrder = o; q.matrixAutoUpdate = false; if (m === mats.solid || fac.includes(m)) { q.castShadow = q.receiveShadow = true; q.customDepthMaterial = depth; } group.add(q); this.meshes.push(q); this.own.push(q.geometry); };
      add(b.solid, mats.solid); add(b.sign, mats.sign); add(b.pool, pool, 2); b.fac.forEach((g, i) => add(g, fac[i]));
    }
    this.blocks = [];
    if (this.halos.length) {
      const p = [], c = [], z = [], k = new THREE.Color();
      for (const [x, y, zz, s, col] of this.halos) { p.push(x, y, zz); k.set(col); c.push(k.r, k.g, k.b); z.push(s); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(z, 1));
      const m = haloMat(mats.dot, env.night); this.haloMat = m; const q = new THREE.Points(g, m); q.frustumCulled = false; q.renderOrder = 5; group.add(q); this.own.push(g, m);
    }
  }
  /* The sun's shadow follows the rider; inside a tunnel daylight fades away. */
  light(at, ahead, dt, px) {
    const s = this.sun, c = s.shadow.camera, d = AIR.sunDir.value, k = (c.right - c.left) / px, x = Math.round((at.x + ahead.x * 20) / k) * k, z = Math.round((at.z + ahead.z * 20) / k) * k, y = Math.round(at.y / k) * k;
    s.target.position.set(x, y, z); s.position.set(x + d.x * 170, y + d.y * 170, z + d.z * 170);
  }
  update(cam, t, dt, ps) {
    { const want = this.tunnels && this.inTunnel(ps, -4) ? 1 : 0; this.dim += (want - this.dim) * Math.min(1, dt * 3.5); this.sun.intensity = this.base[0] * (1 - 0.85 * this.dim); this.hemi.intensity = this.base[1] * (1 - 0.5 * this.dim); AIR.mirror.value = 1 - 0.65 * this.dim; }
    this.dome.position.copy(cam.position);
    if (this.sea) { this.sea.position.x = cam.position.x; this.sea.position.z = cam.position.z; this.sea.material.uniforms.t.value = t; }
    const far = this.env.fog[2] * (this.reach || 1) + 40;
    for (const m of this.meshes) { const c = m.geometry.boundingSphere; m.visible = c.center.distanceTo(cam.position) - c.radius < far; }
    for (const f of this.movers) f(t, dt, ps);
  }
  dispose() { for (const o of this.own) o.dispose(); this.group.removeFromParent(); }
}
Object.assign(World.prototype, ROADS, CIRCUITS);
const SKINS = ['#9a6440', '#7d4e30', '#b57f55'];

/* Round soft lights that keep a sane size at any distance. */
export function haloMat(map, power = 1) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, scale: { value: 400 }, power: { value: 0.35 + power * 0.65 }, linear: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float size; attribute vec3 color; varying vec3 c; uniform float scale; void main(){ c = color; vec4 p = modelViewMatrix * vec4(position,1.); gl_PointSize = min(size * scale / -p.z + 2., 160.) * step(.001, size); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform sampler2D map; uniform float power, linear; varying vec3 c; void main(){ float a = texture2D(map, gl_PointCoord).a; vec3 k = c * a * power; gl_FragColor = vec4(linear > .5 ? k * k * 1.25 : k, a); }',
  });
}
