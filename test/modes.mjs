/* Stars, the daily race, Endless Ride and the paints you win: the rules, without the screens. */
import assert from 'node:assert/strict';
import { ROUTES, BIKES, PAINTS, routeLength } from '../src/data.js';
import { Track } from '../src/track.js';
import { Race, CHASE, room } from '../src/sim.js';
import { WIN, FAST, DARE, STARS, DARES, dareOf, earned, fromBest, fastEnough, count, total, deck, today, daily, dayName, bonus, streakOn, finishDaily, wonPaint, needPaint } from '../src/modes.js';
import { Endless, LEG, PER_KM, stretch, tens, km, packMark, readMark } from '../src/endless.js';

/* ---------- stars ---------- */
assert.equal(STARS, ROUTES.length * 3); assert.equal(count(WIN | FAST | DARE), 3); assert.equal(count(0), 0); assert.equal(total({ marine: 7, palm: 2 }), 4);
for (const r of ROUTES) {
  const d = dareOf(r), best = BIKES.at(-1).top; assert.ok(DARES[d.kind] && d.say && d.tag.length <= 21, `${r.id} has a dare that fits under its star`);
  assert.ok(r.star.time > routeLength(r) / (best * 1.22) && r.star.time < routeLength(r) / (best * 0.85), `${r.id}: the time to beat makes sense`);
  assert.ok(fastEnough(r, r.star.time - 0.06) && !fastEnough(r, r.star.time), 'you must be under the time, as shown');
  assert.equal(fromBest(r, undefined), 0); assert.equal(fromBest(r, { place: 1, time: 999 }), WIN); assert.equal(fromBest(r, { place: 2, time: 30 }), FAST);
}
{ const clean = ROUTES.find(r => r.star.dare[0] === 'crash'), ok = { crashes: 0, tally: {} }; assert.equal(earned(clean, ok, 3, 999), DARE); assert.equal(earned(clean, ok, 4, 999), 0, 'crawling home last does not count'); assert.equal(earned(clean, { crashes: 1 }, 1, 999), WIN); }

/* ---------- daily race ---------- */
const at = s => today(Date.parse(s));
assert.equal(at('2027-01-02T00:00:00+05:30') - at('2027-01-01T23:59:59+05:30'), 1, 'changes at midnight in India'); assert.equal(at('2027-01-01T18:29:59Z'), at('2027-01-01T05:00:00Z')); assert.match(dayName(at('2027-01-02T12:00:00+05:30')), /Saturday/);
const d0 = at('2027-01-01T12:00:00+05:30'), seen = []; assert.deepEqual(daily(d0 + 40), daily(d0 + 40), 'the same for everyone');
for (let i = 0; i < ROUTES.length * 12; i++) { const q = daily(d0 + i); seen.push(q.route.id); assert.ok(q.bike.top >= q.route.pace, 'on a bike that can keep up'); assert.ok(q.seed === q.seed >>> 0); if (i) assert.notEqual(seen[i], seen[i - 1], 'never the same road two days running'); }
for (let i = 0; i < seen.length; i += ROUTES.length) assert.equal(new Set(seen.slice(i, i + ROUTES.length)).size, ROUTES.length, 'every road before any comes again');
assert.equal(new Set(Array.from({ length: 400 }, (_, i) => daily(d0 + i).seed)).size, 400, 'new traffic every day');
{ let s = null, got = []; const run = (day, time, place = 2) => { const r = finishDaily(s, day, { time, place, run: `r${time}` }); s = r.state; got.push(r.paid); return r; };
  run(10, 80); assert.equal(s.streak, 1); const again = run(10, 75, 1); assert.ok(again.better); assert.equal(s.time, 75); assert.equal(s.run, 'r75'); assert.equal(s.place, 1); assert.equal(s.tries, 2); assert.ok(!run(10, 90, 6).better); assert.equal(s.time, 75); assert.equal(s.place, 1);
  for (let d = 11; d < 19; d++) run(d, 80); assert.equal(s.streak, 9); assert.equal(streakOn(s, 19), 9, 'still on, if you ride today'); assert.equal(streakOn(s, 20), 0); run(21, 80); assert.equal(s.streak, 1, 'a missed day starts again'); assert.equal(s.long, 9, 'but the longest is kept');
  assert.deepEqual(got, [500, 0, 0, 1000, 1500, 2000, 2500, 3000, 3500, 3500, 3500, 500], 'paid once a day, more each day up to a week'); assert.equal(bonus(3), 1500); }

