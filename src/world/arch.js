// ARCHITECTURE shared by the rooms: walls, doors, windows. A room passes its theme (materials and lamp colours), so no two
// rooms are built from the same metal. Walls stand OUTSIDE the walkable room: what looks like floor is floor.
import { Slab, UP, S, N, E, W, hash, noise } from './raster.js';
import { sc, mx, pill, deck } from './kit.js';

export const WALL = 26, CAP = 9, SIDE = 14, SIDEH = 18;

/** The north wall's face and top, x0..x1. mods: [{ at, w, kind, … }] replace the plain bays; the rest is panelling. */
export function wallN(room, x0, x1, o = {}) {
  const { s, T, L } = room, bay = o.bay || 20;
  for (let x = x0; x < x1; x++) for (let v = 0; v < WALL; v++) {
    const u = x - x0, p = u % bay, z = WALL - v, q = Math.floor(u / bay), t = hash(q, 7, o.seed || 1); let c = T.dark, k = 1, n = S;
    if (v < 3) { c = T.trim; k = v === 0 ? 1.1 : v === 2 ? 0.5 : 0.8; n = v === 0 ? N : S; }
    else if (v > WALL - 5) { c = T.steel; k = v === WALL - 4 ? 1.3 : v === WALL - 1 ? 0.45 : 0.85; }
    else if (p < 3) { c = T.steel; k = p === 0 ? 1.25 : p === 2 ? 0.5 : 0.95; }
    else {
      k = 0.95 + 0.12 * hash(q, 3, 1); if (p === 3 || p === bay - 1) k *= 0.62; if (v === 3) k *= 0.6;
      if (t < 0.3 && p > 5 && p < bay - 3 && v > 6 && v < 20) { if (v % 3 === 0) k *= 0.4; else if (v % 3 === 1) k *= 1.25; }
      else if (t < 0.5) { if (v === 9 || v === 17) k *= 0.45; else if (v === 10 || v === 18) k *= 1.25; else if (v > 10 && v < 17 && p > 6 && p < bay - 4) k *= (p % 3 === 0 ? 0.55 : 1.05); }
      else if (t < 0.68) { const b = v - 6; if (b >= 0 && b < 12) { c = T.pipe || T.steel; const r = b % 4; k = r === 0 ? 1.25 : r === 1 ? 1 : r === 2 ? 0.7 : 0.35; if (p === 9 || p === 10) k *= 1.2; } }
    }
    s.put(x, v - WALL, sc(c, k * (0.95 + 0.1 * noise(x * 0.3, v * 0.3, 8))), { n, z, gy: 0 });
  }
  for (let x = x0; x < x1; x++) for (let v = 0; v < CAP + 3; v++) s.put(x, v - WALL - CAP - 3, sc(T.steel, v === CAP + 2 ? 1 : v === 0 ? 0.35 : x % 40 === 0 ? 0.36 : 0.48), { z: WALL, gy: v - CAP - 3, n: UP });
  s.solid(x0, -CAP, x1 - x0, CAP, WALL);
  for (const m of o.mods || []) MOD[m.kind](room, m);
}
const MOD = {
  // pairs of slot lamps, each pair with its pool on the deck
  lamps(room, { at, n = 1, gap = 20, r = 46, i = 0.75, h = 9 }) { for (let q = 0; q < n; q++) { const x = at + q * gap; for (const u of [-4, 1]) pill(room.s, x + u, -20, h, room.T.lamp); room.L.push({ x, y: 4, z: 15, r, c: room.T.lamp, i, on: 1, shadow: false }); } },
  // a lit control gallery: glass, mullions, the ceiling lamps inside; its light falls on the deck in panes
  gallery(room, { at, w, c = [255, 214, 150], i = 1.2 }) {
    const { s, T, L } = room, x0 = at - (w >> 1);
    for (let u = 0; u < w; u++) for (let v = 3; v < 20; v++) { const p = u % 15, rim = v < 5 || v > 17 || u < 2 || u > w - 3; const q = { n: S, z: WALL - v, gy: 0 };
      if (rim) s.put(x0 + u, v - WALL, sc(T.trim, v === 3 || v === 18 ? 1.2 : 0.6), q); else if (p < 2) s.put(x0 + u, v - WALL, sc(T.steel, p ? 0.5 : 1.1), q);
      else { s.put(x0 + u, v - WALL, [30, 30, 34], q); const lampRow = v === 6 && p > 4 && p < 12, k = lampRow ? 1 : v < 9 ? 0.62 : v < 14 ? 0.46 : 0.3; s.glow(x0 + u, v - WALL, sc(c, k * ((u + v) % 17 === 0 ? 1.25 : 1)), 1, 1); } }
    L.push({ x: x0 + 6, y: 1, x2: x0 + w - 6, y2: 1, z: 22, r: 74, c, i, on: 1, spec: 0.5, mask: (x, y) => { const p = (x - x0 + 300) % 15; return p < 2.2 ? 0.25 : 1; } });
    (room.galleries ||= []).push({ x: x0 + 2, w: w - 4, y: -WALL + 5, h: 12 });
  },
  // the great segmented door
  blast(room, { at, w }) {
    const { s, T, L } = room, x0 = at - (w >> 1);
    for (let u = -6; u < w + 6; u++) for (let v = 0; v < WALL; v++) { const jamb = u < 0 || u >= w, q = { n: S, z: WALL - v, gy: 0 }; let c = T.steel, k = 1;
      if (jamb) { const a = u < 0 ? u + 6 : u - w; c = T.trim; k = a === 0 ? 1.2 : a === 5 ? 0.45 : a > 1 && a < 4 && v > 4 && v < 22 ? 0.5 : 0.9; }
      else if (v < 4) { c = T.trim; k = v === 0 ? 1.2 : v === 3 ? 0.35 : 0.75; }
      else { const seg = u % Math.round(w / 8), row = (v - 4) % 7; c = mx(T.steel, T.dark, 0.35); k = row === 0 ? 1.35 : row === 6 ? 0.42 : 0.88 - row * 0.03; if (seg === 0) k *= 0.45; if (seg === 1) k *= 1.2; if (Math.abs(u - w / 2) < 1) k = 0.2; if (row > 1 && row < 5 && seg > 4 && seg < 8) k *= 0.6;
        if (v > WALL - 4) { c = (u + v) % 10 < 5 ? T.paint : T.dark; k = 0.85; } }
      s.put(x0 + u, v - WALL, sc(c, k * (0.94 + 0.12 * noise(u * 0.25, v * 0.5, 3))), q); }
    for (const u of [Math.round(w * 0.17), w >> 1, Math.round(w * 0.83)]) { for (let a = -4; a < 5; a++) s.glow(x0 + u + a, -WALL + 1, room.T.lamp, Math.abs(a) > 3 ? 0.6 : 1, 1); L.push({ x: x0 + u, y: 3, z: 24, r: 58, c: T.lamp, i: 0.95, on: 1, shadow: false }); }
    for (const u of [-3, w + 2]) for (let v = 9; v < 18; v++) if (v % 3) s.glow(x0 + u, v - WALL, T.warn, 1, 2);
  },
  screen(room, { at, w = 26, c = [120, 214, 255] }) { const { s, L } = room, x0 = at - (w >> 1); for (let u = 0; u < w; u++) for (let v = 5; v < 19; v++) { const rim = !u || u === w - 1 || v === 5 || v === 18; s.put(x0 + u, v - WALL, rim ? sc(room.T.trim, 0.7) : [16, 22, 30], { n: S, z: WALL - v, gy: 0 }); if (!rim) { const gr = Math.abs(v - 12 - 4 * Math.sin(u * 0.55) * hash(u >> 2, 1, at)) < 0.8; s.glow(x0 + u, v - WALL, sc(c, gr ? 1 : v % 3 === 0 ? 0.3 : 0.18), 1, 3); } } L.push({ x: at, y: 3, z: 12, r: 40, c, i: 0.7, on: 3, shadow: false }); },
};

