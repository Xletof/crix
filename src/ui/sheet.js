// ONE SHEET for the whole interface: the lettering, the icons, the thumbs' hardware and the readouts. Everything on it draws from one
// texture, so the HUD is a handful of quads in one batch and a changing number uploads nothing.
import { Pix, C, KEY, hash } from './pix.js';
import { GLYPHS, ROWS } from './glyphs.js';
import { ICONS } from './icons.js';
import { controls } from './controlsArt.js';

/** A letter. ink: a dark line all round and a cell of depth under it, so it reads on any floor. White, so a tint colours it. */
function glyph(c, ink) {
  const [w, ...r] = GLYPHS[c], o = ink ? 1 : 0, p = new Pix(w + 2 * o, ROWS + (ink ? 3 : 0));
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < w; x++) if ((r[y] >> (w - 1 - x)) & 1) p.set(x + o, y + o, '#ffffff', ink && y >= ROWS - 2 ? 0.86 : 1);
  if (ink) { p.outline(C.ink); for (let x = 0; x < p.w; x++) for (let y = p.h - 1; y > 0; y--) if (!p.a(x, y) && p.a(x, y - 1)) { p.set(x, y, C.ink); break; } }
  return p;
}
const icon = (rows, map) => new Pix(rows[0].length + 2, rows.length + 2).art(rows, map || KEY, 1, 1).outline(C.ink);

// an arrowhead for the edge of the picture, pointing right / down-right; the other six are these turned by quarters
const RIGHT = ['ww......', 'wwww....', 'wwwwww..', 'wwwwwwww', 'wwwwwwww', 'wwwwww..', 'wwww....', 'ww......'];
const DIAG = ['......ww', '.....www', '....wwww', '...wwwww', '..wwwwww', '.wwwwwww', 'wwwwwwww', 'wwwwwwww'];
function quarter(p) { const q = new Pix(p.h, p.w); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const i = (y * p.w + x) * 4; if (p.d[i + 3]) q.set(p.h - 1 - y, x, [p.d[i], p.d[i + 1], p.d[i + 2]], 1, p.d[i + 3]); } return q; }

function readouts() {
  const o = {};
  o.dot = new Pix(1, 1).set(0, 0, '#ffffff');
  // the bar he lives in: a sunk channel with ten cells; the fill lies under this frame
  const hp = new Pix(76, 8); for (let y = 0; y < 8; y++) for (let x = 0; x < 76; x++) { const e = y === 0 || y === 7 || x === 0 || x === 75; if (e && !((x === 0 || x === 75) && (y === 0 || y === 7))) hp.set(x, y, y === 7 ? '#3a4459' : C.ink); else if (!e && (x % 7.4 < 1 && x > 6 && x < 72)) hp.set(x, y, C.ink); }
  o['hp-frame'] = hp;
  // teeth: where a hit came from, bitten into the edge of the picture. Three depths, so it cools in steps
  for (const [n, k] of [['a', 7], ['b', 5], ['c', 3]]) { const p = new Pix(64, k + 1); for (let x = 0; x < 64; x++) { const t = 1 - Math.abs(x - 31.5) / 32, d = Math.round(k * t * ((x >> 2) % 2 ? 1 : 0.62)); for (let y = 0; y < d; y++) p.set(x, y, '#ffffff', y > d - 2 ? 0.55 : 1); } o['bite-' + n] = p; }
  // low on health: a row of the same teeth all along an edge
  const low = new Pix(300, 3); for (let x = 0; x < 300; x++) for (let y = 0; y < ((x >> 2) % 2 ? 3 : 1); y++) low.set(x, y, '#ffffff'); o.low = low;
  // arrows, eight ways: 0 = right, clockwise
  let a = icon(RIGHT), d = icon(DIAG); for (let i = 0; i < 4; i++) { o['arrow-' + i * 2] = a; o['arrow-' + (i * 2 + 1)] = d; a = quarter(a); d = quarter(d); }
  // lamps: off, on, white hot
  for (const [n, c, h] of [['off', '#2a3245', '#3a4459'], ['on', '#ffffff', '#ffffff']]) { const p = new Pix(6, 6); p.rect(1, 1, 4, 4, c).rect(1, 1, 4, 1, h); p.outline(C.ink, false); o['lamp-' + n] = p; }
  // a cell of ammunition / volume
  for (const [n, c] of [['off', '#2a3245'], ['on', '#ffffff']]) { const p = new Pix(5, 9); p.rect(1, 1, 3, 7, c).rect(1, 1, 3, 1, n === 'on' ? '#ffffff' : '#3a4459'); if (n === 'on') p.rect(1, 6, 3, 2, c, 0.75); p.outline(C.ink, false); o['cell-' + n] = p; }
  return o;
}

export function build() {
  const pics = [], frames = {}, fonts = { ink: { chars: {}, h: ROWS + 3 }, flat: { chars: {}, h: ROWS } };
  const add = (p, to) => pics.push([p, to]);
  for (const k of ['ink', 'flat']) for (const c of Object.keys(GLYPHS)) add(glyph(c, k === 'ink'), (x, y, p) => { fonts[k].chars[c.charCodeAt(0)] = { x, y, w: p.w, h: p.h, adv: GLYPHS[c][0] + 2 }; });
  const all = { ...readouts(), ...controls() }; for (const [k, r] of Object.entries(ICONS)) all['i-' + k] = icon(r);
  for (const [k, p] of Object.entries(all)) add(p, (x, y) => { frames[k] = [x, y, p.w, p.h]; });
  const W = 512; let x = 1, y = 1, row = 0; const at = [];
  for (const q of [...pics].sort((a, b) => b[0].h - a[0].h || b[0].w - a[0].w)) { const p = q[0]; if (x + p.w + 1 > W) { x = 1; y += row + 1; row = 0; } at.push([q, x, y]); x += p.w + 1; row = Math.max(row, p.h); }
  let H = 64; while (H < y + row + 1) H *= 2; const s = new Pix(W, H);
  for (const [[p, to], X, Y] of at) { for (let v = 0; v < p.h; v++) s.d.set(p.d.subarray(v * p.w * 4, (v + 1) * p.w * 4), ((Y + v) * W + X) * 4); to(X, Y, p); }
  return { w: W, h: H, used: y + row, d: s.d, frames, fonts };
}
