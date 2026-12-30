// OBJECTS. Each painter stands one thing on the deck: (x, y) is the middle of its front edge on the ground, in room texels.
import { hash, noise } from './raster.js';
import { box, relief, sc, mx, UP, S, N, E, W } from './kit.js';

const STEEL = [96, 104, 120], DARK = [50, 55, 66], PALE = [176, 184, 198];
const AMB = [255, 176, 64], CY = [120, 214, 255], GRN = [120, 255, 170];

/** Cargo crate: a lid with a sunk panel and a grip, two straps that run over the lid and down the front, corner castings, skids. */
export function crate(s, x, y, o = {}) {
  const { w = 24, d = 14, h = 13, c = [92, 98, 88], band = [196, 134, 52], seed = 1, z = 0 } = o, X = x - (w >> 1), Y = y - d, small = w < 18, b0 = small ? 5 : 5, bw = small ? 3 : 3, strap = (u) => (small ? u >= b0 && u < b0 + bw : (u >= b0 && u < b0 + bw) || (u >= w - b0 - bw && u < w - b0)), first = (u) => u === b0 || (!small && u === w - b0 - bw), last = (u) => u === b0 + bw - 1 || (!small && u === w - b0 - 1);
  const worn = (u, v, q) => 0.95 + 0.1 * noise((u + X) * 0.35, v * 0.35, seed + q);
  box(s, X, Y, w, d, h, { z, solid: o.solid,
    top: (u, v) => {
      const corner = (u < 3 || u > w - 4) && (v < 3 || v > d - 4), rim = u < 2 || v < 2 || u > w - 3 || v > d - 3;
      if (strap(u)) return { c: sc(band, first(u) ? 1.25 : last(u) ? 0.62 : 0.95), n: UP };
      if (corner) return { c: sc(c, u === 1 && v === 1 ? 1.6 : 1.3), n: UP };
      if (rim) return { c: sc(c, 1.16 * worn(u, v, 0)), n: UP };
      if (u === 2 || v === 2) return { c: sc(c, 0.52), n: UP };                                                  // the panel is sunk: shade under its near rims,
      if (u === w - 3 || v === d - 3) return { c: sc(c, 1.3), n: UP };
      const gu = Math.abs(u - (w - 1) / 2), gv = Math.abs(v - (d - 1) / 2); if (!small && gu < 3.6 && gv < 2.1) return { c: sc(c, gu > 2.6 || gv > 1 ? 0.45 : 1.45), n: UP };   // the grip
      return { c: sc(c, 0.86 * worn(u, v, 1)), n: UP };
    },
    front: (u, v) => {
      const post = u < 2 || u > w - 3; if (v === h - 1 && !post && !(Math.abs(u - (w - 1) / 2) < 2)) return { c: [12, 13, 17] };         // it stands on skids
      if (strap(u) && v < h - 2) { const buckle = v > 3 && v < 7; return { c: buckle ? sc(PALE, v === 4 ? 1 : 0.62) : sc(band, first(u) ? 1.1 : last(u) ? 0.55 : 0.85) }; }
      if (post) return { c: sc(c, u === 0 ? 1.35 : u === w - 1 ? 0.7 : 1.05) }; if (v === 0) return { c: sc(c, 1.35) }; if (v === 1) return { c: sc(c, 0.42) };       // the lid's lip and its shade
      if (v >= h - 3) return { c: sc(c, v === h - 3 ? 1.12 : 0.72) };
      const mid = u > b0 + bw && u < w - b0 - bw - 1; if (!small && mid) { if (o.lamp && u === (w >> 1) + 2 && v === 5) return { c, e: o.lamp }; if (u < (w >> 1) + 1 && v > 3 && v < 7) return { c: sc(PALE, v === 5 ? 0.45 : 0.8) }; }
      return { c: sc(c, (v === 2 ? 0.75 : 0.95) * worn(u, v, 4)) };
    } });
}
export function crateStack(s, x, y, o = {}) { crate(s, x, y, o); crate(s, x - 4, y - 3, { ...o, w: 14, d: 9, h: 8, z: o.h || 13, seed: 7, lamp: null, solid: false, c: o.c2 || o.c }); }

