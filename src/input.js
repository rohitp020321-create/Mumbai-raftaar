/* Thumb pad, boost and brake buttons, tilt and keyboard, all feeding one object. */
export const input = { steer: 0, brake: false, boost: false };
const keys = new Set(); let pad = 0, tilt = null, useTilt = false;

export function initInput(el) {
  const p = el.pad; let id = null;
  const move = e => { const r = p.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width * 0.26); pad = Math.abs(x) < 0.12 ? 0 : Math.max(-1, Math.min(1, x)); p.dataset.dir = pad < -0.2 ? 'l' : pad > 0.2 ? 'r' : ''; };
  p.addEventListener('pointerdown', e => { id = e.pointerId; try { p.setPointerCapture(id); } catch { /* synthetic pointer */ } move(e); });
  p.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
  const up = e => { if (e.pointerId === id) { id = null; pad = 0; p.dataset.dir = ''; } }; p.addEventListener('pointerup', up); p.addEventListener('pointercancel', up);
  for (const k of ['boost', 'brake']) { const b = el[k], set = v => e => { input[k + 'T'] = v; b.classList.toggle('down', v); if (v) try { b.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } }; b.addEventListener('pointerdown', set(true)); b.addEventListener('pointerup', set(false)); b.addEventListener('pointercancel', set(false)); }
  /* a swipe that starts on the controls must not count as the phone's own "go back" gesture */
  for (const c of [p, el.boost, el.brake]) c.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  addEventListener('keydown', e => { if (/^(Arrow|Space)/.test(e.code) && el.playing()) e.preventDefault(); keys.add(e.code); });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', releaseAll);
}
export function releaseAll() { keys.clear(); pad = 0; input.boostT = input.brakeT = false; for (const b of document.querySelectorAll('.down')) b.classList.remove('down'); const p = document.getElementById('pad'); if (p) p.dataset.dir = ''; }

/* Degrees the screen's right edge dips below level. Works flat, upright or anywhere between,
   where raw gamma or beta alone would jump about. */
export function dip(beta, gamma, angle) {
  const r = Math.PI / 180, x = -Math.cos(beta * r) * Math.sin(gamma * r), y = Math.sin(beta * r);
  const right = { 0: x, 90: -y, 180: -x, 270: y }[((angle % 360) + 360) % 360] ?? x;
  return -Math.asin(Math.max(-1, Math.min(1, right))) / r;
}
function onTilt(e) { if (e.gamma != null) tilt = dip(e.beta, e.gamma, screen.orientation?.angle ?? window.orientation ?? 0); }
/* Resolves to true only once the phone really sends tilt readings. */
export async function setTilt(on) {
  useTilt = false; removeEventListener('deviceorientation', onTilt); tilt = null; if (!on) return false;
  try { const D = window.DeviceOrientationEvent; if (!D) return false; if (D.requestPermission && (await D.requestPermission()) !== 'granted') return false; } catch { return false; }
  addEventListener('deviceorientation', onTilt); await new Promise(r => setTimeout(r, 700)); useTilt = tilt != null; if (!useTilt) removeEventListener('deviceorientation', onTilt); return useTilt;
}
export const tilting = () => useTilt;

export function readInput() {
  const k = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
  let s = k || pad; if (!s && useTilt && tilt != null) { const t = Math.abs(tilt) < 2 ? 0 : tilt - Math.sign(tilt) * 2; s = Math.max(-1, Math.min(1, t / 18)); }
  input.steer = s; input.boost = !!input.boostT || keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW'); input.brake = !!input.brakeT || keys.has('ArrowDown') || keys.has('KeyS'); return input;
}
