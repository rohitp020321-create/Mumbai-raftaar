/* Reasons to ride again: three stars on every road, a new race every day, and paints to win.
   Pure: no DOM and no clock of its own, so the tests can run it. */
import { ROUTES, BIKES, CAR_EVENTS } from './data.js';
import { rng } from './sim.js';

/* Every road once, shuffled. The k-th shuffle of a seed never opens with the road the one before it closed on. */
const shuffle = (n, seed, k) => { const r = rng(Math.imul(k + 1, 7919) + seed), a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function deck(n, seed, k) { const a = shuffle(n, seed, k), last = k > 0 ? deck(n, seed, k - 1)[n - 1] : -1; if (n > 1 && a[0] === last) [a[0], a[1]] = [a[1], a[0]]; return a; }

/* ---------- stars ---------- */
export const WIN = 1, FAST = 2, DARE = 4;
/* say: what to do. tag: the same, short enough to sit under a star, and to follow "12 of" during a race. now: how far along the rider is.
   never: something to avoid, all the way, and still reach the top 3, or you could simply crawl. did: how that went, in words. */
export const DARES = {
  near: { say: n => `Make ${n} close passes`, tag: n => `${n} close passes`, now: r => r.nears },
  combo: { say: n => `Make ${n} close passes in a row`, tag: n => `${n} close in a row`, now: r => r.tally.combo },
  big: { say: n => `Squeeze past ${n} lorries or buses`, tag: n => `${n} lorries or buses`, now: r => r.tally.big },
  vada: { say: n => `Eat ${n} vada pav`, tag: n => `${n} vada pav`, now: r => r.tally.vada },
  coins: { say: n => `Collect ${n} coins`, tag: n => `${n} coins`, now: r => r.tally.coins },
  shaken: { say: n => `Shake off the police ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}`, tag: n => `${n} police escape${n === 1 ? '' : 's'}`, now: r => r.tally.shaken },
  dodge: { say: n => `Get through ${n} road blocks`, tag: n => `${n} road blocks`, now: r => r.dodged },
  drift: { say: n => `Score ${n} drift points`, tag: n => `${n} drift points`, now: r => r.slide.score + Math.round(r.slide.pts) },
  top: { say: n => `Reach ${n} km/h`, tag: n => `${n} km/h`, now: r => Math.floor(r.tally.top * 3.6) },
  crash: { say: () => 'Top 3 without a crash', tag: () => 'Top 3, no crash', now: r => r.crashes, never: true, did: n => (n ? `You: ${n} crash${n === 1 ? '' : 'es'}` : 'No crash') },
  holes: { say: () => 'Top 3 without hitting a pothole', tag: () => 'Top 3, no potholes', now: r => r.tally.holes, never: true, did: n => (n ? `You: ${n} pothole${n === 1 ? '' : 's'}` : 'No potholes') },
  wall: { say: () => 'Top 3 without touching the edge', tag: () => 'Top 3, off the edge', now: r => r.tally.wall, never: true, did: n => (n ? 'You touched it' : 'Never touched it') },
};
export const dareOf = route => { const [kind, n = 1] = route.star.dare, d = DARES[kind]; return { kind, n, say: d.say(n), tag: d.tag(n), now: d.now, never: !!d.never, did: d.did || (k => `You: ${k}`), done: (r, place) => (d.never ? d.now(r) === 0 && place <= 3 : d.now(r) >= n) }; };
/* Times are compared as shown, to a tenth. */
export const fastEnough = (route, time) => Math.round(time * 10) < route.star.time * 10;
/* The stars a finished race has earned. */
export const earned = (route, race, place, time) => (place === 1 ? WIN : 0) | (fastEnough(route, time) ? FAST : 0) | (dareOf(route).done(race, place) ? DARE : 0);
/* What an older record already proves. */
export const fromBest = (route, best) => (best ? (best.place === 1 ? WIN : 0) | (fastEnough(route, best.time) ? FAST : 0) : 0);
export const count = bits => (bits & 1) + (bits >> 1 & 1) + (bits >> 2 & 1);
export const total = all => ROUTES.reduce((n, r) => n + count(all[r.id] | 0), 0);
export const STARS = ROUTES.length * 3, STAR_PAY = 500;
export const carTotal = all => CAR_EVENTS.reduce((n, e) => n + count(all[e.key] | 0), 0), CAR_STARS_ALL = CAR_EVENTS.length * 3;

/* ---------- daily race ---------- */
/* Days are counted in Indian time, so a whole group gets the same race and it changes at midnight there. */
export const today = now => Math.floor((now + 19800000) / 86400000);
const FIRST_DAY = 20819; /* 1 January 2027 */
/* Every road comes up once before any comes up twice, on a bike that can keep up there. */
export function daily(day) {
  const n = ROUTES.length, since = Math.max(0, day - FIRST_DAY), k = Math.floor(since / n), route = ROUTES[deck(n, 11, k)[since % n]], r = rng(Math.imul(day, 2654435761)), fit = BIKES.filter(b => b.top >= route.pace);
  return { day, route, bike: fit[(r() * fit.length) | 0] || BIKES[BIKES.length - 1], seed: (r() * 4294967296) >>> 0 };
}
export const dayName = (day, opts = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(day * 86400000).toLocaleDateString('en-IN', { ...opts, timeZone: 'UTC' });
/* A streak is days in a row with a finish. It pays once a day, more each day up to a week. */
export const bonus = streak => 500 * Math.max(1, Math.min(7, streak));
export const streakOn = (d, day) => (d && (d.day === day || d.day === day - 1) ? d.streak : 0);
export function finishDaily(was, day, { time, place, run }) {
  const same = was?.day === day, streak = same ? was.streak : streakOn(was, day) + 1, better = !same || time < was.time;
  return { state: { day, streak, long: Math.max(was?.long | 0, streak), tries: (same ? was.tries : 0) + 1, time: better ? time : was.time, place: same ? Math.min(was.place, place) : place, run: better ? run : was.run }, paid: same ? 0 : bonus(streak), better: same && better };
}

/* ---------- paints to win ---------- */
/* have: { stars, streak, endless }, the best you have done of each */
export const wonPaint = (p, have) => !p.need || (have[p.need[0]] || 0) >= p.need[1];
export const needPaint = p => ({ stars: n => `${n} stars`, streak: n => `${n} daily races in a row`, endless: n => `${n / 1000} km in Endless Ride` })[p.need[0]](p.need[1]);
