// F1 — THE FIRE, DRAWN (`&shots=f1`). One of these per run of the game.
//
// NOTHING IT DOES IS READ BY THE GAME. The rounds stay the game's own: their bodies, hit circles, speeds and textures are
// untouched, and the shipped effects still run, unseen, because the fight's random stream passes through them. On the
// game's `prerender` the shipped pictures are hidden and these are put in their place; on `postrender` they come back.
//
// A ROUND'S PICTURE follows its body: the nose is where the shipped sprite's nose was. What is new is its two ends. It grows
// out of the barrel as drawn, and slides onto the line of its body over the first stretch of flight; and it runs INTO what it
// hits: the nose stops at the surface, the rest follows it in, and the strike stands there.
import Phaser from 'phaser';
import { M1Fx } from '../systems/m1Fx.js';
import { isLowQuality } from '../systems/FX.js';
import { KEY, KINDS, setBolt, splat } from './sheet.js';
import { BOLT_LEN, FLASHES, HITS, FIZZ } from './forms.js';
import { PALETTE } from './palette.js';
import { tipOf } from './tip.js';
import { HeroFire } from './hero.js';
import { Warnings } from './warn.js';
import { Big } from './big.js';
import { Shine } from './shine.js';

const EV = Phaser.Scenes.Events, C = 4, ADD = Phaser.BlendModes.ADD;
const JOIN = 130;                                                         // px of flight (and more, the further off the barrel is) over which a round comes from the barrel's line onto its own
const OVER = 24;                                                          // a hostile round is drawn over a body unless that body stands this far in front of it
const HEIGHT = 22;                                                        // how far below a round its light falls: guns are held at the chest
// a nemesis weapon tints its rounds: the tint says which weapon
const BY_TINT = new Map([[0xff8840, 'scatter'], [0xffd040, 'flak'], [0x60d8ff, 'lance'], [0x80ff80, 'repeater']]);
const MUZZLE_OF = { needle: 'needle', scatter: 'scatter', flak: 'flak', lance: 'lance', rail: 'lance', repeater: 'repeater', captain: 'captain', seeker: 'flak' };
const HIT_OF = { captain: 'b', flak: 'b', needle: 'm', lance: 'm', rail: 'b', scatter: 's', repeater: 's', seeker: 'b', pellet: 'b' };
const SORT = new Map();                                                    // texture -> 'gone' (drawn anew) | 'hero' | 'big' | ''
const SHIPPED_FLASH = new Set(['fx-rif-muzzle', 'fx-mrk-muzzle', 'fx-gun-muzzle', 'fx-blw-muzzle']);
export const palOf = (kind) => PALETTE[KINDS[kind][1]];

export class Shots {
  constructor(scene) {
    this.scene = scene; this.off = []; this.clock = 0; this.undo = []; this.tag = new WeakMap();
    this.live = []; this.dying = []; this.splats = []; this.ims = []; this.pools = []; this.gs = []; this.nIm = this.nPool = 0;
    this.found = { hero: [], big: [] };
    this.px = new M1Fx(scene);
    for (const k of ['floor', 'jets', 'air', 'light']) this.px[k].setName(`f1-${k}`);
    this.stats = { fired: 0, bolts: 0, peak: 0, flashes: 0, strikes: {}, cloaked: 0, hidden: 0, joinMax: 0 };
    this.ctx = null;                                                      // who is firing, inside `fireShooter` / `fireCaptainBolt`
    this.hero = new HeroFire(this); this.warn = new Warnings(this); this.big = new Big(this); this.shine = new Shine(this);
    this._seams();
    const on = (ev, fn) => { scene.events.on(ev, fn); this.off.push(() => scene.events.off(ev, fn)); };
    on(EV.POST_UPDATE, (t, d) => this.tick(d));
    const ge = scene.game.events, draw = () => this.draw(), back = () => this.back();
    ge.on('prerender', draw); ge.on('postrender', back);
    this.off.push(() => { ge.off('prerender', draw); ge.off('postrender', back); });
  }
  end() {
    this.back();
    for (const f of this.off) f();
    this.off.length = 0;
    this.px.destroy(); this.hero.destroy(); this.big.destroy();
    for (const o of [...this.ims, ...this.pools, ...this.gs]) o.destroy();
    this.live.length = this.dying.length = this.splats.length = this.ims.length = this.pools.length = this.gs.length = 0;
  }

