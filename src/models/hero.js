// S1 — THE HERO, CLEARED UP (`&model=s1`). His design, his poses and his timing stay: they are M1's (systems/m1Hero*.js).
// The audit found his outline sound and his inside broken: fourteen single texels a frame, boots and gloves within a hair of
// the outline's black, legs of five colours in three columns. Two passes answer that:
//   - the legs, painted from plainer tables (`clearLegs`);
//   - `tidy`: gloves and holster lifted off the black, then every lone texel that is not a light joins the patch beside it.
import { clearLegs, HS, HU, HC, HB, HV, CYAN } from '../systems/m1HeroParts.js';
import { rgb } from './kit.js';

export { clearLegs };
// glove leather, the flight suit and the cape, each a step lighter so that an arm over the suit over the cape is three things
const LIFT = { [HB]: '#434350', [HU.mid]: '#443c32', [HU.dk]: '#2d2822', [HU.lit]: '#64584a', [HC.lit]: '#84694a', [HC.mid]: '#594632', [HC.dk]: '#392c20', '#0c0b0d': '#0a0a0e' };
const LIGHT = new Set([CYAN, HS.hi, HV, '#ffffff']);
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], N8 = [...N4, [1, 1], [-1, 1], [1, -1], [-1, -1]], cache = new Map();
const col = (c) => { let v = cache.get(c); if (!v) cache.set(c, (v = rgb(c))); return v; };
const near = (a, b) => { const A = col(a), B = col(b); return Math.abs(A[0] - B[0]) + Math.abs(A[1] - B[1]) + Math.abs(A[2] - B[2]) < 54; }, dark = (c) => { const [r, g, b] = col(c); return r + g + b < 60; };

/** One of his frames ({ w, h, c: '#rrggbb' | null }), in place. */
export function tidy(g) {
  const { w, h, c } = g, at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? null : c[y * w + x]);
  for (let i = 0; i < c.length; i++) if (LIFT[c[i]]) c[i] = LIFT[c[i]];
  for (let pass = 0; pass < 3; pass++) {
    const put = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const q = at(x, y); if (!q || LIGHT.has(q) || dark(q) || N8.some(([i, j]) => at(x + i, y + j) && near(q, at(x + i, y + j)))) continue;
      // the patch it touches most, and of two equal ones the one closer to its own colour
      let best = null, bs = -1e9; const n = new Map(); for (const [i, j] of N4) { const v = at(x + i, y + j); if (v && !dark(v) && !LIGHT.has(v)) n.set(v, (n.get(v) || 0) + 1); }
      for (const [v, k] of n) { const A = col(v), B = col(q), s = k * 400 - Math.abs(A[0] - B[0]) - Math.abs(A[1] - B[1]) - Math.abs(A[2] - B[2]); if (s > bs) { bs = s; best = v; } }
      put.push([y * w + x, best || '#0a0a0e']);
    }
    if (!put.length) break; for (const [i, v] of put) c[i] = v;
  }
  return g;
}
