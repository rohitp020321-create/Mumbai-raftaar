/* Race rules: player physics, rivals, traffic, police, hits, near misses, finish order.
   No rendering in here, so test/balance.mjs can run whole races in Node. */
import { LANE } from './track.js';
import { RIVALS, CAR_RIVALS } from './data.js';

export const KINDS = {
  taxi: { l: 4.0, w: 1.6, v: [11, 16] }, hatch: { l: 3.7, w: 1.65, v: [12, 18] },
  sedan: { l: 4.5, w: 1.75, v: [13, 19] }, suv: { l: 4.6, w: 1.85, v: [13, 19] },
  auto: { l: 2.7, w: 1.35, v: [8, 12] }, tempo: { l: 4.6, w: 1.7, v: [10, 14] },
  bus: { l: 10.5, w: 2.5, v: [9, 12] }, ddbus: { l: 9.6, w: 2.5, v: [9, 12] },
  nmmt: { l: 10.5, w: 2.5, v: [9, 12] }, tmt: { l: 10.5, w: 2.5, v: [9, 12] },
  truck: { l: 7.6, w: 2.4, v: [9, 13] }, tanker: { l: 7.0, w: 2.35, v: [9, 12] },
  st: { l: 10.2, w: 2.5, v: [10, 13] }, trailer: { l: 11, w: 2.5, v: [9, 12] },
};
const BIKE_L = 2.0, BIKE_W = 0.7;
const AHEAD = 420, BEHIND = 70, TRAFFIC_MAX = 30;
/* A chase starts when wild riding fills the heat, lasts this many seconds, and pays or costs this many rupees. */
export const CHASE = { near: 0.17, bump: 0.2, crash: 0.25, cool: 0.012, last: 17, grab: 1.4, reward: 300, fine: 200, most: 2 };
/* Endless Ride: crawling along with the traffic would be a safe way to go on for ever, so it brings the police as well.
   Seconds under this share of the bike's top speed before they warn you, and before they come. Under `stop`, in metres a second,
   they have caught you once they are there. */
export const CRAWL = { under: 0.55, warn: 4, come: 8, stop: 10 };
/* Endless Ride: metres of free lane for each car, after this many metres of riding. Starts easy, never stops getting thicker. */
export const room = m => Math.max(46, 300 / (1 + m / 2200));

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toward = (v, to, by) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));

/* Ways to race that only cars have. slide: Brake with the wheel turned throws the car into a drift.
   clear: no traffic. thin: how much lighter the traffic is. */
export const STYLES = { chase: { thin: 2.9 }, drift: { slide: true, clear: true }, laps: { slide: true, clear: true } };
/* Drifting: the push of a bend is cut to this while you slide, v is the least speed, hold the seconds to link two drifts. */
export const DRIFT = { push: 0.4, v: 13, hold: 2.2, most: 5 };
/* Police chase. Three knocks, from a crash or from the police ramming you, and it is over. Shaking off a police car mends one. gap: metres between road blocks, rest: seconds between police cars, long: the furthest you have to run. */
export const RUN = { hp: 3, gap: 520, rest: 7, first: 4, long: 3400, pay: 200, dodge: 50 };

