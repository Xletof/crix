// THE WALK (`?feel=f1|f2`): puts his new feet on the player. Player.preUpdate hands over its walk step, nothing else: dashing, lunging, being
// knocked back and standing dead stay the player's own. No randomness, no timers, nothing allocated per step.
import { step, bend, FEET } from './feet.js';

export function feet(player) {
  const wish = { x: 0, y: 0 }, v = { x: 0, y: 0 };
  // Which way round, when he only clips a corner: the near edge of what stops him, if the floor beside it is free.
  const gap = (sx, sy) => {
    const B = player.body, c = B.center, r = B.halfWidth, W = player.scene?.walls?.getChildren?.(); if (!W) return 0;
    for (const w of W) {
      const b = w.body; if (!b?.enable) continue;
      const face = sx ? Math.abs((sx > 0 ? b.x - B.right : B.x - b.right)) : Math.abs((sy > 0 ? b.y - B.bottom : B.y - b.bottom)); if (face > 3) continue;
      const p = sx ? c.y : c.x, lo = sx ? b.y : b.x, hi = sx ? b.bottom : b.right; if (p <= lo - r || p >= hi + r) continue;
      const way = p - lo <= FEET.graze ? -1 : hi - p <= FEET.graze ? 1 : 0; if (!way) return 0;
      const at = way < 0 ? lo - r - 2 : hi + r + 2, x = sx ? c.x + sx * r : at, y = sx ? at : c.y + sy * r;
      for (const o of W) { const q = o.body; if (q !== b && q?.enable && x > q.x - r && x < q.right + r && y > q.y - r && y < q.bottom + r) return 0; }
      return way;
    }
    return 0;
  };
  return (tx, ty, dt) => { const B = player.body; bend(wish, tx, ty, B.blocked, gap); step(v, B.velocity.x, B.velocity.y, wish.x, wish.y, dt); B.setVelocity(v.x, v.y); };
}
