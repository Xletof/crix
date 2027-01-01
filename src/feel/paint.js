// WHAT THE THUMBS SEE (`?feel=`): the light on the stick's rim, and the Super key with a reactor core in it. Cells of 4 px at the player's
// 100%, painted once into one sheet. No Phaser and no DOM: node draws it too (tools/ui/feel.mjs). No Math.random.
import { Pix, C, hash } from '../ui/pix.js';
import { ICONS } from '../ui/icons.js';
import { lampRing } from '../ui/controlsArt.js';
import { bladePictures } from './bladePaint.js';

// the Super's own plasma, as it leaves the gun (src/shots/palette.js): rim, deep, hue, light, core
export const HOT = ['#5c0410', '#d00c20', '#ff2a36', '#ffa6ac', '#ffffff'];
export const LEVELS = 20, BOIL = 6, TURN = 8, BEAT = 10, SIMMER = 6, POP = 6, SPARK = 4, WAYS = 16;
const TAU = Math.PI * 2, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], dot = (x, y, k) => k * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5;
const each = (p, f) => { const c = (p.w - 1) / 2; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) f(x, y, Math.hypot(x - c, y - c), Math.atan2(y - c, x - c)); return p; };

const SUPER = ICONS.super, IW = SUPER[0].length, IH = SUPER.length;
/** The Super's mark with a dark line round it. hue(x, y, letter) colours its cells. */
function mark(p, dy, hue) {
  const X = Math.round((p.w - IW) / 2), Y = Math.round((p.h - IH) / 2) + dy, q = new Pix(p.w, p.h);
  for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) if (SUPER[y][x] !== '.') q.set(X + x, Y + y, hue(X + x, Y + y, SUPER[y][x])); q.outline(C.ink); return p.put(q, 0, 0);
}

/** The core while it fills: a dark well behind glass, plasma up to `lv` of its 20 rows, boiling. What of the mark it has reached is hot. */
function core(lv, t) {
  const R = 11.4, p = new Pix(25, 25), c = 12, ph = t / BOIL * TAU, high = lv >= 15, foot = c + 10, top = foot - lv + 1;
  const face = (x) => top + (lv === 0 ? 9 : Math.round(0.9 * Math.sin(x * 0.62 + ph) + 0.8 * Math.sin(x * 1.13 - ph * 2)));
  each(p, (x, y, d) => {
    if (d > R + 1) return; if (d > R) { p.set(x, y, C.ink); return; }
    const k = y - face(x); let h;
    if (k < 0) h = d > R - 1.1 && y < c ? '#05060c' : y + x < 13 && d > R - 3 && d < R - 1.6 ? '#3b2731' : lv && k >= -3 && dot(x, y, 0.34) ? HOT[0] : '#170b12';
    else {
      const swirl = Math.sin(x * 0.7 + Math.sin(y * 0.55 + ph) * 1.6) + Math.sin(y * 0.8 + ph + x * 0.25); h = k === 0 ? (high ? HOT[4] : HOT[3]) : k === 1 ? (high ? HOT[3] : HOT[2]) : swirl > (high ? 0.3 : 1.05) ? HOT[2] : swirl < (high ? -1.35 : -0.75) ? '#8c0a18' : HOT[1];
      if (d > R - 1.1 && k > 1) h = HOT[0];
    }
    p.set(x, y, h);
  });
  for (let i = 0; i < 4; i++) { const u = (t / BOIL + i * 0.27) % 1, x = c + Math.round([-6, 5, -2, 8][i] * (0.9 + 0.1 * u)), y = Math.round(foot - 1 - u * lv); if (lv > 3 && y > face(x) + 1 && Math.hypot(x - c, y - c) < R - 2) p.set(x, y, HOT[3]); }
  return mark(p, 0, (x, y, l) => (y >= face(x) ? (l === 'w' ? HOT[4] : HOT[3]) : l === 'w' ? '#8a93a8' : l === 'l' ? '#646d84' : '#4a5268'));
}

