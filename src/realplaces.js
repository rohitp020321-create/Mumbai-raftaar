/* Landmarks and one-off things for the remade roads. The old recipes still say where each one stands; these put the models down. Mixed into RealRoad. */
import * as THREE from '../vendor/three.js';

const PI = Math.PI, AT = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

export const PLACES = {
  /* A model with its front towards the road, x metres behind the spot the recipe chose, y up, z along. turn: its own facing, if not the road's. */
  landmark(name, b, x = 0, y = 0, z = 0, { turn = this.hand < 0 ? PI : 0, size = 1, room = true } = {}) { const g = this.store.city[name]; if (!g) return null; const m = this.putAt(b.solid, 0, 0, 0, turn, size).multiply(AT(x, y, z)); this.home(name, m); const [W, D] = g[0].userData.plan; if (room) this.claim(m, D / 2, Math.hypot(W, D) * 0.5); return m; },

  /* ---------- South Mumbai ---------- */
  gateway(b) { this.landmark('pgate', b, -6.5, 0, 0, { turn: PI / 2 }); },
  hotel(b) { this.landmark('pgrand', b, -10); this.landmark('pannexe', b, -3, 0, 72); },
  clockTower(b) { this.landmark('pclock', b, -15); },
  domedHall(b) { this.landmark('pdome', b, -13); },
  fountain(b) { this.landmark('pfount', b); },
  csmt(b) { this.landmark('pterm', b, -11); },
};
