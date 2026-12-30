// THE WORLD ENGINE'S PAINT KIT: deck, walls, pits, boxes, pipes, lamps, lettering. Every function writes shape and material
// into a Slab (raster.js); none of them paints light. Units are texels in room space.
import { UP, S, N, E, W, SE, SW, hash, noise } from './raster.js';

const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
export const sc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export const mx = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const hex = (v) => [(v >> 16) & 255, (v >> 8) & 255, v & 255];

export function rect(s, x, y, w, h, c, o) { for (let v = y; v < y + h; v++) for (let u = x; u < x + w; u++) s.put(u, v, typeof c === 'function' ? c(u, v) : c, o); }

// Plates of several sizes fitted together: which plate cell (i, j) belongs to, as [i0, j0, w, h] in cells.
function fitted(i, j, seed) {
  const bi = Math.floor(i / 3), bj = Math.floor(j / 2), a = i - bi * 3, b = j - bj * 2, r = hash(bi, bj, seed);   // blocks of 3 x 2 cells, cut one of six ways
  const cut = r < 0.22 ? [[0, 0, 2, 2], [2, 0, 1, 1], [2, 1, 1, 1]] : r < 0.42 ? [[0, 0, 1, 2], [1, 0, 2, 1], [1, 1, 2, 1]] : r < 0.6 ? [[0, 0, 3, 1], [0, 1, 1, 1], [1, 1, 2, 1]] : r < 0.76 ? [[0, 0, 2, 1], [2, 0, 1, 2], [0, 1, 2, 1]] : r < 0.9 ? [[0, 0, 1, 1], [0, 1, 1, 1], [1, 0, 2, 2]] : [[0, 0, 2, 1], [2, 0, 1, 1], [0, 1, 3, 1]];
  for (const c of cut) if (a >= c[0] && a < c[0] + c[2] && b >= c[1] && b < c[1] + c[3]) return [bi * 3 + c[0], bj * 2 + c[1], c[2], c[3]];
}
/** Deck plates of mixed sizes. Each has its own tone, bevels that catch the lamps, and sometimes a trade: vent, tread, hatch. */
export function deck(s, x, y, w, h, o) {
  const { pw = 22, ph = 20, base, g = 30, seed = 1, wear = 1, z = 0, trades = 1, seam = 0.52, brick = false, vary = 0.16 } = o, ox = o.ox || 0, oy = o.oy || 0;
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
    const X = x + u, Y = y + v; let A, B, PW, PH, id, jd;
    if (brick) { const row = Math.floor((v + oy) / ph), off = Math.floor((row & 1) * pw * 0.5) + ox; id = Math.floor((u + off) / pw); jd = row; A = u + off - id * pw; B = v + oy - row * ph; PW = pw; PH = ph; }
    else { const c = fitted(Math.floor((u + ox) / pw), Math.floor((v + oy) / ph), seed); id = c[0]; jd = c[1]; A = u + ox - c[0] * pw; B = v + oy - c[1] * ph; PW = c[2] * pw; PH = c[3] * ph; }
    const r = hash(id, jd, seed), r2 = hash(id, jd, seed + 9); let k = 1 - vary / 2 + r * vary, n = UP, gl = g * (0.5 + r2);
    if (!B || !A) { k *= seam; gl = 0; }
    else if (B === 1) { n = N; k *= 1.02; } else if (A === 1) { n = W; k *= 0.97; } else if (B === PH - 1) { n = S; } else if (A === PW - 1) { n = E; k *= 0.95; }
    else {
      const ca = A === 3 || A === PW - 3, cb = B === 3 || B === PH - 3; if (ca && cb) k *= 0.6; else if (ca && (B === 4 || B === PH - 2)) k *= 1.1;
      const t = r2 * trades, big = PW > 30 && PH > 16;
      if (t > 0.88 && big) { if (A > 8 && A < PW - 8 && B > 5 && B < PH - 5) { const q = (B - 6) % 4; if (q === 0) { k *= 0.42; gl = 0; } } }
      else if (t > 0.74) { if (A > 4 && A < PW - 4 && B > 4 && B < PH - 4) { const p = (A + B * 2) % 8, q = (A - B * 2 + 800) % 8; if (B % 4 === 1 && (B % 8 === 1 ? p < 2 : q < 2)) k *= 1.1; gl *= 0.4; } }
      else if (t > 0.66 && big) { const fx = A - 7, fy = B - 5, fw = PW - 14, fh = PH - 10; if (fx >= 0 && fy >= 0 && fx < fw && fy < fh) { if (!fx || !fy || fx === fw - 1 || fy === fh - 1) { k *= 0.58; gl = 0; } else if (fy === 1) { n = N; k *= 1.08; } else if (fx > 2 && fx < 6 && fy > (fh >> 1) - 2 && fy < (fh >> 1) + 2) k *= 0.5; } }
      else if (t > 0.6) { if (B === (PH >> 1)) k *= 0.7; else if (B === (PH >> 1) + 1) { n = N; k *= 1.06; } }
    }
    const wn = noise(X * 0.09, Y * 0.11, seed + 3), gr = hash(X, Y, seed + 5); if (B > 1 && A > 1) k = 1 + (k - 1) * 0.72;   // the deck is the stage: its own detail stays quiet
    k *= 1 - wear * (cl(wn - 0.55, 0, 1) * 0.34); if (gr > 0.985) k *= 0.94;
    const sf = noise(X * 0.03 + 7, Y * 0.45, seed + 11); if (wear && sf > 0.85 && n === UP) { k *= 1.1; gl *= 0.5; }
    s.put(X, Y, sc(base, k), { n, z, g: cl(gl * (1.25 - wn * 0.9), 0, 255), gy: Y + z });
  }
}

