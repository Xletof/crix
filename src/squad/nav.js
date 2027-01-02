// THE WAY ROUND (`?gunners=g2`). Exact shortest walks for a round body among the room's upright boxes and holes in the floor.
//
// What was wrong with what there was: a fighter in his band only ever looked for STRAIGHT walks, and asked sight whether a walk was
// clear. Behind a container no straight walk exists; over a hole sight is free and the floor is not. The 80 px grid beside it knows one
// body size and cannot say how far anything is.
//
// So: grow every box by the body, and a shortest walk only ever bends at a grown box's corner. A room has 30 to 60 such corners. Which
// of them a walk can go between is worked out when the room is entered; after that a walk from anywhere to anywhere is the first
// corner he can see, the last corner that sees the goal, and one number looked up between them. No steps, no cells, no failure to be
// caught later: if there is a way, it is found, and it is the shortest.
//
// Pure: no Phaser, no scene, no random numbers. Distances in px.

const GROW = 1;     // px of air between a walking body and a box it passes...
const TURN = 2;     // ...and at the corner it turns round
const SLACK = 8;    // ...and how far off a corner's own line he may stand, pressed to a wall, and still need it
const EDGE = 36;    // px his middle stays from the room's edge (the frozen `_standable` margin)

export class Nav {
  /** `solid`: boxes that stop a body and a bullet. `holes`: boxes that stop only a body. Each { x, y, r, b }. `radius`: the body. */
  constructor(solid, holes, w, h, radius) {
    this.w = w; this.h = h; this.g = radius + GROW; this.m = Math.max(EDGE, radius + 4);
    const all = [...solid, ...holes]; this.k = all.length; this.s = solid.length;
    const B = this.B = new Float64Array(all.length * 4); all.forEach((q, i) => { B[i * 4] = q.x; B[i * 4 + 1] = q.y; B[i * 4 + 2] = q.r; B[i * 4 + 3] = q.b; });
    const X = [], Y = [], S = [], o = radius + TURN;
    for (const q of all) for (const [x, y, s] of [[q.x - o, q.y - o, 1], [q.r + o, q.y - o, -1], [q.r + o, q.b + o, 1], [q.x - o, q.b + o, -1]]) if (this.free(x, y)) { X.push(x); Y.push(y); S.push(s); }
    const n = this.n = X.length; this.X = Float64Array.from(X); this.Y = Float64Array.from(Y); this.S = Int8Array.from(S);     // S: which diagonal the box lies on
    // which corners a walk can go between: in sight of each other, and both of them turned round rather than run into
    const E = this.E = []; for (let i = 0; i < n; i++) E.push([]);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = X[j] - X[i], dy = Y[j] - Y[i]; if (ahead(dx, dy, S[i]) || ahead(dx, dy, S[j]) || !this.clear(X[i], Y[i], X[j], Y[j])) continue; const d = Math.sqrt(dx * dx + dy * dy); E[i].push(j, d); E[j].push(i, d); }
    this.D = new Float64Array(n * n).fill(Infinity); this.N = new Int16Array(n * n).fill(-1); this.done = new Uint8Array(n); this.L = [];     // from corner to corner: how far, and the corner before the last (`row`)
    this.F = new Float64Array(n); this.V = new Int16Array(n);     // from where he stands: how far each corner is, and which one comes first
    this.fx = this.fy = NaN; this.last = -1; this.ready = false;
  }

  /** May a body stand with its middle here? */
  free(x, y) {
    const { B, g, m } = this; if (x < m || y < m || x > this.w - m || y > this.h - m) return false;
    for (let i = 0, e = this.k * 4; i < e; i += 4) if (x > B[i] - g && x < B[i + 2] + g && y > B[i + 1] - g && y < B[i + 3] + g) return false;
    return true;
  }

  /** Can the body walk straight from a to b? A body already closer to a box than it would choose to walk may still slide along it or leave it, and one put down inside a box (some waves do that) walks out of it. */
  clear(ax, ay, bx, by) {
    const { B, g } = this, dx = bx - ax, dy = by - ay, lx = dx < 0 ? bx : ax, hx = dx < 0 ? ax : bx, ly = dy < 0 ? by : ay, hy = dy < 0 ? ay : by;
    for (let i = 0, e = this.k * 4; i < e; i += 4) {
      const l = B[i], t = B[i + 1], r = B[i + 2], b = B[i + 3]; if (hx <= l - g || lx >= r + g || hy <= t - g || ly >= b + g) continue;
      const c = Math.max(l - ax, ax - r, t - ay, ay - b); if (c < 0) continue; const q = c < g ? c - 0.01 : g; if (crosses(ax, ay, dx, dy, l - q, t - q, r + q, b + q)) return false;
    }
    return true;
  }

  /** The fire gate's own question (`Enemy._hasLOS`), answer for answer and edge for edge (Phaser's LineToRectangle): holes are no cover, and nobody is blinded by a box he or his target stands in. */
  sight(ax, ay, bx, by) {
    const B = this.B, dx = bx - ax, dy = by - ay, lx = dx < 0 ? bx : ax, hx = dx < 0 ? ax : bx, ly = dy < 0 ? by : ay, hy = dy < 0 ? ay : by;
    for (let i = 0, e = this.s * 4; i < e; i += 4) {
      const l = B[i], t = B[i + 1], r = B[i + 2], b = B[i + 3]; if (hx < l || lx > r || hy < t || ly > b) continue;
      if ((ax >= l && ax <= r && ay >= t && ay <= b) || (bx >= l && bx <= r && by >= t && by <= b)) continue;
      let q;
      if (ax < l && bx >= l) { q = ay + dy * (l - ax) / dx; if (q > t && q <= b) return false; } else if (ax > r && bx <= r) { q = ay + dy * (r - ax) / dx; if (q >= t && q <= b) return false; }
      if (ay < t && by >= t) { q = ax + dx * (t - ay) / dy; if (q >= l && q <= r) return false; } else if (ay > b && by <= b) { q = ax + dx * (b - ay) / dy; if (q >= l && q <= r) return false; }
    }
    return true;
  }

  /** Stand here: where `far` and `way` answer from. Free; the corners are looked at when a straight walk is not enough. */
  from(x, y) { if (x !== this.fx || y !== this.fy) { this.fx = x; this.fy = y; this.ready = false; } return this; }

  // Every walk out of one corner, worked out the first time somebody stands in sight of it.
  row(i) {
    const { n, E, D, N, L } = this, o = i * n; this.done[i] = 1; D[o + i] = 0; N[o + i] = i; L.length = 0; L.push(i);
    for (let k = 0; k < L.length; k++) { const c = L[k], e = E[c], d = D[o + c]; for (let q = 0; q < e.length; q += 2) { const j = e[q], t = d + e[q + 1]; if (t < D[o + j] - 1e-9) { D[o + j] = t; N[o + j] = c; L.push(j); } } }
  }

  // A shortest walk touches a corner only to wrap round its box, so a corner whose box lies straight ahead or straight behind is no use (`ahead`).
  reach() {
    const { n, X, Y, S, D, F, V, fx, fy } = this; F.fill(Infinity); this.ready = true;
    for (let i = 0; i < n; i++) { const dx = X[i] - fx, dy = Y[i] - fy; if (ahead(dx, dy, S[i]) || !this.clear(fx, fy, X[i], Y[i])) continue; if (!this.done[i]) this.row(i); const d = Math.sqrt(dx * dx + dy * dy); for (let j = 0, o = i * n; j < n; j++) { const t = d + D[o + j]; if (t < F[j]) { F[j] = t; V[j] = i; } } }
  }

  /** How far to walk to a free point, or Infinity when that is not under `max`. Leaves in `last` the corner that sees it (-1: straight). */
  far(x, y, max = Infinity) {
    const dx0 = x - this.fx, dy0 = y - this.fy, s = Math.sqrt(dx0 * dx0 + dy0 * dy0); this.last = -1; if (s >= max) return Infinity; if (this.clear(this.fx, this.fy, x, y)) return s;
    if (!this.ready) this.reach(); const { n, X, Y, S, F } = this; let best = max, z = -1;
    for (let i = 0; i < n; i++) { if (F[i] >= best) continue; const dx = X[i] - x, dy = Y[i] - y; if (ahead(dx, dy, S[i])) continue; const d = F[i] + Math.sqrt(dx * dx + dy * dy); if (d < best && this.clear(x, y, X[i], Y[i])) { best = d; z = i; } }
    this.last = z; return z < 0 ? Infinity : best;
  }

  /** The walk itself, [x, y, x, y, …] with the goal last, or null. */
  way(x, y) {
    if (this.far(x, y) === Infinity) return null; const out = [x, y]; let i = this.last; if (i >= 0) for (const a = this.V[i], o = a * this.n; ; i = this.N[o + i]) { out.unshift(this.X[i], this.Y[i]); if (i === a) break; }
    return out;
  }
}

const ahead = (dx, dy, s) => dx * dy * s > 0 && (dx > SLACK || dx < -SLACK) && (dy > SLACK || dy < -SLACK);

// does the segment pass through the open box? (the slab test)
function crosses(ax, ay, dx, dy, l, t, r, b) {
  let a = 0, z = 1;
  if (dx === 0) { if (ax <= l || ax >= r) return false; } else { const k = 1 / dx; let p = (l - ax) * k, q = (r - ax) * k; if (p > q) { const s = p; p = q; q = s; } if (p > a) a = p; if (q < z) z = q; if (a >= z) return false; }
  if (dy === 0) return ay > t && ay < b; const k = 1 / dy; let p = (t - ay) * k, q = (b - ay) * k; if (p > q) { const s = p; p = q; q = s; } if (p > a) a = p; if (q < z) z = q; return a < z;
}