  // ── seams: the game's own calls, listened to ──────────────────────────────
  _wrap(o, k, fn) {
    const had = Object.prototype.hasOwnProperty.call(o, k), was = o[k];
    if (typeof was !== 'function') return;
    const mine = fn(was); o[k] = mine;
    this.off.push(() => { if (o[k] === mine) { if (had) o[k] = was; else delete o[k]; } });
  }
  _seams() {
    const s = this.scene, fx = s.fx, me = this;
    this.groups = [[s.enemyBullets, null], [s.deflectedBullets, 'returned'], [s.captainBullets, 'captain'], [s.playerBullets, 'returned'], [s.playerRifleBullets, 'returned'], [s.playerSuperBullets, 'pellet'], [s.playerFragBullets, 'shard']].filter(([g]) => g);
    const within = (k, who) => this._wrap(s, k, (o) => function (...a) { const was = me.ctx; me.ctx = who(...a); try { return o.apply(this, a); } finally { me.ctx = was; } });
    within('fireShooter', (e, a) => ({ e, a }));
    within('fireCaptainBolt', (e, x, y, a) => ({ e, a }));
    for (const [g, kind] of this.groups) this._wrap(g, 'fire', (o) => function (...a) { const b = o.apply(this, a); if (b) me.born(b, g, kind, a); return b; });
    // a round's mark on the floor is baked into the room's decal sheet: its own is painted there instead
    const mark = (o) => function (x, y) { if (me.at !== 'wall') return o.call(this, x, y); const rt = this.decalRT; this.decalRT = { draw() {} }; try { return o.call(this, x, y); } finally { this.decalRT = rt; } };
    // how a round ended is told by the call that ended it
    this._wrap(s, 'handleEnemyBulletsVsPlayer', (o) => function (...a) { const was = me.at; me.at = 'hero'; try { return o.apply(this, a); } finally { me.at = was; } });
    this._wrap(s, 'handleBulletWallHits', (o) => function (g, ...a) { const was = me.at; me.at = 'wall'; me.atGroup = g; try { return o.call(this, g, ...a); } finally { me.at = was; } });
    this._wrap(s, 'handleBulletEnemyHits', (o) => function (g, ...a) { const was = me.at; me.at = 'enemy'; me.atGroup = g; try { return o.call(this, g, ...a); } finally { me.at = was; } });
    this._wrap(fx, 'impactRing', (o) => function (x, y, ...r) { const b = me.at && me.find(x, y); if (!b) return o.call(this, x, y, ...r); me.strike(b, me.at); return me.cloak(() => o.call(this, x, y, ...r)); });
    this._wrap(fx, 'burstDir', (o) => function (x, y, ...r) { return me.at && me.find(x, y) ? me.cloak(() => o.call(this, x, y, ...r)) : o.call(this, x, y, ...r); });
    this._wrap(s, '_impactMicroFlash', (o) => function (...a) { return me.at === 'wall' ? me.cloak(() => o.apply(this, a)) : o.apply(this, a); });
    this._wrap(s, 'spawnScorch', (o) => mark(o));
    this._wrap(s, 'spawnCrater', (o) => mark(o));
    this._wrap(fx, 'weaponMuzzle', (o) => function (x, y, ang, color, kind, ...r) { me.muzzle(x, y, ang, color, kind); return me.cloak(() => o.call(this, x, y, ang, color, kind, ...r)); });
    this.big.seams((o, k, fn) => this._wrap(o, k, fn));
    // the dots the shipped rounds leave behind them: still emitted, never seen
    if (fx.bulletTrail) { fx.bulletTrail.setVisible(false); this.off.push(() => fx.bulletTrail?.setVisible?.(true)); }
  }
  /** Run a shipped effect as it was, unseen: what it adds is hidden, what it emits is moved out of the world. */
  cloak(fn) {
    const dl = this.scene.sys.displayList, own = Object.prototype.hasOwnProperty.call(dl, 'add'), prev = dl.add, got = [];
    const em = this.emitters ||= Object.values(this.scene.fx).filter((o) => o && typeof o.emitParticleAt === 'function' && Array.isArray(o.alive)), n = em.map((e) => e.alive.length);
    dl.add = function (c, ...r) { got.push(c); return prev.call(this, c, ...r); };
    this.stats.cloaked++;
    try { return fn(); } finally {
      if (own) dl.add = prev; else delete dl.add;
      for (const o of got.flat()) o?.setVisible?.(false);
      em.forEach((e, i) => { for (let j = n[i]; j < e.alive.length; j++) e.alive[j].x += 1e6; });
    }
  }
  /** The live round standing exactly at (x, y): the shipped calls pass its own position. */
  find(x, y) {
    for (const [g] of this.groups) for (const b of g.getChildren()) if (b.active && b.x === x && b.y === y) return b;
    return this.big.orbAt(x, y);
  }

