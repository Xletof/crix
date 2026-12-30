// S1 — THE SHOCK CAPTAIN, LIT (`&model=s1`). His approved pixels stay: visor, gauntlet, gait and damage states are read off
// the sheets the game painted. The audit's one finding was his edge: charcoal against a charcoal deck, two thirds of his outline
// gone. So the light that falls on everyone else falls on him: a cool rim along his top edges, a dimmer one down his sides.
import { rgb, blend, lum } from './kit.js';

export const keys = ['champ-captain', 'champ-captain-broken', 'champ-captain-critical'];
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]], LINE = 0.05, TOP = '#8a96aa', SIDE = '#666f80', DARK = 0.4;
const near = (a, b) => { const A = rgb(a), B = rgb(b); return Math.abs(A[0] - B[0]) + Math.abs(A[1] - B[1]) + Math.abs(A[2] - B[2]) < 54; }, light = (c) => { const v = rgb(c); return lum(c) > 0.8 || Math.max(...v) - Math.min(...v) > 90; };

/** One painted frame ({ w, h, c: '#rrggbb' | null }) in, the same frame lit, out. */
export function relight({ w, h, c }) {
  const o = [...c], at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? null : c[y * w + x]), body = (q) => q && lum(q) > LINE;
  const open = (x, y, i, j) => !at(x + i, y + j) || (!body(at(x + i, y + j)) && !at(x + 2 * i, y + 2 * j));        // the deck, or his outline and then the deck
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = at(x, y); if (!body(q) || light(q) || lum(q) > DARK) continue;
    if (open(x, y, 0, -1)) o[y * w + x] = blend(q, TOP, 0.85); else if (open(x, y, -1, 0) || open(x, y, 1, 0)) o[y * w + x] = blend(q, SIDE, 0.8);
  }
  // strays: a texel like none of its eight neighbours joins the closest of them
  for (let k = 0; k < o.length; k++) {
    const q = o[k], x = k % w, y = (k - x) / w; if (!body(q) || light(q)) continue; let best = null, d = 1e9, alone = true;
    for (const [i, j] of N8) { const X = x + i, Y = y + j, r = X >= 0 && Y >= 0 && X < w && Y < h ? o[Y * w + X] : null; if (!r) continue; if (near(q, r)) { alone = false; break; } if (!body(r) || light(r)) continue; const e = Math.abs(lum(q) - lum(r)); if (e < d) { d = e; best = r; } }
    if (alone && best) o[k] = best;
  }
  return { w, h, c: o };
}