export class Race {
  /* from, to: the part of the road that is ridden. A normal race is the whole road.
     endless: one stretch of an Endless Ride. at: metres ridden before it. x, v, boost, heat: how you came off the last one.
     There you have one life: a crash or the police end it, and the far end is not a finish but the way to the next road. */
  constructor(track, bike, seed = Date.now(), { police = true, rivals = bike.car ? CAR_RIVALS : RIVALS, from = 0, to = track.len * (track.route.laps || 1), endless = null, style = '' } = {}) {
    this.style = style; const how = this.how = STYLES[style] || {}; if (style === 'chase') { rivals = []; to = Math.min(to, RUN.long); }
    this.track = track; this.route = track.route; this.bike = bike;
    /* The road draws from its own stream, and each car from its own again, so the same seed puts the same
       cars on the road however you ride. Challenges depend on this. */
    this.seed = seed >>> 0; this.rand = rng(seed); this.road = rng(this.seed ^ 0x5bd1e995); this.slots = 0;
    this.police = police; this.heat = 0; this.slow = 0; this.cop = null; this.chases = 0; this.cops = 0; this.trail = [];
    /* Everyone in a race drives the same sort of thing, so they share a size. Cars need more room, so they get lighter traffic. */
    const car = this.car = !!bike.car; this.L = bike.l || BIKE_L; this.W = bike.w || BIKE_W; this.thin = how.thin || (car ? 1.55 : 1);
    this.edge = car ? track.half - 0.1 - this.W / 2 : track.half - 0.45; this.from = from; this.to = to; this.endless = endless; this.over = '';
    this.time = 0; this.phase = 'countdown'; this.count = 3.4;
    this.events = []; this.coins = 0; this.nears = 0; this.combo = 0; this.comboT = 0; this.crashes = 0;
    this.finished = [];
    /* Counted for the dares. Nothing in the race depends on these. */
    this.tally = { big: 0, combo: 0, vada: 0, coins: 0, holes: 0, wall: 0, shaken: 0, top: 0, boost: 0 };
    const R = this.route;

    this.player = {
      name: 'You', s: from, x: -1.6, v: 0, vx: 0, boost: 0.4, boosting: false, braking: false,
      crash: 0, safe: 0, slip: 0, shake: 0, isPlayer: true,
    };
    const spread = [0.05, 0.015, -0.02, -0.06, -0.1];
    this.rivals = rivals.map((r, i) => ({
      ...r, index: i, s: from + (car ? 7 + (4 - i) * 6 : 5 + (4 - i) * 4.2), x: i % 2 ? 1.6 : -1.6, v: 0, vx: 0,
      top: Math.max(R.pace, bike.top * (how.slide ? 0.93 : 0.86)) * (1 + spread[i]), tx: i % 2 ? 1.6 : -1.6, think: this.rand() * 0.3, wob: this.rand() * 9,
    }));
    this.player.x = 0;
    if (endless) { const p = this.player; p.x = clamp(endless.x || 0, -this.edge, this.edge); p.boost = endless.boost ?? p.boost; this.heat = endless.heat || 0; if (endless.v) { p.v = endless.v; this.phase = 'race'; } }

    this.hp = RUN.hp; this.lull = RUN.first; this.dodged = 0; this.blockAt = from + 380;
    this.slide = { on: false, a: 0, pts: 0, n: 0, link: 0, total: 0, best: 0, score: 0 };
    this.traffic = [];
    this.nextSpawn = how.clear ? Infinity : from + (endless?.v ? 160 : 95);
    this.bag = Object.entries(R.mix).flatMap(([k, n]) => Array(n).fill(k));
    this.fillTraffic();
    this.layItems();
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }

  /* Potholes, barricades, vada pav (boost) and coin lines, fixed at the start. */
  layItems() {
    const { rand, edge, from, to } = this, R = this.route, items = [];
    for (let s = from + 170; s < to - 60; s += 55 + rand() * 75) {
      if (rand() < R.potholes * 0.7) items.push({ type: 'pothole', s, x: (rand() * 2 - 1) * (edge - 0.8), r: 0.55 + rand() * 0.35 });
    }
    for (let s = from + 420; s < to - 150; s += 260 + rand() * 260) {
      if (rand() < R.barricades) items.push({ type: 'barricade', s, x: (rand() < 0.5 ? -1 : 1) * (edge - 0.1), r: 0.55 });
    }
    for (let s = from + 230; s < to - 80; s += 270 + rand() * 120) {
      items.push({ type: 'vada', s, x: (rand() * 2 - 1) * (edge - 0.7), r: 0.9 });
    }
    for (let s = from + 120; s < to - 120; s += 130 + rand() * 90) {
      const x0 = (rand() * 2 - 1) * (edge - 1.4), sw = (rand() * 2 - 1) * 1.2;
      for (let i = 0; i < 6; i++) items.push({ type: 'coin', s: s + i * 7, x: x0 + sw * Math.sin(i * 0.55), r: 0.95 });
    }
    items.sort((a, b) => a.s - b.s);
    this.items = items; this.itemAt = 0;
  }

