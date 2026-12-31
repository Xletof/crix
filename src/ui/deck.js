// THE DECK THE MENUS STAND ON. The chamber's floor, painted for a portrait picture by the arenas' own painters (src/world, read only) and
// lit by the same lamps. The title is a place in the ship, not a wallpaper: he stands in the light, and the name colours the floor.
import { Slab, UP, S, N, E, W, hash, bake } from '../world/raster.js';
import { deck, level, paint, sc, pill } from '../world/kit.js';
import { space } from '../world/far.js';

export const DW = 180, DH = 320, TOP = 38;          // cells; TOP rows of wall above the floor
const ICE = [190, 222, 255], MOON = [168, 200, 255], LAMP = [206, 228, 255], STEEL = [74, 80, 96], TRIM = [112, 120, 140], DARK = [36, 40, 50], RED = [255, 44, 30];
const FLOOR = { base: [52, 57, 72], pw: 25, ph: 25, g: 235, seed: 101, trades: 0.45, vary: 0.12, wear: 0.4 };

/** Tall windows, and what is outside them. */
function windows(s, L) {
  const w = DW, sky = space(w, TOP, { px: 132, py: 46, pr: 30, sun: [-0.7, -0.3, 0.3], land: [[40, 44, 58], [84, 88, 104], [128, 134, 152], [176, 184, 202]] });
  for (let x = 0; x < w; x++) for (let v = 0; v < TOP; v++) {
    const y = v - TOP, u = (x + 7) % 47, frame = u < 5 || v < 3 || v > TOP - 7, mull = u === 25 || u === 26, q = { n: S, z: TOP - v, gy: 0 };
    if (frame) { const foot = v > TOP - 7, k = foot ? (v === TOP - 6 ? 1.35 : v === TOP - 1 ? 0.4 : 0.8) : u === 0 ? 1.25 : u === 4 ? 0.5 : 0.85; s.put(x, y, sc(foot ? STEEL : TRIM, k * (0.95 + 0.1 * hash(x, v, 3))), q); }
    else if (mull) s.put(x, y, sc(TRIM, u === 25 ? 0.8 : 0.45), q);
    else { const i = (v * w + x) * 4; s.put(x, y, [10, 12, 20], q); s.glow(x, y, [Math.max(6, sky[i]), Math.max(8, sky[i + 1]), Math.max(15, sky[i + 2])], 1, 3); }
  }
  for (const x of [40, 134]) pill(s, x + 3, -30, 12, LAMP);
  for (const [a, b] of [[-2, 40], [45, 87], [92, 134], [139, 181]]) L.push({ x: (a + b) / 2, y: -34, z: 74, r: 190, c: MOON, i: 1.5, on: 3, spec: 0, mask: (px, py, pz) => { const X = px - (py - pz * 0.4) * 0.14 - a, W0 = b - a; return X < 0 || X > W0 || py < 10 || (X % 21) < 2 ? 0 : py < 70 ? 1 : py < 120 ? 1 - (py - 70) / 50 : 0; } });
}
const strips = (s, L, xs, from, to) => { for (const x of xs) { for (let y = from; y < to; y++) for (let u = 0; u < 6; u++) { s.put(x + u, y, sc(STEEL, u === 0 ? 1.3 : u === 5 ? 0.45 : 0.62), { n: u === 0 ? W : UP, g: 140 }); if ((u === 2 || u === 3) && y % 25 > 3 && y % 25 < 21) s.glow(x + u, y, ICE, u === 2 ? 0.8 : 0.55, 3); } L.push({ x: x + 3, y: from + 4, x2: x + 3, y2: to - 4, z: 4, r: 26, c: ICE, i: 0.6, on: 3, shadow: false, spec: 0 }); } };

