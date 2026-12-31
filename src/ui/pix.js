// THE INTERFACE'S PAINTBOX: pictures as plain arrays, one entry per cell. No Phaser and no DOM, so node can draw them too
// (tools/ui/sheet.mjs). Nothing here draws Math.random: a menu must not move a fight.
import { hash, noise } from '../world/raster.js';
export { hash, noise };

// ink is every outline; pale and steel are the two voices of plain text; the rest have jobs (docs/engineering/ui.md)
export const C = {
  ink: '#080a12', night: '#10131d', pale: '#eef3fa', steel: '#8e9eb8', dim: '#5d6880', red: '#ff2020', blood: '#8c1016',
  sky: '#90d8ff', blue: '#2f9bea', deep: '#17508c', gold: '#ffd050', amber: '#c98a26', orange: '#ff9a3c', green: '#3fdf6b', moss: '#1b7a3c', purple: '#b06cff', cream: '#f3ecdc', paper: '#d9cfb8',
};
const memo = new Map();
export const rgb = (h) => { let v = memo.get(h); if (!v) { v = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; memo.set(h, v); } return v; };

export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
  set(x, y, c, k = 1, a = 255) { if (x < 0 || y < 0 || x >= this.w || y >= this.h || !c) return this; const i = (y * this.w + x) * 4, q = typeof c === 'string' ? rgb(c) : c; this.d[i] = q[0] * k; this.d[i + 1] = q[1] * k; this.d[i + 2] = q[2] * k; this.d[i + 3] = a; return this; }
  a(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[(y * this.w + x) * 4 + 3]; }
  rect(x, y, w, h, c, k, a) { for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) this.set(x + u, y + v, c, k, a); return this; }
  clear(x, y) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[(y * this.w + x) * 4 + 3] = 0; return this; }
  /** Rows of letters, each a colour of `map`; '.' is nothing. */
  art(rows, map = KEY, ox = 0, oy = 0) { rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (map[r[x]]) this.set(ox + x, oy + y, map[r[x]]); }); return this; }
  put(p, x, y) { for (let v = 0; v < p.h; v++) for (let u = 0; u < p.w; u++) { const i = (v * p.w + u) * 4; if (p.d[i + 3]) this.set(x + u, y + v, [p.d[i], p.d[i + 1], p.d[i + 2]], 1, p.d[i + 3]); } return this; }
  /** Every empty cell that touches the drawing becomes ink. */
  outline(c = C.ink, diag = true) { const e = []; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { if (this.a(x, y)) continue; let t = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if ((diag || !u || !v) && this.a(x + u, y + v) === 255) t = 1; if (t) e.push(x, y); } for (let i = 0; i < e.length; i += 2) this.set(e[i], e[i + 1], c); return this; }
}
export const KEY = { k: C.ink, n: '#1c2130', d: '#333b4e', g: '#5c677f', l: '#9aa8c0', w: C.pale, s: C.sky, b: C.blue, B: C.deep, r: C.red, R: C.blood, o: C.orange, y: C.gold, Y: C.amber, G: C.green, M: C.moss, p: C.purple, P: '#5f3796', c: C.cream };

// ── SLABS ── a button is a lid on the deck: ink line, an edge that catches the light, a worn top, and a dark front that says how
// far it can sink. Painted for its size, never stretched, so no two are worn alike.
export const TONES = {
  pale: { top: '#c3cede', lit: '#f4f8fd', low: '#9aa7bd', front: '#4d586f', foot: '#2b3345', text: C.ink },
  steel: { top: '#4b566f', lit: '#93a3bf', low: '#3b4459', front: '#262d3e', foot: '#161a26', text: C.pale },
  dark: { top: '#272d3d', lit: '#55617b', low: '#1e2331', front: '#151925', foot: '#0d1019', text: C.steel },
};
/** The lid itself, w x h cells. */
export function face(w, h, tone, seed = 1) {
  const p = new Pix(w, h), t = typeof tone === 'string' ? TONES[tone] : tone, cut = (x, y) => (x === 0 || x === w - 1) && (y === 0 || y === h - 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (cut(x, y)) continue;
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) { p.set(x, y, C.ink); continue; }
    const wear = noise(x * 0.11, y * 0.32, seed), grit = hash(x, y, seed); let c = t.top, k = 1;
    if (y === 1) { c = t.lit; if (grit > 0.94) c = t.top; } else if (x === 1) { c = t.lit; k = 0.86; } else if (y === h - 2 || x === w - 2) c = t.low;
    else { if (wear > 0.66) k = 0.93; if (wear < 0.28) k = 1.05; if (grit > 0.985) k = 0.82; if (noise(x * 0.05 + 9, y * 0.9, seed + 4) > 0.86) k = 1.1; }
    p.set(x, y, c, k);
  }
  if (w > 24 && h > 9) for (const [x, y] of [[4, 4], [w - 5, 4], [4, h - 5], [w - 5, h - 5]]) p.set(x, y, t.front).set(x, y + 1, t.lit, 0.9);
  return p;
}
/** What the lid stands on: its front, `d` cells of it, and the hard shadow it throws down to the right. */
export function foot(w, h, d, tone) {
  const p = new Pix(w + 2, h + d + 2), t = typeof tone === 'string' ? TONES[tone] : tone;
  for (let y = 0; y < h + d; y++) for (let x = 0; x < w; x++) if (y > 2) p.set(x + 2, y + 2, C.ink, 1, 110);
  for (let y = 1; y < h + d; y++) for (let x = 0; x < w; x++) { const e = x === 0 || x === w - 1 || y === h + d - 1; if ((x === 0 || x === w - 1) && y === h + d - 1) { p.clear(x, y); continue; } p.set(x, y, e ? C.ink : y >= h + d - 2 ? t.foot : t.front, x === 1 && !e ? 1.2 : 1); }
  return p;
}
/** A sunk plate: dark, and lit on its lower edge because it is a hole. */
export function well(w, h, seed = 1, o = {}) {
  const p = new Pix(w, h), base = o.base || '#121623'; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if ((x === 0 || x === w - 1) && (y === 0 || y === h - 1)) continue;
    const e = x === 0 || y === 0 || x === w - 1 || y === h - 1; p.set(x, y, e ? C.ink : y === 1 || x === 1 ? '#070910' : y === h - 2 ? '#3a4459' : x === w - 2 ? '#283042' : base, e ? 1 : 0.94 + 0.1 * noise(x * 0.2, y * 0.4, seed), o.alpha ?? 255); }
  return p;
}
/** A card: cream, a thin frame, nothing else. The films put lessons on it. */
export function card(w, h, seed = 1) {
  const p = new Pix(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const e = x === 0 || y === 0 || x === w - 1 || y === h - 1, f = x === 4 || y === 4 || x === w - 5 || y === h - 5, inside = x >= 4 && y >= 4 && x <= w - 5 && y <= h - 5; p.set(x, y, e || (f && inside) ? C.ink : C.cream, e || (f && inside) ? 1 : 0.985 + 0.02 * hash(x >> 1, y >> 1, seed)); }
  return p;
}
