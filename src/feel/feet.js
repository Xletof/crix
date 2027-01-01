// HIS FEET: how a wish becomes running. Same top speed as ever; what changed is the way there. He sets off with a kick, carries his speed
// round a turn instead of cutting the corner through a slow middle, plants and pushes when he turns back, and stops a little shorter.
// Plain arithmetic, no Phaser. Speeds px/s, dt seconds. docs/engineering/feel.md
export const FEET = {
  kick: 0.42,          // the first step is already this share of his speed
  accel: 6000, brake: 6000,
  carve: 27,           // radians a second he swings round without losing speed: a quarter turn is 4 frames
  plant: 2.1,          // wider than this (120 degrees) is a plant and a push, not a curve
  plantBrake: 9500,
  along: 1.5,          // pushed half into a wall he runs along it at this many times what is left of his speed, never over his top
  graze: 12,           // a body that only clips a corner by this much goes round it
};
/** New velocity into `out`, from v toward the wish (tx, ty). */
export function step(out, vx, vy, tx, ty, dt, F = FEET) {
  const top = Math.hypot(tx, ty), s = Math.hypot(vx, vy);
  if (top < 1) { const n = Math.max(0, s - F.brake * dt); out.x = s > 0 ? vx / s * n : 0; out.y = s > 0 ? vy / s * n : 0; return out; }
  const ux = tx / top, uy = ty / top, go = (n) => { const m = Math.min(top, Math.max(top * F.kick, n)); out.x = ux * m; out.y = uy * m; return out; };
  if (s < top * 0.1) return go(s + F.accel * dt);
  const a = Math.atan2(vx * uy - vy * ux, vx * ux + vy * uy);      // how far round he has to come
  if (Math.abs(a) > F.plant) { const n = s - F.plantBrake * dt; if (n <= 0) return go(-n * F.accel / F.plantBrake); out.x = vx / s * n; out.y = vy / s * n; return out; }
  const r = Math.min(Math.abs(a), F.carve * dt) * Math.sign(a), c = Math.cos(r), q = Math.sin(r), n = s > top ? Math.max(top, s - F.brake * dt) : Math.min(top, s + F.accel * dt);
  out.x = (vx * c - vy * q) / s * n; out.y = (vx * q + vy * c) / s * n; return out;
}
/** The wish, bent along what he leans on. b: {left,right,up,down} he was stopped by last step; gap(sx, sy): the way round a corner he only clips, -1 | 0 | 1. */
export function bend(out, tx, ty, b, gap, F = FEET) {
  out.x = tx; out.y = ty; const top = Math.hypot(tx, ty); if (top < 1) return out;
  const ix = (b.right && tx > 1) || (b.left && tx < -1), iy = (b.down && ty > 1) || (b.up && ty < -1); if (ix === iy) return out;      // free, or in a corner
  const on = ix ? ty : tx, side = Math.abs(on) / top > 0.12 ? Math.sign(on) : 0; let free;
  if (side) free = side * Math.min(top, Math.abs(on) * F.along); else free = gap(ix ? Math.sign(tx) : 0, ix ? 0 : Math.sign(ty)) * top * 0.7;
  if (ix) { out.y = free; out.x = Math.sign(tx) * Math.min(Math.abs(tx), top * 0.3); } else { out.x = free; out.y = Math.sign(ty) * Math.min(Math.abs(ty), top * 0.3); }
  return out;
}
