// F1 — THE SHAPES OF FIRE (`&shots=f1`). Pure functions, no Phaser: a cell in, a shade out.
//
// Every shape is written in its own frame, in cells of 4 px: `u` runs along the flight, `v` across it. It is sampled at the
// centre of each cell of the WORLD's grid for the heading it is wanted at, so a bolt at 37 degrees stands on the same upright
// pixels as the floor and the bodies, with clean steps, and nothing is ever a turned picture.
//
// Shades: 0 nothing · 1 rim (the dark of its own colour, which is what cuts it out of a bright floor) · 2 deep · 3 hue ·
// 4 light · 5 core. A palette (palette.js) turns them into colours; the shape never changes with it.
//
// A weapon is told by SHAPE first and colour second: a trooper's bolt is a plain slug, a marksman's a needle, a scattergun's a
// short drop, flak a round shell, a lance a barbed line, the repeater a dart, the Captain's a blunt slug with a second piece
// behind it.
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

/** A tapered slug, nose at u = 0, tail toward -L. `ph` 0/1 is its flicker; `cut` 0..1 how much of its length is out. */
export function slug(o) {
  const { L, hw, nose = 3, body = 0.45, pow = 1.15, hot = 0.46, wide = 1.7 } = o;
  return (u, v, ph = 0, len = L) => {
    const s = -u, a = Math.abs(v);
    if (s < -0.5 || s > len) return 0;
    const at = s / L, b = body * L;
    let w = s < nose ? hw * Math.sqrt(Math.max(0, 1 - ((nose - s) / (nose + 0.5)) ** 2)) : s < b ? hw : lerp(hw, 0.3, clamp((s - b) / (L - b)) ** pow);
    if (o.barb) w = Math.max(w, s > nose && s < nose + o.barb ? hw + 1.1 * (1 - (s - nose) / o.barb) : 0);
    if (o.gap && s > o.gap[0] && s < o.gap[1]) return 0;
    if (a > Math.max(w, 0.5)) return 0;
    if (w < 1.15) {                                                      // the tail: one cell wide, coming apart
      if (at > 0.8 && (Math.floor(s) + ph) % 3 === 0) return 0;
      return at > 0.86 ? 1 : at > 0.68 ? 2 : 3;
    }
    if (hw < 2 && a > 0.5) return at < 0.5 ? 3 : 2;                       // a thin round has no room for a dark rim: its colour is the rim
    if (hw >= 2 && w - a < 0.92) return s < nose * 0.6 ? 2 : 1;
    const t = a / Math.max(0.6, w - 0.9), h = 1 - at / (hot + (ph ? 0.05 : 0)) - t * t * wide;
    return h > 0.2 ? 5 : h > -0.2 ? 4 : at < 0.78 ? 3 : 2;
  };
}

/** A round shell with a stub of fire behind it. */
export function shell(o) {
  const { r, L } = o;
  return (u, v, ph = 0, len = L) => {
    const s = -u, d = Math.hypot(s - r, v);
    if (s > len) return 0;
    if (d <= r + 0.2) {
      if (d > r - 0.8) return 1;
      const e = Math.hypot(s - r + 0.8, v);
      return e < r * 0.34 ? 5 : e < r * 0.62 ? 4 : 3;
    }
    if (s < r) return 0;
    const t = (s - r * 1.6) / (L - r * 1.6), w = lerp(r * 0.8, 0.3, clamp(t));
    if (Math.abs(v) > Math.max(0.5, w) || t < 0 || t > 1) return 0;
    if (t > 0.55 && ((Math.floor(s) + Math.round(v) + ph) & 1)) return 0;
    return t < 0.3 ? 3 : t < 0.65 ? 2 : 1;
  };
}

