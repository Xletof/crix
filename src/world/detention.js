// DETENTION BLOCK — violet-grey steel, light that comes up from under the floor, and people behind the doors.
import { Slab, UP, S, N, E, W, hash, noise } from './raster.js';
import { deck, level, paint, hazard, text, sc, mx, pit } from './kit.js';
import { wallN, wallSide, wallS, gateN, gateS, gateSide, WALL } from './arch.js';
import { locker, bunk, guardPost, console_, rack, cellHouse } from './props.js';
import { coverAt, propAt } from './layouts.js';
import { surface } from './far.js';
import { droid, steam, blob, art } from './bits.js';

const PALE = [204, 200, 212], AMBER = [230, 150, 48], SODIUM = [255, 158, 66], CELL = [176, 222, 255];
export const theme = { steel: [104, 98, 116], dark: [60, 56, 70], trim: [138, 130, 150], pipe: [98, 92, 104], paint: [206, 142, 44], lamp: [214, 226, 255], warn: [255, 168, 60], door: [255, 214, 160], exit: [255, 92, 60], exitOpen: [150, 255, 190] };

// a run of light under a slotted cover: the block's own signature, two of them down the walk
function underlight(s, x, y, len, wd = 9) { for (let a = 0; a < len; a++) for (let b = 0; b < wd; b++) { const X = x + a, Y = y + b, edge = b === 0 || b === wd - 1, slat = a % 6 < 2, joint = a % 48 < 4; if (edge) s.put(X, Y, sc(theme.steel, b ? 0.55 : 1.3), { n: b ? S : N, g: 60 }); else if (joint) s.put(X, Y, sc(theme.steel, a % 48 === 0 ? 1.2 : 0.85), { g: 60 }); else if (slat) s.put(X, Y, sc(theme.steel, a % 6 ? 0.45 : 0.95), {}); else { s.put(X, Y, [70, 44, 20], { z: -4 }); s.glow(X, Y, mx(SODIUM, [255, 226, 176], Math.max(0, 1 - Math.abs(b - (wd >> 1)) / 2.4)), 0.92, 1); } } }
// a cell in the north wall: its door, the slot of light, and whoever is in there
function cell(room, x, o = {}) {
  const { s, L } = room, w = 26, x0 = x - 13; for (let u = 0; u < w; u++) for (let v = 1; v < WALL; v++) { const rim = u < 2 || u > w - 3 || v < 3, q = { n: S, z: WALL - v, gy: 0 }; let k = rim ? (u === 0 || v === 1 ? 1.3 : 0.6) : 0.82, c = rim ? theme.trim : theme.steel; if (!rim) { if (u === 2 || v === 3) k = 0.4; else if (v === 17) k = 0.45; else if (v === 18) k = 1.25; else if (v > 18 && u % 5 === 2) k = 0.55; if (v > WALL - 3) k = 0.5; } s.put(x0 + u, v - WALL, sc(c, k), q); }
  for (let u = 5; u < w - 5; u++) for (let v = 6; v < 15; v++) { const bar = (u - 5) % 5 === 4; s.put(x0 + u, v - WALL, bar ? sc(theme.steel, 0.7) : [30, 34, 42], { n: S, z: WALL - v, gy: 0 }); if (!bar) s.glow(x0 + u, v - WALL, sc(CELL, o.dark ? 0.12 : v < 8 ? 0.95 : 0.7 - (v - 8) * 0.05), 1, o.dark ? 1 : 3); }
  s.glow(x0 + w - 2, 20 - WALL, o.dark ? [120, 90, 50] : AMBER, 1, 3); s.glow(x0 + w - 2, 21 - WALL, o.dark ? [120, 90, 50] : AMBER, 0.6, 3);
  if (!o.dark) { L.push({ x: x0 + 6, y: 2, x2: x0 + w - 6, y2: 2, z: 16, r: 54, c: CELL, i: 0.95, on: 3, spec: 0.8, mask: (px) => (((px - x0 - 5) % 5 + 5) % 5 > 3.9 ? 0.45 : 1) }); room.cells.push(x0 + 6); }
}
const FIG1 = ['..oo...', '..oo...', '.ooooo.', 'ooooooo', 'o.ooo.o', 'o.ooo.o', '..ooo..', '..o.o..'], FIG2 = ['.......', '..oo...', '..oo...', '.ooooo.', 'oooooo.', 'o.oooo.', '..oooo.', '..o.o..'], DK = { o: [22, 26, 36, 235] };

