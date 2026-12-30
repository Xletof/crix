// VADER'S CHAMBER — black mirror and starlight. Four tall panes stand in the north wall; everything the floor shows, it shows
// twice. Nothing here is red but him.
import { Slab, UP, S, N, E, W, hash, noise } from './raster.js';
import { deck, level, well, paint, text, sc, mx, pill } from './kit.js';
import { wallN, wallSide, wallS, gateN, gateS, gateSide, WALL } from './arch.js';
import { sphere, console_, rack, monolith } from './props.js';
import { coverAt } from './layouts.js';
import { surface, space } from './far.js';
import { steam, blob } from './bits.js';

const ICE = [190, 222, 255], MOON = [168, 200, 255], PALE = [150, 160, 180];
export const theme = { steel: [74, 80, 96], dark: [36, 40, 50], trim: [112, 120, 140], pipe: [66, 72, 86], paint: [120, 130, 152], lamp: [206, 228, 255], warn: [170, 206, 255], door: [220, 234, 255], exit: [255, 92, 60], exitOpen: [150, 255, 190] };

export function chamber(plan) {
  const w = 400, h = 400, s = new Slab(-34, -38, 468, 548), L = [], room = { id: 'vader', w, h, s, L, T: theme, ambient: [0.3, 0.33, 0.43], key: [0.62, 0.7, 0.9], darkAmbient: [0.045, 0.055, 0.085], mirror: 0.22 }, cx = 200, cy = 118;
  const oct = (x, y) => Math.max(Math.abs(x - cx), Math.abs(y - cy), (Math.abs(x - cx) + Math.abs(y - cy)) * 0.7071);
  // ── DECK: great slabs of polished black, silver in the joints of the nave
  deck(s, 0, 0, w, h, { base: [52, 57, 72], pw: 25, ph: 25, g: 235, seed: 101, trades: 0.45, vary: 0.12, wear: 0.4 });
  deck(s, 132, 0, 136, h, { base: [60, 66, 83], pw: 68, ph: 50, g: 255, seed: 107, trades: 0, vary: 0.06, wear: 0.25, brick: true, ox: 0 });
  for (const x of [126, 268]) for (let y = 0; y < h; y++) for (let u = 0; u < 6; u++) { s.put(x + u, y, sc(theme.steel, u === 0 ? 1.3 : u === 5 ? 0.45 : 0.62), { n: u === 0 ? W : UP, g: 140 }); if ((u === 2 || u === 3) && y % 25 > 3 && y % 25 < 21 && y > 6 && y < h - 6) s.glow(x + u, y, ICE, u === 2 ? 0.8 : 0.55, 3); }
  // the dais: two steps up, one inlaid line of light
  for (let y = cy - 74; y < cy + 74; y++) for (let x = cx - 74; x < cx + 74; x++) { const r = oct(x + 0.5, y + 0.5); if (r > 70) continue; const south = y > cy, dn = Math.abs(y - cy) > Math.abs(x - cx) * 0.42; const step1 = r > 67, step2 = r > 56 && r <= 58;
    if (step1 || step2) { s.put(x, y, sc(theme.trim, south && dn ? 1 : 0.7), { n: dn ? (south ? S : N) : x < cx ? W : E, g: 120 }); continue; } if (r > 58) { s.put(x, y, sc([66, 72, 90], 0.95 + 0.08 * hash(Math.floor((Math.atan2(y - cy, x - cx) + 4) * 5.1), 1, 3)), { g: 230 }); if (r > 61.4 && r < 62.6 && (Math.atan2(y - cy, x - cx) + 7) % (Math.PI / 4) > 0.1) s.glow(x, y, ICE, 0.75, 3); continue; }
    const a = Math.atan2(y - cy, x - cx), f = ((a + Math.PI) / (Math.PI / 4)) % 1, joint = Math.abs(r - 30) < 0.7 || (r > 30 && f < 1.1 / r); s.put(x, y, sc([72, 79, 98], joint ? 0.45 : 0.97 + 0.07 * hash(Math.floor((a + Math.PI) / (Math.PI / 4)), r > 30 ? 1 : 2, 6)), { g: joint ? 0 : 255 }); }
  level(s, cx - 74, cy - 74, 148, 148, (x, y) => oct(x + 0.5, y + 0.5) <= 70, 3, { face: theme.trim }); level(s, cx - 60, cy - 63, 120, 122, (x, y) => oct(x + 0.5, y + 3.5) <= 57, 3, { face: theme.trim });
  text(s, 'fd', 193, 350, 2, PALE, { k: 0.8 }); for (const y of [330, 386]) paint(s, 150, y, 100, 1, PALE, { k: 0.85 });
  // ── WALLS: the panes
  wallN(room, -14, w + 14, { seed: 31, mods: [{ kind: 'lamps', at: 10, n: 1 }, { kind: 'lamps', at: 390, n: 1 }, { kind: 'lamps', at: 172, n: 1 }, { kind: 'lamps', at: 228, n: 1 }] });
  const panes = [[26, 62], [94, 62], [244, 62], [312, 62]]; for (const [x0, pw] of panes) for (let u = -2; u < pw + 2; u++) for (let v = 2; v < 23; v++) { const rim = u < 0 || u >= pw || v < 4 || v > 20, mull = (u + 1) % 21 < 2 && u > 2 && u < pw - 3; if (rim || mull) s.put(x0 + u, v - WALL, sc(theme.trim, v === 2 || u === -2 ? 1.3 : mull ? 0.55 : 0.75), { n: S, z: WALL - v, gy: 0 }); else { const i = s.i(x0 + u, v - WALL); s.a[i] = 0; s.eg[i] = 0; } }
  wallSide(room, 'W', -8, h + 12, [[178, 222]]); wallSide(room, 'E', -8, h + 12, [[178, 222], [273, 327]]); wallS(room, -14, w + 14, { gaps: [[180, 220]], deep: 26 });
  gateN(room, 'g0', 200, 20); gateS(room, 'g1', 200, 20); gateSide(room, 'g2', 'W', 200); gateSide(room, 'g3', 'E', 200); gateSide(room, 'exit', 'E', 300, 27, { exit: true });
  for (const [x, y, a, b] of (plan?.pits || []).map((q) => q.map((v) => v / 4))) { well(s, x, y, a, b, (X, Y) => X >= x && X < x + a && Y >= y && Y < y + b && Math.min(X - x, x + a - 1 - X) + Math.min(Y - y, y + b - 1 - Y) > 4, { wall: [78, 88, 112], lip: [120, 132, 156], line: [170, 210, 255], depth: 18 }); L.push({ x: x + a / 2, y: y + 4, x2: x + a / 2, y2: y + b - 4, z: 3, r: 44, c: [120, 170, 255], i: 1.0, on: 3, shadow: false, spec: 0 }); }
  // ── LAMPS: moonlight through the panes, laid across the floor with the shadows of its bars
  for (const [x0, pw] of panes) L.push({ x: x0 + pw / 2, y: -34, z: 74, r: 215, c: MOON, i: 2.3, on: 3, spec: 0, mask: (px, py, pz) => { const X = px - (py - pz * 0.4) * 0.16 - x0, Y = py; if (X < 0 || X > pw || Y < 14) return 0; const m = (X + 1) % 21; if (m < 2.4 && X > 2) return 0.12; return Y < 118 ? 1 : Y < 150 ? 1 - (Y - 118) / 32 : 0; } }, { x: x0 + 6, y: 2, x2: x0 + pw - 6, y2: 2, z: 15, r: 40, c: MOON, i: 0.75, on: 3, shadow: false });
  for (const x of [129, 271]) L.push({ x, y: 10, x2: x, y2: h - 10, z: 4, r: 26, c: ICE, i: 0.7, on: 3, shadow: false, spec: 0 });
  L.push({ x: 200, y: 118, z: 58, r: 118, c: theme.lamp, i: 1.75, on: 1 }, { x: 200, y: 282, z: 54, r: 128, c: theme.lamp, i: 1.6, on: 1 }, { x: 60, y: 300, z: 44, r: 104, c: [150, 178, 230], i: 1.35, on: 1 }, { x: 344, y: 240, z: 44, r: 104, c: [150, 178, 230], i: 1.35, on: 1 }, { x: 340, y: 360, z: 44, r: 76, c: [150, 178, 230], i: 0.7, on: 1 });
  // ── OBJECTS
  room.props = []; const prop = (key, x, y, wd, up, fn, o) => { const p = new Slab(x - (wd >> 1), y - up, wd, up + 3); p.ref = s; fn(p, x, y, o); room.props.push({ key, s: p, y, mirror: 1 }); };
  prop('sphere', 85, 185, 72, 92, sphere); L.push({ x: 85, y: 190, z: 22, r: 74, c: [214, 232, 255], i: 1.7, on: 3, shadow: false }, { x: 74, y: 120, z: 92, r: 96, c: MOON, i: 1.7, on: 3, shadow: false, spec: 0 });
  if (plan) { for (let i = 0; i < 4; i++) { const [x, y] = coverAt(plan, i); prop('cover' + i, x, y, 34, 44, monolith); L.push({ x, y: y + 4, z: 16, r: 46, c: ICE, i: 1.0, on: 3, shadow: false }); } } else {
  for (const [i, [x, y, fn, o]] of [[110, 120, console_, { c: [54, 60, 74] }], [310, 120, console_, { c: [54, 60, 74], seed: 4 }], [110, 320, rack, { c: [54, 60, 74] }], [310, 320, console_, { c: [54, 60, 74], seed: 8 }]].entries()) prop('cover' + i, x, y, 34, 34, fn, o);
  for (const [x, y] of [[110, 124], [310, 124], [310, 324]]) L.push({ x, y, z: 9, r: 32, c: [120, 200, 255], i: 0.8, on: 3, shadow: false });
  }
  room.far = () => [plan ? { key: 'below', w: 338, h: 440, sf: 0.5, full: 1, px: space(338, 440, { px: 60, py: 372, pr: 138, sun: [0.62, -0.62, 0.36], land: [[52, 60, 86], [98, 110, 146], [150, 164, 200], [214, 226, 250]] }) } : { key: 'below', w: 320, h: 170, sf: 0.55, mx: 8, my: 30, px: surface(320, 170, {}) }, { key: 'sky', w: 300, h: 60, sf: 0.6, north: 1, px: space(300, 60, { px: 86, py: 52, pr: 34, sun: [0.7, -0.3, 0.3], land: [[40, 44, 58], [84, 88, 104], [128, 134, 152], [176, 184, 202]] }) }];
  room.live = [
    { t: 'light', wave: 'pulse', ms: 4200, lo: 0, lights: [{ x: 85, y: 190, z: 22, r: 84, c: [220, 236, 255], i: 1.0 }] }, { t: 'steam', x: 66, y: 188, every: 4200, frames: steam() }, { t: 'steam', x: 104, y: 188, every: 4200, ph: 0.02, frames: steam() },
    { t: 'chase', x: 129, y: 388, dx: 0, dy: -25, n: 15, ms: 130, gap: 14, frames: [blob(5, [200, 226, 255], 4)] }, { t: 'chase', x: 271, y: 388, dx: 0, dy: -25, n: 15, ms: 130, gap: 14, frames: [blob(5, [200, 226, 255], 4)] },
  ];
  return room;
}
