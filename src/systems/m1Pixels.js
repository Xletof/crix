// M1 — PIXEL OPERATIONS on small cell grids ({ w, h, c }, one value per logical pixel, falsy = transparent).
// Pure functions, no Phaser and no DOM. Values are opaque: '#rrggbb' strings (the hero's painter) and 0xAABBGGRR words
// (frames read back from the approved sheets) both work, because nothing here does arithmetic on a colour except
// `shade`, which takes words.
//
// WHY. Every in-between frame M1 needs (a body leaning, toppling, lying, coming apart) has to be the APPROVED body on
// the APPROVED 4 px grain. Rotating or squashing a sprite at draw time breaks the grain into slanted, uneven blocks,
// which is what the shipped dash wobble and melee flip do. So the transforms run here, on cells, and what is drawn is
// always an upright, unscaled frame.

export const cells = (w, h, c = null) => ({ w, h, c: c || new Array(w * h).fill(0) });
export const cellAt = (g, x, y) => (x >= 0 && y >= 0 && x < g.w && y < g.h ? g.c[y * g.w + x] : 0);

/** Copy `src` into a w×h canvas with its (0, 0) at (dx, dy). `keep(x, y)` may drop source cells. */
export function place(src, w, h, dx, dy, keep = null) {
  const o = cells(w, h);
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    const v = src.c[y * src.w + x], X = x + dx, Y = y + dy;
    if (v && X >= 0 && Y >= 0 && X < w && Y < h && (!keep || keep(x, y))) o.c[Y * w + X] = v;
  }
  return o;
}

/** Shift each row by `dxOf(y)` cells and drop the rows `gone` (everything above a dropped row moves down one). */
export function shearRows(src, dxOf, gone = []) {
  const o = cells(src.w, src.h);
  let Y = src.h - 1;
  for (let y = src.h - 1; y >= 0; y--) {
    if (gone.includes(y)) continue;
    const dx = Math.round(dxOf(y));
    for (let x = 0; x < src.w; x++) { const v = src.c[y * src.w + x], X = x + dx; if (v && X >= 0 && X < src.w) o.c[Y * src.w + X] = v; }
    Y--;
  }
  return o;
}

/** Quarter turns, lossless. `q` counts clockwise. */
export function rot90(src, q) {
  let g = src;
  for (let n = ((q % 4) + 4) % 4; n > 0; n--) {
    const o = cells(g.h, g.w);
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) o.c[x * o.w + (g.h - 1 - y)] = g.c[y * g.w + x];
    g = o;
  }
  return g;
}

// Scale2x (EPX): doubles a grid along its own diagonals, so a rotation samples smooth edges instead of stairs
export function scale2x(g) {
  const o = cells(g.w * 2, g.h * 2), W = o.w;
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const P = cellAt(g, x, y), A = cellAt(g, x, y - 1), B = cellAt(g, x + 1, y), C = cellAt(g, x - 1, y), D = cellAt(g, x, y + 1);
    let a = P, b = P, c = P, d = P;
    if (C === A && C !== D && A !== B) a = A;
    if (A === B && A !== C && B !== D) b = B;
    if (D === C && D !== B && C !== A) c = C;
    if (B === D && B !== A && D !== C) d = D;
    const i = y * 2 * W + x * 2; o.c[i] = a; o.c[i + 1] = b; o.c[i + W] = c; o.c[i + W + 1] = d;
  }
  return o;
}

/** Drop the keyline (`col`) where it touches the outside; `outline` puts a fresh one back after a transform. */
export function stripOutline(g, col) {
  const o = cells(g.w, g.h, Array.from(g.c));
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    if (g.c[y * g.w + x] !== col) continue;
    if (!cellAt(g, x - 1, y) || !cellAt(g, x + 1, y) || !cellAt(g, x, y - 1) || !cellAt(g, x, y + 1)) o.c[y * g.w + x] = 0;
  }
  return o;
}
export function outline(g, col) {
  const add = [];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    if (g.c[y * g.w + x]) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = cellAt(g, x + dx, y + dy); if (v && v !== col) { add.push(y * g.w + x); break; } }
  }
  for (const i of add) g.c[i] = col;
  return g;
}

/**
 * Rotate about (cx, cy) by `deg` clockwise into a w×h canvas where that point lands on (ox, oy), on the grid: the body
 * without its keyline is doubled twice (Scale2x), sampled at each cell's centre, and given a fresh keyline.
 * `up` may carry the doubled grid between calls for several angles of one frame.
 */
export function turn(src, deg, cx, cy, w, h, ox, oy, col, up = null) {
  const big = up || scale2x(scale2x(stripOutline(src, col))), o = cells(w, h), r = (-deg * Math.PI) / 180, cs = Math.cos(r), sn = Math.sin(r);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x + 0.5 - ox, dy = y + 0.5 - oy, sx = (dx * cs - dy * sn + cx) * 4, sy = (dx * sn + dy * cs + cy) * 4;
    o.c[y * w + x] = cellAt(big, Math.floor(sx), Math.floor(sy));
  }
  // single cells left hanging by the sampling are noise, not shape
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (o.c[y * w + x] && !cellAt(o, x - 1, y) && !cellAt(o, x + 1, y) && !cellAt(o, x, y - 1) && !cellAt(o, x, y + 1)) o.c[y * w + x] = 0;
  }
  return outline(o, col);
}

/** Bounding box of the painted cells: { x0, y0, x1, y1 } inclusive, or null. */
export function bounds(g) {
  let x0 = g.w, y0 = g.h, x1 = -1, y1 = -1;
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.c[y * g.w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x0, y0, x1, y1 };
}

/** Multiply a 0xAABBGGRR word toward (tr, tg, tb) by k (0 keeps it, 1 replaces it), then by `v` (value). */
export function shade(word, v, k = 0, tr = 0, tg = 0, tb = 0) {
  const r = word & 255, g = (word >> 8) & 255, b = (word >> 16) & 255;
  const f = (c, t) => Math.max(0, Math.min(255, Math.round((c + (t - c) * k) * v)));
  return ((255 << 24) | (f(b, tb) << 16) | (f(g, tg) << 8) | f(r, tr)) >>> 0;
}

/** A private, seedable generator (mulberry32). M1 never draws `Math.random`: the fight's stream is not its to spend. */
export function prng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
