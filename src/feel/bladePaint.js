// THE BLADE KEY'S PICTURES (`?feel=`): a dark steel lid with his blade lying across it. Cold light runs up the blade as it fills; full, the blade
// springs out past the rim. Where the Super is a red disc that glows all round, this is a dark one with a white line through it: told apart by
// shape and by colour. The colours are the swing's own (GameScene._meleeLungeTrail). Cells, no Phaser, no Math.random.
import { Pix, C, hash } from '../ui/pix.js';
import { lampRing } from '../ui/controlsArt.js';

export const ICE = ['#0c3050', '#1d6fa8', '#3aa8e8', '#90d8ff', '#ffffff'];
export const RUNGS = 15, HUM = 4, GLEAM = 12, WHEEL = 10, CUT = 5, CHIP = 4;
const TAU = Math.PI * 2, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], dot = (x, y, k) => k * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5;
const each = (p, f) => { const c = (p.w - 1) / 2; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) f(x, y, x - c, y - c); return p; };
const turn = (a, b) => { const d = (a - b) % TAU; return d < 0 ? d + TAU : d; };

/** His blade on the diagonal. dy: how far it is lifted; out: cells it stands past its sheath; hue(t, s): the steel's colour, t runs 0 at the guard to 1 at the point, s is -2 (its lit edge) to 2. */
function blade(p, dy, out, hue, grip = ['#8a93a8', '#4a5268']) {
  const q = new Pix(p.w, p.h), a = -5, b = 12 + out * 2;
  each(q, (x, y, dx, y0) => {
    const s = dx + (y0 - dy), t = dx - (y0 - dy), A = Math.abs(s);
    if (t > a && t <= b - A * 1.6 && A <= 2) q.set(x, y, hue((t - a) / (b - a), s));
    else if ((t === a || t === a - 1) && A <= 6) q.set(x, y, A > 4 || s < 0 ? grip[0] : grip[1]);
    else if (t < a - 1 && t >= a - 8 && A <= 1) q.set(x, y, t < a - 6 ? grip[0] : (t & 2) ? grip[1] : grip[0]);
  });
  return p.put(q.outline(C.ink), 0, 0);
}
const inR = (dx, dy, r) => dx * dx + dy * dy <= r * r;
/** heat: how far the cold light has spread over the lid from the blade (0 none, 1 ready, 2 and 3 with each stroke of the chain). */
function steel(p, up, heat = 0) {
  const R = 9.4; each(p, (x, y, dx, dy) => { if (inR(dx, dy, R + 1) || (up && inR(dx, dy - 1, R + 0.4))) p.set(x, y, C.ink); });
  for (let v = up - 1; v >= 0; v--) each(p, (x, y, dx, dy) => { if (inR(dx, dy, R) && !inR(dx, dy + up, R)) p.set(x, y, dy > R - 2 ? '#0d1019' : '#232b3b'); });
  return each(p, (x, y, dx, d) => { const dy = d + up; if (!inR(dx, dy, R)) return; const rim = !inR(dx, dy, R - 1), s = Math.abs(dx + dy); p.set(x, y, rim ? (dx * 0.6 + dy < 0 ? (up ? '#c6d6ea' : '#4b566f') : up ? '#55617b' : '#1b2130') : up ? (heat && s < 2.5 + heat * 2.5 ? ICE[1] : heat && s < 4.5 + heat * 2.5 ? '#1c3a58' : '#2b3446') : '#171c29'); });
}
/** Filling: light up to rung `l` of the blade, humming. */
function fill(l, t) {
  const p = steel(new Pix(27, 27), 0), k = l / RUNGS;
  each(p, (x, y, dx, dy) => { const s = Math.abs(dx + dy), u = (dx - dy + 5) / 17; if (l && inR(dx, dy, 8) && s > 2 && s < 6 && u < k && dot(x + t, y, 0.62 - s * 0.09)) p.set(x, y, ICE[0]); });
  return blade(p, 0, 0, (u, s) => (u > k ? (s < 0 ? '#5d6880' : s === 0 ? '#465067' : '#39435a') : k - u < 0.13 ? ICE[4] : s < 0 ? ICE[4] : s === 0 ? ((u * 9 + t) % 4 < 1 ? ICE[4] : ICE[3]) : ICE[2]), l ? ['#a3b2cc', '#4a5268'] : ['#646d84', '#39435a']);
}
/** Ready: the lid stands up, the blade is out, and a gleam runs along it. cuts: how many of the three strokes are spent; the lid burns brighter with each. */
function drawn(t, o = {}) {
  const up = o.up ?? 2, p = steel(new Pix(41, 41), up, o.white ? 0 : 1 + (o.cuts || 0)), g = o.cuts ? (t / HUM) * 1.2 : t / GLEAM * 2.2 - 0.3;
  if (o.white) each(p, (x, y, dx, d) => { if (inR(dx, d + up, 9.4)) p.set(x, y, ICE[inR(dx, d + up, 8.4) ? 4 : 3]); });
  return blade(p, -up, o.out ?? 5, (u, s) => (o.white ? ICE[2] : Math.abs(u - g) < 0.14 ? ICE[4] : s < 0 ? ICE[4] : s === 0 ? '#d8f0ff' : ICE[3]), ['#dbe6f4', '#6b7a96']);
}
/** Two wings of light that whip round the rim once a beat, then rest. */
function wheel(t, full) {
  const p = new Pix(51, 51), a0 = -Math.PI / 4 + t / 6 * Math.PI, live = t < 6 || full;
  return each(p, (x, y, dx, dy) => {
    const r = Math.hypot(dx, dy), s = Math.abs(dx + dy); if (r < 11) return;
    if (live && r < 20) { const a = Math.atan2(dy, dx); for (const o of [0, Math.PI]) { const tail = turn(a0 + o, a) / (full ? 2.3 : 1.9); if (tail < 1) { const w = (full ? 2.7 : 2) * (1 - tail), q = Math.abs(r - 14.6 - (1 - tail) * 1.4); if (q < w && dot(x, y, 1.35 - tail)) { p.set(x, y, tail < 0.22 ? ICE[4] : tail < 0.55 ? ICE[3] : ICE[2]); return; } } } }
    const g = (1 - (r - 12) / 11) * (0.4 + 0.6 * (1 - Math.min(1, s / r))); if (g > 0) p.set(x, y, ICE[1], 1, 20 + Math.round(g * 5) * 20);
  });
}
/** A stroke: two crescents that cross the key and fly off its sides. */
function cut(t) {
  const p = new Pix(63, 63), far = [3, 9, 15, 20, 24][t], w = [3.2, 3, 2.3, 1.5, 0.9][t], k = [1, 1, 0.85, 0.55, 0.32][t];
  return each(p, (x, y, dx, dy) => { const u = (dx - dy) / Math.SQRT2, v = (dx + dy) / Math.SQRT2; for (const sg of [-1, 1]) { const r = Math.hypot(v * sg - far + 17, u), q = Math.abs(r - 17), W = w * (1 - (u / 19) ** 2); if (v * sg > far - 15 && W > 0 && q < W && dot(x, y, k)) { p.set(x, y, q < W * 0.4 ? ICE[4] : t < 3 ? ICE[3] : ICE[2]); return; } } });
}
/** A hit feeds it: chips struck off the blade, both ways across it. */
function chip(t) {
  const p = new Pix(43, 43), c = 21; for (let i = 0; i < 8; i++) { const sg = i % 2 ? 1 : -1, u = (hash(i, 2, 9) - 0.5) * 13, r = 11 + t * (1.8 + hash(i, 5, 3) * 1.6), a = Math.PI / 4 + (sg < 0 ? Math.PI : 0) + (hash(i, 8, 1) - 0.5) * 0.9; for (let q = 0; q < 3 - t * 0.7; q++) p.set(Math.round(c + Math.cos(a) * (r - q) + u * 0.5), Math.round(c + Math.sin(a) * (r - q) - u * 0.5), q ? ICE[3] : t < 2 ? ICE[4] : ICE[2]); }
  return p;
}
/** The thumb's bead while it aims. */
function bead() { const p = new Pix(17, 17); return each(p, (x, y, dx, dy) => { const d = Math.hypot(dx, dy), s = Math.abs(dx + dy); if (d < 7.8) p.set(x, y, d > 6.7 ? C.ink : d > 5.6 ? (dx * 0.6 + dy < 0 ? ICE[3] : ICE[1]) : s < 2 ? ICE[4] : s < 4 ? ICE[2] : ICE[1]); }); }
/** One stroke of the three, above the key: to come, or spent. */
function tick(on) { const p = new Pix(8, 9); for (let y = 0; y < 7; y++) for (let x = 0; x < 2; x++) p.set(1 + x + ((6 - y) >> 1), 1 + y, on ? (x ? ICE[3] : ICE[4]) : x ? '#39435a' : '#5d6880'); return p.outline(C.ink); }

