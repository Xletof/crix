// M1 — PIXEL EFFECT ART (`&motion=m1`). Pure pixel data, like m1HeroPaint.js: no Phaser, no DOM, no Math.random.
//
// WHAT WAS WRONG. The shipped explosion is one symmetric yellow starburst in three frames, scaled by up to 2.6, so its
// pixels are 3 to 10 px wide beside a 4 px world; every death is a smooth vector disc and ring. Neither has smoke,
// debris or an afterlife.
//
// THE BLAST. A field of lobes thrown out from the centre, cooled over twelve frames through one fire ramp: a white
// flash with spikes, a lit fireball, orange lobes with dark seams, then smoke that rises, is lit from the upper left
// and comes apart in holes instead of fading. Three SIZES are painted at the 4 px grain; nothing is ever scaled.
import { prng } from './m1Pixels.js';

// hottest first
export const RAMP = {
  fire: ['#ffffff', '#fff6c4', '#ffe07a', '#ffb43c', '#f47a20', '#c24a18', '#7a2a16', '#40201a'],
  smoke: ['#a39d96', '#807a74', '#605c58', '#474442', '#2f2d2d'],
  cyan: ['#ffffff', '#d9fbff', '#7fe8ff', '#2f9fe0', '#1b5fa8', '#153f73'],
  dust: ['#8b877e', '#736f67', '#5a5751', '#434140'],
  spark: ['#ffffff', '#fff0a8', '#ffc94a', '#e88420', '#8a4014'],
  blood: ['#b01a1a', '#8c1212', '#650d0d', '#470a0a'],
  pool: ['#5a0e0e', '#4a0b0b', '#3a0909', '#2c0707'],
  oil: ['#3a372f', '#292721', '#1c1a16', '#141310'],
  ash: ['#ffd9a0', '#f08030', '#8a3a1c', '#3c3432', '#26242a'],
};

const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// value noise on a coarse lattice: lumps, not dust
function noise(x, y, s, cell) {
  const X = Math.floor(x / cell), Y = Math.floor(y / cell), u = x / cell - X, v = y / cell - Y, f = (t) => t * t * (3 - 2 * t);
  const a = hash(X, Y, s), b = hash(X + 1, Y, s), c = hash(X, Y + 1, s), d = hash(X + 1, Y + 1, s);
  return a + (b - a) * f(u) + (c - a) * f(v) + (a - b - c + d) * f(u) * f(v);
}

export const BLAST = { frames: 12, S: { r: 9, lobes: 6 }, M: { r: 15, lobes: 8 }, L: { r: 23, lobes: 10 } };
export const blastSize = (k) => 2 * Math.ceil(BLAST[k].r * 1.5) + 2;

/** Frame `f` of blast size `k` as { w, h, c } cells. */
export function blastFrame(k, f, seed = 1) {
  const { r: R, lobes } = BLAST[k], n = blastSize(k), c = new Array(n * n).fill(null), o = n / 2, t = f / (BLAST.frames - 1), rnd = prng(seed * 977 + R);
  const px = (x, y, col) => { if (x >= 0 && y >= 0 && x < n && y < n) c[y * n + x] = col; };
  if (f === 0) {
    // the flash: a white disc and eight tapering spikes, one frame
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = x + 0.5 - o, dy = y + 0.5 - o, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const sp = Math.pow(Math.abs(Math.cos(a * 2)), 14) * R * 1.15 + Math.pow(Math.abs(Math.sin(a * 2)), 22) * R * 0.95, lim = Math.max(R * 0.5, sp);
      if (d < lim) px(x, y, d < lim * 0.62 || d < R * 0.42 ? RAMP.fire[0] : RAMP.fire[1]);
    }
    return { w: n, h: n, c };
  }
  const L = [];
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2 + (rnd() - 0.5) * 0.7, far = 0.34 + rnd() * 0.42;
    L.push({ a, far, r: 0.34 + rnd() * 0.2 });
  }
  L.push({ a: 0, far: 0, r: 0.62 });
  const out = 1 - Math.pow(1 - Math.min(1, t * 1.9), 3), rise = t * t * R * 0.55, cool = t * 1.25;
  const n1 = L.length, LX = new Float64Array(n1), LY = new Float64Array(n1), LR = new Float64Array(n1), grow = Math.min(1, 0.55 + t * 2.4);
  L.forEach((l, i) => { const d = l.far * R * out; LX[i] = Math.cos(l.a) * d; LY[i] = Math.sin(l.a) * d * 0.92 - rise * (0.6 + l.far); LR[i] = l.r * R * grow * (l.far ? 1 : 1 - t * 0.55); });
  const field = (x, y) => {
    let v = -1;
    for (let i = 0; i < n1; i++) { const a = x - LX[i], b = y - LY[i], u = 1 - Math.sqrt(a * a + b * b) / LR[i]; if (u > v) v = u; }
    return v;
  };
  const eat = Math.max(0, (t - 0.42) * 1.5);                                      // the holes open from here
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x + 0.5 - o, Y = y + 0.5 - o, fv = field(X, Y);
    if (fv < -0.18) continue;                                                      // no noise lifts it into the shape
    const nz = noise(x + f * 0.8, y + f * 1.6, seed, Math.max(2.4, R / 5)), v = fv + (nz - 0.5) * 0.42;
    if (v < 0.04) continue;
    if (eat && noise(x * 1.15, y * 1.15 + f, seed + 9, Math.max(2, R / 6.5)) * 0.72 + Math.min(1, v * 1.4) * 0.5 < eat * 1.02) continue;      // from the rim in: a cloud shrinks, it does not leave its outline
    const heat = v * 0.95 + (nz - 0.5) * 0.35 - cool;                                // 1 = white, < -0.35 = smoke
    if (heat > -0.36) { const i = heat > 0.55 ? 0 : heat > 0.38 ? 1 : heat > 0.22 ? 2 : heat > 0.06 ? 3 : heat > -0.08 ? 4 : heat > -0.18 ? 5 : heat > -0.28 ? 6 : 7; px(x, y, RAMP.fire[i]); continue; }
    const lit = field(X - 1.2, Y - 1.6) - field(X + 1.2, Y + 1.6);                    // the slope toward the upper left
    const s = Math.max(0, Math.min(4, Math.round(1.7 + lit * 5 + t * 1.1 + Math.max(0, t - 0.6) * 3)));
    px(x, y, RAMP.smoke[s]);
  }
  // orphan cells read as dirt on the lens: drop them
  const at = (x, y) => (x >= 0 && y >= 0 && x < n && y < n ? c[y * n + x] : null), gone = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (c[y * n + x] && !at(x - 1, y) && !at(x + 1, y) && !at(x, y - 1) && !at(x, y + 1)) gone.push(y * n + x);
  for (const i of gone) c[i] = null;
  return { w: n, h: n, c };
}
