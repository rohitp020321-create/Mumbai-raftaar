/* Screens, progress and the main loop. */
import { ROUTES, BIKES, PAINTS, routeLength } from './data.js';
import { View } from './view.js';
import { initInput, readInput, setTilt, tilting, releaseAll } from './input.js';
import * as audio from './audio.js';
import { Ghost, packRun, packDuel, readDuel, cleanName } from './ghost.js';
import { CHASE } from './sim.js';

const $ = id => document.getElementById(id), KEY = 'mumbai-raftaar-v1';
const fresh = { coins: 0, open: 1, bikes: ['chai'], bike: 'chai', paint: 0, best: {}, sound: true, music: true, ghost: true, ghosts: {}, duel: '', name: '', steer: 'pad', quality: 'auto', look: 'normal', route: 0, races: 0 };
let save = { ...fresh }; try { save = { ...fresh, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode: play without saving */ }
/* A damaged or hand-edited save must never stop the game from opening. */
save.bikes = [...new Set(['chai', ...(Array.isArray(save.bikes) ? save.bikes : [])])].filter(id => BIKES.some(b => b.id === id)); if (!save.bikes.includes(save.bike)) save.bike = 'chai';
save.coins = Math.max(0, Math.floor(+save.coins) || 0); save.races = Math.max(0, save.races | 0); if (!save.best || typeof save.best !== 'object') save.best = {};
save.open = Math.max(1, Math.min(ROUTES.length, save.open | 0)); save.route = Math.max(0, Math.min(ROUTES.length - 1, save.route | 0)); save.paint = PAINTS[save.paint] ? save.paint : 0;
/* New roads open straight away for anyone who had already won everything before them. */
while (save.open < ROUTES.length && save.best[ROUTES[save.open - 1].id]?.place <= 3) save.open++;
if (!save.ghosts || typeof save.ghosts !== 'object') save.ghosts = {}; save.name = cleanName(typeof save.name === 'string' ? save.name : '');
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } };
const bikeOf = id => BIKES.find(b => b.id === id), mmss = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`, ord = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th'), num = n => n.toLocaleString('en-IN');

/* A challenge from a friend: waiting on the home screen, being raced now, or built from the last race. */
let waiting = readDuel(save.duel, ROUTES, BIKES, routeLength), duel = null, mine = null;
const seedNow = () => (Math.random() * 4294967296) >>> 0;
const ownGhost = r => { const g = save.ghosts[r.id], b = g && bikeOf(g.bike), run = b && Ghost.read(g.run, g.t, routeLength(r)); return run ? { run, kind: b.kind, name: 'Your best' } : null; };

let view, screen = 'boot', race = null, paused = false, last = 0, shown = 0, passed = 0, hudT = 0, endT = 0, hornT = 0;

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
let toastT; function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

/* The phone's back button or edge swipe steps back one screen instead of dropping you out of a race. */
const deep = on => { try { if (!on) { if (history.state?.deep) history.back(); } else if (!history.state?.deep) history.pushState({ deep: 1 }, ''); } catch { /* framed page */ } };
addEventListener('popstate', () => {
  if (!$('send').hidden) { $('send').hidden = true; deep(true); } else if (!$('duel').hidden) $('duel').hidden = true; else if (!$('settings').hidden) $('s-done').click(); else if (screen === 'race' && paused) $('quit').click();
  else if (screen === 'race') { pause(true); deep(true); } else if (screen === 'garage' || screen === 'end') home();
});
/* Tilt riders hardly touch the screen, so keep it from dimming mid-race. */
let lock = null;
async function awake(on) { if (window.top !== window) return; try { if (on && (!lock || lock.released)) lock = (await navigator.wakeLock?.request('screen')) ?? null; else if (!on && lock) { const l = lock; lock = null; await l.release(); } } catch { /* not supported, or battery saver */ } }

/* ---------- home ---------- */
let loadT;
function loadWorld(i, then) { const r = ROUTES[i]; clearTimeout(loadT); if (view.track?.route === r) { then?.(); return; } $('load').classList.add('on'); $('loadname').textContent = r.name; loadT = setTimeout(() => { view.loadRoute(r); $('load').classList.remove('on'); last = 0; then?.(); }, 120); }
function home() {
  race = duel = null; paused = false; awake(false); deep(false); audio.stopEngine(); view.home('home'); view.setBike(bikeOf(save.bike), PAINTS[save.paint]); drawRoute(); show('home'); loadWorld(shown);
}
function drawRoute() {
  const r = ROUTES[shown], locked = shown >= save.open, best = save.best[r.id];
  $('r-count').textContent = `Route ${shown + 1} of ${ROUTES.length}, ${r.area}`; $('r-local').textContent = r.local; $('r-name').textContent = r.name; $('r-line').textContent = `${r.from} to ${r.to}`;
  $('r-km').textContent = `${(routeLength(r) / 1000).toFixed(1)} km`; $('r-mood').textContent = r.mood; $('r-prize').textContent = `₹${num(r.prize)} to win`;
  $('r-best').textContent = locked ? `Finish in the top 3 on ${ROUTES[shown - 1].name} to open this route` : best ? `Best: ${ord(best.place)} in ${mmss(best.time)}` : 'Not raced yet';
  $('duel-open').hidden = !waiting; if (waiting) $('duel-open').textContent = `Beat ${waiting.name}'s ${mmss(waiting.time)}`;
  $('ride').disabled = locked; $('ride').textContent = locked ? 'Locked' : 'Ride'; $('coins').textContent = $('coins2').textContent = num(save.coins);
}
function turnRoute(d) { shown = (shown + d + ROUTES.length) % ROUTES.length; audio.fx('tap'); drawRoute(); layout(); $('load').classList.add('on'); $('loadname').textContent = ROUTES[shown].name; clearTimeout(loadT); loadT = setTimeout(() => loadWorld(shown), 260); if (view.track?.route === ROUTES[shown]) { clearTimeout(loadT); $('load').classList.remove('on'); } }

