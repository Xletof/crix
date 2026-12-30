// THE WORLD ENGINE'S RENDERER (`&world=…`) — a small deferred renderer for pixel art. No Phaser, no DOM: node runs it too.
//
// One texel is 4 px, the pixel the characters are drawn in. A painter does not draw colours that look lit; it writes what
// each texel IS (colour, which way it faces, how high it stands, whether it shines or glows) and `bake` lights it with the
// room's real lamps: falloff, facing, cast shadows, contact shade, reflections on polished deck. Output is stepped in
// brightness with an ordered dither, so light falls in pixel-art bands instead of a smooth gradient.
//
// SPACE. x, y are texels in ROOM space ((0,0) = the room's north-west corner; negative = beyond the walls). The view is
// the game's: seen from the south, so a thing of height z is drawn z texels further north than where it stands. A texel
// keeps the ground row it stands on (`gy`) and its height (`z`); `H` is the ground plan of heights that shadows march over.
export const TEXEL = 4;
export const UP = 0, S = 1, N = 2, E = 3, W = 4, SE = 5, SW = 6, NE = 7, NW = 8;
//               up        south          north          east           west           corners
const NX = [0, 0, 0, 0.8, -0.8, 0.62, -0.62, 0.55, -0.55];
const NY = [0, 0.86, -0.8, 0, 0, 0.62, 0.62, -0.55, -0.55];
const NZ = [1, 0.5, 0.6, 0.6, 0.6, 0.48, 0.48, 0.63, 0.63];
export const FREE = 9;   // `v: [x, y, z]`: a surface facing any way at all (domes, hulls, barrels)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

// deterministic noise: a room looks the same every time and takes nothing from the fight's Math.random
export const hash = (x, y = 0, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x, y, s = 0) => { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(xi, yi, s) * (1 - a) + hash(xi + 1, yi, s) * a) * (1 - b) + (hash(xi, yi + 1, s) * (1 - a) + hash(xi + 1, yi + 1, s) * a) * b; };

export class Slab {
  // covers room texels x0..x0+w, y0..y0+h
  constructor(x0, y0, w, h) {
    if (x0 % 1 || y0 % 1) throw new Error(`Slab at a part texel: ${x0}, ${y0}`);   // its pixels would sit between the room's
    this.x0 = x0; this.y0 = y0; this.w = w; this.h = h;
    const n = w * h;
    this.c = new Uint8ClampedArray(n * 3); this.a = new Uint8Array(n); this.n = new Uint8Array(n); this.v = null;
    this.z = new Int16Array(n); this.gy = new Int16Array(n); this.gl = new Uint8Array(n);
    this.e = new Uint8ClampedArray(n * 3); this.eg = new Uint8Array(n);   // glow and its circuit (0 = none)
    this.H = new Int16Array(n);
    this.ref = this;   // whose ground plan casts shadows here: a sprite's slab points at its room's
  }
  i(x, y) { x -= this.x0; y -= this.y0; return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : y * this.w + x; }
  // one texel. o: { n, z, gy, g } — anything left out keeps the deck's
  put(x, y, c, o) {
    const i = this.i(x, y); if (i < 0) return;
    const j = i * 3; this.c[j] = c[0]; this.c[j + 1] = c[1]; this.c[j + 2] = c[2]; this.a[i] = 1;
    this.n[i] = o?.n ?? UP; this.z[i] = o?.z ?? 0; this.gy[i] = o?.gy ?? y + (o?.z ?? 0); this.gl[i] = o?.g ?? 0;
    this.e[j] = this.e[j + 1] = this.e[j + 2] = 0; this.eg[i] = 0;
    if (o?.v) { this.n[i] = FREE; this.v ||= new Float32Array(this.w * this.h * 3); this.v[j] = o.v[0]; this.v[j + 1] = o.v[1]; this.v[j + 2] = o.v[2]; }
  }
  // recolour what is there, keeping its shape: k multiplies, or mix toward c by m
  mul(x, y, k) { const i = this.i(x, y); if (i < 0 || !this.a[i]) return; const j = i * 3; this.c[j] *= k; this.c[j + 1] *= k; this.c[j + 2] *= k; }
  mix(x, y, c, m) { const i = this.i(x, y); if (i < 0 || !this.a[i]) return; const j = i * 3; for (let k = 0; k < 3; k++) this.c[j + k] += (c[k] - this.c[j + k]) * m; }
  face(x, y, n) { const i = this.i(x, y); if (i >= 0) this.n[i] = n; }
  gloss(x, y, g) { const i = this.i(x, y); if (i >= 0) this.gl[i] = g; }
  // a glowing texel. circuit 1 = house power, 2 = emergency bus only, 3 = both, 4+ = its own animated layer
  glow(x, y, c, k = 1, circuit = 3) { const i = this.i(x, y); if (i < 0) return; const j = i * 3; this.e[j] = c[0] * k; this.e[j + 1] = c[1] * k; this.e[j + 2] = c[2] * k; this.eg[i] = circuit; this.a[i] = 1; }
  hole(x, y, w, h) { for (let v = y; v < y + h; v++) for (let u = x; u < x + w; u++) { const i = this.i(u, v); if (i >= 0) { this.a[i] = 0; this.eg[i] = 0; } } }
  // the ground plan that shadows see
  solid(x, y, w, h, z) { const t = this.ref; for (let v = y; v < y + h; v++) for (let u = x; u < x + w; u++) { const i = t.i(u, v); if (i >= 0 && t.H[i] < z) t.H[i] = z; } }
}

