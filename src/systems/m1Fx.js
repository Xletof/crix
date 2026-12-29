// M1 — THE PIXEL EFFECTS ENGINE (`&motion=m1`).
//
// One particle system, one ring, one blade arc, one light pool and one blast, all drawn in whole 4 px cells: the grain
// every body and floor in this game is painted at. The shipped effects are smooth vector shapes and 3 px squares that
// fade by alpha; these are quantised colour ramps that cool, thin out and leave marks.
//
// RULES IT KEEPS
//   • No `Math.random`. Every draw is from a private generator, so the fight's stream is untouched (m1Motion.js).
//   • No gameplay read or write. Positions in, pixels out.
//   • Nothing is allocated per frame except inside the fixed-size particle list; the drawing is three Graphics
//     (floor, air, light) cleared and refilled, and a small pool of Images for blasts.
//   • Game time: the caller passes a delta already scaled by the scene clock, so hitstop and slow motion hold these
//     effects with everything else.
import Phaser from 'phaser';
import { prng } from './m1Pixels.js';
import { isLowQuality } from './FX.js';
import { RAMP, BLAST } from './m1FxPaint.js';

export const CELL = 4;
const MAX_PARTS = 460;
const DEPTH_FLOOR = 8.6, DEPTH_AIR = 1960, DEPTH_LIGHT = 5;     // over the painted floor, under the dead (9) and every warning (10-13); actors sort by y (60+)
const int = (h) => parseInt(h.slice(1), 16);
export const RAMPS = Object.fromEntries(Object.entries(RAMP).map(([k, v]) => [k, v.map(int)]));
RAMPS.jet = [0xffffff, 0xd9fbff, 0x7fe8ff, 0x2f9fe0, 0x1b5fa8];
RAMPS.char = [0x3c3432, 0x2c2726, 0x1d1a1a];
const snap = (v) => Math.floor(v / CELL) * CELL;
const TAU = Math.PI * 2;
const SKID_MS = 300, SKID = [0xffffff, 0xd9fbff, 0x7fe8ff, 0x3fa4dc, 0x2a6ea6, 0x27506f, 0x2a3c4c];
// frame times of a blast, ms: the flash and the ball are quick, the smoke hangs
const BLAST_MS = [26, 30, 36, 44, 50, 56, 62, 70, 80, 84, 84, 80];

export class M1Fx {
  constructor(scene) {
    this.scene = scene;
    this.rnd = prng(0x4d31);
    this.parts = []; this.rings = []; this.arcs = []; this.lights = []; this.blasts = []; this.pool = []; this.stains = []; this.marks = []; this.flames = []; this.skids = []; this.dots = [];
    this.stainT = 0;
    this.stats = { parts: 0, peak: 0, dropped: 0, blasts: 0, rings: 0, arcs: 0, stains: 0, bakes: 0 };
    this.floor = scene.add.graphics().setDepth(DEPTH_FLOOR).setName('m1-floor');
    this.air = scene.add.graphics().setDepth(DEPTH_AIR).setName('m1-air');
    this.light = scene.add.graphics().setDepth(DEPTH_LIGHT).setBlendMode(Phaser.BlendModes.ADD).setName('m1-light');
  }
  destroy() { for (const o of [this.floor, this.air, this.light, ...this.pool]) o?.destroy(); this.parts.length = this.rings.length = this.arcs.length = this.lights.length = this.blasts.length = this.pool.length = 0; }
  r(a, b) { return a + (b - a) * this.rnd(); }

