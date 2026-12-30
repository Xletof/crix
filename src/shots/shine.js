// F1 — WHAT A STRONG LIGHT DOES TO THE ROOM. The Super is white-hot plasma: the deck under it shines, and whoever it passes is
// lit along the edge that faces it. Two pictures, both in whole cells, both made only of what is already on the screen:
//
//   THE DECK   is brushed steel. Which cells of it catch a light is fixed in the WORLD (a hash of the cell), so the grains stand
//              still and flare as the light goes over them, and they reach further toward the camera, as a light on metal does.
//              Under each pellet lies its own image, a gun's height below, broken by the same steel.
//   THE EDGES  a body's own picture, read once per frame of its sheet: the cells on the side of the light, white when it is
//              close, then rose, then red. Bodies, guns, cover and props alike.
//
// A light lives for one frame: whoever has one adds it again for the next.
import { readFrame } from '../systems/m1Paint.js';

const C = 4, TAU = Math.PI * 2, FACES = 16;
const DECK = [0xffeef0, 0xff9aa2, 0xf02436, 0xa01022];                    // near to far
const EDGE = [0xffffff, 0xffa8ac, 0xf02838, 0x8c1022];
const noise = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// the cells of one picture that face one of sixteen ways: [x, y, length of the run, 1 when it lies behind the outline]
const cache = new Map();
function edges(g, id, h) {
  const key = `${id}/${h}`; let r = cache.get(key); if (r) return r;
  const a = (h / FACES) * TAU, dx = Math.round(Math.cos(a) * 1.2), dy = Math.round(Math.sin(a) * 1.2), on = (x, y) => x >= 0 && y >= 0 && x < g.w && y < g.h && g.at(x, y), out = [];
  for (let y = 0; y < g.h; y++) for (let x = 0, run = -1, was = 0; x <= g.w; x++) {
    const k = x < g.w && on(x, y) ? (!on(x + dx, y + dy) ? 1 : !on(x + 2 * dx, y + 2 * dy) ? 2 : 0) : 0;
    if (k === was) continue;
    if (was) out.push(run, y, x - run, was - 1);
    run = x; was = k;
  }
  cache.set(key, (r = Int16Array.from(out)));
  return r;
}

export class Shine {
  constructor(shots) { this.shots = shots; this.scene = shots.scene; this.lights = []; this.cells = new Map(); this.stats = { grains: 0, lit: 0 }; }
  /** A light over (x, y) on the floor, for this frame. `r` how far it reaches in px, `k` how strong it is, 0..1. */
  add(x, y, r, k = 1) { this.lights.push({ x, y, r, k }); }

