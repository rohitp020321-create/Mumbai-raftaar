/* Screens, progress and the main loop. */
import { ROUTES, BIKES, CARS, VEHICLES, CAR_EVENTS, TRACKS, PAINTS, routeLength } from './data.js';
import { View } from './view.js';
import { initInput, readInput, setTilt, tilting, releaseAll } from './input.js';
import * as audio from './audio.js';
import { Ghost, packRun, packDuel, readDuel, cleanName } from './ghost.js';
import { CHASE, RUN } from './sim.js';
import { WIN, FAST, DARE, STARS, STAR_PAY, dareOf, earned, fromBest, count, total, carTotal, CAR_STARS_ALL, today, daily, dayName, bonus, streakOn, finishDaily, wonPaint, needPaint } from './modes.js';
import { Endless, LEG, PER_KM, km, tens, packMark, readMark } from './endless.js';

/* The realistic look is a sample: add #real (or #real-day) to the address to see it. It keeps its own saved game, so nobody's progress is touched. */
const REAL = location.hash.match(/^#real(?:-(day|evening))?$/) || (document.documentElement.dataset.real ? ['', ''] : null);
const $ = id => document.getElementById(id), KEY = REAL ? 'mumbai-raftaar-sample' : 'mumbai-raftaar-v1', MODES = ['race', 'endless', 'daily'], CAR_MODES = REAL ? ['race', 'chase'] : ['race', 'chase', 'drift', 'laps', 'endless'];
const fresh = { vehicle: 'bike', cars: ['padmini'], car: 'padmini', cmode: 'race', cstars: {}, cbest: {}, cfar: 0, spot: {}, coins: 0, open: 1, bikes: ['chai'], bike: 'chai', paint: 0, best: {}, stars: {}, daily: null, far: 0, mode: 'race', sound: true, music: true, ghost: true, ghosts: {}, duel: '', mark: '', name: '', steer: 'pad', quality: 'auto', look: 'normal', route: 0, races: 0, ...(REAL && { vehicle: 'car', cars: ['padmini', 'bijli'], car: 'bijli' }) };
let save = { ...fresh }, grown = false; try { const was = JSON.parse(localStorage.getItem(KEY) || '{}'); grown = was.races > 0 && !was.cars; save = { ...fresh, ...was }; } catch { /* private mode: play without saving */ }
/* A damaged or hand-edited save must never stop the game from opening. */
const table = k => { if (!save[k] || typeof save[k] !== 'object') save[k] = {}; }; for (const k of ['best', 'stars', 'ghosts', 'cstars', 'cbest', 'spot']) table(k);
save.bikes = [...new Set(['chai', ...(Array.isArray(save.bikes) ? save.bikes : [])])].filter(id => BIKES.some(b => b.id === id)); if (!save.bikes.includes(save.bike)) save.bike = 'chai';
save.cars = [...new Set(['padmini', ...(Array.isArray(save.cars) ? save.cars : [])])].filter(id => CARS.some(b => b.id === id)); if (!save.cars.includes(save.car)) save.car = 'padmini';
if (save.vehicle !== 'car') save.vehicle = 'bike'; if (!CAR_MODES.includes(save.cmode)) save.cmode = 'race'; save.cfar = Math.max(0, Math.min(999990, tens(+save.cfar || 0) * 10)); for (const e of CAR_EVENTS) { save.cstars[e.key] &= 7; const b = save.cbest[e.key]; if (b && !(b.place > 0 && b.time > 0)) delete save.cbest[e.key]; }
save.coins = Math.max(0, Math.floor(+save.coins) || 0); save.races = Math.max(0, save.races | 0); save.name = cleanName(typeof save.name === 'string' ? save.name : ''); if (!MODES.includes(save.mode)) save.mode = 'race';
save.open = Math.max(1, Math.min(ROUTES.length, save.open | 0)); save.route = Math.max(0, Math.min(ROUTES.length - 1, save.route | 0)); save.far = Math.max(0, Math.min(999990, tens(+save.far || 0) * 10));
{ const d = save.daily; if (!(d && [d.day, d.streak, d.time, d.place].every(n => n > 0) && Number.isInteger(d.day))) save.daily = null; }
/* New roads open straight away for anyone who had already won everything before them, and wins from before there were stars count. */
while (save.open < ROUTES.length && save.best[ROUTES[save.open - 1].id]?.place <= 3) save.open++;
for (const r of ROUTES) save.stars[r.id] = (save.stars[r.id] & 7) | fromBest(r, save.best[r.id]);
const have = () => ({ stars: total(save.stars) + carTotal(save.cstars), streak: save.daily?.long | 0, endless: Math.max(save.far, save.cfar) }); if (!PAINTS[save.paint] || !wonPaint(PAINTS[save.paint], have())) save.paint = 0;
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } };

/* Bikes and cars keep separate garages, modes, stars, records and distances. The coins, paints and open roads are shared. */
const onCar = () => save.vehicle === 'car', owned = b => (b.car ? save.cars : save.bikes).includes(b.id), mine4 = () => bikeOf(onCar() ? save.car : save.bike), mode = () => (onCar() ? save.cmode : save.mode), farOf = car => (car ? save.cfar : save.far), setFar = (car, m) => { const k = car ? 'cfar' : 'far'; save[k] = Math.max(save[k], m); }, noun = b => (b.car ? 'car' : 'bike');
const starsOf = e => (e.car ? save.cstars : save.stars), bestOf = e => (e.car ? save.cbest : save.best);
/* What is being raced: { key, style, route, star, prize, car }. On a bike it is always a road from end to end. */
const eventOf = (route, car, style = '') => { const q = car ? CAR_EVENTS.find(e => e.route === route && e.style === style) : { key: route.id, style: '', route, star: route.star, prize: route.prize }; return { ...q, car }; };
const listOf = m => (m === 'drift' || m === 'laps' ? TRACKS.filter(r => r.style === m) : ROUTES), openOf = m => (listOf(m) === ROUTES || m === 'race' || m === 'chase' ? save.open : 99), spotOf = m => (m === 'drift' || m === 'laps' ? Math.max(0, Math.min(listOf(m).length - 1, save.spot[m] | 0)) : shown), styleOf = m => (m === 'race' ? '' : m);
const bikeOf = id => VEHICLES.find(b => b.id === id), mmss = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`, limit = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
const ord = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th'), num = n => n.toLocaleString('en-IN'), some = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`, text = (id, t) => { $(id).textContent = t; };
const seedNow = () => (Math.random() * 4294967296) >>> 0, todays = () => daily(today(Date.now()));
const ownGhost = (r, car = false) => { const g = save.ghosts[(car ? 'car:' : '') + r.id], b = g && bikeOf(g.bike), run = b && Ghost.read(g.run, g.t, routeLength(r)); return run ? { run, kind: b.kind, look: b.look, name: 'Your best' } : null; };