/* ---------- challenges ---------- */
function askDuel() { if (!waiting) return; $('d-who').textContent = `${waiting.name} challenges you`; $('d-what').textContent = `${waiting.route.name} in ${mmss(waiting.time)} on the ${waiting.bike.name}`; deep(true); $('duel').hidden = false; $('d-go').focus(); }
/* A challenge arrives in the part of the link after the #, which never leaves the phone. */
function takeLink() {
  const c = /^#c=(.+)$/.exec(location.hash); if (!c) return false; try { history.replaceState(null, '', location.pathname + location.search); } catch { /* framed page */ }
  const d = readDuel(c[1], ROUTES, BIKES, routeLength); if (!d) { toast('That challenge link is incomplete. Ask your friend to send it again.'); return false; }
  waiting = d; save.duel = d.code; store(); return true;
}
function acceptDuel() { $('duel').hidden = true; shown = ROUTES.indexOf(waiting.route); ride(waiting); }
function dropDuel() { waiting = null; save.duel = ''; store(); }
const site = () => (window.top === window && location.protocol === 'https:' ? location.origin + location.pathname.replace(/index\.html$/, '') : document.querySelector('meta[property="og:url"]').content);
function askSend() { if (!mine) return; $('f-what').textContent = `${mine.r.name} in ${mmss(mine.time)}. They get the same bike, the same traffic and your ghost to chase.`; $('f-name').value = save.name; $('send').hidden = false; if (!save.name) $('f-name').focus(); else $('f-send').focus(); }
async function send() {
  save.name = cleanName($('f-name').value); store(); const url = `${site()}#c=${packDuel({ ...mine, name: save.name })}`, text = `Beat my ${mmss(mine.time)} on ${mine.r.name} in Mumbai Raftaar! Same bike, same traffic.`;
  try { if (navigator.share) { await navigator.share({ text, url }); $('send').hidden = true; return; } } catch (e) { if (e.name === 'AbortError') return; }
  let ok = false; try { await navigator.clipboard.writeText(`${text} ${url}`); ok = true; } catch { const t = $('f-name'), was = t.value; t.removeAttribute('maxlength'); t.value = `${text} ${url}`; t.select(); try { ok = document.execCommand('copy'); } catch { /* not allowed */ } t.value = was; t.maxLength = 12; }
  if (ok) $('send').hidden = true; toast(ok ? 'Challenge copied. Paste it in a chat.' : 'Could not copy the link here. Open the game in Chrome or Safari and try again.');
}