  draw(low) {
    const L = this.lights;
    if (!L.length) return;
    if (!low) this._deck(L);
    this._edges(L, low);
    L.length = 0;
  }
  // every cell belongs to the light that is strongest there, so five pellets close together are one blaze and not five
  _deck(L) {
    const g = this.shots.gfx(5.4), F = 0.62;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const l of L) { const R = l.r * F; x0 = Math.min(x0, l.x - R); x1 = Math.max(x1, l.x + R); y0 = Math.min(y0, l.y - R * 0.45); y1 = Math.max(y1, l.y + R * 0.8); }
    x0 = Math.floor(x0 / C); x1 = Math.ceil(x1 / C); y0 = Math.floor(y0 / C); y1 = Math.ceil(y1 / C);
    const by = [[], [], [], []];
    for (let Y = y0; Y <= y1; Y++) {
      const keen = noise(Y, 7); if (keen > 0.72) continue;                         // whole rows of it are dull
      const at = Math.floor(noise(Y, 11) * 6), len = 3 + Math.floor(noise(Y, 5) * 4);
      for (let q = Math.floor((x0 - at) / len); q * len + at <= x1; q++) {
        const n = noise(q * 31 + 3, Y), X = q * len + at, w = 1 + Math.floor(noise(q, Y * 17 + 1) * (len - 1)); let v = 0;
        for (const l of L) { const cy = (Y + 0.5) * C, dx = ((X + w / 2) * C - l.x) / (l.r * F), dy = (cy - l.y) / (l.r * (cy > l.y ? 0.8 : 0.45) * F), u = (1 - Math.hypot(dx, dy)) * l.k; if (u > v) v = u; }
        if (n > v * 0.8) continue;
        by[v > 0.74 ? 0 : v > 0.52 ? 1 : v > 0.28 ? 2 : 3].push(X, Y, w);
      }
    }
    for (let i = 0; i < 4; i++) { if (!by[i].length) continue; g.fillStyle(DECK[i], [0.8, 0.7, 0.55, 0.42][i]); for (let k = 0; k < by[i].length; k += 3) g.fillRect(by[i][k] * C, by[i][k + 1] * C, by[i][k + 2] * C, C); this.stats.grains += by[i].length / 3; }
  }
  _best(L, x, y) {
    let b = null, u = 0;
    for (const l of L) { const v = (1 - Math.hypot(l.x - x, l.y - y) / l.r) * l.k; if (v > u) { u = v; b = l; } }
    return b && u > 0.06 ? [b, u] : null;
  }
  _edges(L, low) {
    const s = this.scene, who = [s.player, s.boss, ...s.enemies.getChildren()];
    for (const e of who) {
      if (!e?.active || !e.visible || !e.frame || e.tintFill || e.isCropped || e.alpha < 0.5) continue;
      this._body(L, e, e.y);
      const w = e.weaponSprite;                                             // a gun, when it stands on the grid (src/models/arms.js)
      if (!low && w?.active && w.visible && w.alpha && !w.rotation && !w.tintFill) this._body(L, w, w.y);
    }
    if (low) return;
    const W = globalThis.__crixWorld?.view(), sheet = W?.data?.sheet;                            // the living arenas' objects: their picture is in one sheet
    if (sheet) for (const p of W.solids) {
      if (!p.im.visible || p.k < 0.99) continue;
      const cx = (p.x0 + p.x1) / 2, cy = p.z - 26, b = this._best(L, Math.max(p.x0, Math.min(p.x1, L[0].x)), cy); if (!b) continue;
      const q = p.p; p.cells ||= { w: q.w, h: q.h, at: (x, y) => sheet.px[((q.fy + y) * sheet.w + q.fx + x) * 4 + 3] > 127 };
      this._paint(p.cells, `${W.data.id}/${q.fx}/${q.fy}`, b[0].x - cx, b[0].y - cy, b[1] * 0.8, p.x0, p.y0, C, C, false, p.im.depth + 0.35, b[0], (p.y1 - p.y0) / 2);
    }
  }
  _body(L, o, y) {
    const b = this._best(L, o.x, y); if (!b) return;
    const tx = o.texture, fr = o.frame, g = tx._raster?.g || C, cut = fr.data?.cut; if (!cut || cut.w % g || cut.h % g) return;
    const id = `${tx.key}/${fr.name}`; let cells = this.cells.get(id);
    if (!cells) { const q = readFrame(this.scene, tx.key, fr.name, g); this.cells.set(id, (cells = { w: q.w, h: q.h, at: (i, j) => q.c[j * q.w + i] >>> 24 > 127 })); }
    const sx = o.displayWidth / cells.w, sy = o.displayHeight / cells.h;
    this._paint(cells, id, b[0].x - o.x, b[0].y - y, b[1], o.x - o.displayWidth * o.originX, o.y - o.displayHeight * o.originY, sx, sy, o.flipX, o.depth + 0.02, null, 0);
    this.stats.lit++;
  }
  _paint(cells, id, dx, dy, u, x, y, sx, sy, flip, depth, near, half) {
    const h = ((Math.round((Math.atan2(dy, flip ? -dx : dx) / TAU) * FACES) % FACES) + FACES) % FACES, r = edges(cells, id, h), g = this.shots.gfx(depth);
    // the cell behind the outline takes the light; the outline itself only warms, so the body keeps its shape
    for (let deep = 1; deep >= 0; deep--) {
      const q = u - (deep ? 0 : 0.36); if (q <= 0) continue;
      g.fillStyle(EDGE[q > 0.55 ? 0 : q > 0.36 ? 1 : q > 0.16 ? 2 : 3], 1);
      for (let k = 0; k < r.length; k += 4) {
        if (r[k + 3] !== deep) continue;
        const cx = flip ? cells.w - r[k] - r[k + 2] : r[k], X = x + cx * sx, Y = y + r[k + 1] * sy;
        if (near && Math.hypot(X - near.x, Y + half - near.y) > near.r * 0.8) continue;       // a long wall is lit where the light is, not all along
        g.fillRect(X, Y, r[k + 2] * sx, sy);
      }
    }
  }
}

/** A thread of plasma from a to b: never the same way twice, one cell wide with white in it. `seed` changes with the beat. */
export function arc(g, ax, ay, bx, by, seed, wild = 0.22, cols = EDGE) {
  const d = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.round(d / 18)), px = -(by - ay) / (d || 1), py = (bx - ax) / (d || 1);
  let X = ax, Y = ay;
  for (let i = 1; i <= n; i++) {
    const t = i / n, w = i < n ? (noise(i * 13 + 1, seed) - 0.5) * 2 * wild * d * Math.sin(t * Math.PI) + (noise(i * 7 + 5, seed) - 0.5) * 14 : 0, x = ax + (bx - ax) * t + px * w, y = ay + (by - ay) * t + py * w;
    const m = Math.max(1, Math.ceil(Math.max(Math.abs(x - X), Math.abs(y - Y)) / C));
    for (let k = 0; k < m; k++) { const u = k / m; g.fillStyle(noise(i, seed + k) < 0.55 ? cols[0] : cols[1], 1); g.fillRect(Math.floor((X + (x - X) * u) / C) * C, Math.floor((Y + (y - Y) * u) / C) * C, C, C); }
    X = x; Y = y;
  }
}