/** A side wall: its flat top with a lit inner edge. gaps: [y0, y1] left open for doors. */
export function wallSide(room, side, y0, y1, gaps = []) {
  const { s, T } = room, X = (u) => (side === 'W' ? -1 - u : room.w + u);
  for (let y = y0; y < y1; y++) { if (gaps.some(([a, b]) => y >= a && y < b)) continue; for (let u = 0; u < SIDE; u++) {
    const q = (y + 4000) % 36; let k = u === 0 ? 1.4 : u === 1 ? 0.7 : u === SIDE - 1 ? 0.4 : 0.66, c = T.steel;
    if (u > 1 && u < SIDE - 1) { if (q === 0) k = 0.3; else if (q === 1) k = 0.95; else if (u > 3 && u < SIDE - 3 && q > 6 && q < 30) { c = T.dark; k = q === 7 ? 0.45 : u === 4 ? 0.5 : 1; if (q > 10 && q < 27 && q % 4 === 0) k = 0.5; } }
    s.put(X(u), y, sc(c, k), { z: SIDEH, gy: y, n: u === 0 ? (side === 'W' ? E : W) : UP, g: 10 });
  } s.solid(side === 'W' ? -SIDE : room.w, y, SIDE, 1, SIDEH); }
  // the far jamb of every gap shows its face
  for (const [a] of gaps) for (let v = 0; v < 12; v++) for (let u = 0; u < SIDE; u++) s.put(X(u), a + v, sc(T.steel, v === 0 ? 1.4 : v > 10 ? 0.5 : u % 5 === 0 ? 0.6 : 0.95), { n: S, z: SIDEH - v, gy: a });
}

