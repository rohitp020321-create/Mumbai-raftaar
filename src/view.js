/* Draws a race: riders, traffic, pickups, camera, weather and sparks. */
import * as THREE from '../vendor/three.js';
import { World, materials, bindAtlas, haloMat, ENV } from './world.js';
import { makeBike, makeVehicle, makeItems, makeGate, makeFlag } from './models.js';
import { Track, LANE } from './track.js';
import { Race } from './sim.js';
import { Post } from './post.js';
import { AIR } from './geo.js';
import { RIVALS, CAR_RIVALS } from './data.js';
import { makeCar } from './cars.js';

const VARIANTS = 3, SPARKS = 90, LIGHTS = 170;
const lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
/* Phones that are known to struggle start on the lighter picture. Everyone else starts on the full one and steps down if it is slow. */
const WEAK = /Mali-(4|T|G3|G5[127])|Adreno \(TM\) ([345]\d\d|6[01]\d)|PowerVR|SwiftShader|llvmpipe/i;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export class View {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.post = new Post(r); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    const gl = r.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); this.guess = WEAK.test(name) || (navigator.deviceMemory || 8) <= 3 ? 1 : 2; this.tier = this.guess; this.look = 'normal';
    r.outputColorSpace = THREE.SRGBColorSpace; r.sortObjects = true;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 1, 0.12, 2400); this.scene.add(this.cam);
    this.templates = {}; this.pool = {}; this.live = new Map(); this.t = 0; this.mode = 'home'; this.ratio = 2; this.panel = { x: 0, y: 0 };
    this.at = new THREE.Vector3(); this.aim = new THREE.Vector3(); this.q = {}; this.roll = 0; this.fov = 62; this.shake = 0; this.slow = 0; this.frames = 0;
    const m = materials(); this.items = makeItems(m.body);

    const shadow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: m.dot, color: '#000', transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), 64);
    shadow.frustumCulled = false; shadow.renderOrder = 1; this.shadow = shadow; this.scene.add(shadow);

    this.sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#fff' }), SPARKS);
    this.sparks.frustumCulled = false; this.bits = Array.from({ length: SPARKS }, () => ({ l: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0.1 })); this.bit = 0;
    for (let i = 0; i < SPARKS; i++) this.sparks.setColorAt(i, new THREE.Color('#fff')); this.scene.add(this.sparks);

    const g = new THREE.BufferGeometry(), attr = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(LIGHTS * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.lp = attr('position', 3); this.lc = attr('color', 3); this.ls = attr('size', 1); this.lightMat = haloMat(m.dot, 1);
    this.lights = new THREE.Points(g, this.lightMat); this.lights.frustumCulled = false; this.lights.renderOrder = 6; this.scene.add(this.lights);

    const lines = (n, col, o) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage)); const l = new THREE.LineSegments(b, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: o, depthWrite: false, fog: false })); l.frustumCulled = false; l.renderOrder = 8; l.visible = false; return l; };
    this.rain = lines(420, '#dfe9f0', 0.32); this.scene.add(this.rain); this.drops = Array.from({ length: 420 }, () => [Math.random() * 30, Math.random() * 14, Math.random() * 40]);
    this.streaks = lines(44, '#ffffff', 0); this.cam.add(this.streaks); this.wind = Array.from({ length: 44 }, () => { const a = Math.random() * 6.3, d = 1.7 + Math.random() * 2.6; return [Math.cos(a) * d, Math.sin(a) * d, -Math.random() * 26]; });
    /* pool of light from your own headlamp */
    this.beam = new THREE.Mesh(new THREE.PlaneGeometry(6, 17).rotateX(-Math.PI / 2).translate(0, 0, -10), new THREE.MeshBasicMaterial({ map: m.dot, color: '#fff0c8', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); this.beam.renderOrder = 3; this.scene.add(this.beam);
    this.resize();
  }

  resize() {
    const w = innerWidth, h = innerHeight; this.w = w; this.h = h;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.ratio)); this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h; this.frame(this.fov);
    this.lightMat.uniforms.scale.value = h * 0.55 * this.renderer.getPixelRatio();
  }
  /* fov is what you see across a landscape phone; portrait opens up vertically instead. */
  frame(fov) {
    const a = this.w / this.h, c = this.cam;
    c.fov = a >= 1.2 ? fov * 0.92 : Math.min(92, 2 * Math.atan(Math.tan(fov * 0.42 * Math.PI / 180) / Math.max(0.5, a)) * 180 / Math.PI);
    const { x, y } = this.panel; if (x || y) c.setViewOffset(this.w, this.h, -x * this.w, y * this.h, this.w, this.h); else c.clearViewOffset();
    c.updateProjectionMatrix();
  }
  /* learned: the level this phone settled on last time. 0 plain and shorter view, 1 full size but no shadows or glow, 2 everything. */
  setQuality(q, learned) { this.quality = q; this.ratio = q === 'low' ? 1 : 2; this.setTier(q === 'low' ? 0 : q === 'high' ? 2 : learned ?? this.guess); this.resize(); }
  setTier(n) { this.tier = n; if (this.world) this.dress(); if (n < 2 && this.look !== 'comic') this.post.free(); }
  setLook(l) { this.look = ['normal', 'real', 'comic'].includes(l) ? l : 'normal'; AIR.grit.value = { normal: 0.5, real: 1, comic: 0 }[this.look]; this.setTier(this.tier); }
  /* Switch the sun's shadow on or off to suit this phone. */
  dress() { const reach = this.tier ? 1 : 0.68, f = this.env.fog; this.world.reach = reach; this.scene.fog.near = f[1] * reach; this.scene.fog.far = f[2] * reach; const s = this.world.sun, on = this.tier > 1, px = this.quality === 'high' ? 2048 : 1024; if (s.shadow.mapSize.x !== px) { s.shadow.mapSize.set(px, px); s.shadow.map?.dispose(); s.shadow.map = null; } s.castShadow = on; this.shadow.material.opacity = on ? 0.42 : 0.75; }
  draw() {
    const look = ['normal', 'real', 'comic'].indexOf(this.look), full = this.tier > 1, post = full || look === 2; this.lightMat.uniforms.linear.value = post ? 1 : 0;
    if (post) this.post.render(this.scene, this.cam, { look, bloom: full, samples: this.tier ? 4 : 0 }); else { this.renderer.setRenderTarget(null); this.renderer.render(this.scene, this.cam); }
  }

  loadRoute(route) {
    if (this.world?.route === route) return;
    this.clearRace(); this.world?.dispose();
    this.track = new Track(route); this.world = this.makeWorld(this.track); this.scene.add(this.world.group);
    const e = ENV[route.id]; this.scene.fog = new THREE.Fog(e.fog[0], e.fog[1], e.fog[2]); this.env = e;
    this.dress(); if (this.world.haloMat) { this.world.haloMat.uniforms.scale = this.lightMat.uniforms.scale; this.world.haloMat.uniforms.linear = this.lightMat.uniforms.linear; }
    this.lightMat.uniforms.power.value = 0.25 + e.night * 0.75; this.rain.visible = !!e.rain; this.beam.visible = e.night > 0.3;
    for (const k of new Set([...Object.keys(route.mix), 'hatch', 'sedan', 'suv'])) for (let v = 0; v < VARIANTS; v++) this.template(k, v);
    const r = Math.random; for (const c of this.oncoming || []) this.give(c.o); this.oncoming = [];
    if (route.oncoming) { const kinds = Object.keys(route.mix); for (let i = 0; i < 13; i++) this.oncoming.push({ o: this.take(kinds[(r() * kinds.length) | 0], (r() * VARIANTS) | 0), s: i * 62, x: this.world.HW * 2 + 1.8 + (((r() * route.lanes) | 0) - (route.lanes - 1) / 2) * LANE, v: 11 + r() * 6 }); }
    if (this.bikeSpec) this.setBike(...this.bikeSpec); bindAtlas(); this.warm();
  }
  makeWorld(track) { return new World(track); }
  /* Send every block and vehicle to the GPU now, so nothing stutters mid-race. */
  warm() {
    const parked = Object.values(this.templates).filter(o => !o.parent), all = []; for (const o of parked) this.scene.add(o); this.veil(parked[0], 2);
    this.scene.traverse(o => { if (o.isMesh && o.frustumCulled) { all.push([o, o.visible]); o.frustumCulled = false; o.visible = true; } });
    this.draw(); for (const [o, v] of all) { o.frustumCulled = true; o.visible = v; } this.veil(parked[0], 0); for (const o of parked) o.removeFromParent();
  }
  template(kind, v) { const p = this.track.route.plate, k = `${kind}${v}${p}`, m = materials(); return this.templates[k] || (this.templates[k] = makeVehicle(kind, v, p, m.body, m.sign)); }
  take(kind, v) { const k = `${kind}${v}${this.track.route.plate}`, o = this.pool[k]?.pop() || this.template(kind, v).clone(); o.userData.key = k; o.visible = true; this.scene.add(o); return o; }
  /* Out of the scene while it waits: after a long Endless Ride there are hundreds, and every one left in costs a little each frame. */
  give(o) { o.visible = false; o.removeFromParent(); this.veil(o, 0); (this.pool[o.userData.key] ||= []).push(o); }
  /* 0 is solid, 3 is nearly clear. */
  veil(o, n) { const u = o.userData; if ((u.veil || 0) === n) return; if (!n) u.fade = 0; u.veil = n; const m = materials(), to = n ? m.ghost[n - 1] : m; o.traverse(q => { if (q.isMesh) q.material = q.material.map ? to.sign : to.body; }); }
  /* Fade whatever sits between the camera and your bike: a rival on your tail, a bus you just cut in front of. */
  clear(o, r, half, wide, dt) { const p = this.race.player, d = r.s - p.s, on = this.race.phase !== 'countdown' && d - half < (this.race.car ? -2 : -0.9) && d + half > (this.race.car ? -8.6 : -6.6) && Math.abs(r.x - this.sway) < wide + 0.55, u = o.userData; u.fade = damp(u.fade || 0, on ? 3 : 0, 15, dt); this.veil(o, Math.round(u.fade)); }

  makeRider(spec) { const m = materials(), b = (spec.look ? makeCar : makeBike)(spec, m.body, m.sign); b.rotation.order = 'YXZ'; this.scene.add(b); return b; }
  setBike(bike, colour) {
    this.neon = bike.look === 'tuner' && this.env?.night > 0.5 ? [0.1, 0.75, 1] : null;
    this.bikeSpec = [bike, colour]; if (this.me) { this.me.removeFromParent(); this.me.traverse(o => o.geometry?.dispose()); }
    this.me = this.makeRider({ kind: bike.kind, look: bike.look, paint: colour.c || colour, accent: colour.accent, jacket: '#2b2f38', helmet: '#f7f3ea', plateText: 'MH 01|BR 0007' }); bindAtlas();
  }

  /* ghost: { run, kind } is a recorded ride to draw see-through. It never touches anything.
     flags: [{ s, name }], distances to beat on this stretch. The rest goes to the rules in sim.js. */
  startRace(bike, seed, { ghost = null, police = true, flags = [], ...rules } = {}) {
    this.clearRace(); this.race = new Race(this.track, bike, seed, { police, ...rules }); this.chase = ghost; this.tag = null; this.flags = flags;
    if (rules.endless) { const m = materials(), w = this.world.HW, k = w.toFixed(1); this.props ||= {}; [this.gate, this.flag] = this.props[k] ||= [makeGate(w, m.body, m.sign), makeFlag(w, m.body)]; bindAtlas(); this.scene.add(this.gate, this.flag); this.gate.visible = true; this.flag.visible = false; this.plant(this.gate, this.race.to); }
    /* rivals and police drive what you drive: bikes after a bike, cars after a car */
    if (rules.style === 'chase') { const w = this.world.HW, k = `c${w.toFixed(1)}`; this.props ||= {}; const m = materials(); this.gate = this.props[k] ||= makeGate(w, m.body, m.sign, 'finish'); bindAtlas(); this.scene.add(this.gate); this.gate.visible = this.race.to < this.track.len - 1; this.plant(this.gate, this.race.to); }
    const car = !!bike.car, set = (this.sets ||= {})[car ? 'car' : 'bike'] ||= {}; for (const f of [...(this.foes || []), this.cop]) if (f) f.visible = false; if (!set.cop) { set.cop = this.makeRider(car ? { look: 'police', paint: '#f2f3f0', plateText: 'MH 01|POLICE 100' } : { kind: 'classic', paint: '#f7f5ef', jacket: '#b8995c', helmet: '#f7f5ef', plateText: 'MH 01|POLICE 100' }); bindAtlas(); } this.cop = set.cop; this.cop.visible = false; if (rules.style === 'chase') for (const v of [0, 1, 2, 3]) this.template('police', v);
    if (ghost && this.shade?.kind !== (ghost.look || ghost.kind)) { if (this.shade) { this.shade.o.removeFromParent(); this.shade.o.traverse(o => o.geometry?.dispose()); } const o = this.makeRider({ kind: ghost.kind, look: ghost.look, paint: '#7fd8ff', jacket: '#d8f3ff', helmet: '#ffffff', plateText: 'MH 01|GHOST', lite: true }); this.shade = { o, kind: ghost.look || ghost.kind }; bindAtlas(); }
    if (this.shade) this.shade.o.visible = false; this.mode = 'race'; this.camT = 0; this.sway = this.race.player.x; this.shake = 0; this.crashT = 0;
    if (!set.foes) { set.foes = (car ? CAR_RIVALS : RIVALS).map((r, i) => this.makeRider({ ...r, lite: true, plateText: `MH 0${i + 1}|${r.name.slice(0, 2).toUpperCase()} ${1100 + i * 1371}` })); bindAtlas(); } this.foes = set.foes;
    this.foes.forEach((f, i) => { f.visible = i < this.race.rivals.length; });
    this.drawn = this.race.items.map(it => { const o = this.items[it.type].clone(), p = this.track.pos(it.s, it.x, it.type === 'coin' ? 0.75 : it.type === 'vada' ? 0.8 : 0); o.position.set(p.x, p.y, p.z); o.rotation.set(0, -p.h, 0); o.visible = false; this.scene.add(o); return { o, it, y: p.y }; });
    return this.race;
  }
  clearRace() {
    for (const o of this.live.values()) this.give(o); this.live.clear(); for (const d of this.drawn || []) d.o.removeFromParent(); this.drawn = [];
    for (const f of [...(this.foes || []), this.cop, this.shade?.o, this.gate, this.flag]) if (f) f.visible = false; this.tag = null; if (!this.race && this.oncoming) return; this.race = null;
    if (this.me?.userData.car) { this.me.userData.shell.rotation.set(0, 0, 0); this.me.userData.shell.position.set(0, 0, 0); } else if (this.me) { const u = this.me.userData.rider; u.position.set(0, 0, 0); u.rotation.set(0, 0, 0); }
  }
  home(mode) { this.clearRace(); this.mode = mode; }
  /* Stand something across the road. */
  plant(o, s) { const p = this.track.pos(s, 0, 0, this.q); o.position.set(p.x, p.y, p.z); o.rotation.y = -p.h; }

  spray(p, n, colour, speed, size, up = 3) {
    const c = new THREE.Color(colour);
    for (let i = 0; i < n; i++) { const b = this.bits[this.bit], a = Math.random() * 6.3; b.l = 0.35 + Math.random() * 0.5; b.p.copy(p); b.v.set(Math.cos(a) * speed * Math.random(), up * (0.4 + Math.random()), Math.sin(a) * speed * Math.random()); b.s = size * (0.5 + Math.random()); this.sparks.setColorAt(this.bit, c); this.bit = (this.bit + 1) % SPARKS; }
    this.sparks.instanceColor.needsUpdate = true;
  }
  event(e) {
    const p = this.me.position.clone(); p.y += 0.4; const f = this.fwd(this.race.player), v = this.race.player.v;
    const go = (...a) => { const at = this.bit; this.spray(...a); for (let i = 0; i < a[1]; i++) this.bits[(at + i) % SPARKS].v.addScaledVector(f, v * 0.8); };
    if (e.type === 'coin') go(p, 5, '#ffd23e', 2, 0.07); else if (e.type === 'vada') go(p, 14, '#ffb03a', 3, 0.1);
    else if (e.type === 'scrape' && Math.random() < 0.5) go(p, 3, '#ffcf6a', 2, 0.05, 2); else if (e.type === 'bump') go(p, 7, '#ffd98a', 3, 0.06);
    else if (e.type === 'pothole') go(p, 12, this.track.route.wet ? '#a9b9c2' : '#a08c70', 3, 0.1); else if (e.type === 'crash') { this.crashT = 0; go(p, 34, '#ffcf6a', 6, 0.09, 5); }
    else if (e.type === 'shaken') go(p, 16, '#ffd23e', 3, 0.08); else if (e.type === 'challan' || e.type === 'caught') go(p, 10, '#f7f5ef', 3, 0.05);
    else if (e.type === 'leg' || (e.type === 'finish' && e.place <= 3)) for (const c of ['#ff9a14', '#ffcf2a', '#ff7a1a']) { const q = this.me.position.clone().addScaledVector(f, 7); q.y += 3.4; go(q, 28, c, 7, 0.13, 4); }
  }
  fwd(o) { const h = this.track.at(o.s, this.q).h; return new THREE.Vector3(Math.sin(h), 0, -Math.cos(h)); }

  /* Stand a bike on the road, leaning into the turn. */
  ride(o, r, dt, grip = 1) {
    const p = this.track.pos(r.s, r.x, 0, this.q); o.position.set(p.x, p.y, p.z); if (o.userData.car) { this.drive(o, r, p, dt); return; }
    const want = -Math.max(-0.75, Math.min(0.75, (r.vx || 0) * 0.062 * grip + p.k * r.v * r.v * 0.035)); o.userData.lean = damp(o.userData.lean || 0, want, 9, dt);
    o.rotation.set(Math.atan(p.slope), -p.h - (r.vx || 0) / Math.max(12, r.v) * 0.55, o.userData.lean); const u = o.userData; u.wf.rotation.x -= r.v * dt / 0.31; u.wr.rotation.x = u.wf.rotation.x; u.wf.rotation.y = -Math.max(-0.3, Math.min(0.3, (r.vx || 0) * 0.05));
    /* hang off into the bend and look where you are going */
    const w = o.userData.lean; u.head.rotation.set(-0.06 - r.v * 0.002, w * 0.55, -w * 0.5); if (!r.isPlayer) { u.rider.position.set(-w * 0.13, Math.sin(this.t * 9 + r.s * 0.1) * 0.004, 0); u.rider.rotation.z = w * 0.28; }
  }

  /* Put a car on the road: it rolls outwards, dips under braking, and hangs its tail out in a drift. */
  drive(o, r, p, dt) {
    const u = o.userData, sl = r.isPlayer && this.race ? this.race.slide.a : 0, vx = r.vx || 0, want = Math.max(-0.07, Math.min(0.07, vx * 0.007 + p.k * r.v * r.v * 0.0035)) + sl * 0.07; u.roll = damp(u.roll || 0, want, 7, dt); u.pitch = damp(u.pitch || 0, r.boosting ? 0.022 : r.braking && r.v > 5 ? -0.03 : 0, 6, dt);
    o.rotation.set(Math.atan(p.slope), -p.h - vx / Math.max(12, r.v) * 0.5 - sl * 0.85, 0); u.shell.rotation.set(u.pitch, 0, u.roll); u.shell.position.y = Math.sin(this.t * 13 + r.s * 0.3) * 0.004 * Math.min(1, r.v / 20);
    for (const w of u.wheels) { w.m.rotation.x -= r.v * dt / u.o.r; if (w.front) w.turn.rotation.y = -Math.max(-0.45, Math.min(0.45, vx * 0.05 - sl * 0.9)); }
  }
  /* Smoke, or mud, off the back wheels. */
  smoke(u, q, p) {
    if (this.puff && this.t - this.puff < 0.03) return; this.puff = this.t; const c = this.track.route.rough ? '#8a6444' : '#a9a9b0';
    for (const w of u.wheels) if (!w.front) { const a = w.turn.getWorldPosition(new THREE.Vector3()); a.y += 0.05; const at = this.bit; this.spray(a, 3, c, 1.5, 0.12, 1.3); const f = this.fwd(p); for (let i = 0; i < 3; i++) this.bits[(at + i) % SPARKS].v.addScaledVector(f, p.v * 0.35); }
  }
  /* Tail lights, by size. */
  tail(o, h, light, bright = 1) { const c = o.userData.o; for (const x of [-1, 1]) light(o.position, x * c.W * 0.38, (c.tail || 0.72) + 0.04, c.L / 2 + 0.06, h, 1.5 * bright, 1, 0.1, 0.05); }

  update(dt, input) {
    this.t += dt; const { track: T, race } = this; if (!T) return [];
    let ev = [], n = 0, L = 0; const sh = (p, w, l, h) => { if (n >= 64) return; M.compose(V.set(p.x, p.y + 0.03, p.z), Q.setFromAxisAngle(Y, -h), S.set(w, 1, l)); this.shadow.setMatrixAt(n++, M); };
    const light = (p, x, y, z, h, size, r, g, b) => { if (L >= LIGHTS) return; const c = Math.cos(h), s = Math.sin(h); this.lp.setXYZ(L, p.x + c * x - s * z, p.y + y, p.z + s * x + c * z); this.lc.setXYZ(L, r, g, b); this.ls.setX(L++, size); };
    const night = this.env.night > 0.3, blink = this.t % 0.7 < 0.38;

    if (race) {
      const steps = Math.max(1, Math.ceil(dt / 0.0175)); for (let i = 0; i < steps; i++) race.step(dt / steps, input);
      ev = race.events.splice(0); for (const e of ev) this.event(e);
      const p = race.player; this.ride(this.me, p, dt); this.me.visible = !(p.safe > 0 && this.t % 0.2 < 0.08);
      const u = this.me.userData;
      if (u.car) {
        if (p.crash > 0) { const t = (this.crashT += dt), e = 1 - Math.exp(-t * 2.4); this.me.rotation.y += e * 5.2 * (p.x > 0 ? -1 : 1); u.shell.rotation.z = Math.sin(Math.min(1, t * 1.5) * Math.PI) * 0.35; u.shell.position.y = Math.sin(Math.min(1, t * 1.9) * Math.PI) * 0.5; if (Math.random() < 0.5) { const a = this.me.position.clone(); a.y += 0.9; this.spray(a, 1, '#5a5a60', 1.2, 0.3, 2.4); } }
        else if (race.slide.on) this.smoke(u, this.q, p);
      } else if (p.crash > 0) { const t = (this.crashT += dt), k = Math.min(1, t * 2.6); this.me.rotation.z = -k * 1.45; this.me.position.y += 0.1; this.me.rotation.y += t * 1.8; u.rider.position.set(t * 0.5, Math.max(-0.1, Math.sin(Math.min(1, t * 1.25) * Math.PI) * 1.3), -Math.min(3.4, t * 4.2)); u.rider.rotation.set(-Math.min(7.4, t * 7), 0, Math.min(1.2, t)); }
      else { const e = u.tuck = damp(u.tuck || 0, p.boosting ? 1 : p.braking ? -0.6 : 0, 8, dt), w = u.lean || 0; u.rider.position.set(-w * 0.15, -0.03 * Math.max(0, e) + Math.sin(this.t * 11) * 0.0035 * Math.min(1, p.v / 20), 0); u.rider.rotation.set(-0.1 * e, 0, w * 0.3); if (p.braking && p.v > 12) this.me.rotation.x -= 0.03; }
      if (u.car) { const q = this.track.pos(p.s, p.x, 0, this.q); q.h += race.slide.a * 0.85; sh(q, u.o.W * 1.45, u.o.L * 1.3, q.h); if (night || p.braking) this.tail(this.me, q.h, light, p.braking ? 1.8 : 1); if (p.boosting) for (const x of [-0.4, 0.4]) light(this.me.position, x, 0.34, u.o.L / 2 + 0.2, q.h, 2 + Math.random() * 1.4, 0.35, 0.6, 1); if (this.neon) for (const x of [-0.9, 0.9]) for (const z of [-1.2, 0, 1.2]) light(this.me.position, x, 0.12, z, q.h, 2.2, ...this.neon); }
      else { sh(this.track.pos(p.s, p.x, 0, this.q), 1.0, 2.7, this.q.h); if (night || p.braking) light(this.me.position, 0, 0.95, 0.9, this.q.h, p.braking ? 2.4 : 1.3, 1, 0.12, 0.06);
      if (p.boosting) for (const x of [-0.06, 0.06]) light(this.me.position, 0.22 + x, 0.42, 0.95, this.q.h, 1.5 + Math.random(), 0.35, 0.6, 1); }
      race.rivals.forEach((r, i) => { const o = this.foes[i], d = r.s - p.s; o.visible = d > -40 && d < 620; if (!o.visible) return; this.ride(o, r, dt); if (race.car) { const c = o.userData.o, q = this.track.pos(r.s, r.x, 0, this.q); this.clear(o, r, c.L / 2, c.W / 2, dt); sh(q, c.W * 1.45, c.L * 1.3, q.h); if (night) this.tail(o, q.h, light); return; } this.clear(o, r, 0.9, 0.45, dt); sh(this.track.pos(r.s, r.x, 0, this.q), 1.0, 2.7, this.q.h); if (night) light(o.position, 0, 0.95, 0.9, this.q.h, 1.2, 1, 0.12, 0.06); });

      const c = race.cop, k = this.cop; k.visible = !!c && c.s - p.s > -40;
      if (k.visible) { /* red one side, blue the other, taking turns */
        const big = race.car, hi = big ? 2.0 : 1.3; this.ride(k, c, dt); this.clear(k, c, big ? 2.2 : 0.9, big ? 0.9 : 0.05, dt); sh(this.track.pos(c.s, c.x, 0, this.q), big ? 2.6 : 1.0, big ? 5.7 : 2.7, this.q.h);
        if (!c.done) { const left = calm.matches || this.t % 0.7 < 0.35, size = night ? 4.6 : 3.6; if (left) light(k.position, -0.26, hi, big ? -0.1 : 0.6, this.q.h, size, 1, 0.1, 0.08); if (!left || calm.matches) light(k.position, 0.26, hi, big ? -0.1 : 0.6, this.q.h, size, 0.15, 0.35, 1); }
      }
      if (this.chase) {
        const g = this.chase.run.at(race.time, this.gq ||= {}), o = this.shade.o, d = g.s - p.s; this.tag = null;
        /* Out of the way when it is on top of you or behind you, where it would only block the view. */
        o.visible = d > -1.5 && d < 520 && g.s < T.len + 120 && !(d < 1.6 && Math.abs(g.x - p.x) < 0.8);
        if (o.visible) { this.ride(o, g, dt); this.veil(o, d < 3 ? 3 : 2); light(o.position, 0, 0.95, 0.9, this.q.h, 1.7, 0.35, 0.8, 1); this.tag = o.position; }
      }

      if (this.flags.length) { /* the next distance to beat, with its name above the pole */
        const f = this.flags.find(q => q.s > p.s - 2), o = this.flag; o.visible = !!f && f.s - p.s < 420; this.tag = null;
        if (o.visible) { this.plant(o, f.s); const q = T.pos(f.s, -this.world.HW - 0.6, 3.7, this.q); this.tag = (this.tip ||= new THREE.Vector3()).set(q.x, q.y, q.z); this.tagName = f.name; }
      }

      const seen = new Set();
      for (const t of race.traffic) {
        seen.add(t.id); let o = this.live.get(t.id); if (!o) { o = this.take(t.kind, (t.tint * VARIANTS) | 0); this.live.set(t.id, o); }
        const q = T.pos(t.s, t.x, 0, this.q); o.position.set(q.x, q.y, q.z); o.rotation.order = 'YXZ'; if (t.block) { o.rotation.set(0, -q.h + Math.PI / 2 + (t.id.length % 2 ? 0.12 : -0.1), 0); sh(q, t.w * 1.25, 2.9, q.h); const red = (this.t * 1.6 + t.x) % 1 < 0.5; if (t.s > p.s - 20) light(q, red ? 0.1 : -0.1, 2.05, red ? -0.35 : 0.35, q.h, 4.4, red ? 1 : 0.15, red ? 0.1 : 0.35, red ? 0.08 : 1); continue; }
        o.rotation.set(Math.atan(q.slope), -q.h - t.turn * 0.07, 0); this.clear(o, t, t.l / 2, t.w / 2, dt); sh(q, t.w * 1.55, t.l * 1.35, q.h);
        if (night && t.s < p.s + 260) for (const x of [-0.42, 0.42]) light(q, x * t.w, 0.75, t.l / 2 + 0.06, q.h, 1.7, 1, 0.1, 0.05);
        if (t.turn && blink) light(q, t.turn * t.w * 0.46, 0.72, t.l / 2 + 0.1, q.h, 2.6, 1, 0.55, 0.05);
      }
      for (const [id, o] of this.live) if (!seen.has(id)) { this.give(o); this.live.delete(id); }
      for (const d of this.drawn) { const z = d.it.s - p.s, on = z > -12 && z < 230 && !(d.it.hit && (d.it.type === 'coin' || d.it.type === 'vada')); d.o.visible = on; if (on && (d.it.type === 'coin' || d.it.type === 'vada')) { d.o.rotation.y = this.t * 2.6 + d.it.s * 0.2; d.o.position.y = d.y + Math.sin(this.t * 3 + d.it.s) * 0.07; } if (on && night && d.it.type === 'barricade' && blink) light(d.o.position, 0, 1.15, 0, 0, 2.4, 1, 0.4, 0.08); }
    } else if (this.me) {
      const p = { s: T.route.view[0], x: 0, v: 0, vx: 0 }; this.ride(this.me, p, dt); this.me.visible = true; const c = this.me.userData.o, q = this.track.pos(p.s, p.x, 0, this.q); sh(q, c ? c.W * 1.45 : 1.0, c ? c.L * 1.3 : 2.7, q.h); if (night) { if (c) this.tail(this.me, q.h, light); else light(this.me.position, 0, 0.95, 0.9, q.h, 1.3, 1, 0.12, 0.06); }
    }

    const here = race ? race.player.s : T.route.view[0];
    for (const c of this.oncoming) {
      c.s -= c.v * dt; if (c.s < here - 90) c.s += 800; else if (c.s > here + 760) c.s -= 800; if (c.s < -150 || c.s > T.len + 700) { c.o.visible = false; continue; }
      c.o.visible = true; const q = T.pos(c.s, c.x, 0, this.q); c.o.position.set(q.x, q.y, q.z); c.o.rotation.set(0, -q.h + Math.PI, 0); if (c.s - here < 330) sh(q, 2.6, 5.4, q.h); if (night && c.s - here < 420) for (const x of [-0.6, 0.6]) light(q, x, 0.7, 2.4, q.h, 3.2, 1, 0.93, 0.75);
    }
    this.shadow.count = n; this.shadow.instanceMatrix.needsUpdate = true; for (let i = L; i < LIGHTS; i++) this.ls.setX(i, 0); this.lp.needsUpdate = this.lc.needsUpdate = this.ls.needsUpdate = true;

    if (this.beam.visible && this.me) { this.beam.position.copy(this.me.position); this.beam.position.y += 0.05; this.beam.rotation.set(this.me.rotation.x, this.me.rotation.y, 0, 'YXZ'); }
    for (let i = 0; i < SPARKS; i++) { const b = this.bits[i]; if (b.l > 0) { b.l -= dt; b.v.y -= 11 * dt; b.p.addScaledVector(b.v, dt); } const k = b.l > 0 ? b.s : 0; M.compose(b.p, Q.identity(), S.set(k, k, k)); this.sparks.setMatrixAt(i, M); } this.sparks.instanceMatrix.needsUpdate = true;
    this.camera(dt); this.weather(dt); this.world.update(this.cam, this.t, dt, here); this.rain.material.opacity = 0.32 * (1 - this.world.dim);
    if (this.tier > 1 && this.me) { const h = T.at(here, this.q).h; this.world.light(this.me.position, V.set(Math.sin(h), 0, -Math.cos(h)), dt, this.world.sun.shadow.mapSize.x); } this.draw(); this.pace(dt); return ev;
  }

  camera(dt) {
    const { cam, track: T, race } = this, q = this.q; let fov = 58;
    if (!race) {
      const [s, angle] = T.route.view, g = this.mode === 'garage', a = g ? this.t * 0.35 + 2.2 : angle + Math.sin(this.t * 0.16) * 0.16, car = !!this.me?.userData.car, d = (g ? 3.7 : 4.6) * (car ? 1.62 : 1), p = T.pos(s, 0, 0, q), h = p.h;
      this.at.set(p.x + (Math.cos(h) * Math.sin(a) - Math.sin(h) * Math.cos(a)) * d, p.y + (g ? 1.25 : 1.35) + (car ? 0.75 : 0), p.z + (Math.sin(h) * Math.sin(a) + Math.cos(h) * Math.cos(a)) * d); this.aim.set(p.x, p.y + (g ? 0.72 : 1.0), p.z);
      if (!g) this.aim.addScaledVector(V.set(Math.sin(h), 0, -Math.cos(h)), 1.2);
      cam.position.copy(this.at); cam.up.set(0, 1, 0); cam.lookAt(this.aim); this.fov = g ? 50 : 60; this.frame(this.fov); return;
    }
    const p = race.player, u = p.v / 45, tall = this.w / this.h < 0.8, car = race.car, far = (tall ? 5.0 : 4.4) + u * 0.5 + (p.boosting ? 0.5 : 0) + (car ? 1.9 : 0), high = (tall ? 2.35 : 2.0) + u * 0.12 + (car ? 0.55 : 0);
    this.sway = damp(this.sway, p.x, 7, dt); this.shake = calm.matches ? 0 : damp(this.shake, p.shake, 14, dt);
    const a = T.pos(p.s - far, this.sway * 0.93, high, q); this.at.set(a.x, a.y, a.z); const b = T.pos(p.s + 13, this.sway * 0.86, tall ? 0.7 : 0.95, q); this.aim.set(b.x, b.y, b.z); const k = b.k * p.v * p.v;
    if (race.phase === 'countdown') { /* swing from your headlight round to the chase view */
      const t = Math.max(0, Math.min(1, race.count / 3)), e = t * t * (3 - 2 * t), turn = e * 2.5, r = lerp(far, car ? 6.4 : 4.3, e);
      const c = T.pos(p.s - Math.cos(turn) * r, this.sway + Math.sin(turn) * r * 0.8, lerp(high, 1.2, e), q); this.at.set(c.x, c.y, c.z);
      const f = T.pos(p.s + 13 * (1 - Math.min(1, e * 2.4)), this.sway * 0.9, tall ? 0.8 : 0.95, q); this.aim.set(f.x, f.y, f.z);
    }
    const j = this.shake * 0.16 + (p.boosting ? 0.012 : 0) + u * 0.004; this.at.x += (Math.random() - 0.5) * j; this.at.y += (Math.random() - 0.5) * j;
    this.roll = damp(this.roll, (p.crash > 0 ? 0 : p.vx * 0.0085 + k * 0.004), 5, dt); cam.position.copy(this.at); cam.up.set(0, 1, 0); cam.lookAt(this.aim); if (!calm.matches) cam.rotateZ(-this.roll);
    fov = 60 + Math.min(18, u * 14) + (p.boosting ? 9 : 0); this.fov = damp(this.fov, fov, 4, dt); this.frame(this.fov);
  }

  /* Where a point just above a rider's head lands on the screen, in CSS pixels. */
  screenAt(p) { V.copy(p); V.y += 1.95; V.project(this.cam); return V.z > 1 ? null : [(V.x + 1) / 2 * this.w, (1 - V.y) / 2 * this.h]; }

  weather(dt) {
    const p = this.race?.player, v = p && !p.crash ? p.v : 0;
    if (this.rain.visible) { const a = this.rain.geometry.attributes.position, f = p ? this.fwd(p) : V.set(0, 0, -1), c = this.cam.position, r = this.cam.matrixWorld.elements; for (let i = 0; i < this.drops.length; i++) { const d = this.drops[i]; d[1] -= 15 * dt; d[2] -= v * dt; if (d[1] < 0) d[1] += 14; if (d[2] < -4) d[2] += 40; const x = d[0] - 15, z = d[2], X = c.x + f.x * z - f.z * x, Z = c.z + f.z * z + f.x * x, y = c.y + d[1] - 5.5; a.setXYZ(i * 2, X, y, Z); a.setXYZ(i * 2 + 1, X + f.x * v * 0.022, y + 0.42, Z + f.z * v * 0.022); } a.needsUpdate = true; }
    const w = this.streaks, o = !p || calm.matches ? 0 : p.boosting ? 0.5 : Math.max(0, (v - 34) / 60); w.material.opacity = damp(w.material.opacity, o, 6, dt); w.visible = w.material.opacity > 0.02;
    if (w.visible) { const a = w.geometry.attributes.position; this.wind.forEach((d, i) => { d[2] += (v * 1.3 + 20) * dt; if (d[2] > 0) d[2] -= 26; const l = 0.6 + v * 0.03; a.setXYZ(i * 2, d[0], d[1], d[2]); a.setXYZ(i * 2 + 1, d[0], d[1], d[2] - l); }); a.needsUpdate = true; }
  }

  /* If the phone cannot hold the frame rate, trade sharpness for speed. */
  pace(dt) { if (this.quality !== 'auto' || !this.race || dt > 0.2) return; this.slow += dt; if (++this.frames < 50) return; const avg = this.slow / this.frames; this.slow = this.frames = 0;
    /* Shadows and glow go first, and the phone remembers that; then sharpness; last, how far you can see. */
    this.bad = avg > 1 / 46 ? (this.bad || 0) + 1 : 0; if (this.tier > 1) { if (this.bad > 1) { this.bad = 0; this.setTier(1); this.onTier?.(1); } return; }
    if (this.bad > 1 && this.tier && this.ratio <= 0.85) { this.setTier(0); this.onTier?.(0); return; }
    if (avg > 1 / 44 && this.ratio > 0.85) { this.ratio = Math.max(0.8, Math.min(this.ratio, devicePixelRatio || 1) * 0.84); this.resize(); } }
}
const M = new THREE.Matrix4(), V = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