/** The Super's pellet: a heavy slug whose tail burns off in tongues. */
export function comet(o) {
  const { L, hw } = o, base = slug({ L, hw, nose: 4, body: 0.34, pow: 0.8, hot: 0.5, wide: 1.1 });
  return (u, v, ph = 0, len = L) => {
    const s = -u, at = s / L, c = base(u, v, ph, len);
    if (at < 0.42 || !c) return c;
    const tongue = Math.sin(v * 1.9 + (ph ? 2.1 : 0)) * 0.16 + 0.8;
    return at > tongue ? (at > tongue + 0.08 ? 0 : 1) : c;
  };
}

export const BOLTS = {
  trooper: slug({ L: 15, hw: 2.45 }),
  needle: slug({ L: 27, hw: 1.6, nose: 4, body: 0.3, pow: 0.7, hot: 0.6, barb: 0 }),
  scatter: slug({ L: 9, hw: 2.4, nose: 2.6, body: 0.4, hot: 0.6, wide: 1.9 }),
  flak: shell({ r: 3.3, L: 13 }),
  lance: slug({ L: 25, hw: 1.6, nose: 3, body: 0.42, pow: 0.6, hot: 0.75, barb: 4 }),
  repeater: slug({ L: 12, hw: 1.6, nose: 2.4, body: 0.5, hot: 0.6 }),
  captain: slug({ L: 20, hw: 3.3, nose: 2.4, body: 0.52, pow: 0.8, hot: 0.4, wide: 1.5, gap: [11.2, 12.6] }),
  hero: slug({ L: 19, hw: 2.45, nose: 4, body: 0.36, pow: 0.85, hot: 0.5 }),
  pellet: comet({ L: 18, hw: 4.4 }),
  seeker: shell({ r: 4.4, L: 13 }),
};
export const BOLT_LEN = { trooper: 15, needle: 27, scatter: 9, flak: 13, lance: 25, repeater: 12, captain: 20, hero: 19, pellet: 18, seeker: 13 };

// ── flashes and hits: sums of petals ─────────────────────────────────────────
// A petal is a tongue of light: from `from` to `to` cells out along `a`, `w` cells wide where it is widest (`at`, a share of
// its length). The heat of a cell is the hottest petal over it.
function heatOf(list, u, v) {
  let h = 0;
  for (const p of list) {
    const x = u - (p.x || 0), pu = x * p.c + v * p.s, pv = Math.abs(-x * p.s + v * p.c);
    if (pu < p.from - 0.5 || pu > p.to) continue;
    const t = clamp((pu - p.from) / Math.max(0.5, p.to - p.from)), w = Math.max(0.5, p.w * (t < p.at ? lerp(p.near ?? 0.7, 1, t / p.at) : Math.pow(1 - (t - p.at) / (1 - p.at), p.pow ?? 0.8)));
    if (pv > w) continue;
    h = Math.max(h, p.h * (1 - 0.55 * t) * (1 - 0.35 * (pv / w) ** 2));
  }
  return h;
}
const petal = (deg, from, to, w, h, o = {}) => ({ c: Math.cos(deg * Math.PI / 180), s: Math.sin(deg * Math.PI / 180), from, to, w, h, at: 0.25, ...o });
const disc = (u, v, x, r, h) => { const d = Math.hypot(u - x, v); return d <= r ? h * (1 - 0.3 * (d / r) ** 3) : 0; };
const shade = (h) => (h <= 0.06 ? 0 : h < 0.24 ? 1 : h < 0.42 ? 2 : h < 0.62 ? 3 : h < 0.8 ? 4 : 5);
const bothSides = (list) => list.flatMap((p) => (p.s ? [p, { ...p, s: -p.s }] : [p]));

