// S1 — THE MODELS' PAINT KIT (`&model=s1`). One texel here is 4 px on screen. No Phaser, no DOM: node runs it too.
//
// THE RULES EVERY MODEL IS PAINTED BY (docs/engineering/models.md):
//   1. SILHOUETTE FIRST. Black it in: you still know who it is and which way it faces.
//   2. NOTHING THAT MATTERS IS ONE TEXEL WIDE. Limbs are 3 texels or more with their outline outside; a lone texel is an eye, a
//      lamp or a spark of light on metal, never a leg, a strap or a knee.
//   3. PARTS ARE LAYERS. An arm in front of a chest is its own part; `finish` cuts a dark seam where a nearer part covers a
//      farther one, so overlapping pieces of one colour stay two pieces.
//   4. LIGHT COMES FROM ABOVE. Every mass has a lit top edge, a mid body and a dark underside. Dark models get a bright RIM along
//      their top and shoulder edges: on a dark deck that rim is what you see.
//   5. A PART KEEPS ITS SHAPE. A helmet is the same helmet in every frame of a facing: it moves, it is not repainted.
//
// A grid's texel is a '#rrggbb' or null. `part(id, z)` starts a layer: everything painted after it belongs to that layer.
export function grid(w, h) {
  const n = w * h, c = new Array(n).fill(null), p = new Int16Array(n).fill(-1), g = { w, h, c, p }; let id = 0, dx = 0, dy = 0; const zs = [0];
  g.part = (z = 0) => { id = zs.length; zs.push(z); return g; };
  g.at = (x, y) => { dx = x; dy = y; return g; };                    // everything painted after it moves by this much
  g.px = (x, y, col) => { x += dx; y += dy; if (col && x >= 0 && y >= 0 && x < w && y < h) { c[y * w + x] = col; p[y * w + x] = id; } return g; };
  g.cut = (x, y) => { x += dx; y += dy; if (x >= 0 && y >= 0 && x < w && y < h) { c[y * w + x] = null; p[y * w + x] = -1; } return g; };
  g.rect = (x, y, W, H, col) => { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) g.px(x + i, y + j, col); return g; };
  g.hl = (y, x0, x1, col) => { for (let x = x0; x <= x1; x++) g.px(x, y, col); return g; };
  g.vl = (x, y0, y1, col) => { for (let y = y0; y <= y1; y++) g.px(x, y, col); return g; };
  // rows of letters: '.' is nothing, every other letter a colour of `map`. `flip` mirrors it
  g.art = (x, y, rows, map, flip = false) => { rows.forEach((r, j) => { const W = r.length; for (let i = 0; i < W; i++) { const k = r[flip ? W - 1 - i : i]; if (k !== '.' && k !== ' ') g.px(x + i, y + j, map[k]); } }); return g; };
  // a solid piece with its light painted in. ramp: [lit, mid, dark, shade]. round: how many corner texels are missing
  g.mass = (x, y, W, H, ramp, o = {}) => { const r = o.round ?? 1, [lit, mid, dk, sh = dk] = ramp; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = Math.min(i, W - 1 - i), b = Math.min(j, H - 1 - j); if (a + b < r) continue; g.px(x + i, y + j, j === 0 || (j < r && a + b === r) ? lit : j === H - 1 ? (o.flat ? dk : sh) : i === W - 1 ? dk : i === 0 && o.side !== false ? (o.left || mid) : mid); } return g; };
  // a limb: a thick line of `t` texels from a to b, lit along its upper / left edge
  g.limb = (x0, y0, x1, y1, t, ramp) => { const [lit, mid, dk] = ramp, m = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1), tall = Math.abs(y1 - y0) >= Math.abs(x1 - x0); for (let q = 0; q <= m; q++) { const X = Math.round(x0 + (x1 - x0) * q / m), Y = Math.round(y0 + (y1 - y0) * q / m); for (let k = 0; k < t; k++) { const col = k === 0 ? lit : k === t - 1 && t > 2 ? dk : mid; if (tall) g.px(X + k, Y, col); else g.px(X, Y + k, col); } } return g; };
  /**
   * o.outline: colour of the line round the figure (default near-black). o.under: its colour under the feet and undersides.
   * o.seam: 0..1, how dark the cut is where a nearer part (higher z) covers a farther one; 0 = none. o.rim: colour of the light
   * along the top edges, for models whose own top edge is too dark to see; o.rimMin: only where the texel is darker than this.
   */
  g.finish = (o = {}) => {
    const out = o.outline || '#07080c', seam = o.seam ?? 0.55, add = [], R = w - 1, B = n - w;
    if (seam) {
      const cuts = [], over = (i, k) => c[k] && p[k] !== p[i] && zs[p[k]] > zs[p[i]];
      for (let i = 0, x = 0; i < n; i++, x = x === R ? 0 : x + 1) if (c[i] && ((x < R && over(i, i + 1)) || (x && over(i, i - 1)) || (i < B && over(i, i + w)) || (i >= w && over(i, i - w)))) cuts.push(i);
      for (const i of cuts) c[i] = shade(c[i], 1 - seam);
    }
    if (o.rim) for (let i = 0; i < n; i++) if (c[i] && !(i >= w && c[i - w]) && lum(c[i]) < (o.rimMin ?? 0.42)) c[i] = o.rim;
    for (let i = 0, x = 0; i < n; i++, x = x === R ? 0 : x + 1) {
      if (c[i]) continue;
      if ((x < R && c[i + 1]) || (x && c[i - 1]) || (i < B && c[i + w])) add.push(i, out); else if (i >= w && c[i - w]) add.push(i, o.under || out);
    }
    for (let k = 0; k < add.length; k += 2) c[add[k]] = add[k + 1];
    return g;
  };
  return g;
}
// A sheet asks for the same few hundred colours tens of thousands of times: each answer is worked out once.
const hx = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
const RGB = new Map(), LUM = new Map(), MIX = new Map();
const once = (m, k, f) => { let v = m.get(k); if (v === undefined) m.set(k, (v = f())); return v; };
const two = (a, k) => once(MIX, a, () => new Map()).get(k), keep = (a, k, v) => (MIX.get(a).set(k, v), v);
/** [r, g, b]. Shared: read it, never write to it. */
export const rgb = (c) => once(RGB, c, () => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
export const shade = (c, k) => two(c, k) ?? keep(c, k, `#${rgb(c).map((v) => hx(v * k)).join('')}`);
export const blend = (a, b, t) => { const k = b + t, B = rgb(b); return two(a, k) ?? keep(a, k, `#${rgb(a).map((v, i) => hx(v + (B[i] - v) * t)).join('')}`); };
export const lum = (c) => once(LUM, c, () => { const [r, g, b] = rgb(c); return (r * 0.299 + g * 0.587 + b * 0.114) / 255; });
