// HANGAR BAY — a working flight deck, open to space along its whole south side. Steel blue, amber work lamps.
import { Slab, UP, S, N, hash } from './raster.js';
import { deck, level, well, pit, grate, pipe, paint, hazard, text, pill, sc } from './kit.js';
import { wallN, wallSide, gateN, gateSide, flanks } from './arch.js';
import { crate, crateStack, console_, rack, drum, gantry, shuttle, container, fighter } from './props.js';
import { coverAt, propAt } from './layouts.js';
import { space, destroyer } from './far.js';
import { droid, officer, tie, tieShadow, steam, blob } from './bits.js';

const PALE = [196, 204, 214], AMBER = [226, 150, 44], ICE = [150, 214, 255], WARM = [255, 200, 132], COOL = [226, 238, 255];
export const theme = { steel: [98, 106, 122], dark: [58, 64, 77], trim: [130, 138, 154], pipe: [112, 104, 96], paint: [206, 142, 44], lamp: [228, 240, 255], warn: [255, 168, 60], door: [255, 226, 178], exit: [255, 92, 60], exitOpen: [150, 255, 190] };

export function hangar(plan) {
  const w = 400, h = 350, s = new Slab(-34, -38, 468, 498), L = [], room = { id: 'hangar', w, h, s, L, T: theme, ambient: [0.30, 0.33, 0.41], key: [0.9, 0.96, 1.08], darkAmbient: [0.055, 0.065, 0.1] };
  // ── DECK: three trades of floor, so the room has a plan you can read without arrows
  deck(s, 0, 0, w, h, { base: [86, 92, 106], pw: 24, ph: 20, g: 60, seed: 4 });
  deck(s, 236, 212, 164, 126, { base: [74, 80, 95], pw: 16, ph: 15, g: 30, seed: 14, trades: 1.12 });       // staging: small rough plates
  deck(s, 44, 18, 124, 112, { base: [96, 102, 116], pw: 31, ph: 28, g: 110, seed: 33, trades: 0.55 });       // the shuttle's pad
  deck(s, 0, 146, w, 58, { base: [104, 110, 125], pw: 50, ph: 29, g: 150, seed: 21, trades: 0.5, vary: 0.1 });   // the launch lane, polished
  for (const y of [142, 204]) for (let x = 0; x < w; x++) for (let v = 0; v < 4; v++) { s.put(x, y + v, sc([80, 86, 100], v === 0 ? 1.35 : v === 3 ? 0.5 : 0.85), { n: v === 0 ? N : UP }); if (v === 1 && x % 20 > 7 && x % 20 < 12) s.glow(x, y + v, [90, 100, 116], 1, 1); }
  pit(s, 30, 129, 340, 11, 4, { floor: (u, v) => sc([52, 56, 66], (u % 14 < 5 ? 1.4 : 0.8) * (v === 2 || v === 4 ? 2 : 1)), wall: [84, 90, 104] });
  pit(s, 178, 220, 14, 110, 5, { floor: (u, v) => sc([48, 52, 62], 0.8 + 0.3 * hash(u, v, 2)), wall: [84, 90, 104] });
  pipe(s, 180, 226, 100, 2, 'v', [168, 122, 66], { z: -5, collar: 24 }); pipe(s, 186, 226, 100, 1, 'v', [96, 110, 132], { z: -5, collar: 17 });
  grate(s, 178, 252, 14, 22, { p: 3 }); grate(s, 178, 304, 14, 16, { p: 3 });
  // ── PAINT
  for (const y of [150, 199]) paint(s, 6, y, 388, 1, PALE, { k: 0.8 });
  for (let x = 14; x < 384; x += 26) paint(s, x, 174, 14, 2, PALE, { k: 0.72, seed: 8 });
  text(s, '327', 60, 156, 7, PALE, { k: 0.7, seed: 12 }); text(s, 'abc', 330, 156, 2, PALE, { k: 0.76 }); text(s, 'hdbe', 330, 185, 2, PALE, { k: 0.76 });
  hazard(s, 0, h - 11, w, 8, AMBER, { k: 0.76, step: 16 }); hazard(s, 178, 3, 44, 5, AMBER, { k: 0.76, step: 12 });
  for (const y of [28, 278]) hazard(s, 390, y, 6, 44, AMBER, { k: 0.76, step: 12 });
  for (const [x, y, a, b] of [[50, 24, 24, 2], [50, 24, 2, 20], [138, 24, 24, 2], [160, 24, 2, 20], [50, 122, 24, 2], [50, 104, 2, 20], [138, 122, 24, 2], [160, 104, 2, 20]]) paint(s, x, y, a, b, AMBER, { k: 0.8 });
  text(s, 'gf', 146, 112, 2, AMBER, { k: 0.76 }); text(s, '04', 318, 314, 4, AMBER, { k: 0.66 }); text(s, 'ecb', 244, 314, 2, PALE, { k: 0.7 });
  for (const [x, y, a] of [[246, 222, 144], [246, 222, 0]]) if (a) paint(s, x, y, a, 1, AMBER, { k: 0.6 });
  level(s, 0, 146, w, 58, () => true, -3, { face: [112, 120, 136] }); level(s, 44, 18, 124, 108, () => true, 2, { face: [120, 128, 144] });       // the lane lies lower, the pad higher
  // ── WALLS AND DOORS
  wallN(room, -14, w + 14, { seed: 5, mods: [{ kind: 'lamps', at: 18, n: 1 }, { kind: 'blast', at: 105, w: 104 }, { kind: 'gallery', at: 296, w: 94 }, { kind: 'lamps', at: 238, n: 1 }, { kind: 'lamps', at: 360, n: 2, gap: 22 }] });
  flanks(room, s.y0, h + 24);
  wallSide(room, 'W', -8, h + 3, [[153, 197]]); wallSide(room, 'E', -8, h + 3, [[28, 72], [148, 202], [278, 322]]);
  gateN(room, 'g2', 200, 20); gateSide(room, 'g0', 'E', 50); gateSide(room, 'g1', 'E', 300); gateSide(room, 'exit', 'E', 175, 27, { exit: true }); gateSide(room, 'in', 'W', 175, 22);
  // ── THE BAY MOUTH: lip, field emitter, hull, and nothing below
  for (let x = -14; x < w + 14; x++) for (let v = 0; v < 24; v++) {
    const y = h + v; let c = theme.steel, k = 0.9, n = UP, z = 0;
    if (v < 4) { k = v === 0 ? 0.4 : 1.2 - v * 0.1; n = v === 1 ? N : UP; } else { n = S; z = -(v - 4); k = v === 4 ? 1.4 : 0.8 - (v - 4) * 0.025; if ((x + 24) % 24 < 2) k *= 1.4; const p = (x + 24) % 24; if (v > 8 && v < 15 && p > 6 && p < 20) k *= v === 9 ? 0.4 : v === 14 ? 1.2 : 0.55; if (v > 21) k *= 0.5; }
    s.put(x, y, sc(c, k), { n, z, gy: v < 4 ? y : h + 4 }); if (x < 0 || x >= w) continue;
    if (v === 2 && x % 24) s.glow(x, y, [214, 240, 255], 1, 3); else if ((v === 1 || v === 3) && x % 24 > 1 && x % 24 < 23) s.glow(x, y, [66, 140, 214], 1, 3);
  }
  L.push({ x: 0, y: h + 2, x2: w, y2: h + 2, z: 9, r: 98, c: [84, 164, 255], i: 1.25, on: 3 });
  const slots = (plan?.pits || []).map(([x, y, a, b]) => [x / 4, y / 4, a / 4, y / 4 + b / 4 >= h ? h + 24 - y / 4 : b / 4]);
  for (const [x, y, a, b] of slots) { const has = (X, Y) => X >= x && X < x + a && Y >= y && (Y < y + b || y + b > h); hazard(s, x - 6, y - 6, 4, Math.min(b, h - 11 - y) + 12, AMBER, { k: 0.8, step: 12 }); hazard(s, x + a + 2, y - 6, 4, Math.min(b, h - 11 - y) + 12, AMBER, { k: 0.8, step: 12, flip: true }); hazard(s, x - 2, y - 6, a + 4, 4, AMBER, { k: 0.8, step: 12 }); if (y + b < h) hazard(s, x - 2, y + b + 2, a + 4, 4, AMBER, { k: 0.8, step: 12 }); well(s, x, y, a, b, has, { wall: [92, 98, 114], line: [255, 206, 140] }); L.push({ x: x + a / 2, y: y + 6, x2: x + a / 2, y2: Math.min(h, y + b) - 6, z: 3, r: 46, c: [150, 190, 255], i: 0.8, on: 3, shadow: false }); }
  // ── LAMPS. White over the lane, amber where people work.
  for (const x of [28, 114, 200, 286, 372]) L.push({ x, y: 170, z: 44, r: 82, c: COOL, i: 1.25, on: 1 });
  L.push({ x: 108, y: 66, z: 58, r: 104, c: COOL, i: 1.4, on: 1 }, { x: 330, y: 58, z: 32, r: 86, c: WARM, i: 1.35, on: 1 }, { x: 84, y: 262, z: 38, r: 100, c: WARM, i: 1.5, on: 1 }, { x: 258, y: 262, z: 40, r: 96, c: WARM, i: 1.15, on: 1 });
  // ── OBJECTS: each on its own slab, lit by this room's lamps, sorted by where it stands
  room.props = [];
  const prop = (key, x, y, wd, up, fn, o) => { const p = new Slab(x - (wd >> 1), y - up, wd, up + 3); p.ref = s; fn(p, x, y, o); room.props.push({ key, s: p, y }); };
  if (plan) planned(prop, L, plan); else {
  prop('shuttle', 105, 117, 112, 118, shuttle); prop('gantry', 105, 285, 90, 50, gantry);
  for (const [i, [x, y, fn, o]] of [[130, 100, crateStack, { c: [112, 118, 104] }], [210, 100, console_, {}], [270, 100, crate, { c: [100, 110, 130], lamp: AMBER, seed: 5 }], [130, 280, rack, {}], [210, 280, crate, { c: [112, 118, 104], lamp: AMBER }], [270, 280, crateStack, { c: [100, 110, 130], c2: [150, 112, 70] }], [170, 140, console_, { seed: 4 }], [230, 240, crate, { c: [140, 106, 68], seed: 9 }]].entries()) prop('cover' + i, x, y, 34, 34, fn, o);
  for (const [i, [x, y, o]] of [[327, 62, { label: 1 }], [345, 75, { c: [104, 112, 130] }], [312, 282, { c: [104, 112, 130] }]].entries()) prop('drum' + i, x, y, 22, 26, drum, o);
  for (const [x, y] of [[210, 104], [170, 144]]) L.push({ x, y, z: 9, r: 32, c: [110, 200, 255], i: 0.8, on: 3, shadow: false });
  L.push({ x: 136, y: 284, z: 9, r: 26, c: [110, 200, 255], i: 0.5, on: 3, shadow: false });
  }
  room.far = () => plan ? [{ key: 'space', w: 338, h: 416, sf: 0.5, full: 1, px: space(338, 416, { px: 262, py: 372, pr: 196 }) }] : [{ key: 'space', w: 304, h: 150, sf: 0.35, mx: 8, my: 22, px: space(304, 150, { px: 210, py: 226, pr: 150 }) }];
  // ── LIFE
  const D = droid(), g = room.galleries[0];
  room.terminals = [[200, 175]];
  room.live = [
    { t: 'chase', x: 8, y: 143, dx: 20, n: 20, ms: 70, frames: [blob(4, [255, 236, 190])] }, { t: 'chase', x: 8, y: 201, dx: 20, n: 20, ms: 70, frames: [blob(4, [255, 236, 190])] },
    { t: 'walker', x: g.x + 2, w: g.w - 10, y: g.y + 3, frames: officer() }, { t: 'walker', x: g.x + 2, w: g.w - 10, y: g.y + 3, v: 0.004, frames: officer() },
    { t: 'droid', path: [[14, 136], [170, 136], [340, 136], [384, 120], [384, 90], [250, 24], [236, 24], [14, 24]], frames: [...D.R, ...D.L, ...D.D, ...D.U] },
    { t: 'droid', path: [[20, 214], [160, 214], [160, 332], [20, 332]], frames: [...D.R, ...D.L, ...D.D, ...D.U] },
    { t: 'ships', sf: 0.45, v: 0.34, n: 3, gap: 14, y0: 16, dy: 60, every: 9000, first: 1500, frames: tie() },
    { t: 'drift', sf: 0.38, x: 40, y: 14, dx: 60, dy: 4, ms: 90000, depth: -27, frames: [destroyer(84, 30)] },
    { t: 'overfly', every: 16000, first: 7000, frames: [tieShadow(8)] },
    { t: 'steam', x: 185, y: 276, every: 5200, frames: steam() }, { t: 'steam', x: 120, y: 136, every: 7400, ph: 0.4, frames: steam() },
    { t: 'light', wave: 'beacon', ms: 1500, lights: [{ x: 66, y: 270, z: 34, r: 60, c: [255, 150, 40], i: 1.1 }] }, { t: 'light', wave: 'beacon', ms: 1500, ph: 0.5, lights: [{ x: 143, y: 270, z: 34, r: 60, c: [255, 150, 40], i: 1.1 }] },
    { t: 'light', wave: 'arc', ms: 4300, ph: 0.3, lights: [{ x: 92, y: 246, z: 7, r: 74, c: [170, 214, 255], i: 2.2 }], x: 88, y: 238, frames: [blob(5, [230, 244, 255], 4)] },
    { t: 'light', wave: 'fault', ms: 6100, house: 1, lights: [{ x: 356, y: 268, z: 40, r: 80, c: COOL, i: 0.9 }] },
  ];
  if (plan) { room.live = room.live.filter((a) => a.t !== 'overfly'); const rack1 = (y) => { const f = new Slab(250, y - 14, 30, 29); f.ref = s; fighter(f, 265, y); return f; }; room.live.push({ t: 'launch', x: 250, y: 76, every: 9000, first: 3500, end: 520, frames: [rack1(90), blob(8, [120, 190, 255], 5)] }, { t: 'launch', x: 250, y: 236, every: 15000, first: 9000, end: 520, frames: [rack1(250), blob(8, [120, 190, 255], 5)] }); }
  return room;
}
// the launch-trench plan's freight (layouts.js)
function planned(prop, L, plan) {
  prop('shuttle', 105, 117, 112, 118, shuttle); prop('gantry', 105, 285, 90, 50, gantry); prop('long0', ...propAt(plan, 2), 44, 36, container); prop('long1', ...propAt(plan, 3), 44, 36, container, { c: [140, 106, 68], band: [90, 104, 130], seed: 5 }); prop('drum0', ...propAt(plan, 4), 22, 26, drum, { label: 1 });
  for (const [i, [fn, o]] of [[crateStack, { c: [112, 118, 104] }], [console_, {}], [crate, { c: [100, 110, 130], lamp: AMBER, seed: 5 }], [rack, {}], [crateStack, { c: [112, 118, 104], lamp: AMBER }], [crate, { c: [100, 110, 130], lamp: AMBER }], [crateStack, { c: [100, 110, 130], c2: [150, 112, 70] }], [crate, { c: [140, 106, 68], seed: 9 }]].entries()) prop('cover' + i, ...coverAt(plan, i), 34, 34, fn, o);
  for (const [i, r, k] of [[1, 32, 0.8], [3, 26, 0.5]]) { const [x, y] = coverAt(plan, i); L.push({ x: x + (i === 3 ? 6 : 0), y: y + 4, z: 9, r, c: [110, 200, 255], i: k, on: 3, shadow: false }); }
}
