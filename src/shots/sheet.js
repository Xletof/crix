// F1 — THE BOLTS, PAINTED ONCE. Every bolt at 64 headings, two flickers and four lengths (it grows out of the barrel and
// runs into what it hits), one canvas pixel per 4 px cell. A shape is even across its flight, so one quarter of the headings
// is painted and the other three are the same frames mirrored.
//
// It is one small texture for every round in the game: any number of bolts is one image each and one batch.
import Phaser from 'phaser';
import { BOLTS, BOLT_LEN } from './forms.js';
import { PALETTE } from './palette.js';

export const KEY = 'f1', TURN = 64, LENS = [1, 0.7, 0.44, 0.22];
const Q = TURN / 4;
/** What each round is: [shape, palette]. */
export const KINDS = {
  trooper: ['trooper', 'trooper'], needle: ['needle', 'needle'], scatter: ['scatter', 'scatter'], flak: ['flak', 'flak'], lance: ['lance', 'lance'], repeater: ['repeater', 'repeater'],
  captain: ['captain', 'captain'], returned: ['hero', 'returned'], rail: ['lance', 'needle'], seeker: ['seeker', 'needle'], pellet: ['pellet', 'super'], mirror: ['mirror', 'mirror'], shard: ['missile', 'missile'],
  hero0: ['hero', 'hero0'], hero1: ['hero', 'hero1'], hero2: ['hero', 'hero2'], hero3: ['hero', 'hero3'], hero4: ['hero', 'hero4'], herog: ['hero', 'herog'],
};
export const sheetStats = { ms: 0, frames: 0, w: 0, h: 0 };
const META = new Map();                                                   // 'kind/len/ph/q' -> { name, x, y, w, h } ; x, y from the nose's cell