  // ── a round's life ────────────────────────────────────────────────────────
  born(b, g, kind, [x, y, ang, speed, , , opts]) {
    const c = this.ctx, e = c?.e || (g === this.scene.enemyBullets ? this._near(x, y) : null);
    // `speed` stretches the shipped picture; its nose is half that length ahead of the body
    const t = { gen: b._gen, g, kind, e, x0: b.x, y0: b.y, ang, nose: (b.width / 2) * Math.abs(b.scaleX), sx: 0, sy: 0, from: 0, fresh: true, homing: !!opts?.homing, piercing: !!opts?.piercing, owner: opts?.owner, struck: false };
    if (!kind) t.kind = opts?.homing ? 'seeker' : opts?.piercing ? 'rail' : e?._archetype === 'sniper' && !e._nemesisWeapon ? 'needle' : 'trooper';
    this.tag.set(b, t); this.live.push(b); this.stats.fired++;
    if (c && !e?._nemesisWeapon && e && g === this.scene.enemyBullets) this.flash(e, t.kind, ang);
  }
  _near(x, y) {
    let best = null, d = 70;
    for (const e of this.scene.enemies.getChildren()) if (e.active && e.alive) { const q = Math.hypot(e.x - x, e.y - y); if (q < d) { d = q; best = e; } }
    return best;
  }
  tip(w) { return tipOf(this.scene, w); }
  _gun(e) { const w = e?.weaponSprite; return e?.alive && w?.active && w.visible && w.alpha > 0.05 ? w : null; }
  /** A shipped nemesis or Captain flash: which one, and whose. */
  muzzle(x, y, ang, color, kind) {
    const e = this.ctx?.e || this._near(x, y), k = kind === 'heavy' ? 'captain' : BY_TINT.get(color) || { spray: 'scatter', lob: 'flak', lance: 'rail', burst: 'repeater' }[kind] || 'trooper';
    if (e) this.flash(e, k, ang, { x, y }); else this.splat(FLASHES[MUZZLE_OF[k] || 'trooper'], palOf(k), x, y, ang, y + 20);
  }
  flash(e, kind, ang, at = null) {
    const F = FLASHES[MUZZLE_OF[kind] || 'trooper'], w = this._gun(e), p = palOf(kind);
    this.stats.flashes++;
    const m = w ? tipOf(this.scene, w) : at || { x: e.x + Math.cos(ang) * 26, y: e.y + Math.sin(ang) * 26 };
    this.splat(F, p, m.x, m.y, ang, w ? w.depth + 0.6 : e.y + 2, { w });
    this.px.glow(m.x, m.y + HEIGHT, Math.min(F.R, 12) * 4, p[2], 90, 0.2, 0.6);
    if (!isLowQuality()) this.px.sparks(m.x, m.y, ang, 0.5, kind === 'captain' || kind === 'scatter' ? 4 : 2, 300, [p[3], p[2], p[1]], 0);
    if (kind === 'flak') this.px.smoke(m.x, m.y, 3, 0, 5);
  }
  splat(form, pal, x, y, ang, depth, o = {}) { this.splats.push({ form, pal, x, y, ang, depth, t: -1, ...o }); }

