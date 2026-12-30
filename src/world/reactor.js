// REACTOR JUNCTION — a crossing hung over the main shaft. Dark teal iron and one fierce light source: the fire, which comes up
// through the floor. The deck is real everywhere; where it is grating you see the shaft fall away under your boots.
import { Slab, UP, S, N, E, W, hash, noise } from './raster.js';
import { deck, level, well, paint, hazard, text, sc, mx, pipe } from './kit.js';
import { wallN, wallSide, wallS, gateN, gateSide } from './arch.js';
import { column, manifold, rack, console_ } from './props.js';
import { coverAt, propAt } from './layouts.js';
import { shaft } from './far.js';
import { droid, steam, blob } from './bits.js';

const HOT = [255, 148, 46], CORE = [255, 232, 180], PALE = [186, 200, 204], AMBER = [226, 150, 44];
export const theme = { steel: [82, 100, 108], dark: [46, 58, 66], trim: [116, 136, 144], pipe: [132, 98, 64], paint: [206, 142, 44], lamp: [206, 240, 250], warn: [255, 168, 60], door: [214, 240, 255], exit: [255, 92, 60], exitOpen: [150, 255, 190] };

// open grating: bars over nothing, the shaft showing between them
function grating(s, x, y, w, h, o = {}) {
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const X = x + u, Y = y + v, i = s.i(X, Y); if (i < 0) continue; const rim = u < 2 || v < 2 || u > w - 3 || v > h - 3, beam = u % 24 < 2 || v % 21 < 2;
    if (rim || beam) s.put(X, Y, sc(theme.steel, rim ? (u === 0 || v === 0 ? 1.35 : 0.7) : u % 24 === 0 || v % 21 === 0 ? 1.15 : 0.55), { n: v === 0 || v % 21 === 0 ? N : UP, g: 40 }); else if (v % 3 === 0) s.put(X, Y, sc(theme.steel, 0.66), { n: N }); else { s.a[i] = 0; s.eg[i] = 0; } }
}
// a trough of moving fire under a slotted cover
function channel(s, x, y, len, dir) {
  const wd = 13; for (let a = 0; a < len; a++) for (let b = 0; b < wd; b++) { const X = dir === 'h' ? x + a : x + b, Y = dir === 'h' ? y + b : y + a, edge = b < 2 || b > wd - 3, rib = a % 14 < 3;
    if (edge) s.put(X, Y, sc(theme.steel, b === 0 || b === wd - 2 ? 1.3 : 0.6), { n: b === 0 ? (dir === 'h' ? N : W) : UP, g: 70 }); else if (rib) s.put(X, Y, sc(theme.steel, a % 14 === 0 ? 1.15 : a % 14 === 2 ? 0.5 : 0.85), { n: UP, g: 60 });
    else { s.put(X, Y, [60, 36, 16], { z: -3 }); const m = Math.abs(b - 6) / 5; s.glow(X, Y, m < 0.3 ? CORE : mx(HOT, [150, 60, 14], Math.max(0, m - 0.3)), 0.8 + 0.2 * noise(a * 0.2, b, 3), 3); } }
}

