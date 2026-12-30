// CAMERA MOVES as data. A pose is { x, y, px }: the point of the room in the middle of the picture, in room pixels, and how many
// output pixels one texel of the art gets (texels are 4 room px). Whole numbers of `px` give perfectly even pixels; a move that
// changes `px` is filmed with more samples and averaged down (`ss` in the shot), so nothing shimmers.
export const ease = {
  linear: (t) => t, inOut: (t) => t * t * t * (t * (t * 6 - 15) + 10), out: (t) => 1 - (1 - t) ** 3, in: (t) => t * t * t,
  soft: (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)),
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
export const still = (x, y, px) => () => ({ x, y, px });
/** Keys: [tick, x, y, px, ease?]. Before the first and after the last the camera holds. Zoom is eased in log space, so a push feels steady. */
export const keys = (list) => (k) => {
  if (k <= list[0][0]) return { x: list[0][1], y: list[0][2], px: list[0][3] };
  for (let i = 1; i < list.length; i++) if (k <= list[i][0]) { const a = list[i - 1], b = list[i], q = (ease[b[4]] || ease.inOut)((k - a[0]) / (b[0] - a[0])), px = Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), q)), w = Math.abs(b[3] - a[3]) < 1e-6 ? q : (1 / a[3] - 1 / px) / (1 / a[3] - 1 / b[3]); return { x: lerp(a[1], b[1], w), y: lerp(a[2], b[2], w), px }; }
  const z = list[list.length - 1]; return { x: z[1], y: z[2], px: z[3] };
};
/** Follow whoever `who` returns: a critically damped spring, a dead zone, a lead along the travel, held inside `box`. */
export const follow = (who, { px = 8, lag = 0.22, dead = 0, dx = 0, dy = 0, lead = 0, box = null, start = null } = {}) => {
  let x = null, y = null, vx = 0, vy = 0, lx = 0, ly = 0, ox = 0, oy = 0;
  return (k, ctx) => {
    const a = who(ctx); if (!a) return { x: x ?? 800, y: y ?? 700, px }; const tx0 = a.x, ty0 = a.y; if (x === null) { x = (start?.x ?? tx0 + dx); y = (start?.y ?? ty0 + dy); ox = tx0; oy = ty0; }
    lx += ((tx0 - ox) * 60 * lead - lx) * 0.06; ly += ((ty0 - oy) * 60 * lead - ly) * 0.06; ox = tx0; oy = ty0;
    let tx = tx0 + dx + lx, ty = ty0 + dy + ly; if (dead) { tx = Math.abs(tx - x) <= dead ? x : tx - Math.sign(tx - x) * dead; ty = Math.abs(ty - y) <= dead ? y : ty - Math.sign(ty - y) * dead; }
    const w = 2 / Math.max(0.02, lag), dt = 1 / 60, e = Math.exp(-w * dt), step = (p, v, t) => { const d = p - t, q = (v + w * d) * dt; return [t + (d + q) * e, (v - w * q) * e]; };
    [x, vx] = step(x, vx, tx); [y, vy] = step(y, vy, ty); if (box) { x = clamp(x, box[0], box[2]); y = clamp(y, box[1], box[3]); }
    return { x, y, px: typeof px === 'function' ? px(k) : px };
  };
};
/** One camera into another over [from, to]. */
export const blend = (a, b, from, to, e = 'inOut') => (k, ctx) => { const A = a(k, ctx), B = b(k, ctx), q = k <= from ? 0 : k >= to ? 1 : ease[e]((k - from) / (to - from)); return { x: lerp(A.x, B.x, q), y: lerp(A.y, B.y, q), px: Math.exp(lerp(Math.log(A.px), Math.log(B.px), q)) }; };
/** The middle of a group, weighted: [[who, weight], ...]. */
export const between = (...list) => (ctx) => { let X = 0, Y = 0, W = 0; for (const [who, w] of list) { const a = who(ctx); if (a) { X += a.x * w; Y += a.y * w; W += w; } } return W ? { x: X / W, y: Y / W } : null; };
export const hero = (ctx) => ctx.P;