/** A trench: the far wall of it is seen, the near one is not. `floor(u,v)` paints the bottom. */
export function pit(s, x, y, w, h, depth, o) {
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
    const X = x + u, Y = y + v, i = s.i(X, Y); if (i < 0) continue;
    s.H[i] = -depth;
    if (v < depth) { const c = o.wall || [60, 64, 74], k = v === 0 ? 1.3 : (v % 5 === 4 ? 0.6 : 0.9) * (u % 12 === 0 ? 0.6 : 1); s.put(X, Y, sc(c, k), { n: v === 0 ? N : S, z: -v, gy: y }); }
    else { const c = typeof o.floor === 'function' ? o.floor(u, v - depth, X, Y) : o.floor; s.put(X, Y, c, { z: -depth, gy: Y - depth, g: o.g || 0 }); }
  }
  // the lip: a worn metal edge all round
  const lip = o.lip || [104, 110, 124];
  for (let u = -1; u <= w; u++) { s.put(x + u, y - 1, sc(lip, 1), { n: N, g: 40 }); s.put(x + u, y + h, sc(lip, 0.95), { n: S, g: 30 }); }
  for (let v = 0; v < h; v++) { s.put(x - 1, y + v, lip, { n: W }); s.put(x + w, y + v, lip, { n: E }); }
}
/** A hole right through the deck, any shape: `has(x, y)`. Its far wall is seen going down; below that, whatever is under the room. */
export function well(s, x0, y0, w, h, has, o = {}) {
  const D = o.depth || 15, c = o.wall || [70, 76, 88], lip = o.lip || [128, 136, 152], line = o.line;
  for (let x = x0; x < x0 + w; x++) { let run = 0; for (let y = y0 - 1; y < y0 + h; y++) { const i = s.i(x, y); if (i < 0) continue; if (!has(x, y)) { run = 0; continue; } const v = run++;
    if (v < D) { const rib = (x - x0) % 12 < 2; s.put(x, y, sc(c, (v === 0 ? 1.5 : v === 3 ? 0.4 : v > 3 && v < 7 ? 0.62 : 0.85) * (rib && v ? 1.3 : 1) * (1 - v / D * 0.6)), { n: v ? S : N, z: -v, gy: y - v }); if (line && v === 1) s.glow(x, y, line, (x - x0) % 12 < 2 ? 0.4 : 1, 3); } else { const rim = !has(x - 1, y) || !has(x + 1, y) || !has(x, y + 1), soft = !rim && ((x + y) & 1) && (v === D || !has(x - 2, y) || !has(x + 2, y) || !has(x, y + 2)); if (rim || soft) s.put(x, y, [10, 12, 18], { n: S, z: -24, gy: y - 24 }); else { s.a[i] = 0; s.eg[i] = 0; } } s.H[i] = -24; } }
  for (let y = y0 - 2; y < y0 + h + 2; y++) for (let x = x0 - 2; x < x0 + w + 2; x++) { if (has(x, y)) continue; const n = has(x, y + 1) || has(x, y + 2), u = has(x, y - 1) || has(x, y - 2), e = has(x - 1, y) || has(x - 2, y), q = has(x + 1, y) || has(x + 2, y); if (!(n || u || e || q)) continue; const near = has(x, y + 1) || has(x, y - 1) || has(x - 1, y) || has(x + 1, y); s.put(x, y, sc(lip, near ? 1.3 : 0.62), { n: u ? N : UP, g: 60 }); if (line && !n && near) s.glow(x, y, line, 0.75, 3); }
}
/**
 * A step in the deck: the region `has(x, y)` of a painted floor goes up (dz > 0) or down (dz < 0) with everything drawn on it, and
 * the riser between the two levels comes into view. Two to four texels: enough to see, too little to trip over (bodies ignore it).
 */
