/* Runs whole races with a bot rider and checks the rules hold together.
   node test/balance.mjs            all routes, side by side (under a minute)
   node test/balance.mjs marine     one route */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ROUTES, BIKES } from '../src/data.js';
import { Track } from '../src/track.js';
import { Race, rng } from '../src/sim.js';

const DT = 1 / 60;

/* 'sharp' reads traffic like a rival. 'casual' reacts late, wanders in the lane,
   brakes when it panics and wastes boost: closer to a person on a phone. */
export function runRace(route, bike, seed, rider = 'sharp') {
  const race = new Race(new Track(route), bike, seed), r = rng(seed * 7 + 1), casual = rider === 'casual';
  let wait = 0, tx = 0, t = 0, close = 0, frames = 0, wander = 0, boost = false;
  const queue = [];
  while (race.phase !== 'finish' && t < 400) {
    const p = race.player;
    if ((wait -= DT) <= 0) {
      wait = casual ? 0.3 + r() * 0.35 : 0.16;
      wander = casual ? (r() - 0.5) * 1.3 : 0;
      queue.push([t + (casual ? 0.22 : 0), race.bestLine(p, Math.max(16, p.v * (casual ? 1.15 : 1.8))) + wander]);
      boost = casual ? p.boost > 0.12 && r() < 0.5 : p.boost > 0.35 || (boost && p.boost > 0.02);
    }
    while (queue.length && queue[0][0] <= t) tx = queue.shift()[1];
    const ahead = casual && race.traffic.some(q => q.s > p.s && q.s - p.s < q.l / 2 + 1 + (p.v - q.v) * 0.45 && Math.abs(q.x - p.x) < 1.1);
    race.step(DT, { steer: Math.max(-1, Math.min(1, (tx - p.x) * (casual ? 0.65 : 0.9))), boost: boost && !ahead, brake: ahead });
    t += DT;
    race.events.length = 0;
    if (race.phase === 'race') { frames++; if (race.rivals.some(q => Math.abs(q.s - p.s) < 60)) close++; }
    assert.ok(Number.isFinite(p.x + p.v + p.s), 'player state is finite');
    assert.ok(Math.abs(p.x) <= race.edge + 0.2, 'player stays on the road');
    for (const q of race.rivals) assert.ok(Number.isFinite(q.s) && Math.abs(q.x) <= race.edge + 0.3, 'rival stays on the road');
  }
  assert.equal(race.phase, 'finish', `${route.id} finishes`);
  const res = race.results();
  assert.equal(res.rows.length, 6);
  return { ...res, close: close / frames };
}

const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
const only = process.argv[2], top3 = {};
/* The bike you can afford by each route. Fairness is judged on this one, so it gets more races: 8 is mostly luck. */
const need = { marine: 'chai', palm: 'chai', sobo: 'tapori', sealink: 'tapori', ghodbunder: 'sahyadri', weh: 'sahyadri', bandra: 'sahyadri', coastal: 'toofan', nh48: 'toofan', konkan: 'toofan', ghat: 'toofan', atal: 'toofan', samruddhi: 'toofan' };
if (!only) {
  const all = await Promise.all(ROUTES.map(r => new Promise(ok => execFile(process.execPath, [fileURLToPath(import.meta.url), r.id], (bad, out, err) => ok({ bad, text: out + err })))));
  for (const r of all) process.stdout.write(r.text);
  console.log('each cell, one per bike: average place, time, crashes, share of the race with a rival within 60 m');
  process.exit(all.some(r => r.bad) ? 1 : 0);
}
for (const route of ROUTES.filter(r => r.id === only)) for (const rider of ['sharp', 'casual']) {
  const cells = BIKES.map(b => {
    const r = Array.from({ length: rider === 'casual' && need[route.id] === b.id ? 24 : 8 }, (_, i) => runRace(route, b, 100 + i, rider));
    if (rider === 'casual') (top3[route.id] ||= {})[b.id] = r.filter(x => x.place <= 3).length / r.length;
    assert.ok(avg(r.map(x => x.time)) * 1.6 > Math.max(...r.map(x => x.time)), `nobody gets stuck on ${route.id}`);
    return `${avg(r.map(x => x.place)).toFixed(1)} ${avg(r.map(x => x.time)).toFixed(0)}s ${avg(r.map(x => x.crashes)).toFixed(1)}x ${(avg(r.map(x => x.close)) * 100).toFixed(0).padStart(3)}%`;
  });
  console.log(`${route.id} ${rider}`.padEnd(18), cells.join('  |  '), rider === 'casual' ? `  top 3 on the ${need[route.id]}: ${Math.round(top3[route.id][need[route.id]] * 100)}%` : '');
}
/* Every route must be winnable with a bike you can afford by then, and the last ones must ask for an upgrade. */
for (const [id, by] of Object.entries(top3)) assert.ok(by[need[id]] >= 0.35, `a casual rider can reach the top 3 on ${id} with the ${need[id]} (${by[need[id]]})`);