/* ---------- garage ---------- */
let gi = 0;
function garage() { deep(true); gi = BIKES.findIndex(b => b.id === save.bike); view.home('garage'); show('garage'); drawBike(); }
function drawBike() {
  const b = BIKES[gi], own = save.bikes.includes(b.id), on = save.bike === b.id; view.setBike(b, PAINTS[save.paint]);
  $('b-count').textContent = `Bike ${gi + 1} of ${BIKES.length}`; $('b-name').textContent = b.name; $('b-blurb').textContent = b.blurb;
  const bars = [['Top speed', b.top / 53, `${Math.round(b.top * 3.6)} km/h`], ['Pick-up', b.acc / 13, ''], ['Handling', b.grip / 1.05, '']];
  $('b-stats').innerHTML = bars.map(([n, v, t]) => `<li><span>${n}</span><i><b style="width:${Math.round(v * 100)}%"></b></i><em>${t || Math.round(v * 10) + '/10'}</em></li>`).join('');
  $('b-paint').innerHTML = PAINTS.map((c, i) => `<button style="--c:${c}" data-i="${i}" aria-label="Paint ${i + 1}" aria-pressed="${i === save.paint}"></button>`).join('');
  const a = $('b-act'); a.disabled = on || (!own && save.coins < b.price); a.textContent = on ? 'Your bike' : own ? 'Use this bike' : save.coins < b.price ? `₹${num(b.price - save.coins)} short of ₹${num(b.price)}` : `Buy for ₹${num(b.price)}`; $('coins2').textContent = num(save.coins); layout();
}