  // ── particles ────────────────────────────────────────────────────────────
  // x, y on the ground; z is height. `ramp` is walked over `life`; `size`→`end` in cells.
  emit(o) {
    if (this.low && !o.stain && !o.keep && ((this.skip = !this.skip))) return;                  // LOW quality: every other one
    if (this.parts.length >= MAX_PARTS) { this.parts.shift(); this.stats.dropped++; }
    this.parts.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, life: 300, age: 0, ramp: RAMPS.spark, size: 1, end: 1, floor: false, bounce: 0, stain: 0, delay: 0, ...o });
    this.stats.parts++;
    if (this.parts.length > this.stats.peak) this.stats.peak = this.parts.length;
  }
  sparks(x, y, ang, spread, n, speed = 260, ramp = RAMPS.spark, z = 10) {
    for (let i = 0; i < n; i++) {
      const a = ang + this.r(-spread, spread), v = speed * this.r(0.35, 1);
      this.emit({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, vz: this.r(20, 130), g: 420, drag: 2.2, life: this.r(150, 340), ramp, bounce: 0.3, size: this.rnd() < 0.25 ? 2 : 1, end: 1 });
    }
  }
  dust(x, y, n, speed = 90, ang = null, spread = Math.PI, big = 3) {
    for (let i = 0; i < n; i++) {
      const a = ang == null ? (i / n) * TAU + this.r(-0.3, 0.3) : ang + this.r(-spread, spread), v = speed * this.r(0.5, 1);
      this.emit({ x: x + this.r(-4, 4), y: y + this.r(-3, 3), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: this.r(8, 34), drag: 4.5, life: this.r(220, 460), ramp: RAMPS.dust, size: this.rnd() < 0.5 ? big : 2, end: 1, floor: true });
    }
  }
  smoke(x, y, n, z = 8, spread = 12, wait = 0) {
    for (let i = 0; i < n; i++) this.emit({ x: x + this.r(-spread, spread), y: y + this.r(-spread, spread) * 0.6, z: z + this.r(0, 10), vx: this.r(-14, 14), vy: this.r(-6, 6), vz: this.r(26, 62), drag: 0.8, life: this.r(420, 900), ramp: RAMPS.smoke, size: this.rnd() < 0.4 ? 3 : 2, end: 1, delay: wait + this.r(0, 120) });
  }
  /** Droplets thrown along `ang`; where one lands it leaves a mark on the floor. */
  blood(x, y, ang, n, ramp = RAMPS.blood, speed = 170, spread = 0.7, o = null) {
    const cs = Math.cos(ang), sn = Math.sin(ang);
    for (let i = 0; i < n; i++) {
      // from the far side of the body and strung out along the shot: a spray that is gone from the body in a moment
      const a = ang + this.r(-spread, spread), v = speed * 2.1 * this.r(0.35, 1), out = this.r(20, 40);
      this.emit({ x: x + cs * out + this.r(-5, 5), y: y + 10 + sn * out * 0.6 + this.r(-4, 4), z: this.r(4, 26), delay: this.r(0, 55), age: this.r(0, 260), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.75, vz: this.r(10, 110), g: 820, drag: 4.4, life: 900, ramp, size: i < 3 ? 2 : 1, end: 1, floor: true, stain: ramp[Math.min(ramp.length - 1, 2 + Math.floor(this.rnd() * 2))], ...o });
    }
  }
  chips(x, y, n, ramp, speed = 210, ang = null, spread = 0.9) {
    for (let i = 0; i < n; i++) {
      const a = ang == null ? this.r(0, TAU) : ang + this.r(-spread, spread), v = speed * this.r(0.3, 1);
      this.emit({ x, y, z: this.r(8, 26), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: this.r(70, 210), g: 560, drag: 0.7, life: this.r(480, 900), ramp, bounce: 0.42, size: this.rnd() < 0.35 ? 2 : 1, end: 1 });
    }
  }

  // ── shapes ───────────────────────────────────────────────────────────────
  /** A ring travelling out over the floor; it breaks into dashes as it goes. */
  ring(x, y, o = {}) { this.rings.push({ x, y, r0: 8, r1: 60, ms: 240, w: 2, ramp: RAMPS.cyan, squash: 1, age: -(o.delay || 0), seed: Math.floor(this.rnd() * 1e6), ...o }); this.stats.rings++; }
  /** The blade's path: a tapered crescent that sweeps, then is eaten from its tail. */
  arc(x, y, ang, o = {}) { this.arcs.push({ x, y, ang, radius: 92, dir: 1, span: Math.PI * 0.95, thick: 4.4, sweep: 90, fade: 140, age: 0, ramp: RAMPS.cyan, depth: y + 40, ...o }); this.stats.arcs++; }
  /** A stepped pool of light on the floor, two steps of brightness, gone in `ms`. */
  glow(x, y, r, color, ms = 160, a = 0.16) { this.lights.push({ x, y, r, color, ms, a, age: 0 }); }

  /** One cell of `s` px, for this frame only. */
  dot(x, y, s, c) { this.dots.push(x, y, s, c); }
  /** One tick of a line being cut into the deck: hot, then cooling behind him, then dashes. `w` in cells. */
  skid(x0, y0, x1, y1, w = 1) { if (this.skids.length < 80) this.skids.push([x0, y0, x1, y1, w, 0]); }
  _skids(g, dt) {
    let k = 0;
    for (const q of this.skids) {
      q[5] += dt;
      const t = q[5] / SKID_MS;
      if (t >= 1) continue;
      this.skids[k++] = q;
      const [x0, y0, x1, y1] = q, n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / CELL)), w = t < 0.3 ? q[4] : 1;
      g.fillStyle(SKID[Math.min(SKID.length - 1, Math.floor(t * SKID.length))], 1);
      for (let i = 0; i < n; i++) {
        const X = snap(x0 + ((x1 - x0) * i) / n), Y = snap(y0 + ((y1 - y0) * i) / n);
        if (t > 0.55 && ((X / CELL) * 3 + (Y / CELL) * 5) % 7 < (t - 0.45) * 12) continue;
        g.fillRect(X, Y, CELL, CELL * w);
      }
    }
    this.skids.length = k;
  }
  /** Where a boot dug in: two short dark scores, left in the deck. */
  scuff(x, y, a, len) {
    this._bake((g) => {
      const c = Math.cos(a), s = Math.sin(a);
      for (const o of [-1.5, 1.5]) for (let i = 0; i < len; i++) { if (i > len * 0.6 && i & 1) continue; g.fillStyle(0x0b0c10, 0.55 - 0.4 * (i / len)); g.fillRect(snap(x - (c * i + s * o) * CELL), snap(y - (s * i - c * o) * CELL), CELL, CELL); }
    });
  }

  /** One frame of a burning nozzle: white at the mouth, cooling to a ragged tip, `len` px along `ang`. */
  flame(x, y, ang, len, w = 3) { this.flames.push([x, y, ang, len, w]); }
  _flames(g) {
    for (const [x, y, ang, len, w] of this.flames) {
      const c = Math.cos(ang), s = Math.sin(ang), L = len / CELL, B = Math.ceil(L + w), X = Math.floor(x / CELL), Y = Math.floor(y / CELL), f = this.r(-0.8, 0.8), tip = L * this.r(0.8, 1.05);
      for (let j = -B; j <= B; j++) for (let i = -B; i <= B; i++) {
        const u = (i * c + j * s) / tip, v = Math.abs(-i * s + j * c + f * u);
        if (u < -0.06 || u > 1) continue;
        const h = w * (1 - u) * (0.62 + 0.5 * Math.sin(Math.min(1, u * 3) * 1.57)) * 0.8 + 0.3;
        if (v > h) continue;
        const k = u * 0.8 + (v / h) * 0.45;
        g.fillStyle(k < 0.38 ? 0xffffff : k < 0.58 ? 0xbdf6ff : k < 0.82 ? 0x59c8ff : 0x2f86d8, 1);
        g.fillRect((X + i) * CELL, (Y + j) * CELL, CELL, CELL);
      }
    }
    this.flames.length = 0;
  }

  /** A painted blast ('S' | 'M' | 'L') with its light, ring, embers and debris. */
  blast(x, y, k, o = {}) {
    const key = `m1-blast-${k}`;
    if (!this.scene.textures.exists(key)) return;
    let img = this.pool.find((i) => !i.visible);
    if (!img) { img = this.scene.add.image(0, 0, key); this.pool.push(img); }
    const v = Math.floor(this.rnd() * 2), R = BLAST[k].r * CELL;
    img.setTexture(key, v * BLAST.frames).setPosition(snap(x), snap(y - 6)).setFlipX(this.rnd() < 0.5).setDepth(y + 24).setAlpha(1).setVisible(true);
    this.blasts.push({ img, v, f: 0, t: 0, x, y, k });
    this.stats.blasts++;
    this.glow(x, y, R * 2.1, 0xffa040, 260, 0.2);
    this.ring(x, y + 6, { r0: R * 0.6, r1: R * 2.1, ms: 260, w: k === 'S' ? 1 : 2, ramp: [0xfff2c8, 0xffc060, 0xb86a30, 0x5e4a3e], squash: 0.86, delay: 34 });
    const n = { S: 1, M: 2, L: 3 }[k];
    this.chips(x, y, 6 * n, [0xffd070, 0xe07828, 0x6a4a3a, 0x3a3432], 150 + 60 * n);
    this.sparks(x, y, 0, Math.PI, 6 * n, 240 + 60 * n);
    this.smoke(x, y, 2 * n, 20, R * 0.5, 300);
    this.dust(x, y + 8, 5 * n, 110 + 40 * n);
    if (o.scorch !== false) this.scorch(x, y + 6, R * 0.62);
  }

  // ── marks on the floor (baked into the room's own decal texture) ─────────
  // Queued, and drawn together at most eight times a second: each draw into the room-sized decal texture is a render
  // pass of its own, the dearest thing here for a phone's GPU, and one body blown apart asks for half a dozen.
  _bake(paint) { this.marks.push(paint); this.stats.stains++; }
  _bakeMarks() {
    const s = this.scene, list = this.marks; this.marks = [];
    if (!s.decalRT) return;
    const g = s.add.graphics();
    for (const paint of list) paint(g);
    s._bakeDecal(g);
    this.stats.bakes++;
  }
  /** The room changed under it: marks still waiting belong to the old floor. */
  forget() {
    this.marks.length = this.stains.length = this.skids.length = this.parts.length = this.rings.length = this.arcs.length = this.lights.length = this.flames.length = 0;
    for (const b of this.blasts) b.img.setVisible(false);
    this.blasts.length = 0;
  }
  scorch(x, y, r) {
    this._bake((g) => {
      const R = Math.round(r / CELL), X = snap(x), Y = snap(y);
      for (const [f, col, a] of [[1, 0x15110f, 0.42], [0.62, 0x0c0a09, 0.5]]) {
        g.fillStyle(col, a);
        for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
          const d = Math.hypot(i, j * 1.25) / (R * f);
          if (d < 1 && this.rnd() > (d - 0.55) * 2.1) g.fillRect(X + i * CELL, Y + j * CELL, CELL, CELL);
        }
      }
    });
  }
  /** A pool under a body: an irregular blob of cells, darker at the rim. */
  puddle(x, y, r, ramp = RAMPS.blood) {
    if (ramp === RAMPS.blood) ramp = RAMPS.pool;                                 // what has soaked in is not the red of danger
    this._bake((g) => {
      const R = Math.round(r / CELL), X = snap(x), Y = snap(y), p = this.r(0, TAU), q = this.r(0, TAU);
      for (let j = -R; j <= R; j++) for (let i = -R - 1; i <= R + 1; i++) {
        const a = Math.atan2(j, i), lim = R * (0.72 + 0.2 * Math.sin(a * 3 + p) + 0.12 * Math.sin(a * 5 + q)), d = Math.hypot(i * 0.86, j * 1.35);
        if (d > lim) continue;
        g.fillStyle(ramp[d > lim - 1.3 ? 2 : d > lim * 0.45 ? 1 : 0], 0.82); g.fillRect(X + i * CELL, Y + j * CELL, CELL, CELL);
      }
    });
  }

  // ── the frame ────────────────────────────────────────────────────────────
  update(dt) {
    const F = this.floor, A = this.air, L = this.light;
    this.low = isLowQuality();
    F.clear(); A.clear(); L.clear();
    this._lights(L, dt);
    this._skids(F, dt);
    this._rings(F, dt);
    this._arcs(A, dt);
    this._parts(F, A, dt);
    this._flames(A);
    for (let i = 0; i < this.dots.length; i += 4) { A.fillStyle(this.dots[i + 3], 1); A.fillRect(this.dots[i], this.dots[i + 1], this.dots[i + 2], this.dots[i + 2]); }
    this.dots.length = 0;
    this._blasts(dt);
    this.stainT += dt;
    if (this.stainT < 125 || !(this.stains.length || this.marks.length)) return;
    this.stainT = 0;
    if (this.stains.length) {
      const list = this.stains; this.stains = [];
      this._bake((g) => { for (const [x, y, s, c] of list) { g.fillStyle(c, 0.8); const h = (x * 7 + y * 13) / CELL; if (h & 1) g.fillRect(x, y, CELL, s * CELL); else g.fillRect(x, y, s * CELL, CELL); if (s > 1 && h & 2) g.fillRect(x + (h & 4 ? CELL : 0), y + CELL, CELL, CELL); } });
    }
    this._bakeMarks();
  }
  _parts(F, A, dt) {
    const s = dt / 1000, list = this.parts;
    let w = 0, cF = -1, cA = -1;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.delay > 0) { p.delay -= dt; list[w++] = p; continue; }
      p.age += dt;
      if (p.age >= p.life) continue;
      const k = p.drag ? Math.exp(-p.drag * s) : 1;
      p.vx *= k; p.vy *= k; p.x += p.vx * s; p.y += p.vy * s;
      if (p.vz || p.z || p.g) {
        p.vz -= p.g * s; p.z += p.vz * s;
        if (p.z <= 0 && p.g) {
          p.z = 0;
          if (p.stain) { this.stains.push([snap(p.x), snap(p.y), p.size, p.stain]); continue; }
          if (p.bounce && p.vz < -30) { p.vz *= -p.bounce; p.vx *= 0.55; p.vy *= 0.55; } else { p.vz = 0; p.vx *= 0.8; p.vy *= 0.8; }
        }
      }
      const t = p.age / p.life, c = p.ramp[Math.min(p.ramp.length - 1, Math.floor(t * p.ramp.length))], n = Math.max(1, Math.round(p.size + (p.end - p.size) * t)), o = (n >> 1) * CELL, g = p.floor ? F : A;
      if (p.floor ? cF !== c : cA !== c) { g.fillStyle(c, 1); if (p.floor) cF = c; else cA = c; }                  // one command less per grain
      const X = snap(p.x) - o, Y = snap(p.y - p.z) - o;
      if (n < 3) g.fillRect(X, Y, n * CELL, n * CELL);
      else { g.fillRect(X + CELL, Y, (n - 2) * CELL, n * CELL); g.fillRect(X, Y + CELL, n * CELL, (n - 2) * CELL); }  // a puff, not a box
      list[w++] = p;
    }
    list.length = w;
  }
  _lights(g, dt) {
    let w = 0;
    for (const l of this.lights) {
      l.age += dt;
      const t = l.age / l.ms;
      if (t >= 1) continue;
      const step = t < 0.35 ? 1 : t < 0.7 ? 0.6 : 0.3;                             // three steps, not a fade
      for (const [f, a] of this.low ? [[0.8, 0.8]] : [[1, 0.45], [0.62, 0.7]]) {
        const R = Math.round((l.r * f) / CELL);
        g.fillStyle(l.color, l.a * a * step);
        for (let j = -R; j <= R; j++) { const h = Math.floor(Math.sqrt(R * R - j * j)); if (h > 0) g.fillRect(snap(l.x) - h * CELL, snap(l.y) + j * CELL, 2 * h * CELL, CELL); }
      }
      this.lights[w++] = l;
    }
    this.lights.length = w;
  }
  _rings(g, dt) {
    let w = 0;
    for (const q of this.rings) {
      q.age += dt;
      if (q.age >= q.ms) continue;
      this.rings[w++] = q;
      if (q.age < 0) continue;
      const t = q.age / q.ms, e = 1 - Math.pow(1 - t, 2.4), R = (q.r0 + (q.r1 - q.r0) * e) / CELL, W = Math.max(1, q.w * (1 - t * 0.5)), gap = Math.max(0, (t - 0.45) * 1.7);
      const X = snap(q.x), Y = snap(q.y), Ri = Math.max(0, R - W), H = Math.ceil(R * q.squash);
      g.fillStyle(q.ramp[Math.min(q.ramp.length - 1, Math.floor(t * q.ramp.length))], 1);
      const buckets = Math.max(8, Math.round(R * 0.9));
      for (let j = -H; j <= H; j++) {
        const yy = j / q.squash, xo = Math.sqrt(Math.max(0, R * R - yy * yy)), xi = Math.sqrt(Math.max(0, Ri * Ri - yy * yy));
        for (const sg of [-1, 1]) {
          let run = null;
          const a = Math.floor(xi), b = Math.floor(xo);
          for (let i = a; i <= b + 1; i++) {
            const inside = i <= b && (i > xi - 0.5) && (q.half == null || Math.abs(near(Math.atan2(yy, sg * i) - q.dir)) < q.half) && !(gap && cut(Math.atan2(yy, sg * i), buckets, q.seed) < gap);
            if (inside && run == null) run = i;
            if (!inside && run != null) { const n = i - run; g.fillRect(X + (sg > 0 ? run : -(i - 1)) * CELL, Y + j * CELL, n * CELL, CELL); run = null; }
          }
        }
      }
    }
    this.rings.length = w;
  }
  _arcs(g, dt) {
    let w = 0;
    for (const q of this.arcs) {
      q.age += dt;
      if (q.age >= q.sweep + q.fade) continue;
      this.arcs[w++] = q;
      const t = Math.min(1, q.age / q.sweep), swept = q.span * (1 - Math.pow(1 - t, 2)), ate = Math.max(0, (q.age - q.sweep * 0.75) / (q.fade + q.sweep * 0.25));
      const R = q.radius / CELL, a0 = q.ang - (q.dir * q.span) / 2, B = Math.ceil(R + q.thick + 1), X = snap(q.x), Y = snap(q.y), late = ate * 1.2;
      for (let j = -B; j <= B; j++) {
        let run = null, col = 0;
        for (let i = -B; i <= B + 1; i++) {
          let c = 0;
          const r = Math.hypot(i, j);
          if (i <= B && Math.abs(r - R) < q.thick + 0.5) {
            let d = q.dir * (Math.atan2(j, i) - a0); d = ((d % TAU) + TAU) % TAU;
            const u = d / Math.max(0.05, swept);
            if (u <= 1 && u >= ate) {
              const ht = q.thick * Math.sqrt(u) * (1 - 0.35 * Math.pow(u, 6)) * (1 - ate * 0.55), k = Math.abs(r - R) / Math.max(0.01, ht);
              if (k < 1 && !(u < ate + 0.12 && ((i + j) & 1))) {
                const heat = k * 0.75 + (1 - u) * 0.55 + late * 0.5;
                c = q.ramp[heat < 0.42 ? 0 : heat < 0.66 ? 1 : heat < 0.95 ? 2 : heat < 1.2 ? 3 : 4] + 1;
              }
            }
          }
          if (c !== col) { if (col) { g.fillStyle(col - 1, 1); g.fillRect(X + run * CELL, Y + j * CELL, (i - run) * CELL, CELL); } run = i; col = c; }
        }
      }
    }
    this.arcs.length = w;
  }
  _blasts(dt) {
    let w = 0;
    for (const b of this.blasts) {
      b.t += dt;
      while (b.f < BLAST.frames && b.t >= BLAST_MS[b.f]) { b.t -= BLAST_MS[b.f]; b.f++; }
      if (b.f >= BLAST.frames) { b.img.setVisible(false); continue; }
      b.img.setFrame(b.v * BLAST.frames + b.f);
      this.blasts[w++] = b;
    }
    this.blasts.length = w;
  }
}
const near = (a) => a - TAU * Math.round(a / TAU);
// a stable value per angular bucket, for the ring's gaps
function cut(a, n, seed) { const k = Math.floor(((a + Math.PI) / TAU) * n); let h = Math.imul(k + 1, 2654435761) ^ seed; h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }
