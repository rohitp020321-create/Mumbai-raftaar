/* Every texture in the game, drawn on canvases at start-up. */
import * as THREE from '../vendor/three.js';
import { rng } from './sim.js';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, o = {}) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const FONT = 'Teko, "Arial Narrow", sans-serif';

/* ---------- facades: 8 by 8 windows, 25.6 m square ---------- */
export const TILE = 25.6;
function facade(style) {
  const r = rng(style * 77 + 5), [c, g] = canvas(1024, 1024), [e, l] = canvas(512, 512); g.scale(2, 2);
  l.fillStyle = '#000'; l.fillRect(0, 0, 512, 512);
  g.fillStyle = style === 2 ? '#7f97a6' : '#f4f1ea'; g.fillRect(0, 0, 512, 512);
  const warm = ['#ffd58a', '#ffbf66', '#fff0cc', '#cfe6ff'];
  const busy = [0.75, 0, 0.12, 0.85, 0.05, 0, 0.6, 0.1]; /* offices: whole floors, not a chessboard */
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const x = i * 64, y = j * 64, lit = r() < (style === 2 ? busy[j] : 0.42) ? (style === 2 ? ['#cfdde6', '#e6dcc0'][j % 2] : warm[(r() * 4) | 0]) : null;
    const pane = (px, py, w, h, glass) => {
      g.fillStyle = glass; g.fillRect(x + px, y + py, w, h);
      if (style !== 2) { g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(x + px, y + py, w, 3.5); g.fillRect(x + px, y + py, 2.5, h); if (r() < 0.4) { g.fillStyle = ['rgba(214,190,150,.55)', 'rgba(150,176,190,.5)', 'rgba(190,120,110,.45)'][(r() * 3) | 0]; g.fillRect(x + px + 3, y + py + 3, w * 0.24, h - 4); } }
      g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(x + px, y + py); g.lineTo(x + px + w * 0.6, y + py); g.lineTo(x + px, y + py + h * 0.8); g.fill();
      if (lit) { l.globalAlpha = style === 2 ? 0.35 + r() * 0.2 : 0.55 + r() * 0.45; l.fillStyle = lit; l.fillRect(x + px, y + py, w, h); l.globalAlpha = 1; }
    };
    if (style === 0) { /* housing society: balcony, grille, AC box, washing */
      pane(10, 12, 44, 30, '#4b5a66');
      g.fillStyle = '#f4f1ea'; g.fillRect(x + 31, y + 12, 3, 30);
      g.fillStyle = '#cdc6b8'; g.fillRect(x + 4, y + 42, 56, 13); g.fillStyle = '#a59d8d'; g.fillRect(x + 4, y + 55, 56, 4); g.fillStyle = 'rgba(70,62,50,.28)'; for (let k = 0; k < 9; k++) g.fillRect(x + 7 + k * 6, y + 44, 1.6, 10); g.fillStyle = 'rgba(60,52,40,.2)'; g.fillRect(x + 4, y + 59, 56, 2.5);
      if (r() < 0.35) { g.fillStyle = '#e8e8e6'; g.fillRect(x + 38, y + 44, 15, 9); g.fillStyle = '#8b8f92'; g.beginPath(); g.arc(x + 45, y + 48.5, 3.4, 0, 7); g.fill(); }
      else if (r() < 0.5) for (let k = 0; k < 4; k++) { g.fillStyle = ['#c0392b', '#2e78b7', '#f0b429', '#6d9f71', '#fff'][(r() * 5) | 0]; g.fillRect(x + 9 + k * 11, y + 38, 8, 9); }
    } else if (style === 1) { /* Art Deco: ribbon windows and eyebrows */
      pane(0, 20, 64, 24, '#5a6b74');
      g.fillStyle = '#f4f1ea'; g.fillRect(x + 20, y + 20, 3, 24); g.fillRect(x + 42, y + 20, 3, 24);
      g.fillStyle = '#ffffff'; g.fillRect(x, y + 12, 64, 7); g.fillStyle = '#b7b0a2'; g.fillRect(x, y + 19, 64, 2.5);
      g.fillStyle = '#d9d1c0'; g.fillRect(x, y + 48, 64, 5);
    } else if (style === 2) { /* glass office */
      pane(2, 2, 60, 60, ['#456a81', '#4a7088', '#4f768d', '#436578'][(r() * 4) | 0]);
      g.fillStyle = '#8fa5b2'; g.fillRect(x, y + 48, 64, 3);
    } else { /* old Fort: arches, shutters, cornice */
      g.fillStyle = '#c9bda5'; g.fillRect(x + 12, y + 8, 40, 48);
      g.fillStyle = '#4d5a5a'; g.beginPath(); g.moveTo(x + 17, y + 54); g.lineTo(x + 17, y + 28); g.arc(x + 32, y + 28, 15, Math.PI, 0); g.lineTo(x + 47, y + 54); g.fill();
      if (lit) { l.fillStyle = lit; l.globalAlpha = 0.8; l.beginPath(); l.moveTo(x + 17, y + 54); l.lineTo(x + 17, y + 28); l.arc(x + 32, y + 28, 15, Math.PI, 0); l.lineTo(x + 47, y + 54); l.fill(); l.globalAlpha = 1; }
      g.fillStyle = '#6f4a34'; g.fillRect(x + 17, y + 32, 5, 22); g.fillRect(x + 42, y + 32, 5, 22); g.fillRect(x + 30.5, y + 14, 3, 40);
      g.fillStyle = '#fbf6ea'; g.fillRect(x, y, 64, 5); g.fillStyle = '#a89b82'; g.fillRect(x, y + 5, 64, 2);
    }
  }
  /* monsoon streaks */
  if (style !== 2) for (let k = 0; k < 60; k++) {
    const x = r() * 512, y = r() * 512, h = 20 + r() * 90, d = g.createLinearGradient(0, y, 0, y + h);
    d.addColorStop(0, 'rgba(60,52,40,.20)'); d.addColorStop(1, 'rgba(60,52,40,0)'); g.fillStyle = d; g.fillRect(x, y, 2 + r() * 7, h);
  }
  return { map: tex(c, { repeat: 1 }), lit: tex(e, { repeat: 1 }) };
}
let _facades;
export const facades = () => _facades || (_facades = [0, 1, 2, 3].map(facade));