/* ---------- race ---------- */
let tipT, chased = null;
function copOff() { $('cop').hidden = true; $('glow').classList.remove('on'); audio.sirenAt(0); }
function ride(d = null) {
  if (!d && shown >= save.open) return; audio.unlock(); if (!d) { save.route = shown; store(); }
  /* iPhones ask for motion access again on every visit, and only answer to a tap like this one. */
  if (save.steer === 'tilt' && !tilting()) setTilt(true).then(ok => { if (ok) return; save.steer = 'pad'; store(); $('pad').classList.remove('off'); $('tip').textContent = ''; toast('Tilt is not available here. Using the thumb pad.'); });
  if (matchMedia('(pointer:coarse)').matches && !document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
  loadWorld(shown, () => {
    releaseAll(); deep(true); awake(true); clearTimeout(tipT); duel = d; mine = null; const b = d ? d.bike : bikeOf(save.bike); if (view.bikeSpec[0] !== b || view.bikeSpec[1] !== PAINTS[save.paint]) view.setBike(b, PAINTS[save.paint]);
    chased = d ? { run: d.ghost, kind: d.bike.kind, name: d.name } : save.ghost ? ownGhost(ROUTES[shown]) : null;
    race = view.startRace(b, d ? d.seed : seedNow(), { ghost: chased, police: !!d || save.races > 0 }); passed = 0; paused = false; endT = 0; copOff(); $('tag').textContent = chased ? chased.name : ''; $('gap').textContent = ''; audio.startEngine(b.kind); audio.startMusic(); $('pops').textContent = ''; $('lap').textContent = ''; $('big').textContent = '';
    $('dots').innerHTML = race.rivals.map(r => `<i style="--c:${r.paint}"></i>`).join('') + '<i class="me"></i>' + (chased ? '<i class="gh"></i>' : ''); $('tip').textContent = save.races < 2 ? `${save.steer === 'tilt' ? 'Tilt to steer.' : matchMedia('(any-pointer:coarse)').matches ? 'Slide your left thumb to steer. Hold Boost to go faster.' : 'Arrow keys steer and brake, Space boosts.'} Squeeze past traffic to refill it.` : ''; $('pad').classList.toggle('off', save.steer === 'tilt'); show('race');
  });
}
function pop(text, kind = '') { const e = document.createElement('p'); e.textContent = text; e.className = kind; $('pops').prepend(e); while ($('pops').children.length > 3) $('pops').lastChild.remove(); setTimeout(() => e.remove(), 1200); }
function big(text, ms = 800) { const b = $('big'); b.textContent = text; b.classList.toggle('long', String(text).length > 8); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); clearTimeout(big.t); big.t = setTimeout(() => (b.textContent = ''), ms); }
const buzz = ms => { if (save.sound) navigator.vibrate?.(ms); };
const NEAR = ['Close!', 'Ekdum close!', 'Bhaari!', 'Jhakaas!', 'Kadak!'];
const HIT = { barricade: 'Barricade!', taxi: 'Kaali-peeli got you', auto: 'Auto got you', bus: 'Never fight a bus', ddbus: 'Never fight a double-decker', nmmt: 'Never fight a bus', tmt: 'Never fight a bus', truck: 'Horn OK Please!', tanker: 'Water tanker wins', st: 'Lal Pari got you', trailer: 'Container wins' };

function onEvents(list) {
  for (const e of list) {
    if (e.type === 'count') { big(e.n); audio.fx('count'); } else if (e.type === 'go') { big('Chalo!', 1000); audio.fx('go'); tipT = setTimeout(() => ($('tip').textContent = ''), 4500); }
    else if (e.type === 'coin') audio.fx('coin'); else if (e.type === 'vada') { audio.fx('vada'); pop('Vada pav! Boost up', 'y'); }
    else if (e.type === 'near') { audio.fx('near', ['bus', 'ddbus', 'truck', 'tanker', 'nmmt', 'tmt', 'st', 'trailer'].includes(e.kind)); pop(`${NEAR[Math.min(4, e.combo - 1)]} +₹${e.coins}`, 'y'); }
    else if (e.type === 'bump') { audio.fx('bump'); buzz(30); } else if (e.type === 'pothole') { audio.fx('pothole'); buzz(60); pop('Pothole!', 'r'); }
    else if (e.type === 'scrape') { const t = performance.now(); if (t - hornT > 90) { hornT = t; audio.fx('scrape'); } } else if (e.type === 'crash') { $('pops').textContent = ''; audio.fx('crash'); buzz([80, 40, 160]); big(HIT[e.why] || 'Crash!', 1300); }
    else if (e.type === 'watched') pop('Police are watching', 'r'); else if (e.type === 'chase') { $('tip').textContent = ''; big('Police!', 1100); buzz([60, 60, 60]); }
    else if (e.type === 'challan') { copOff(); audio.fx('challan'); buzz([120, 60, 120]); big(e.fine ? `Challan! ₹${e.fine}` : 'Challan!', 1500); } else if (e.type === 'shaken') { copOff(); audio.fx('vada'); pop(`Police shaken off! +₹${e.coins}`, 'y'); }
    else if (e.type === 'finish') { big(`${ord(e.place)}!`, 2200); audio.fx(e.place <= 3 ? 'win' : 'lose'); endT = 2.6; }
  }
}
function hud(dt) {
  const p = race.player, L = view.track.len; if ((hudT -= dt) > 0) return; hudT = 0.05;
  $('pos').textContent = race.rank(); $('kmh').textContent = Math.round(p.v * 3.6); $('fuel').style.width = `${p.boost * 100}%`; $('boost').classList.toggle('empty', p.boost < 0.02); $('cash').textContent = `₹${num(race.coins)}`; $('clock').textContent = mmss(race.time);
  const d = $('dots').children; race.rivals.forEach((r, i) => { d[i].style.left = `${Math.min(100, r.s / L * 100)}%`; }); d[race.rivals.length].style.left = `${Math.min(100, p.s / L * 100)}%`;
  if (chased) { const t = race.time - chased.run.when(p.s); d[race.rivals.length + 1].style.left = `${Math.min(100, chased.run.at(race.time).s / L * 100)}%`; if (race.phase === 'race') $('gap').textContent = p.s > 30 ? `${chased.name} ${t > 0 ? '+' : '−'}${Math.abs(t).toFixed(1)} s` : ''; }
  const c = race.cop; if (c && !c.done) { const g = Math.max(0, p.s - c.s), close = g < 12; $('cop').hidden = false; $('cop').classList.toggle('close', close); $('copgap').textContent = close ? 'Boost!' : `${Math.round(g)} m behind`; $('copleft').style.width = `${Math.max(0, c.left / CHASE.last * 100)}%`; $('glow').classList.add('on'); audio.sirenAt(Math.max(0.1, 1 - g / 70)); }
  const place = view.track.route.places[passed]; if (place && p.s > place[0] - 30) { passed++; if (race.phase === 'race') { $('lap').innerHTML = ''; const a = document.createElement('b'), b = document.createElement('span'); a.textContent = place[1]; b.textContent = place[2]; $('lap').append(b, a); $('lap').classList.remove('on'); void $('lap').offsetWidth; $('lap').classList.add('on'); } }
}
function pause(on = true) { if (!race || race.phase === 'finish' || paused === on) return; paused = on; awake(!on); $('pause').hidden = !on; releaseAll(); audio.hush(on); last = 0; if (on) $('resume').focus(); }