export const DAIS = { x: 90, y: 127, r: 55 };        // room cells; add TOP for picture cells
function title() {
  const s = new Slab(0, -TOP, DW, DH), L = [], h = DH - TOP, { x: cx, y: cy, r: R } = DAIS;
  deck(s, 0, 0, DW, h, FLOOR); deck(s, 40, 0, 100, h, { base: [60, 66, 83], pw: 50, ph: 50, g: 255, seed: 107, trades: 0, vary: 0.06, wear: 0.25, brick: true, ox: 0 });
  strips(s, L, [34, 140], 0, h);
  const oct = (x, y) => Math.max(Math.abs(x - cx), Math.abs(y - cy), (Math.abs(x - cx) + Math.abs(y - cy)) * 0.7071);
  for (let y = cy - R - 4; y < cy + R + 4; y++) for (let x = cx - R - 4; x < cx + R + 4; x++) {
    const r = oct(x + 0.5, y + 0.5); if (r > R) continue; const south = y > cy, dn = Math.abs(y - cy) > Math.abs(x - cx) * 0.42, a = Math.atan2(y - cy, x - cx);
    if (r > R - 3 || (r > R - 15 && r <= R - 13)) { s.put(x, y, sc(TRIM, south && dn ? 1 : 0.7), { n: dn ? (south ? S : N) : x < cx ? W : E, g: 120 }); continue; }
    if (r > R - 13) { s.put(x, y, sc([66, 72, 90], 0.95 + 0.08 * hash(Math.floor((a + 4) * 5.1), 1, 3)), { g: 230 }); if (r > R - 9.6 && r < R - 8.2 && (a + 7) % (Math.PI / 4) > 0.1) s.glow(x, y, ICE, 0.95, 3); continue; }
    const f = ((a + Math.PI) / (Math.PI / 4)) % 1, joint = Math.abs(r - 25) < 0.7 || (r > 25 && f < 1.1 / r); s.put(x, y, sc([74, 82, 102], joint ? 0.45 : 0.97 + 0.07 * hash(Math.floor((a + Math.PI) / (Math.PI / 4)), r > 25 ? 1 : 2, 6)), { g: joint ? 0 : 255 });
  }
  level(s, cx - R - 4, cy - R - 4, 2 * R + 8, 2 * R + 8, (x, y) => oct(x + 0.5, y + 0.5) <= R, 3, { face: TRIM }); level(s, cx - R + 10, cy - R + 7, 2 * R - 20, 2 * R - 18, (x, y) => oct(x + 0.5, y + 3.5) <= R - 14, 3, { face: TRIM });
  windows(s, L);
  L.push({ x: cx, y: cy + 4, z: 56, r: 92, c: LAMP, i: 2.4, on: 1 }, { x: cx, y: cy + 78, z: 54, r: 88, c: [150, 178, 230], i: 0.7, on: 1 });
  L.push({ x: 40, y: 46, x2: 140, y2: 46, z: 12, r: 66, c: RED, i: 0.95, on: 1, shadow: false, spec: 0.5 });       // the name, on the floor
  return { s, L, day: { ambient: [0.22, 0.25, 0.34], key: [0.5, 0.57, 0.75], circuit: 1 } };
}
/** After a run, and for the log: the same deck with nothing standing on it. One lamp, and room for a number. */
function empty(lamp, k) {
  const s = new Slab(0, -TOP, DW, DH), L = [], h = DH - TOP;
  deck(s, 0, 0, DW, h, { ...FLOOR, seed: 57 }); deck(s, 12, 0, 156, h, { base: [58, 64, 80], pw: 52, ph: 52, g: 240, seed: 61, trades: 0, vary: 0.07, wear: 0.35, brick: true, ox: 0 });
  strips(s, L, [6, 168], 0, h); windows(s, L);
  L.push({ x: 90, y: 74, z: 62, r: 128, c: lamp, i: k, on: 1 }, { x: 90, y: 230, z: 54, r: 110, c: [150, 178, 230], i: 0.4, on: 1 });
  return { s, L, day: { ambient: [0.17, 0.2, 0.28], key: [0.4, 0.46, 0.62], circuit: 1 } };
}
const KINDS = { title, log: () => empty(LAMP, 1.7), end: () => empty([255, 214, 170], 1.15) };
export function paintDeck(kind) { const r = KINDS[kind](); return { w: DW, h: DH, d: bake(r.s, r.L, r.day) }; }