/* From friends, waiting on the home screen: a race to win and an Endless distance to beat. */
let waiting = readDuel(save.duel, ROUTES, VEHICLES, routeLength), mark = readMark(save.mark, VEHICLES), asked = null;
/* Under way: duel is a friend's race or today's race, trip an Endless Ride, neither means a race of your own.
   mine: the last ride, ready to send. replay: starts the same kind again. goal: the dare you have not done here yet. */
let race = null, event = null, duel = null, trip = null, mine = null, replay = null, goal = null, chased = null;
let view, screen = 'boot', paused = false, last = 0, shown = 0, passed = 0, hudT = 0, endT = 0, hornT = 0;

function show(name) {
  screen = name; document.body.dataset.screen = name;
  for (const s of document.querySelectorAll('[data-view]')) s.hidden = !s.dataset.view.split(' ').includes(name);
  layout();
}
/* Slide the 3D picture clear of the panel. */
function layout() {
  if (!view) return; const p = document.querySelector('.panel:not([hidden])'), tall = innerWidth < innerHeight; view.panel = { x: 0, y: 0 };
  if (p && ['home', 'garage'].includes(screen)) { const r = p.getBoundingClientRect(); view.panel = tall ? { x: 0, y: r.height / innerHeight / 2 - 0.04 } : { x: r.width / innerWidth / 2, y: 0 }; }
  view.resize();
}
let toastT; function toast(m, ms = 2600) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }

/* The phone's back button or edge swipe steps back one screen instead of dropping you out of a race. */
const deep = on => { try { if (!on) { if (history.state?.deep) history.back(); } else if (!history.state?.deep) history.pushState({ deep: 1 }, ''); } catch { /* framed page */ } };
addEventListener('popstate', () => {
  if (!$('send').hidden) { $('send').hidden = true; if (screen !== 'home') deep(true); } else if (!$('duel').hidden) $('duel').hidden = true; else if (!$('settings').hidden) $('s-done').click(); else if (screen === 'race' && paused) { $('quit').click(); if (screen === 'end') deep(true); }
  else if (screen === 'race') { pause(true); deep(true); } else if (screen === 'garage' || screen === 'end') home();
});
/* Tilt riders hardly touch the screen, so keep it from dimming mid-race. */
let lock = null;
async function awake(on) { if (window.top !== window) return; try { if (on && (!lock || lock.released)) lock = (await navigator.wakeLock?.request('screen')) ?? null; else if (!on && lock) { const l = lock; lock = null; await l.release(); } } catch { /* not supported, or battery saver */ } }

/* ---------- home: three ways to ride ---------- */
let loadT;
function card(r, big = '') { $('loadbig').textContent = big || 'मुंबई'; $('loadbig').lang = big ? 'en' : 'mr'; text('loadname', r.name); $('load').classList.add('on'); }
function loadWorld(r, then, big) { clearTimeout(loadT); if (view.track?.route === r) { $('load').classList.remove('on'); then?.(); return; } card(r, big); loadT = setTimeout(() => { view.loadRoute(r); $('load').classList.remove('on'); last = 0; then?.(); }, 120); }
/* The road behind the panel. Endless Ride keeps whichever is there. */
const pictured = () => (mode() === 'daily' ? todays().route : mode() === 'endless' && ROUTES.includes(view.track?.route) ? view.track.route : listOf(mode())[mode() === 'endless' ? 0 : spotOf(mode())]);
/* Flicking through roads should not load every one on the way. */
function soon() { const r = pictured(); clearTimeout(loadT); if (view.track?.route === r) $('load').classList.remove('on'); else { card(r); loadT = setTimeout(() => loadWorld(r), 260); } }
function home() {
  race = duel = trip = null; paused = false; awake(false); deep(false); audio.stopEngine(); view.home('home'); view.setBike(mine4(), PAINTS[save.paint]); drawHome(); show('home'); loadWorld(pictured());
}
function setMode(m) { if (m === mode()) return; save[onCar() ? 'cmode' : 'mode'] = m; store(); drawHome(); layout(); soon(); }
function setVehicle(v) { if (v === save.vehicle) return; save.vehicle = v; store(); $('toast').classList.remove('on'); view.setBike(mine4(), PAINTS[save.paint]); drawHome(); layout(); soon(); }
function turnRoute(d) { const m = mode(), n = listOf(m).length; if (REAL || m === 'daily' || m === 'endless') return; if (n === ROUTES.length) shown = (shown + d + n) % n; else { save.spot[m] = (spotOf(m) + d + n) % n; store(); } audio.fx('tap'); drawHome(); layout(); soon(); }