export function bladePictures(o) {
  for (let l = 0; l <= RUNGS; l++) for (let t = 0; t < HUM; t++) o[`fill-${l}-${t}`] = fill(l, t);
  for (let t = 0; t < GLEAM; t++) o[`drawn-${t}`] = drawn(t); for (const n of [1, 2]) for (let t = 0; t < HUM; t++) o[`chain${n}-${t}`] = drawn(t, { cuts: n });
  o['drawn-half'] = drawn(4, { out: 2 }); o['drawn-down'] = drawn(4, { up: 0 }); o['drawn-white'] = drawn(0, { white: true }); o['drawn-white-down'] = drawn(0, { white: true, up: 0 });
  for (let i = 0; i <= 3; i++) o[`edge-${i}`] = lampRing(27, 11.6, 3, i, 0, ICE[3], ICE[2], '#1f2a3c'); o['edge-hot'] = lampRing(27, 11.6, 3, 3, 0, ICE[4]);
  for (let t = 0; t < WHEEL; t++) o[`wheel-${t}`] = wheel(t); for (let t = 0; t < 6; t++) o[`storm-${t}`] = wheel(t, true); for (let t = 0; t < CUT; t++) o[`cut-${t}`] = cut(t); for (let t = 0; t < CHIP; t++) o[`chip-${t}`] = chip(t);
  o['bead-ice'] = bead(); o['tick-off'] = tick(false); o['tick-on'] = tick(true); return o;
}