/** Full: the lid stands up out of its socket and burns. up: cells it stands. */
function lid(t, up, white) {
  const p = new Pix(33, 33), c = 16, R = 12.4, ph = t / TURN * TAU, inR = (x, y, r) => (x - c) ** 2 + (y - c) ** 2 <= r * r;
  each(p, (x, y) => { if (inR(x, y, R + 1) || (up && inR(x, y - 1, R + 0.4))) p.set(x, y, C.ink); });
  for (let v = up - 1; v >= 0; v--) each(p, (x, y) => { if (inR(x, y, R) && !inR(x, y + up, R)) p.set(x, y, y > c + R - 2 ? '#3a0610' : '#8c0a18'); });
  each(p, (x, y) => {
    const Y = y + up, d = Math.hypot(x - c, Y - c); if (d > R) return; if (white) { p.set(x, y, d > R - 1 ? HOT[3] : HOT[4]); return; }
    if (d > R - 1) { p.set(x, y, (x - c) * 0.6 + (Y - c) < 2 ? HOT[3] : HOT[1]); return; }
    const h = 1.12 - d / R + 0.2 * Math.sin(x * 0.75 + ph + 1.3 * Math.sin(Y * 0.5 - ph)) + 0.17 * Math.sin(Y * 0.95 + x * 0.3 - ph); p.set(x, y, h > 0.86 ? HOT[3] : h > 0.3 ? HOT[2] : h > 0.02 ? HOT[1] : '#8c0a18');
  });
  return mark(p, -up, (x, y, l) => (white ? HOT[2] : l === 'w' ? HOT[4] : l === 'l' ? '#ffe4e6' : HOT[3]));
}

/** What the thumb drags to aim it: a white-hot bead. */
function bead() { const p = new Pix(21, 21), c = 10; return each(p, (x, y, d) => { if (d < 9.6) p.set(x, y, d > 8.5 ? C.ink : d > 7.4 ? (x + y < 2 * c ? HOT[4] : HOT[2]) : d > 5 ? HOT[2] : d > 3.2 ? HOT[3] : HOT[4]); }); }

/** The glow of a full key: flames standing off its rim, breathing, and with every beat a ring that runs outward and breaks up. */
function beat(t) {
  const S = 59, p = new Pix(S, S), u = t / BEAT, ph = u * TAU, swell = [1, 0.86, 0.66, 0.5, 0.36, 0.26, 0.2, 0.28, 0.5, 0.78][t], wave = 15 + t * 2.3, W = t < 7 ? 1 - t / 7 : 0;
  return each(p, (x, y, d, a) => {
    if (d < 13 || d > 29.4) return; const reach = 17.4 + 6.2 * swell + (1.3 + 1.5 * swell) * Math.sin(a * 7 + ph) + 1.3 * Math.sin(a * 11 - ph * 2), k = (reach - d) / (reach - 14);
    if (W && Math.abs(d - wave) < 0.9 && dot(x, y, 0.35 + W)) { p.set(x, y, t < 2 ? HOT[4] : t < 4 ? HOT[3] : HOT[2]); return; }
    if (k > 0.72 || (k > 0 && dot(x, y, k * 1.45))) { p.set(x, y, k > 0.8 && swell > 0.45 ? HOT[3] : k > 0.5 ? HOT[2] : k > 0.24 ? HOT[1] : '#8c0a18'); return; }
    const g = 1 - (d - 14) / (9 + 6 * swell); if (g > 0) p.set(x, y, '#c00a1c', 1, 26 + Math.round(g * 5) * 18);
  });
}
/** Nearly there: it licks over the rim. */
function simmer(t) {
  const p = new Pix(43, 43), ph = t / SIMMER * TAU;
  return each(p, (x, y, d, a) => { if (d < 13 || d > 20.5) return; const reach = 15.1 + 1.5 * Math.sin(a * 5 + ph) + 1.7 * Math.sin(a * 8 - ph), k = reach - d; if (k > 0) p.set(x, y, k > 1.6 ? HOT[2] : k > 0.7 ? HOT[1] : HOT[0]); });
}
/** The moment it is full: a ring of white heat and sixteen splinters, going out by losing cells. */
function pop(t) {
  const p = new Pix(75, 75), c = 37, r = [16, 21, 26, 30, 33, 35.5][t], w = [3.2, 2.8, 2, 1.5, 1, 0.8][t], k = [1, 1, 0.8, 0.55, 0.35, 0.2][t], hue = [HOT[4], HOT[4], HOT[3], HOT[2], HOT[1], HOT[0]][t];
  each(p, (x, y, d) => { if (Math.abs(d - r) < w && dot(x, y, k)) p.set(x, y, Math.abs(d - r) < w * 0.45 ? hue : HOT[Math.max(0, 3 - (t >> 1))]); });
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU, l = i % 2 ? 6 : 3; for (let q = 0; q < l - t * 0.7; q++) { const R = r + 2 + q, x = Math.round(c + Math.cos(a) * R), y = Math.round(c + Math.sin(a) * R); p.set(x, y, q > 2 ? HOT[3] : HOT[4]); if (i % 2 && t < 3) p.set(x + 1, y, HOT[2]); } }
  return p;
}
/** A hit feeds it: sparks off the rim. */
function spark(t) {
  const p = new Pix(47, 47), c = 23; if (!t) each(p, (x, y, d) => { if (d > 12.4 && d < 15.4) p.set(x, y, d > 14.4 ? HOT[2] : HOT[4]); });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + hash(i, 3, 5) * 0.5 - 1.2, r = 15.5 + t * (1.5 + hash(i, 7, 2) * 1.7); for (let q = 0; q < 3 - t * 0.7; q++) p.set(Math.round(c + Math.cos(a) * (r - q)), Math.round(c + Math.sin(a) * (r - q)), q ? HOT[2] : t < 2 ? HOT[4] : HOT[3]); }
  return p;
}

