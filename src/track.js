/* The road as a sampled centre line. Everything in the game lives at (s, x):
   s metres along the road, x metres right of the middle of your carriageway. */
export const STEP = 5;
export const LANE = 3.4;
export const PRE = 200;
export const POST = 900;

export class Track {
  constructor(route) {
    /* loop: the far end joins the start, and s keeps counting up lap after lap. */
    this.route = route; const loop = this.loop = !!route.loop, pre = this.pre = loop ? 0 : PRE;
    this.len = route.sections.reduce((a, s) => a + s.len, 0);
    this.half = (route.lanes * LANE) / 2 + 0.5;
    const n = Math.round((pre + this.len + (loop ? 0 : POST)) / STEP) + 1;
    this.n = n;
    this.px = new Float32Array(n); this.py = new Float32Array(n); this.pz = new Float32Array(n);
    this.ph = new Float32Array(n); this.pk = new Float32Array(n);
    let x = 0, z = 0, h = 0;
    for (let i = 0; i < n; i++) {
      const { k, y } = this.shape(i * STEP - pre);
      this.px[i] = x; this.py[i] = y; this.pz[i] = z; this.ph[i] = h; this.pk[i] = k;
      h += k * STEP;
      x += Math.sin(h) * STEP; z -= Math.cos(h) * STEP;
    }
    if (loop) { /* whatever is left over at the join is shared out along the lap */
      const e = n - 1, dx = this.px[e], dz = this.pz[e], dh = this.ph[e] - Math.sign(this.ph[e]) * Math.PI * 2; this.turn = this.ph[e] - dh;
      for (let i = 0; i < n; i++) { const t = i / e; this.px[i] -= dx * t; this.pz[i] -= dz * t; this.ph[i] -= dh * t; }
    }
  }

  /* Curvature eases in and out of each section, so there are no kinks. */
  shape(s) {
    let at = 0, y = 0;
    for (const c of this.route.sections) {
      if (s < at + c.len) {
        const t = Math.max(0, (s - at) / c.len);
        const k = ((c.turn || 0) * Math.PI / 180 / c.len) * (1 - Math.cos(2 * Math.PI * t));
        return { k, y: y + (c.rise || 0) * t * t * (3 - 2 * t) };
      }
      at += c.len; y += c.rise || 0;
    }
    return { k: 0, y };
  }

  at(s, out = {}) {
    const lap = this.loop ? Math.floor(s / this.len) : 0;
    const f = Math.min(this.n - 1.001, Math.max(0, (s - lap * this.len + this.pre) / STEP));
    const i = f | 0, t = f - i, j = i + 1;
    const mix = a => a[i] + (a[j] - a[i]) * t;
    out.x = mix(this.px); out.y = mix(this.py); out.z = mix(this.pz);
    out.h = mix(this.ph); out.k = mix(this.pk);
    if (lap) out.h += this.turn * lap;
    out.slope = (this.py[j] - this.py[i]) / STEP;
    return out;
  }

  /* World position of (s, x, y above the road). */
  pos(s, x, y = 0, out = {}) {
    this.at(s, out);
    const cx = out.x, cz = out.z;
    out.x = cx + Math.cos(out.h) * x;
    out.z = cz + Math.sin(out.h) * x;
    out.y += y;
    return out;
  }

  laneX(i) { return -this.half + 0.5 + LANE * (i + 0.5); }
}
