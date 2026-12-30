// F1 — THE HERO'S FIRE. B2 keeps his rounds, contacts, gun states and their timing (frozen); each of them is a sprite with a
// frame that says what it is. At draw time that sprite is read (where, which way, how much of it, which charge colour) and
// the same thing is drawn in upright 4 px cells instead. Nothing of B2's is called or changed.
//
// HIS RIFLE is one picture turned to any angle, 18x10 cells. Here the same cells (rifle, reactor lights, heat, override
// cell, whichever B2 and P2-A have on it) are laid together and turned on the grid for the angle he aims at, 64 of them.
import Phaser from 'phaser';
import { turn, scale2x, stripOutline } from '../systems/m1Pixels.js';
import { readFrame, KEYLINE } from '../systems/m1Paint.js';
import { setBolt } from './sheet.js';
import { BOLT_LEN, FLASHES, HITS, FIZZ } from './forms.js';
import { PALETTE } from './palette.js';

const C = 4, TAU = Math.PI * 2, STEPS = 64, STEP = TAU / STEPS, HOLD = 0.6, F = 40, JOIN = 130;
const rgb = (v) => ((v & 255) << 16) | (v & 0xff00) | ((v >> 16) & 255);
const pal = (st) => PALETTE[`hero${st}`] || PALETTE.hero0;

export class HeroFire {
  constructor(shots) {
    this.shots = shots; this.scene = shots.scene;
    this.gun = this.scene.add.graphics().setName('f1-gun'); this.kept = new Map(); this.was = new WeakMap(); this.joins = new WeakMap(); this.k = null; this.key = '';
    this.stats = { turns: 0, guns: 0, rounds: 0, hits: 0 };
  }
  destroy() { this.gun.destroy(); this.kept.clear(); }

  draw(ph, low) {
    const S = this.shots, s = this.scene, v = s._p2a?.loadout?.view || null;
    const held = v && v.visible && v.alpha > 0 && /^p1-rifle/.test(v.texture?.key || ''), on = held ? [v] : null, late = [], rounds = [];
    let tip = null;
    for (const o of S.found.hero) {
      const key = o.texture.key;
      if (key.startsWith('b2-spill')) { S.hide(o); if (!low && o.alpha > 0.02) S._pool(o.x, o.y + 4, o.tintTopLeft, Math.min(0.5, o.alpha * 1.15)); continue; }
      if (key.startsWith('p2a3')) { if (held && o.rotation === v.rotation) on.push(o); continue; }
      const [what, st, f] = o.frame.name.split('-');
      if (what === 'gun' || what === 'heat') { if (held) on.push(o); continue; }
      if (what === 'slug' || what === 'bolt') { S.hide(o); rounds.push(o, st); }
      else if (what === 'sglow' || what === 'glow' || what === 'mzg') S.hide(o);
      else if (what === 'sw' || what === 'sh' || what === 'mz' || what === 'hit' || what === 'wall' || what === 'dis') late.push(o, what, st, f);
    }
    if (held) tip = this._gun(on, v); else this.gun.setVisible(false);
    for (let i = 0; i < rounds.length; i += 2) this._round(rounds[i], rounds[i + 1], ph, low, tip);
    for (let i = 0; i < late.length; i += 4) {
      const [o, what, st, f] = late.slice(i, i + 4); S.hide(o);
      if (what === 'mz') { const m = tip || o; S.now(FLASHES.hero, +f, m.x, m.y, o.rotation, pal(st), o.depth + 0.4); if (this._fresh(o, 'mz', +f < 2)) { S.px.sparks(m.x, m.y, o.rotation, 0.45, 2, 320, [0xffffff, pal(st)[3], pal(st)[2]], 0); S.px.glow(m.x, m.y + 22, 46, pal(st)[2], 80, 0.22, 0.6); } }
      else if (what === 'hit') { const big = st.endsWith('b'), p = pal(st.slice(0, -1)); S.now(HITS[big ? 'm' : 's'], +f, o.x, o.y, o.rotation, p, o.depth); if (this._fresh(o, 'hit', +f === 0)) { this.stats.hits++; S.px.sparks(o.x, o.y, o.rotation + Math.PI, 1.05, big ? 6 : 3, 290, [0xffffff, p[3], p[2], p[1]], 0); } }
      else if (what === 'wall') { const p = pal(st); S.now(HITS.wall, +f, o.x, o.y, this._away(o), p, o.depth); if (this._fresh(o, 'wall', +f === 0)) { S.px.sparks(o.x, o.y, this._away(o) + Math.PI, 0.85, 3, 260, [0xffffff, p[3], p[2], p[1]], 0); S.px.scorch(o.x, o.y, 11); if (!low) S.px.smoke(o.x, o.y, 1, 2, 4, 60); } }
      else if (what === 'dis') { const i3 = +o.frame.name.split('-')[3]; if (i3 < FIZZ.n) S.now(FIZZ, i3, o.x, o.y, o.rotation, pal(st), o.depth); }
      else if (held) this._threads(o, v, tip);
    }
  }
  // B2 throws a wall's flare back along the way the shot came
  _away(o) { return o.rotation + Math.PI; }
  /** True once for each new effect a pooled sprite carries. */
  _fresh(o, what, first) { const id = `${what}${Math.round(o.x)},${Math.round(o.y)}`, w = this.was.get(o); if (!first) { this.was.set(o, null); return false; } if (w === what || w === id) return false; this.was.set(o, what === 'mz' ? what : id); return true; }

