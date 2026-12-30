// Z1 — SOMEONE IS COMING THROUGH HERE. The shipped mark is a red ring that swells and fades for 600 ms where the next enemy
// will stand. This is the same mark on the same clock, made to say WHEN: four red brackets on the deck close on the spot, the
// floor between them heats from the rim inwards, and the last beat is white. It is read from the shipped drawing's own tween.
import { noise } from './field.js';

const C = 4, MS = 600;

export class Gates {
  constructor(z) { this.z = z; this.live = []; this.stats = { marks: 0 }; }
  seams(wrap) {
    const me = this, z = this.z;
    wrap(z.scene, 'spawnAtGate', (o) => function (...a) { return z._adding(() => o.apply(this, a), (g) => { if (g.depth === 6) { me.live.push(g); me.stats.marks++; } }); });
  }
  draw() {
    const L = this.live;
    for (let i = L.length - 1; i >= 0; i--) if (!L[i].active) L.splice(i, 1);
    for (const g of L) {
      if (!g.visible) continue; this.z.hide(g);
      const k = Math.min(1, Math.max(0, (g.scaleX - 0.4) / 0.85)), t = 1 - Math.cbrt(1 - k), q = this.z.gfx(6), X = Math.round(g.x / C), Y = Math.round(g.y / C) + 6, white = t > 0.86, tick = Math.floor((t * MS) / 60);
      const put = (i, j, w, h, c, a = 1) => { q.fillStyle(c, a); q.fillRect((X + i) * C, (Y + j) * C, w * C, h * C); };
      const rx = Math.round(14 - 5 * t), ry = Math.round(rx * 0.6), arm = 4;
      // the floor between them, hot from the rim inwards
      for (let j = -5; j <= 5; j++) for (let i = -8; i <= 8; i++) {
        const d = Math.hypot(i / 8.5, j / 5.2); if (d > 1) continue;
        const e = d - (1 - t * 1.15); if (e < 0 && ((i + j) & 1 || d < 0.9)) continue;
        put(i, j, 1, 1, white ? (e > 0.5 ? 0xffffff : 0xffc8b0) : e < 0.16 ? 0xffb070 : noise((i + 40) * 97 + j, tick) < 0.12 ? 0xff7a40 : (i + j) & 1 ? 0x8c1a1c : 0x5a1016, white ? 1 : 0.85);
      }
      // the brackets, over the dark cells that cut them out of the deck
      const c = white ? 0xffffff : tick & 1 ? 0xff5a48 : 0xff3030;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const x = sx * rx, y = sy * ry, x0 = sx < 0 ? x : x - arm + 1, y0 = sy < 0 ? y : y - 2;
        put(x0 - 1, y - 1, arm + 2, 3, 0x07070b, 0.8); put(x - 1, y0 - 1, 3, 5, 0x07070b, 0.8);
        put(x0, y, arm, 1, c); put(x, y0, 1, 3, c);
      }
    }
  }
}
