/* All sound is synthesised: engine, wind, horns, hits and a dhol loop. */
let ctx, out, engine, music, noiseBuf;
const on = { sound: true, music: true };

function noise() {
  if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; return n;
}
const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };

/* Must be called from a tap: phones keep audio locked until then. */
export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    try { ctx = new AC(); } catch { return; }
    const lim = ctx.createDynamicsCompressor(); lim.connect(ctx.destination);
    out = gain(on.sound ? 0.8 : 0, lim); music = gain(on.music ? 0.5 : 0, lim);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
export function setLevels(sound, tune) { on.sound = sound; on.music = tune; if (ctx) { out.gain.setTargetAtTime(sound ? 0.8 : 0, ctx.currentTime, 0.05); music.gain.setTargetAtTime(tune ? 0.5 : 0, ctx.currentTime, 0.05); } }
export function hush(q) { if (ctx) (q ? ctx.suspend() : ctx.resume()).catch(() => {}); }

export function startEngine(kind) {
  if (!ctx) return; stopEngine();
  const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 500; low.Q.value = 2;
  const vol = gain(0, out); low.connect(vol);
  const oscs = [['sawtooth', 1, 0.34], ['square', 0.5, 0.3], ['sawtooth', 2.01, ['sport', 'tuner', 'super'].includes(kind) ? 0.22 : 0.08]].map(([type, m, v]) => { const o = ctx.createOscillator(); o.type = type; o.connect(gain(v, low)); o.start(); return [o, m]; });
  /* thump: slow for the classic single, fast for the rest */
  const lfo = ctx.createOscillator(), depth = gain(kind === 'classic' ? 0.09 : 0.03, vol.gain); lfo.connect(depth); lfo.start();
  const w = noise(), wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 700; wf.Q.value = 0.5; const wv = gain(0, out); w.connect(wf); wf.connect(wv); w.start();
  engine = { oscs, low, vol, lfo, w, wf, wv, base: { commuter: 58, street: 62, classic: 40, sport: 78, hatch: 66, jeep: 44, tuner: 84, super: 94 }[kind], gear: 0 };
}
/* Two-tone police siren. near: 0 is silent, 1 is right behind you. */
let siren;
export function sirenAt(near) {
  if (!ctx) return; const t = ctx.currentTime;
  if (near <= 0) { if (siren) { const s = siren; siren = null; s.vol.gain.setTargetAtTime(0, t, 0.12); setTimeout(() => { s.o.stop(); s.l.stop(); }, 700); } return; }
  if (!siren) { const vol = gain(0, out), low = ctx.createBiquadFilter(), o = ctx.createOscillator(), l = ctx.createOscillator(); low.type = 'lowpass'; low.frequency.value = 1500; low.connect(vol); o.type = 'square'; o.frequency.value = 780; l.type = 'square'; l.frequency.value = 1.1; l.connect(gain(150, o.frequency)); o.connect(low); o.start(); l.start(); siren = { o, l, vol }; }
  siren.vol.gain.setTargetAtTime(0.02 + 0.075 * near * near, t, 0.12);
}
/* Tyres crying in a drift. a: 0 is silent. */
let skid;
export function skidAt(a) {
  if (!ctx || (!skid && a <= 0)) return; const t = ctx.currentTime;
  if (!skid) { const n = noise(), f = ctx.createBiquadFilter(), v = gain(0, out); f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = 7; n.connect(f); f.connect(v); n.start(); skid = { n, f, v }; }
  skid.v.gain.setTargetAtTime(a * 0.34, t, 0.06); skid.f.frequency.setTargetAtTime(950 + a * 420, t, 0.1);
}
export function stopEngine() { sirenAt(0); if (skid) { const s = skid; skid = null; s.v.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(() => s.n.stop(), 400); } if (!engine) return; const e = engine; engine = null; e.vol.gain.setTargetAtTime(0, ctx.currentTime, 0.08); e.wv.gain.setTargetAtTime(0, ctx.currentTime, 0.08); setTimeout(() => { for (const [o] of e.oscs) o.stop(); e.lfo.stop(); e.w.stop(); }, 500); }
export function engineAt(v, top, boost, alive) {
  if (!engine) return; const e = engine, t = ctx.currentTime, u = Math.min(1.25, v / top), g = [0, 0.16, 0.32, 0.52, 0.76];
  let k = 0; while (k < 4 && u > g[k + 1]) k++; const span = (g[k + 1] || 1.15) - g[k], rpm = 0.42 + 0.58 * Math.min(1.1, (u - g[k]) / span) + (k === 0 ? 0 : 0.12), f = e.base * (0.7 + rpm * 1.5) * (boost ? 1.12 : 1);
  for (const [o, m] of e.oscs) o.frequency.setTargetAtTime(f * m, t, 0.05); e.lfo.frequency.setTargetAtTime(f / 4, t, 0.05);
  e.low.frequency.setTargetAtTime(320 + rpm * 900 + (boost ? 900 : 0), t, 0.06); e.vol.gain.setTargetAtTime(alive ? 0.13 + rpm * 0.05 + (boost ? 0.04 : 0) : 0.03, t, 0.08);
  e.wv.gain.setTargetAtTime(Math.min(0.2, u * u * 0.14 + (boost ? 0.07 : 0)), t, 0.1); e.wf.frequency.setTargetAtTime(500 + u * 900, t, 0.1);
}