// ── DEPTH ────────────────────────────────────────────────────────────────
// What makes a lit picture read as solid, worked out once per slab from what the painters wrote (height, facing, ground row):
//   KEY      one main light from the upper left, the same everywhere: tops are bright, fronts are not, and everything that stands
//            throws a hard shadow down to the right. Lamps colour the room; the key gives it its form.
//   SHADE    two sizes of it: a tight dark line where a thing meets the deck, and a wide soft fall-off beside anything tall or in
//            anything deep.
//   PLANES   the deck is the stage and stays the quietest and darkest plane; raised tops are lighter, fronts darken to their foot.
//   EDGES    drawn from the depth, not by hand: where a near thing overlaps a far one the far side gets a dark line and the near
//            side's upper-left edge a light one; where a top turns into a front, the corner catches the light.
const kl = Math.hypot(0.56, 0.44, 0.74), KX = -0.56 / kl, KY = -0.44 / kl, KZ = 0.74 / kl;      // the way to the key light
export const LOOK = { key: 0.5, amb: 0.72, lamp: 1.14, floor: 0.66, raised: 1.14, front: 1, foot: 0.55, fill: 0.55,  wide: 0.042, tight: 0.62, cast: 0.66, line: 0.34, lit: 1.42, corner: 1.3, crease: 0.58, sink: 0.035, out: 0.16, back: 2.4 };