/** A muzzle flash: frames of petals and discs. Frame 0 is one tick of white; the light is then drawn back into the barrel. */
const flash = (frames, R, ms) => ({ R, ms, n: frames.length, f: (i, u, v) => { const fr = frames[i]; let h = 0; for (const [x, r, q] of fr.d || []) h = Math.max(h, disc(u, v, x, r, q)); return shade(Math.max(h, heatOf(fr.p, u, v))); } });
const F = (p, d) => ({ p: bothSides(p), d });
export const FLASHES = {
  trooper: flash([
    F([petal(0, 0, 9, 2.1, 1.15), petal(58, 1, 6, 1.2, 0.95), petal(118, 0, 3.5, 1, 0.7)], [[1.2, 2.5, 1.1]]),
    F([petal(0, 0, 7.5, 1.5, 0.9), petal(52, 3, 6.5, 0.8, 0.6)], [[0.8, 1.6, 0.95]]),
    F([petal(0, 1.5, 5.5, 0.9, 0.5), petal(46, 5, 7, 0.5, 0.35)], []),
  ], 10, [26, 30, 40]),
  needle: flash([
    F([petal(0, 0, 15, 1.7, 1.2), petal(90, 0, 5.5, 1, 1), petal(30, 1, 5, 0.8, 0.7)], [[0.8, 2.1, 1.1]]),
    F([petal(0, 0, 13, 1, 0.95), petal(90, 2, 6.5, 0.6, 0.6)], [[0.5, 1.4, 0.9]]),
    F([petal(0, 3, 12, 0.5, 0.55), petal(90, 5, 7.5, 0.5, 0.35)], []),
    F([petal(0, 7, 12, 0.5, 0.3)], []),
  ], 16, [26, 30, 36, 40]),
  scatter: flash([
    F([petal(0, 0, 10, 2.2, 1.15), petal(20, 0, 10, 1.8, 1), petal(42, 0, 8, 1.4, 0.85), petal(100, 0, 3.5, 1, 0.6)], [[1.5, 3, 1.1]]),
    F([petal(0, 1, 10, 1.5, 0.85), petal(21, 2, 10.5, 1.2, 0.75), petal(43, 3, 9, 0.9, 0.55)], [[1, 2, 0.95]]),
    F([petal(9, 6, 11, 0.7, 0.42), petal(28, 6, 11, 0.6, 0.36), petal(46, 6, 9, 0.5, 0.28)], []),
  ], 12, [30, 36, 46]),
  flak: flash([
    F([petal(0, 0, 9, 3.4, 1.05, { at: 0.5 }), petal(75, 0, 4.5, 1.3, 0.8)], [[2.6, 3.7, 1.1]]),
    F([petal(0, 1, 9, 2.6, 0.75, { at: 0.55 }), petal(60, 3, 6, 1, 0.45)], [[2, 2.3, 0.9]]),
    F([petal(16, 4, 9.5, 1.3, 0.34, { at: 0.6 }), petal(50, 4, 7, 1, 0.24)], []),
  ], 11, [34, 44, 60]),
  lance: flash([
    F([petal(0, 0, 18, 1.5, 1.25), petal(90, 0, 7, 0.9, 1.05), petal(150, 0, 4, 0.7, 0.7)], [[0.6, 2.3, 1.15]]),
    F([petal(0, 1, 17, 0.9, 0.95), petal(90, 2, 8.5, 0.6, 0.7)], [[0.4, 1.4, 0.95]]),
    F([petal(0, 5, 16, 0.5, 0.6), petal(90, 6, 9.5, 0.5, 0.4)], []),
    F([petal(0, 10, 16, 0.5, 0.3)], []),
  ], 19, [28, 34, 40, 46]),
  repeater: flash([
    F([petal(0, 0, 7, 1.5, 1.15), petal(48, 0, 4, 0.9, 0.85)], [[0.9, 1.9, 1.1]]),
    F([petal(0, 1, 6, 0.9, 0.7), petal(44, 3, 5, 0.5, 0.45)], []),
  ], 8, [28, 34]),
  captain: flash([
    F([petal(0, 0, 11, 2.6, 1.2), petal(34, 0, 8.5, 1.6, 0.98), petal(112, 0, 6, 1.4, 0.85)], [[1.6, 3.2, 1.15]]),
    F([petal(0, 0, 9.5, 1.9, 0.95), petal(32, 2, 9.5, 1.1, 0.7), petal(114, 2, 7, 1, 0.55)], [[1, 2, 1]]),
    F([petal(0, 3, 8.5, 1, 0.55), petal(30, 6, 10, 0.7, 0.38), petal(116, 5, 8, 0.7, 0.32)], []),
  ], 12, [28, 36, 48]),
  hero: flash([
    F([petal(0, 0, 9, 2.4, 1.2), petal(40, 0, 6.5, 1.3, 0.95), petal(105, 0, 4, 1, 0.75)], [[1.3, 2.7, 1.15]]),
    F([petal(0, 0, 9.5, 1.8, 1.15), petal(62, 0, 6.5, 1.2, 0.95), petal(128, 0, 3.5, 1, 0.7)], [[1.3, 2.5, 1.15]]),
    F([petal(0, 0, 7, 1.5, 0.85), petal(50, 3, 7, 0.8, 0.55)], [[0.8, 1.5, 0.95]]),
    F([petal(0, 3, 6.5, 0.8, 0.4), petal(48, 6, 8, 0.5, 0.3)], []),
  ], 11, [28, 28, 28, 28]),
};

