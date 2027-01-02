/* The realistic look: every bike and car, and the roads remade so far.
   main.js loads this only when the address ends in #real. Race rules, steering and timing are the normal game's. */
import * as THREE from '../vendor/three.js';
import { View } from './view.js';
import { G, Sky, Film } from './realgl.js';
import { RealWorld, prints, realItems } from './realcity.js';
import { readCity } from './realkit.js';
import { Bits } from './realfx.js';
import { ROUTES } from './data.js';
import { readModel, readFleet, Fleet, makeRealCar, makeRealBike, thin, carLight } from './realcar.js';

const HOME = new URL('../real/', import.meta.url), at = f => new URL(f, HOME).href;
const store = {};
const json = f => fetch(at(f)).then(r => r.json()), bytes = f => fetch(at(f)).then(r => { if (!r.ok) throw new Error(`${f} ${r.status}`); return r.arrayBuffer(); });
const pic = (f, o = {}) => new THREE.TextureLoader().loadAsync(at(f)).then(t => { t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; if (o.colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.sharp || 1; return t; });

/* Light for each sky. sun: compass side and height in degrees. sunC: its strength. film: exposure and curve. */
export const SKIES = {
  evening: { sun: [-72, 12], sunC: [6.4, 3.3, 1.45], gain: 1, vivid: 0.12, fill: 0.66, floor: 1, disc: [30, 17, 7, 1], fog: [0.00095, 0.9, 0.94, 0], lamp: [0.55, 0.34, 0.16], lit: 1, soft: 2.2, film: { exp: 0.74, glow: 0.08, tone: [1.0, 1.36, 1.2, 0.012] } },
  day: { sun: [-135, 46], sunC: [1.5, 1.38, 1.18], gain: 1, vivid: 0.4, fill: 1, floor: 1, disc: [60, 56, 48, 1], fog: [0.0008, 1, 0.9, 0], lamp: [0, 0, 0], lit: 0, soft: 1.0, film: { exp: 2.1, glow: 0.05, tone: [1.0, 1.36, 1.24, 0.01] } },
};

async function skyOf(name) { const S = SKIES[name] ? name : 'evening', [info, base, k] = await Promise.all([json(`${S}.json`), pic(`${S}.webp`), pic(`${S}-k.png`)]); Object.assign(store, { info, base, k, set: SKIES[S], name: S }); }

/* Traffic comes one file per kind of vehicle, fetched when a road first needs it. Town buses share a body; the police drive the SUV. */
const got = {}, traffic = {};
export const cars = kinds => Promise.all([...new Set(['suv', ...kinds.map(k => ({ nmmt: 'bus', tmt: 'bus', police: 'suv' })[k] || k)])].map(k => got[k] ||= bytes(`t-${k}.bin`).then(b => Object.assign(traffic, readFleet(b))).catch(e => { got[k] = null; throw e; }))).then(() => traffic);

/* Everything the new look needs, about 9 MB. tell(part) hears how far it is, 0 to 1. */
export async function load(sky = 'evening', tell = () => {}) {
  const sharp = 8, jobs = { sky: skyOf(sky), city: bytes('city.bin').then(readCity), fleet: cars(Object.keys(ROUTES.find(r => r.id === 'marine').mix)), street: bytes('street.bin').then(readCity), leaf: pic('leaf.webp', { sharp: 4, colour: true, clamp: true }), font: Promise.all(['700 40px Teko', '700 40px Mukta'].map(f => document.fonts.load(f, 'Aअ₹'))).catch(() => 0), winC: pic('win-c.webp', { sharp: 4, colour: true, clamp: true }), winL: pic('win-l.webp', { sharp: 4, clamp: true }), spots: json('windows.json'), asphalt: pic('asphalt.jpg', { sharp }), wear: pic('wear.jpg', { sharp }) };
  for (const n of ['slabs', 'plaster', 'sand', 'bed']) { jobs[`${n}C`] = pic(`${n}-c.jpg`, { sharp, colour: true }); jobs[`${n}N`] = pic(`${n}-n.jpg`, { sharp }); }
  for (const n of [...Object.values(CARS).map(c => c[0]), ...Object.values(BIKES)]) jobs[`${n}-lite`] = model(`${n}-lite`);
  let done = 0; const k = Object.keys(jobs), v = await Promise.all(Object.values(jobs).map(j => j.then(r => { tell(++done / k.length); return r; }))); k.forEach((n, i) => { if (n !== 'sky') store[n] = v[i]; }); store.towers = [0, 1, 2].map(i => new THREE.Vector4(...store.spots[`tower${i}`].slice(0, 4))); return store;
}

/* The dark under a car, where the sky cannot reach. In a race it fades right in front of the camera, where cars turn see-through. */
const UNDER_V = 'varying vec2 p, h; varying float l, e; void main(){ vec3 s = vec3(length(instanceMatrix[0].xyz), 1., length(instanceMatrix[2].xyz)); p = position.xz * s.xz; h = s.xz * vec2(.333, .375); e = min(1., min(s.x * .363, s.z * .272)); vec4 w = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); l = -w.z; gl_Position = projectionMatrix * w; }';
const UNDER = 'uniform float race; varying vec2 p, h; varying float l, e; void main(){ vec2 q = abs(p) - h + .3; float d = (length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .3) / e; gl_FragColor = vec4(0., 0., 0., (.95 - .45 * smoothstep(-.42, .10, d) - .42 * smoothstep(.0, .55, d)) * (1. - smoothstep(.3, .6, d)) * exp(-l * .006) * mix(1., smoothstep(3.2, 6.6, l), race)); }';
/* Every car and bike has its own model: a full one for the player, a simple one for rivals and lighter settings. Sizes are the normal game's. */
const CARS = { super: ['bijli', {}], classic: ['rani', { L: 4, W: 1.6, H: 1.5, tail: 0.68 }], hatch: ['chhotu', { L: 3.5, W: 1.5, H: 1.46, tail: 0.7 }], jeep: ['sherpa', { L: 3.6, W: 1.75, H: 1.8, tail: 0.72 }], tuner: ['tashan', { L: 4.3, W: 1.75, H: 1.28, tail: 0.76 }], police: ['police', { L: 4.6, W: 1.85, H: 1.8, tail: 1.02 }] };
const BIKES = { commuter: 'chai', street: 'tapori', classic: 'sahyadri', sport: 'toofan', police: 'copbike' };
const fileOf = spec => spec.look ? CARS[spec.look]?.[0] : BIKES[/POLICE/.test(spec.plateText) ? 'police' : spec.kind];
const mixed = (a, k) => `#${new THREE.Color(a).lerp(new THREE.Color('#fff'), k).getHexString()}`;
/* One model file, fetched once. models[name] is set as soon as it is here. */
const models = {}, coming = {}, model = name => coming[name] ||= bytes(`${name}.bin`).then(b => models[name] = readModel(b)).catch(e => { coming[name] = null; throw e; });

export class RealView extends View {
  constructor(canvas) {
    super(canvas); const r = this.renderer; this.film = new Film(r); this.sky = new Sky({ base: store.base, k: store.k }, store.info, store.set); this.sky.use(r);
    this.fleet = new Fleet(store.fleet); this.scene.add(this.fleet.group); this.plainShadow = this.shadow.material; this.softShadow = new THREE.ShaderMaterial({ uniforms: { race: { value: 0 } }, vertexShader: UNDER_V, fragmentShader: UNDER, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
    this.fx = new Bits(); this.scene.add(this.fx.mesh);
    this.cube = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.eye = new THREE.CubeCamera(0.4, 700, this.cube); this.eye.layers.set(2); this.face = 0;
  }
  get real() { return this.world instanceof RealWorld; }
  makeWorld(track) { const on = !this.plain && track.route.id === 'marine'; this.sky.dome.removeFromParent(); if (on) store.prints ||= prints(track.route); return on ? new RealWorld(track, store, this.sky) : super.makeWorld(track); }
  /* The player's car starts as its simple model if the full one is still on its way. */
  makeRider(spec) {
    const name = this.real && fileOf(spec); if (!name) return super.makeRider(spec); const lite = models[`${name}-lite`], full = !spec.lite && models[name], o = { ...spec, self: !spec.lite, less: full ? lite : null }, pale = spec.accent || mixed(spec.paint, 0.6);
    const b = spec.look ? makeRealCar(full || lite, { ...o, size: CARS[spec.look][1], roof: pale }) : makeRealBike(full || lite, { ...o, accent: pale }); b.rotation.order = 'YXZ'; this.scene.add(b); return b;
  }
  setBike(bike, colour) { super.setBike(bike, colour); const name = this.real && fileOf(bike); if (name && !models[name]) model(name).then(() => { if (this.bikeSpec[0] === bike && this.real) this.setBike(...this.bikeSpec); }, () => {}); }
  template(kind, v) { if (!this.real || !this.fleet.has(kind)) return super.template(kind, v); const k = `${kind}${v}${this.track.route.plate}`; return this.templates[k]?.userData.real ? this.templates[k] : this.templates[k] = this.fleet.proxy(kind, v); }
  veil(o, n) { if (!o.userData.real) { super.veil(o, n); return; } const u = o.userData; if ((u.veil || 0) === n) return; u.veil = n; if (!n) u.fade = 0; for (const m of u.mats || []) m.uniforms.uFade.value = [0, 0.3, 0.55, 0.78][n]; }
  dress() { super.dress(); if (!this.real) return; this.world.rank = this.tier; const on = this.tier > 1, s = this.world.sun; s.shadow.mapSize.set(2048, 1024); G.uShadePx.value.set(1 / 2048, 1 / 1024, store.set.soft, on ? 1 : 0); this.scene.fog.near = 200; this.scene.fog.far = 2600; }
  /* The world as the car sees it, a third of it per frame: sky, buildings, lamps and road, for the paint to mirror. */
  mirror() {
    const r = this.renderer, me = this.me; if (!me?.userData.real) return; const p = me.position; this.eye.position.set(p.x, p.y + 0.75, p.z); this.eye.updateMatrixWorld(true); if (this.eye.coordinateSystem !== r.coordinateSystem) { this.eye.coordinateSystem = r.coordinateSystem; this.eye.updateCoordinateSystem(); }
    const auto = r.shadowMap.autoUpdate, n = this.cold ? 6 : 2, t = this.cube.texture; r.shadowMap.autoUpdate = false; for (let i = 0; i < n; i++) { this.face = (this.face + 1) % 6; t.generateMipmaps = i === n - 1; r.setRenderTarget(this.cube, this.face); r.render(this.scene, this.eye.children[this.face]); } r.setRenderTarget(null); r.shadowMap.autoUpdate = auto; this.cold = false; carLight.uLive.value = t;
  }
  draw() {
    if (!this.real || this.look === 'comic') { super.draw(); return; }
    const full = this.tier > 1, c = this.cam.position; this.softShadow.uniforms.race.value = this.race ? 1 : 0; if (this.me) thin(this.me, !!this.race && !this.tier); for (const o of [this.cop, ...(this.race ? this.foes || [] : [])]) if (o) thin(o, !this.tier || o.position.distanceTo(c) > (full ? 45 : 26));
    carLight.uNear.value = full ? 1 : 0; this.lightMat.uniforms.linear.value = 1;
    this.fleet.draw([...this.live.values(), ...this.oncoming.map(c => c.o)], this.cam, full ? 30 : 16, this.t - (this.ft ?? this.t)); this.ft = this.t; if (full) this.mirror(); G.uShade.value = full ? this.world.sun.shadow.map?.depthTexture || null : null; const v = this.race?.player.v || 0, f = store.set.film;
    this.film.render(this.scene, this.cam, { samples: this.tier ? 4 : 0, exp: f.exp, glow: f.glow, tone: f.tone, move: full && v > 8 && !this.still ? 0.35 : 0, t: this.t });
  }
  loadRoute(route) {
    if (this.world && this.world.route !== route && this.real !== (!this.plain && route.id === 'marine')) this.drop();
    super.loadRoute(route); this.cold = true; this.cam.far = this.real ? 6000 : 2400; this.cam.updateProjectionMatrix(); this.shadow.material = this.real ? this.softShadow : this.plainShadow; this.fleet.group.visible = this.real; this.plainItems ||= this.items; this.items = this.real ? this.world.items ||= realItems(this.world) : this.plainItems; if (!this.real || this.env.real) return;
    /* lamps glow by themselves here, so the painted-on glows and the flat headlight patch stay off */
    this.env = { ...this.env, night: 0.2, real: true }; this.beam.visible = false; this.lightMat.uniforms.power.value = 0.35;
  }
  /* No drawn-on speed lines: the camera's own blur does that job. */
  weather(dt) {
    super.weather(dt); this.sparks.visible = !this.real; if (!this.real) { this.fx.mesh.visible = false; return; }
    /* in a crash the whole car leaves the ground, not just its body */
    const u = this.me?.userData; if (u?.real && u.shell && this.race?.player.crash > 0) { this.me.position.y += u.shell.position.y * 0.55; this.me.rotation.z += u.shell.rotation.z * 0.7; u.shell.position.y *= 0.1; u.shell.rotation.z *= 0.3; }
    this.streaks.visible = false; const p = this.race?.player, v = this.move ||= new THREE.Vector3(); if (p) v.copy(this.fwd(p)).multiplyScalar(p.v); else v.set(0, 0, 0); this.fx.step(this.bits, dt, this.track.pos(p?.s || 0, 0, 0, this.q).y, v);
  }
  spray(p, n, colour, ...a) { const at = this.bit; super.spray(p, n, colour, ...a); if (this.real) for (let i = 0; i < n; i++) this.fx.born(this.bits[(at + i) % this.bits.length], colour); }
  /* A hit throws up tyre smoke as well. */
  event(e) { super.event(e); if (this.real && e.type === 'crash') this.spray(this.me.position, 9, '#a9a9b0', 3, 0.32, 0.5); }
  /* At speed the front wheels only turn a little. */
  drive(o, r, p, dt) { super.drive(o, r, p, dt); if (o.userData.real) for (const w of o.userData.wheels) if (w.front) w.turn.rotation.y *= r.v > 12 ? 0.4 : 1; }
  clearRace() { super.clearRace(); this.cold = true; }
  get showing() { return this.plain ? 'old' : store.name; }
  /* The old look or one of the new skies, changed on the spot so they can be compared. */
  async show(name) {
    if (name === this.showing) return; if (name !== 'old' && name !== store.name) { await skyOf(name); this.sky.dispose(); this.sky = new Sky({ base: store.base, k: store.k }, store.info, store.set); this.sky.use(this.renderer); } this.plain = name === 'old';
    const route = this.track.route; this.drop(); this.world.dispose(); this.world = null; this.loadRoute(route);
  }
  /* Everything built for the other look goes: cars, cabs and riders are made again. */
  drop() {
    this.clearRace(); for (const s of Object.values(this.sets || {})) for (const o of [s.cop, ...(s.foes || [])]) o?.removeFromParent(); for (const c of this.oncoming || []) c.o.removeFromParent(); this.shade?.o.removeFromParent(); this.shade = null; this.sets = {}; this.foes = []; this.cop = null; this.oncoming = []; this.pool = {}; this.templates = {};
  }
}