export function reactor(plan) {
  const w = 350, h = 350, s = new Slab(-34, -38, 418, 498), L = [], room = { id: 'corridor', w, h, s, L, T: theme, ambient: [0.28, 0.35, 0.4], key: [0.86, 1, 1.05], darkAmbient: [0.05, 0.065, 0.085] }, c = 175;
  const oct = (x, y) => Math.max(Math.abs(x - c), Math.abs(y - c), (Math.abs(x - c) + Math.abs(y - c)) * 0.7071);
  // ── DECK
  deck(s, 0, 0, w, h, { base: [74, 88, 96], pw: 22, ph: 20, g: 90, seed: 61 });
  // four windows onto the shaft, between the ways
  grating(s, 34, 172 + 82, 96, 62); grating(s, 222, 254, 96, 62); grating(s, 226, 36, 58, 62); grating(s, 118, 36, 38, 62);
  // the crossing: an eight-sided dais of its own plates, ringed by a step and a band of light
  for (let y = c - 92; y <= c + 92; y++) for (let x = c - 92; x <= c + 92; x++) { const r = oct(x + 0.5, y + 0.5); if (r > 88) continue; const a = Math.atan2(y - c, x - c), k0 = Math.floor((a + Math.PI) / (Math.PI / 4)), f = ((a + Math.PI) / (Math.PI / 4)) % 1;
    if (r > 84) { s.put(x, y, sc(theme.trim, r > 86 ? 0.8 : 1.15), { n: y < c ? N : S, g: 90 }); continue; } if (r > 80) { s.put(x, y, sc(theme.steel, 0.4), {}); if (f > 0.12 && f < 0.88 && r > 81 && r < 83) s.glow(x, y, [150, 226, 246], 0.95, 1); continue; }
    const band = r > 52 ? 0 : r > 27 ? 1 : 2, joint = Math.abs(r - 52) < 0.7 || Math.abs(r - 27) < 0.7 || (band < 2 && (f < 0.7 / r * 1.6 || f > 1 - 0.7 / r * 1.6) ), inner = band === 0 && Math.abs(f - 0.5) < 0.5 / r; let k = 0.98 + 0.12 * hash(k0, band, 4) - 0.06; if (joint) k *= 0.45; else if (inner) k *= 0.62; else if (Math.abs(r - 50.6) < 0.7 || Math.abs(r - 25.6) < 0.7) k *= 1.2;
    if (band === 1 && !joint && (Math.floor(x + y) % 6 === 0) && Math.floor(x - y) % 6 === 0) k *= 1.16; k *= 1 - Math.max(0, noise(x * 0.09, y * 0.09, 5) - 0.58) * 0.5; s.put(x, y, sc(band === 2 ? [104, 118, 126] : [90, 106, 114], k), { n: UP, g: joint ? 0 : 130 }); }
  if (plan) { // the shaft stands open: the core comes up through it
    const has = (x, y) => oct(x + 0.5, y + 0.5) < 48; well(s, c - 50, c - 50, 100, 100, has, { wall: [92, 108, 114], lip: [140, 156, 162], line: [255, 190, 100], depth: 17 });
    for (const y of [c - 6, c + 6]) for (let x = c - 47; x < c + 47; x++) for (let v = 0; v < 6; v++) if (has(x, y + v)) s.put(x, y + v, sc([120, 92, 62], (v === 0 ? 1.5 : v < 3 ? 1.05 : v === 5 ? 0.4 : 0.75) * (x % 15 < 3 ? 1.25 : 1)), { n: v < 2 ? N : v > 3 ? S : UP, z: -9, gy: y - 9 });
    for (let y = 196; y < c + 48; y++) for (let x = c - 25; x <= c + 25; x++) { const a = (x - c) / 25, z = y - 196; if (!has(x, y)) continue; const lit = (0.35 + 0.6 * Math.sqrt(1 - Math.min(1, a * a))) * (1 - z / 60), ring = z % 13 < 3; if (ring || Math.abs(a) > 0.6) s.put(x, y, sc([84, 92, 100], lit * (z % 13 === 0 ? 1.3 : 0.8)), { n: S, z: -z, gy: 196 }); else { s.put(x, y, [50, 32, 16], { n: S, z: -z, gy: 196 }); s.glow(x, y, z % 3 ? mx(HOT, CORE, Math.abs(a) < 0.25 ? 0.7 : 0) : [70, 40, 20], 0.95 - z * 0.012, 3); } } }
  level(s, c - 92, c - 92, 185, 185, (x, y) => oct(x + 0.5, y + 0.5) <= 88, 3, { face: theme.trim }); if (!plan) level(s, c - 30, c - 33, 61, 61, (x, y) => oct(x + 0.5, y + 3.5) <= 27, 2, { face: theme.trim });
  // fire troughs: from the column to the crossing, and on to the walls
  if (!plan) channel(s, 62, 104, 72, 'v'); channel(s, 0, 169, 86, 'h'); channel(s, 264, 169, 86, 'h'); channel(s, 169, 264, 86, 'v');
  // ── PAINT
  hazard(s, 154, 3, 42, 5, AMBER, { k: 0.76 }); for (const x of [3, w - 9]) hazard(s, x, 154, 6, 42, AMBER, { k: 0.76 });
  for (const [x, y, a, b] of [[277, 28, 46, 1], [277, 28, 1, 44], [322, 28, 1, 44]]) paint(s, x, y, a, b, PALE, { k: 0.8 });
  text(s, '3', 292, 40, 5, PALE, { k: 0.72 }); text(s, 'fdeb', 24, 326, 2, PALE, { k: 0.76 }); text(s, 'ga', 296, 326, 2, PALE, { k: 0.76 }); text(s, '11-38', 26, 232, 2, AMBER, { k: 0.74 });
  // ── WALLS
  wallN(room, -14, w + 14, { seed: 17, mods: [{ kind: 'lamps', at: 14, n: 1 }, { kind: 'screen', at: 120, w: 30, c: [255, 190, 96] }, { kind: 'lamps', at: 232, n: 2, gap: 22 }, { kind: 'lamps', at: 336, n: 1 }] });
  wallSide(room, 'W', -8, h + 12, [[153, 197]]); wallSide(room, 'E', -8, h + 12, [[153, 197]]);
  gateN(room, 'g0', 175, 20); gateN(room, 'exit', 300, 24); room.gates[1].exit = true; room.gates[1].lights[0].c = theme.exitOpen;
  gateSide(room, 'g1', 'W', 175); gateSide(room, 'g2', 'E', 175); wallS(room, -14, w + 14, { deep: 22 });
  // ── LAMPS: the fire first, then a little cold house light
  const fire = (x, y, r, i, x2, y2) => ({ x, y, x2, y2, z: 7, r, c: HOT, i, on: 3 });
  if (!plan) L.push(fire(68, 108, 62, 1.25, 68, 172)); L.push(fire(4, 175, 58, 1.15, 82, 175), fire(268, 175, 58, 1.15, 346, 175), fire(175, 268, 58, 1.15, 175, 346));
  if (plan) L.push({ x: 175, y: 200, z: 34, r: 150, c: HOT, i: 1.55, on: 3 }, { x: 175, y: 178, z: 2, r: 84, c: HOT, i: 0.9, on: 3, shadow: false }, { x: 70, y: 100, z: 40, r: 84, c: theme.lamp, i: 1.1, on: 1 }); else L.push({ x: 65, y: 104, z: 32, r: 120, c: HOT, i: 1.7, on: 3 });
  for (const [x, y] of [[82, 285], [270, 285], [255, 66], [137, 66]]) L.push({ x, y, z: 6, r: 58, c: [255, 128, 40], i: 0.7, on: 3, shadow: false, spec: 0 });
  L.push({ x: 175, y: 175, z: 52, r: 118, c: theme.lamp, i: 1.35, on: 1 }, { x: 300, y: 46, z: 36, r: 78, c: theme.lamp, i: 1.15, on: 1 }, { x: 56, y: 300, z: 40, r: 80, c: theme.lamp, i: 0.85, on: 1 }, { x: 300, y: 250, z: 40, r: 84, c: theme.lamp, i: 0.75, on: 1 });
  // ── OBJECTS
  room.props = []; const prop = (key, x, y, wd, up, fn, o) => { const p = new Slab(x - (wd >> 1), y - up, wd, up + 3); p.ref = s; fn(p, x, y, o); room.props.push({ key, s: p, y }); };
  if (plan) planned(prop, L, plan); else {
  prop('column', 65, 100, 78, 104, column); prop('man0', 287, 295, 60, 40, manifold); prop('man1', 307, 120, 60, 40, manifold, { pipe: [104, 128, 136] });
  for (const [i, [x, y, fn, o]] of [[230, 100, rack, { c: [92, 110, 118], glow: [255, 186, 90] }], [270, 240, console_, { c: [88, 106, 114], screen: [255, 190, 96], alt: [150, 226, 246], seed: 3 }], [70, 240, rack, { c: [96, 112, 118], glow: [150, 226, 246], seed: 5 }], [110, 300, rack, { c: [92, 110, 118], glow: [255, 186, 90], seed: 8 }]].entries()) prop('cover' + i, x, y, 34, 34, fn, o);
  L.push({ x: 270, y: 244, z: 9, r: 30, c: [255, 190, 96], i: 0.7, on: 3, shadow: false });
  }
  room.far = () => [{ key: 'shaft', w: 300, h: 392, sf: 0.5, full: 1, px: shaft(300, 392) }];
  // ── LIFE: the fire breathes, pulses run down the troughs, steam, a droid on its rounds
  const D = droid(), run = (x, y, x2, y2, ph) => ({ t: 'light', wave: 'pulse', ms: 2600, lo: 0.1, ph, lights: [{ x, y, x2, y2, z: 7, r: 56, c: [255, 170, 70], i: 0.8 }] });
  room.terminals = [plan ? [70, 105] : [175, 175]];
  room.live = [
    { t: 'light', wave: 'pulse', ms: 2600, lo: 0, lights: [{ x: 65, y: 104, z: 32, r: 124, c: [255, 168, 70], i: 1.0 }] },
    run(68, 108, 68, 172, 0.85), run(4, 175, 82, 175, 0.7), run(268, 175, 346, 175, 0.5), run(175, 268, 175, 346, 0.6),
    { t: 'flow', x: 62, y: 104, len: 72, dir: 'v', ms: 26, frames: [blob(5, [255, 226, 160], 4)], n: 3 }, { t: 'flow', x: 86, y: 169, len: -86, dir: 'h', ms: 26, frames: [blob(5, [255, 226, 160], 4)], n: 3 }, { t: 'flow', x: 264, y: 169, len: 86, dir: 'h', ms: 26, frames: [blob(5, [255, 226, 160], 4)], n: 3 }, { t: 'flow', x: 169, y: 264, len: 86, dir: 'v', ms: 26, frames: [blob(5, [255, 226, 160], 4)], n: 3 },
    { t: 'steam', x: 74, y: 262, every: 4200, frames: steam() }, { t: 'steam', x: 268, y: 312, every: 5600, ph: 0.5, frames: steam() }, { t: 'steam', x: 136, y: 90, every: 6800, ph: 0.2, frames: steam() }, { t: 'steam', x: 296, y: 280, every: 6100, ph: 0.7, frames: steam() },
    { t: 'droid', path: [[20, 214], [20, 336], [160, 336], [160, 276], [140, 246], [30, 246]], frames: [...D.R, ...D.L, ...D.D, ...D.U] },
    { t: 'light', wave: 'fault', ms: 7300, house: 1, lights: [{ x: 300, y: 250, z: 40, r: 80, c: theme.lamp, i: 0.7 }] },
  ];
  if (plan) { room.live = room.live.filter((a) => !(a.t === 'light' && a.lights[0].x === 68) && !(a.t === 'flow' && a.x === 62)); const p = room.live.find((a) => a.t === 'light'); p.lights = [{ x: 175, y: 200, z: 34, r: 150, c: [255, 168, 70], i: 0.9 }]; }
  return room;
}
// the ring plan's furniture (layouts.js)
function planned(prop, L, plan) {
  prop('column', 175, 197, 78, 104, column); prop('man0', ...propAt(plan, 1), 60, 40, manifold); prop('man1', ...propAt(plan, 2), 60, 40, manifold, { pipe: [104, 128, 136] });
  for (const [i, [fn, o]] of [[rack, { c: [92, 110, 118], glow: [255, 186, 90] }], [console_, { c: [88, 106, 114], screen: [255, 190, 96], alt: [150, 226, 246], seed: 3 }], [rack, { c: [96, 112, 118], glow: [150, 226, 246], seed: 5 }], [rack, { c: [92, 110, 118], glow: [255, 186, 90], seed: 8 }], [console_, { c: [88, 106, 114], screen: [150, 226, 246], alt: [255, 190, 96], seed: 6 }], [rack, { c: [96, 112, 118], glow: [150, 226, 246], seed: 2 }]].entries()) prop('cover' + i, ...coverAt(plan, i), 34, 34, fn, o);
  for (const [i, c] of [[1, [255, 190, 96]], [4, [150, 226, 246]]]) { const [x, y] = coverAt(plan, i); L.push({ x, y: y + 4, z: 9, r: 30, c, i: 0.7, on: 3, shadow: false }); }
}