  kindOf(b, t) {
    if (t.g === this.scene.enemyBullets && b.isTinted) return BY_TINT.get(b.tintTopLeft) || t.kind;
    return t.kind;
  }
  // it hit: `at` is 'hero' | 'wall' | 'enemy'
  strike(b, at) {
    if (b === this.big.orb) return this.big.strike(b, at);
    const t = this.tag.get(b);
    if (!t || t.gen !== b._gen || (t.struck && !t.piercing) || t.at === this.clock) return;
    t.struck = true; t.end = at; t.at = this.clock;                       // the shipped game rings twice for one strike of a pellet
    const kind = this.kindOf(b, t), P = palOf(kind), v = b.body.velocity, ang = Math.hypot(v.x, v.y) > 1 ? Math.atan2(v.y, v.x) : t.ang, c = Math.cos(ang), s = Math.sin(ang), px = this.px;
    this.stats.strikes[at] = (this.stats.strikes[at] || 0) + 1;
    let x = b.x + c * t.nose, y = b.y + s * t.nose, depth = y + OVER + 6, on = null;
    if (at === 'hero') {
      // on his body, on the side it came from. The hit circles are wide: a round that caught him with its edge strikes his edge
      const p = this.scene.player, dx = p.x - b.x, dy = p.y - 4 - b.y, side = Phaser.Math.Clamp(dx * -s + dy * c, -15, 15);
      x = p.x + s * side - c * 13; y = p.y - 4 - c * side - s * 15; depth = p.y + 12; on = p;
      const big = HIT_OF[kind] === 'b';
      this.splat(HITS[big ? 'b' : 'm'], P, x, y, ang, depth, { on, ox: x - p.x, oy: y - p.y });
      px.sparks(x, y, ang + Math.PI, 0.95, big ? 9 : 6, 300, [0xffffff, P[3], P[2], P[1]], 0);
      px.glow(x, y + HEIGHT, big ? 66 : 50, P[2], 110, 0.22, 0.62);
    } else if (at === 'wall') {
      [x, y] = t.wall || this._face(b.x, b.y, c, s) || [b.x, b.y];
      if (!t.touched) this._touch(kind, x, y, ang);
    } else {
      // five pellets into one body are one great strike and four lesser ones
      const more = kind === 'pellet' && this.clock - (this.pelletAt ?? -1e9) < 50; if (kind === 'pellet' && !more) this.pelletAt = this.clock;
      this.splat(HITS[more ? 's' : HIT_OF[kind] || 'm'], P, x, y, ang, depth);
      px.sparks(x, y, kind === 'pellet' ? ang : ang + Math.PI, 0.9, more ? 3 : 6, kind === 'pellet' ? 420 : 280, [0xffffff, P[3], P[2], P[1]], 0);
      if (!more) px.glow(x, y + HEIGHT, 48, P[2], 100, 0.2, 0.62);
      if (kind === 'pellet') this.big.struckBy(b, x, y, ang);
    }
    if (!t.piercing) this._sink(b, t, kind, x, y, ang);
  }
  // a round breaking on a wall. The game ends it when its MIDDLE is inside; its nose has got there a little sooner, and the
  // strike belongs to the nose: `_round` calls this the moment the drawn nose meets the face
  _touch(kind, x, y, ang) {
    const P = palOf(kind), c = Math.cos(ang), s = Math.sin(ang), px = this.px, big = HIT_OF[kind] === 'b';
    this.splat(HITS[big ? 'wallb' : 'wall'], P, x, y, ang, y + 44);
    px.sparks(x, y, ang + Math.PI, 0.8, big ? 8 : 4, 260, [0xffffff, P[3], P[2], P[1]], 0);
    if (!isLowQuality()) px.smoke(x, y, big ? 3 : 1, 2, 5, 60);
    px.glow(x, y + 14, big ? 64 : 44, P[2], 100, 0.2, 0.62);
    px.scorch(x + c * 6, y + s * 6, big ? 20 : 11);
  }
  // what is left of it follows the nose in
  _sink(b, t, kind, x, y, ang) { const len = t.len || 0; if (len > 8) this.dying.push({ kind, x, y, ang, len, v: Math.max(1000, (b._speed || 600) * 1.7), t: -1, over: t.over }); }
  /** Where a round flying along (c, s) meets the face of the wall that (x, y) is inside of or about to enter. */
  _face(x, y, c, s, ahead = 0) {
    let best = null;
    for (const w of this.scene.walls.getChildren()) {
      if (!w.active) continue;
      const q = w.body, hw = (q ? q.width : w.displayWidth) / 2, hh = (q ? q.height : w.displayHeight) / 2, wx = q ? q.x + hw : w.x, wy = q ? q.y + hh : w.y;
      // slab test from behind the round
      const ox = x - c * 90, oy = y - s * 90, ax = c ? (wx - hw - ox) / c : -Infinity, bx = c ? (wx + hw - ox) / c : Infinity, ay = s ? (wy - hh - oy) / s : -Infinity, by = s ? (wy + hh - oy) / s : Infinity;
      if ((!c && Math.abs(ox - wx) > hw) || (!s && Math.abs(oy - wy) > hh)) continue;
      const near = Math.max(Math.min(ax, bx), Math.min(ay, by)), far = Math.min(Math.max(ax, bx), Math.max(ay, by));
      if (near > far || far < 90 || near > 90 + ahead || near < 0) continue;
      if (best == null || near < best) best = near;
    }
    return best == null ? null : [x + c * (best - 90), y + s * (best - 90)];
  }