function results() {
  const r = race.results(), route = view.track.route, i = ROUTES.indexOf(route), was = save.best[route.id], d = duel; copOff();
  /* On a borrowed bike or a road you have not opened yet, you keep the coins from the road but not the prize, the record or the unlock. */
  const own = !d || (i < save.open && save.bikes.includes(d.bike.id)); if (!own) { r.total -= r.prize; r.prize = 0; }
  const run = packRun(race.trail), t = Math.round(r.time * 100) / 100; mine = { r: route, route: route.id, bike: race.bike.id, seed: race.seed, time: t, run };
  const opened = own && r.place <= 3 && i + 1 === save.open && save.open < ROUTES.length; if (opened) save.open++;
  const record = own && (!was || r.time < was.time), g = save.ghosts[route.id]; if (own && Ghost.read(run, t, view.track.len) && !(g && ownGhost(route) && g.t <= t)) save.ghosts[route.id] = { t, bike: race.bike.id, run };
  if (own) save.best[route.id] = { place: Math.min(was?.place ?? 9, r.place), time: Math.min(was?.time ?? 1e9, r.time) }; save.coins += r.total; save.races++;
  /* Compared as shown, to a tenth, so nobody loses by a gap they cannot see. */
  const off = d ? Math.round(d.time * 10) - Math.round(r.time * 10) : 0, won = d && off > 0; if (won && waiting?.code === d.code) { waiting = null; save.duel = ''; } store();
  $('e-duel').textContent = !d ? '' : won ? `You beat ${d.name} by ${(off / 10).toFixed(1)}\u00a0s!` : off ? `${d.name} wins by ${(-off / 10).toFixed(1)}\u00a0s` : `Dead heat with ${d.name}!`; $('e-duel').classList.toggle('won', !!won); $('dare').textContent = d ? 'Send your time back' : 'Challenge a friend';
  $('e-place').textContent = ord(r.place); $('e-route').textContent = `${route.name}, ${mmss(r.time)}${record && was ? ', new best time' : ''}`;
  $('e-rows').innerHTML = r.rows.map((x, n) => `<li class="${x.you ? 'you' : ''}"><b>${n + 1}</b><span>${x.name}</span><em>${n ? '+' + (x.time - r.rows[0].time).toFixed(1) + ' s' : mmss(x.time)}</em></li>`).join('');
  $('e-pay').innerHTML = [...(own ? [['Prize', r.prize]] : []), [`Coins and ${r.nears} close pass${r.nears === 1 ? '' : 'es'}`, r.coins], ...(r.cops ? [[r.cops > 0 ? 'Shook off the police' : 'Police challan', r.cops]] : [])].map(([a, b]) => `<li><span>${a}</span><em>${b < 0 ? '−' : ''}₹${num(Math.abs(b))}</em></li>`).join('') + `<li class="sum"><span>Total</span><em>₹${num(r.total)}</em></li>`;
  const next = BIKES.find(b => !save.bikes.includes(b.id)); $('e-note').textContent = opened ? `${ROUTES[i + 1].name} is open` : own && r.place > 3 && i + 1 === save.open && i + 1 < ROUTES.length ? 'Finish in the top 3 to open the next route' : next && save.coins >= next.price ? `You can afford the ${next.name}` : '';
  $('e-next').hidden = !(i + 1 < save.open && i + 1 < ROUTES.length); shown = i; race = null; awake(false); audio.stopEngine(); audio.stopMusic(); view.home('home'); show('end');
}