/** The same picture with an empty texel all round, where it touches its own edge: room for the line drawn round it. */
export function roomy(s) {
  const { w, h } = s; let e = 0; for (let x = 0; x < w; x++) e |= s.a[x] | s.a[(h - 1) * w + x]; for (let y = 0; y < h; y++) e |= s.a[y * w] | s.a[y * w + w - 1]; if (!e) return s;
  const o = new Slab(s.x0 - 1, s.y0 - 1, w + 2, h + 2); o.ref = s.ref; if (s.v) o.v = new Float32Array(o.w * o.h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, j = (y + 1) * o.w + x + 1; if (!s.a[i]) continue; for (const k of ['a', 'n', 'z', 'gy', 'gl', 'eg']) o[k][j] = s[k][i]; for (let q = 0; q < 3; q++) { o.c[j * 3 + q] = s.c[i * 3 + q]; o.e[j * 3 + q] = s.e[i * 3 + q]; if (s.v) o.v[j * 3 + q] = s.v[i * 3 + q]; } }
  return o;
}
function blurred(H, w, h, r, top) {   // the mean of min(H, top) over a (2r + 1) square
  const A = new Float32Array(w * h), B = new Float32Array(w * h), n = 2 * r + 1;
  for (let y = 0; y < h; y++) { let q = 0; const o = y * w, at = (x) => Math.min(top, H[o + Math.max(0, Math.min(w - 1, x))]); for (let x = -r; x <= r; x++) q += at(x); for (let x = 0; x < w; x++) { A[o + x] = q / n; q += at(x + r + 1) - at(x - r); } }
  for (let x = 0; x < w; x++) { let q = 0; const at = (y) => A[Math.max(0, Math.min(h - 1, y)) * w + x]; for (let y = -r; y <= r; y++) q += at(y); for (let y = 0; y < h; y++) { B[y * w + x] = q / n; q += at(y + r + 1) - at(y - r); } }
  return B;
}
function depth(s) {
  const { w, h } = s, R = s.ref, { H, w: rw, h: rh } = R, n = w * h, K = new Float32Array(n), A = new Float32Array(n).fill(1), M = new Float32Array(n).fill(1), wide = R.wide ||= blurred(H, rw, rh, 11, 30), q = LOOK;
  const D = (i) => s.z[i] + s.gy[i];                 // nearness to the eye along its own line of sight
  for (let i = 0; i < n; i++) {
    if (!s.a[i]) continue; const x = i % w, y = (i / w) | 0, m = s.n[i], z = s.z[i], gx = x + s.x0 - R.x0, gy = s.gy[i] - R.y0, j = i * 3, V = s.v, inR = gx >= 0 && gy >= 0 && gx < rw && gy < rh, g = gy * rw + gx;
    // the key, and what stands in its way
    const nx = m === FREE ? V[j] : NX[m], ny = m === FREE ? V[j + 1] : NY[m], nz = m === FREE ? V[j + 2] : NZ[m], f = Math.max(0, nx * KX + ny * KY + nz * KZ) / KZ; let cast = 0;
    for (let k = 1; k < 64; k++) { const e = k * 1.05, X = Math.floor(gx + 0.5 + KX * e), Y = Math.floor(gy + 0.5 + KY * e), rise = z + KZ * e; if (rise > 48 || X < 0 || Y < 0 || X >= rw || Y >= rh) break; const o = H[Y * rw + X]; if (o > rise + 0.7 && (k > 1 || o > z + 2)) { cast = 1; break; } }
    K[i] = cast ? 0 : f; let a = 1 + q.fill * Math.max(0, ny), k = cast && (m === UP || f > 0.2) ? q.cast : 1;
    if (inR) { const o = Math.max(0, wide[g] - Math.max(z, H[g] < 0 ? H[g] : 0)); a /= 1 + o * q.wide; k /= 1 + o * q.wide * 0.35; }
    if (z < 0) k *= Math.max(0.35, 1 + z * q.sink);
    if (m === UP) {
      k *= z > 8 ? q.raised : z > 0 ? q.floor * 1.1 : z >= -4 ? q.floor : 1; let c = 0;
      for (const [dx, dy, e] of NEAR) { const X = gx + dx, Y = gy + dy; if (X < 0 || Y < 0 || X >= rw || Y >= rh) continue; const d = H[Y * rw + X] - z; if (d > 0) c += e * Math.min(1, d / 5); }
      if (c) { c = Math.min(1, c / 3.2); a *= 1 - c * q.tight; k *= 1 - c * q.tight * 0.55; }
    } else if (m === S || m === SE || m === SW) { const up = Math.min(1, Math.max(0, z) / 11); k *= q.front * (z >= 0 ? q.foot + (1 - q.foot) * up : 1); }
    // edges. a step of the depth between neighbours that no plane explains is one thing in front of another
    const d = D(i), nb = (dx, dy) => { const X = x + dx, Y = y + dy; return X < 0 || Y < 0 || X >= w || Y >= h ? -2 : s.a[Y * w + X] ? Y * w + X : -1; }, l = nb(-1, 0), r = nb(1, 0), u = nb(0, -1), v = nb(0, 1); let line = 1, lit = 1;
    for (const o of [l, r, u, v]) if (o >= 0 && D(o) - d > 3.5) line = q.line;
    if (line === 1 && z > 0) {
      const far = (o) => o === -1 || (o >= 0 && d - D(o) > 3.5);
      if (far(r) && z > 3) a *= q.back;                                                             // light off the deck along its shaded side
      if (far(u) || (far(l) && m !== S && m !== SE)) lit = q.lit;                                   // its own upper-left edge
      else if (v >= 0 && m === UP && (s.n[v] === S || s.n[v] === SW || s.n[v] === SE) && s.z[v] >= z - 1) lit = q.corner;   // a top turning into a front
    }
    if (line === 1 && z === 0 && m === UP && u >= 0 && s.n[u] !== UP && s.z[u] > 0 && s.z[u] < 3) line = q.crease;           // a front meeting the deck
    M[i] = Math.max(0.2, k) * line * lit; A[i] = Math.max(0.3, a);
  }
  return { K, A, M };
}
const NEAR = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [2, 0, .8], [-2, 0, .8], [0, 2, .8], [0, -2, .8], [2, 2, .5], [-2, 2, .5], [2, -2, .5], [-2, -2, .5], [3, 0, .5], [-3, 0, .5], [0, 3, .5], [0, -3, .5]];