export function level(s, x0, y0, w, h, has, dz, o = {}) {
  const c = o.face || [104, 112, 126], F = ['c', 'e'], B = ['a', 'n', 'z', 'gy', 'gl', 'eg'], n = Math.abs(dz), up = dz > 0;
  const riser = (x, y, v, gy, z) => s.put(x, y, sc(c, v === 0 ? 1.25 : v === n - 1 ? 0.55 : 0.8), { n: S, z, gy });
  const move = (x, y) => { const i = s.i(x, y), j = s.i(x, y - dz); if (i < 0 || j < 0) return; for (const k of B) s[k][j] = s[k][i]; for (const k of F) for (let q = 0; q < 3; q++) s[k][j * 3 + q] = s[k][i * 3 + q]; if (s.a[j]) s.z[j] += dz; };
  const inside = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (has(x0 + x, y0 + y)) { inside[y * w + x] = 1; const i = s.i(x0 + x, y0 + y); if (i >= 0 && s.H[i] > -8) s.H[i] += dz; }
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && inside[y * w + x];
  if (up) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!at(x, y)) continue; move(x0 + x, y0 + y); if (!at(x, y + 1)) for (let v = 0; v < n; v++) riser(x0 + x, y0 + y + 1 - n + v, v, y0 + y + 1, dz - v); }
  else for (let y = h - 1; y >= 0; y--) for (let x = 0; x < w; x++) { if (!at(x, y)) continue; if (at(x, y + n)) move(x0 + x, y0 + y); if (!at(x, y - 1)) for (let v = 0; v < n; v++) if (at(x, y + v)) riser(x0 + x, y0 + y + v, v, y0 + y, -v); }
}
/** A walkable grate over a pit: bars that light from below passes. */
export function grate(s, x, y, w, h, o = {}) {
  const c = o.c || [78, 84, 96], p = o.p || 4, bar = o.bar || 10;
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const major = u % bar === 0 || v % bar === 0 && o.cross !== false; if (major || (o.dir === 'v' ? u : v) % p === 0) s.put(x + u, y + v, sc(c, major ? 1.15 : 0.85), { n: (o.dir === 'v' ? u : v) % p === 0 ? N : UP, g: 20 }); }
}

/** A box standing on the deck, footprint x..x+w by y..y+d, height h. top/front: colour or (u, v) => {c, n, g, e, on} | colour. */
export function box(s, x, y, w, d, h, o) {
  const z0 = o.z || 0, top = o.top, fr = o.front;
  const lay = (X, Y, r, n, z, gy) => { const c = Array.isArray(r) ? r : r?.c; if (!c) return; s.put(X, Y, c, { n: Array.isArray(r) ? n : r.n ?? n, z, gy, g: Array.isArray(r) ? o.g || 0 : r.g ?? (o.g || 0) }); if (!Array.isArray(r) && r.e) s.glow(X, Y, r.e, 1, r.on ?? 3); };
  for (let v = 0; v < d; v++) for (let u = 0; u < w; u++) { const n = v === 0 ? N : u === 0 ? W : u === w - 1 ? E : UP; lay(x + u, y + v - h - z0, typeof top === 'function' ? top(u, v) : sc(top, n === UP ? 1 : 1.12), n, z0 + h, y + v); }
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) lay(x + u, y + d - h - z0 + v, typeof fr === 'function' ? fr(u, v) : sc(fr, v === 0 ? 1.25 : v === h - 1 ? 0.6 : 1), u === 0 ? SW : u === w - 1 ? SE : S, z0 + h - v, y + d);
  if (o.solid !== false) s.solid(x, y, w, d, z0 + h);
}

/**
 * Anything with a shape: `hf(u, v)` is its height over each ground texel (null = nothing there) and `cf(u, v, z, front)` its
 * colour, or { c, g, e, on }. Which way each texel faces comes from the shape itself, so the room's lamps model it.
 */
