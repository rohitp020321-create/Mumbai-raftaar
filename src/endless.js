/* Endless Ride: one life, and the road changes every 1.5 km. Traffic thickens as you go (room() in sim.js).
   The seed decides the roads and the traffic, so a friend who opens your link gets the same ride.
   Pure: no DOM, so the tests can ride it. */
import { ROUTES, routeLength } from './data.js';
import { rng } from './sim.js';
import { deck } from './modes.js';
import { cleanName, hex, unhex } from './ghost.js';

export const LEG = 1500, PER_KM = 250;

/* The i-th stretch: which road and which part of it. roads: how many the game had when the ride was first taken, so old links keep their roads. */
export function stretch(seed, i, roads = ROUTES.length) {
  const route = ROUTES[deck(roads, seed, Math.floor(i / roads))[i % roads]], r = rng(seed + Math.imul(i + 1, 104729)), from = Math.floor(r() * (routeLength(route) - LEG - 150) / 10) * 10;
  return { route, from, to: from + LEG, seed: (r() * 4294967296) >>> 0 };
}

export class Endless {
  /* mark: a friend's ride to beat, from readMark */
  constructor(bike, seed, mark = null) { Object.assign(this, { bike, seed: seed >>> 0, mark, roads: mark?.roads || ROUTES.length, i: 0, at: 0, time: 0, coins: 0, cops: 0, nears: 0, done: [], carry: {} }); }
  get leg() { return stretch(this.seed, this.i, this.roads); }
  /* For the next Race: carry on with the speed, boost and heat you had. */
  get options() { const { from, to } = this.leg; return { rivals: [], from, to, endless: { at: this.at, ...this.carry } }; }
  /* Add up a stretch once it is over, one way or the other. */
  bank(race) {
    const p = race.player, m = race.ridden - this.at; this.done.push({ route: race.route, m }); this.at += m; this.time += p.doneAt || race.time; this.coins += race.coins - race.cops; this.cops += race.cops; this.nears += race.nears;
    this.i++; this.carry = { x: p.x, v: Math.max(25, p.v), boost: p.boost, heat: Math.max(0, race.heat) };
  }
  get pay() { return Math.round(this.at / 1000 * PER_KM / 10) * 10; }
}

/* Distances are kept and compared as shown, in steps of 10 m. */
export const tens = m => Math.floor(m / 10), km = m => (tens(m) / 100).toFixed(2);

/* 1.roads.bike.seed.distance.name  The leading 1 is the version: raise it when a change to the roads, traffic or bikes makes old marks unfair. */
export const packMark = d => ['1', d.roads.toString(36), d.bike, (d.seed >>> 0).toString(36), tens(d.m).toString(36), hex(cleanName(d.name)) || '0'].join('.');
export function readMark(code, bikes) {
  try {
    if (typeof code !== 'string' || code.length > 200) return null;
    const [v, n, bike, seed, dist, name, more] = code.split('.'); if (v !== '1' || more !== undefined || !/^(0|([0-9a-f]{2})+)$/.test(name)) return null;
    const b = bikes.find(q => q.id === bike), whole = (t, most) => (/^[0-9a-z]{1,7}$/.test(t) && parseInt(t, 36) <= most ? parseInt(t, 36) : NaN), roads = whole(n, ROUTES.length), s = whole(seed, 4294967295), d = whole(dist, 99999);
    return b && roads > 0 && s >= 0 && d > 0 ? { code, bike: b, roads, seed: s, m: d * 10, name: cleanName(name === '0' ? '' : unhex(name)) || 'A friend' } : null;
  } catch { return null; }
}