  /* Average metres from one car to the next, for a car due at s. */
  spacing(s) { return (this.endless ? room(this.endless.at + s - this.from) / this.route.lanes : this.route.gap) * this.thin; }
  /* Metres ridden, over every road so far. */
  get ridden() { return (this.endless?.at || 0) + clamp(this.player.s, this.from, this.to) - this.from; }
  /* The next car due on this road. Always the same number of draws, whether or not it is used. */
  slot() {
    const r = this.road, id = ++this.slots, s = this.nextSpawn;
    this.nextSpawn += this.spacing(s) * (0.55 + r() * 0.9);
    const kind = this.bag[(r() * this.bag.length) | 0], K = KINDS[kind];
    let lane = (r() * this.route.lanes) | 0;
    if (r() < 0.6 && K.l > 6) lane = Math.min(lane, 1);
    const v = K.v[0] + r() * (K.v[1] - K.v[0]);
    return { kind, l: K.l, w: K.w, s, lane, x: this.track.laneX(lane) + (r() - 0.5) * 0.5, want: v, v, turn: 0, wait: 3 + r() * 9, tint: r(), passed: false, id, rand: rng(this.seed + id * 7919) };
  }

  fillTraffic() {
    while (this.nextSpawn < this.player.s + AHEAD && this.traffic.length < TRAFFIC_MAX) {
      const c = this.slot();
      if (!this.traffic.some(t => t.lane === c.lane && Math.abs(t.s - c.s) < (t.l + c.l) / 2 + 9)) this.traffic.push(c);
    }
    /* Road full: let the cars due nearby go by, never drop one in close ahead. */
    while (this.nextSpawn < this.player.s + AHEAD - 150) this.slot();
  }

  step(dt, input) {
    if (this.phase === 'countdown') {
      const before = Math.ceil(this.count);
      this.count -= dt;
      const now = Math.ceil(this.count);
      if (now !== before && now > 0 && now < 4) this.emit('count', { n: now });
      if (this.count <= 0) { this.phase = 'race'; this.emit('go'); }
      this.moveTraffic(dt);
      return;
    }
    this.time += dt;
    this.movePlayer(dt, input);
    if (this.phase === 'race' && this.time >= this.trail.length + 1) this.trail.push([this.player.s, this.player.x]);
    this.moveRivals(dt);
    this.moveCop(dt);
    this.moveTraffic(dt);
    this.fillTraffic();
    if (this.phase === 'race') { this.hitTraffic(dt); this.hitRivals(); this.hitItems(); }
    this.checkFinish();
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0;
  }

  movePlayer(dt, input) {
    const p = this.player, b = this.bike;
    p.shake = Math.max(0, p.shake - dt * 2.5);
    p.safe = Math.max(0, p.safe - dt);
    p.slip = Math.max(0, p.slip - dt);
    if (p.crash > 0) {
      p.v = Math.max(0, p.v - 26 * dt); p.vx *= 0.94; p.s += p.v * dt;
      p.boosting = false; p.crash -= dt; this.slide.a *= 0.9;
      if (p.crash <= 0) { if (this.over) p.crash = 0.001; else this.respawn(); }
      return;
    }
    const auto = this.phase === 'finish';
    const steer = auto ? clamp(-p.x * 0.3, -0.5, 0.5) : clamp(input.steer || 0, -1, 1);
    p.braking = auto ? !!this.over : !!input.brake;
    p.boosting = !auto && !!input.boost && p.boost > 0 && !p.braking && p.v > 5;
    p.boost = clamp(p.boost + (p.boosting ? -0.3 : 0.022) * dt, 0, 1);

    const sl = this.slide, sliding = !!this.how.slide && !auto && this.drift(dt, steer), soft = this.route.rough && !b.tough ? 0.84 : 1;
    const top = (auto ? 0.6 : 1) * b.top * (soft < 1 ? 0.94 : 1) * (p.boosting ? 1.22 : 1), acc = b.acc * (p.boosting ? 1.9 : 1);
    if (sliding) p.v = Math.max(DRIFT.v, p.v - 3.4 * Math.abs(sl.a) * dt);
    else if (p.braking) p.v = Math.max(0, p.v - 17 * dt);
    else if (p.v > top) p.v = Math.max(top, p.v - 7 * dt);
    else p.v = Math.min(top, p.v + acc * (1 - (p.v / top) ** 2 * 0.93) * dt);

    const k = this.track.at(p.s).k;
    const reach = 8.6 * b.grip * soft * Math.min(1, p.v / 11) * (p.slip > 0 ? 0.45 : 1);
    p.vx += (steer * reach - p.vx) * Math.min(1, dt * (p.slip > 0 ? 3 : 8.5));
    const drift = k * p.v * p.v * (this.route.wet ? 0.27 : 0.22) / (b.grip * soft) * (sliding ? DRIFT.push : 1);
    p.x += (p.vx - drift) * dt;
    p.s += p.v * dt;
    if (!auto) { if (p.v > this.tally.top) this.tally.top = p.v; if (p.boosting) this.tally.boost += dt; }

    if (Math.abs(p.x) > this.edge) {
      const side = Math.sign(p.x); if (sl.pts && p.v > 14) { this.emit('spill'); sl.pts = sl.n = sl.link = 0; }
      p.x = side * this.edge;
      if (p.vx * side > 0) p.vx = 0;
      if (p.v > 14) {
        p.v -= 13 * dt; p.shake = Math.max(p.shake, 0.25);
        if (!auto) this.tally.wall++;
        this.emit('scrape', { side });
      }
    }
  }

