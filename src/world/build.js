// From a painted room to pictures the game can place. Runs in the worker (worker.js), or on the page when a room is needed
// before the worker has it. Returns plain data: { id, sky, base, images, gates, layers, live, … } with RGBA buffers.
import { bake, roomy, Slab } from './raster.js';
import { hangar } from './hangar.js';
import { reactor } from './reactor.js';
import { detention } from './detention.js';
import { chamber } from './chamber.js';
import { LAYOUTS } from './layouts.js';
import { blob, castShadow } from './bits.js';

const W1 = { hangar, corridor: reactor, detention, vader: chamber };
// w1: the shipped floor plans. w2: the plans in layouts.js, handed to the same painters
export const PAINTERS = { w1: W1, w2: Object.fromEntries(Object.entries(W1).map(([id, f]) => [id, () => f(LAYOUTS[id])])) };
export const hasRoom = (variant, id) => !!PAINTERS[variant]?.[id];

// only the part of a picture that has something in it
function crop(px, w, h, x0, y0, add) {
  let a = w, b = h, c = -1, d = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (add ? px[i] | px[i + 1] | px[i + 2] : px[i + 3]) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } }
  if (c < 0) return null;
  const W = c - a + 1, H = d - b + 1, out = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) out.set(px.subarray(((y + b) * w + a) * 4, ((y + b) * w + a + W) * 4), y * W * 4);
  return { x: x0 + a, y: y0 + b, w: W, h: H, px: out };
}
const pic = (s, L, o) => { const q = bake(s, L, o); return o.add ? crop(q, s.w, s.h, s.x0, s.y0, true) : { x: s.x0, y: s.y0, w: s.w, h: s.h, px: new Uint8Array(q.buffer) }; };
const near = (s, L) => L.some((l) => Math.max(l.x, l.x2 ?? l.x) + l.r > s.x0 && Math.min(l.x, l.x2 ?? l.x) - l.r < s.x0 + s.w && Math.max(l.y, l.y2 ?? l.y) + l.r > s.y0 && Math.min(l.y, l.y2 ?? l.y) - l.r - 40 < s.y0 + s.h);

// a light that changes is its own picture, added over the room: it keeps its cast shadows while it moves
function layer(room, L) {
  const parts = [], base = pic(room.s, L, { add: true, circuit: 3 }); if (base) parts.push({ ...base, depth: -8 });
  for (const p of room.props) { if (!near(p.s, L)) continue; const q = pic(p.s, L, { add: true, circuit: 3 }); if (q) parts.push({ ...q, depth: p.y * 4 + 0.6 }); }
  return parts;
}

// everything small goes on one sheet, so a room's objects, doors and lights draw from one texture
function pack(list) {
  const W = 512; let x = 1, y = 1, row = 0; const items = [...list].sort((a, b) => b.h - a.h || b.w - a.w);
  for (const p of items) { if (x + p.w + 1 > W) { x = 1; y += row + 1; row = 0; } p.fx = x; p.fy = y; x += p.w + 1; row = Math.max(row, p.h); }
  const H = y + row + 1, px = new Uint8Array(W * H * 4);
  for (const p of items) { for (let v = 0; v < p.h; v++) px.set(p.px.subarray(v * p.w * 4, (v + 1) * p.w * 4), ((p.fy + v) * W + p.fx) * 4); delete p.px; }
  return { w: W, h: H, px };
}

export function buildRoom(variant, id) {
  const r = PAINTERS[variant][id](), day = { ambient: r.ambient, key: r.key || [1, 0.98, 0.92], circuit: 1 }, night = { ambient: r.darkAmbient.map((v) => v * 1.75), key: [0.1, 0.12, 0.17], circuit: 2 }, own = { line: true }, space = { ambient: [1, 1, 1], circuit: 1, flat: true }, out = { id, w: r.w, h: r.h };
  out.base = pic(r.s, r.L, day); out.dark = pic(r.s, r.L, night);
  out.mirror = r.mirror || 0; for (const p of r.props) p.s = roomy(p.s);
  out.props = r.props.map((p) => ({ key: p.key, row: p.y, mirror: p.mirror, ...pic(p.s, r.L, { ...day, ...own }), dark: pic(p.s, r.L, { ...night, ...own }) }));
  out.gates = (r.gates || []).map((g) => ({ id: g.id, side: g.side, x: g.x, y: g.y, exit: !!g.exit, frames: g.frames.map((f) => pic(f, r.L, day)), light: layer(r, g.lights) }));
  out.far = (r.far?.() || []).map((f) => ({ ...f, px: new Uint8Array(f.px.buffer) }));
  out.live = (r.live || []).map((a) => ({ ...a, lights: undefined, frames: (a.frames || []).map((f) => (f instanceof Slab ? pic(f, a.lit === false ? [] : r.L, a.lit === false ? space : { ...day, ...own }) : { ...f, px: new Uint8Array(f.px.buffer) })), light: a.lights ? layer(r, a.lights) : null, sets: a.sets ? a.sets.map((q) => layer(r, q)) : null }));
  out.terminals = (r.terminals || []).map(([x, y]) => layer(r, [{ x, y: y + 6, z: 12, r: 52, c: [255, 186, 90], i: 1.15, shadow: false }]));
  out.marks = Object.fromEntries(Object.entries({ cast: castShadow(), shot: blob(14, [120, 104, 84], 5), blast: blob(38, [255, 196, 120], 7) }).map(([k, q]) => [k, { ...q, px: new Uint8Array(q.px.buffer) }]));
  out.sheet = pack([...Object.values(out.marks), ...out.props, ...out.props.map((p) => p.dark), ...out.gates.flatMap((g) => [...g.frames, ...g.light]), ...out.live.flatMap((a) => [...a.frames, ...(a.light || []), ...(a.sets || []).flat()]), ...out.terminals.flat()]);
  out.galleries = r.galleries || []; out.floorLight = r.floorLight || null;
  return out;
}
/** Every buffer in a built room, for handing over without a copy. */
export function buffers(o, seen = new Set()) { if (!o || typeof o !== 'object') return seen; if (o instanceof Uint8Array) { seen.add(o.buffer); return seen; } for (const v of Object.values(o)) buffers(v, seen); return seen; }
