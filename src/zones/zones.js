// Z1 — THE WARNING ZONES, DRAWN. One picture for each live Telegraph (systems/Telegraph.js), in place of its three smooth
// drawings. The zone stays the game's: its shape, its clock and its hit test are read, never written; its own drawing still
// runs, unseen, because dust and shake at the blow draw from the fight's random stream.
import { Telegraph, TELEGRAPH_DEPTH } from '../systems/Telegraph.js';
import { C, keyOf, makeField, mix, paintFlash, paintZone, rampOf } from './field.js';

const EVERY = 30;                                                         // ms between two pictures of a zone: it moves in steps
const near = (v) => Math.round(v / C);

export class Zones {
  constructor(z) { this.z = z; this.scene = z.scene; this.live = new Map(); this.fields = new Map(); this.stats = { zones: 0, painted: 0, blows: 0, peak: 0 }; }
  end() { this.live.clear(); this.fields.clear(); }

  /** Telegraph's own flash draws streaks and a ring of its own beside the zone: they run unseen, and the blow is drawn here. */
  seams(wrap) {
    const me = this, z = this.z;
    wrap(Telegraph.prototype, '_flash', (o) => function (...a) {
      if (this.scene !== me.scene) return o.apply(this, a);
      me.blow(this);
      return z.unseen(() => o.apply(this, a));
    });
  }
  _field(t) {
    const s = t.shape, k = keyOf(s) + (t.stress ? `#${t._fractures.length && t._fractures[0].pts[1].x}` : '');
    let f = this.fields.get(k);
    if (!f) { f = makeField(s, t.stress ? t._fractures : null); if (this.fields.size > 40) this.fields.delete(this.fields.keys().next().value); this.fields.set(k, f); }
    return f;
  }

  // the blow: what the floor throws up, along the line of the attack, and never past the edge of the zone
  blow(t) {
    const px = this.z.px, s = t.shape; this.stats.blows++;
    if (t.safe) return;
    const c = t.color, ramp = [0xffffff, mix(c, 0xffffff, 0.6), c, mix(c, 0x100810, 0.55)], low = this.z.low;
    if (s.kind === 'circle') {
      px.ring(s.x, s.y, { r0: s.r * 0.2, r1: s.r - 6, ms: 170, w: 2, ramp });
      for (let i = 0, n = Math.round(s.r / (low ? 14 : 7)); i < n; i++) { const a = (i / n) * Math.PI * 2 + px.r(-0.1, 0.1), r = s.r * px.r(0.72, 0.95); px.emit({ x: s.x + Math.cos(a) * r, y: s.y + Math.sin(a) * r, vz: px.r(70, 190), g: 620, life: px.r(200, 380), ramp, size: i % 4 ? 1 : 2, end: 1 }); }
      if (!low) px.dust(s.x, s.y, 8, s.r * 1.1, null);
      return;
    }
    const L = s.len, n = low ? 8 : 18, spear = t.bloom === 'spear' ? 0.25 : 1;
    for (let i = 0; i < n; i++) {
      const u = i / n, w = s.kind === 'lane' ? (s.width / 2 - 6) * px.r(-1, 1) * spear : 0, a = s.angle + (s.kind === 'cone' ? (s.spreadDeg * Math.PI) / 360 * px.r(-0.85, 0.85) : 0), d = L * (0.15 + 0.6 * u), v = Math.min(900, (L * (0.95 - 0.15 - 0.6 * u)) / 0.16);
      px.emit({ x: s.x + Math.cos(a) * d - Math.sin(a) * w, y: s.y + Math.sin(a) * d + Math.cos(a) * w, z: px.r(0, 8), vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: px.r(10, 60), g: 260, drag: 2, life: px.r(130, 260), ramp, size: i % 3 ? 1 : 2, end: 1 });
    }
  }

  draw() {
    const S = this.z.slots, seen = this.seen ||= new Set(); seen.clear(); let n = 0;
    for (const t of this.scene._telegraphs || []) {
      if (t.dead || !t.gfx?.active) continue;
      for (const g of [t.gfx, t.fillGfx, t.shadowGfx]) if (g) this.z.hide(g);
      if (!t.gfx.scene) continue;
      seen.add(t); n++;
      const F = this._field(t); let q = this.live.get(t);
      if (!q) { q = { slot: S.take(F.w, F.h), at: -1e9, F: null, ramp: null, col: null }; this.live.set(t, q); this.stats.zones++; }
      if (q.slot.w < F.w || q.slot.h < F.h) { S.free(q.slot); q.slot = S.take(F.w, F.h); q.F = null; }
      const col = `${t.color}/${t.fillColor}`; if (q.col !== col) { q.col = col; q.ramp = rampOf(t.color, t.fillColor, t.safe); q.F = null; }
      const now = t.committed ? t.windupMs + 120 - t._lingerMs : t.elapsed;
      if (q.F !== F || Math.abs(now - q.at) >= (this.z.low ? 50 : EVERY) || (t.committed && !q.hit)) this._paint(t, q, F, now);
      S.show(q.slot, near(t.shape.x) + F.x, near(t.shape.y) + F.y, TELEGRAPH_DEPTH);
      if (!t.committed && !t.safe && !this.z.low) this._embers(t, q);
    }
    for (const [t, q] of this.live) if (!seen.has(t)) { S.free(q.slot); this.live.delete(t); }
    if (n > this.stats.peak) this.stats.peak = n;
  }
  _paint(t, q, F, now) {
    const { slot } = q; slot.words.fill(0); q.F = F; q.at = now; q.hit = t.committed;
    if (t.committed) paintFlash(slot.words, slot.w, F, q.ramp, Math.max(0, Math.min(0.999, 1 - t._lingerMs / 120)));
    else {
      const s = t.shape, len = s.kind === 'circle' ? s.r : s.len;
      paintZone(slot.words, slot.w, F, q.ramp, Math.min(1, t.elapsed / t.windupMs), t.elapsed, { in: t.kinetic === 'in', speed: len / Math.max(60, t.kineticMs), stress: t.stress });
    }
    this.z.slots.send(slot); this.stats.painted++;
  }
  // grains lifting off the wall of heat as it goes
  _embers(t, q) {
    const px = this.z.px, s = t.shape, u = t.elapsed / t.windupMs; if (u < 0.06 || this.z.clock - (q.ember || -1e9) < 46 - 26 * u) return; q.ember = this.z.clock;
    const L = (s.kind === 'circle' ? s.r : s.len) * u, a = s.kind === 'circle' ? px.r(0, 6.283) : s.angle + (s.kind === 'cone' ? px.r(-0.9, 0.9) * (s.spreadDeg * Math.PI) / 360 : 0), w = s.kind === 'lane' ? px.r(-0.45, 0.45) * s.width : 0;
    px.emit({ x: s.x + Math.cos(a) * L - Math.sin(a) * w, y: s.y + Math.sin(a) * L + Math.cos(a) * w, vz: px.r(26, 60), life: px.r(240, 420), ramp: t.stress ? [0xfff0c0, 0xffb060, 0xc04818, 0x401810] : [0xffe8c0, mix(t.color, 0xffffff, 0.3), t.color, mix(t.color, 0x100810, 0.6)], size: 1, end: 1 });
  }
}