  /* Hold Brake and steer: the tail steps out. Points come only from sliding into a real bend, and they also refill the boost. */
  drift(dt, steer) {
    const p = this.player, d = this.slide, k = this.track.at(p.s).k;
    if (p.braking && p.v > DRIFT.v && !p.slip && (d.on || Math.abs(steer) > 0.25)) {
      if (!d.on) { d.on = true; d.way = Math.sign(steer); d.n = Math.min(DRIFT.most, d.n + 1); }
      if (steer && Math.sign(steer) !== d.way) d.way = Math.sign(steer);
      d.a += (d.way * 0.75 - d.a) * Math.min(1, dt * 4.5);
      const bend = k * d.way > 0 ? Math.min(1, Math.abs(k) * 110) : 0, got = bend > 0.15 ? dt * 190 * bend * Math.abs(d.a) * p.v / 38 * d.n : 0;
      d.pts += got; if (got) p.boost = Math.min(1, p.boost + 0.16 * dt); d.link = DRIFT.hold; return true;
    }
    d.on = false; d.a += -d.a * Math.min(1, dt * 5);
    if (d.link > 0 && (d.link -= dt) <= 0) this.bankDrift();
    return false;
  }
  bankDrift() { const d = this.slide, n = Math.round(d.pts); d.pts = d.n = d.link = 0; if (n < 40) return; d.score += n; d.best = Math.max(d.best, n); const c = Math.round(n / 50) * 5; this.coins += c; this.emit('drift', { pts: n, coins: c }); }

  respawn() {
    const p = this.player;
    let best = 0, room = -1;
    for (let i = 0; i < this.route.lanes; i++) {
      const x = this.track.laneX(i);
      let r = 60;
      for (const t of this.traffic) if (Math.abs(t.x - x) < 2 && t.s > p.s - 8) r = Math.min(r, Math.abs(t.s - p.s));
      if (r > room) { room = r; best = x; }
    }
    p.x = best; p.vx = 0; p.v = 14; p.crash = 0; p.safe = 2.2;
    this.emit('respawn');
  }

  crash(why) {
    const p = this.player;
    if (p.crash > 0 || p.safe > 0) return;
    p.crash = 1.5; p.shake = 1; p.v *= 0.55; this.crashes++; this.combo = 0; this.wild(CHASE.crash);
    this.slide.pts = this.slide.n = this.slide.link = 0;
    this.emit('crash', { why });
    if (this.endless || (this.style === 'chase' && --this.hp <= 0)) this.end(why);
  }
  /* Endless Ride or a police chase: that was your last chance. */
  end(why) { this.over = why; this.player.doneAt = this.time; if (this.cop && !this.cop.done) this.cop.done = 0.001; this.emit('over', { why }); }

  /* Pick the clearest line ahead. Used by rivals and by the test bot. */
  bestLine(me, look) {
    const SIDE = 5; /* m/s a bike can move across */
    let best = me.x, low = 1e9;
    for (let x = -this.edge + 0.2; x <= this.edge - 0.1; x += 0.4) {
      let cost = Math.abs(x - me.x) * 0.55 + Math.abs(x) * 0.08;
      const lo = Math.min(x, me.x), hi = Math.max(x, me.x);
      for (const t of this.traffic) {
        const gap = t.s - me.s, reach = (t.l + this.L) / 2, side = (t.w + this.W) / 2;
        if (gap < -reach || gap > look + reach) continue;
        const room = Math.max(0, gap - reach), clear = Math.abs(x - t.x) - side, shut = Math.max(0, me.v - t.v);
        if (clear < 0.1) cost += 22 * (1.15 - room / look); else if (clear < 0.45) cost += 2;
        /* Would we clip it on the way across? */
        const inBand = Math.abs(me.x - t.x) < side, cross = inBand ? side - Math.abs(me.x - t.x) : Math.abs(x - me.x);
        if (lo < t.x + side && hi > t.x - side && room < shut * (cross / SIDE + 0.12) + (inBand ? 0 : 0.2)) cost += inBand ? 6 : 30;
      }
      for (const it of this.items) {
        if (it.s < me.s || it.type === 'coin' || it.type === 'vada') continue;
        if (it.s > me.s + look) break;
        if (Math.abs(x - it.x) < it.r + (this.car ? this.W / 2 + 0.15 : 0.5)) cost += 6;
      }
      if (cost < low) { low = cost; best = x; }
    }
    return best;
  }