export function relief(s, x, y, w, d, hf, cf, o = {}) {
  const Z = new Float32Array((w + 2) * (d + 2)).fill(-1), at = (u, v) => Z[(v + 1) * (w + 2) + u + 1], z0 = o.z || 0, sm = o.soft ?? 1;
  for (let v = 0; v < d; v++) for (let u = 0; u < w; u++) { const z = hf(u, v); if (z != null) Z[(v + 1) * (w + 2) + u + 1] = z; }
  const lay = (X, Y, r, q) => { if (!r) return; const c = Array.isArray(r) ? r : r.c; s.put(X, Y, c, { ...q, g: r.g ?? o.g ?? 0 }); if (r.e) s.glow(X, Y, r.e, 1, r.on ?? 3); };
  for (let v = 0; v < d; v++) for (let u = 0; u < w; u++) {
    const z = at(u, v); if (z < 0) continue;
    const g = (a, b) => { const q = at(a, b); return q < 0 ? z - 2.2 : Math.max(z - 3, Math.min(z + 3, q)); };
    const gx = (g(u - 1, v) - g(u + 1, v)) * 0.5 * sm, gy = (g(u, v - 1) - g(u, v + 1)) * 0.5 * sm, m = Math.hypot(gx, gy, 1), q = Math.round(z), below = Math.max(o.floor ?? 0, Math.round(at(u, v + 1)));
    lay(x + u, y + v - q - z0, cf(u, v, q, false), { v: [gx / m, gy / m, 1 / m], z: q + z0, gy: y + v });
    const drop = q - below, cliff = drop > 3 || at(u, v + 1) < 0;
    for (let k = q - 1; k >= below; k--) lay(x + u, y + v - k - z0, cf(u, v, k, cliff), { v: cliff ? [gx / m * 0.6, 0.86, 0.42] : [gx / m, gy / m, 1 / m], z: k + z0, gy: y + v + 1 });
    if (o.solid !== false) s.solid(x + u, y + v, 1, 1, q + z0);
  }
}

/** A round pipe lying on the deck or in a pit. */
export function pipe(s, x, y, len, r, dir, c, o = {}) {
  const z = o.z ?? 0, Wd = r * 2 + 1;
  for (let a = 0; a < len; a++) for (let b = 0; b < Wd; b++) {
    const collar = o.collar && a % o.collar < 4, k = collar ? 1.18 : 1, n = dir === 'h' ? (b < r * 0.7 ? N : b > r * 1.3 ? S : UP) : (b < r * 0.7 ? W : b > r * 1.3 ? E : UP);
    const e = collar && (a % o.collar === 0 || a % o.collar === 3) ? 0.6 : 1, q = { n, z: z + r, gy: (dir === 'h' ? y + b : y + a) + z, g: 60 };
    if (dir === 'h') s.put(x + a, y + b, sc(c, k * e * (b === Wd - 1 ? 0.5 : 1)), q); else s.put(x + b, y + a, sc(c, k * e * (b === Wd - 1 ? 0.5 : 1)), q);
  }
}

/** Worn deck paint: k is how much of it is left. */
export function paint(s, x, y, w, h, c, o = {}) {
  const { k = 0.75, seed = 3, on } = o;
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
    if (on && !on(u, v)) continue; const X = x + u, Y = y + v, i = s.i(X, Y); if (i < 0 || !s.a[i]) continue;
    const q = noise(X * 0.23, Y * 0.23, seed) * 0.62 + hash(X, Y, seed) * 0.38; if (q > k) continue;
    s.mix(X, Y, c, q > k - 0.12 ? 0.4 : 0.82); s.gl[i] *= 0.35;
  }
}
export const hazard = (s, x, y, w, h, c, o = {}) => paint(s, x, y, w, h, c, { ...o, on: (u, v) => ((u + (o.flip ? -v : v) + 4000) % (o.step || 12)) < (o.step || 12) / 2 });

// 3x5 stencil figures and a small invented script, for deck lettering at any whole scale
const GLYPH = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], '-': [0, 0, 7, 0, 0],
  a: [7, 4, 2, 4, 7], b: [7, 5, 1, 1, 7], c: [5, 5, 3, 1, 1], d: [7, 0, 7, 0, 4], e: [6, 5, 5, 4, 4], f: [1, 3, 5, 5, 7], g: [4, 7, 1, 1, 7], h: [7, 0, 5, 5, 7], ' ': [0, 0, 0, 0, 0] };
export function text(s, str, x, y, k, c, o = {}) { let X = x; for (const ch of str) { const g = GLYPH[ch] || GLYPH[' ']; paint(s, X, y, 3 * k, 5 * k, c, { ...o, on: (u, v) => { const a = Math.floor(u / k), b = Math.floor(v / k); if (!((g[b] >> (2 - a)) & 1)) return false; return !(k > 2 && b === 2 && u % k === (k >> 1) && a === 1); } }); X += 4 * k; } }

/** One Imperial slot lamp: a rounded white pill in its bezel. */
export function pill(s, x, y, h, c, o = {}) {
  const w = o.w || 2, q = { n: S, z: o.z ?? 10, gy: o.gy ?? 0 };
  for (let v = -1; v <= h; v++) for (let u = -1; u <= w; u++) { const rim = u < 0 || v < 0 || u === w || v === h; s.put(x + u, y + v, rim ? [24, 26, 32] : [90, 96, 108], q); if (!rim) s.glow(x + u, y + v, c, v === 0 || v === h - 1 ? 0.62 : 1, o.on ?? 1); }
}
export { UP, S, N, E, W, SE, SW };
