// Z1 — THE FLOOR SPEAKS IN CELLS (`&zones=z1`). One of these per run of the game: the rings under the fighters (rings.js), the
// warning zones (zones.js), and every other smooth drawing that lies on the deck, redrawn on its grid (cells.js).
//
// NOTHING IT DOES IS READ BY THE GAME. On the game's `prerender` the shipped drawings are hidden and these stand in their
// place; on `postrender` they are given back. No hit test, clock or random draw is touched.
import Phaser from 'phaser';
import { M1Fx } from '../systems/m1Fx.js';
import { isLowQuality } from '../systems/FX.js';
import { Slots } from './slots.js';
import { Zones } from './zones.js';
import { Rings } from './rings.js';
import { boxOf, lay, read } from './cells.js';
import { Gates } from './gates.js';
import { superAim } from './aim.js';
import { PLAYER } from '../config.js';

const EV = Phaser.Scenes.Events, FLOOR = 60;                              // everything under this depth lies on the deck; actors sort above it
const MINE = /^(m1|f1|z1)-/;
// shipped effects whose drawings belong to a warning or a shock on the floor, wherever they are drawn
const FLOOR_FX = ['impactRing', 'crushRing', 'mortarFall', 'mineArm', 'whirlArms', 'summonRune', 'riteShatter', 'slamShockwave', 'chargeWake', 'blinkOut', 'crossCut'];

export class FloorLayer {
  constructor(scene) {
    this.scene = scene; this.off = []; this.undo = []; this.gs = []; this.clock = 0; this.low = false; this.mine = new WeakSet(); this.seen = new WeakMap(); this.nG = 0;
    this.stats = { hidden: 0, redrawn: 0, kept: 0, peak: 0 };
    this.px = new M1Fx(scene); for (const k of ['floor', 'jets', 'air', 'light']) this.px[k].setName(`z1-${k}`);
    this.slots = new Slots(scene, 'z1-zone'); this.copies = new Slots(scene, 'z1-copy');
    this.zones = new Zones(this); this.rings = new Rings(this); this.gates = new Gates(this);
    const wrap = (o, k, fn) => this._wrap(o, k, fn);
    this.zones.seams(wrap); this.gates.seams(wrap);
    for (const k of FLOOR_FX) wrap(scene.fx, k, (o) => function (...a) { return this.__z1 ? this.__z1.mark(() => o.apply(this, a)) : o.apply(this, a); });
    scene.fx.__z1 = this; this.off.push(() => { delete scene.fx.__z1; });
    const on = (ev, fn) => { scene.events.on(ev, fn); this.off.push(() => scene.events.off(ev, fn)); };
    on(EV.POST_UPDATE, (t, d) => this.tick(d));
    const ge = scene.game.events, draw = () => this.draw(), back = () => this.back();
    ge.on('prerender', draw); ge.on('postrender', back);
    this.off.push(() => { ge.off('prerender', draw); ge.off('postrender', back); });
  }
  end() {
    this.back();
    for (const f of this.off) f(); this.off.length = 0;
    this.zones.end(); this.rings.end(); this.slots.end(); this.copies.end(); this.px.destroy();
    for (const g of this.gs) g.destroy(); this.gs.length = 0;
  }
  _wrap(o, k, fn) {
    const had = Object.prototype.hasOwnProperty.call(o, k), was = o[k]; if (typeof was !== 'function') return;
    const mine = fn(was); o[k] = mine;
    this.off.push(() => { if (o[k] === mine) { if (had) o[k] = was; else delete o[k]; } });
  }
  _adding(fn, each) {
    const dl = this.scene.sys.displayList, own = Object.prototype.hasOwnProperty.call(dl, 'add'), prev = dl.add, got = [];
    dl.add = function (c, ...r) { got.push(c); return prev.call(this, c, ...r); };
    try { return fn(); } finally { if (own) dl.add = prev; else delete dl.add; for (const o of got.flat()) if (o?.type === 'Graphics') each(o); }
  }
  /** Run a shipped effect; the drawings it makes are redrawn in cells for as long as they live. */
  mark(fn) { return this._adding(fn, (g) => this.mine.add(g)); }
  /** Run it and never show the drawings it makes. */
  unseen(fn) { return this._adding(fn, (g) => { g.visible = false; }); }

