// WHAT A HOLE IN THE FLOOR DOES. Bodies the player and enemies stop at, bullets and sight pass over; a dash that crosses one;
// and the way round for an enemy whose straight line would walk it into the edge. Only rooms with `pits` use any of this.
const SPEED = 950;

export class Pits {
  constructor(scene, rects) {
    this.scene = scene; scene.__pits = this; this.r = rects.map(([x, y, w, h]) => ({ x, y, r: x + w, b: y + h })); this.carry = null; this.dash = 0;
    const ph = scene.physics, g = this.group = ph.add.staticGroup();
    for (const [x, y, w, h] of rects) { const z = scene.add.zone(x + w / 2, y + h / 2, w, h); ph.add.existing(z, true); g.add(z); }
    this.cols = [ph.add.collider(scene.player, g, null, () => !scene.player.isDashing && !this.carry), ph.add.collider(scene.enemies, g)];
    const { w, h } = scene.roomSpec.bounds; scene.navGrid.build(w, h, [...scene.walls.getChildren(), ...g.getChildren()]);
  }
  inside(x, y, m = 0, n = m) { return this.r.some((q) => x > q.x - m && x < q.r + m && y > q.y - n && y < q.b + n); }
  // does walking from one point to the other cross a hole?
  // (`room`: how far its middle must stay from an edge; less when it already stands closer than that)
  crosses(x1, y1, x2, y2, room = 24) {
    const dx = x2 - x1, dy = y2 - y1;
    for (const q of this.r) { const m = Math.max(2, Math.min(room, Math.max(q.x - x1, x1 - q.r, q.y - y1, y1 - q.b) - 1)); let a = 0, b = 1, hit = true; for (const [p, d, lo, hi] of [[x1, dx, q.x - m, q.r + m], [y1, dy, q.y - m, q.b + m]]) { if (Math.abs(d) < 1e-6) { if (p <= lo || p >= hi) hit = false; continue; } let s = (lo - p) / d, t = (hi - p) / d; if (s > t) [s, t] = [t, s]; a = Math.max(a, s); b = Math.min(b, t); } if (hit && a < b) return true; }
    return false;
  }
  // where to walk now to get there in the end
  way(e, tx, ty, room) {
    const now = this.scene.time.now, was = e.__way; if (!was || now - was.at > 320 || now < was.at) e.__way = { at: now, path: this.scene.navGrid.findPath(e.x, e.y, tx, ty) };
    const p = e.__way.path; for (let i = p.length - 1; i > 0; i--) if (!this.crosses(e.x, e.y, p[i].x, p[i].y, room) && (!e._hasLOS || e._hasLOS(e.x, e.y, p[i].x, p[i].y))) return p[i];
    return p.find((n) => Math.hypot(n.x - e.x, n.y - e.y) > 30) || p[0] || { x: tx, y: ty };
  }
  tick(dt) {
    const s = this.scene, p = s.player, b = p?.body; if (s.boss !== this.boss) { this.boss = s.boss; if (s.boss) this.lead(s.boss); }
    if (s.boss?.active && s.boss.body) this.keepOut(s.boss); for (const e of s.enemies.getChildren()) if (e.isChampion) this.lead(e);
    if (!b || !p.active) return; if (p.isDashing) { this.dash = p.dashAngle; this.carry = null; return; }
    const hw = b.width / 2 + 2, hh = b.height / 2 + 2, cx = b.x + b.width / 2, cy = b.y + b.height / 2; if (!this.inside(cx, cy, hw - 3, hh - 3)) { this.carry = null; return; }
    if (!this.carry) { // the dash ended over the hole: it carries on to the far edge when that is near, and otherwise back to the closest
      const c = Math.cos(this.dash), q = Math.sin(this.dash); let to = null; for (let d = 6; d <= 150 && !to; d += 6) if (this.free(cx + c * d, cy + q * d, hw, hh)) to = [cx + c * d, cy + q * d];
      for (let d = 8; d <= 260 && !to; d += 8) for (let a = 0; a < 16 && !to; a++) { const X = cx + Math.cos(a / 8 * Math.PI) * d, Y = cy + Math.sin(a / 8 * Math.PI) * d; if (this.free(X, Y, hw, hh)) to = [X, Y]; } if (!to) return; this.carry = to; }
    const dx = this.carry[0] - cx, dy = this.carry[1] - cy, d = Math.hypot(dx, dy), k = Math.min(d, SPEED * dt / 1000); if (d < 0.5) { this.carry = null; return; } p.x += dx / d * k; p.y += dy / d * k; b.x += dx / d * k; b.y += dy / d * k;
  }
  // The boss and the champions walk by setting their own velocity. When a step toward the hero would end at an edge, it goes
  // round instead, at the speed they chose. A scripted move is never touched: it runs, and ends at the edge.
  lead(a) {
    if (a.__led) return; a.__led = true; const was = a.setVelocity, S = this.scene;
    a.setVelocity = function (x, y = x) {
      const P = S.__pits, p = S.player, room = this.body.width / 2 + 6, sp = Math.hypot(x, y); if (!P || this._performing || sp < 20 || sp > 420 || x * (p.x - this.x) + y * (p.y - this.y) <= 0 || !P.crosses(this.x, this.y, p.x, p.y, room)) return was.call(this, x, y);
      const n = P.way(this, p.x, p.y, room), d = Math.hypot(n.x - this.x, n.y - this.y) || 1; return was.call(this, (n.x - this.x) / d * sp, (n.y - this.y) / d * sp);
    };
  }
  // The boss's body changes size as he winds up, and Arcade throws a body that grew into an edge out of the FAR side. He is
  // held by hand: out by the shortest way.
  keepOut(a) {
    const b = a.body, l = b.x, t = b.y, r = l + b.width, m = t + b.height; for (const q of this.r) { const o = [r - q.x, q.r - l, m - q.y, q.b - t]; if (Math.min(...o) <= 0) continue; const k = o.indexOf(Math.min(...o)), d = o[k], dx = k === 0 ? -d : k === 1 ? d : 0, dy = k === 2 ? -d : k === 3 ? d : 0; a.x += dx; a.y += dy; b.x += dx; b.y += dy; }
  }
  free(x, y, hw, hh) { const { w, h } = this.scene.roomSpec.bounds; return x > hw && y > hh && x < w - hw && y < h - hh && !this.inside(x, y, hw, hh) && !this.scene.losRects.some((q) => x > q.x - hw && x < q.right + hw && y > q.y - hh && y < q.bottom + hh); }
  end() { if (this.scene.__pits === this) this.scene.__pits = null; for (const c of this.cols) if (c.world) c.destroy(); if (this.group.scene) this.group.destroy(true); }
}

/** An enemy walks around a hole its straight line would cross. Its own rules still choose where it wants to be. */
export function guide(e, pits) {
  const was = e?._moveToward; if (!was || e.__guided) return; e.__guided = true;
  e._moveToward = function (tx, ty, speed) { const P = pits(); if (!P || !P.crosses(this.x, this.y, tx, ty)) return was.call(this, tx, ty, speed); const n = P.way(this, tx, ty); was.call(this, n.x, n.y, speed); return Math.hypot(tx - this.x, ty - this.y); };
}