export function detention(plan) {
  const w = 400, h = 350, s = new Slab(-34, -38, 468, 498), L = [], room = { id: 'detention', w, h, s, L, T: theme, ambient: [0.33, 0.32, 0.4], key: [1, 0.94, 1.08], darkAmbient: [0.06, 0.058, 0.085], cells: [] };
  // ── DECK: a long polished walk between two banks of rougher floor
  deck(s, 0, 0, w, h, { base: [88, 84, 98], pw: 24, ph: 18, g: 70, seed: 81 });
  deck(s, 0, 118, w, 114, { base: [102, 98, 112], pw: 34, ph: 38, g: 170, seed: 88, trades: 0.5, vary: 0.1 });
  for (const y of [114, 232]) for (let x = 0; x < w; x++) for (let v = 0; v < 4; v++) s.put(x, y + v, sc(theme.steel, v === 0 ? 1.35 : v === 3 ? 0.45 : 0.85), { n: v === 0 ? N : UP, g: 60 });
  underlight(s, 8, 128, 384); underlight(s, 8, 213, 384);
  // two interrogation bays, sunk plates with a painted square
  for (const [x, y] of [[125, 112], [275, 238]]) { deck(s, x - 34, y - 30, 68, 60, { base: [80, 77, 92], pw: 17, ph: 15, g: 40, seed: x, trades: 1.1 }); for (const [a, b, c, d] of [[-34, -30, 16, 2], [-34, -30, 2, 16], [18, -30, 16, 2], [32, -30, 2, 16], [-34, 28, 16, 2], [-34, 14, 2, 16], [18, 28, 16, 2], [32, 14, 2, 16]]) paint(s, x + a, y + b, c, d, AMBER, { k: 0.8 }); }
  underlight(s, 40, 128, 40); underlight(s, 92, 128, 100); underlight(s, 232, 213, 140);
  // drains and paint
  for (const [x, y] of [[36, 60], [350, 62], [54, 330], [340, 326]]) for (let u = 0; u < 22; u++) for (let v = 0; v < 12; v++) s.put(x + u, y + v, sc(theme.steel, !u || !v ? 1.1 : u === 21 || v === 11 ? 0.45 : u % 3 === 0 ? 0.85 : 0.22), { z: u % 3 && u && v ? -2 : 0 });
  for (const x of [178]) { hazard(s, x, 3, 44, 5, AMBER, { k: 0.76 }); hazard(s, x, h - 8, 44, 5, AMBER, { k: 0.76 }); } for (const y of [53, 253]) hazard(s, 390, y, 6, 44, AMBER, { k: 0.76 });
  text(s, '1138', 30, 160, 6, PALE, { k: 0.72, seed: 5 }); text(s, 'ebdf', 300, 158, 2, PALE, { k: 0.76 }); text(s, 'cag', 300, 184, 2, PALE, { k: 0.76 }); for (let x = 140; x < 290; x += 26) paint(s, x, 174, 14, 2, PALE, { k: 0.72 });
  text(s, 'a', 92, 90, 2, AMBER, { k: 0.8 }); text(s, 'b', 244, 216 + 38, 2, AMBER, { k: 0.8 });
  const bay = (x, y) => (x >= 91 && x < 159 && y >= 82 && y < 142) || (x >= 241 && x < 309 && y >= 208 && y < 268); level(s, 0, 118, w, 114, (x, y) => !bay(x, y), -3, { face: theme.trim }); for (const [x, y] of [[91, 82], [241, 208]]) level(s, x, y, 68, 60, () => true, 2, { face: theme.trim });
  // ── WALLS: cells both sides of the north gate
  wallN(room, -14, w + 14, { seed: 23 }); [18, 50, 82, 114, 146, 254, 286, 318, 350, 382].forEach((x, i) => cell(room, x, { dark: i === 2 || i === 6 || i === 9 }));
  wallSide(room, 'W', -8, h + 12, [[153, 197]]); wallSide(room, 'E', -8, h + 12, [[53, 97], [148, 202], [253, 297]]); wallS(room, -14, w + 14, { gaps: [[180, 220]], deep: 22 });
  gateN(room, 'g0', 200, 20); gateS(room, 'g1', 200, 20); gateSide(room, 'g2', 'E', 75); gateSide(room, 'g3', 'E', 275); gateSide(room, 'exit', 'E', 175, 27, { exit: true }); gateSide(room, 'in', 'W', 175, 22);
  // ── LAMPS: from below along the walk, cold from the cells, two hard interrogation lamps
  for (const y of [132, 217]) L.push({ x: 10, y, x2: 390, y2: y, z: 5, r: 40, c: SODIUM, i: 1.05, on: 1, spec: 0.5 });
  for (const x of [60, 200, 340]) L.push({ x, y: 174, z: 46, r: 96, c: theme.lamp, i: 1.35, on: 1 });
  L.push({ x: 125, y: 100, z: 44, r: 62, c: [255, 244, 220], i: 1.9, on: 3 }, { x: 275, y: 226, z: 44, r: 62, c: [255, 244, 220], i: 1.9, on: 3 }, { x: 66, y: 300, z: 42, r: 88, c: SODIUM, i: 1.0, on: 1 }, { x: 330, y: 320, z: 40, r: 70, c: theme.lamp, i: 0.75, on: 1 }, { x: 330, y: 80, z: 40, r: 76, c: theme.lamp, i: 0.8, on: 1 }, { x: 170, y: 300, z: 40, r: 80, c: theme.lamp, i: 0.7, on: 1 });
  // ── OBJECTS
  room.props = []; const prop = (key, x, y, wd, up, fn, o) => { const p = new Slab(x - (wd >> 1), y - up, wd, up + 3); p.ref = s; fn(p, x, y, o); room.props.push({ key, s: p, y }); };
  if (plan) planned(prop, L, plan, room); else {
  prop('post', 65, 307, 62, 64, guardPost); prop('bunk0', 175, 120, 40, 32, bunk); prop('bunk1', 195, 136, 40, 32, bunk, { m: [112, 92, 80], seed: 7 }); prop('bunk2', 322, 220, 40, 32, bunk, { m: [112, 92, 80], seed: 9 }); prop('bunk3', 105, 240, 40, 32, bunk, { seed: 12 });
  for (const [i, [x, y, fn, o]] of [[110, 80, locker, { open: 1 }], [210, 80, locker, { seed: 3 }], [310, 80, console_, { c: [84, 80, 96] }], [110, 280, locker, { seed: 5 }], [210, 280, locker, { open: 2, seed: 6 }], [310, 280, locker, { seed: 8 }], [150, 180, console_, { c: [84, 80, 96], seed: 6 }], [250, 180, rack, { c: [84, 80, 96] }]].entries()) prop('cover' + i, x, y, 34, 34, fn, o);
  for (const [x, y] of [[310, 84], [150, 184]]) L.push({ x, y, z: 9, r: 30, c: [110, 200, 255], i: 0.7, on: 3, shadow: false }); L.push({ x: 46, y: 309, x2: 84, y2: 309, z: 14, r: 40, c: [255, 214, 150], i: 1.0, on: 3, shadow: false });
  }
  room.far = () => [{ key: 'below', w: 320, h: 170, sf: 0.55, mx: 8, my: 26, px: surface(320, 170, { base: [50, 46, 60], win: [255, 196, 120], seed: 9 }) }];
  // ── LIFE: a fan turning in the ceiling, prisoners at the slots, a failing lamp, steam off the drains
  const D = droid(), fan = (x, y, r, c, i, n = 5) => ({ t: 'gobo', ms: 90, house: 1, sets: Array.from({ length: n }, (_, f) => [{ x, y, z: 60, r, c, i, spec: 0, mask: (px, py) => { const a = Math.atan2(py - y, px - x) + f / n * Math.PI / 2, d = Math.hypot(px - x, py - y), m = r * 0.7; if (d > m) return 0; if (d < 6 || d > m - 3) return 0.25; const q = ((a % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2); return q < 0.62 ? 0.12 : 1; } }]) });
  const fig = [art(FIG1, DK), art(FIG2, DK)];
  room.terminals = [[125, 112], [275, 238]];
  room.live = [
    fan(330, 130, 74, [255, 226, 180], 1.5), fan(70, 214, 74, [220, 230, 255], 1.35),
    ...room.cells.map((x, i) => (i % 2 ? null : { t: 'walker', x, w: 7, y: -19, v: 0.0026, frames: fig })).filter(Boolean),
    { t: 'light', wave: 'fault', ms: 5200, house: 1, lights: [{ x: 170, y: 300, z: 40, r: 78, c: theme.lamp, i: 0.7 }] }, { t: 'light', wave: 'beacon', ms: 1800, lights: [{ x: 388, y: 124, z: 16, r: 60, c: SODIUM, i: 1.0 }] },
    { t: 'steam', x: 47, y: 70, every: 5200, frames: steam() }, { t: 'steam', x: 350, y: 336, every: 6200, ph: 0.4, frames: steam() }, { t: 'steam', x: 361, y: 72, every: 7100, ph: 0.8, frames: steam() },
    { t: 'droid', path: [[14, 104], [90, 104], [90, 24], [170, 24], [170, 52], [230, 52], [230, 24], [380, 24], [380, 46], [14, 46]], frames: [...D.R, ...D.L, ...D.D, ...D.U] }, { t: 'droid', path: [[386, 330], [240, 330], [240, 306], [130, 306], [130, 334], [20, 334], [20, 250], [90, 250], [90, 306]], frames: [...D.R, ...D.L, ...D.D, ...D.U] },
  ];
  if (plan) for (const [x, y] of room.streets) room.live.push({ t: 'walker', x, w: 6, y, v: 0.0026, depth: 475 + (y > 200 ? 630 : 0), frames: fig });
  return room;
}
// the blocks plan (layouts.js): two houses of cells, streets between them
function planned(prop, L, plan, room) {
  room.streets = []; for (const [y, dark] of [[117, [1]], [275, [3]]]) { prop('house' + y, 200, y, 108, 66, cellHouse, { dark }); for (let k = 0; k < 5; k++) if (!dark.includes(k)) { const x = 150 + k * 20; L.push({ x: x + 5, y: y + 2, x2: x + 14, y2: y + 2, z: 12, r: 46, c: CELL, i: 0.8, on: 3, shadow: false }); if (k % 2 === 0) room.streets.push([x + 5, y - 15]); } }
  prop('post', ...propAt(plan, 0), 62, 64, guardPost); prop('bunk0', ...propAt(plan, 3), 40, 32, bunk, { m: [112, 92, 80], seed: 7 }); prop('bunk1', ...propAt(plan, 4), 40, 32, bunk, { seed: 12 }); L.push({ x: 46, y: 312, x2: 84, y2: 312, z: 14, r: 40, c: [255, 214, 150], i: 1.0, on: 3, shadow: false });
  for (const [i, [fn, o]] of [[locker, { open: 1 }], [console_, { c: [84, 80, 96] }], [locker, { seed: 5 }], [locker, { seed: 8 }], [console_, { c: [84, 80, 96], seed: 6 }], [rack, { c: [84, 80, 96] }]].entries()) prop('cover' + i, ...coverAt(plan, i), 34, 34, fn, o);
  for (const i of [1, 4]) { const [x, y] = coverAt(plan, i); L.push({ x, y: y + 4, z: 9, r: 30, c: [110, 200, 255], i: 0.7, on: 3, shadow: false }); }
}