/** The station's roof on both flanks, so side doors lead into something. */
export function flanks(room, y0, y1) { const { s, T, w } = room; for (const [x, wd] of [[s.x0, -SIDE - s.x0], [w + SIDE, s.x0 + s.w - w - SIDE]]) deck(s, x, y0, wd, y1 - y0, { base: sc(T.steel, 0.27), pw: 9, ph: 14, z: SIDEH, g: 0, seed: 51, trades: 1.1 }); }

/** The south wall: seen from behind, so only its top, and what it stands on. gaps: [x0, x1] for doors. */
export function wallS(room, x0, x1, o = {}) {
  const { s, T, h } = room, gaps = o.gaps || [], deep = o.deep ?? 16;
  for (let x = x0; x < x1; x++) { const gap = gaps.some(([a, b]) => x >= a && x < b); for (let v = 0; v < 12 + deep; v++) { const u = x - x0, p = u % 26, y = h + v;
    if (v < 12) { if (gap) { s.put(x, y, sc(T.steel, v % 6 === 0 ? 0.5 : 0.8), { g: 40 }); continue; } let k = v === 0 ? 0.45 : v === 1 ? 1.3 : v === 11 ? 0.5 : p === 0 ? 0.4 : p === 1 ? 0.95 : 0.66, c = T.steel; if (p > 5 && p < 22 && v > 3 && v < 9) { c = T.dark; k = v === 4 ? 0.5 : 1; if (p % 4 === 1) k = 0.55; } s.put(x, y, sc(c, k), { z: 14, gy: h + v, n: v === 1 ? N : UP }); }
    else { const q = v - 12; let k = q === 0 ? 1.3 : 0.75 - q * 0.03; if (p < 2) k *= 1.35; if (q > 3 && q < 9 && p > 6 && p < 21) k *= q === 4 ? 0.4 : 0.6; s.put(x, y, sc(T.steel, Math.max(0.1, k)), { n: S, z: -q, gy: h + 12 }); } }
    if (!gap) s.solid(x, h, 1, 12, 14); }
}

/** A door in the south wall: only its sill and light are seen. */
export function gateS(room, id, cx, hw = 20) {
  const { s, T, h } = room; for (const u of [-hw - 3, hw]) for (let a = 0; a < 3; a++) for (let v = 0; v < 12; v++) s.put(cx + u + a, h + v, sc(T.trim, a === 0 ? 1.2 : 0.7), { z: 14, gy: h + v });
  const frames = []; for (let f = 0; f < 3; f++) { const p = new Slab(cx - hw, h + 2, hw * 2, 8); p.ref = s; const open = [1, 0.62, 0.25][f] * hw; for (let u = 0; u < hw * 2; u++) { const d = Math.abs(u - hw + 0.5); if (d < hw - open) continue; for (let v = 0; v < 8; v++) p.put(cx - hw + u, h + 2 + v, sc(v > 1 && v < 6 && (u % 12) < 6 ? T.paint : T.steel, v === 0 ? 1.4 : v === 7 ? 0.4 : 0.85), { z: 10, gy: h + 2 + v, n: v === 0 ? N : UP }); } frames.push(p); }
  // closed first, as the others
  (room.gates ||= []).push({ id, side: 'S', x: cx, y: h, frames, lights: [{ x: cx - hw * 0.6, y: h + 10, x2: cx + hw * 0.6, y2: h + 10, z: 13, r: 92, c: T.door, i: 2.1, aim: -Math.PI / 2, half: 0.85 }] });
}

/**
 * Doors that open for real. Each makes four frames (closed … open) on its own slab and a light layer: the lamp behind the
 * door, with the shadows of whatever stands in front of it. `live.js` plays them when something comes through.
 */
