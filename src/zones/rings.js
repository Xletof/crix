// Z1 — THE RINGS UNDER THE FIGHTERS. The shipped ring is a smooth circle round the middle of a body. This one lies on the
// DECK: an oval at his feet, its near side bright and its far side dark behind his legs, cut into the floor by one dark cell.
// Its colour is the one the game gave it; who he is shows in how it is made, and where he is aiming in the arc that is lit:
//
//   a trooper      four plain arcs                     an elite      the same, with a stud in every gap
//   a nemesis      a second ring round the first       a champion    six arcs, two cells deep
//   Vader          two cells deep, with teeth          the hero      one unbroken line, cool, and his Super's gauge round it
import Phaser from 'phaser';
import { mix } from './field.js';
import { look } from './cells.js';
import { PLAYER } from '../config.js';

const C = 4, TAU = Math.PI * 2, AIMS = 16, FLAT = 0.56;
const wrap = (a) => a - TAU * Math.round(a / TAU);
const GEAR = { hero: { n: 0, w: 1 }, foe: { n: 4, w: 1, gap: 0.2 }, elite: { n: 4, w: 1, gap: 0.2, stud: true }, nem: { n: 4, w: 1, gap: 0.16, outer: true, stud: true }, champ: { n: 6, w: 2, gap: 0.12 }, boss: { n: 8, w: 2, gap: 0.05, teeth: true } };

/** One ring as cells: frame 0 is the ring, 1..16 the lit arc for each way he can aim. White, to be tinted. */
export function ringCells(kind, rx) {
  const K = GEAR[kind], ry = Math.max(3, Math.round(rx * FLAT)), out = K.outer ? 3 : K.teeth ? 2 : 1, w = 2 * (rx + out) + 3, h = 2 * (ry + out) + 4, ox = rx + out + 1, oy = ry + out + 1, frames = [];
  const inside = (i, j, a, b) => (i / a) ** 2 + (j / b) ** 2 <= 1, line = (i, j, a, b) => inside(i, j, a, b) && !(inside(i - 1, j, a, b) && inside(i + 1, j, a, b) && inside(i, j - 1, a, b) && inside(i, j + 1, a, b));
  const near = (j) => (j > ry * 0.25 ? 255 : j > -ry * 0.35 ? 205 : 140);
  for (let f = 0; f <= AIMS; f++) {
    const c = new Uint32Array(w * h), put = (i, j, v, a = 255) => { const x = i + ox, y = j + oy; if (x >= 0 && y >= 0 && x < w && y < h) c[y * w + x] = ((a << 24) | (v << 16) | (v << 8) | v) >>> 0; }, aim = ((f - 1) / AIMS) * TAU;
    for (let j = -ry - out; j <= ry + out; j++) for (let i = -rx - out; i <= rx + out; i++) {
      const a = Math.atan2(j / ry, i / rx), on = line(i, j, rx + 0.3, ry + 0.3) || (K.w > 1 && line(i, j, rx - 0.7, ry - 0.7)), seg = K.n ? Math.abs(wrap(a * K.n + Math.PI * (K.n === 4 ? 1 : 0)) / K.n) : 9, cut = K.n && seg < (K.gap * TAU) / K.n / 2 * 1.6;
      if (f) {                                                              // the lit arc, and a point off the middle of it
        const d = Math.abs(wrap(a - aim)); if ((line(i, j, rx + 0.3, ry + 0.3) && d < 0.42) || (line(i, j, rx + 1.3, ry + 1.3) && d < 0.16)) put(i, j, 255);
        continue;
      }
      if (on && !cut) put(i, j, near(j));
      else if (on && K.stud && seg < 0.09) put(i, j, 255);
      else if (K.outer && line(i, j, rx + 2.3, ry + 2.3) && (Math.floor((a / TAU) * 48 + 48) & 1)) put(i, j, Math.round(near(j) * 0.7));
      else if (K.teeth && line(i, j, rx + 1.3, ry + 1.3) && Math.abs(wrap(a * 16) / 16) < 0.07) put(i, j, near(j));
      else if (inside(i, j, rx - 0.7, ry - 0.7) && !inside(i, j, rx - 2.2, ry - 2.2) && ((i + j) & 1)) put(i, j, 200, 90);
    }
    // the cut: one dark cell below every lit one
    if (!f) for (let y = h - 2; y >= 0; y--) for (let x = 0; x < w; x++) if ((c[y * w + x] >>> 24) === 255 && !(c[(y + 1) * w + x] >>> 24)) c[(y + 1) * w + x] = 0x96080606;
    frames.push(c);
  }
  return { w, h, ox, oy, rx, ry, frames };
}

