// C1 — THE STREAM RIDES WITH HIM (`&carry=c1`, opt-in candidate; docs/engineering/carry.md).
//
// HUMAN: "when you're running right and shooting right, the bullets seem to be closer apart. And when you're running further
// from the bullets, they seem to be spacing out. I want to fix this physics." A round flew at one speed over the DECK, so
// his own 380 px/s came out of the gap between rounds or went into it: 62 px apart chasing them, 138 px backing away.
//
// A round now carries his speed along its own line. Aim is untouched: what he does ACROSS the line is not added, or rounds
// would drift off the target he points at. Three ways of adding it were tried on paper (docs/evidence/carry/):
//   given once, as the round leaves   even while he runs steadily; when he turns, new rounds overtake old ones (-50 to 213 px)
//   the same, eased                   no better: any difference in speed between two rounds eats the gap between them
//   shared by every round in the air  what is here: 100 px whatever he does, 89 to 111 through a zigzag, no round ever passes another
//
// Only his ordinary fire: the primary's rounds and the rifle pickup's. Damage, reach (px of deck), cadence, hit circles and
// the Super, the pod and every hostile round are the game's.
import Phaser from 'phaser';
import { isCarryC1 } from './debug.js';

export const CARRY = {
  easeMs: 30,          // his speed is smoothed over this: a nudge from a hit or the gun's own recoil does not jerk the stream
  slow: 0.5, fast: 1.6, // a round never flies slower or faster than this many times its own speed (dashing: 950 px/s)
  thin: 44,            // px: walls thinner than this are checked along the round's whole step
};
const EV = Phaser.Scenes.Events;

export function armCarry(preload) {
  if (!isCarryC1()) return;
  const gs = preload.scene.get('Game');
  if (!gs || gs.__c1armed) return;
  gs.__c1armed = true;
  const E = gs.sys.events; let stream = null;
  E.on(EV.CREATE, () => { stream = new Stream(gs); if (typeof window !== 'undefined') window.__crixCarry = stream; });
  E.on(EV.SHUTDOWN, () => { stream?.end(); stream = null; });
}

class Stream {
  constructor(scene) {
    this.scene = scene; this.vx = this.vy = 0; this.firing = false; this.off = [];
    this.rounds = new Map();                                   // round -> { gen, ux, uy, speed, x, y }
    this.stats = { adopted: 0, thin: 0, min: Infinity, max: 0 };
    const on = (ev, fn) => { scene.events.on(ev, fn); this.off.push(() => scene.events.off(ev, fn)); };
    this.groups = [scene.playerBullets, scene.playerRifleBullets];
    on(EV.UPDATE, (t, d) => this.step(d));                     // after the physics step, before the game reads anything
    on(EV.POST_UPDATE, () => this.walls());
    // a round takes his speed the moment it is made, so its first step is as long as its last
    for (const k of ['firePlayerPrimary', 'firePlayerRifle']) this._wrap(k);
    this._lead();
  }
  end() { for (const f of this.off.splice(0).reverse()) f(); this.rounds.clear(); }

  _wrap(k) {
    const s = this.scene, had = Object.prototype.hasOwnProperty.call(s, k), prev = s[k], me = this;
    const mine = function (...a) { me.firing = true; try { return prev.apply(this, a); } finally { me.firing = false; me.adopt(); me.push(); } };
    s[k] = mine;
    this.off.push(() => { if (s[k] === mine) { if (had) s[k] = prev; else delete s[k]; } });
  }
  // B2 leads a moving target by the time its round needs to get there, from `K.speed`. That is no longer one number: it is
  // the speed the round will have toward the target it is asking about. While a round is being made it reads its own.
  _lead() {
    const b2 = this.scene._b2, K = b2?.K; if (!K) return;
    const own = K.speed, me = this, P = this.scene.player;
    Object.defineProperty(K, 'speed', { configurable: true, enumerable: true, get() {
      if (me.firing) return own;
      const w = b2.state, t = w?.target, a = t?.active ? Math.atan2(t.y - P.y, t.x - P.x) : w?.aimAng ?? P.facing;
      return me.speedOf(own, Math.cos(a), Math.sin(a));
    } });
    this.off.push(() => Object.defineProperty(K, 'speed', { configurable: true, enumerable: true, writable: true, value: own }));
  }

  speedOf(own, ux, uy) { return Math.max(own * CARRY.slow, Math.min(own * CARRY.fast, own + this.vx * ux + this.vy * uy)); }

  /** Take over every round of his that is new this tick: its line and its own speed are what the game just gave it. */
  adopt() {
    for (const g of this.groups) for (const b of g?.getChildren() || []) {
      if (!b.active || b.homing || !b.body?.enable) continue;
      const r = this.rounds.get(b); if (r && r.gen === b._gen) continue;
      const v = b.body.velocity, n = Math.hypot(v.x, v.y); if (!n) continue;
      this.rounds.set(b, { gen: b._gen, ux: v.x / n, uy: v.y / n, speed: n, x: b.x, y: b.y });
      this.stats.adopted++;
    }
  }
  /** One author for the speed of every round in the air. */
  push() {
    for (const [b, r] of this.rounds) {
      if (!b.active || b._gen !== r.gen) { this.rounds.delete(b); continue; }
      const u = this.speedOf(r.speed, r.ux, r.uy);
      b.body.velocity.set(r.ux * u, r.uy * u);
      if (u < this.stats.min) this.stats.min = u; if (u > this.stats.max) this.stats.max = u;
    }
  }
  step(delta) {
    const P = this.scene.player, v = P?.body?.velocity; if (!v) return;
    // read after the step, when a wall he runs into has already taken his speed away
    const k = 1 - Math.exp(-Math.min(50, delta) / CARRY.easeMs), on = P.alive ? 1 : 0;
    this.vx += (v.x * on - this.vx) * k; this.vy += (v.y * on - this.vy) * k;
    this.adopt(); this.push();
  }
  // The game asks whether a round IS in a wall, once a frame. A faster round can step over a thin one: put it back in.
  walls() {
    let thin = null;
    for (const [b, r] of this.rounds) {
      const x0 = r.x, y0 = r.y, dx = b.x - x0, dy = b.y - y0; r.x = b.x; r.y = b.y;
      if (!b.active || b._gen !== r.gen || Math.abs(dx) + Math.abs(dy) < 12) continue;
      thin ||= (this.scene.walls?.getChildren() || []).filter((w) => w.active && w.body && Math.min(w.body.width, w.body.height) < CARRY.thin);
      let best = 2;
      for (const w of thin) {
        const q = w.body; let a = 0, z = 1;
        for (const [o, d, lo, hi] of [[x0, dx, q.x, q.x + q.width], [y0, dy, q.y, q.y + q.height]]) {
          if (Math.abs(d) < 1e-6) { if (o <= lo || o >= hi) z = -1; continue; }
          const p = (lo - o) / d, s = (hi - o) / d; a = Math.max(a, Math.min(p, s)); z = Math.min(z, Math.max(p, s));
        }
        if (a < z && z < 1 && a < best) best = (a + z) / 2;     // in one side and out of the other within this step
      }
      if (best <= 1) { b.x = r.x = x0 + dx * best; b.y = r.y = y0 + dy * best; this.stats.thin++; }
    }
  }
}