/* A mud road: ruts, stones, grass creeping in from the edges. */
export function dirt(lanes) {
  const W = 1024, H = 1024, r = rng(77), [c, g] = canvas(W, H); g.fillStyle = '#8a6444'; g.fillRect(0, 0, W, H); const real = lanes * 3.4 + 1, px = m => (m / real) * W;
  for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * H, q = 50 + r() * 150; for (const oy of [-H, 0, H]) { const d = g.createRadialGradient(x, y + oy, 0, x, y + oy, q); d.addColorStop(0, i % 2 ? 'rgba(70,42,24,.3)' : 'rgba(190,150,108,.26)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(x - q, y + oy - q, q * 2, q * 2); } }
  for (let i = 0; i < lanes; i++) for (const o of [0.95, 2.45]) { const x = px(0.5 + i * 3.4 + o), w = px(0.34), d = g.createLinearGradient(x - w, 0, x + w, 0); d.addColorStop(0, 'rgba(50,28,16,0)'); d.addColorStop(0.5, 'rgba(50,28,16,.42)'); d.addColorStop(1, 'rgba(50,28,16,0)'); g.fillStyle = d; g.fillRect(x - w, 0, w * 2, H); }
  for (let i = 0; i < 16000; i++) { const k = r(), q = 1.5 + r() * 3; g.fillStyle = k < 0.5 ? 'rgba(40,24,14,.22)' : k < 0.93 ? 'rgba(214,180,140,.18)' : 'rgba(226,214,196,.5)'; g.fillRect(r() * W, r() * H, q, q); }
  for (let i = 0; i < 5200; i++) { const e = r() * r() * px(1.3), x = i % 2 ? e : W - e; g.strokeStyle = ['#5d8f3f', '#4c7a34', '#7a9a48'][i % 3]; g.lineWidth = 2; const y = r() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 9, y - 6 - r() * 12); g.stroke(); }
  const t = tex(c, { repeat: 1 }); t.anisotropy = 8; return t;
}
/* ---------- road: full carriageway across, 9 m along ---------- */
export function road(lanes, wet, patched) {
  const W = 1024, H = 1024, r = rng(lanes * 13 + (wet ? 7 : 0)), [c, g] = canvas(W, H);
  g.fillStyle = wet ? '#3a4047' : '#55565a'; g.fillRect(0, 0, W, H);
  /* stone chips, a few pale ones */
  for (let i = 0; i < 26000; i++) { const k = r(); g.fillStyle = k < 0.46 ? 'rgba(255,255,255,.055)' : k < 0.95 ? 'rgba(0,0,0,.1)' : 'rgba(214,200,176,.16)'; const q = 1.5 + r() * 2; g.fillRect(r() * W, r() * H, q, q); }
  for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, q = 60 + r() * 150, d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, r() < 0.5 ? 'rgba(255,245,225,.05)' : 'rgba(0,0,0,.07)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); }
  for (let i = 0; i < patched; i++) { const x = r() * W, y = r() * H, w = 60 + r() * 160, h = 80 + r() * 300; g.fillStyle = `rgba(20,20,24,${0.13 + r() * 0.13})`; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(12,12,14,.4)'; g.lineWidth = 4; g.strokeRect(x, y, w, h); }
  const real = lanes * 3.4 + 1, px = m => (m / real) * W;
  for (let i = 0; i < lanes; i++) {
    for (const o of [0.95, 2.45]) { /* tyre polish */
      const x = px(0.5 + i * 3.4 + o), d = g.createLinearGradient(x - px(0.45), 0, x + px(0.45), 0);
      d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(0.5, 'rgba(0,0,0,.18)'); d.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = d; g.fillRect(x - px(0.45), 0, px(0.9), H);
    }
    for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(8,8,10,${0.08 + r() * 0.16})`; g.beginPath(); g.ellipse(px(0.5 + i * 3.4 + 1.5 + r() * 0.4), r() * H, 3 + r() * 9, 6 + r() * 20, 0, 0, 7); g.fill(); } /* oil drips */
  }
  for (let i = 0; i < 2 + patched * 0.8; i++) { let x = r() * W, y = r() * H; g.strokeStyle = 'rgba(10,10,12,.5)'; g.lineWidth = 1.4 + r() * 1.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) { x += (r() - 0.5) * 44; y += 8 + r() * 22; g.lineTo(x, y); } g.stroke(); }
  if (patched > 4) { const x = px(0.5 + 3.4 * ((r() * lanes) | 0) + 1.7), q = px(0.36); g.fillStyle = '#34353a'; g.beginPath(); g.ellipse(x, 800, q, q * 1.0 * real / 9, 0, 0, 7); g.fill(); g.strokeStyle = '#6c6d70'; g.lineWidth = 5; g.stroke(); }
  const line = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = wet ? 'rgba(50,56,62,.5)' : 'rgba(85,86,90,.55)'; for (let k = 0; k < w * h / 130; k++) g.fillRect(x + r() * w, y + r() * h, 1.5 + r() * 3, 1.5 + r() * 5); };
  for (let i = 1; i < lanes; i++) line(px(0.5 + i * 3.4) - px(0.07), 180, px(0.14), 380, '#eceae2');
  line(px(0.3), 0, px(0.14), H, '#eceae2'); line(W - px(0.44), 0, px(0.14), H, '#e9b63c');
  const t = tex(c, { repeat: 1 }); t.anisotropy = 8;
  return t;
}

export function glowDot() {
  const [c, g] = canvas(64, 64), d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.18, 'rgba(255,255,255,.6)'); d.addColorStop(0.5, 'rgba(255,255,255,.14)'); d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d; g.fillRect(0, 0, 64, 64);
  return tex(c);
}

/* ---------- sky dome: 360 degrees by top-to-horizon ---------- */
export function sky(o) {
  const W = 4096, H = 1024, [c, g] = canvas(W, H), r = rng(o.seed || 3);
  const HZ = H * (0.5 / 0.52), X = h => (((0.75 - h / 360) % 1 + 1) % 1) * W; /* heading in degrees to px */
  const d = g.createLinearGradient(0, 0, 0, HZ);
  o.sky.forEach(([t, col]) => d.addColorStop(t, col));
  g.fillStyle = d; g.fillRect(0, 0, W, H);
  if (o.stars) for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.6})`; const s = 1.3 + r() * 2; g.fillRect(r() * W, r() * HZ * 0.8, s, s); }
  const sx = X(o.sun.az), sy = HZ - o.sun.el / 93.6 * H;
  for (const dx of [-W, 0, W]) { /* drawn three times so it wraps cleanly */
    g.save(); g.translate(sx + dx, sy); g.scale(1.95, 1);
    const s = g.createRadialGradient(0, 0, 0, 0, 0, o.sun.spread);
    s.addColorStop(0, o.sun.glow); s.addColorStop(1, o.sun.glow.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = s; g.fillRect(-o.sun.spread, -o.sun.spread, o.sun.spread * 2, o.sun.spread * 2);
    if (o.sun.r) { g.scale(0.533, 1); g.fillStyle = o.sun.disc; g.beginPath(); g.arc(0, 0, o.sun.r * 1.25, 0, 7); g.fill(); } /* glow is wide, the sun itself is round */
    g.restore();
  }
  /* clouds: flat base, lit top */
  for (let i = 0; i < (o.clouds?.n || 0); i++) {
    const x = r() * W, y = HZ - 60 - r() * o.clouds.spread, k = 0.5 + r() * 1.1, n = 6 + (r() * 6 | 0);
    const puffs = Array.from({ length: n }, (_, j) => { const u = (j + 0.5) / n; return [(u - 0.5) * 420 * k, -Math.sin(u * Math.PI) * 46 * k * (0.5 + r() * 0.7), (32 + r() * 34) * k * Math.sin(u * Math.PI) + 10]; });
    for (const dx of [-W, 0, W]) {
      if (Math.abs(x + dx - W / 2) > W / 2 + 400) continue;
      g.save(); g.translate(x + dx, y); g.globalAlpha = o.clouds.alpha ?? 0.9;
      g.beginPath(); g.rect(-400 * k, -200 * k, 800 * k, 200 * k + 8); g.clip();
      const blob = (col, f) => { g.fillStyle = col; g.beginPath(); for (const q of puffs) { const [x, y, rx, ry] = f(q); g.moveTo(x + rx, y); g.ellipse(x, y, rx, ry, 0, 0, 7); } g.fill(); };
      blob(o.clouds.dark, ([a, b, q]) => [a, b, q * 1.9, q]); blob(o.clouds.light, ([a, b, q]) => [a - 6 * k, b - q * 0.22, q * 1.55, q * 0.72]);
      g.restore();
    }
  }
  if (o.bow) { /* rainbow: a ring of sky 42 degrees from the point opposite the sun, and a faint second one outside it, colours reversed */
    const D = Math.PI / 180, az = o.sun.az - 180, el = -o.sun.el * D, tint = ['255,70,60', '255,150,50', '255,228,90', '90,215,120', '70,150,255', '140,90,225'];
    const ring = (q, style, wide) => {
      g.strokeStyle = style; g.lineWidth = wide; g.beginPath();
      for (let k = -100; k <= 100; k += 2) { const a = Math.sin(el) * Math.cos(q * D) + Math.cos(el) * Math.sin(q * D) * Math.cos(k * D), e = Math.asin(a), h = az + Math.atan2(Math.sin(k * D) * Math.sin(q * D) * Math.cos(el), Math.cos(q * D) - Math.sin(el) * a) / D, x = (0.75 - h / 360) * W; if (k === -100) g.moveTo(x, HZ - e / D / 93.6 * H); else g.lineTo(x, HZ - e / D / 93.6 * H); }
      for (const dx of [-W, 0, W]) { g.save(); g.translate(dx, 0); g.stroke(); g.restore(); }
    };
    for (let i = 0; i < 6; i++) for (const d of [0.12, 0.38]) { ring(42.4 - (i + d) * 0.42, `rgba(${tint[i]},${o.bow})`, 4.4); ring(50.4 + (i + d) * 0.6, `rgba(${tint[i]},${o.bow * 0.28})`, 6.2); }
  }
  /* far skyline, painted at the horizon */
  const P = 512; /* px per 45 degrees */
  for (const L of o.skyline || []) {
    const a0 = L.from, a1 = L.to, w = Math.abs(a1 - a0) / 45 * P, x0 = X(a1);
    for (const dx of [-W, 0, W]) {
      if (x0 + dx > W || x0 + dx + w < 0) continue;
      const q = rng(L.seed || 1);
      g.save(); g.translate(x0 + dx, HZ + 3); g.fillStyle = L.color;
      if (L.kind === 'hills') {
        g.beginPath(); g.moveTo(0, 4);
        for (let i = 0; i <= 60; i++) { const u = i / 60, e = Math.min(1, u * 5, (1 - u) * 5); g.lineTo(u * w, -L.h * e * (0.45 + 0.3 * Math.sin(u * 9 + L.seed) + 0.25 * Math.sin(u * 23 + 2 * L.seed))); }
        g.lineTo(w, 4); g.fill();
      }
      for (let bx = 0; bx < w && L.kind !== 'hills' || (L.towers && bx < w);) {
        const u = bx / w, e = Math.min(1, u * 4, (1 - u) * 4), bw = 14 + q() * 26, tall = q() < 0.2 ? 1.7 : 1;
        const lift = L.kind === 'hills' ? L.h * e * 0.42 : 0, bh = L.h * (L.towers || 1) * e * (0.3 + q() * 0.6) * tall;
        g.fillStyle = L.color; g.fillRect(bx, -lift - bh, bw, bh + lift + 4);
        if (q() < 0.2) g.fillRect(bx + bw * 0.45, -lift - bh - 10, 2, 10);
        if (L.lights) for (let k = 0; k < bw * bh / 34; k++) { g.fillStyle = q() < 0.7 ? L.lights : '#ffe9bd'; g.globalAlpha = 0.35 + q() * 0.65; g.fillRect(bx + 2 + q() * (bw - 5), -lift - bh + 3 + q() * bh * 0.95, 2.4, 1.6); g.globalAlpha = 1; }
        bx += bw + (q() < 0.3 ? q() * 22 : 1);
      }
      g.restore();
    }
  }
  if (o.haze) { const z = g.createLinearGradient(0, HZ - 130, 0, HZ); z.addColorStop(0, o.haze + '00'); z.addColorStop(1, o.haze); g.fillStyle = z; g.fillRect(0, HZ - 130, W, 130); }
  g.fillStyle = o.sky[o.sky.length - 1][1]; if (o.haze) g.fillStyle = o.haze; g.fillRect(0, HZ + 4, W, H);
  const t = tex(c); t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  return t;
}

/* ---------- one atlas for every sign, plate and hoarding ---------- */
const atlas = { x: 0, y: 0, row: 0, map: {}, fresh: false };
let AC, AG;
const SZ = 2048;
export function slot(key, w, h, draw) {
  if (atlas.map[key]) return atlas.map[key];
  if (!AC) { [AC, AG] = canvas(SZ, SZ); }
  if (atlas.x + w + 4 > SZ) { atlas.x = 0; atlas.y += atlas.row + 4; atlas.row = 0; }
  if (atlas.y + h > SZ) throw new Error('sign atlas is full');
  AG.save(); AG.translate(atlas.x + 2, atlas.y + 2); AG.beginPath(); AG.rect(0, 0, w, h); AG.clip(); draw(AG, w, h); AG.restore();
  const r = { u0: (atlas.x + 3) / SZ, u1: (atlas.x + w + 1) / SZ, v1: 1 - (atlas.y + 3) / SZ, v0: 1 - (atlas.y + h + 1) / SZ, a: w / h };
  atlas.x += w + 4; atlas.row = Math.max(atlas.row, h); atlas.fresh = true;
  return (atlas.map[key] = r);
}
const say = (g, s, x, y, px, col, o = {}) => {
  g.fillStyle = col; g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; g.font = `${o.w || 700} ${px}px ${FONT}`;
  const max = o.max || 1e9, w = g.measureText(s).width;
  if (w > max) g.font = `${o.w || 700} ${px * max / w}px ${FONT}`;
  g.fillText(s, x, y + px * 0.06);
};

const ADS = [
  ['#d9252a', '#fff', 'गरमा गरम वडा पाव', 'Just Rs 20. Boost guaranteed.', '#f6b90f'],
  ['#f6b90f', '#24262b', 'Cutting chai', 'Half cup. Full speed.', '#d9252a'],
  ['#0f6e6a', '#fff', 'Chhatri House', 'Umbrellas. June to September.', '#f6b90f'],
  ['#f2f0ea', '#1d3f8f', 'Kaka Ice Gola', 'Kala khatta since 1974', '#d9252a'],
  ['#1d3f8f', '#fff', 'आईचा मसाला', "Aai's Masala. Tastes like home.", '#f6b90f'],
  ['#e8622a', '#fff', 'Fast Local', 'In cinemas Friday', '#24262b'],
  ['#7a1f4c', '#ffe3c2', 'Paithani Palace', 'Dadar West', '#f6b90f'],
  ['#24262b', '#f6b90f', 'Bhau Tyres', 'We have seen worse potholes', '#fff'],
];
export function signs() {
  const S = {};
  S.ads = ADS.map(([bg, ink, a, b, k], i) => slot('ad' + i, 380, 190, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = k; g.beginPath(); g.arc(w * 0.94, h * 0.1, 62, 0, 7); g.fill(); g.fillRect(0, h - 14, w, 14);
    say(g, a, w / 2, h * 0.42, 74, ink, { max: w * 0.88 }); say(g, b, w / 2, h * 0.74, 32, ink, { w: 500, max: w * 0.88 });
  }));
  S.horn = slot('horn', 256, 60, (g, w, h) => { g.fillStyle = '#f6b90f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b3171c'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); say(g, 'HORN OK PLEASE', w / 2, h / 2, 46, '#b3171c', { max: w - 34 }); });
  S.best = ['1 LTD  Mahim', '66  Sion', '132  Colaba', '203  Juhu', '505  Vashi', '33  Worli', 'मुंबई - महाड', 'मुंबई - पुणे', 'बोरीवली - विरार'].map((t, i) => slot('best' + i, 200, 44, (g, w, h) => { g.fillStyle = '#17181b'; g.fillRect(0, 0, w, h); say(g, t, w / 2, h / 2, 38, '#ffb02e', { max: 184 }); }));
  S.tanker = slot('tanker', 200, 60, (g, w, h) => { g.fillStyle = '#2f7fc1'; g.fillRect(0, 0, w, h); say(g, 'पाणी  WATER', w / 2, h / 2, 44, '#fff', { max: w - 24 }); });
  S.stop = slot('stop', 128, 60, (g, w, h) => { g.fillStyle = '#f6b90f'; g.fillRect(0, 0, w, h); say(g, 'STOP', w / 2, h / 2, 50, '#b3171c'); });
  S.shops = [['Sai Medical', '#f7f5ef', '#0f6b3c'], ['किराणा स्टोअर्स', '#f6b90f', '#7a1f1f'], ['Irani Cafe', '#7a1f1f', '#ffe3c2'], ['Mobile Point', '#1d3f8f', '#fff'], ['मिठाई घर', '#d9252a', '#fff3c0'], ['New Tailors', '#0f6e6a', '#fff'], ['Juice Centre', '#f28a1a', '#fff'], ['Xerox  Lamination', '#f7f5ef', '#1d3f8f'], ['Hardware', '#24262b', '#f6b90f'], ['सोने चांदी', '#5a1030', '#ffd772']].map(([n, bg, ink], i) => slot('shop' + i, 200, 44, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.fillRect(0, h - 4, w, 4); say(g, n, w / 2, h / 2 - 1, 36, ink, { max: 180 }); }));
  S.dhaba = slot('dhaba', 320, 64, (g, w, h) => { g.fillStyle = '#12924f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6b90f'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); say(g, 'HIGHWAY DHABA  ढाबा', w / 2, h / 2, 42, '#fff', { max: 296 }); });
  S.pump = slot('pump', 256, 44, (g, w, h) => { g.fillStyle = '#1d3f8f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f28a1a'; g.fillRect(0, h - 9, w, 9); say(g, 'पेट्रोल  PETROL', w / 2, h / 2 - 3, 36, '#fff'); });
  S.ghat = slot('ghat', 320, 92, (g, w, h) => { g.fillStyle = '#f6b90f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#17181b'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10); say(g, 'घाट  GHAT SECTION', w / 2, h * 0.34, 36, '#17181b', { max: 290 }); say(g, 'DRIVE SLOW', w / 2, h * 0.7, 34, '#b3171c'); });
  S.plate = {};
  S.stall = slot('stall', 256, 64, (g, w, h) => { g.fillStyle = '#d9252a'; g.fillRect(0, 0, w, h); say(g, 'वडा पाव  VADA PAV', w / 2, h / 2, 40, '#fff', { max: 236 }); });
  S.start = slot('start', 512, 96, (g, w, h) => { g.fillStyle = '#d9252a'; g.fillRect(0, 0, w, h); say(g, 'मुंबई रफ्तार  START', w / 2, h / 2, 74, '#fff', { max: w - 50 }); });
  S.finish = slot('finish', 512, 96, (g, w, h) => {
    for (let i = 0; i < 32; i++) for (let j = 0; j < 6; j++) { g.fillStyle = (i + j) % 2 ? '#17181b' : '#f7f5ef'; g.fillRect(i * 16, j * 16, 16, 16); }
    g.fillStyle = '#d9252a'; g.fillRect(110, 10, w - 220, h - 20); say(g, 'FINISH', w / 2, h / 2, 74, '#fff');
  });
  S.samr = slot('samr', 512, 64, (g, w, h) => { g.fillStyle = '#123f7a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f28a1a'; g.fillRect(0, h - 7, w, 7); say(g, 'समृद्धी महामार्ग  SAMRUDDHI MAHAMARG', w / 2, h / 2 - 3, 44, '#fff', { max: w - 36 }); });
  S.fast = slot('fast', 96, 60, (g, w, h) => { g.fillStyle = '#14181c'; g.fillRect(0, 0, w, h); say(g, 'FASTag', w / 2, 16, 24, '#ffc21a', { max: 84 }); g.fillStyle = '#3aff6a'; g.fillRect(w / 2 - 5, 27, 10, 14); g.beginPath(); g.moveTo(w / 2 - 15, 40); g.lineTo(w / 2 + 15, 40); g.lineTo(w / 2, 56); g.fill(); });
  S.next = slot('next', 512, 80, (g, w, h) => { g.fillStyle = '#ffc21a'; g.fillRect(0, 0, w, h); g.fillStyle = '#17181b'; for (let i = -1; i < 27; i++) for (const y of [0, h - 11]) { g.beginPath(); g.moveTo(i * 20, y + 11); g.lineTo(i * 20 + 10, y); g.lineTo(i * 20 + 20, y); g.lineTo(i * 20 + 10, y + 11); g.fill(); } say(g, 'पुढचा रस्ता  NEXT ROAD', w / 2, h / 2, 54, '#17181b', { max: w - 40 }); });
  S.chev = slot('chev', 128, 96, (g, w, h) => { g.fillStyle = '#17181b'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6b90f'; for (const x of [18, 66]) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x + 22, 10); g.lineTo(x + 46, 48); g.lineTo(x + 22, 86); g.lineTo(x, 86); g.lineTo(x + 24, 48); g.fill(); } });
  S.clock = slot('clock', 96, 96, (g, w) => { g.fillStyle = '#c9b48c'; g.fillRect(0, 0, w, w); g.fillStyle = '#fff8e6'; g.beginPath(); g.arc(48, 48, 40, 0, 7); g.fill(); g.strokeStyle = '#33291c'; g.lineWidth = 5; g.stroke(); g.beginPath(); g.moveTo(48, 48); g.lineTo(48, 20); g.moveTo(48, 48); g.lineTo(68, 56); g.stroke(); });
  return S;
}
export const plate = text => slot('p' + text, 128, 60, (g, w, h) => {
  g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, w, h); g.strokeStyle = '#17181b'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4);
  const [a, b] = text.split('|'); say(g, a, w / 2, h * 0.3, 30, '#17181b'); say(g, b, w / 2, h * 0.72, 30, '#17181b');
});
export const board = (en, mr) => slot('b' + en, 304, 92, (g, w, h) => {
  g.fillStyle = '#0f6b3c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f7f5ef'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
  say(g, mr, w / 2, h * 0.33, 38, '#fff', { max: w * 0.86 }); say(g, en, w / 2, h * 0.72, 37, '#fff', { max: w * 0.86, w: 500 });
});
let _at;
/* Sent to the GPU again only when something new was drawn. */
export const atlasTex = () => { if (!_at) _at = tex(AC); if (atlas.fresh) { atlas.fresh = false; _at.needsUpdate = true; } return _at; };