const STAR = $('stars').previousElementSibling.outerHTML;
/* What each star on a road takes. under: a line below each. add: the ones just won. */
function starBox(id, e, under, add = 0) {
  const bits = starsOf(e)[e.key]; $(id).innerHTML = [[WIN, e.style === 'chase' ? 'Escape' : 'Win'], [FAST, `Under ${limit(e.star.time)}`], [DARE, dareOf(e).tag]].map(([b, t], i) => `<li class="${bits & b ? 'on' : ''}${add & b ? ' new' : ''}" aria-label="${t}, ${bits & b ? 'won' : 'not won yet'}">${STAR}<b>${t}</b>${under[i] ? `<span>${under[i]}</span>` : ''}</li>`).join('');
}
function drawHome() {
  const m = mode(), car = onCar(), T = todays(), list = listOf(m), at = spotOf(m), one = m !== 'daily' && m !== 'endless', theirs = waiting && !!waiting.bike.car === car ? waiting : null, far = mark && !!mark.bike.car === car ? mark : null, did = save.daily?.day === T.day ? save.daily : null, r = m === 'daily' ? T.route : list[at] || ROUTES[shown], e = eventOf(r, car, one ? styleOf(m) : ''), locked = one && at >= openOf(m), was = bestOf(e)[e.key], dots = { race: theirs, endless: far || !farOf(car), daily: !did, chase: !Object.keys(save.cbest).some(k => k.startsWith('chase:')), drift: !listOf('drift').some(q => save.cbest[q.id]), laps: !listOf('laps').some(q => save.cbest[q.id]) };
  $('home').dataset.mode = m; $('home').classList.toggle('car', car); for (const b of $('kind').children) b.setAttribute('aria-pressed', String(b.dataset.kind === save.vehicle)); for (const b of $('modes').children) { b.hidden = !(car ? CAR_MODES : MODES).includes(b.dataset.mode); b.setAttribute('aria-pressed', String(b.dataset.mode === m)); b.classList.toggle('dot', !!dots[b.dataset.mode]); }
  text('coins', num(save.coins)); text('coins2', num(save.coins)); text('stars', car ? `${carTotal(save.cstars)}/${CAR_STARS_ALL}` : `${total(save.stars)}/${STARS}`);
  $('r-stars').hidden = !one || locked; $('ride').disabled = locked; text('ride', locked ? 'Locked' : car ? 'Drive' : 'Ride');
  let head, facts, best = '', dare = '';
  if (one) {
    head = [`${m === 'laps' ? 'Circuit' : m === 'drift' ? 'Drift road' : 'Route'} ${at + 1} of ${list.length}<span class="soft">, ${r.area}</span>`, r.local, r.name, r.loop ? `${r.from} ${r.to}` : m === 'chase' ? `Get away from the police, ${(Math.min(RUN.long, routeLength(r)) / 1000).toFixed(1)} km` : `${r.from} to ${r.to}, ${(routeLength(r) / 1000).toFixed(1)} km`]; facts = [m === 'chase' ? `~${RUN.hp} hits and you are caught` : `~${{ evening: 'Sunset, lights on', day: 'Bright afternoon' }[view.showing] || r.mood}`, `₹${num(e.prize)} to ${m === 'chase' ? 'escape' : 'win'}`];
    if (locked) best = `Finish in the top 3 on ${ROUTES[shown - 1].name} to open this route`; else starBox('r-stars', e, was ? [m === 'chase' ? 'Escaped' : `Best: ${ord(was.place)}`, `Best: ${mmss(was.time)}`] : []);
    if (m === 'race' && theirs) dare = `Beat ${theirs.name}'s ${mmss(theirs.time)}`;
  } else if (m === 'endless') {
    head = ['One crash and it is over', 'थांबायचं नाही', car ? 'Endless Drive' : 'Endless Ride', `A new road every ${LEG / 1000} km, and the traffic keeps getting thicker`]; facts = [`₹${PER_KM} a kilometre`];
    best = farOf(car) ? `Your best: ${km(farOf(car))} km` : 'How far can you go?'; if (far) dare = `Beat ${far.name}'s ${km(far.m)} km`;
  } else {
    const on = streakOn(save.daily, T.day), left = Math.ceil(((T.day + 1) * 86400000 - 19800000 - Date.now()) / 60000);
    head = [dayName(T.day), 'आजची शर्यत', r.name, `Everyone gets the ${T.bike.name} and the same traffic today`]; facts = did ? [`Streak: ${some(on, 'day')}`, `~New race in ${left > 59 ? `${Math.floor(left / 60)} h ` : ''}${left % 60} min`] : [...(on ? [`Streak: ${some(on, 'day')}`] : []), `₹${num(bonus(on + 1))} bonus for finishing`];
    best = did ? `Your best today: ${ord(did.place)} in ${mmss(did.time)}` : on ? `Finish it to make it ${on + 1} days in a row` : 'Finish it to start a streak'; if (did) dare = 'Challenge a friend';
  }
  ['r-count', 'r-local', 'r-name', 'r-line'].forEach((id, i) => { $(id).innerHTML = head[i]; }); $('r-facts').innerHTML = facts.map(f => (f[0] === '~' ? `<li class="soft">${f.slice(1)}</li>` : `<li>${f}</li>`)).join('');
  text('r-best', best); $('r-best').hidden = !best; text('duel-open', dare); $('duel-open').hidden = !dare; $('home').classList.toggle('dared', !!dare);
}

/* ---------- challenges ---------- */
function ask(d) {
  asked = d; const far = d === mark; text('d-who', `${d.name} challenges you`); text('d-what', far ? `Endless Ride: ${km(d.m)} km on the ${d.bike.name}` : `${d.route.name} in ${mmss(d.time)} on the ${d.bike.name}`);
  text('d-how', far ? `Same ${noun(d.bike)}, same roads, same traffic. Go further before you crash.` : `Same ${noun(d.bike)}, same traffic. Chase their ghost and beat the time.`); deep(true); $('duel').hidden = false; $('d-go').focus();
}
/* A challenge arrives in the part of the link after the #, which never leaves the phone. */
function takeLink() {
  const c = /^#([ce])=(.+)$/.exec(location.hash); if (!c) return null; try { history.replaceState(null, '', location.pathname + location.search); } catch { /* framed page */ }
  const far = c[1] === 'e', d = far ? readMark(c[2], VEHICLES) : readDuel(c[2], ROUTES, VEHICLES, routeLength); if (!d) { toast('That challenge link is incomplete. Ask your friend to send it again.'); return null; }
  if (far) { mark = d; save.mark = d.code; } else { waiting = d; save.duel = d.code; } save.vehicle = d.bike.car ? 'car' : 'bike'; save[d.bike.car ? 'cmode' : 'mode'] = far ? 'endless' : 'race'; store(); return d;
}
function accept() { $('duel').hidden = true; if (asked === mark) setOut(mark); else ride(waiting); }
function drop(d) { if (d === mark) { mark = null; save.mark = ''; } else { waiting = null; save.duel = ''; } store(); }
const site = () => (window.top === window && location.protocol === 'https:' ? location.origin + location.pathname.replace(/index\.html$/, '') : document.querySelector('meta[property="og:url"]').content);
function askSend() {
  if (!mine) return; text('f-what', mine.m ? `${km(mine.m)} km in Endless Ride. They get the same ${noun(bikeOf(mine.bike))}, the same roads and the same traffic.` : `${mine.r.name} in ${mmss(mine.time)}. They get the same ${noun(bikeOf(mine.bike))}, the same traffic and your ghost to chase.`);
  $('f-name').value = save.name; $('send').hidden = false; if (screen === 'home') deep(true); if (!save.name) $('f-name').focus(); else $('f-send').focus();
}
async function send() {
  save.name = cleanName($('f-name').value); store(); const url = `${site()}#${mine.m ? `e=${packMark({ ...mine, name: save.name })}` : `c=${packDuel({ ...mine, name: save.name })}`}`;
  const say = mine.m ? `I ${bikeOf(mine.bike).car ? 'drove' : 'rode'} ${km(mine.m)} km in Endless Ride on Mumbai Raftaar! Same ${noun(bikeOf(mine.bike))}, same roads: can you go further?` : mine.day ? `Today's race on Mumbai Raftaar, ${dayName(mine.day, { day: 'numeric', month: 'long' })}: I did ${mine.r.name} in ${mmss(mine.time)}. Beat that!` : `Beat my ${mmss(mine.time)} on ${mine.r.name} in Mumbai Raftaar! Same ${noun(bikeOf(mine.bike))}, same traffic.`, done = () => { $('send').hidden = true; if (screen === 'home') deep(false); };
  try { if (navigator.share) { await navigator.share({ text: say, url }); done(); return; } } catch (e) { if (e.name === 'AbortError') return; }
  let ok = false; try { await navigator.clipboard.writeText(`${say} ${url}`); ok = true; } catch { const t = $('f-name'), was = t.value; t.removeAttribute('maxlength'); t.value = `${say} ${url}`; t.select(); try { ok = document.execCommand('copy'); } catch { /* not allowed */ } t.value = was; t.maxLength = 12; }
  if (ok) done(); toast(ok ? 'Challenge copied. Paste it in a chat.' : 'Could not copy the link here. Open the game in Chrome or Safari and try again.');
}
/* The button under the facts: a friend's challenge, or your own time today to pass on. */
function dareTap() {
  if (mode() !== 'daily') { ask(mode() === 'race' ? waiting : mark); return; }
  const T = todays(), d = save.daily; if (d?.day !== T.day) { drawHome(); return; } mine = { r: T.route, route: T.route.id, bike: T.bike.id, seed: T.seed, time: d.time, run: d.run, day: T.day }; askSend();
}