  moveRivals(dt) {
    const p = this.player;
    for (const r of this.rivals) {
      const lead = r.s - p.s;
      const bend = this.how.slide ? Math.sqrt((7.4 + r.index * -0.25) / (0.22 * Math.max(0.0005, Math.abs(this.track.at(r.s + r.v * 0.4).k)))) : Infinity;
      const ease = r.doneAt ? 0.7 : 1 - clamp((lead - 25) / 420, -0.1, 0.11) + Math.sin(this.time * 0.5 + r.wob) * 0.012;
      const top = Math.min(bend, r.top * ease);
      r.v = r.v < top ? Math.min(top, r.v + 9.2 * (1 - (r.v / top) ** 2 * 0.9) * dt) : Math.max(top, r.v - 9 * dt);
      if ((r.think -= dt) <= 0) { r.think = 0.18 + this.rand() * 0.12; r.tx = this.bestLine(r, Math.max(16, r.v * 1.7)); }
      this.weave(r, dt);
    }
    for (let i = 0; i < this.rivals.length; i++) for (let j = i + 1; j < this.rivals.length; j++) {
      const a = this.rivals[i], b = this.rivals[j];
      if (Math.abs(a.s - b.s) < (this.car ? this.L : 1.9) && Math.abs(a.x - b.x) < (this.car ? this.W + 0.1 : 0.85)) {
        const d = Math.sign(a.x - b.x || 1) * dt * 2.4; a.x += d; b.x -= d;
        if (this.car) { const back = a.s < b.s ? a : b, front = back === a ? b : a; if (Math.abs(a.x - b.x) < this.W * 0.7) back.v = Math.min(back.v, front.v * 0.97); }
      }
    }
    if (this.car) for (const r of this.rivals) r.x = clamp(r.x, -this.edge, this.edge);
  }

  /* Move a rival or the police towards r.tx, held up by whatever is in the way. */
  weave(r, dt) {
    const vx = clamp((r.tx - r.x) * 2.6, -5.4, 5.4);
    r.vx += (vx - r.vx) * Math.min(1, dt * 7);
    r.x = clamp(r.x + r.vx * dt, -this.edge, this.edge);
    r.s += r.v * dt;
    for (const t of this.traffic) {
      const gap = t.s - r.s, reach = (t.l + this.L) / 2, side = (t.w + this.W) / 2;
      if (Math.abs(r.x - t.x) > side) continue;
      if (gap > 0 && gap < reach + Math.max(0, r.v - t.v) * 0.35) r.v = Math.max(t.v, r.v - 34 * dt);
      if (Math.abs(gap) < reach) {
        if (gap > reach - 2) { r.s = t.s - reach; r.v = Math.min(r.v, t.v); }
        else r.x = t.x + Math.sign(r.x - t.x || 1) * side;
      }
    }
  }

  /* Wild riding: close passes, knocks and crashes. */
  wild(by) {
    if (!this.police || this.phase !== 'race' || this.cop || this.over || (!this.endless && this.chases >= CHASE.most)) return;
    const was = this.heat; this.heat = Math.min(1, was + by * (this.endless ? 1 + this.ridden / 8000 : 1));
    if (was < 0.6 && this.heat >= 0.6 && this.heat < 0.95) this.emit('watched');
  }