export function gateN(room, id, cx, hw = 20) {
  const { s, T } = room, x0 = cx - hw - 4, w = hw * 2 + 8, frames = [];
  for (let f = 0; f < 4; f++) {
    const p = f === 3 ? s : new Slab(x0, -WALL, w, WALL); p.ref = s; const open = [0, 0.38, 0.75, 1][f] * hw;
    for (let u = 0; u < w; u++) for (let v = 0; v < WALL; v++) { const X = x0 + u, a = u - 4, q = { n: S, z: WALL - v, gy: 0 }, d = Math.abs(a - hw + 0.5);
      if (a < 0 || a >= hw * 2 || v < 5) { const e = a < 0 ? u : a >= hw * 2 ? w - 1 - u : 9; let k = v === 0 ? 1.25 : v === 4 ? 0.35 : e === 0 ? 1.1 : e === 3 ? 0.45 : 0.85; p.put(X, v - WALL, sc(T.trim, k), q); if (v === 2 && a > 3 && a < hw * 2 - 4) p.glow(X, v - WALL, T.warn, a % 4 < 2 ? 1 : 0.5, 3); continue; }
      if (d < open) { p.put(X, v - WALL, [40, 44, 54], q); const k = v < 8 ? 0.5 : 0.95 - (d / hw) * 0.5; p.glow(X, v - WALL, sc(T.door, k * (v > WALL - 3 ? 0.7 : 1)), 1, 3); continue; }
      const e = Math.floor(d - open), row = v - 5; let c = T.steel, k = e === 0 ? 1.45 : e === 1 ? 0.5 : 0.8; if (e > 3 && e < hw - 3) { if (row === 4 || row === 13) k = 0.45; else if (row === 5 || row === 14) k = 1.2; else if (row > 5 && row < 13 && e % 4 === 0) k = 0.6; } if (v > WALL - 4) { c = (X + v + 400) % 8 < 4 ? T.paint : T.dark; k = 0.8; }
      p.put(X, v - WALL, sc(c, k), q); }
    if (f < 3) frames.push(p);
  }
  (room.gates ||= []).push({ id, side: 'N', x: cx, y: 0, frames, lights: [{ x: cx - hw * 0.6, y: -3, x2: cx + hw * 0.6, y2: -3, z: 13, r: 92, c: T.door, i: 2.1, aim: Math.PI / 2, half: 0.85 }] });
}
export function gateSide(room, id, side, cy, hh = 22, o = {}) {
  const { s, T } = room, X = (u) => (side === 'W' ? -1 - u : room.w + u), D = 30, frames = [], y0 = cy - hh;
  // the threshold and the passage behind it
  for (let u = 0; u < D; u++) for (let v = 0; v < hh * 2; v++) { const k = u < 2 ? 1.25 : (u % 8 === 0 ? 0.5 : 0.85) * (1 - u / 60); s.put(X(u), y0 + v, sc(T.steel, k * 0.8), { g: 40 }); }
  for (let v = 0; v < 12; v++) for (let u = 0; u < D; u++) s.put(X(u), y0 + v, sc(T.steel, v === 0 ? 1.4 : v > 10 ? 0.45 : u % 6 === 0 ? 0.55 : 0.95), { n: S, z: SIDEH - v, gy: y0 });
  for (let u = 3; u < SIDE - 3; u++) for (const v of [4, 5]) s.glow(X(u), y0 + v, o.exit ? T.exit || T.lamp : T.warn, u % 4 < 2 ? 1 : 0.55, 3);
  for (let f = 0; f < 4; f++) {
    const lo = side === 'W' ? -10 : room.w + 3, p = f === 3 ? s : new Slab(lo, y0 - 14, 8, hh * 2 + 14); p.ref = s; const gap = [0, 0.38, 0.75, 1][f] * hh;
    for (let v = 0; v < hh * 2; v++) { const d = Math.abs(v - hh + 0.5); if (d < gap) continue; const e = Math.floor(d - gap); for (let u = 0; u < 7; u++) { const k = u === 0 ? 1.35 : u === 6 ? 0.45 : e === 0 ? 1.3 : e === 1 ? 0.4 : (v % 9 === 0 ? 0.55 : 0.85), y = y0 + v; if (y - 12 < y0 - 12) continue; p.put(lo + (side === 'W' ? 6 - u : u), y - 12, sc(u > 1 && u < 5 && v % 12 < 6 ? T.paint : T.steel, k), { z: 12, gy: y, n: u === 0 ? (side === 'W' ? E : W) : UP }); }
      if (v < hh && d - gap < 1) for (let q = 0; q < 12; q++) for (let u = 0; u < 7; u++) p.put(lo + u, y0 + v - 11 + q, sc(T.dark, q === 0 ? 1.2 : 0.8), { n: S, z: 12 - q, gy: y0 + v + 1 }); }
    if (f < 3) frames.push(p);
  }
  const x = side === 'W' ? -16 : room.w + 16, aim = side === 'W' ? 0 : Math.PI;
  (room.gates ||= []).push({ id, side, x: side === 'W' ? 0 : room.w, y: cy, frames, exit: o.exit, lights: [{ x, y: cy - hh * 0.5, x2: x, y2: cy + hh * 0.5, z: 14, r: 104, c: o.exit ? T.exitOpen || [150, 255, 190] : T.door, i: 2.1, aim, half: 0.8 }] });
}
