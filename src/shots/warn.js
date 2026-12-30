// F1 — WHAT COMES BEFORE THE SHOT: the marksman's sight line, and the ring under everyone who can fire. Both are smooth
// strokes in the shipped game; here they are cells. Same place, same colours, same moments.
import Phaser from 'phaser';

const C = 4, LINE = 7;                                                    // Phaser's LINE_STYLE command in a drawing's list
const mix = (a, b, t) => [16, 8, 0].reduce((o, s) => o | Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t) << s, 0);

export class Warnings {
  constructor(shots) { this.shots = shots; this.scene = shots.scene; this.rings = new WeakMap(); this.stats = { lines: 0, rings: 0 }; }
  destroy() {}
  draw(low) {
    const s = this.scene, S = this.shots;
    for (const e of s.enemies.getChildren()) {
      if (!e.active || !e.alive) continue;
      if (e.laser?.visible && e._charging && e.laser.commandBuffer.length) { S.hide(e.laser); this._sight(e); }
    }
  }
  _sight(e) {
    const S = this.shots, w = S._gun(e), a = e._lockAngle, c = Math.cos(a), s = Math.sin(a), locked = e._chargeMs <= e.cfg.lockMs, P = this.scene.player, m = w ? S.tip(w) : { x: e.x, y: e.y };
    // from the barrel to the first wall, its reach, or him
    const from = (m.x - e.x) * c + (m.y - e.y) * s, f = S._face(e.x, e.y, c, s, e.cfg.bulletRange), end = f ? (f[0] - e.x) * c + (f[1] - e.y) * s : e.cfg.bulletRange;
    const off = -(m.x - e.x) * s + (m.y - e.y) * c, join = 130 + Math.abs(off) * 2.5, g = S.gfx(e.y - 1), t = S.clock, major = Math.max(Math.abs(c), Math.abs(s)), n = Math.floor((end - from) * major / C), step = C / major;
    const blink = locked && Math.floor(t / 40) & 1, walk = Math.floor(t / 34);
    this.stats.lines++;
    let col = -1;
    for (let i = 1; i < n; i++) {
      const d = from + i * step, k = Math.max(0, 1 - (d - from) / join), x = Math.floor((e.x + c * d - s * off * k) / C) * C, y = Math.floor((e.y + s * d + c * off * k) / C) * C;
      let v;
      if (locked) v = blink && (i + walk) % 9 < 3 ? 0xffd8c8 : 0xff3a28;
      else { const q = (((i - walk) % 6) + 6) % 6; if (q > 2) continue; v = q === 2 ? 0xe0402e : 0x8e2430; }
      if (v !== col) { g.fillStyle(v, 1); col = v; }
      g.fillRect(x, y, C, C);
    }
    // where it lies on him
    const d = (P.x - e.x) * c + (P.y - 4 - e.y) * s, side = Math.abs(-(P.x - e.x) * s + (P.y - 4 - e.y) * c);
    if (d > from && d < end && side < 26) {
      const x = Math.floor((e.x + c * d) / C) * C, y = Math.floor((e.y + s * d) / C) * C, r = locked ? 2 : 3, h = S.gfx(P.y + 13);
      h.fillStyle(locked ? 0xff3a28 : 0xc03038, 1);
      for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) h.fillRect(x + i * r * C - (i < 0 ? C : 0), y + j * r * C - (j < 0 ? C : 0), i ? 2 * C : C, j ? 2 * C : C);
      if (locked) { h.fillStyle(0xffffff, 1); h.fillRect(x, y, C, C); }
    }
  }
}