/**
 * A round breaking on something. The splash is thrown BACK the way it came and out to the sides, the way a real strike
 * sprays off a surface: `u` still runs with the flight, so the spray lies toward -u and a flat bright face stands across it.
 */
const hit = (n, k, o = {}) => {
  const W = o.wall ? 1.25 : 1, S = o.wall ? [80, 58, 34] : [74, 48, 20], fr = [];
  // one tick of white with a bright face
  fr.push(F([petal(90, 0, 4.4 * k * W, 1.5 * k, 1.1), petal(180 - S[1], 0, 5.2 * k, 1.3 * k, 0.95), petal(180 - S[2], 0, 4 * k, 1.1 * k, 0.85)], [[-0.8 * k, 2.7 * k, 1.15]]));
  fr.push(F([petal(180 - S[0], 1.5 * k, 7.4 * k * W, 1.15 * k, 0.98), petal(180 - S[1], 1.5 * k, 8 * k, 1.1 * k, 0.9), petal(180 - S[2], 1 * k, 6.4 * k, 0.9 * k, 0.75)], [[-0.6 * k, 2 * k, 1.05]]));
  fr.push(F([petal(180 - S[0], 4.5 * k, 9 * k * W, 0.8 * k, 0.72), petal(180 - S[1], 5 * k, 10 * k, 0.8 * k, 0.66), petal(180 - S[2], 4 * k, 8 * k, 0.6 * k, 0.52)], [[-0.4 * k, 1.2 * k, 0.62]]));
  fr.push(F([petal(180 - S[0], 7.6 * k, 10 * k * W, 0.5, 0.46), petal(180 - S[1], 8.4 * k, 11 * k, 0.5, 0.42), petal(180 - S[2], 7 * k, 8.6 * k, 0.5, 0.34)], []));
  return { ...flash(fr.slice(0, n), Math.ceil(11 * k * W) + 1, [26, 34, 42, 46]), n };
};
export const HITS = { s: hit(4, 0.72), m: hit(4, 0.95), b: hit(4, 1.35), wall: hit(4, 0.85, { wall: true }), wallb: hit(4, 1.3, { wall: true }) };

/** A round that ran out of reach: the core lets go, three remnants run on. */
export const FIZZ = flash([
  F([petal(0, -5, 1, 1.4, 0.8), petal(24, 0, 3, 0.6, 0.5)], [[-1, 1.6, 0.9]]),
  F([petal(0, 1, 3.4, 0.6, 0.55), petal(150, 1.6, 3.6, 0.6, 0.45)], []),
  F([petal(0, 4, 5.2, 0.5, 0.36), petal(152, 4, 5, 0.5, 0.3)], []),
], 7, [34, 44, 52]);