  // ── time ──────────────────────────────────────────────────────────────────
  tick(delta) {
    const s = this.scene, dt = Math.min(50, delta) * Phaser.Math.Clamp(s.time.timeScale, 0.12, 1);
    this.clock += dt;
    let n = 0;
    for (const b of this.live) {
      const t = this.tag.get(b);
      if (b.active && b._gen === t.gen) { this.live[n++] = b; continue; }
      if (b._gen === t.gen && !t.struck && b.range > 0 && b.traveled >= b.range && t.seen) this._spent(b, t);
    }
    this.live.length = n;
    for (const q of this.splats) q.t = q.t < 0 ? (q.shown ? 0 : -1) : q.t + dt;
    for (const d of this.dying) if (d.shown) d.len -= (d.v * dt) / 1000;
    this.dying = this.dying.filter((d) => d.len > 5);
    this.big.tick(dt);
    this.px.update(dt);
  }
  _spent(b, t) {
    const kind = this.kindOf(b, t), P = palOf(kind), x = b.x + Math.cos(t.ang) * t.nose + t.sx, y = b.y + Math.sin(t.ang) * t.nose + t.sy;
    this.splat(FIZZ, P, x, y, t.ang, y + OVER);
    this.stats.strikes.spent = (this.stats.strikes.spent || 0) + 1;
  }