  /* Cars parked across the road, with one lane left open. */
  block() {
    const s = this.blockAt, n = this.route.lanes, open = (this.rand() * n) | 0, T = this.track, e = T.half - 0.3, L = T.laneX(open) - LANE / 2, R = L + LANE; this.blockAt += RUN.gap * (0.8 + this.rand() * 0.5); if (s > this.to - 220) { this.blockAt = Infinity; return; }
    for (const [a, b] of [[-e, L], [R, e]]) { const w = b - a, k = Math.ceil(w / 5); if (w < 1) continue;
      for (let i = 0; i < k; i++) this.traffic.push({ kind: 'police', block: true, l: 1.9, w: Math.min(4.3, w / k), s: s + i * 1.2, x: a + w * (i + 0.5) / k, lane: -1, want: 0, v: 0, turn: 0, wait: 1e9, tint: 0, passed: false, id: `b${s | 0}.${a | 0}.${i}`, rand: () => 1 }); }
    /* nothing may be standing in the gap */
    this.traffic = this.traffic.filter(t => t.block || Math.abs(t.s - s) > 40); this.gate = { s, x: (L + R) / 2 };
  }
  chaseOn(dt) {
    const p = this.player; if (this.phase !== 'race' || this.over) return;
    if (!this.gate && this.blockAt - p.s < 430) this.block();
    if (this.gate && p.s > this.gate.s + 3) { if (!p.crash) { this.dodged++; this.coins += RUN.dodge; this.emit('dodged', { coins: RUN.dodge }); } this.gate = null; }
    if (!this.cop && !p.crash && (this.lull -= dt) <= 0 && p.s < this.to - 260) this.heat = 1;
  }

  moveCop(dt) {
    const p = this.player, c = this.cop, run = this.style === 'chase'; if (run) this.chaseOn(dt);
    if (!c) {
      this.heat -= Math.sign(this.heat) * CHASE.cool * dt;
      if (this.endless) {
        const was = this.slow; this.slow = clamp(was + (p.v < CRAWL.under * this.bike.top ? dt : -dt), 0, CRAWL.come);
        if (was < CRAWL.warn && this.slow >= CRAWL.warn) this.emit('slow');
        if (this.slow >= CRAWL.come) this.heat = 1;
      }
      if (this.heat < 0.95 || this.phase !== 'race' || p.crash > 0 || p.safe > 0 || p.s < this.from + (run ? 60 : this.endless ? 150 : 350) || p.s > this.to - (run ? 260 : this.endless ? 500 : 850)) return;
      this.cop = { s: p.s - 42, x: p.x, v: p.v + 3, vx: 0, tx: p.x, think: 0, left: CHASE.last, grab: 0, done: 0 };
      this.slow = 0; this.chases++; this.emit('chase'); return;
    }
    const gap = p.s - c.s, stopped = this.endless && p.v < CRAWL.stop;
    if (c.done) { /* gives up and drops back */
      c.v = Math.max(0, c.v - 13 * dt); c.vx = 0; c.s += c.v * dt; c.done += dt;
      if (c.done > 5) this.cop = null;
      return;
    }
    let top = gap < 7 ? Math.max(stopped ? 0 : 4, p.v + (gap - 0.4) * 1.6) : this.bike.top * (run ? (gap > 60 ? 1.14 : 1.03) + Math.min(0.05, this.chases * 0.008) : gap > 60 ? 1.17 : 1.07);
    if (stopped) top = Math.min(top, p.v + Math.sqrt(32 * Math.max(0, gap))); /* pull up beside you, not past you */
    c.v = toward(c.v, top, (c.v < top ? 11 : 20) * dt);
    if ((c.think -= dt) <= 0) { c.think = 0.2; c.tx = gap < 9 ? p.x + (p.x > 0 ? -1 : 1) * (this.car ? this.W + 0.25 : 1.15) : this.bestLine(c, Math.max(16, c.v * 1.7)); }
    this.weave(c, dt);
    const near = (Math.abs(p.s - c.s) < (this.car ? 5.4 : 3.4) && Math.abs(p.x - c.x) < (this.car ? 2.8 : 2.3)) || (stopped && gap < 3.4);
    c.grab = near ? c.grab + dt : Math.max(0, c.grab - dt * 0.6); c.left -= dt;
    if (c.grab > CHASE.grab) {
      if (run && this.hp > 1) { this.hp--; p.v *= 0.75; p.shake = 1; this.lull = RUN.rest; this.endChase('rammed'); return; }
      if (run) this.hp = 0;
      if (this.endless || run) { p.v *= 0.55; this.phase = 'finish'; this.endChase('caught'); this.end('police'); return; }
      const fine = Math.min(CHASE.fine, this.coins);
      this.coins -= fine; this.cops -= fine; this.combo = 0; p.v *= 0.55; p.shake = Math.max(p.shake, 0.5);
      this.endChase('challan', { fine });
    } else if (c.left <= 0 && gap < 0) this.endChase('lost'); /* they rode past you: that is not getting away */
    else if (c.left <= 0 || p.s - c.s > 125 || this.phase !== 'race') this.shaken();
  }
  shaken() { if (this.style === 'chase') { this.coins += RUN.pay; this.cops += RUN.pay; this.tally.shaken++; this.lull = RUN.rest; this.hp = Math.min(RUN.hp, this.hp + 1); this.endChase('shaken', { coins: RUN.pay }); return; }
    this.coins += CHASE.reward; this.cops += CHASE.reward; this.tally.shaken++; this.endChase('shaken', { coins: CHASE.reward }); }
  endChase(how, data) { this.cop.done = 0.001; this.heat = -0.3; if (this.lull <= 0) this.lull = RUN.rest * 0.6; this.emit(how, data); }