function loop(now) {
  requestAnimationFrame(loop); if (!last) { last = now; return; } const dt = Math.min(0.05, (now - last) / 1000); last = now; if (paused || !view.track || document.hidden || screen === 'boot') return;
  const ev = view.update(dt, readInput()); if (!race) return; onEvents(ev); const p = race.player; audio.engineAt(p.v, race.bike.top, p.boosting, p.crash <= 0);
  if (screen === 'race') { hud(dt); const q = view.tag && view.screenAt(view.tag); $('tag').style.transform = q ? `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-100%)` : 'translate(-999px,0)'; if (endT > 0 && (endT -= dt) <= 0) results(); }
}

/* ---------- settings ---------- */
function drawSettings() { for (const b of document.querySelectorAll('[data-set]')) { const [k, v] = b.dataset.set.split(':'); b.setAttribute('aria-pressed', String(String(save[k]) === v)); } }
async function setOption(k, v) {
  audio.unlock(); if (k === 'steer') { if (v === 'tilt') { if (await setTilt(true)) save.steer = 'tilt'; else { save.steer = 'pad'; toast('Tilt is not available here. Using the thumb pad.'); } } else { setTilt(false); save.steer = 'pad'; } }
  else save[k] = v === 'true' ? true : v === 'false' ? false : v; if (k === 'quality') { delete save.tier; view.setQuality(v); } if (k === 'look') view.setLook(v); audio.setLevels(save.sound, save.music); store(); drawSettings();
}

