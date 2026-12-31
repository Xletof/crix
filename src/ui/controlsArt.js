// THE THUMBS' HARDWARE: round lids and sockets set into the picture. A lid that is ready stands up out of its socket and its lamps are lit;
// one that is not lies flush and dark. Shape says "ready" before colour does. Cells of 4 px at the player's 100%.
import { Pix, C, KEY } from './pix.js';
import { ICONS } from './icons.js';

const inR = (x, y, c, r) => (x - c) ** 2 + (y - c) ** 2 <= r * r;
/** A round lid of radius r (cells) that stands `up` cells out of its socket. tone: [top, lit, low, front, foot]. */
export function lid(size, r, up, tone, ico, tint) {
  const p = new Pix(size, size), c = (size - 1) / 2, [top, lit, low, front, foot] = tone;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (inR(x, y, c, r + 1)) p.set(x, y, C.ink);
    if (up && inR(x, y - 1, c, r + 0.2)) p.set(x, y, C.ink);
  }
  for (let v = up - 1; v >= 0; v--) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (inR(x, y, c, r) && !inR(x, y + up, c, r)) p.set(x, y, y > c + r - 2 ? foot : front);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const Y = y + up; if (!inR(x, Y, c, r)) continue; const e = !inR(x, Y, c, r - 1); const d = (x - c) * 0.6 + (Y - c); p.set(x, y, e ? (d < 0 ? lit : low) : top, 1); }
  if (ico) { const rows = ICONS[ico], w = rows[0].length, h = rows.length, X = Math.round(c - (w - 1) / 2), Y = Math.round(c - (h - 1) / 2) - up, q = new Pix(size, size).art(rows, tint ? { ...KEY, ...tint } : KEY, X, Y); q.outline(C.ink); p.put(q, 0, 0); }
  return p;
}
/** A ring of `n` lamps with `lit` of them on; the next one may be part way there. on/off/half are colours. */
export function lampRing(size, r, n, lit, frac = 0, on = C.sky, half = C.blue, off = '#232b3b') {
  const p = new Pix(size, size), c = (size - 1) / 2, T = Math.PI * 2, gap = 1.7 / r;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x - c, y - c); if (d > r + 1.05 || d < r - 1.95) continue; let a = Math.atan2(x - c, -(y - c)); if (a < 0) a += T;
    const s = Math.floor(a / T * n), u = (a / T * n - s) * T / n; if (n > 1 && (u < gap / 2 || u > T / n - gap / 2)) { p.set(x, y, C.ink); continue; }
    if (d > r + 0.35 || d < r - 1.3) { p.set(x, y, C.ink); continue; }
    p.set(x, y, s < lit ? on : s === lit && frac > 0 && u / (T / n) < frac ? half : off);
  }
  return p;
}
/** Where a stick rests: a socket cut into the picture. The floor stays visible through it. */
export function socket(size, r, live) {
  const p = new Pix(size, size), c = (size - 1) / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x - c, y - c); if (d > r + 1.05) continue;
    if (d > r + 0.1 || (d < r - 1.7 && d > r - 2.6)) p.set(x, y, C.ink, 1, 235);
    else if (d >= r - 1.7) p.set(x, y, live ? C.sky : (y - c) + (x - c) * 0.6 > 0 ? '#6b7a96' : '#333c50', 1, 255);
    else p.set(x, y, C.ink, 1, d > r - 5 ? 120 : 84);
  }
  for (const [u, v] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) for (let k = 0; k < 3; k++) for (let q = -(2 - k); q <= 2 - k; q++) p.set(Math.round(c + u * (r - 6 + k) + v * q), Math.round(c + v * (r - 6 + k) + u * q), live ? C.sky : '#6b7a96', 1, 235);
  return p;
}
const STEEL = ['#4b566f', '#a3b2cc', '#363f54', '#262d3e', '#161a26'], DARK = ['#1f2536', '#39435a', '#171c29', '#11141e', '#0c0f17'], LIVE = ['#17508c', '#b9e6ff', '#123c69', '#0e2c4d', '#0a1c31'], HOT = ['#2f9bea', '#ffffff', '#1f74b8', '#17508c', '#0e2c4d'];
const FLAT = { w: '#5d6880', l: '#465067', g: '#363f54', s: '#465067' };
export function controls() {
  const o = {};
  o['stick'] = socket(47, 22); o['stick-live'] = socket(47, 22, true);
  o['knob-move'] = lid(25, 10.4, 2, STEEL, 'move'); o['knob-aim'] = lid(25, 10.4, 2, STEEL, 'aim'); o['knob'] = lid(25, 10.4, 2, LIVE);
  o['super-off'] = lid(33, 11.6, 0, DARK, 'super', FLAT); o['super-on'] = lid(33, 12, 2, HOT, 'super', { l: '#c9ecff', g: '#90d8ff' });
  o['melee-off'] = lid(27, 8.8, 0, DARK, 'blade', FLAT); o['melee-on'] = lid(27, 9.2, 2, STEEL, 'blade');
  o['dash-off'] = lid(31, 10.8, 0, DARK, 'dash', FLAT); o['dash-on'] = lid(31, 11.2, 2, LIVE, 'dash');
  for (let i = 0; i <= 4; i++) for (let f = 0; f < (i < 4 ? 4 : 1); f++) o[`ring-super-${i * 4 + f}`] = lampRing(33, 14.5, 4, i, f / 4);
  for (let i = 0; i <= 3; i++) for (let f = 0; f < (i < 3 ? 4 : 1); f++) o[`ring-melee-${i * 4 + f}`] = lampRing(27, 11.6, 3, i, f / 4, C.pale, C.steel);
  for (let n = 2; n <= 5; n++) for (let i = 0; i <= n; i++) for (let f = 0; f < (i < n ? 5 : 1); f++) o[`ring-dash${n}-${i * 5 + f}`] = lampRing(31, 13.6, n, i, f / 5);
  // pushed: the same lid level with the picture. Hot: every lamp of a ring at once, for the blink that says "now"
  o['super-down'] = lid(33, 12, 0, HOT, 'super', { l: '#c9ecff', g: '#90d8ff' }); o['melee-down'] = lid(27, 9.2, 0, STEEL, 'blade'); o['dash-down'] = lid(31, 11.2, 0, LIVE, 'dash');
  o['ring-super-hot'] = lampRing(33, 14.5, 4, 4, 0, '#ffffff'); o['ring-melee-hot'] = lampRing(27, 11.6, 3, 3, 0, C.sky);
  o['btn-pause'] = lid(17, 7, 2, STEEL, 'pause'); o['btn-knife'] = lid(29, 12, 2, STEEL, 'knife'); o['btn-slice'] = lid(29, 12, 2, STEEL, 'slice');
  return o;
}