/* ---------- Endless Ride ---------- */
for (const seed of [1, 77, 4294967295]) {
  const all = Array.from({ length: 39 }, (_, i) => stretch(seed, i)); assert.deepEqual(all, Array.from({ length: 39 }, (_, i) => stretch(seed, i)));
  for (const [i, l] of all.entries()) { assert.ok(l.from >= 0 && l.to - l.from === LEG && l.to <= routeLength(l.route) - 150, 'inside the road, clear of its finish line'); if (i) assert.notEqual(l.route, all[i - 1].route, 'the road always changes'); }
  for (let k = 0; k < 39; k += 13) assert.equal(new Set(all.slice(k, k + ROUTES.length).map(l => l.route.id)).size, ROUTES.length);
  assert.ok(Array.from({ length: 30 }, (_, i) => stretch(seed, i, 12)).every(l => ROUTES.indexOf(l.route) < 12), 'a ride from when there were twelve roads stays on those twelve');
}
assert.deepEqual(deck(5, 3, 0).sort(), [0, 1, 2, 3, 4]); for (let m = 0; m < 40000; m += 500) assert.ok(room(m + 500) <= room(m)); assert.ok(room(0) > room(3000) * 1.8, 'starts easy, gets hard');

const DT = 1 / 60;
function ride(bike, seed, look, { boost = true, most = 30, shy = false } = {}) {
  const E = new Endless(bike, seed), log = [], cars = [], stop = []; let over = '';
  while (!over && E.i < most) {
    const l = E.leg, race = new Race(new Track(l.route), bike, l.seed, E.options), ids = new Map(), first = { v: race.player.v, x: race.player.x, heat: race.heat, phase: race.phase }; cars.push(ids); stop.push(first);
    assert.equal(race.ridden, E.at, 'the count goes on where it was'); assert.equal(race.rivals.length, 0); if (E.i) { assert.equal(race.phase, 'race', 'no countdown between roads'); assert.ok(first.v >= 25); }
    let t = 0; while (race.phase !== 'finish' && !race.over && t < 300) { const p = race.player; race.step(DT, { steer: Math.max(-1, Math.min(1, (race.bestLine(p, Math.max(16, p.v * look)) - p.x) * 0.9)), boost: boost && p.boost > 0.3, brake: shy && p.v > 18 }); t += DT; for (const c of race.traffic) ids.set(c.id, `${c.kind} ${c.want.toFixed(3)}`); for (const e of race.events.splice(0)) log.push(e.type); }
    assert.ok(race.over || race.ridden - E.at === LEG, 'a stretch ends at its end or with a crash'); over = race.over;
    if (over) { const s = race.player.doneAt, m = race.ridden; for (let i = 0; i < 240; i++) race.step(DT, { boost: true }); assert.equal(race.player.doneAt, s); assert.ok(race.player.v < 1, 'over means over: the bike comes to rest'); assert.ok(!race.events.some(e => ['respawn', 'leg', 'over', 'shaken'].includes(e.type)), 'and nothing happens after it'); assert.ok(race.ridden - m < 60); }
    E.bank(race);
  }
  return { E, over, log, cars, stop };
}
const a = ride(BIKES[3], 5150, 1.8), b = ride(BIKES[3], 5150, 1.8), c = ride(BIKES[0], 5150, 1.3, { boost: false }); assert.equal(a.E.at, b.E.at); assert.equal(a.over, b.over);
{ let same = 0, all = 0; for (const [id, car] of a.cars[0]) if (c.cars[0].has(id)) { all++; if (c.cars[0].get(id) === car) same++; } assert.ok(all > 20 && same === all, 'a friend meets the same traffic, on any bike'); }
let crashed = 0, caught = 0, legs = 0, chases = 0, far = 0;
for (let i = 0; i < 24; i++) { const r = ride(BIKES[i % 4], 900 + i * 131, 1.25 + (i % 4) * 0.2); far = Math.max(far, r.E.at); if (r.over === 'police') caught++; else if (r.over) crashed++; legs += r.E.i - 1; const n = e => r.log.filter(q => q === e).length; chases += n('chase'); assert.ok(n('crash') <= 1, 'one life'); assert.equal(n('over'), 1); assert.equal(n('challan'), 0); assert.equal(n('slow'), 0, 'nobody riding properly is told off for being slow');
  assert.equal(n('leg'), r.E.i - 1); assert.ok(n('chase') - n('shaken') - n('caught') <= 1); assert.ok(Math.abs(r.E.done.reduce((s, d) => s + d.m, 0) - r.E.at) < 1e-6); assert.equal(r.E.pay, Math.round(r.E.at / 1000 * PER_KM / 10) * 10); assert.ok(r.E.time > r.E.at / 70); }