/* ---------- garage ---------- */
let gi = 0; const shelf = () => (REAL ? CARS.filter(c => c.id === 'bijli') : onCar() ? CARS : BIKES);
function garage() { deep(true); $('toast').classList.remove('on'); gi = shelf().indexOf(mine4()); view.home('garage'); show('garage'); drawBike(); }
/* pi: the paint to look at. One you have not won yet can be looked at, not used. */
function drawBike(pi = save.paint) {
  const b = shelf()[gi], own = owned(b), on = mine4() === b, top = onCar() ? CARS.at(-1) : BIKES.at(-1), got = have(), p = PAINTS[pi]; view.setBike(b, p);
  text('b-count', `${b.car ? 'Car' : 'Bike'} ${gi + 1} of ${shelf().length}`); text('b-name', b.name); text('b-blurb', b.blurb);
  const bars = [['Top speed', b.top / top.top, `${Math.round(b.top * 3.6)} km/h`], ['Pick-up', b.acc / top.acc, ''], ['Handling', b.grip / top.grip, '']];
  $('b-stats').innerHTML = bars.map(([n, v, t]) => `<li><span>${n}</span><i><b style="width:${Math.round(v * 100)}%"></b></i><em>${t || Math.round(v * 10) + '/10'}</em></li>`).join('');
  $('b-paint').innerHTML = PAINTS.map((q, i) => `<button style="--c:${q.c || q};--d:${q.accent || q}" ${wonPaint(q, got) ? '' : 'class="locked" '}data-i="${i}" aria-label="${q.name || `Paint ${i + 1}`}${wonPaint(q, got) ? '' : ', not won yet'}" aria-pressed="${i === pi}"></button>`).join('');
  text('b-hint', !p.need ? '' : wonPaint(p, got) ? p.name : `${p.name}: win ${needPaint(p)}. ${{ stars: `You have ${got.stars}`, streak: `Your best is ${got.streak}`, endless: `Your best is ${km(got.endless)} km` }[p.need[0]]}`);
  const a = $('b-act'); a.disabled = on || (!own && save.coins < b.price); a.textContent = on ? `Your ${noun(b)}` : own ? `Use this ${noun(b)}` : save.coins < b.price ? `₹${num(b.price - save.coins)} short of ₹${num(b.price)}` : `Buy for ₹${num(b.price)}`; text('coins2', num(save.coins)); layout();
}

/* ---------- riding ---------- */
let tipT;
function copOff() { $('cop').hidden = true; $('glow').classList.remove('on'); audio.sirenAt(0); }
/* What only works straight from a tap: sound, motion access and the full screen. */
function wake() {
  audio.unlock(); $('toast').classList.remove('on');
  /* iPhones ask for motion access again on every visit, and only answer to a tap like this one. */
  if (save.steer === 'tilt' && !tilting()) setTilt(true).then(ok => { if (ok) return; save.steer = 'pad'; store(); $('pad').classList.remove('off'); $('tip').textContent = ''; toast('Tilt is not available here. Using the thumb pad.'); });
  if (matchMedia('(pointer:coarse)').matches && !document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
}
/* On a borrowed bike or a road you have not opened yet, you keep the coins but not the prize, the record, the stars or the unlock. */
const counts = (route, d) => !d || (ROUTES.indexOf(route) < save.open && owned(d.bike));
function ride(d = null) {
  const m = mode(), at = spotOf(m); if (!d && at >= openOf(m)) return; wake(); const route = d ? d.route : listOf(m)[at], e = eventOf(route, d ? !!d.bike.car : onCar(), d ? '' : styleOf(m)); if (!d && listOf(m) === ROUTES) { save.route = shown; store(); } duel = d; trip = null; replay = d?.day ? rideToday : () => ride(d);
  loadWorld(route, () => {
    const b = d ? d.bike : mine4(), need = counts(route, d) ? 7 & ~starsOf(e)[e.key] : 0; event = e; chased = d ? d.ghost && { run: d.ghost, kind: d.bike.kind, look: d.bike.look, name: d.name } : save.ghost && !e.style ? ownGhost(route, e.car) : null;
    goal = need & DARE ? dareOf(e) : null; text('aim', need & FAST ? ` / ${limit(e.star.time)}` : ''); enter(b, d ? d.seed : seedNow(), { ghost: chased, police: e.style ? e.style === 'chase' : !!d || save.races > 0, style: e.style });
  });
}
function rideToday() { const T = todays(), d = save.daily; ride({ ...T, name: 'Your best', ghost: save.ghost && d?.day === T.day ? Ghost.read(d.run, d.time, routeLength(T.route)) : null }); }

/* Endless Ride. from: a friend's ride to beat, on the same bike, roads and traffic. */
function setOut(from = null) {
  wake(); duel = chased = goal = null; text('aim', ''); replay = () => setOut(from); trip = new Endless(from ? from.bike : mine4(), from ? from.seed : seedNow(), from); trip.best = farOf(trip.bike.car);
  trip.beat = [...(from ? [{ m: from.m, name: from.name, say: `Past ${from.name}!` }] : []), ...(trip.best ? [{ m: trip.best, name: 'Your best', say: 'New best!' }] : [])].sort((a, b) => a.m - b.m); stretchOut();
}
function stretchOut() {
  const E = trip, l = E.leg; race = null;
  loadWorld(l.route, () => { if (trip === E) enter(E.bike, l.seed, { ...E.options, flags: E.beat.filter(q => q.m >= E.at && q.m < E.at + LEG).map(q => ({ s: l.from + q.m + 10 - E.at, name: `${q.name}: ${km(q.m)} km` })) }); }, E.i ? `${(E.at / 1000).toFixed(1)} km` : '');
}
function enter(b, seed, opts) {
  const on = trip?.i > 0; if (!on) releaseAll(); /* between roads, a thumb still on the screen keeps steering */ deep(true); awake(true); clearTimeout(tipT); mine = null; if (view.bikeSpec[0] !== b || view.bikeSpec[1] !== PAINTS[save.paint]) view.setBike(b, PAINTS[save.paint]);
  race = view.startRace(b, seed, opts); passed = race.from ? view.track.route.places.filter(q => q[0] - 30 < race.from).length : 0; paused = false; endT = hudT = 0; copOff(); if (!on) { audio.startEngine(b.look || b.kind); audio.startMusic(); }
  for (const id of ['gap', 'pops', 'lap', 'big']) text(id, ''); text('tag', chased ? chased.name : ''); $('goal').hidden = !goal; $('hud').classList.toggle('far', !!trip); text('of', trip ? 'km' : race.style === 'chase' ? 'lives' : `of ${race.rivals.length + 1}`); text('brake', race.how.slide ? 'Drift' : 'Brake'); $('hud').classList.toggle('styled', !!race.style); lapNo = 1; laps = view.track.route.laps || 1; $('again2').hidden = !!trip; text('quit', trip ? 'End ride' : 'Quit race');
  $('dots').innerHTML = race.rivals.map(r => `<i style="--c:${r.paint}"></i>`).join('') + '<i class="me"></i>' + (chased || opts.flags?.length ? '<i class="gh"></i>' : '');
  const taught = race.style && !on && !save.spot[`told:${race.style}`]; if (taught) { save.spot[`told:${race.style}`] = 1; store(); }
  text('tip', taught ? { drift: `${DRIFT_KEY()} and steer into a bend to slide, score and fill Boost.`, laps: `${DRIFT_KEY()} to slide round the bends.`, chase: 'Go through the gaps. Lose the police to win back a life.' }[race.style] : on ? '' : save.races < 2 ? `${save.steer === 'tilt' ? 'Tilt to steer.' : matchMedia('(any-pointer:coarse)').matches ? 'Slide your left thumb to steer. Hold Boost to go faster.' : 'Arrow keys steer and brake, Space boosts.'} Squeeze past traffic to refill it.` : trip && !trip.best ? `One crash ends it. The road changes every ${LEG / 1000} km.` : goal && !starsOf(event)[event.key] ? `Dare: ${goal.say[0].toLowerCase() + goal.say.slice(1)}` : ''); $('pad').classList.toggle('off', save.steer === 'tilt'); show('race'); if (document.hidden) pause(true);
}
function pop(say, kind = '') { const e = document.createElement('p'); e.textContent = say; e.className = kind; $('pops').prepend(e); while ($('pops').children.length > 3) $('pops').lastChild.remove(); setTimeout(() => e.remove(), 1200); }
function big(say, ms = 800) { const b = $('big'); b.textContent = say; b.classList.toggle('long', String(say).length > 8); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); clearTimeout(big.t); big.t = setTimeout(() => (b.textContent = ''), ms); }
const buzz = ms => { if (save.sound) navigator.vibrate?.(ms); };
const NEAR = ['Close!', 'Ekdum close!', 'Bhaari!', 'Jhakaas!', 'Kadak!'];
const DRIFT_KEY = () => (matchMedia('(any-pointer:coarse)').matches ? 'Hold Drift' : 'Hold the down arrow');
let lapNo = 1, laps = 1;
const HIT = { police: 'Road block!', barricade: 'Barricade!', taxi: 'Kaali-peeli got you', auto: 'Auto got you', bus: 'Never fight a bus', ddbus: 'Never fight a double-decker', nmmt: 'Never fight a bus', tmt: 'Never fight a bus', truck: 'Horn OK Please!', tanker: 'Water tanker wins', st: 'Lal Pari got you', trailer: 'Container wins' };
const BY = { police: 'the police', barricade: 'a barricade', taxi: 'a kaali-peeli', auto: 'an auto', bus: 'a BEST bus', ddbus: 'a double-decker', nmmt: 'an NMMT bus', tmt: 'a TMT bus', truck: 'a truck', tanker: 'a water tanker', st: 'Lal Pari', trailer: 'a container lorry' };