  // ── the picture ───────────────────────────────────────────────────────────
  _im() { let im = this.ims[this.nIm]; if (!im) { im = this.scene.add.image(0, 0, KEY).setName('f1-bolt'); this.ims.push(im); } this.nIm++; return im.setVisible(true).setBlendMode(0); }
  _pool(x, y, tint, a) {
    let im = this.pools[this.nPool]; if (!im) { im = this.scene.add.image(0, 0, KEY, 'pool').setBlendMode(ADD).setDepth(5).setScale(C).setOrigin(0, 0).setName('f1-pool'); this.pools.push(im); }
    this.nPool++;
    im.setPosition((Math.floor(x / C) - 10) * C, (Math.floor(y / C) - 5) * C).setTint(tint).setAlpha(a).setVisible(true);
  }
  /** An empty drawing at `depth`, for this frame. */
  gfx(depth) { let g = this.gs[this.nG]; if (!g) { g = this.scene.add.graphics().setName('f1-splat'); this.gs.push(g); } this.nG++; return g.clear().setVisible(true).setBlendMode(0).setDepth(depth); }
  /** Frame `i` of a flash or a hit, for this frame. */
  now(form, i, x, y, ang, pal, depth) { if (i < form.n) splat(this.gfx(depth), form, i, x, y, ang, pal); }
  hide(o) { if (o.visible) { this.undo.push(o); o.visible = false; } }
  back() { for (const o of this.undo) o.visible = true; this.undo.length = 0; }