export function paintSheet(scene) {
  if (scene.textures.exists(KEY)) return;
  const t0 = performance.now(), W = 512, items = [], shapes = new Map();
  const cut = (shape, len, ph, q) => {
    const id = `${shape}/${len}/${ph}/${q}`;
    if (shapes.has(id)) return shapes.get(id);
    const a = (q / TURN) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), f = BOLTS[shape], L = BOLT_LEN[shape], n = L * LENS[len], R = Math.ceil(L) + 6, cells = [];
    let x0 = 99, y0 = 99, x1 = -99, y1 = -99;
    for (let j = -R; j <= 6; j++) for (let i = -R; i <= 6; i++) { const v = f(i * c + j * s, -i * s + j * c, ph, n, i, j); if (!v) continue; cells.push(i, j, v); if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    const r = { cells, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    shapes.set(id, r);
    return r;
  };
  for (const [kind, [shape, pal]] of Object.entries(KINDS)) for (let len = 0; len < LENS.length; len++) for (let ph = 0; ph < 2; ph++) for (let q = 0; q <= Q; q++) items.push({ id: `${kind}/${len}/${ph}/${q}`, pal, g: cut(shape, len, ph, q) });
  // the light a round lays on the floor: a stepped oval, white, tinted where it is used
  const pool = [];
  for (let j = -5; j <= 5; j++) for (let i = -10; i <= 10; i++) { const d = Math.hypot(i / 10.5, j / 5.4); if (d < 1) pool.push(i, j, d < 0.34 ? 3 : d < 0.66 ? 2 : ((i + j) & 1) && d > 0.84 ? 0 : 1); }
  items.push({ id: 'pool', g: { cells: pool, x: -10, y: -5, w: 21, h: 11 } });
  items.sort((p, q) => q.g.h - p.g.h);
  let x = 1, y = 1, row = 0;
  for (const it of items) { if (x + it.g.w + 1 > W) { x = 1; y += row + 1; row = 0; } it.x = x; it.y = y; x += it.g.w + 1; row = Math.max(row, it.g.h); }
  const H = y + row + 1, px = new Uint8Array(W * H * 4);
  for (const it of items) {
    const { cells, x: gx, y: gy } = it.g, P = it.pal && PALETTE[it.pal];
    for (let k = 0; k < cells.length; k += 3) {
      const v = cells[k + 2]; if (!v) continue;
      const o = ((it.y + cells[k + 1] - gy) * W + it.x + cells[k] - gx) * 4;
      if (P) { const c = P[v - 1]; px[o] = c >> 16; px[o + 1] = (c >> 8) & 255; px[o + 2] = c & 255; px[o + 3] = 255; } else { const a = [0, 84, 158, 255][v]; px[o] = px[o + 1] = px[o + 2] = px[o + 3] = a; }      // additive: its light is its colour
    }
  }
  let tex;
  if (scene.game.renderer.type === Phaser.WEBGL) tex = scene.textures.addUint8Array(KEY, px, W, H);
  else { tex = scene.textures.createCanvas(KEY, W, H); const g = tex.getContext(), d = new Uint8ClampedArray(px.buffer); g.putImageData(new ImageData(d, W, H), 0, 0); tex.refresh(); }
  for (const it of items) { tex.add(it.id, 0, it.x, it.y, it.g.w, it.g.h); META.set(it.id, { name: it.id, x: it.g.x, y: it.g.y, w: it.g.w, h: it.g.h }); }
  Object.assign(sheetStats, { ms: performance.now() - t0, frames: items.length, w: W, h: H });
}

const NEAR = LENS.map((l, i) => (i ? (l + LENS[i - 1]) / 2 : 1));
/** Puts `im` where a round of `kind` with its nose in the cell of (x, y), flying along `ang`, `len` cells of it out, is drawn. */
export function setBolt(im, kind, x, y, ang, len, ph) {
  const L = BOLT_LEN[KINDS[kind][0]], share = len / L;
  let i = 0; while (i < LENS.length - 1 && share < NEAR[i + 1]) i++;
  const h = ((Math.round((ang / (Math.PI * 2)) * TURN) % TURN) + TURN) % TURN, half = TURN / 2;
  const left = h > Q && h < Q * 3, up = h > half, q = h <= Q ? h : h <= half ? half - h : h <= Q * 3 ? h - half : TURN - h, m = META.get(`${kind}/${i}/${ph}/${q}`);
  if (im.frame.name !== m.name || im.texture.key !== KEY) im.setTexture(KEY, m.name);
  const X = Math.floor(x / 4), Y = Math.floor(y / 4);
  im.setOrigin(0, 0).setScale(4).setFlip(left, up).setPosition((X + (left ? -(m.x + m.w - 1) : m.x)) * 4, (Y + (up ? -(m.y + m.h - 1) : m.y)) * 4);
  return im;
}
// Flashes and hits are fields of petals, too dear to work out every frame: each frame of each, at each of 32 headings, is kept
// as runs of cells once it has been seen. [x, y, w, shade], brightest last.
const runs = new WeakMap(), FACES = 32;
export const splatStats = { made: 0, ms: 0 };
function runsOf(form, i, h) {
  let m = runs.get(form); if (!m) runs.set(form, (m = new Map()));
  const id = i * FACES + h; let r = m.get(id); if (r) return r;
  const t0 = performance.now(), a = (h / FACES) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), R = Math.min(form.R, Math.ceil(form.reach?.[i] ?? 99)), RR = (R + 1) * (R + 1), by = [[], [], [], [], []];
  for (let j = -R; j <= R; j++) for (let k = -R, run = 0, col = 0; k <= R + 1; k++) { const v = k > R || k * k + j * j > RR ? 0 : form.f(i, k * c + j * s, -k * s + j * c); if (v === col) continue; if (col) by[col - 1].push(run, j, k - run); run = k; col = v; }
  m.set(id, (r = by.map((q) => Int8Array.from(q))));
  splatStats.made++; splatStats.ms += performance.now() - t0;
  return r;
}
/** One frame of a flash or a hit, drawn into `g` as upright cells round the cell of (x, y). */
export function splat(g, form, i, x, y, ang, pal) {
  const r = runsOf(form, i, ((Math.round((ang / (Math.PI * 2)) * FACES) % FACES) + FACES) % FACES), X = Math.floor(x / 4), Y = Math.floor(y / 4);
  for (let q = 0; q < 5; q++) { const b = r[q]; if (!b.length) continue; g.fillStyle(pal[q], 1); for (let k = 0; k < b.length; k += 3) g.fillRect((X + b[k]) * 4, (Y + b[k + 1]) * 4, b[k + 2] * 4, 4); }
}