function onEvents(list) {
  for (const e of list) {
    if (e.type === 'count') { big(e.n); audio.fx('count'); } else if (e.type === 'go') { big('Chalo!', 1000); audio.fx('go'); tipT = setTimeout(() => ($('tip').textContent = ''), 4500); }
    else if (e.type === 'coin') audio.fx('coin'); else if (e.type === 'vada') { audio.fx('vada'); pop('Vada pav! Boost up', 'y'); }
    else if (e.type === 'near') { audio.fx('near', ['bus', 'ddbus', 'truck', 'tanker', 'nmmt', 'tmt', 'st', 'trailer'].includes(e.kind)); pop(`${NEAR[Math.min(4, e.combo - 1)]} +₹${e.coins}`, 'y'); }
    else if (e.type === 'bump') { audio.fx('bump'); buzz(30); } else if (e.type === 'pothole') { audio.fx('pothole'); buzz(60); pop('Pothole!', 'r'); }
    else if (e.type === 'scrape') { const t = performance.now(); if (t - hornT > 90) { hornT = t; audio.fx('scrape'); } } else if (e.type === 'crash') { $('pops').textContent = ''; audio.fx('crash'); buzz([80, 40, 160]); big(HIT[e.why] || 'Crash!', trip ? 2200 : 1300); }
    else if (e.type === 'watched') pop('Police are watching', 'r'); else if (e.type === 'slow') pop('Too slow! Police are watching', 'r'); else if (e.type === 'rammed') { copOff(); audio.fx('crash'); buzz([80, 40, 80]); big('Rammed!', 1200); } else if (e.type === 'dodged') { audio.fx('vada'); pop(`Through the gap! +₹${e.coins}`, 'y'); } else if (e.type === 'drift') { audio.fx('coin'); pop(`${e.pts} drift points! +₹${e.coins}`, 'y'); } else if (e.type === 'spill') pop('Drift lost', 'r'); else if (e.type === 'lost') { copOff(); pop('Police gave up'); } else if (e.type === 'chase') { $('tip').textContent = ''; big('Police!', 1100); buzz([60, 60, 60]); }
    else if (e.type === 'challan') { copOff(); audio.fx('challan'); buzz([120, 60, 120]); big(e.fine ? `Challan! ₹${e.fine}` : 'Challan!', 1500); } else if (e.type === 'shaken') { copOff(); audio.fx('vada'); pop(`Police shaken off! +₹${e.coins}`, 'y'); }
    else if (e.type === 'finish') { copOff(); big(race.style === 'chase' ? 'Escaped!' : `${ord(e.place)}!`, 2200); audio.fx(e.place <= 3 ? 'win' : 'lose'); endT = 2.6; }
    else if (e.type === 'leg') { copOff(); big(`${(race.ridden / 1000).toFixed(1)} km!`, 1300); audio.fx('win'); endT = 1.1; }
    else if (e.type === 'over') { endT = 2.4; copOff(); if (e.why === 'police') { audio.fx('challan'); buzz([120, 60, 120]); big('Caught!', 2200); } }
  }
}
function drawGoal() {
  const n = goal.now(race), off = goal.never && n > 0, ok = !goal.never && n >= goal.n; text('goalt', off ? 'Dare missed' : ok || goal.never ? goal.tag : `${n} of ${goal.tag}`); $('goal').classList.toggle('off', off);
  if (ok && !$('goal').classList.contains('ok')) { big('Dare done!', 1200); audio.fx('win'); } $('goal').classList.toggle('ok', ok);
}
function hud(dt) {
  const p = race.player; if ((hudT -= dt) > 0) return; hudT = 0.05; const from = race.from, L = race.to - from, d = $('dots').children, along = (e, s) => { e.style.left = `${Math.max(0, Math.min(100, (s - from) / L * 100))}%`; }, last = race.rivals.length;
  text('kmh', Math.round(p.v * 3.6)); $('fuel').style.width = `${p.boost * 100}%`; $('boost').classList.toggle('empty', p.boost < 0.02); race.rivals.forEach((r, i) => along(d[i], r.s)); along(d[last], p.s);
  if (trip) {
    const m = race.ridden, next = trip.beat[0]; text('pos', km(m)); text('clock', mmss(trip.time + (p.doneAt || race.time))); text('cash', `₹${num(trip.coins + trip.cops + race.coins)}`); text('tag', view.tag ? view.tagName : ''); if (view.flags.length) along(d[last + 1], view.flags[0].s);
    if (next && tens(m) > tens(next.m)) { trip.beat.shift(); big(next.say, 1500); audio.fx('win'); } const left = next ? Math.max(0, next.m - m) : 0; text('gap', next ? `${next.name}: ${left < 1000 ? `${tens(left) * 10} m` : `${km(left)} km`} to go` : '');
  } else {
    const run = race.style === 'chase', sl = race.slide; text('pos', run ? race.hp : race.rank()); text('clock', mmss(race.time)); text('cash', `₹${num(race.coins)}`); $('aim').classList.toggle('off', race.time >= event.star.time); if (goal) drawGoal();
    if (run) { const g = race.gate, m = g ? g.s - p.s : 0; text('gap', g && m > 0 ? `Road block ${Math.ceil(m / 10) * 10} m, ${g.x - p.x < -1.2 ? 'go left' : g.x - p.x > 1.2 ? 'go right' : 'straight on'}` : ''); }
    if (race.how.slide) { const lap = Math.min(laps, Math.floor(Math.max(0, p.s) / view.track.len) + 1); if (laps > 1 && lap !== lapNo) { lapNo = lap; passed = 99; big(lap === laps ? 'Last lap!' : `Lap ${lap}`, 1200); } text('gap', sl.pts > 20 ? `Drift ${Math.round(sl.pts)}${sl.n > 1 ? ` x${sl.n}` : ''}` : laps > 1 ? `Lap ${lap} of ${laps}` : ''); }
    if (chased) { const t = race.time - chased.run.when(p.s); along(d[last + 1], chased.run.at(race.time).s); if (race.phase === 'race') text('gap', p.s > 30 ? `${chased.name} ${t > 0 ? '+' : '−'}${Math.abs(t).toFixed(1)} s` : ''); }
  }
  const c = race.cop; if (c && !c.done) { const g = Math.max(0, p.s - c.s), close = g < 12; $('cop').hidden = false; $('cop').classList.toggle('close', close); text('copgap', close ? 'Boost!' : `${Math.round(g)} m behind`); $('copleft').style.width = `${Math.max(0, c.left / CHASE.last * 100)}%`; $('glow').classList.add('on'); audio.sirenAt(Math.max(0.1, 1 - g / 70)); }
  const place = view.track.route.places[passed]; if (place && (view.track.loop ? p.s % view.track.len : p.s) > place[0] - 30 && !(view.track.loop && place[0] > view.track.len - 40)) { passed++; if (race.phase === 'race') { $('lap').innerHTML = ''; const a = document.createElement('b'), b = document.createElement('span'); a.textContent = place[1]; b.textContent = place[2]; $('lap').append(b, a); $('lap').classList.remove('on'); void $('lap').offsetWidth; $('lap').classList.add('on'); } }
}
function pause(on = true) { if (!race || race.phase === 'finish' || race.over || paused === on) return; paused = on; awake(!on); $('pause').hidden = !on; releaseAll(); audio.hush(on); last = 0; if (on) $('resume').focus(); }

