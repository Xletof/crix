// OBJECTS. Each painter stands one thing on the deck: (x, y) is the middle of its front edge on the ground, in room texels.
import { hash, noise } from './raster.js';
import { box, relief, sc, mx, UP, S, N, E, W } from './kit.js';

const STEEL = [96, 104, 120], DARK = [50, 55, 66], PALE = [176, 184, 198];
const AMB = [255, 176, 64], CY = [120, 214, 255], GRN = [120, 255, 170];

/** Cargo container, ribbed, with a lid strap. body colour c. */
export function crate(s, x, y, o = {}) {
  const { w = 24, d = 14, h = 13, c = [92, 98, 88], band = [196, 134, 52], seed = 1, z = 0 } = o, X = x - (w >> 1), Y = y - d;
  box(s, X, Y, w, d, h, { z, solid: o.solid,
    top: (u, v) => { let k = 1.12, n = UP; const rim = u < 2 || v < 2 || u > w - 3 || v > d - 3; if (rim) { k = (u === 0 || v === 0) ? 1.35 : 1.05; if ((u < 3 || u > w - 4) && (v < 3 || v > d - 4)) k = 0.7; } else { k = (u - 2) % 5 === 0 ? 0.62 : (u - 2) % 5 === 1 ? 1.25 : 1; n = (u - 2) % 5 === 1 ? W : UP; }
      if (!rim && Math.abs(v - (d >> 1)) < 1.5) return { c: sc(band, 0.9 - 0.25 * hash(u + X, v, seed)), n: UP }; return { c: sc(c, k * (0.94 + 0.12 * noise((u + X) * 0.4, v * 0.4, seed))), n }; },
    front: (u, v) => { const post = u < 3 || u > w - 4, rail = v < 2 || v > h - 3; let k = 0.95, n = S; if (post) k = u === 0 || u === w - 3 ? 1.3 : u === 2 || u === w - 1 ? 0.6 : 1; else if (rail) k = v === 0 ? 1.4 : v === h - 1 ? 0.45 : v === 1 ? 0.65 : 1.05; else { const q = (u - 3) % 4; k = q === 0 ? 0.6 : q === 1 ? 1.12 : 0.92; }
      if (o.lamp && u === w - 7 && v === 4) return { c, e: o.lamp }; if (!post && !rail && u > 5 && u < 11 && v > 4 && v < 8) return { c: sc(PALE, 0.75 - 0.3 * hash(u, v, seed)) };
      return { c: sc(c, k * (0.92 + 0.14 * noise((u + X) * 0.5, v * 0.5, seed + 4))), n }; } });
}
export function crateStack(s, x, y, o = {}) { crate(s, x, y, o); crate(s, x - 4, y - 3, { ...o, w: 13, d: 9, h: 7, z: o.h || 13, seed: 7, lamp: null, solid: false, c: o.c2 || o.c }); }