export class Rings {
  constructor(z) { this.z = z; this.scene = z.scene; this.made = new Map(); this.ims = []; this.looks = new WeakMap(); this.stats = { rings: 0, peak: 0 }; }
  end() { for (const o of this.ims) o.destroy(); this.ims.length = 0; }
  _sheet(kind, rx) {
    const id = `${kind}/${rx}`; let m = this.made.get(id); if (m) return m;
    const g = ringCells(kind, rx), key = `z1-ring-${id}`, W = g.w * (AIMS + 1) + ((g.w * (AIMS + 1)) % 2 ? 0 : 1), tx = this.scene.textures;
    if (!tx.exists(key)) {
      const px = new Uint8Array(W * g.h * 4), to = new Uint32Array(px.buffer);
      g.frames.forEach((c, f) => { for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) to[y * W + f * g.w + x] = c[y * g.w + x]; });
      const tex = tx.addUint8Array(key, px, W, g.h); tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
      g.frames.forEach((_, f) => tex.add(`r${f}`, 0, f * g.w, 0, g.w, g.h));
    }
    this.made.set(id, (m = { key, ox: g.ox, oy: g.oy, ry: g.ry }));
    return m;
  }
  _im() { let im = this.ims[this.n]; if (!im) { im = this.scene.add.image(0, 0, '__WHITE').setOrigin(0, 0).setScale(C).setName('z1-ring'); this.ims.push(im); } this.n++; return im.setVisible(true); }
  _look(g) { const b = g.commandBuffer; let q = this.looks.get(g); if (!q || q.n !== b.length || q.c !== b[1]) { q = { n: b.length, c: b[1], ...look(g) }; this.looks.set(g, q); } return q; }
  /** Where he stands: the soles of his boots, as the arenas' shadows have it (src/world/install.js). */
  feet(a) { return a.y + Math.min(60, a.displayHeight * (1 - a.originY)) * (a === this.scene.boss ? 0.92 : 0.84); }

  draw() {
    const s = this.scene; this.n = 0;
    for (const e of [s.boss, ...s.enemies.getChildren()]) {
      const g = e?.active && e.threatRing; if (!g?.active || !g.visible) continue;
      this.z.hide(g); if (!e.visible && !e.alive) continue;
      const L = this._look(g); if (L.line == null) continue;
      const kind = e === s.boss ? 'boss' : e._nemesis ? 'nem' : e.def ? 'champ' : e._elite ? 'elite' : 'foe', hot = (e._weaponFx?.chargeT ?? -1) >= 0 || !!e._charging;
      this._ring(e.x, this.feet(e), Math.min(g.depth, e.depth - 1), kind, Math.max(5, Math.round(Math.max(L.r / C, (e.displayWidth / C) * 0.37))), L.line, Number.isFinite(e._aim) ? e._aim : null, hot, g.alpha);
    }
    const P = s.player, g = P?.glowRing;
    if (g?.active && g.visible) { this.z.hide(g); this._ring(P.x, this.feet(P), Math.min(g.depth, P.depth - 1), 'hero', 10, 0x66dcff, P.superAiming ? P.superAim : P.aiming ? P.aim : P.facing, false, g.alpha); }
    if (P?.active) { this._gauge(P); this._reload(P); }
    this._mark(s.lockGfx, false); this._mark(s.takedownGfx, true);
    if (this.n > this.stats.peak) this.stats.peak = this.n;
    for (let i = this.n; i < this.ims.length; i++) this.ims[i].visible = false;
  }
  _ring(x, y, depth, kind, rx, color, aim, hot, alpha) {
    const m = this._sheet(kind, rx), X = (Math.round(x / C) - m.ox) * C, Y = (Math.round(y / C) - 1 - m.oy) * C, a = alpha < 0.5 ? 0.35 : 1;
    this.stats.rings++;
    this._im().setTexture(m.key, 'r0').setPosition(X, Y).setTint(color).setAlpha(a).setDepth(depth);
    if (aim == null) return;
    // the way he aims, on a floor seen from above and in front: the oval's own angle for it
    const f = ((Math.round((Math.atan2(Math.sin(aim), Math.cos(aim)) / TAU) * AIMS) % AIMS) + AIMS) % AIMS;
    this._im().setTexture(m.key, `r${f + 1}`).setPosition(X, Y).setTint(hot ? 0xffffff : mix(color, 0xffffff, 0.55)).setAlpha(a).setDepth(depth + 0.01);
  }

  // the Super's gauge (systems/p1Player.js, P1-B): the same six segments, the same turning lock with its six pawls, the same
  // beat, laid on the deck round his ring
  _gauge(P) {
    const p1 = this.scene._p1Player; if (!p1) return;
    const { gauge, ring, ticks, ping } = p1, up = (o) => o?.active && o.visible && o.alpha > 0.02;
    const on = up(gauge) ? 1 : up(ring) ? 2 : 0, pinging = up(ping); if (!on && !pinging) return;
    const g = this.z.gfx(P.y - 3), X = Math.round(P.x / C), Y = Math.round(this.feet(P) / C) - 1, seg = TAU / 6, half = 0.31 * seg;
    const put = (i, j, c) => { g.fillStyle(c, 1); g.fillRect((X + i) * C, (Y + j) * C, C, C); };
    const walk = (R, w, fn) => { const Q = R * FLAT; for (let j = -Math.ceil(Q); j <= Math.ceil(Q); j++) for (let i = -Math.ceil(R); i <= Math.ceil(R); i++) { const d = Math.hypot(i, j / FLAT); if (d > R + 0.35 || d < R - w * (Math.abs(j) > Math.abs(i) * FLAT ? 1.7 : 1)) continue; fn(i, j, Math.atan2(j / FLAT, i)); } };
    if (on === 1) {
      const t = p1._gaugeStep / 48, dim = gauge.alpha < 0.5;
      walk(14, 1, (i, j, a) => { const u = ((a + Math.PI / 2 + TAU) % TAU) / seg, k = Math.floor(u), v = Math.abs(u - k - 0.5) * seg; if (v > half) return; const lit = u - k - 0.5 + 0.31 < Math.min(1, Math.max(0, t * 6 - k)) * 0.62; put(i, j, dim ? 0x3c4c66 : lit ? (j > 0 ? 0xd4e6ff : 0x90acd8) : 0x40506c); });
    } else if (on === 2) {
      const off = ring.alpha < 0.5, spend = ring.scaleX > 1.01, rot = ring.rotation, R = 14 * ring.scaleX, thin = spend ? 1 - ring.alpha : 0, kick = Math.round((ticks.scaleX - (spend ? ring.scaleX : 1)) * 7);
      walk(R, spend ? 1 : 1.4, (i, j, a) => { const u = ((a - rot + Math.PI / 2 + 2 * TAU) % TAU) / seg, v = Math.abs(u - Math.floor(u) - 0.5) * seg; if (v > half || (thin && ((i * 7 + j * 13) & 7) / 8 < thin)) return; put(i, j, off ? 0x56627c : j > 0 ? 0xffffff : 0xb8ccec); });
      if (!thin) for (let k = 0; k < 6; k++) {
        const a = rot - Math.PI / 2 + k * seg, c = Math.cos(a), s = Math.sin(a) * FLAT, lit = off ? 0x3c4468 : 0x9caaff;
        for (let d = 0; d < 4; d++) { const r = R + d + kick - 1, w = d < 1 ? 1 : 0; for (let q = -w; q <= w; q++) put(Math.round(c * r - (s / FLAT) * q), Math.round(s * r + c * q * FLAT), d > 2 ? 0xffffff : lit); }
      }
    }
    if (pinging) { const R = 14 * ping.scaleX, gone = 1 - ping.alpha / 0.9; walk(R, 1, (i, j, a) => { if (((Math.floor((a / TAU) * 40) * 7) & 15) / 16 < gone) return; put(i, j, 0xffffff); }); }
    for (const o of [gauge, ring, ticks, ping]) if (o?.visible) this.z.hide(o);
  }

  // the magazine filling: the game's little arc behind his legs, run clockwise round his own ring instead, cool when it is full
  _reload(P) {
    const s = this.scene, g = s.reloadGfx; if (!g?.active || !g.visible || !g.commandBuffer.length) return; this.z.hide(g);
    const busy = P.ammoTimers.length > 0, u = busy ? 1 - P.ammoTimers[0] / PLAYER.ammoReloadMs : 1, cool = u > 0.85, q = this.z.gfx(g.depth < P.y ? P.y - 1.9 : g.depth), X = Math.round(P.x / C), Y = Math.round(this.feet(P) / C) - 1;
    if (!busy && s.reloadAlpha < 0.35) return;
    for (let j = -7; j <= 7; j++) for (let i = -11; i <= 11; i++) {
      const d = Math.hypot(i, j / FLAT); if (d > 11.2 || d < 9.2 - (Math.abs(j) > 4 ? 0.7 : 0)) continue;
      const a = ((Math.atan2(j / FLAT, i) + Math.PI / 2 + TAU) % TAU) / TAU, on = a <= u, tip = busy && on && u - a < 0.045;
      if (!on && (i + j) & 1) continue;
      q.fillStyle(on ? (tip ? 0xffffff : cool ? 0x90d8ff : j > 0 ? 0xffdd40 : 0xc89a20) : 0x14181f, on ? 1 : 0.8); q.fillRect((X + i) * C, (Y + j) * C, C, C);
    }
  }

  // the one he is locked on, or the one he can take without a sound: four heads on the deck, pointing in, stepping with the beat
  _mark(g, quiet) {
    if (!g?.active || !g.visible || !g.commandBuffer.length) return; this.z.hide(g);
    const L = look(g), s = this.scene; let e = null; for (const o of [s.boss, ...s.enemies.getChildren()]) if (o?.active && Math.abs(o.x - L.x) < 1 && Math.abs(o.y - L.y) < 1) { e = o; break; }
    const X = Math.round(L.x / C), Y = Math.round((e ? this.feet(e) : L.y + 30) / C) - 1, beat = Math.floor(this.z.clock / 160) % 3, R = Math.max(11, Math.round((L.r0 / C) * 1.15) + 3) + beat, q = this.z.gfx(e ? e.y - 1.9 : g.depth), c = quiet ? 0x40ff80 : 0xff3a34, hi = quiet ? 0xd0ffe0 : 0xffd0c0;
    const put = (i, j, k, a = 1) => { q.fillStyle(k, a); q.fillRect((X + i) * C, (Y + j) * C, C, C); };
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const x = Math.round(sx * R * 0.74), y = Math.round(sy * R * 0.74 * FLAT), arm = [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [0, 2]];
      for (const [i, j] of arm) for (const [u, v] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) put(x + sx * i + u, y + sy * j + v, 0x07070b, 0.8);
      for (const [i, j] of arm) put(x + sx * i, y + sy * j, i + j ? c : hi);
    }
  }
}