/* ---------- the end of a ride ---------- */
const rows = list => list.map(([a, b, you, n], i) => `<li class="${you ? 'you' : ''}"><b>${n || i + 1}</b><span>${a}</span><em>${b}</em></li>`).join('');
const pays = (list, sum) => list.map(([a, b]) => `<li><span>${a}</span><em>${b < 0 ? '−' : ''}₹${num(Math.abs(b))}</em></li>`).join('') + `<li class="sum"><span>Total</span><em>₹${num(sum)}</em></li>`;
const close = n => `Coins and ${some(n, 'close pass', 'close passes')}`;
/* had: what you held before this ride, to spot a paint it won. */
function note(had, first = '') { const got = have(), p = PAINTS.find(q => !wonPaint(q, had) && wonPaint(q, got)), next = shelf().find(b => !owned(b)); text('e-note', [first, p && `New paint in the garage: ${p.name}`].filter(Boolean).join('. ') || (next && save.coins >= next.price ? `You can afford the ${next.name}` : '')); }
function verdict(say, won) { text('e-duel', say); $('e-duel').classList.toggle('won', !!won); }
function ended() { $('again').classList.toggle('go', $('e-next').hidden); $('dare').hidden = !!REAL || !mine; $('again').parentNode.classList.toggle('trio', !mine && !$('e-next').hidden); race = null; awake(false); audio.stopEngine(); audio.stopMusic(); view.home('home'); show('end'); }