/** A standing control desk. Its screens lean toward the viewer and light the operator's side. */
export function console_(s, x, y, o = {}) {
  const { w = 24, d = 12, tall = 16, c = [70, 77, 92], screen = CY, alt = AMB, seed = 1 } = o, X = x - (w >> 1), Y = y - d;
  relief(s, X, Y, w, d, (u, v) => (v < 4 ? tall : v < 9 ? tall - 1 - (v - 3) * 1.15 : 7), (u, v, z, front) => {
    const side = u < 2 || u > w - 3; let k = side ? (u === 0 ? 1.35 : u === w - 1 ? 0.6 : 0.95) : 1;
    if (!front && v < 4) return { c: sc(c, k * (v === 0 ? 1.5 : v === 3 ? 0.7 : 1.15)), g: 40 };
    if (!front && v < 9 && !side) return { c: sc(DARK, 0.8) };
    if (front && v >= 3 && v < 8 && !side) {                                                              // the leaning screens
      return { c: sc(DARK, 0.7) };
    }
    if (!front && v >= 9) { const q = (u * 3 + v * 7 + seed) % 11; return q < 2 && !side ? { c: DARK, e: sc(q ? alt : screen, 0.75) } : { c: sc(c, k * 1.05) }; }
    if (front && v === d - 1) { if (!side && z > 1 && z < 6 && u > 4 && u < w - 5 && z % 2) return sc(DARK, 0.6); return { c: sc(c, k * (z === 6 ? 1.2 : z === 0 ? 0.45 : 0.85)) }; }
    return { c: sc(c, k) };
  });
  // the picture on the screens, drawn where the leaning face is seen
  const top = Y + 4 - tall + 1, H = 9; for (let v = 0; v < H; v++) for (let u = 3; u < w - 3; u++) {
    const split = Math.round(w * 0.62); if (u === split || v === 0 || v === H - 1) continue; const left = u < split, a = hash(u >> 1, v, seed), line = v % 2 === 1; let e = sc(screen, 0.2);
    if (left) { if (line && u - 3 < 3 + hash(v, 3, seed) * (split - 6)) e = sc(v === 5 ? alt : screen, v === 5 ? 0.9 : 0.85); } else if (v > H - 2 - hash(u, 9, seed) * 6) e = sc(screen, 0.75); else if (a > 0.93) e = alt;
    s.glow(X + u, top + v, e, 1, o.on ?? 3);
  }
}
/** Heavy server block: a pair of racks with a lit slot. */
export function rack(s, x, y, o = {}) {
  const { w = 24, d = 13, h = 18, c = [66, 72, 86], glow = CY, seed = 2 } = o, X = x - (w >> 1), Y = y - d;
  box(s, X, Y, w, d, h, { top: (u, v) => { const k = v === 0 ? 1.4 : u === 0 ? 1.2 : (u > 3 && u < w - 4 && v > 2 && v < d - 3) ? (v % 2 ? 0.5 : 0.9) : 1.05; return { c: sc(c, k), g: 30 }; },
    front: (u, v) => { const a = u % 12, e = u < 12 ? 0 : 1; if (a === 0 || a === 11) return sc(c, a ? 0.55 : 1.3); if (v < 2) return sc(c, v ? 0.6 : 1.4); if (v > h - 3) return sc(c, 0.5); if (a === 5 && !e && v > 3 && v < h - 4) return { c: DARK, e: sc(glow, 0.45 + 0.5 * (hash(v, 2, seed) > 0.4)) };
      if (v % 3 === 2) return sc(c, 0.42); if (a > 7 && a < 10 && hash(u, v, seed) > 0.72) return { c: DARK, e: sc(hash(v, u, 5) > 0.7 ? AMB : glow, 0.8) }; return sc(c, v % 3 === 0 ? 1.08 : 0.86); } });
}
/** Fuel drum. */
export function drum(s, x, y, o = {}) {
  const { r = 7, h = 13, c = [176, 116, 40], band = [48, 50, 58] } = o, w = r * 2 + 1, sq = 0.78, d = Math.ceil(w * sq);
  relief(s, x - r, y - d, w, d, (u, v) => { const a = (u - r) / (r + 0.4), b = (v - (d - 1) / 2) / (d / 2 + 0.2), q = a * a + b * b; return q > 1 ? null : q > 0.66 ? h : h - 1; }, (u, v, z, front) => {
    const a = (u - r) / r; if (!front) { const q = Math.hypot(a, (v - d / 2) / (d / 2)); return sc(c, q > 0.8 ? 1.15 : (Math.abs(u - r - 2) < 2 && Math.abs(v - 4) < 2) ? 0.4 : 0.9); }
    const lit = 0.55 + 0.62 * Math.sqrt(Math.max(0, 1 - (a + 0.35) * (a + 0.35) * 0.8)); const ring = z % 5 === 0; return z > 5 && z < 9 && Math.abs(u - r) < 4 && o.label ? sc([210, 210, 200], lit * 0.8) : sc(ring ? band : c, lit * (ring ? 1.1 : 0.9)); }, { soft: 0.5 });
}
/** Loading gantry: two legs, a lattice beam, the trolley and its hook. */
export function gantry(s, x, y, o = {}) {
  const w = 78, X = x - 39, c = [124, 132, 146], hz = [222, 150, 44];
  for (const u of [0, w - 9]) { box(s, X + u, y - 13, 9, 13, 5, { top: sc(DARK, 1.3), front: sc(DARK, 1.1) }); box(s, X + u + 2, y - 9, 5, 5, 30, { top: c, front: (a, v) => sc(a === 0 ? sc(c, 1.2) : a === 4 ? sc(c, 0.55) : c, v % 9 < 1 ? 0.55 : 0.85) }); }
  box(s, X - 2, y - 11, w + 4, 8, 7, { z: 29, solid: false, top: (u, v) => sc(c, v === 0 ? 1.3 : v === 7 ? 0.7 : (u % 10 < 1 ? 0.6 : 1)), front: (u, v) => v === 0 ? sc(c, 1.25) : v === 6 ? sc(c, 0.5) : ((u + v) % 12 < 6 ? sc(hz, 0.95) : sc(DARK, 0.8)) });
  for (let u = 0; u < w; u += 1) for (let v = 0; v < 8; v++) s.ref.solid(X + u, y - 11 + v, 1, 1, 0);
}
/** Lambda shuttle, nose to the bay mouth, wings half raised. (x, y) is under its nose. */
export function shuttle(s, x, y, o = {}) {
  const c = o.c || [178, 186, 200], cd = [104, 112, 128], w = 104, cx = 52, d = 78, X = x - cx, Y = y - d;
  const seam = (u, v, k) => ((u % 13 === 0 || v % 11 === 0) ? k * 0.72 : k);
  // wings
  relief(s, X, Y, w, d, (u, v) => { const t = Math.abs(u - cx); if (t < 8 || t > 49) return null; const a = 6 + t * 0.34, b = 56 - t * 0.42; return v < a || v > b ? null : 8 + t * 0.4; }, (u, v, z, front) => {
    const t = Math.abs(u - cx), a = 6 + t * 0.34, b = 56 - t * 0.42; if (front) return z > 6 + t * 0.4 ? sc(cd, 0.8) : null;
    if (v < a + 2 || v > b - 2 || t > 47) return sc(c, 1.05); if (v > a + 5 && v < b - 5 && t > 15 && t < 43) return { c: sc(cd, (Math.round(v - a) % 4 === 0 ? 0.6 : 0.92) * (t % 14 === 0 ? 0.6 : 1)), g: 40 }; return sc(c, seam(u, v, 0.93)); }, { floor: 6, soft: 0.7 });
  // hull
  const hw = (v) => (v < 6 ? 6 + v * 0.7 : v < 48 ? 11 : v < 66 ? 11 - (v - 48) * 0.26 : 6.3 - (v - 66) * 0.42);
  relief(s, X, Y, w, d, (u, v) => { const t = Math.abs(u - cx), q = hw(v); if (t > q) return null; const k = Math.sqrt(Math.max(0, 1 - (t / (q + 0.6)) ** 2)); return (v < 58 ? 9 + 8 * k : (9 + 8 * k) - (v - 58) * 0.32); }, (u, v, z, front) => {
    const t = Math.abs(u - cx); if (front && v > 70) return z > 8 && z < 12 ? sc([24, 30, 40], 1) : sc(c, z < 2 ? 0.4 : 0.9); if (front) return sc(cd, z < 3 ? 0.4 : 0.8);
    if (v > 60 && v < 69 && t < 6 && t !== 2) return { c: [26, 36, 52], g: 230 }; if (v < 7) return sc(cd, 0.5 + (u % 3) * 0.2); if (t < 2 && v > 44) return sc(cd, 1); if (v === 57 || v === 40 || v === 24) return sc(c, 0.6);
    if (t > 7 && v > 26 && v < 38) return sc(cd, v % 3 === 0 ? 0.5 : 0.9); return sc(c, 0.92 + 0.12 * noise(u * 0.3, v * 0.3, 4)); }, { soft: 0.8 });
  // engines
  for (const e of [-6, 0, 6]) for (let v = 0; v < 3; v++) for (let u = -1; u < 2; u++) s.glow(x + e + u, Y - 6 + v, [90, 180, 255], v === 1 ? 1 : 0.6, 3);
  // dorsal fin
  relief(s, X, Y, w, d, (u, v) => (Math.abs(u - cx) > 1 || v < 6 || v > 46 ? null : 17 + Math.min(20, (46 - v) * 0.62)), (u, v, z, front) => (front ? sc(cd, 0.7) : sc(c, u === cx - 1 ? 1.12 : u === cx + 1 ? 0.6 : 0.95)), { floor: 14 });
  for (const t of [-49, 49]) s.glow(x + t, Y + 23 - 27, t < 0 ? AMB : [220, 240, 255], 1, 3);
}
