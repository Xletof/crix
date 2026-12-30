// WHAT LIES BEYOND THE ROOM. Far pictures scroll slower than the floor, which is what makes them far. RGBA, one texel a pixel.
import { hash, noise } from './raster.js';
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const set = (p, w, x, y, c, k = 1) => { const i = (y * w + x) * 4; p[i] = c[0] * k; p[i + 1] = c[1] * k; p[i + 2] = c[2] * k; p[i + 3] = 255; };
const step = (v, n, x, y) => Math.max(0, Math.floor(v * n + 0.5 + B4[(y & 3) * 4 + (x & 3)] * 0.7) / n);

/** Open space: stars in three sizes, a dust lane, and a ringless giant whose limb rises over the bay mouth. */
export function space(w, h, o = {}) {
  const p = new Uint8ClampedArray(w * h * 4), { px = w * 0.68, py = h * 1.12, pr = h * 0.52, sun = [-0.62, -0.55, 0.56], land = [[34, 44, 66], [86, 84, 100], [150, 118, 104], [214, 170, 132]] } = o;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = noise(x * 0.021, y * 0.021, 4) * 0.6 + noise(x * 0.06, y * 0.06, 5) * 0.4, band = Math.max(0, 1 - Math.abs((y - h * 0.4 + (x - w / 2) * 0.35) / (h * 0.3))), q = step(Math.max(0, d - 0.42) * band * 1.5, 7, x, y);
    set(p, w, x, y, [7 + 34 * q, 10 + 30 * q, 20 + 58 * q]);
    const r = hash(x, y, 77); if (r > 0.9965) { const m = hash(y, x, 5), c = m > 0.8 ? [255, 214, 170] : m > 0.5 ? [170, 206, 255] : [214, 222, 236]; set(p, w, x, y, c, r > 0.9994 ? 1 : r > 0.998 ? 0.62 : 0.34); if (r > 0.9996 && x > 0 && y > 0) { set(p, w, x - 1, y, c, 0.35); set(p, w, x, y - 1, c, 0.35); } }
  }
  if (o.planet !== false) for (let y = Math.max(0, Math.floor(py - pr - 6)); y < h; y++) for (let x = 0; x < w; x++) {
    const a = (x - px) / pr, b = (y - py) / pr, q = a * a + b * b;
    if (q > 1) { const g = 1 - (Math.sqrt(q) - 1) * pr / 7; if (g > 0) { const lit = Math.max(0, a * sun[0] + b * sun[1] + 0.35), i = (y * w + x) * 4, k = step(g * g * lit, 6, x, y); p[i] += 60 * k; p[i + 1] += 120 * k; p[i + 2] += 190 * k; } continue; }
    const c = Math.sqrt(1 - q), lit = Math.max(0, a * sun[0] + b * sun[1] + c * sun[2]), lat = b * 3.4 + a * 0.7, t = noise(lat * 7 + noise(a * 5, b * 9, 3) * 1.4, a * 2.2, 9) * 0.7 + noise(a * 18, lat * 16, 8) * 0.3;
    const f = Math.min(2.99, t * 3.2), i0 = Math.floor(f), u = Math.round((f - i0) * 3) / 3, A = land[i0], Bc = land[i0 + 1], k = 0.05 + 0.95 * step(Math.pow(lit, 0.8), 9, x, y), rim = Math.pow(1 - c, 3) * Math.max(0, lit + 0.12);
    set(p, w, x, y, [(A[0] + (Bc[0] - A[0]) * u) * k + 40 * rim, (A[1] + (Bc[1] - A[1]) * u) * k + 90 * rim, (A[2] + (Bc[2] - A[2]) * u) * k + 150 * rim]);
  }
  return p;
}

/** A capital ship seen from its flank, bow to the left. */
export function destroyer(w = 96, h = 34) {
  const p = new Uint8ClampedArray(w * h * 4), hull = [118, 128, 148], m = Math.round(h * 0.64), put = (x, y, c, k) => { if (x >= 0 && y >= 0 && x < w && y < h) set(p, w, x, y, c, k); };
  for (let x = 0; x < w - 3; x++) { const t = x / w, up = Math.round(t * h * 0.26), dn = Math.round(t * h * 0.2);
    for (let y = -up; y <= dn; y++) put(x, m + y, hull, y === -up ? 0.95 : y < -1 ? 0.62 + ((x >> 3) + (y >> 1)) % 3 * 0.05 : y < 1 ? 0.16 : y === dn ? 0.18 : 0.34);
    if (x > w * 0.44) for (let y = 1; y <= 3; y++) put(x, m - up - y, hull, y === 3 ? 0.9 : 0.5); if (x > w * 0.6 && x < w - 8) for (let y = 4; y <= 6; y++) put(x, m - up - y, hull, y === 6 ? 0.92 : 0.48); }
  const bx = Math.round(w * 0.78), by = m - Math.round(0.78 * h * 0.26) - 7; for (let y = 1; y < 5; y++) for (let x = 0; x < 5; x++) put(bx + x, by - y, hull, x ? 0.42 : 0.75); for (let x = -4; x < 10; x++) for (let y = 5; y < 8; y++) put(bx + x, by - y, hull, y === 7 ? 1 : y === 6 ? 0.55 : 0.4); for (const x of [-3, 7]) { put(bx + x, by - 8, hull, 0.9); put(bx + x + 1, by - 8, hull, 0.9); put(bx + x, by - 9, hull, 0.7); }
  for (let x = 14; x < w - 6; x++) { const up = Math.round(x / w * h * 0.26); if (hash(x, 1, 9) > 0.72) put(x, m, [255, 222, 160], 0.7); if (hash(x, 2, 9) > 0.84 && up > 3) put(x, m - up + 2, [255, 222, 160], 0.55); if (hash(x, 3, 9) > 0.86 && x > w * 0.46) put(x, m - up - 2, [200, 224, 255], 0.6); }
  for (const y of [-3, 0, 3]) for (let x = 0; x < 3; x++) put(w - 3 + x, m + y, [140, 206, 255], 1 - x * 0.3);
  return { w, h, px: p };
}