/**
 * lights: { x, y, z, r, c:[r,g,b], i, x2?, y2? (a strip), aim?, half? (a wedge, radians), mask?(x,y), shadow?=true, spec?=1, on?=3 circuit }
 * opts:   { ambient:[r,g,b], key:[r,g,b], circuit: 1|2, add: true → black where unlit and no ambient or glow (an animated light
 *           layer), flat: true → no depth work (a picture that hangs in space), line: true → a dark line round the whole shape }
 */
export function bake(s, lights, opts = {}) {
  const { w, h } = s, { H, w: rw, h: rh, x0: rx0, y0: ry0 } = s.ref, n = w * h, L = new Float32Array(n * 3), P = new Float32Array(n * 3), amb = opts.ambient || [0, 0, 0], key = opts.key || [0, 0, 0], ONE = LOOK;
  const deep = opts.flat ? null : (s.deep ||= depth(s)), out = new Uint8ClampedArray(n * 4);
  for (let i = 0, j = 0; i < n; i++, j += 3) { if (!s.a[i]) continue; const k = deep ? deep.A[i] * ONE.amb : 1, q = deep ? deep.K[i] * ONE.key : 0; for (let e = 0; e < 3; e++) L[j + e] = amb[e] * k + key[e] * q; }
  for (const l of lights) {
    if (l.on && opts.circuit && !(l.on & opts.circuit)) continue;
    const r = l.r, z = l.z ?? 20, x2 = l.x2 ?? l.x, y2 = l.y2 ?? l.y, sx = x2 - l.x, sy = y2 - l.y, sl = sx * sx + sy * sy, I = (l.i ?? 1) * (deep ? ONE.lamp : 1), c = [l.c[0] / 255 * I, l.c[1] / 255 * I, l.c[2] / 255 * I];
    const X0 = Math.max(0, Math.floor(Math.min(l.x, x2) - r - s.x0)), X1 = Math.min(w - 1, Math.ceil(Math.max(l.x, x2) + r - s.x0));
    const Y0 = Math.max(0, Math.floor(Math.min(l.y, y2) - r - 40 - s.y0)), Y1 = Math.min(h - 1, Math.ceil(Math.max(l.y, y2) + r - s.y0));
    const shadow = l.shadow !== false, spec = l.spec ?? 1;
    for (let v = Y0; v <= Y1; v++) for (let u = X0; u <= X1; u++) {
      const i = v * w + u; if (!s.a[i]) continue;
      const px = u + s.x0 + 0.5, py = s.gy[i] + 0.5, pz = s.z[i];
      // the nearest point of a strip lights a texel; a lamp is a strip of length 0
      const t = sl ? Math.max(0, Math.min(1, ((px - l.x) * sx + (py - l.y) * sy) / sl)) : 0, qx = l.x + sx * t, qy = l.y + sy * t;
      const dx = qx - px, dy = qy - py, dz = z - pz, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      let k = 0;
      if (d < r) {
        const m = s.n[i], j = i * 3, V = s.v, f = (m === FREE ? dx * V[j] + dy * V[j + 1] + dz * V[j + 2] : dx * NX[m] + dy * NY[m] + dz * NZ[m]) / (d || 1);
        if (f > -0.12) { const q = 1 - (d / r) * (d / r); k = q * q * (f + 0.12) / 1.12; }
      }
      const g = s.gl[i];
      let sp = 0;
      if (g && spec) {   // polished deck: the lamp's image, a streak drawn toward the viewer
        const ry = py - (qy + z * 0.9), rx = dx, a = ry > 0 ? 26 : 9; sp = Math.exp(-(rx * rx) / 26 - (ry * ry) / (2 * a * a)) * (g / 255) * spec;
        if (sp < 0.01) sp = 0;
      }
      if (k <= 0 && !sp) continue;
      if (l.half) { let q = Math.atan2(-dy, -dx) - l.aim; q = Math.abs(Math.atan2(Math.sin(q), Math.cos(q))); const e = q < l.half * 0.72 ? 1 : q > l.half ? 0 : 1 - (q - l.half * 0.72) / (l.half * 0.28); k *= e; sp *= e; }
      if (l.mask) { const e = l.mask(px, py, pz); k *= e; sp *= e; }
      if (k <= 0.004 && !sp) continue;
      if (shadow) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy)), st = Math.max(1, Math.floor(dist)); let hit = 0;
        for (let q = 1; q < st; q++) {
          const e = q / st, gx = Math.floor(px + dx * e) - rx0, gyy = Math.floor(py + dy * e) - ry0;
          if (gx < 0 || gyy < 0 || gx >= rw || gyy >= rh) break;
          const rise = pz + dz * e; if (rise > 46) break;
          if (H[gyy * rw + gx] > rise + 0.6 && (q > 1 || H[gyy * rw + gx] > pz + 2)) { hit = 1; break; }
        }
        if (hit) { k *= 0.06; sp = 0; }
      }
      const j = i * 3; L[j] += c[0] * k; L[j + 1] += c[1] * k; L[j + 2] += c[2] * k;
      if (sp) { P[j] += c[0] * sp; P[j + 1] += c[1] * sp; P[j + 2] += c[2] * sp; }
    }
  }
  const STEPS = opts.steps ?? 22, dith = opts.dither ?? 0.26, circuit = opts.circuit ?? 1;
  for (let i = 0, j = 0, o = 0; i < n; i++, j += 3, o += 4) {
    if (!s.a[i]) continue;
    const e = deep ? deep.M[i] : 1; let r = s.c[j] * L[j] * e + P[j] * 90, g = s.c[j + 1] * L[j + 1] * e + P[j + 1] * 90, b = s.c[j + 2] * L[j + 2] * e + P[j + 2] * 90;
    // light, then steps: bright light rolls off instead of clipping
    const m = Math.max(r, g, b, 0.001), lim = m > 150 ? 150 + (m - 150) * 0.45 : m, x = i % w, y = (i / w) | 0;
    let q = Math.sqrt(lim / 255) * STEPS; q = Math.floor(q + 0.5 + BAYER[(y & 3) * 4 + (x & 3)] * (s.z[i] ? dith : dith * 0.6)); const k = (q / STEPS) * (q / STEPS) * 255 / m;
    r *= k; g *= k; b *= k;
    const eg = s.eg[i];
    if (eg && !opts.add && (eg > 3 ? false : eg & circuit)) { r = Math.max(r, s.e[j]); g = Math.max(g, s.e[j + 1]); b = Math.max(b, s.e[j + 2]); }
    out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = 255;
  }
  // the line round a thing that stands on its own: its own colour, nearly black, on the empty texels beside it
  if (opts.line && !opts.add) for (let i = 0; i < n; i++) { if (s.a[i]) continue; const x = i % w; let r = 0, g = 0, b = 0, c = 0; for (const o of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (o >= 0 && o < n && s.a[o]) { r += s.c[o * 3]; g += s.c[o * 3 + 1]; b += s.c[o * 3 + 2]; c++; } if (!c) continue; const k = LOOK.out / c; out[i * 4] = r * k; out[i * 4 + 1] = g * k; out[i * 4 + 2] = b * k * 1.15; out[i * 4 + 3] = 255; }
  return out;
}
