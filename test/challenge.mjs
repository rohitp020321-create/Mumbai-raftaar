/* Challenges are only fair if a seed always gives the same road, and a link always gives back the same run. */
import assert from 'node:assert/strict';
import { ROUTES, BIKES, routeLength } from '../src/data.js';
import { Track } from '../src/track.js';
import { Race, CHASE } from '../src/sim.js';
import { Ghost, packRun, packDuel, readDuel, cleanName } from '../src/ghost.js';

const DT = 1 / 60;
function play(route, bike, seed, { boost = false, look = 1.7, opts } = {}) {
  const race = new Race(new Track(route), bike, seed, opts), cars = new Map(), path = [], log = [];
  let t = 0;
  while (race.phase !== 'finish' && t < 400) {
    const p = race.player, tx = race.bestLine(p, Math.max(16, p.v * look));
    race.step(DT, { steer: Math.max(-1, Math.min(1, (tx - p.x) * 0.9)), boost: boost && p.boost > 0.3 }); t += DT;
    for (const c of race.traffic) if (!cars.has(c.id)) cars.set(c.id, `${c.kind} ${c.want.toFixed(3)} ${c.tint.toFixed(3)}`);
    for (const e of race.events.splice(0)) log.push(e.type);
    if (race.phase === 'race') path.push([race.time, p.s, p.x]);
    assert.ok(race.coins >= 0, 'a challan never leaves you owing coins');
  }
  assert.equal(race.phase, 'finish');
  return { race, cars, path, log };
}

let chases = 0;
for (const [i, route] of ROUTES.entries()) {
  const bike = BIKES[Math.min(3, i >> 1)], seed = 4000000000 + i;
  const a = play(route, bike, seed), b = play(route, bike, seed, { boost: true, look: 1.2 }), again = play(route, bike, seed);
  assert.equal(a.race.time, again.race.time, 'the same ride gives the same race');
  assert.deepEqual(a.race.items.map(q => [q.type, q.s, q.x]), b.race.items.map(q => [q.type, q.s, q.x]), 'same coins, potholes and barricades');
  let both = 0; for (const [id, car] of a.cars) if (b.cars.has(id)) { both++; assert.equal(b.cars.get(id), car, 'same car whoever is riding'); }
  assert.ok(both > a.cars.size * 0.85, `${route.id}: two riders meet the same traffic (${both} of ${a.cars.size})`);

  const time = Math.round(b.race.results().time * 100) / 100, run = packRun(b.race.trail), len = routeLength(route);
  const code = packDuel({ route: route.id, bike: bike.id, seed, time, name: 'रोहित 🏍️ #1', run });
  assert.match(code, /^[0-9A-Za-z.]*[0-9A-Za-z]$/, 'nothing in the link that a chat app would cut or format');
  assert.ok(code.length < 520, `short enough to send (${code.length})`);
  const d = readDuel(code, ROUTES, BIKES, routeLength);
  assert.ok(d, `${route.id} link reads back`); assert.equal(d.seed, seed); assert.equal(d.time, time); assert.equal(d.bike, bike); assert.equal(d.name, cleanName('रोहित 🏍️ #1'));
  /* The ghost keeps one point a second, so around a crash, with the bike standing still, the gap may be up to a second out. */
  let off = 0; for (const [i, [t, s, x]] of b.path.entries()) { const still = Math.min(s - b.path[Math.max(0, i - 30)][1], b.path[Math.min(b.path.length - 1, i + 30)][1] - s) < 4; const g = d.ghost.at(t); off = Math.max(off, Math.abs(g.s - s)); assert.ok(Math.abs(g.x) < 8.5 && g.v >= 0 && Number.isFinite(g.vx + x)); assert.ok(Math.abs(d.ghost.when(s) - t) < (still ? 1 : 0.6), 'gap shown is right'); }
  assert.ok(off < 7, `${route.id}: ghost stays with the real run (${off.toFixed(1)} m off at worst)`);
  assert.ok(Math.abs(d.ghost.at(time).s - len) < 2, 'ghost crosses the line on time');

  /* Damaged or made-up links are refused, never raced. */
  for (const bad of ['', 'x', code.slice(0, -1), code.slice(0, -40), code + 'zz', code.replace(/^1/, '2'), code.replace(route.id, 'pune'), code.replace(bike.id, 'jet'), code + '.x', code.replace(/\.[^.]+$/, '.<b>'), undefined, null, {}]) assert.equal(readDuel(bad, ROUTES, BIKES, routeLength), null, `refuses ${String(bad).slice(0, 30)}`);
  chases += a.log.concat(b.log).filter(e => e === 'chase').length;
  for (const r of [a, b]) { const n = e => r.log.filter(q => q === e).length; assert.ok(n('chase') <= CHASE.most); assert.equal(n('chase') - n('challan') - n('shaken') <= 1, true, 'every chase ends'); }
  assert.ok(!play(route, bike, seed, { boost: true, opts: { police: false } }).log.includes('chase'), 'no police on your first race');
}
assert.ok(chases > 0, 'police do turn up');
assert.equal(cleanName('  a\u202Eb\n  c  '), 'ab c'); assert.equal([...cleanName('x'.repeat(50))].length, 12);
console.log('challenges: same road for everyone, links read back, bad links refused');