  // The gun rides his stride, the round flies the line he aimed. It leaves the barrel where the barrel is and slides onto its
  // own line over the first stretch: how far off it was is measured once, when it is first seen.
  _join(o, x, y, c, s, tip) {
    if (!tip) return 0;
    const d = (x - tip.x) * c + (y - tip.y) * s, j = this.joins.get(o);
    if (j && d > j.d - 8) j.d = d; else this.joins.set(o, { d, e: Phaser.Math.Clamp((y - tip.y) * -c + (x - tip.x) * s, -16, 16) });
    return this.joins.get(o).e * Phaser.Math.Clamp(1 - d / JOIN, 0, 1);
  }
  _round(o, st, ph, low, tip) {
    // the sprite's right edge is the nose when nothing is cropped off it; a round going into a hit is cropped from the front
    const k = o._crop, W = o.width, near = o.isCropped ? W - k.x - k.width : 0, L = o.isCropped ? k.width : W, c = Math.cos(o.rotation), s = Math.sin(o.rotation), e = this._join(o, o.x - c * near, o.y - s * near, c, s, tip), x = o.x - c * near - s * e, y = o.y - s * near + c * e, S = this.shots, p = pal(st);
    if (L < 5) return;
    this.stats.rounds++;
    setBolt(S._im(), `hero${st}`, x, y, o.rotation, Math.min(BOLT_LEN.hero, L / C), ph).setDepth(o.depth).setAlpha(1);
    if (!low) S._pool(x - c * 26, y - s * 26 + 22, p[2], 0.26);
  }

  // ── the rifle ─────────────────────────────────────────────────────────────
  _gun(list, v) {
    const S = this.shots, s = this.scene, P = s.player, a = Phaser.Math.Angle.Wrap(v.rotation), left = v.flipY;
    if (this.k == null || Math.abs(Phaser.Math.Angle.Wrap(a - this.k * STEP)) > STEP * HOLD) this.k = Math.round(a / STEP);
    // the half it points to: right as painted, left mirrored
    const rot = this.k * STEP, own = left ? Math.PI - rot : rot, id = list.map((o) => `${o.texture.key}/${o.frame.name}`).join('+'), at = `${id}@${this.k}${left ? 'l' : 'r'}`;
    const x = P.x + Math.round((v.x - P.x) / C) * C, y = P.y + Math.round((v.y - P.y) / C) * C, cx = v.displayOriginX / C, cy = v.displayOriginY / C;
    for (const o of list) S.hide(o);
    const g = this.gun;
    if (this.key !== at) {
      this.key = at;
      let up = this.kept.get(id);
      if (!up) { up = this._lay(list); if (this.kept.size > 60) this.kept.delete(this.kept.keys().next().value); this.kept.set(id, up); }
      const t = turn(null, (own * 180) / Math.PI, cx, cy, F, F, F / 2, F / 2, KEYLINE, up.big);
      this.stats.turns++;
      g.clear();
      for (let j = 0; j < F; j++) { let run = 0, col = 0; for (let i = 0; i <= F; i++) { const c = i < F ? t.c[j * F + i] : 0; if (c === col) continue; if (col) { g.fillStyle(rgb(col), 1); const w = i - run; g.fillRect((left ? F / 2 - run - w : run - F / 2) * C, (j - F / 2) * C, w * C, C); } run = i; col = c; } }
      this.tip = this._tip(up.g, rot, left, cx, cy);
    }
    g.setVisible(true).setPosition(x, y).setDepth(v.depth + 0.01).setAlpha(v.alpha);
    this.stats.guns++;
    return (this.at = { x: x + this.tip[0], y: y + this.tip[1], rot, px: x, py: y });
  }
  // every layer on the rifle, one over the other, as one picture
  _lay(list) {
    const s = this.scene, g = { w: 18, h: 10, c: new Array(180).fill(0) };
    for (const o of list) { const q = readFrame(s, o.texture.key, o.frame.name, C); for (let i = 0; i < Math.min(180, q.c.length); i++) if (q.w === 18 && q.c[i]) g.c[i] = q.c[i]; }
    return { g, big: scale2x(scale2x(stripOutline(g, KEYLINE))) };
  }
  _tip(g, rot, left, cx, cy) {
    let bx = 18, by = 5;
    for (let x = g.w - 1; x >= 0; x--) { let n = 0, y = 0; for (let j = 0; j < g.h; j++) { const v = g.c[j * g.w + x]; if (v && v !== KEYLINE) { n++; y += j + 0.5; } } if (n) { bx = x + 1; by = y / n; break; } }
    const u = (bx - cx) * C, w = (by - cy) * C * (left ? -1 : 1), c = Math.cos(rot), s = Math.sin(rot);
    return [c * u - s * w, s * u + c * w];
  }
  // the containment threads run round the barrel: loose grains, each put in the cell it falls in
  _threads(o, v, tip) {
    if (!tip) return;
    const q = readFrame(this.scene, o.texture.key, o.frame.name, C), ox = o.displayOriginX / C, oy = o.displayOriginY / C, c = Math.cos(tip.rot), s = Math.sin(tip.rot), f = v.flipY ? -1 : 1, g = this.shots.gfx(o.depth);
    for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) {
      const w = q.c[j * q.w + i]; if (!w) continue;
      const u = i + 0.5 - ox, z = (j + 0.5 - oy) * f;
      g.fillStyle(rgb(w), v.alpha); g.fillRect(tip.px + Math.floor(c * u - s * z) * C, tip.py + Math.floor(s * u + c * z) * C, C, C);
    }
  }
}