  hide(o) { if (o.visible) { this.undo.push(o); o.visible = false; this.stats.hidden++; } }
  back() { for (const o of this.undo) o.visible = true; this.undo.length = 0; }
  /** An empty drawing at `depth`, for this frame. */
  gfx(depth) { let g = this.gs[this.nG]; if (!g) { g = this.scene.add.graphics().setName('z1-cells'); this.gs.push(g); } this.nG++; return g.clear().setVisible(true).setDepth(depth); }

  tick(delta) { const dt = Math.min(50, delta) * Phaser.Math.Clamp(this.scene.time.timeScale, 0.12, 1); this.clock += dt; this.px.update(dt); }

  draw() {
    const s = this.scene; if (s.sys.settings.visible === false) return;
    this.back(); this.nG = 0; this.low = isLowQuality();
    this.zones.draw(); this.rings.draw(); this.gates.draw(); this._copies();
    for (let i = this.nG; i < this.gs.length; i++) if (this.gs[i].visible) this.gs[i].clear().setVisible(false);
  }
  // every other smooth drawing on the deck
  _copies() {
    const S = this.copies, P = this.scene.player; let n = 0;
    for (const s of S.all) s.keep = false;
    const list = this.todo ||= []; list.length = 0;
    for (const g of this.scene.children.list) if (g.type === 'Graphics' && g.visible && g !== this.scene.visionGraphics && g.commandBuffer.length && (g.depth < FLOOR || this.mine.has(g) || g === P?.superAura || g === P?.shieldRing) && !MINE.test(g.name)) list.push(g);
    for (const h of this.scene._hazards || []) for (const g of [h.airGfx, h.coreGfx]) if (g?.active && g.visible && g.commandBuffer.length && !list.includes(g)) list.push(g);
    for (const g of list) {
      this.hide(g); if (g.alpha <= 0.02) continue; n++;                        // the last breath of a fade is nothing
      let q = this.seen.get(g); const b = g.commandBuffer, sup = g === this.scene.aimGraphics && P.superAiming && P.superCharge >= PLAYER.superHitsToCharge, key = `${sup ? this.clock : ''}/${b.length}/${g.x}/${g.y}/${g.scaleX}/${g.scaleY}/${g.rotation}/${g.alpha.toFixed(2)}`;
      // a drawing that nobody has touched since keeps its picture
      if (q?.slot && q.slot.owner === g && q.key === key && q.sum === sum(b)) { q.slot.keep = true; this.stats.kept++; S.show(q.slot, q.x, q.y, g.depth, g.blendMode); continue; }
      const cells = sup ? [...superAim(P, this.clock), ...read(g).slice(-2)] : read(g), box = boxOf(cells); if (!box) continue; if (box[2] > 400 || box[3] > 400) { this.undo.splice(this.undo.indexOf(g), 1); g.visible = true; continue; }
      let slot = q?.slot?.owner === g && q.slot.w >= box[2] && q.slot.h >= box[3] ? q.slot : null;
      if (!slot) { if (q?.slot?.owner === g) { q.slot.owner = null; S.free(q.slot); } slot = S.take(box[2], box[3]); slot.owner = g; }
      slot.keep = true; slot.words.fill(0);
      lay(cells, slot.words, slot.w, slot.h, box[0], box[1], g.alpha);
      S.send(slot); this.stats.redrawn++;
      if (!q) this.seen.set(g, (q = {})); Object.assign(q, { slot, key, sum: sum(b), x: box[0], y: box[1] });
      S.show(slot, box[0], box[1], g.depth, g.blendMode);
    }
    for (const s of S.all) if (s.busy && !s.keep) { s.owner = null; S.free(s); }
    if (n > this.stats.peak) this.stats.peak = n;
  }
}
// cheap to work out, and different when any number in the list is
function sum(b) { let h = 0; for (let i = 0; i < b.length; i++) h = (h * 31 + b[i] * 1024) % 1e9; return h; }