function tone(f, len, { type = 'sine', v = 0.3, to = f, at = 0, dest = out } = {}) { const t = ctx.currentTime + at, o = ctx.createOscillator(), g = gain(0, dest); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g); o.start(t); o.stop(t + len + 0.02); }
function burst(len, f, v, { type = 'lowpass', at = 0, dest = out } = {}) { const t = ctx.currentTime + at, n = noise(), q = ctx.createBiquadFilter(), g = gain(0, dest); q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); n.connect(q); q.connect(g); n.start(t); n.stop(t + len + 0.02); }

const FX = {
  count: () => tone(440, 0.18, { type: 'triangle', v: 0.4 }), go: () => { tone(880, 0.5, { type: 'triangle', v: 0.45 }); burst(0.3, 2000, 0.1); },
  coin: () => { tone(988, 0.07, { type: 'square', v: 0.07 }); tone(1319, 0.16, { type: 'square', v: 0.07, at: 0.06 }); },
  vada: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, { type: 'triangle', v: 0.22, at: i * 0.05 })),
  near: big => { burst(0.28, 900, 0.3, { type: 'bandpass' }); const f = big ? 270 : 390; for (const at of big ? [0.02] : [0.02, 0.17]) for (const m of [1, 1.26]) tone(f * m, big ? 0.45 : 0.12, { type: 'sawtooth', v: 0.07, at }); },
  bump: () => { tone(130, 0.16, { v: 0.5, to: 50 }); burst(0.12, 1600, 0.25); }, scrape: () => burst(0.09, 3200, 0.1, { type: 'bandpass' }),
  pothole: () => { tone(95, 0.22, { v: 0.7, to: 34 }); burst(0.1, 500, 0.4); }, crash: () => { burst(0.9, 1500, 0.7); tone(110, 0.5, { v: 0.7, to: 30 }); for (const at of [0.12, 0.3, 0.44]) burst(0.12, 3500, 0.22, { type: 'bandpass', at }); },
  challan: () => { for (const at of [0, 0.16]) tone(1900, 0.13, { type: 'square', v: 0.09, to: 2100, at }); tone(196, 0.5, { type: 'sawtooth', v: 0.2, to: 98, at: 0.3 }); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.26, { type: 'triangle', v: 0.26, at: i * 0.12 })), lose: () => [392, 349, 311].forEach((f, i) => tone(f, 0.32, { type: 'triangle', v: 0.2, at: i * 0.18 })), tap: () => tone(620, 0.05, { type: 'triangle', v: 0.12 }),
};
export function fx(name, arg) { if (ctx && ctx.state === 'running' && on.sound) FX[name]?.(arg); }

/* Dhol pattern, 16 steps: D = bass side, T = treble side, a bass note underneath. */
const D = 'D..DD.T.D..DT.TT', T = '..T..T.T..T.T.TT', B = [55, 0, 55, 0, 65.4, 0, 0, 55, 49, 0, 49, 0, 73.4, 0, 65.4, 0], LEAD = [0, 440, 0, 523, 587, 0, 523, 0, 0, 440, 0, 392, 440, 0, 0, 0];
let timer, step = 0, next = 0;
export function startMusic() {
  if (!ctx || timer) return; step = 0; next = ctx.currentTime + 0.1;
  timer = setInterval(() => {
    if (ctx.state !== 'running' || !on.music) { next = ctx.currentTime + 0.1; return; }
    while (next < ctx.currentTime + 0.2) {
      const at = next - ctx.currentTime, i = step % 16, bar = (step >> 4) % 8, o = { at, dest: music };
      if (D[i] === 'D') tone(150, 0.2, { ...o, v: 0.5, to: 52 }); if (T[i] === 'T') { burst(0.05, 2600, 0.16, { ...o, type: 'bandpass' }); tone(420, 0.05, { ...o, v: 0.12, to: 300 }); }
      if (B[i] && bar > 0) tone(B[i], 0.22, { ...o, type: 'triangle', v: 0.34 }); if (LEAD[i] && bar > 3) tone(LEAD[i] * (bar > 5 && i > 8 ? 1.122 : 1), 0.16, { ...o, type: 'square', v: 0.045 });
      next += 0.128; step++;
    }
  }, 60);
}
export function stopMusic() { clearInterval(timer); timer = null; }
