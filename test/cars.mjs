/* Car racing: drives every style on every road with a bot and checks the rules hold together.
   node test/cars.mjs          everything (well under a minute)
   node test/cars.mjs show     also prints times, places and points for each car */
import assert from 'node:assert/strict';
import { ROUTES, TRACKS, CARS, BIKES, CAR_EVENTS } from '../src/data.js';
import { Track } from '../src/track.js';
import { earned } from '../src/modes.js';
import { Race, RUN, rng } from '../src/sim.js';

const DT = 1 / 60, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), show = process.argv[2] === 'show';
/* slide: how willing it is to drift. wild: how badly it aims. */
export function drive(route, car, seed, style = '', { slide = true, wild = 0, dry = false } = {}) {
  const race = new Race(new Track(route), car, seed, { style }), T = race.track, r = rng(seed + 5), log = {}; let t = 0, tx = 0, think = 0, held = false;
  while (race.phase !== 'finish' && !race.over && t < 500) {
    const p = race.player, k = T.at(p.s + p.v * 0.35).k, now = T.at(p.s).k, bend = Math.abs(now), input = { steer: 0, brake: false, boost: false };
    if ((think -= DT) <= 0) { think = 0.15 + wild * 0.2; tx = race.how.slide ? clamp(Math.sign(k) * Math.min(1, Math.abs(k) * 90) * (T.half - 3), -race.edge + 0.6, race.edge - 0.6) : race.bestLine(p, Math.max(18, p.v * (1.8 - wild * 0.6))); tx += (r() - 0.5) * wild * 1.5; }
    if (race.gate && race.gate.s - p.s < 170 && race.gate.s > p.s && !race.traffic.some(q => !q.block && q.s > p.s && q.s - p.s < 30 && Math.abs(q.x - p.x) < 2)) tx = race.gate.x; /* lights are seen from far off */
    if (dry) for (const h of race.items) if (h.type === 'pothole' && h.s > p.s && h.s - p.s < 45 && Math.abs(h.x - tx) < 2.2) tx = h.x + (h.x > 0 ? -2.4 : 2.4);
    const push = race.how.slide ? now * p.v * p.v * 0.22 / car.grip / 8.6 : 0;
    held = race.how.slide && slide && bend > (held ? 0.005 : 0.009) && p.v > 20; input.brake = held || (race.how.slide && !slide && Math.abs(k) * p.v * p.v * 0.22 > 7.5 * car.grip);
    input.steer = clamp((tx - p.x) * 0.5 + push * (held ? 0.4 : 1), -1, 1); if (held && input.steer * now < 0) input.steer *= 0.5; if (input.brake && !slide) input.steer = 0;
    input.boost = !input.brake && p.boost > 0.3 && Math.abs(k) < 0.006; race.step(DT, input); t += DT;
    for (const e of race.events.splice(0)) log[e.type] = (log[e.type] || 0) + 1;
    assert.ok(Number.isFinite(p.x + p.v + p.s + race.slide.pts), 'finite'); assert.ok(Math.abs(p.x) <= race.edge + 0.2, 'the car stays on the road');
    for (const q of race.rivals) assert.ok(Number.isFinite(q.s) && Math.abs(q.x) <= race.edge + 0.3, 'rivals stay on the road');
  }
  assert.ok(t < 500, `${route.id} ${style} ends`); return { race, log, res: race.results(), t: race.time };
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

assert.equal(new Set([...BIKES, ...CARS].map(b => b.id)).size, BIKES.length + CARS.length, 'no car shares a name with a bike'); assert.equal(new Set([...ROUTES, ...TRACKS].map(r => r.id)).size, ROUTES.length + TRACKS.length);
for (const r of TRACKS) { const T = new Track(r); if (!r.loop) continue; /* the lap joins up */ const a = T.at(0), b = T.at(r.len || T.len - 0.01); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.1 && Math.abs(a.y - b.y) < 0.01, `${r.id} closes`); assert.ok(Math.abs(Math.abs(b.h - a.h) - Math.PI * 2) < 0.03); const c = T.at(T.len + 300), d = T.at(300); assert.ok(Math.hypot(c.x - d.x, c.z - d.z) < 1e-6 && Math.abs(c.h - d.h - T.turn) < 1e-6); }

for (const route of TRACKS) { const line = [];
  for (const car of CARS) for (const slide of [true, false]) { const R = [1, 2, 3].map(n => drive(route, car, n * 77, route.style, { slide })); line.push(`${slide ? 'D' : 'b'} ${mean(R.map(x => x.res.place)).toFixed(1)} ${mean(R.map(x => x.t)).toFixed(0)}s ${mean(R.map(x => x.race.slide.score)).toFixed(0)}p/${Math.max(...R.map(x => x.race.slide.best))} ${mean(R.map(x => x.log.spill || 0)).toFixed(1)}w`); if (!slide) assert.ok(R.every(x => x.race.slide.score === 0), 'no points for plain braking'); }
  if (show) console.log(route.id.padEnd(8), line.join(' | ')); }
for (const route of ROUTES) { const line = [];
  for (const car of CARS) { const R = [1, 2, 3, 4].map(n => drive(route, car, n * 131, 'chase', { wild: n % 2 })); for (const x of R) assert.ok(x.race.over ? x.race.hp === 0 : x.race.phase === 'finish' && x.race.hp > 0); line.push(`${R.filter(x => !x.race.over).length}/4 ${mean(R.filter(x => !x.race.over).map(x => x.t)).toFixed(0)}s ${mean(R.map(x => x.race.dodged)).toFixed(0)}d ${mean(R.map(x => x.log.crash || 0)).toFixed(1)}x ${mean(R.map(x => x.race.tally.shaken)).toFixed(1)}s ${R.map(x => x.race.over ? x.race.over[0] : '-').join('')}`); }
  if (show) console.log('chase', route.id.padEnd(10), line.join(' | ')); }
/* every star can be won: some run in the two fastest cars earns each one */
const lost = [];
for (const e of CAR_EVENTS) { let bits = 0, n = 0; while (bits !== 7 && n < 60) { const x = drive(e.route, CARS[3 + n % 2], n * 41 + 9, e.style, { dry: n % 3 > 0 }); n++; if (!x.race.over) bits |= earned(e, x.race, x.res.place, x.res.time); } if (show) console.log('stars', e.key.padEnd(18), bits, 'after', n); if (bits !== 7) lost.push(`${e.key} ${bits}`); }
assert.deepEqual(lost, [], 'every star can be won');
console.log('cars: every style, road and car runs to the end');