  moveTraffic(dt) {
    const T = this.traffic, p = this.player;
    for (const t of T) {
      if (t.block) continue;
      let want = t.want;
      for (const o of T) {
        if (o === t || o.s <= t.s || Math.abs(o.x - t.x) > (o.w + t.w) / 2) continue;
        const gap = o.s - t.s - (o.l + t.l) / 2;
        if (gap < 12) want = Math.min(want, o.v * (gap < 4 ? 0.8 : 1));
      }
      t.v = toward(t.v, want, 6 * dt);
      t.s += t.v * dt;
      if ((t.wait -= dt) <= 0) {
        t.wait = 5 + t.rand() * 10;
        const to = t.lane + (t.rand() < 0.5 ? -1 : 1);
        const free = to >= 0 && to < this.route.lanes && t.l < 6 &&
          !T.some(o => o !== t && o.lane === to && Math.abs(o.s - t.s) < (o.l + t.l) / 2 + 8);
        /* Never swerve into you with no time to react. */
        const you = Math.abs(t.s - p.s) < 9 || (t.s > p.s && t.s - p.s < (p.v - t.v) * 0.9);
        if (free && !you) { t.turn = Math.sign(to - t.lane); t.lane = to; }
      }
      const tx = this.track.laneX(t.lane);
      if (t.turn) {
        t.x += t.turn * 1.7 * dt;
        if ((tx - t.x) * t.turn <= 0) t.turn = 0;
      }
    }
    this.traffic = T.filter(t => t.s > p.s - BEHIND && t.s < p.s + AHEAD + 160);
  }

  hitTraffic() {
    const p = this.player;
    if (p.crash > 0) return;
    for (const t of this.traffic) {
      const ds = t.s - p.s, reach = (t.l + this.L) / 2, side = (t.w + this.W) / 2, dx = p.x - t.x;
      const clear = Math.abs(dx) - side;
      if (!t.passed && ds < 0) {
        t.passed = true; if (t.block) continue;
        if (clear > 0 && clear < 0.85 && p.v - t.v > 7) {
          this.nears++; this.combo++; this.comboT = 3; this.wild(CHASE.near);
          if (t.l > 6) this.tally.big++; if (this.combo > this.tally.combo) this.tally.combo = this.combo;
          p.boost = Math.min(1, p.boost + 0.09);
          const c = 10 * Math.min(5, this.combo);
          this.coins += c;
          this.emit('near', { combo: this.combo, coins: c, kind: t.kind });
        }
      }
      if (Math.abs(ds) >= reach || clear >= 0 || p.safe > 0) continue;
      const deep = reach - Math.abs(ds), rel = p.v - t.v;
      if (ds > 0 && deep < 1.5 && -clear > 0.16) {
        if (rel > 9) { this.crash(t.kind); return; }
        p.s = t.s - reach; p.v = Math.max(0, t.v * 0.9);
        this.emit('bump');
      } else {
        const away = Math.sign(dx || 1);
        p.x = clamp(t.x + away * (side + 0.02), -this.edge, this.edge);
        if (Math.abs(p.x - t.x) < side - 0.1) { p.v = Math.min(p.v, t.v); p.s = Math.min(p.s, t.s - reach); }
        p.vx = away * 3.2; p.v *= this.bike.tough ? 0.95 : 0.88; p.shake = Math.max(p.shake, 0.6); this.combo = 0;
        this.emit('bump'); this.wild(CHASE.bump);
      }
    }
  }