async function boot() {
  try { await Promise.race([Promise.all(['700 40px Teko', '500 40px Teko', '700 40px Mukta', '400 16px Mukta'].flatMap(f => [document.fonts.load(f, 'Mumbai ₹'), document.fonts.load(f, 'मुंबई')])), new Promise(r => setTimeout(r, 2500))]); } catch { /* fall back to system fonts */ }
  try { view = new View($('gl')); } catch (e) { console.error(e); $('loadname').textContent = 'This phone or browser could not start 3D graphics. Try Chrome or Safari, up to date.'; $('load').classList.add('fail'); return; }
  view.onTier = n => { save.tier = n; store(); }; view.setQuality(save.quality, save.tier < 2 ? save.tier : undefined); view.setLook(save.look); audio.setLevels(save.sound, save.music); shown = Math.min(save.route, save.open - 1);
  initInput({ pad: $('pad'), boost: $('boost'), brake: $('brake'), playing: () => screen === 'race' });
  const tap = (id, f) => $(id).addEventListener('click', () => { audio.unlock(); audio.fx('tap'); f(); });
  tap('prev', () => turnRoute(-1)); tap('next', () => turnRoute(1)); tap('ride', () => ride()); tap('to-garage', garage); tap('b-prev', () => { gi = (gi + BIKES.length - 1) % BIKES.length; drawBike(); }); tap('b-next', () => { gi = (gi + 1) % BIKES.length; drawBike(); }); tap('b-back', home);
  tap('b-act', () => { const b = BIKES[gi]; if (!save.bikes.includes(b.id)) { if (save.coins < b.price) return; save.coins -= b.price; save.bikes = [...save.bikes, b.id]; audio.fx('win'); } save.bike = b.id; store(); drawBike(); });
  $('b-paint').addEventListener('click', e => { const i = e.target.dataset.i; if (i == null) return; save.paint = +i; store(); drawBike(); });
  tap('stop', () => pause(true)); tap('resume', () => pause(false)); tap('again2', () => { pause(false); $('pause').hidden = true; ride(duel); }); tap('quit', () => { pause(false); $('pause').hidden = true; copOff(); audio.stopMusic(); home(); });
  tap('again', () => ride(duel)); tap('duel-open', askDuel); tap('d-go', acceptDuel); tap('d-no', () => { $('duel').hidden = true; deep(false); dropDuel(); drawRoute(); layout(); }); tap('dare', askSend); tap('f-back', () => { $('send').hidden = true; }); $('f-form').addEventListener('submit', e => { e.preventDefault(); send(); });
  addEventListener('hashchange', () => { if (!takeLink()) return; if (screen === 'home') { drawRoute(); layout(); askDuel(); } else toast(`${waiting.name}'s challenge is on the home screen`); }); tap('e-home', home); tap('e-next', () => { shown = Math.min(ROUTES.length - 1, shown + 1); ride(); });
  tap('gear', () => { drawSettings(); deep(true); $('settings').hidden = false; $('s-done').focus(); }); tap('s-done', () => { $('settings').hidden = true; deep(false); $('gear').focus(); }); $('settings').addEventListener('click', e => { const s = e.target.dataset.set; if (s) setOption(...s.split(':')); });
  addEventListener('keydown', e => { if (e.code === 'Escape' && screen === 'race') pause(!paused); else if (screen === 'home' && $('settings').hidden && $('duel').hidden) { if (e.code === 'ArrowLeft') turnRoute(-1); else if (e.code === 'ArrowRight') turnRoute(1); } });
  let sx = null; $('gl').addEventListener('pointerdown', e => { sx = e.clientX; }); $('gl').addEventListener('pointerup', e => { if (sx != null && screen === 'home' && Math.abs(e.clientX - sx) > 50) turnRoute(e.clientX < sx ? 1 : -1); sx = null; });
  addEventListener('resize', layout); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (screen === 'race') pause(true); audio.hush(true); } else if (!paused) audio.hush(false); }); document.addEventListener('contextmenu', e => e.preventDefault());
  view.bikeSpec = [bikeOf(save.bike), PAINTS[save.paint]]; view.loadRoute(ROUTES[shown]); $('load').classList.remove('on'); const dared = takeLink(); home(); if (dared) askDuel(); requestAnimationFrame(loop);
  window.raftaar = { view, get race() { return race; }, save, ROUTES, loop: (s, inp) => { const e = view.update(s, inp || {}); if (race) { onEvents(e); hudT = 0; hud(s); } return e; } };
}
boot();
/* Work offline, and look for a newer version at every launch. */
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) navigator.serviceWorker.register('./sw.js').then(r => r.update()).catch(() => {});