/** A standing control desk. Its screens lean toward the viewer and light the operator's side. */
export function console_(s, x, y, o = {}) {
  const { w = 24, d = 12, tall = 16, c = [70, 77, 92], screen = CY, alt = AMB, seed = 1 } = o, X = x - (w >> 1), Y = y - d;
  relief(s, X, Y, w, d, (u, v) => (v < 9 && (u < 2 || u > w - 3) ? (v < 3 ? null : 6) : v < 4 ? tall : v < 9 ? tall - 1 - (v - 3) * 1.15 : 7), (u, v, z, front) => {
    const wing = v < 9 && (u < 2 || u > w - 3); if (wing) return { c: sc(c, front ? (z < 2 ? 0.45 : 0.75) : u === 0 ? 1.4 : 1.1) }; const side = v < 9 ? u < 3 || u > w - 4 : u < 2 || u > w - 3; let k = side ? (u === 0 ? 1.35 : u === w - 1 ? 0.6 : 0.95) : 1;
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
  relief(s, X, Y, w, d, (u, v) => { const t = Math.abs(u - cx); if (t < 8 || t > 49) return null; const q = Math.round(8 + t * 0.4), b = 56 - t * 0.42; return v < q + Math.round(-2 - t * 0.06) || v > b ? null : q; }, (u, v, z, front) => {
    const t = Math.abs(u - cx), a = Math.round(8 + t * 0.4) + Math.round(-2 - t * 0.06), b = 56 - t * 0.42; if (front) return z > 6 + t * 0.4 ? sc(cd, 0.8) : null;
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

/** The reactor's containment column: a ribbed drum on a plinth, the fire seen through its slats. */
export function column(s, x, y, o = {}) {
  const r = 27, h = 58, c = [84, 92, 100], hot = [255, 150, 46], core = [255, 232, 180], d = 34, w = r * 2 + 13, X = x - (w >> 1), Y = y - d - 1;
  relief(s, X, Y + 1, w, d, (u, v) => { const a = Math.abs(u - (w >> 1)) / (w / 2 + 0.3), b = Math.abs(v - d / 2) / (d / 2 + 0.3); return a > 1 || a + b > 1.45 ? null : 6; }, (u, v, z, front) => (front ? sc(c, z === 5 ? 1.3 : z === 0 ? 0.4 : 0.8) : { c: sc(c, (u + v) % 9 === 0 ? 0.6 : 1.05), g: 60 }), { soft: 0.4 });
  relief(s, X, Y, w, d, (u, v) => { const a = (u - (w >> 1)) / (r + 0.4), b = (v - (d - 1) / 2) / (d / 2 - 1.5), q = a * a + b * b; return q > 1 ? null : q < 0.2 ? h - 3 : q < 0.62 ? h : h - 1; }, (u, v, z, front) => {
    const a = (u - (w >> 1)) / r; if (!front) { const q = Math.hypot(a, (v - d / 2) / (d / 2)); if (q < 0.44) return { c: [60, 40, 20], e: sc(hot, q < 0.26 ? 1 : 0.72) }; return sc(c, q > 0.86 ? 1.25 : Math.round(Math.atan2(v - d / 2, u - (w >> 1)) * 5) % 2 ? 0.8 : 1); }
    const lit = 0.5 + 0.62 * Math.sqrt(Math.max(0, 1 - (a + 0.3) * (a + 0.3) * 0.85)), ring = z % 13 < 3; if (ring) return sc(c, lit * (z % 13 === 2 ? 1.35 : 0.95)); if (Math.abs(a) < 0.62 && z > 12 && z < 49) { const slat = z % 3 === 0; const k = 1 - Math.abs(a) * 0.9; return slat ? sc(c, 0.3) : { c: [40, 26, 14], e: k > 0.72 ? core : sc(hot, 0.55 + 0.45 * k) }; }
    return sc(c, lit * (Math.abs(a) > 0.62 && Math.abs(a) < 0.7 ? 0.45 : 0.85)); }, { floor: 6, soft: 0.5 });
}
/** Valve manifold: pipes, a wheel, a gauge. */
export function manifold(s, x, y, o = {}) {
  const w = 50, d = 14, c = [112, 122, 132], cu = o.pipe || [168, 112, 60], X = x - 25, Y = y - d;
  box(s, X, Y, w, d, 7, { top: (u, v) => sc(c, v === 0 ? 1.35 : u % 12 === 0 ? 0.6 : 0.95), front: (u, v) => sc(c, v === 0 ? 1.25 : v === 6 ? 0.45 : u % 12 < 2 ? 0.6 : 0.85) });
  for (const [u, h, r] of [[5, 15, 3], [15, 20, 4], [27, 13, 3], [38, 18, 4]]) { relief(s, X + u, Y + 2, r * 2 + 1, 9, (a, b) => { const q = ((a - r) / (r + 0.3)) ** 2 + ((b - 4) / 4.4) ** 2; return q > 1 ? null : 7 + h; }, (a, b, z, front) => { const k = 0.55 + 0.6 * Math.sqrt(Math.max(0, 1 - ((a - r) / r + 0.35) ** 2 * 0.8)), e = r > 3 ? cu : c; return sc(e, front ? k * (z % 7 === 0 ? 0.55 : z % 7 === 6 ? 1.25 : 1) : 1.1); }, { floor: 7, soft: 0.5 }); }
  for (const u of [6, 12, 31]) for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { if ((i % 4 === 0) && (j % 4 === 0)) continue; const rim = i % 4 === 0 || j % 4 === 0; s.put(X + u + i, y - 6 + j, rim ? [26, 28, 34] : [120, 128, 132], { n: S, z: 5 - j, gy: y }); if (!rim) s.glow(X + u + i, y - 6 + j, i === 2 && j === 2 || i === 3 && j === 1 ? [40, 30, 20] : [214, 176, 110], 0.8, 3); }     // pressure gauges
  s.glow(X + 45, y - 5, [255, 190, 90], 1, 3); s.glow(X + 45, y - 4, [255, 190, 90], 0.5, 3);
}
/** Cell furniture: a steel locker pair, a bunk, a glazed guard post. */
export function locker(s, x, y, o = {}) {
  const { w = 24, d = 12, h = 17, c = [92, 92, 104], n = 3, seed = 1, open } = o, X = x - (w >> 1);
  box(s, X, y - d, w, d, h, { top: (u, v) => sc(c, v === 0 ? 1.4 : v === d - 1 ? 0.75 : 1.05), front: (u, v) => { const p = u % (w / n), q = Math.floor(u / (w / n)); if (p < 1) return sc(c, 0.4); if (q === open) return v < 2 ? sc(c, 0.7) : sc([26, 27, 33], v > h - 3 ? 1.6 : 1); if (v === 0) return sc(c, 1.35); if (v === h - 1) return sc(c, 0.4); if (v > 2 && v < 8 && p > 1.5 && p < w / n - 1.5) return sc(c, v % 2 ? 0.45 : 1.05); if (Math.abs(p - (w / n - 2)) < 0.6 && v > 9 && v < 13) return hash(q, 1, seed) > 0.5 ? { c: sc(c, 0.5), e: [255, 184, 90] } : { c: sc(c, 0.5), e: [150, 220, 255] }; return sc(c, 0.86 + 0.1 * hash(q, 2, seed)); } });
}
export function bunk(s, x, y, o = {}) {
  const w = 32, d = 15, c = [96, 96, 110], m = o.m || [104, 100, 92], X = x - 16;
  box(s, X, y - d, w, d, 6, { top: (u, v) => {
    if (u < 2 || u > w - 3 || v < 1 || v > d - 2) return sc(c, v === 0 ? 1.4 : 1.05);
    if (u < 10) { const pu = u > 2 && u < 9 && v > 1 && v < d - 3; return pu ? sc([196, 196, 204], v === 2 || u === 3 ? 1.12 : v === d - 4 || u === 8 ? 0.62 : 0.95) : sc([84, 82, 90], 1); }     // the pillow on the sheet
    if (u < 13) return sc([186, 184, 190], u === 10 ? 1.1 : u === 12 ? 0.6 : 0.9);                                                            // the blanket turned back
    const f = Math.sin(u * 0.5 + v * 0.35 + (o.seed || 2)); return sc(m, f > 0.72 ? 1.25 : f < -0.8 ? 0.66 : 0.95); },
  front: (u, v) => (u < 2 || u > w - 3 ? sc(c, 0.95) : v < 3 && u > 12 ? sc(m, v === 0 ? 1.15 : v === 2 ? 0.5 : 0.8) : v < 2 ? sc(c, 0.9) : [16, 16, 21]) });
  box(s, X - 1, y - d - 1, 2, d + 1, 11, { top: sc(c, 1.25), front: sc(c, 0.85) });
}
export function guardPost(s, x, y, o = {}) {
  const w = 54, d = 27, h = 30, c = [90, 92, 106], lit = o.lit || [255, 214, 150], X = x - 27, Y = y - d;
  box(s, X, Y, w, d, h, { top: (u, v) => { const rim = u < 2 || v < 2 || u > w - 3 || v > d - 3; if (rim) return sc(c, v === 0 ? 1.45 : 1.1); if (u > 8 && u < 22 && v > 6 && v < 20) return sc(c, v % 3 === 0 ? 0.45 : 0.9); if (Math.hypot(u - 38, v - 13) < 7) return sc(c, Math.hypot(u - 38, v - 13) < 5 ? ((u + v) % 4 < 2 ? 0.4 : 0.6) : 1.2); return sc(c, 0.82); },
    front: (u, v) => { if (v < 3) return sc(c, v === 0 ? 1.35 : v === 2 ? 0.5 : 0.95); if (u < 3 || u > w - 4) return sc(c, u === 0 || u === w - 3 ? 1.2 : 0.7); if (v > 3 && v < 17) { if (u % 16 < 2) return sc(c, u % 16 ? 0.5 : 1.1); const o2 = u > 24 && u < 29 && v > 7; if (o2) return { c: [16, 16, 20], g: 0 }; return { c: [40, 36, 30], e: sc(lit, v < 6 ? 0.95 : v < 11 ? 0.62 : 0.42), on: 3 }; } if (v === 17) return sc(c, 1.3); if (v > h - 3) return sc(c, 0.4); return sc(c, u % 16 < 1 ? 0.5 : v === 22 ? 0.55 : 0.85); } });
}
/** The meditation sphere: black shell, open jaws, white light inside. */
export function sphere(s, x, y, o = {}) {
  const r = 29, d = 40, w = 60, c = [96, 102, 120], X = x - 30, Y = y - d, inner = [226, 238, 255];
  relief(s, X - 4, y - 34, 68, 35, (u, v) => { const a = Math.abs(u - 34) / 34.4, b = Math.abs(v - 17) / 17.4; return a + b > 1.42 || a > 1 || b > 1 ? null : 5; }, (u, v, z, front) => (front ? sc(c, z === 4 ? 1.5 : 0.7) : { c: sc(c, (u % 11 === 0 || v % 9 === 0) ? 0.6 : 1.1), g: 160 }), { soft: 0.4 });
  relief(s, X, Y, w, d, (u, v) => { const a = (u - 29.5) / r, b = (v - 20) / 18.5, q = a * a + b * b; return q > 1 ? null : 7 + 40 * Math.sqrt(1 - q) * (1 - 0.0 * q); }, (u, v, z, front) => {
    const a = (u - 29.5) / r, jaw = 21 + (Math.abs(((u + 1) % 8) - 3.5) < 2.4 ? 2 : -1), top = 31 - (Math.abs(((u + 5) % 8) - 3.5) < 2.4 ? 2 : -1); const south = v > 19;
    if (south && z > jaw && z < top) { const k = 1 - Math.abs(a) * 0.55; if (Math.abs(a) < 0.3 && z < 29) return Math.abs(a) < 0.2 ? { c: [20, 22, 28] } : { c: [40, 44, 54], e: sc(inner, 0.35) }; return { c: [60, 64, 76], e: sc(inner, k * (z > top - 3 ? 0.7 : 1)), on: 3 }; }
    if (south && (Math.abs(z - jaw) < 1.2 || Math.abs(z - top) < 1.2)) return { c: sc(c, 1.7), g: 120 }; const lat = Math.round(z) === 38 || (!south && v === 9); return { c: sc(c, lat ? 0.55 : z > 41 ? 1.2 : z < jaw ? 0.8 : 1), g: 150 }; }, { floor: 5, soft: 0.9 });
}

/** A long freight container on its skids. */
export function container(s, x, y, o = {}) {
  const w = o.w || 40, d = o.d || 15, h = 16, c = o.c || [92, 104, 124], b = o.band || [196, 134, 52], X = x - (w >> 1), Y = y - d, seed = o.seed || 1;
  box(s, X, Y, w, d, h, { top: (u, v) => { const rim = u < 2 || v < 2 || u > w - 3 || v > d - 3; if (rim) return sc(c, u === 0 || v === 0 ? 1.4 : 1.02); const q = u % 4; return { c: sc(u > w - 12 && u < w - 7 ? b : c, (q === 0 ? 0.62 : q === 1 ? 1.2 : 0.96) * (0.9 + 0.2 * noise((u + X) * 0.3, v * 0.5, seed))), n: q === 1 ? W : UP }; },
    front: (u, v) => { if (v > h - 3) return u % 10 < 3 ? sc(c, 0.6) : [16, 18, 22]; if (u < 2 || u > w - 3 || v === 0 || v === h - 3) return sc(c, v === 0 || u === 0 ? 1.35 : 0.62); if (u > w - 12 && u < w - 7) return sc(b, 0.85 - 0.3 * hash(u, v, seed)); if (u > 4 && u < 13 && v > 3 && v < 9) return sc(PALE, (u + v * 2) % 5 < 2 ? 0.8 : 0.5); if (u === w - 5 && v === 4) return { c, e: AMB }; const q = u % 4; return sc(c, (q === 0 ? 0.55 : q === 1 ? 1.12 : 0.88) * (0.9 + 0.16 * noise((u + X) * 0.4, v * 0.4, seed + 3))); } });
}
/** A black monolith with one seam of light. */
export function monolith(s, x, y, o = {}) {
  const w = 18, d = 16, h = 27, c = [62, 68, 84], ice = [196, 224, 255], X = x - 9, Y = y - d;
  relief(s, X - 3, Y - 2, w + 6, d + 4, () => 3, (u, v, z, front) => (front ? sc(c, z === 2 ? 1.5 : 0.6) : { c: sc(c, 0.9), g: 160 }), { soft: 0.3 });
  box(s, X, Y, w, d, h, { z: 3, g: 210, top: (u, v) => ({ c: sc(c, u < 1 || v < 1 ? 1.7 : u > 4 && u < w - 5 && v > 4 && v < d - 5 ? 0.6 : 1.05), g: 220 }), front: (u, v) => { if (v === 0) return sc(c, 1.7); if (v === h - 1) return sc(c, 0.4); if (Math.abs(u - 8.5) < 1 && v > 3 && v < h - 4) return { c, e: sc(ice, v < 6 || v > h - 7 ? 0.6 : 1), on: 3 }; return { c: sc(c, (u < 2 ? 1.2 : u > w - 3 ? 0.55 : Math.abs(u - 8.5) < 3 ? 0.55 : 0.9)), g: 0 }; } });
}
/** A cell house: a street of doors on its south side, plant on its roof. */
export function cellHouse(s, x, y, o = {}) {
  const w = o.w || 100, d = o.d || 42, h = 20, c = o.c || [98, 93, 112], cold = [176, 222, 255], X = x - (w >> 1), Y = y - d, dark = o.dark || [];
  box(s, X, Y, w, d, h, { top: (u, v) => { const rim = u < 3 || v < 3 || u > w - 4 || v > d - 4; if (rim) return sc(c, u === 0 || v === 0 ? 1.45 : u === 2 || v === 2 || v === d - 1 ? 0.6 : 1.1); const q = Math.hypot(u - 24, v - (d >> 1)); if (q < 11) return q > 9 ? sc(c, 1.25) : { c: sc(c, Math.round(Math.atan2(v - (d >> 1), u - 24) * 3) % 3 === 0 ? 0.28 : 0.5), n: UP }; if (u > 44 && u < 78 && v > 9 && v < d - 10) { const a = (v - 9) % 7; return { c: sc(a < 5 ? [104, 92, 90] : c, a === 0 ? 1.35 : a === 4 ? 0.5 : a > 4 ? 0.6 : 1), n: a === 0 ? N : UP }; } if (u > 82 && v > 8 && v < 24) return v % 3 === 0 ? sc(c, 0.4) : sc(c, 0.95); if (u % 20 === 0) return sc(c, 0.6); return sc(c, 0.86 + 0.1 * noise(u * 0.2, v * 0.2, 4)); },
    front: (u, v) => { if (v < 2) return sc(c, v ? 0.6 : 1.45); if (v > h - 3) return sc(c, 0.4); const q = u % 20, k = Math.floor(u / 20); if (q < 2 || q > 17) return sc(c, q === 0 || q === 18 ? 1.2 : 0.6); if (v === 2) return sc(c, 0.45); if (q > 4 && q < 15 && v > 4 && v < 11) { if ((q - 4) % 4 === 0) return sc(c, 0.7); return dark.includes(k) ? sc([30, 34, 42], 0.8) : { c: [30, 34, 42], e: sc(cold, v < 7 ? 0.95 : 0.62), on: 3 }; } if (q === 16 && v === 13) return { c, e: dark.includes(k) ? [120, 90, 50] : AMB, on: 3 }; return sc(c, v === 12 ? 0.5 : v === 13 ? 1.2 : 0.8); } });
}
/** A fighter in its launch rack, seen from above. */
export function fighter(s, x, y) {
  const c = [112, 120, 138], q = (n, z = -14) => ({ n, z, gy: y });
  for (const sd of [-1, 1]) for (let v = -12; v <= 12; v++) for (let u = 0; u < 3; u++) { const X = x + sd * (10 + u); if (Math.abs(v) > 12 - u) continue; s.put(X, y + v, u === 1 ? sc([40, 44, 58], v % 4 === 0 ? 1.6 : 1) : sc(c, Math.abs(v) > 10 ? 1.25 : 0.9), q(sd < 0 ? W : E)); }
  for (let u = -9; u <= 9; u++) for (let v = -1; v <= 1; v++) s.put(x + u, y + v, sc(c, v < 0 ? 1.2 : v ? 0.5 : 0.85), q(v < 0 ? N : UP));
  for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) { const r = Math.hypot(u, v); if (r > 5.4) continue; const z = Math.sqrt(Math.max(0, 30 - r * r)) / 5.5; s.put(x + u, y + v, r < 2.4 ? sc([50, 56, 74], (u + v) % 2 ? 1 : 1.4) : sc(c, 1.05), { v: [u / 5.5, v / 5.5, z], z: -10, gy: y }); }
}