const oct = (x, y) => Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * 0.7071);
/** Straight down the reactor shaft: eight-sided galleries falling away to the fire at the bottom. */
export function shaft(w, h, o = {}) {
  const p = new Uint8ClampedArray(w * h * 4), { cx = w / 2, cy = h / 2, hot = [255, 146, 44], core = [255, 236, 190], steel = [40, 54, 66], r0 = 230 } = o;   // near galleries stay dark: they are seen through the grating, behind the fight
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x - cx, Y = y - cy, r = Math.max(1, oct(X, Y)), d = Math.log2(r0 / r) * 2.1, ring = Math.floor(d), f = d - ring, ang = Math.atan2(Y, X), glow = Math.min(1, Math.pow(Math.max(0, 1 - r / 175), 1.7));
    const seg = Math.floor((ang + Math.PI) / (Math.PI / 4) * 6 + ring * 3), rib = Math.abs(((ang + Math.PI) / (Math.PI / 4) * 6) % 1 - 0.5) > 0.44;
    if (r < 26) { const q = step(1 - r / 30 + (noise(x * 0.16, y * 0.16, 3) - 0.5) * 0.5, 6, x, y); set(p, w, x, y, [hot[0] * 0.8 + (core[0] - hot[0] * 0.8) * q, hot[1] * 0.8 + (core[1] - hot[1] * 0.8) * q, hot[2] * 0.8 + (core[2] - hot[2] * 0.8) * q]); continue; }
    let k = f < 0.1 ? 1.5 : f < 0.2 ? 0.35 : rib ? 0.55 : 0.8 + 0.25 * hash(seg, ring, 3); const sf = (((ang + Math.PI) / (Math.PI / 4) * 6 + ring * 3) % 1 + 1) % 1, lampHere = Math.abs(f - 0.5) * r < 1.6 && Math.abs(sf - 0.5) * r < 4 && hash(seg, ring, 11) > 0.6, g = step(glow, 9, x, y);
    k *= 0.62 - 0.2 * Math.min(1, r / 170); set(p, w, x, y, [steel[0] * k + hot[0] * g * (f < 0.1 ? 1 : 0.62), steel[1] * k + hot[1] * g * (f < 0.1 ? 0.95 : 0.55), steel[2] * k + hot[2] * g * 0.5]); if (lampHere) set(p, w, x, y, [255, 214, 150], 0.8);
  }
  // service bridges across the shaft, at two depths
  for (const [a, b, wd, k] of [[0.35, 58, 5, 0.9], [-0.9, 96, 7, 0.7], [1.45, 132, 9, 0.55]]) { const c = Math.cos(a), sn = Math.sin(a); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x - cx, Y = y - cy, q = X * -sn + Y * c - (b - 80), t = X * c + Y * sn; if (Math.abs(q) > wd / 2) continue; const e = Math.abs(q) > wd / 2 - 1; set(p, w, x, y, e ? [70, 84, 96] : (Math.floor(t + 900) % 5 === 0 ? [14, 18, 24] : [34, 44, 54]), k); if (e && Math.floor(t + 900) % 22 === 0) set(p, w, x, y, [255, 206, 130], 0.9); } }
  return p;
}

/** The station's own skin far below, by starlight: blocks, canyons, a scatter of windows. */
export function surface(w, h, o = {}) {
  const p = new Uint8ClampedArray(w * h * 4), { base = [44, 50, 64], win = [255, 224, 170], seed = 3 } = o;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const lvl = (sx, sy, s) => hash(Math.floor(x / sx + Math.floor(y / sy) * 0.37), Math.floor(y / sy), s + seed), A = lvl(38, 26, 1), Bk = lvl(13, 9, 2), C = lvl(5, 4, 3), H = A * 0.55 + Bk * 0.3 + C * 0.15;
    const nx = hash(Math.floor((x + 2) / 13 + Math.floor((y + 2) / 9) * 0.37), Math.floor((y + 2) / 9), 2 + seed); let k = 0.34 + H * 0.7; if (Bk > nx + 0.25) k *= 0.5; else if (Bk < nx - 0.25) k *= 1.3;
    const canyon = Math.abs(x - w * 0.62 - (y - h / 2) * 0.12) < 9 || Math.abs(y - h * 0.38) < 5; if (canyon) k *= 0.3;
    set(p, w, x, y, base, step(k, 12, x, y) * 0.9); if (hash(x, y, 41 + seed) > (canyon ? 0.955 : 0.985) && C > 0.35) set(p, w, x, y, hash(y, x, 2) > 0.75 ? [170, 214, 255] : win, 0.35 + 0.5 * hash(x, y, 5));
  }
  return p;
}
