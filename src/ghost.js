/* A recorded run, small enough to travel inside a link: where the bike was at every whole second.
   Also reads and writes challenge links. Pure: no DOM, so the tests can run it.
   Only letters, digits and dots go in the link, because chat apps cut links at anything else. */
const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', TOP = ABC.length - 1;
const LONG = 1.15, WIDE = 7.5; /* metres per step along the road, and the furthest a bike gets from the middle */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* trail: [s, x] at 1 s, 2 s, 3 s... Rounding is carried forward, so it never adds up. */
export function packRun(trail) {
  let was = 0, out = '';
  for (const [s, x] of trail) { const d = clamp(Math.round(s / LONG) - was, 0, TOP); was += d; out += ABC[d] + ABC[Math.round((clamp(x, -WIDE, WIDE) / WIDE + 1) / 2 * TOP)]; }
  return out;
}

export class Ghost {
  /* Returns null for anything that is not a believable run of this road. */
  static read(run, time, len) {
    if (typeof run !== 'string' || !(time > 20 && time < 900) || !/^([0-9A-Za-z]{2})+$/.test(run) || Math.abs(run.length / 2 - time + 0.5) > 0.6) return null;
    const g = new Ghost(); g.time = time; g.len = len; g.s = [0]; g.x = [0];
    for (let i = 0; i < run.length; i += 2) { g.s.push(g.s[g.s.length - 1] + ABC.indexOf(run[i]) * LONG); g.x.push((ABC.indexOf(run[i + 1]) / TOP * 2 - 1) * WIDE); }
    const end = g.s[g.s.length - 1]; return end > len + 2 || end < len - 80 ? null : g;
  }
  /* Position and speed at time t, on a smooth curve through the samples. */
  at(t, out = {}) {
    const n = this.s.length - 1, i = Math.floor(clamp(t, 0, this.time)), { s, x } = this;
    if (i >= n) { /* the last part-second, then roll on past the line */
      const v = Math.max(12, s[n] - s[n - 1]), left = this.time - n, u = left > 0.02 ? Math.min(1, (t - n) / left) : 1;
      out.s = s[n] + (this.len - s[n]) * u + Math.max(0, t - this.time) * v * 0.6; out.x = x[n]; out.v = v; out.vx = 0; return out;
    }
    const u = clamp(t - i, 0, 1), curve = a => { const p = a[Math.max(0, i - 1)], q = a[i], r = a[i + 1], w = a[Math.min(n, i + 2)], A = 2 * q - 2 * r + (r - p + w - q) / 2, B = 3 * r - 3 * q - (r - p) - (w - q) / 2, C = (r - p) / 2; return [q + u * (C + u * (B + u * A)), C + u * (2 * B + 3 * A * u)]; };
    [out.s, out.v] = curve(s); [out.x, out.vx] = curve(x); out.v = Math.max(0, out.v); return out;
  }
  /* When the ghost passed this point of the road. */
  when(s) {
    const a = this.s, n = a.length - 1; if (s >= a[n]) return n + (this.time - n) * Math.min(1, (s - a[n]) / Math.max(0.5, this.len - a[n]));
    let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m] <= s) lo = m; else hi = m; } return lo + (s - a[lo]) / Math.max(0.01, a[hi] - a[lo]);
  }
}

export const cleanName = s => [...String(s ?? '').normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 12).join('').trim();
export const hex = s => Array.from(new TextEncoder().encode(s), b => b.toString(16).padStart(2, '0')).join('');
export const unhex = h => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(h.match(/../g) || [], b => parseInt(b, 16)));

/* 1.route.bike.seed.time.name.run  The leading 1 is the version: raise it when a change to the road, traffic or bikes makes old challenges unfair. */
export const packDuel = d => ['1', d.route, d.bike, (d.seed >>> 0).toString(36), Math.round(d.time * 100).toString(36), hex(cleanName(d.name)) || '0', d.run].join('.');
export function readDuel(code, routes, bikes, length) {
  try {
    if (typeof code !== 'string' || code.length > 3000) return null;
    const [v, route, bike, seed, time, name, run, more] = code.split('.'); if (v !== '1' || more !== undefined) return null;
    const r = routes.find(q => q.id === route), b = bikes.find(q => q.id === bike), t = parseInt(time, 36) / 100, n = /^[0-9a-z]{1,7}$/.test(seed) ? parseInt(seed, 36) >>> 0 : NaN;
    if (!r || !b || !Number.isFinite(n)) return null;
    const ghost = Ghost.read(run, t, length(r)); return ghost && { code, route: r, bike: b, seed: n, time: t, name: cleanName(name === '0' ? '' : unhex(name)) || 'A friend', ghost };
  } catch { return null; }
}