/** The lit part of the stick's rim: a bow of it, and a point on its outside. [picture, its centre from the ring's centre, cells]. */
function way(i) {
  const a0 = i / WAYS * TAU, big = new Pix(61, 61), c = 30, dir = [Math.cos(a0), Math.sin(a0)];
  each(big, (x, y, d, a) => {
    const off = Math.abs(Math.atan2(Math.sin(a - a0), Math.cos(a - a0))), u = (x - c) * dir[0] + (y - c) * dir[1], v = Math.abs(-(x - c) * dir[1] + (y - c) * dir[0]);
    if (d >= 19.9 && d <= 23.2 && off < 0.5) big.set(x, y, off > 0.4 || d < 20.7 ? C.sky : '#ffffff'); else if (u > 24.2 && u < 28.2 && v < (28.2 - u) * 1.05 + 0.3) big.set(x, y, '#ffffff');
  });
  big.outline(C.ink); const n = 25, X = Math.round(c + dir[0] * 21) - 12, Y = Math.round(c + dir[1] * 21) - 12, p = new Pix(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = ((Y + y) * 61 + X + x) * 4; if (X + x >= 0 && Y + y >= 0 && X + x < 61 && Y + y < 61 && big.d[q + 3]) p.set(x, y, [big.d[q], big.d[q + 1], big.d[q + 2]]); }
  return [p, [X + 12 - c, Y + 12 - c]];
}

export function paint() {
  const o = {}, at = [];
  for (let l = 0; l <= LEVELS; l++) for (let t = 0; t < BOIL; t++) o[`core-${l}-${t}`] = core(l, t);
  for (let t = 0; t < TURN; t++) o[`on-${t}`] = lid(t, 2); o.down = lid(2, 0); o.flash = lid(0, 2, true); o['flash-down'] = lid(0, 0, true); o.bead = bead();
  for (let i = 0; i <= 4; i++) o[`rim-${i}`] = lampRing(33, 14.5, 4, i, 0, HOT[2], HOT[1], '#2b1a24'); o['rim-hot'] = lampRing(33, 14.5, 4, 4, 0, HOT[4]);
  for (let t = 0; t < BEAT; t++) o[`beat-${t}`] = beat(t); for (let t = 0; t < SIMMER; t++) o[`simmer-${t}`] = simmer(t); for (let t = 0; t < POP; t++) o[`pop-${t}`] = pop(t); for (let t = 0; t < SPARK; t++) o[`spark-${t}`] = spark(t);
  for (let i = 0; i < WAYS; i++) { const [p, off] = way(i); o[`way-${i}`] = p; at.push(off); }
  bladePictures(o);
  const W = 512, put = [], frames = {}; let x = 1, y = 1, row = 0;
  for (const [k, p] of Object.entries(o).sort((a, b) => b[1].h - a[1].h)) { if (x + p.w + 1 > W) { x = 1; y += row + 1; row = 0; } put.push([p, x, y]); frames[k] = [x, y, p.w, p.h]; x += p.w + 1; row = Math.max(row, p.h); }
  let H = 64; while (H < y + row + 1) H *= 2; const d = new Uint8ClampedArray(W * H * 4); for (const [p, X, Y] of put) for (let v = 0; v < p.h; v++) d.set(p.d.subarray(v * p.w * 4, (v + 1) * p.w * 4), ((Y + v) * W + X) * 4);
  return { w: W, h: H, used: y + row, d, frames, at };
}