  hitRivals() {
    const p = this.player;
    if (p.crash > 0) return;
    for (const r of this.rivals) {
      if (this.car) { /* nose to tail you are held up, door to door you shove each other apart */
        const ds = r.s - p.s, dx = p.x - r.x; if (Math.abs(ds) >= this.L || Math.abs(dx) >= this.W) continue;
        const end = this.L - Math.abs(ds), side = this.W - Math.abs(dx), away = Math.sign(dx || 1);
        if (end < 1.2 && side > 0.25) { if (ds > 0) { const v = p.v; p.s = r.s - this.L; p.v = Math.min(v, r.v * 0.96); r.v += Math.max(0, v - r.v) * 0.5; } else { r.s = p.s - this.L; r.v = Math.min(r.v, p.v * 0.96); } }
        else { p.x = clamp(p.x + away * side / 2, -this.edge, this.edge); r.x = clamp(r.x - away * side / 2, -this.edge, this.edge); p.vx += away * 1.4; r.vx -= away * 1.4; }
        if (!r.nudge || this.time - r.nudge > 0.5) { r.nudge = this.time; this.emit('bump'); p.shake = Math.max(p.shake, 0.3); }
        continue;
      }
      if (Math.abs(r.s - p.s) < 1.8 && Math.abs(r.x - p.x) < 0.75) {
        const away = Math.sign(p.x - r.x || 1);
        p.vx += away * 2.2; r.vx -= away * 2.2; p.x += away * 0.05; r.x -= away * 0.05;
        if (!r.nudge || this.time - r.nudge > 0.5) { r.nudge = this.time; this.emit('bump'); p.shake = Math.max(p.shake, 0.3); }
      }
    }
  }

  hitItems() {
    const p = this.player;
    while (this.itemAt < this.items.length && this.items[this.itemAt].s < p.s - 4) this.itemAt++;
    if (p.crash > 0) return;
    for (let i = this.itemAt; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.s > p.s + 3) break;
      if (it.hit || Math.abs(it.s - p.s) > (this.car ? this.L / 2 : 1.4) || Math.abs(it.x - p.x) > it.r + (this.car ? this.W / 2 - 0.15 : 0.15)) continue;
      it.hit = true;
      if (it.type === 'coin') { this.coins += 10; this.tally.coins++; this.emit('coin', { at: it }); }
      else if (it.type === 'vada') { p.boost = Math.min(1, p.boost + 0.4); this.tally.vada++; this.emit('vada', { at: it }); }
      else if (it.type === 'pothole') {
        if (p.v < 8 || p.safe > 0) continue;
        this.tally.holes++; p.v *= this.bike.tough ? 0.94 : 0.8; p.slip = 0.45; p.shake = 0.9; this.combo = 0;
        this.emit('pothole', { at: it });
      } else if (p.v > 15) this.crash('barricade');
      else { p.v *= 0.5; this.emit('bump'); }
    }
  }

  checkFinish() {
    if (this.endless) { /* the next road is as good as a hiding place */
      const p = this.player; if (this.over || p.doneAt || p.s < this.to) return;
      p.doneAt = this.time; this.phase = 'finish'; if (this.cop && !this.cop.done) this.shaken(); this.emit('leg'); return;
    }
    const L = this.to; if (this.over) return;
    for (const r of this.rivals) if (!r.doneAt && r.s >= L) { r.doneAt = this.time; this.finished.push(r); }
    const p = this.player;
    if (!p.doneAt && p.s >= L) {
      p.doneAt = this.time; this.finished.push(p); this.phase = 'finish'; p.crash = 0; if (this.slide.pts) this.bankDrift(); if (this.style === 'chase' && this.cop && !this.cop.done) this.shaken();
      this.place = this.finished.length;
      this.emit('finish', { place: this.place });
    }
  }

  rank() {
    if (this.place) return this.place;
    return 1 + this.rivals.filter(r => r.s > this.player.s).length;
  }

  results() {
    const L = this.to;
    const rows = [this.player, ...this.rivals].map(r => ({
      name: r.name, you: !!r.isPlayer, time: r.doneAt || this.time + (L - r.s) / Math.max(15, r.top * 0.93 || 20),
    }));
    rows.sort((a, b) => a.time - b.time);
    const place = rows.findIndex(r => r.you) + 1;
    const share = [1, 0.65, 0.45, 0.25, 0.15, 0.1][place - 1];
    const prize = Math.round(this.route.prize * share / 10) * 10;
    return { rows, place, prize, coins: this.coins - this.cops, cops: this.cops, nears: this.nears, crashes: this.crashes, time: this.player.doneAt, total: prize + this.coins };
  }
}