assert.ok(crashed && legs > 20 && chases > 3, `rides go on and end (${crashed} crashes, ${caught} caught, ${legs} road changes, ${chases} chases, furthest ${km(far)} km)`);
/* No safe way to go on for ever: stand still when the police come and they have you, crawl along and they come for that. */
const hold = (race, slow, wild) => { const log = []; let t = 0; while (!race.over && race.phase !== 'finish' && t < 90) { const p = race.player; if (wild && !race.chases) race.heat = 1; race.step(DT, { steer: Math.max(-1, Math.min(1, (race.bestLine(p, 30) - p.x) * 0.9)), brake: p.v > slow && (!wild || !!race.cop) }); t += DT; for (const e of race.events.splice(0)) log.push(e.type); if (log.includes('lost')) break; } return log; };
for (const [i, bike] of BIKES.entries()) for (const [slow, wild] of [[0, true], [4, true], [9, true], [12, false], [bike.top * 0.5, false]]) {
  const E = new Endless(bike, 40 + i), l = E.leg, race = new Race(new Track(l.route), bike, l.seed, E.options), log = hold(race, slow, wild), say = `${bike.name} at ${slow} m/s`;
  assert.equal(race.over, 'police', `${say}: caught`); assert.ok(!log.includes('shaken') && race.coins >= 0, `${say}: and nothing paid for it`); if (!wild) assert.ok(log.includes('slow') && log.indexOf('slow') < log.indexOf('chase'), `${say}: warned first`);
}
/* In an ordinary race the police ride past someone who stops. That is no escape either. */
for (let i = 1; i < 7; i++) { const race = new Race(new Track(ROUTES[3]), BIKES[3], i), log = hold(race, 0, true); assert.ok(log.includes('chase') && !log.includes('shaken') && !race.tally.shaken, 'standing still is not shaking them off'); }
assert.ok(CHASE.most === 2, 'ordinary races keep their rule');

/* ---------- marks: an Endless Ride sent to a friend ---------- */
const mark = { roads: ROUTES.length, bike: 'toofan', seed: 4294967295, m: 12345.6, name: 'रोहित 🏍️ #1' }, code = packMark(mark), m = readMark(code, BIKES);
assert.match(code, /^[0-9A-Za-z.]*[0-9A-Za-z]$/); assert.equal(m.m, 12340); assert.equal(km(m.m), '12.34'); assert.equal(m.seed, mark.seed); assert.equal(m.bike.id, 'toofan'); assert.equal(m.roads, ROUTES.length); assert.ok(m.name.startsWith('रोहित')); assert.equal(readMark(packMark({ ...mark, name: '' }), BIKES).name, 'A friend');
for (const bad of ['', 'x', undefined, null, {}, code + '.x', code.replace(/^1/, '2'), code.replace('toofan', 'jet'), packMark({ ...mark, m: 0 }), packMark({ ...mark, m: 1e9 }), packMark({ ...mark, roads: 99 }), packMark({ ...mark, roads: 0 }), code.replace(/\.[^.]+$/, '.zz'), code.split('.').slice(0, 5).join('.')]) assert.equal(readMark(bad, BIKES), null, `refuses ${String(bad).slice(0, 30)}`);
assert.equal(tens(5009.9), 500); { const e = new Endless(m.bike, m.seed, m), old = new Endless(BIKES[0], 9, { ...m, roads: 12 }); assert.equal(e.roads, ROUTES.length); assert.equal(old.roads, 12); }

/* ---------- paints ---------- */
const extra = PAINTS.filter(p => p.need); assert.equal(PAINTS.length - extra.length, 6); for (const p of extra) { const [k, n] = p.need; assert.ok(needPaint(p).length < 30); assert.ok(!wonPaint(p, {}) && !wonPaint(p, { [k]: n - 1 }) && wonPaint(p, { [k]: n })); assert.ok(k !== 'stars' || n <= STARS); } assert.ok(wonPaint(PAINTS[0], {}));
console.log(`modes: stars, daily race, Endless Ride and paints hold together (test rides: ${crashed} crashes, ${caught} caught by police, ${legs} road changes, furthest ${km(far)} km)`);
