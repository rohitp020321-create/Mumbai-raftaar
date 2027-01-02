/* Every star must be hard, but possible. Good riders, each after one thing, try for it on the fastest bike;
   an ordinary rider who is just racing must not be handed it.
   node test/stars.mjs            all roads, side by side
   node test/stars.mjs marine     one road */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ROUTES, BIKES } from '../src/data.js';
import { Track } from '../src/track.js';
import { Race, rng } from '../src/sim.js';
import { dareOf, earned, WIN, FAST, DARE } from '../src/modes.js';

const DT = 1 / 60, LONG = 2, WIDE = 0.7; /* the bike */

/* Like the line-picking in sim.js, but it can want something: close passes, pickups, a clean road, or the middle. */
function line(race, me, look, want) {
  let best = me.x, low = 1e9; const E = race.edge;
  for (let x = -E + 0.2; x <= E - 0.1; x += 0.2) {
    let cost = Math.abs(x - me.x) * 0.5 + Math.abs(x) * (want === 'wall' ? 0.25 : 0.04); if (want === 'wall' && Math.abs(x) > E - 1) cost += 9;
    for (const t of race.traffic) {
      const gap = t.s - me.s, reach = (t.l + LONG) / 2, side = (t.w + WIDE) / 2; if (gap < -reach || gap > look + reach) continue;
      const room = Math.max(0, gap - reach), clear = Math.abs(x - t.x) - side, shut = Math.max(0, me.v - t.v);
      if (clear < 0.12) cost += 24 * (1.15 - room / look); else if (want === 'near' && !t.passed && shut > 9) { if (clear < 0.62) cost -= 7 * (1.1 - room / look) * (t.l > 6 ? 1.3 : 1); } else if (clear < 0.45) cost += 2;
      const inside = Math.abs(me.x - t.x) < side, cross = inside ? side - Math.abs(me.x - t.x) : Math.abs(x - me.x);
      if (Math.min(x, me.x) < t.x + side && Math.max(x, me.x) > t.x - side && room < shut * (cross / 5 + 0.12) + (inside ? 0 : 0.2)) cost += inside ? 6 : 30;
    }
    for (const it of race.items) {
      if (it.s < me.s || it.hit) continue; if (it.s > me.s + look * 1.2) break; const off = Math.abs(x - it.x);
      if (it.type === 'coin' || it.type === 'vada') { if (want === it.type && off < it.r) cost -= it.type === 'vada' ? 16 : 3; } else if (off < it.r + 0.5) cost += want === 'holes' ? 40 : 6;
    }
    if (cost < low) { low = cost; best = x; }
  }
  return best;
}
function ride(route, bike, seed, want) {
  const race = new Race(new Track(route), bike, seed), r = rng(seed * 7 + 1), casual = want === 'casual', queue = [];
  let wait = 0, tx = 0, t = 0, boost = false;
  while (race.phase !== 'finish' && t < 400) {
    const p = race.player, look = Math.max(16, p.v * (casual ? 1.15 : 1.8));
    if ((wait -= DT) <= 0) {
      wait = casual ? 0.3 + r() * 0.35 : 0.12;
      queue.push([t + (casual ? 0.22 : 0), ['near', 'coin', 'vada', 'holes', 'wall'].includes(want) ? line(race, p, look, want) : race.bestLine(p, look) + (casual ? (r() - 0.5) * 1.3 : 0)]);
      boost = casual ? p.boost > 0.12 && r() < 0.5 : p.boost > 0.3 || (boost && p.boost > 0.02);
    }
    while (queue.length && queue[0][0] <= t) tx = queue.shift()[1];
    const ahead = casual && race.traffic.some(q => q.s > p.s && q.s - p.s < q.l / 2 + 1 + (p.v - q.v) * 0.45 && Math.abs(q.x - p.x) < 1.1);
    race.step(DT, { steer: Math.max(-1, Math.min(1, (tx - p.x) * (casual ? 0.65 : 0.9))), boost: boost && !ahead, brake: ahead }); t += DT; race.events.length = 0;
  }
  const { place, time } = race.results(); return earned(route, race, place, time);
}

const only = process.argv[2], WANT = { near: 'near', combo: 'near', big: 'near', shaken: 'near', vada: 'vada', coins: 'coin', holes: 'holes', wall: 'wall', top: 'sharp', crash: 'sharp' };
if (!only) {
  const all = await Promise.all(ROUTES.map(r => new Promise(ok => execFile(process.execPath, [fileURLToPath(import.meta.url), r.id], (bad, out, err) => ok({ bad, text: out + err })))));
  for (const r of all) process.stdout.write(r.text);
  process.exit(all.some(r => r.bad) ? 1 : 0);
}
const route = ROUTES.find(r => r.id === only), fast = BIKES[BIKES.length - 1], dare = dareOf(route), N = 12;
const share = (want, bit) => { const a = Array.from({ length: N }, (_, i) => ride(route, fast, 300 + i * 17, want)); return bit.map(b => a.filter(x => x & b).length / N); };
const [win, time] = share('sharp', [WIN, FAST]), [did] = share(WANT[dare.kind], [DARE]), [, easyTime, easyDare] = share('casual', [WIN, FAST, DARE]), pc = v => `${Math.round(v * 100)}%`.padStart(4);
console.log(`${route.id.padEnd(11)} win ${pc(win)}   under ${route.star.time} s ${pc(time)} (ordinary ${pc(easyTime)})   ${dare.say}: ${pc(did)} (ordinary ${pc(easyDare)})`);
assert.ok(win > 0.3, 'the win star can be earned'); assert.ok(time >= 0.4, 'the time star can be earned'); assert.ok(did >= 0.25, 'the dare can be done');
assert.ok(easyTime <= 0.25 && easyDare <= 0.34, 'neither comes for free');