function results() {
  const r = race.results(), route = view.track.route, e = event, i = ROUTES.indexOf(route), best = bestOf(e), was = best[e.key], d = duel, had = have(), own = counts(route, d), run4 = e.style === 'chase', lost = !!race.over, gk = (e.car ? 'car:' : '') + route.id; copOff(); r.prize = lost ? 0 : Math.round(r.prize * e.prize / route.prize / 10) * 10; r.total = r.prize + race.coins; if (lost) r.time = race.time; if (!own) { r.total -= r.prize; r.prize = 0; }
  const run = packRun(race.trail), t = Math.round(r.time * 100) / 100, T = todays(), day = d?.day || (d && d.route === T.route && d.bike === T.bike && d.seed === T.seed ? T.day : 0); mine = e.style ? null : { r: route, route: route.id, bike: race.bike.id, seed: race.seed, time: t, run, day };
  const opened = own && !lost && r.place <= 3 && i + 1 === save.open && save.open < ROUTES.length; if (opened) save.open++;
  const record = own && !lost && (!was || r.time < was.time), g = save.ghosts[gk]; if (own && !e.style && Ghost.read(run, t, view.track.len) && !(g && ownGhost(route, e.car) && g.t <= t)) save.ghosts[gk] = { t, bike: race.bike.id, run };
  if (own && !lost) best[e.key] = { place: Math.min(was?.place ?? 9, r.place), time: Math.min(was?.time ?? 1e9, r.time) };
  const add = own && !lost ? earned(e, race, r.place, r.time) & ~starsOf(e)[e.key] : 0, stars = count(add), fin = day ? finishDaily(save.daily, day, { time: t, place: r.place, run }) : null; starsOf(e)[e.key] |= add; if (fin) save.daily = fin.state;
  const extra = [...(stars ? [[some(stars, 'new star'), stars * STAR_PAY]] : []), ...(fin?.paid ? [[`Daily race, day ${fin.state.streak}`, fin.paid]] : [])]; r.total += extra.reduce((n, x) => n + x[1], 0); save.coins += r.total; save.races++;
  /* Compared as shown, to a tenth, so nobody loses by a gap they cannot see. */
  const off = d?.time ? Math.round(d.time * 10) - Math.round(r.time * 10) : 0, won = d?.time && off > 0; if (won && waiting?.code === d.code) drop(waiting); store();
  if (d?.day) verdict(fin.paid ? (fin.state.streak > 1 ? `${fin.state.streak} days in a row!` : 'Daily race done!') : fin.better ? 'Your best today!' : `Your best today: ${mmss(save.daily.time)}`, fin.paid || fin.better);
  else verdict(!d ? '' : won ? `You beat ${d.name} by ${(off / 10).toFixed(1)}\u00a0s!` : off ? `${d.name} wins by ${(-off / 10).toFixed(1)}\u00a0s` : `Dead heat with ${d.name}!`, won);
  text('dare', d && !d.day ? 'Send your time back' : 'Challenge a friend'); text('again', 'Race again'); text('e-place', run4 ? (!lost ? 'Escaped' : race.over === 'police' ? 'Caught' : 'Wrecked') : ord(r.place)); $('e-place').classList.toggle('long', run4); text('e-route', `${route.name}, ${mmss(r.time)}${record && was ? ', new best time' : ''}`);
  const D = dareOf(e), n = D.now(race); $('e-stars').hidden = !own; if (own) starBox('e-stars', e, [lost ? 'Not this time' : run4 ? 'You did it' : `You: ${ord(r.place)}`, lost ? 'Not this time' : `You: ${mmss(r.time)}`, D.did(n)], add);
  $('e-rows').className = own ? 'lean' : ''; $('e-rows').innerHTML = run4 ? rows([['Road blocks passed', race.dodged, false, '·'], ['Police cars lost', race.tally.shaken, false, '·'], ['Lives left', race.hp, false, '·']]) : rows(r.rows.map((x, k) => [x.name, k ? `+${(x.time - r.rows[0].time).toFixed(1)} s` : mmss(x.time), x.you])); $('e-pay').innerHTML = pays([...(own ? [['Prize', r.prize]] : []), [close(r.nears), r.coins], ...(r.cops ? [[r.cops > 0 ? 'Shook off the police' : 'Police challan', r.cops]] : []), ...extra], r.total);
  note(had, REAL ? '' : opened ? `${ROUTES[i + 1].name} is open` : own && i >= 0 && !run4 && r.place > 3 && i + 1 === save.open && i + 1 < ROUTES.length ? 'Finish in the top 3 to open the next route' : ''); if (!d?.day && i >= 0) shown = i; const more = listOf(styleOf(e.style) || 'race'), j = more.indexOf(route); $('e-next').hidden = !!REAL || !!d?.day || lost || !(j + 1 < openOf(e.style || 'race') && j + 1 < more.length); ended();
}
/* A new road, or the end of the ride. */
function nextStretch() { trip.bank(race); setFar(trip.bike.car, tens(trip.at) * 10); store(); stretchOut(); }
function tripOver() {
  const E = trip, why = race.over, had = { ...have(), endless: E.best }; copOff(); E.bank(race); const m = tens(E.at) * 10, d = E.mark, gap = d ? m - d.m : m - E.best, sum = E.pay + E.coins + E.cops, n = E.done.length;
  save.coins += sum; save.races++; setFar(E.bike.car, m); mine = m >= 100 ? { m, bike: E.bike.id, seed: E.seed, roads: E.roads } : null; if (d && gap > 0 && mark?.code === d.code) drop(mark); store();
  verdict(d ? (gap > 0 ? `You beat ${d.name} by ${km(gap)}\u00a0km!` : gap ? `${d.name} is ${km(-gap)}\u00a0km ahead` : `Dead heat with ${d.name}!`) : !E.best || !m ? '' : gap > 0 ? `New best, by ${km(gap)}\u00a0km!` : `Your best is ${km(E.best)}\u00a0km`, gap > 0);
  text('dare', d ? 'Send your distance back' : 'Challenge a friend'); text('again', trip.bike.car ? 'Drive again' : 'Ride again'); text('e-place', `${km(m)} km`); $('e-place').classList.add('long'); text('e-route', `${why ? `Stopped by ${BY[why] || 'a car'}` : 'You stopped'} after ${mmss(E.time)}${d && m > E.best ? ', your best yet' : ''}`); $('e-stars').hidden = true;
  $('e-rows').className = 'trip'; $('e-rows').innerHTML = rows(E.done.map((q, i) => [q.route.name, `${km(q.m)} km`, i === n - 1, i + 1]).slice(-6)); $('e-pay').innerHTML = pays([['Distance', E.pay], [close(E.nears), E.coins], ...(E.cops ? [['Shook off the police', E.cops]] : [])], sum); note(had); $('e-next').hidden = true; trip = null; ended();
}

function loop(now) {
  requestAnimationFrame(loop); if (!last) { last = now; return; } const dt = Math.min(0.05, (now - last) / 1000); last = now; if (paused || !view.track || document.hidden || screen === 'boot') return;
  const ev = view.update(dt, readInput()); if (!race) return; onEvents(ev); const p = race.player; audio.engineAt(p.v, race.bike.top, p.boosting, p.crash <= 0); if (race.how.slide) audio.skidAt(race.slide.on && !paused ? Math.abs(race.slide.a) : 0);
  if (screen === 'race') { hud(dt); const q = view.tag && view.screenAt(view.tag); $('tag').style.transform = q ? `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-100%)` : 'translate(-999px,0)'; if (endT > 0 && (endT -= dt) <= 0) (!trip ? results : race.over ? tripOver : nextStretch)(); }
}

/* ---------- settings ---------- */
function drawSettings() { for (const b of document.querySelectorAll('[data-set]')) { const [k, v] = b.dataset.set.split(':'); b.setAttribute('aria-pressed', String(String(save[k]) === v)); } }
async function setOption(k, v) {
  audio.unlock(); if (k === 'steer') { if (v === 'tilt') { if (await setTilt(true)) save.steer = 'tilt'; else { save.steer = 'pad'; toast('Tilt is not available here. Using the thumb pad.'); } } else { setTilt(false); save.steer = 'pad'; } }
  else save[k] = v === 'true' ? true : v === 'false' ? false : v; if (k === 'quality') { delete save.tier; view.setQuality(v); } if (k === 'look') view.setLook(v); audio.setLevels(save.sound, save.music); store(); drawSettings();
}