  draw() {
    const s = this.scene;
    if (!s.sys.isVisible?.() && s.sys.settings.visible === false) return;
    this.back(); this.nIm = this.nPool = this.nG = 0;
    const low = isLowQuality(), ph = Math.floor(this.clock / 50) & 1;
    this._sort(s.children.list);
    for (const b of this.live) this._round(b, ph, low);
    for (const d of this.dying) { d.shown = true; setBolt(this._im(), d.kind, d.x, d.y, d.ang, d.len / C, ph).setDepth(d.y + (d.over ?? OVER)).setAlpha(1); }
    this.hero.draw(ph, low);
    this.warn.draw();
    this.big.draw(ph, low);
    this._splats();
    this.shine.draw(low);
    for (let i = this.nG; i < this.gs.length; i++) if (this.gs[i].visible) this.gs[i].clear().setVisible(false);
    for (let i = this.nIm; i < this.ims.length; i++) this.ims[i].visible = false;
    for (let i = this.nPool; i < this.pools.length; i++) this.pools[i].visible = false;
    if (this.nIm > this.stats.peak) this.stats.peak = this.nIm;
  }
  // one walk over everything in the room: what each picture is, by its texture, is worked out once per texture
  _sort(list) {
    const { hero, big } = this.found; hero.length = big.length = 0;
    for (const o of list) {
      if (!o.visible || !o.texture) continue;
      const key = o.texture.key; let k = SORT.get(key);
      if (k === undefined) SORT.set(key, (k = SHIPPED_FLASH.has(key) || key === 'muzzle' || key === 'muzzle-r4' ? 'gone' : key === 'grenade' ? 'big' : /^b2-spill|^b2r(\d?$|-)|^p2a3-cell/.test(key) ? 'hero' : ''));
      if (!k) continue;
      if (k === 'gone') this.hide(o); else this.found[k].push(o);
    }
  }
  _round(b, ph, low) {
    const t = this.tag.get(b);
    if (!b.active || !b.visible || b._gen !== t.gen) return;              // hidden by the game or by the layer that draws it (B2)
    this.hide(b);
    if (t.kind === 'shard') return this.big.missile(b, t, ph);
    const kind = this.kindOf(b, t), v = b.body.velocity, full = BOLT_LEN[KINDS[kind][0]] * C;
    let ang = t.homing ? b.rotation : t.ang, c = Math.cos(ang), s = Math.sin(ang);
    if (t.fresh) this._launch(b, t, c, s);
    if (t.homing) { t.jk = Math.max(0, 1 - (b.traveled || 0) / 170); t.jk *= t.jk; }
    t.seen = true;
    // from the barrel's line onto its own, by a straight way
    const gone = (b.x - t.x0) * c + (b.y - t.y0) * s, k = t.homing ? 0 : Math.max(0, 1 - gone / t.join);
    if (k) { ang = Math.atan2(s - t.jy / t.join, c - t.jx / t.join); c = Math.cos(ang); s = Math.sin(ang); }
    t.sx = t.homing ? t.hx * t.jk : t.jx * k; t.sy = t.homing ? t.hy * t.jk : t.jy * k;
    let x = b.x + c * t.nose + t.sx, y = b.y + s * t.nose + t.sy;
    const out = t.homing ? full : (x - t.mx) * c + (y - t.my) * s;
    if (out < 4) return;
    let len = Math.min(full, out);
    // the nose stops at a wall it is about to break on; the game kills the round when its middle gets there
    const f = t.homing ? null : this._face(b.x, b.y, c, s, t.nose);
    if (f) { const over = (x - f[0]) * c + (y - f[1]) * s; t.wall = f; if (over > 0) { x -= c * over; y -= s * over; len -= over; if (!t.touched) { t.touched = true; this._touch(kind, x, y, ang); } } }
    t.len = len; if (len < 6) return;
    setBolt(this._im(), kind, x, y, ang, len / C, ph).setDepth(y + (t.over = t.owner === 'player' ? 6 : OVER)).setAlpha(1);
    if (kind === 'pellet') this.big.pellet(b, t, x, y, ang, len, ph, low);
    const P = palOf(kind);
    if (!low) this._pool(x - c * full * 0.35, y - s * full * 0.35 + HEIGHT, P[2], kind === 'pellet' || kind === 'captain' || kind === 'flak' ? 0.34 : 0.24);
    this.stats.bolts++;
    // it sheds a grain of itself now and then
    if (!low && v && this.clock - (t.shed || 0) > 46 && gone > 40) { t.shed = this.clock; this.px.emit({ x: x - c * len + this.px.r(-3, 3), y: y - s * len + this.px.r(-3, 3), vx: c * 40, vy: s * 40, life: 130, ramp: [P[2], P[1], P[0]] }); }
  }
  // where it left the barrel, in the picture: `m` the mouth, `j` how far that lies off the round's own line
  _launch(b, t, c, s) {
    t.fresh = false; t.jx = t.jy = 0; t.join = JOIN; t.mx = t.x0; t.my = t.y0;
    t.hx = t.hy = 0;
    const w = this._gun(t.e);
    if (!w) return;
    const m = tipOf(this.scene, w);
    if (t.homing) { t.hx = m.x - t.x0 - c * t.nose; t.hy = m.y - t.y0 - s * t.nose; return; }
    const off = -(m.x - t.x0) * s + (m.y - t.y0) * c, k = Phaser.Math.Clamp(off, -52, 52);
    t.join = JOIN + Math.abs(k) * 2.5; t.jx = -s * k; t.jy = c * k; t.mx = m.x; t.my = m.y;
    if (Math.abs(k) > this.stats.joinMax) this.stats.joinMax = Math.abs(k);
  }
  _splats() {
    let n = 0;
    for (const q of this.splats) {
      const F = q.form; let f = 0, u = Math.max(0, q.t);
      while (f < F.n && u >= F.ms[f]) u -= F.ms[f++];
      if (f >= F.n) continue;
      this.splats[n++] = q; q.shown = true;
      if (q.w) { if (!q.w.active) continue; const m = tipOf(this.scene, q.w); q.x = m.x; q.y = m.y; q.depth = m.depth + 0.6; }
      if (q.held > f && this.hero.gun.visible) { q.x = this.hero.at.x; q.y = this.hero.at.y; }
      if (q.on) { q.x = q.on.x + q.ox; q.y = q.on.y + q.oy; q.depth = q.on.y + 12; }
      this.now(F, f, q.x, q.y, q.ang, q.pal, q.depth);
    }
    this.splats.length = n;
  }
}