/* Sample only: old look, evening or daylight, side by side on the home screen. */
function compare() {
  const bar = document.createElement('div'), names = { old: 'Old look', evening: 'Evening', day: 'Daylight' }, mark = () => { for (const b of bar.children) b.setAttribute('aria-pressed', String(b.dataset.show === view.showing)); }; bar.id = 'sample'; bar.className = 'seg'; document.body.classList.add('sampled'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Compare the looks');
  for (const [k, v] of Object.entries(names)) { const b = document.createElement('button'); b.dataset.show = k; b.textContent = v; bar.append(b); } $('home').append(bar); mark(); let busy = false;
  bar.addEventListener('click', async e => { const k = e.target.dataset.show; if (!k || busy || k === view.showing) return; busy = true; audio.unlock(); audio.fx('tap'); try { await view.show(k); if (k !== 'old') { save.sample = k; store(); } if (screen === 'home') { view.home('home'); drawHome(); layout(); } } catch (err) { console.error(err); toast('That look could not load'); } busy = false; mark(); });
}
async function boot() {
  try { await Promise.race([Promise.all(['700 40px Teko', '500 40px Teko', '700 40px Mukta', '400 16px Mukta'].flatMap(f => [document.fonts.load(f, 'Mumbai ₹'), document.fonts.load(f, 'मुंबई')])), new Promise(r => setTimeout(r, 2500))]); } catch { /* fall back to system fonts */ }
  try {
    let real = null; if (REAL) try { real = await import('./real.js'); const say = $('loadname').textContent; await real.load(REAL[1] || save.sample, p => text('loadname', `Loading the new look ${Math.round(p * 100)}%`)); text('loadname', say); } catch (e) { console.error(e); real = null; }
    view = real ? new real.RealView($('gl')) : new View($('gl')); if (real) compare(); else if (REAL) setTimeout(() => toast('The new look could not load, so this is the old one', 6000), 1500);
  } catch (e) { console.error(e); $('loadname').textContent = 'This phone or browser could not start 3D graphics. Try Chrome or Safari, up to date.'; $('load').classList.add('fail'); return; }
  view.onTier = n => { save.tier = n; store(); }; view.setQuality(save.quality, save.tier < 2 ? save.tier : undefined); view.setLook(save.look); audio.setLevels(save.sound, save.music); shown = Math.min(save.route, save.open - 1);
  initInput({ pad: $('pad'), boost: $('boost'), brake: $('brake'), playing: () => screen === 'race' });
  const tap = (id, f) => $(id).addEventListener('click', () => { audio.unlock(); audio.fx('tap'); f(); }), closed = id => $(id).hidden;
  tap('prev', () => turnRoute(-1)); tap('next', () => turnRoute(1)); tap('ride', () => ({ endless: setOut, daily: rideToday }[mode()] || ride)()); tap('to-garage', garage); tap('b-prev', () => { gi = (gi + shelf().length - 1) % shelf().length; drawBike(); }); tap('b-next', () => { gi = (gi + 1) % shelf().length; drawBike(); }); tap('b-back', home);
  $('kind').addEventListener('click', e => { const v = e.target.dataset.kind; if (v) { audio.unlock(); audio.fx('tap'); setVehicle(v); } });
  $('modes').addEventListener('click', e => { const m = e.target.dataset.mode; if (m) { audio.unlock(); audio.fx('tap'); setMode(m); } });
  tap('b-act', () => { const b = shelf()[gi], k = b.car ? 'cars' : 'bikes'; if (!owned(b)) { if (save.coins < b.price) return; save.coins -= b.price; save[k] = [...save[k], b.id]; audio.fx('win'); } save[b.car ? 'car' : 'bike'] = b.id; store(); drawBike(); });
  $('b-paint').addEventListener('click', e => { const i = e.target.dataset.i; if (i == null) return; if (wonPaint(PAINTS[i], have())) { save.paint = +i; store(); } drawBike(+i); });
  tap('stop', () => pause(true)); tap('resume', () => pause(false)); tap('again2', () => { pause(false); replay(); }); tap('quit', () => { pause(false); if (trip) { tripOver(); return; } copOff(); audio.stopMusic(); home(); });
  tap('again', () => replay()); tap('duel-open', dareTap); tap('d-go', accept); tap('d-no', () => { $('duel').hidden = true; deep(false); drop(asked); drawHome(); layout(); }); tap('dare', askSend); tap('f-back', () => { $('send').hidden = true; if (screen === 'home') deep(false); }); $('f-form').addEventListener('submit', e => { e.preventDefault(); send(); });
  addEventListener('hashchange', () => { const d = takeLink(); if (!d) return; if (screen === 'home') { drawHome(); layout(); soon(); ask(d); } else toast(`${d.name}'s challenge is on the home screen`); }); tap('e-home', home); tap('e-next', () => { const m = mode(), n = listOf(m).length; if (n === ROUTES.length) shown = Math.min(n - 1, shown + 1); else save.spot[m] = Math.min(n - 1, spotOf(m) + 1); ride(); });
  tap('gear', () => { drawSettings(); deep(true); $('settings').hidden = false; $('s-done').focus(); }); tap('s-done', () => { $('settings').hidden = true; deep(false); $('gear').focus(); }); $('settings').addEventListener('click', e => { const s = e.target.dataset.set; if (s) setOption(...s.split(':')); });
  addEventListener('keydown', e => { if (e.code === 'Escape' && screen === 'race') pause(!paused); else if (screen === 'home' && ['settings', 'duel', 'send'].every(closed)) { if (e.code === 'ArrowLeft') turnRoute(-1); else if (e.code === 'ArrowRight') turnRoute(1); } });
  let sx = null; $('gl').addEventListener('pointerdown', e => { sx = e.clientX; }); $('gl').addEventListener('pointerup', e => { if (sx != null && screen === 'home' && Math.abs(e.clientX - sx) > 50) turnRoute(e.clientX < sx ? 1 : -1); sx = null; });
  addEventListener('resize', layout); document.addEventListener('contextmenu', e => e.preventDefault());
  /* Coming back to the game tomorrow should show tomorrow's race. */
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (screen === 'race') pause(true); audio.hush(true); } else { if (!paused) audio.hush(false); if (screen === 'home') { drawHome(); layout(); soon(); } } });
  const d = takeLink(); view.bikeSpec = [mine4(), PAINTS[save.paint]]; view.loadRoute(pictured()); $('load').classList.remove('on'); home(); if (d) ask(d); else if (grown) toast('New: race cars too. Drift, run from the police, or do laps. Tap Car to try one.', 7000); store(); requestAnimationFrame(loop);
  window.raftaar = { view, get race() { return race; }, get trip() { return trip; }, save, ROUTES, TRACKS, CARS, CAR_EVENTS, loop: (s, inp) => { const e = view.update(s, inp || {}); if (race) { onEvents(e); hudT = 0; hud(s); } return e; } };
}
boot();
/* Work offline, and look for a newer version at every launch. */
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) navigator.serviceWorker.register('./sw.js').then(r => r.update()).catch(() => {});
