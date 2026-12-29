// M1 — MOTION & IMPACT (`?visualPilot=v2c&polish=p1&motion=m1`). OPT-IN PRESENTATION CANDIDATE, NOT A DEFAULT.
//
// New animations for the protagonist (dash, breathing, hit, melee, somersault, death) and for every ordinary enemy
// (hit flinch, breathing, a fall per role and per kind of kill), and one family of pixel effects under them. The
// audit that led here, with films of before and after: docs/evidence/motion-m1/README.md.
//
// HOW IT STAYS OUT OF THE FIGHT
//   DRAW-TIME POSES. The game's own sprites keep their texture, frame, scale and angle through every update. After
//   everything has run (POST_UPDATE) a pose is swapped onto the sprite for the render; before the next update
//   (PRE_UPDATE) it is put back exactly. Physics, AI, gait, hitboxes and every other seam only ever see the original.
//   CLOAKING. Where an effect replaces a shipped one, the shipped code STILL RUNS, with what it creates made
//   invisible: the same particles are emitted, so the same `Math.random` numbers are drawn and a seeded fight is
//   tick-for-tick the same with and without this layer. M1 itself draws only from private generators.
//   INNERMOST. The `fx` functions are patched the moment `scene.fx` is assigned, before P2-A and B2 wrap them, so
//   anything those approved layers claim never reaches this one.
// `GameScene.js` is frozen and is not edited: `armMotion` (called once by PreloadScene) subscribes to that scene's own
// start / create / shutdown events.
//
// NOT TOUCHED: Vader, the Shock Captain, the Super, weapon fire and bullet impacts, the camera's own moves, arenas.
import Phaser from 'phaser';
import { PLAYER } from '../config.js';
import { isMotionM1 } from './debug.js';
import { isLowQuality } from './FX.js';
import { M1Fx, RAMPS, CELL } from './m1Fx.js';
import { paintMotion, HERO, FALLS, FALL_FRAMES, FALL_VIEWS, readFrame } from './m1Paint.js';
import { M1H } from './m1HeroPaint.js';
import { blastSize } from './m1FxPaint.js';
import { prng } from './m1Pixels.js';

const EV = Phaser.Scenes.Events, TAU = Math.PI * 2;
const JETTAIL = [0xbdf6ff, 0x59c8ff, 0x2f86d8, 0x1f5f9f, 0x1a4676];
const HOX = (M1H.ox + 12) * 4, HOY = (M1H.oy + 13) * 4;      // where the approved frame's centre sits on an M1 frame
// what a super pellet, a super pop or a nemesis move asks for: those looks are approved or out of scope
const KEEP_BLAST = new Set([1.5, 1.1, 2.6, 1.4, 1.2]);
export const M1 = {
  dash: { launchMs: 42, beatMs: 52, brakeMs: [70, 60], ghostMs: 62, ghosts: 3 },
  hurt: { snapMs: 70, ms: 170, whiteMs: 34 },
  idle: [560, 150, 430, 150],                                 // base, helmet down, shoulders down, helmet up
  death: [80, 100, 90, 90, 170, 260],                         // then the last frame holds
  slam: [130, 110],
  enemyHit: { snapMs: 60, ms: 135, whiteMs: 34 },
  corpse: { ms: 5200, thinMs: 110, max: 12 },
  shot: { drawnMs: 12, snapMs: 50, holdMs: 100, ms: 130, long: 1.6 },      // an enemy's own shot; `long` for the Marksman's rifle
  emergeMs: 230,
};

// the shipped reward washes, by colour -> the edge each one lights
const REWARDS = new Map([
  [0x40ff80, '-green'], [0x50ff96, '-green'],                       // wave clear, room clear
  [0x28ff78, '-green'], [0x32dc64, '-green'], [0x3cff78, '-green'],  // door open, exit open, stealth kill
  [0x3cc8ff, '-cyan'], [0xdca03c, '-amber'],                        // healed, weapon found
]);

let ctl = null;
/** Called once from PreloadScene after the approved art is painted. No-op without the flag. */
export function armMotion(preload) {
  if (!isMotionM1()) return;
  paintMotion(preload);
  const gs = preload.scene.get('Game');
  if (!gs || gs.__m1armed) return;
  gs.__m1armed = true;
  const E = gs.sys.events;
  E.on(EV.START, () => { ctl = new Motion(gs); });
  E.on(EV.CREATE, () => ctl?.ready());
  E.on(EV.SHUTDOWN, () => { ctl?.end(); ctl = null; });
  // two scene helpers whose shipped picture this layer replaces, patched once on the instance
  const proto = Object.getPrototypeOf(gs);
  gs.spawnBloodSplatter = function (x, y) {
    if (!ctl || !ctl.dead) return proto.spawnBloodSplatter.call(this, x, y);
    const rt = this.decalRT; this.decalRT = { draw() {} };                      // same draws of Math.random, nothing baked
    try { return proto.spawnBloodSplatter.call(this, x, y); } finally { this.decalRT = rt; }
  };
  gs._spawnDeathGlow = function (...a) { return ctl?.dead ? ctl.cloak(() => proto._spawnDeathGlow.apply(this, a)) : proto._spawnDeathGlow.apply(this, a); };
  gs._meleeLungeTrail = function (dir, finisher) { if (!ctl) return proto._meleeLungeTrail.call(this, dir, finisher); ctl.onLunge(dir, finisher); return ctl.cloak(() => proto._meleeLungeTrail.call(this, dir, finisher)); };
  gs.performMeleeLand = function (...a) { if (ctl) ctl.melee = { dir: a[0], stage: a[1], finisher: a[2] }; try { return proto.performMeleeLand.apply(this, a); } finally { if (ctl) ctl.melee = null; } };
}

class Motion {
  constructor(scene) {
    this.scene = scene; this.clock = 0; this.rnd = prng(0x51a7);
    this.dead = null; this.hitOn = null; this.melee = null; this.dashing = null; this.pHurt = null; this.lastBlast = null; this.playerDead = false;
    this.bodies = []; this.pieces = []; this.freeImgs = []; this.saved = []; this.enemyData = new WeakMap();
    this.stats = { hero: {}, flinch: 0, breathe: 0, emerge: 0, falls: {}, cloaked: 0, restores: 0, foreign: 0, flashesSwallowed: 0 };
    const on = (ev, fn) => { scene.events.on(ev, fn); this.off.push(() => scene.events.off(ev, fn)); };
    this.off = [];
    // the scene's own handlers register later, in create(): these run BEFORE them and only set context
    on('player-dash', () => { this._catch('dash'); });
    on('player-hurt', (amt, dir) => { this.pHurt = { dir }; });
    on('player-dead', () => { this.playerDead = true; });
    on('enemy-hit', (e) => { this.hitOn = e; });
    on('enemy-died', (e) => { if (!e.isChampion) this.dead = this._snapshot(e); });
    on(EV.PRE_UPDATE, () => this.restore());
    on(EV.POST_UPDATE, (t, d) => this.early(d));                                  // after physics, before every other layer
    this._watchFx();
    this._watchCamera();
    this._watchImages();
  }

  // ── seams ────────────────────────────────────────────────────────────────
  // `scene.fx` is assigned at the top of create(): patch it as it arrives, so later wrappers stack on top of us
  _watchFx() {
    const s = this.scene;
    Object.defineProperty(s, 'fx', { configurable: true, enumerable: true, get: () => undefined, set: (v) => {
      Object.defineProperty(s, 'fx', { configurable: true, enumerable: true, writable: true, value: v });
      if (v) this._patchFx(v);
    } });
  }
  _patchFx(fx) {
    this.fx = fx; const me = this;
    const wrap = (k, fn) => { const o = fx[k]; if (typeof o === 'function') fx[k] = fn(o); };
    wrap('hitFlash', (o) => function (spr) { me._flashed(spr); return o.call(this, spr); });
    wrap('dustPuff', (o) => function (x, y) { if (!me.px) return o.call(this, x, y); if (!isLowQuality()) me._step(x, y); return me.cloak(() => o.call(this, x, y)); });
    wrap('explosion', (o) => function (x, y, scale = 1.5) {
      if (!me.px || (KEEP_BLAST.has(scale) && !me.dead)) return o.call(this, x, y, scale);
      me.lastBlast = { x, y, at: me.clock };
      if (!(me.dead && me.dead.fell)) me.px.blast(x, y, scale <= 1 ? 'S' : scale < 1.9 ? 'M' : 'L');
      return me.cloak(() => o.call(this, x, y, scale));
    });
    const sameSpot = (x, y) => me.lastBlast && me.lastBlast.at === me.clock && Math.abs(me.lastBlast.x - x) < 1 && Math.abs(me.lastBlast.y - y) < 1;
    wrap('burst', (o) => function (x, y, color, count) {
      if (!me.px) return o.call(this, x, y, color, count);
      const D = me.dead, H = me.hitOn, P = me.scene.player;
      if (sameSpot(x, y) || me.melee || (D && x === D.x && y === D.y)) return me.cloak(() => o.call(this, x, y, color, count));
      if (H && color === 'red' && x === H.x && y === H.y) { me._gash(H, count); return me.cloak(() => o.call(this, x, y, color, count)); }
      if ((me.pHurt || me.playerDead) && P && x === P.x && y === P.y) return me.cloak(() => o.call(this, x, y, color, count));
      return o.call(this, x, y, color, count);
    });
    wrap('burstDir', (o) => function (...a) { return me.px && me.melee ? me.cloak(() => o.apply(this, a)) : o.apply(this, a); });
    wrap('impactRing', (o) => function (x, y, ...r) { return me.px && (me.melee || sameSpot(x, y)) ? me.cloak(() => o.call(this, x, y, ...r)) : o.call(this, x, y, ...r); });
    wrap('bladeArc', (o) => function (x, y, ang, radius, stage) { if (!me.px || !me.melee) return o.call(this, x, y, ang, radius, stage); me._slash(x, y, ang, radius, stage); return me.cloak(() => o.call(this, x, y, ang, radius, stage)); });
    wrap('slamShockwave', (o) => function (x, y, radius) { if (!me.px || !me.melee) return o.call(this, x, y, radius); me._slam(x, y, radius); return me.cloak(() => o.call(this, x, y, radius)); });
  }
  /** Run a shipped effect as it was, invisibly: what it adds is hidden, what it emits is moved out of the world. */
  cloak(fn) {
    const dl = this.scene.sys.displayList, own = Object.prototype.hasOwnProperty.call(dl, 'add'), prev = dl.add, got = [];
    const em = this.emitters ||= Object.values(this.fx || {}).filter((o) => o && typeof o.emitParticleAt === 'function' && Array.isArray(o.alive)), n = em.map((e) => e.alive.length);
    dl.add = function (c, ...r) { got.push(c); return prev.call(this, c, ...r); };
    this.stats.cloaked++;
    try { return fn(); } finally {
      if (own) dl.add = prev; else delete dl.add;
      for (const o of got.flat()) o?.setVisible?.(false);
      em.forEach((e, i) => { for (let j = n[i]; j < e.alive.length; j++) e.alive[j].x += 1e6; });
    }
  }
  // the dash handler draws its streak and first ghost inline: hide what is added until our own late listener runs
  _catch(what) {
    const dl = this.scene.sys.displayList, own = Object.prototype.hasOwnProperty.call(dl, 'add'), prev = dl.add, got = [];
    dl.add = function (c, ...r) { got.push(c); return prev.call(this, c, ...r); };
    this.dashing = { what, done: () => { if (own) dl.add = prev; else delete dl.add; for (const o of got.flat()) o?.setVisible?.(false); } };
  }
  _watchCamera() {
    const cam = this.scene.cameras.main, me = this, o = cam.flash;
    cam.flash = function (ms, r, g, b, ...rest) {
      // the shipped full-screen washes for a dash, a hit, the finisher and a death; every other flash is someone else's
      const mine = me.dashing || me.pHurt || me.playerDead || (me.melee?.finisher && ms === 140);
      if (mine) { me.stats.flashesSwallowed++; return this; }
      // a reward (wave or room cleared, door open, healed, armed) lights the edges in its own colour: WAVE CLEAR! fires
      // on the last kill of the wave, and a whole-screen wash hid exactly the fall he was watching
      const reward = REWARDS.get((r << 16) | (g << 8) | b);
      if (reward && me.edges) { me._rewardEdge(reward); me.stats.flashesSwallowed++; return this; }
      return o.call(this, ms, r, g, b, ...rest);
    };
  }
  // the timed ghosts of a dash or lunge: solid copies of the player's own frame at the player's own spot
  _watchImages() {
    const add = this.scene.add, me = this, o = add.image;
    add.image = function (x, y, key, frame) {
      const im = o.call(this, x, y, key, frame), P = me.scene.player;
      if (P && (P.isDashing || P.isMeleeLunging) && key === P.texture?.key && x === P.x && y === P.y) im.setVisible(false);
      return im;
    };
    this.off.push(() => { delete add.image; });
  }

  // ── life of a run ────────────────────────────────────────────────────────
  ready() {
    const s = this.scene;
    this.px = new M1Fx(s);
    this.room = s.decalRT;
    const on = (ev, fn) => { s.events.on(ev, fn); this.off.push(() => s.events.off(ev, fn)); };
    // these run AFTER the scene's handlers
    on('player-dash', () => { this.dashing?.done(); this.dashing = null; this.onDash(); });
    on('player-hurt', (amt, dir) => { this.pHurt = null; this.onHurt(amt, dir); });
    on('player-dead', () => { this.playerDead = false; this.onDeath(); });
    on('enemy-hit', () => { this.hitOn = null; });
    on('enemy-died', () => { const d = this.dead; this.dead = null; if (d) this.fall(d); });
    on('player-melee-land', (dir, stage, fin) => { if (fin) this.slamAt = this.clock; });
    on(EV.POST_UPDATE, (t, d) => this.late(d));
    this.edges = ['top', 'bottom', 'left', 'right'].map((k, i) => s.add.image(0, 0, i < 2 ? 'm1-edge-h' : 'm1-edge-v').setScrollFactor(0).setDepth(1970).setVisible(false).setName(`m1-edge-${k}`));
    this.hero = { dashAt: -1e9, dashEnd: -1e9, was: false, hurtAt: -1e9, hurtDir: 0, deadAt: null, ghosts: 0, ghostAt: 0, idleT: 0 };
    this.slamAt = -1e9; this.edgeAt = -1e9;
  }
  end() {
    for (const f of this.off) f();
    this.off.length = 0;
    this.px?.destroy();
    this.saved.length = 0; this.bodies.length = this.pieces.length = this.freeImgs.length = 0;   // the display list destroys the images
    // an unset `fx` watcher must not outlive the run
    const d = Object.getOwnPropertyDescriptor(this.scene, 'fx');
    if (d && d.set) Object.defineProperty(this.scene, 'fx', { configurable: true, enumerable: true, writable: true, value: undefined });
  }

  // ── draw-time swaps ──────────────────────────────────────────────────────
  // `was` = the sprite as the game left it; `put` = as it was drawn. Input handlers and timers can touch a sprite
  // BETWEEN frames, so on the way back a value is only returned if it is still the one that was drawn: anything set
  // since stands.
  _look(o) {
    return { tex: [o.texture, o.frame], org: [o._displayOriginX, o._displayOriginY], flip: [o.flipX], ang: [o.angle], sx: [o.scaleX], sy: [o.scaleY], crop: [o.isCropped],
      tint: [o.tintFill, o.tintTopLeft, o.tintTopRight, o.tintBottomLeft, o.tintBottomRight] };
  }
  _save(o) { this.saved.push({ o, was: this._look(o), put: null }); }
  _seal() { for (const s of this.saved) s.put = this._look(s.o); }
  restore() {
    // last saved first: a sprite saved twice in a frame goes back to its first state
    for (let i = this.saved.length - 1; i >= 0; i--) {
      const { o, was, put } = this.saved[i];
      if (!o.scene) continue;
      const mine = put && this._look(o), same = (k) => !put || put[k].every((v, j) => v === mine[k][j]);
      if (same('tex')) { o.texture = was.tex[0]; o.frame = was.tex[1]; } else this.stats.foreign++;
      if (same('org')) { o._displayOriginX = was.org[0]; o._displayOriginY = was.org[1]; }
      if (same('flip')) o.flipX = was.flip[0];
      if (same('ang')) o.angle = was.ang[0];
      if (same('sx')) o.scaleX = was.sx[0];
      if (same('sy')) o.scaleY = was.sy[0];
      if (same('crop')) o.isCropped = was.crop[0];
      if (same('tint')) [o.tintFill, o.tintTopLeft, o.tintTopRight, o.tintBottomLeft, o.tintBottomRight] = was.tint;
      this.stats.restores++;
    }
    this.saved.length = 0;
  }

  // ═════════════════════════════════════════════════════════════════════════
  // THE PROTAGONIST
  // ═════════════════════════════════════════════════════════════════════════
  onDash() {
    const P = this.scene.player, H = this.hero, a = P.dashAngle, bx = -Math.cos(a), by = -Math.sin(a);
    H.dashAt = this.clock; H.was = true; H.ghosts = 0; H.ghostAt = this.clock + 45;
    // ignition: a cyan pool on the deck, dust thrown behind him, a short ring, and the pack's first cough
    this.px.glow(P.x, P.y + 14, 84, 0x3fb4ff, 170, 0.2);
    this.px.dust(P.x, P.y + 30, 10, 190, Math.atan2(by, bx), 0.75);
    this.px.dust(P.x, P.y + 32, 5, 80);
    this.px.ring(P.x, P.y + 26, { r0: 14, r1: 54, ms: 200, w: 1, ramp: [0xd9fbff, 0x7fe8ff, 0x2f7fb0, 0x24506e], squash: 0.6 });
    this.px.sparks(P.x + bx * 18, P.y + by * 18, Math.atan2(by, bx), 0.5, 7, 330, RAMPS.jet, 12);
  }
  onHurt(amt, dir) {
    const P = this.scene.player, H = this.hero;
    H.hurtAt = this.clock; H.hurtDir = typeof dir === 'number' ? dir : P.facing + Math.PI;
    this.edgeCol = null; this.edgeAt = this.clock; this.edgeDir = typeof dir === 'number' ? dir : null; this.edgeK = Math.min(1, 0.55 + (amt || 0) / 500);
    if (P.hp > 0) { this.px.blood(P.x, P.y - 4, H.hurtDir, 5, RAMPS.blood, 150); this.px.sparks(P.x - Math.cos(H.hurtDir) * 14, P.y - Math.sin(H.hurtDir) * 14, H.hurtDir + Math.PI, 0.9, 5, 190); }
  }
  onDeath() {
    const P = this.scene.player, H = this.hero, d = H.hurtDir, c = Math.cos(d);
    H.deadAt = this.clock; H.deadT = 0; H.deadFlip = c > 0;                          // painted falling left
    this.edgeCol = null; this.edgeAt = this.clock; this.edgeDir = null; this.edgeK = 1.6;
    this.px.blood(P.x, P.y - 4, d, 14, RAMPS.blood, 230, 0.8);
    const w = this.scene._p1Player?.weapon;
    if (w) this._throw(w.texture.key, w.originX, w.originY, P.x, P.y, d + Math.PI, 85, 1e9);
  }
  onLunge(dir, finisher) {
    const P = this.scene.player;
    this.hero.ghosts = finisher ? 1 : 0; this.hero.ghostAt = this.clock;
    this.px.dust(P.x, P.y + 30, finisher ? 9 : 6, 150, dir + Math.PI, 0.7);
  }
  _flashed(spr) { if (spr) { const d = this._data(spr); d.flashAt = this.clock; } }
  _step(x, y) { this.px.emit({ x: x + this.px.r(-6, 6), y: y + 14, vx: this.px.r(-12, 12), vy: this.px.r(-4, 4), vz: this.px.r(10, 24), drag: 3, life: this.px.r(200, 320), ramp: RAMPS.dust, size: 2, end: 1, floor: true }); }

  // back at the door after a death: he comes down on the pack, and the old body's gun is gone
  _respawned(P) {
    for (const b of this.bodies) if (b.life > 1e8 && b.weapon) { b.life = 0; b.t = M1.corpse.thinMs * 4; }
    this.slamAt = this.clock;
    this.px.glow(P.x, P.y + 20, 90, 0x3fb4ff, 420, 0.18);
    this.px.ring(P.x, P.y + 28, { r0: 14, r1: 84, ms: 420, w: 1.6, ramp: RAMPS.jet, squash: 0.6 });
    this.px.dust(P.x, P.y + 30, 14, 170);
  }

  /** Which frame he shows now: { f, flip, hop, hide } or null to leave his own. */
  _heroPose() {
    const P = this.scene.player, H = this.hero, c = this.clock, cs = Math.cos;
    if (!P.alive) {
      if (H.deadAt == null) return null;
      let t = H.deadT, i = 0;
      while (i < M1.death.length && t >= M1.death[i]) t -= M1.death[i++];
      const slide = Math.min(1, H.deadT / 420), sg = H.deadFlip ? 1 : -1;
      return { f: `death-${Math.min(6, i)}`, flip: H.deadFlip, dx: Math.round((1 - (1 - slide) * (1 - slide)) * 4) * CELL * sg, hop: i === 2 || i === 3 ? CELL : 0, kind: 'death' };
    }
    if (H.deadAt != null) { H.deadAt = null; this._respawned(P); }
    const view = (a) => (Math.abs(cs(a)) >= 0.5 ? 'side' : Math.sin(a) > 0 ? 'front' : 'back');
    // melee: the finisher turns him over, the first two casts put his weight behind the blade
    if (P._meleeAnimT > 0 && P._meleeAnimStage >= 3 && c - this.slamAt > 400) {
      const mp = P._meleeProgress(), k = Math.min(7, Math.floor((P._meleeFlipRad(mp) / TAU) * 8 + 1e-6)), left = cs(P._meleeCastDir) < 0;
      return { f: `flip-${k}`, flip: left, hop: Math.round((Math.sin(mp * Math.PI) * 26) / CELL) * CELL, kind: 'flip' };
    }
    const sl = c - this.slamAt;
    if (sl < M1.slam[0] + M1.slam[1] && !P.isDashing) return { f: sl < M1.slam[0] ? 'slam-0' : 'slam-1', flip: cs(P._meleeCastDir ?? 0) < 0, hop: 0, kind: 'slam' };
    if (P._meleeAnimT > 0) {
      const d = P._meleeCastDir, v = view(d), off = P._meleeBladeOffset() / 1.35, flip = v === 'side' && cs(d) < 0;
      // blade offset > 0 is clockwise on screen: below him facing right, above him facing left
      const s = v === 'side' ? (flip ? -off : off) : off;
      const f = v === 'side' ? (s > 0.4 ? 'low' : s < -0.4 ? 'high' : 'mid') : Math.abs(s) < 0.4 ? 'mid' : (s > 0) === (v === 'front') ? 'l' : 'r';
      return { f: `melee-${v}-${f}`, flip, hop: 0, kind: 'melee' };
    }
    if (P.isDashing || H.was) {
      const a = P.dashAngle, v = view(a), flip = v === 'side' && cs(a) < 0;
      if (P.isDashing) { const t = c - H.dashAt; return { f: `dash-${v}-${t < M1.dash.launchMs ? 0 : 1 + (Math.floor(t / M1.dash.beatMs) & 1)}`, flip, hop: t < M1.dash.launchMs ? 0 : CELL * 2, kind: 'dash', fly: t >= M1.dash.launchMs }; }
      const t = c - H.dashEnd, moving = Math.hypot(P.body.velocity.x, P.body.velocity.y) > 120;
      if (t < M1.dash.brakeMs[0]) return { f: `dash-${v}-3`, flip, hop: 0, kind: 'brake' };
      if (t < M1.dash.brakeMs[0] + M1.dash.brakeMs[1] && !moving) return { f: `dash-${v}-4`, flip, hop: 0, kind: 'brake' };
      H.was = false;
    }
    const ht = c - H.hurtAt;
    if (ht < M1.hurt.ms) {
      const base = P.anims?.currentAnim?.key || '', v = base.endsWith('back') ? 'back' : base.endsWith('front') ? 'front' : 'side', i = ht < M1.hurt.snapMs ? 0 : 1, push = cs(H.hurtDir) >= 0 ? 1 : -1;
      if (v !== 'side') return { f: `hurt-${v}-${i}`, flip: push < 0, hop: 0, kind: 'hurt' };
      const facing = P.flipX ? -1 : 1;
      return { f: `hurt-side-${push === facing ? 'f' : 'b'}-${i}`, flip: P.flipX, hop: 0, kind: 'hurt' };
    }
    const key = P.anims?.currentAnim?.key || '';
    if (key.startsWith('mando-idle')) {
      let t = H.idleT % 1290, i = 0;
      while (t >= M1.idle[i]) t -= M1.idle[i++];
      if (!i) return { f: null, kind: 'idle', drop: 0 };
      return { f: `idle-${key.slice(11)}-${i}`, flip: P.flipX, hop: 0, kind: 'idle', drop: i >= 2 ? CELL : 0 };
    }
    return null;
  }

  // POST_UPDATE, first: the clock, then the hero's frame, so the shield's edge light (B2) follows the pose he shows
  early(delta) {
    const s = this.scene, P = s.player;
    if (!this.px || !P?.scene) return;
    // these live only while one event is being handled; a handler that threw must not leave the next frame cloaked
    if (this.dashing) { this.dashing.done(); this.dashing = null; }
    this.pHurt = this.hitOn = this.dead = null; this.playerDead = false;
    const scale = Phaser.Math.Clamp(s.time.timeScale, 0.12, 1), dt = Math.min(50, delta) * scale;
    this.dt = dt; this.clock += dt;
    if (this.room !== s.decalRT) { this.room = s.decalRT; this._clearBodies(); this.px.forget(); }
    const H = this.hero;
    if (P.isDashing) { H.was = true; H.dashEnd = this.clock; }
    if (!P.alive) H.deadT = (H.deadT || 0) + Math.min(50, delta) * Math.max(0.5, scale);
    H.idleT = (P.anims?.currentAnim?.key || '').startsWith('mando-idle') ? H.idleT + dt : 0;
    const p = this.pose = this._heroPose();
    if (!p) { if (P.alive && P.tintFill) this._whiteOff(P, M1.hurt.whiteMs); return; }
    this._save(P);
    P.angle = 0; P.setScale(1);
    if (P.tintFill && this.clock - (this._data(P).flashAt ?? -1e9) > M1.hurt.whiteMs) P.clearTint();
    if (!p.f) return;
    const h = HERO[p.f], tex = s.textures.get(h.key);
    P.texture = tex; P.frame = tex.get(h.i);
    P._displayOriginX = HOX - (p.dx || 0); P._displayOriginY = HOY + (p.hop || 0); P.flipX = !!p.flip;
    this.stats.hero[p.kind] = (this.stats.hero[p.kind] || 0) + 1;
  }
  _whiteOff(o, ms) { if (this.clock - (this._data(o).flashAt ?? -1e9) > ms) { this._save(o); o.clearTint(); } }

  // POST_UPDATE, last: everything that follows other layers' work
  late(delta) {
    const s = this.scene, P = s.player;
    if (!this.px || !P?.scene) return;
    this._heroExtras(P);
    this._enemies();
    this._bodies(this.dt);
    this._edges();
    this._seal();
    this.px.update(this.dt);
    for (const b of this.px.blasts) this._underTheFight(b);
  }
  // A fireball sorts by its own place on the floor, but never over what he has to read: himself, a live enemy or a
  // round in flight. Anything of those inside it is drawn on top of it.
  _underTheFight(b) {
    const s = this.scene, R = (blastSize(b.k) / 2) * CELL;
    let z = b.y + 24;
    const under = (o, pad) => { if (Math.abs(o.x - b.x) < R + pad && Math.abs(o.y - b.y) < R + pad) z = Math.min(z, Math.min(o.y, o.depth > 30 ? o.depth : o.y) - 2); };
    if (s.player.alive) under(s.player, 24);
    for (const e of s.enemies.getChildren()) if (e.alive) under(e, 24);
    for (const g of s.hostileBullets) for (const q of g?.getChildren?.() || []) if (q.active) under(q, 12);
    b.img.setDepth(Math.max(35, z));                                                    // 35: the shipped blast's own depth
  }
  _heroExtras(P) {
    const H = this.hero, p = this.pose, w = this.scene._p1Player?.weapon, c = this.clock;
    if (w && p) {
      if (p.kind === 'dash' && p.fly && !(P._wKickT > 0) && !(P._fireAnimTimer > 0)) w.setAlpha(0);       // both hands on the flight
      else if (p.kind === 'flip') w.y -= p.hop;
      else if (p.drop) w.y += p.drop;
    }
    if (P.isDashing) {
      const a = P.dashAngle, bx = -Math.cos(a), by = -Math.sin(a), n = Math.max(1, Math.round(this.dt / 5)), v = P.body.speed || 900;
      const side = Math.abs(Math.cos(a)) >= 0.5, two = !side, back = Math.atan2(by, bx), launch = this.clock - H.dashAt < M1.dash.launchMs;
      const nx = P.x + bx * 30, ny = P.y + by * 26 + (side ? -20 : by > 0 ? 2 : -30), len = launch ? 60 : this.px.r(34, 50);
      if (two) { this.px.flame(nx - 13, ny, back, len, 2.2); this.px.flame(nx + 13, ny, back, len, 2.2); } else this.px.flame(nx, ny, back, len, 2.8);
      for (let i = 0; i < n; i++) {
        // the plume is laid along this frame's travel, so it is a stream at any frame rate
        const u = (i + this.rnd()) / n, d = len * 0.7 + (v * this.dt * u) / 1000, off = two ? (i & 1 ? 13 : -13) : 0, j = this.px.r(-7, 7);
        this.px.emit({ x: nx + bx * d + off - by * j, y: ny + by * d + bx * j, vx: bx * this.px.r(30, 130) - by * j * 5, vy: by * this.px.r(30, 130) + bx * j * 5, life: this.px.r(120, 270), ramp: JETTAIL, size: this.rnd() < 0.45 ? 2 : 1, end: 1 });
      }
      if (this.rnd() < 0.55) this.px.dust(P.x + bx * 20, P.y + 32, 1, 60, Math.atan2(by, bx), 0.9);
    }
    if ((P.isDashing || P.isMeleeLunging) && H.ghosts < (P.isDashing ? M1.dash.ghosts : 3) && c >= H.ghostAt) { H.ghostAt = c + M1.dash.ghostMs; H.ghosts++; this._ghost(P); }
    if (p?.kind === 'brake' && c - H.dashEnd < M1.dash.brakeMs[0]) { const a = P.dashAngle; this.px.dust(P.x + Math.cos(a) * 16, P.y + 32, 2, 120, a, 0.6); }
    if (!P.alive && H.deadAt != null) {
      P.glowRing?.setVisible(false);
      const t = H.deadT, sg = H.deadFlip ? 1 : -1;
      if (!H.landed && t > 360) { H.landed = true; this.px.dust(P.x + sg * 16, P.y + 32, 14, 130); this.px.puddle(P.x + sg * 34, P.y + 34, 20); this.px.glow(P.x, P.y + 20, 60, 0x3fb4ff, 200, 0.12); }
      if (H.landed && !H.pool && t > 900) { H.pool = true; this.px.puddle(P.x + sg * 36, P.y + 34, 30); }
      // the pack coughs itself out
      if (t > 420 && t < 2600 && this.rnd() < 0.16) this.px.sparks(P.x + sg * 24, P.y + 20, -Math.PI / 2, 1.2, 2, 150, RAMPS.jet, 6);
      if (t > 420 && this.rnd() < 0.12) this.px.smoke(P.x + sg * 24, P.y + 20, 1, 6, 6);
    } else if (H.landed || H.pool) { H.landed = H.pool = false; P.glowRing?.setVisible(true); }
    else if (P.alive && P.glowRing && !P.glowRing.visible) P.glowRing.setVisible(true);
  }
  // an afterimage: his own pose in one flat colour, stepping down twice and gone; crisp, never a fade
  _ghost(P) {
    const g = this._img(P.texture.key, P.frame.name);
    g.setPosition(P.x, P.y).setFlipX(P.flipX).setScale(P.scaleX, P.scaleY).setDepth(P.y - 2).setAlpha(0.5).setTintFill(0x2b8fd0);
    g._displayOriginX = P._displayOriginX; g._displayOriginY = P._displayOriginY;
    this.pieces.push({ img: g, y: P.y, t: 0, life: 210 });
  }
  _rewardEdge(col) {
    if (this.edgeCol == null && this.clock - this.edgeAt < (this.edgeK > 1 ? 700 : 210)) return;      // a hit's own light comes first
    this.edgeCol = col; this.edgeAt = this.clock; this.edgeDir = null; this.edgeK = 0.5;
  }
  _edges() {
    const t = this.clock - this.edgeAt, ms = this.edgeCol != null ? 420 : this.edgeK > 1 ? 700 : 210, cam = this.scene.cameras.main;
    for (const [i, e] of this.edges.entries()) {
      if (t >= ms) { if (e.visible) e.setVisible(false); continue; }
      // which side it came from: a shot travelling right (+x) lights the LEFT edge
      const nx = [0, 0, -1, 1][i], ny = [-1, 1, 0, 0][i], dot = this.edgeDir == null ? 1 : -(Math.cos(this.edgeDir) * nx + Math.sin(this.edgeDir) * ny);
      const a = Math.min(1, this.edgeK) * (this.edgeDir == null ? 1 : dot > 0.35 ? 1 : 0.22) * (t < ms * 0.35 ? 1 : t < ms * 0.7 ? 0.6 : 0.3);
      const key = `m1-edge-${i < 2 ? 'h' : 'v'}${this.edgeCol || ''}`;
      if (e.texture.key !== key) e.setTexture(key);
      const W = cam.width, h = cam.height, out = this.edgeCol != null ? 52 : 8;                 // a reward is a rim of light, not a wall
      e.setOrigin(i === 3 ? 1 : 0, i === 1 ? 1 : 0).setFlip(i === 3, i === 1).setPosition(i === 3 ? W + out : -out, i === 1 ? h + out : -out).setAlpha(a * 0.85).setVisible(true);
    }
  }

  // ═════════════════════════════════════════════════════════════════════════
  // MELEE
  // ═════════════════════════════════════════════════════════════════════════
  _slash(x, y, ang, radius, stage) {
    const fin = stage >= 3;
    this.px.arc(x, y, ang, { radius: fin ? radius * 1.05 : radius, dir: stage === 2 ? 1 : -1, span: fin ? Math.PI * 1.7 : Math.PI * 0.95, thick: fin ? 6.2 : 4.6, sweep: fin ? 110 : 85, fade: fin ? 190 : 140 });
    if (!fin) { this.px.dust(x + Math.cos(ang) * 20, y + 30, 6, 130, ang, 0.8); this.px.glow(x + Math.cos(ang) * 40, y + Math.sin(ang) * 40, 74, 0x3fb4ff, 130, 0.13); }
    // sparks off the blade's edge as it passes
    for (let i = 0; i < (fin ? 14 : 7); i++) { const a = ang + this.px.r(-1.2, 1.2) * (fin ? 2 : 1); this.px.emit({ x: x + Math.cos(a) * radius, y: y + Math.sin(a) * radius, z: 4, vx: Math.cos(a) * this.px.r(40, 160), vy: Math.sin(a) * this.px.r(40, 160), life: this.px.r(120, 280), ramp: RAMPS.jet, size: 1, end: 1, drag: 3, delay: this.px.r(0, 80) }); }
  }
  _slam(x, y, radius) {
    this.px.glow(x, y + 16, radius * 0.8, 0x59c8ff, 220, 0.24);
    this.px.ring(x, y + 14, { r0: 20, r1: radius, ms: 330, w: 2.8, ramp: [0xffffff, 0xd9fbff, 0x7fe8ff, 0x2f9fe0, 0x1b5fa8] });
    this.px.ring(x, y + 14, { r0: 12, r1: radius * 1.12, ms: 430, w: 1.6, ramp: [0x7fe8ff, 0x2f9fe0, 0x1b5fa8, 0x153f73], delay: 70 });
    this.px.dust(x, y + 26, 22, 300);
    this.px.chips(x, y + 18, 16, [0x8d99a6, 0x5d6672, 0x3b424c, 0x262b32], 260);
    this.px.sparks(x, y + 14, 0, Math.PI, 12, 330, RAMPS.jet, 4);
    this._cracks(x, y + 16, radius * 0.62);
  }
  // the deck breaks: jagged cell lines from the epicentre, baked
  _cracks(x, y, r) {
    this.px._bake((g) => {
      const n = 9, a0 = this.px.r(0, TAU);
      for (let i = 0; i < n; i++) {
        let a = a0 + (i / n) * TAU + this.px.r(-0.2, 0.2), px = 0, py = 0;
        const len = Math.round((r * this.px.r(0.55, 1)) / CELL);
        for (let k = 0; k < len; k++) {
          px += Math.cos(a); py += Math.sin(a) * 0.86;
          if (this.rnd() < 0.24) a += this.px.r(-0.7, 0.7);
          const X = Math.floor(x / CELL + px) * CELL, Y = Math.floor(y / CELL + py) * CELL, wide = k < len * 0.35;
          g.fillStyle(0x4a5260, 0.7); g.fillRect(X, Y + CELL, CELL * (wide ? 2 : 1), CELL);
          g.fillStyle(0x07080b, 0.95); g.fillRect(X, Y, CELL * (wide ? 2 : 1), CELL);
          if (k < len * 0.5 && k % 3 === 0) { g.fillStyle(0x2f7fb0, 0.8); g.fillRect(X, Y, CELL, CELL); }
        }
      }
    });
  }

  // ═════════════════════════════════════════════════════════════════════════
  // THE ENEMIES
  // ═════════════════════════════════════════════════════════════════════════
  _data(e) { let d = this.enemyData.get(e); if (!d) { d = { born: this.clock, seed: this.rnd() }; this.enemyData.set(e, d); } return d; }
  _pushOf(e) {
    const B = this.lastBlast;
    if (B && B.at === this.clock) return Math.atan2(e.y - B.y, e.x - B.x);
    if (this.melee && !this.melee.finisher) return this.melee.dir;
    const v = e.body?.velocity;
    if (v && Math.hypot(v.x, v.y) > 90) return Math.atan2(v.y, v.x);
    const P = this.scene.player;
    return Math.atan2(e.y - P.y, e.x - P.x);
  }
  // a hit nobody else drew (melee, blast, Super): blood along the push
  _gash(e, count) {
    if (this.scene._dmgSrc === 'super') { this.px.sparks(e.x, e.y - 6, this._pushOf(e), 0.9, 8, 280); return; }        // the Super burns, it does not cut
    const a = this._pushOf(e); this.px.blood(e.x, e.y - 4, a, count + 2, this._bloodOf(e), 190); this.px.sparks(e.x, e.y - 6, a, 0.7, 4, 240);
  }
  _bloodOf(e) { return e.enemyType === 'swarmling' ? RAMPS.oil : RAMPS.blood; }

  _enemies() {
    const list = this.scene.enemies?.getChildren() || [], c = this.clock;
    let used = 0;
    for (const e of list) {
      if (!e.scene || e.isChampion) continue;
      if (!e.alive) { if (e.visible) { e.setVisible(false); e.shadow?.setVisible(false); } continue; }       // its fall is ours; the shipped slide ran under the floor
      const d = this._data(e), fl = c - (d.flashAt ?? -1e9);
      let saved = false;
      const save = () => { if (!saved) { saved = true; this._save(e); } };
      // one short white beat, then the body's own colours: under a stream of fire a target stays readable
      if (e.tintFill && fl > M1.enemyHit.whiteMs) { save(); e.clearTint(); }
      // out of the dark: the first steps of a spawn are taken in shadow
      const age = c - d.born;
      if (age < M1.emergeMs && !e.isTinted && !e.tintFill) { save(); const dark = [0x14161c, 0x3a3f4a, 0x70778a, 0xb0b6c4][Math.min(3, Math.floor((age / M1.emergeMs) * 4))], w = e.weaponSprite; e.setTint(dark); if (w?.active && !w.isTinted) { this._save(w); w.setTint(dark); } this.stats.emerge++; if (!d.stepped) { d.stepped = true; this.px.dust(e.x, e.y + 30, 5, 70); } }
      const swarm = e.enemyType === 'swarmling', key = e.anims?.currentAnim?.key || '';
      // the shipped hit handler plays the FRONT idle 140 ms after any hit, whatever way he faces, and the gait takes the
      // body back a tick later: that tick shows the frame before it
      if (d.held < 2 && fl > 90 && fl < 260 && key.endsWith('-idle-front') && d.key && !d.key.endsWith('front') && d.last?.[0] === e.texture) { save(); d.held++; e.frame = d.last[1]; e.flipX = d.last[2]; this.stats.held = (this.stats.held || 0) + 1; }
      else { d.held = 0; d.key = key; d.last = [e.texture, e.frame, e.flipX]; }
      // his own shot (180) or bite (120): `_fireAnimTimer` jumps up on that tick
      const fa = e._fireAnimTimer || 0;
      if (fa > (d.fa || 0)) { d.shotAt = c; d.bite = fa <= 130; if (e.enemyType === 'sniper') this.px.dust(e.x - Math.cos(e._aim || 0) * 14, e.y + 30, 5, 90, (e._aim || 0) + Math.PI, 0.7); }
      d.fa = fa;
      const sh = c - (d.shotAt ?? -1e9), shMs = M1.shot.ms * (e.enemyType === 'sniper' ? M1.shot.long : 1);
      if (fl < M1.enemyHit.ms && !e._performing) {
        if (d.flinchAt !== d.flashAt) { if (d.flashAt - (d.lastFlinch ?? -1e9) > 150) d.push = this._pushOf(e); d.lastFlinch = d.flinchAt = d.flashAt; d.push ??= this._pushOf(e); }
        save(); used = this._flinch(e, d, fl, swarm, used);
      } else if (sh < shMs && !e._performing) {
        save(); used = this._shot(e, d, sh / (shMs / M1.shot.ms), swarm, used);
      } else if (!swarm && !e._performing && (e._gait ? !e._gait.walking : false) && /-idle-/.test(key)) {
        const t = (c + d.seed * 1100) % 1100;
        if (t > 620) { save(); used = this._split(e, used, 0, 0, 1, 1); this.stats.breathe++; }
      }
    }
    for (let i = used; i < (this.parts?.length || 0); i++) if (this.parts[i].visible) this.parts[i].setVisible(false);
  }
  _flinch(e, d, t, swarm, used) {
    const snap = t < M1.enemyHit.snapMs, cs = Math.cos(d.push), sn = Math.sin(d.push), sg = Math.abs(cs) < 0.35 ? 0 : cs > 0 ? 1 : -1;
    this.stats.flinch++;
    const bs = e._baseScale || 1;
    e.angle = 0; e.setScale(bs);
    if (swarm) { const k = snap ? 1 : 0.5; e._displayOriginX -= Math.round(cs * k) * 6; e._displayOriginY += (snap ? 1 : 0) * 6; return used; }
    // the head snaps away from the shot, the shoulders follow, the feet stay where the gait put them
    const heavy = e.enemyType === 'shielded' || e.enemyType === 'bomber', hx = snap ? (heavy ? 1 : 2) : 1, tx = snap ? 1 : 0, hy = sg ? 0 : sn > 0 ? 1 : -1;
    return this._split(e, used, sg * hx, sg * tx, snap ? hy : 0, snap && !sg && sn > 0 ? 1 : 0);
  }
  // His own shot. The gun, its kick and its muzzle flash are the roster's (rosterWeaponFx, gunnerMuzzle, bulwarkSidearm:
  // approved, untouched); the man behind it stood like a post. The first drawn tick stays exactly theirs, so the flash
  // sits on the muzzle it was placed on; then the shoulders ride the gun back a cell and the head follows a beat later.
  // A bite or a swipe goes the other way: into it.
  _shot(e, d, t, swarm, used) {
    const a = e._aim || 0, cs = Math.cos(a), sn = Math.sin(a), S = M1.shot, snap = t < S.snapMs, held = t < S.holdMs, w = e.weaponSprite;
    this.stats.shots = (this.stats.shots || 0) + 1;
    e.angle = 0; e.setScale(e._baseScale || 1);
    if (swarm) { const k = snap ? 2 : held ? 1 : 0; e._displayOriginX -= Math.round(cs * k) * 6; e._displayOriginY -= Math.round(sn * k) * 6; return used; }
    const side = Math.abs(cs) < 0.35 ? 0 : cs > 0 ? 1 : -1;
    if (d.bite) return held ? this._split(e, used, side * (snap ? 2 : 1), side, snap && !side ? (sn > 0 ? 1 : -1) : 0, 0) : used;
    if (t >= S.drawnMs && held) used = this._split(e, used, snap ? 0 : -side, -side, !side && !snap ? 1 : 0, side ? 0 : 1);
    if (w?.active && !e._weaponFx && !e._rosterFx) { const k = snap ? 8 : held ? 4 : 0; w.x -= cs * k; w.y -= sn * k; }      // the stock rifle of the legacy roster has no kick of its own
    return used;
  }
  /** Draw a body in three bands (head, trunk, legs) offset in whole cells. The legs stay on the sprite itself. */
  _split(e, used, hx, tx, hy, ty) {
    const fr = e.frame, w = fr.cutWidth, h = fr.cutHeight, cell = 4, H = Math.round(h / cell), yHead = Math.round(H * 0.42) * cell, yHip = Math.round(H * 0.69) * cell, bs = e.scaleX;
    e.setCrop(0, yHip, w, h - yHip);
    this.parts ||= [];
    const put = (y0, y1, dx, dy, z) => {
      let im = this.parts[used];
      if (!im) { im = this.scene.add.image(0, 0, e.texture.key).setName('m1-band'); this.parts.push(im); }
      used++;
      if (im.texture !== e.texture || im.frame !== fr) im.setTexture(e.texture.key, fr.name);
      im.setCrop(0, y0, w, y1 - y0).setPosition(e.x + dx * cell * bs, e.y + dy * cell * bs).setFlipX(e.flipX).setScale(bs, e.scaleY).setDepth(e.depth + z).setAlpha(e.alpha).setVisible(e.visible);
      im._displayOriginX = e._displayOriginX; im._displayOriginY = e._displayOriginY;
      im.tintFill = e.tintFill; im.tintTopLeft = e.tintTopLeft; im.tintTopRight = e.tintTopRight; im.tintBottomLeft = e.tintBottomLeft; im.tintBottomRight = e.tintBottomRight;
    };
    put(yHead, yHip, tx, ty, 0.002);
    put(0, yHead, hx, hy, 0.004);
    if (e.weaponSprite?.active && (tx || ty)) { e.weaponSprite.x += tx * cell; e.weaponSprite.y += ty * cell; }
    return used;
  }

  // ═════════════════════════════════════════════════════════════════════════
  // FALLS
  // ═════════════════════════════════════════════════════════════════════════
  // What killed it, read while the shipped handlers still hold the answer; the sprite's state at that instant.
  _snapshot(e) {
    const s = this.scene, src = s._dmgSrc, blast = this.lastBlast && this.lastBlast.at === this.clock && Math.hypot(this.lastBlast.x - e.x, this.lastBlast.y - e.y) < 260;
    const kind = e.enemyType === 'bomber' && !e._nemesis ? 'gib' : src === 'super' ? 'burn' : this.melee ? 'cut' : src === 'secondary' || src === 'volatile' || blast ? 'gib' : 'shot';
    const w = e.weaponSprite, key = e.anims?.currentAnim?.key || '';
    return { e, x: e.x, y: e.y, kind, push: this._pushOf(e), tex: e.texture.key, frame: e.frame.name, flip: e.flipX, scale: e._baseScale || 1, dox: e._displayOriginX, doy: e._displayOriginY,
      type: e.enemyType, vx: e.body?.velocity.x || 0, vy: e.body?.velocity.y || 0, aim: e._aim ?? 0, view: key.endsWith('back') ? 'back' : key.endsWith('front') ? 'front' : 'side',
      weapon: w?.active && w.visible && w.texture.key !== '__MISSING' ? [w.texture.key, w.originX, w.originY] : null, seed: this._data(e).seed, fell: false, big: e._elite || e._miniBoss };
  }
  fall(d) {
    d.fell = true;
    this.stats.falls[d.kind] = (this.stats.falls[d.kind] || 0) + 1;
    const blood = d.type === 'swarmling' ? RAMPS.oil : RAMPS.blood, sg = Math.cos(d.push) >= 0 ? 1 : -1;
    const sheet = FALLS[d.tex];
    if (d.kind === 'burn') this._burn(d);
    else if (d.kind === 'cut' && d.type !== 'swarmling') { this._cut(d, sg); this.px.blood(d.x, d.y - 4, d.push, 14, blood, 260, 0.6); }
    else if (d.kind === 'gib') { this._gibs(d); this.px.blood(d.x, d.y, 0, 12, blood, 260, Math.PI); this.px.puddle(d.x, d.y + 28, 22, blood); }
    else if (sheet) { this._topple(d, sheet, sg); this.px.blood(d.x, d.y - 6, d.push, d.type === 'swarmling' ? 7 : 11, blood, 210); if (d.type === 'swarmling') this.px.sparks(d.x, d.y, d.push, 1, 8, 260); }
    else this._gibs(d);
    if (d.weapon) this._throw(...d.weapon, d.x, d.y, d.push, d.kind === 'gib' ? 240 : 130, M1.corpse.ms);
    // bodies are a trail, not a carpet: the oldest goes first
    let n = 0; for (const b of this.bodies) if (!b.going) n++;
    for (const b of this.bodies) { if (n <= M1.corpse.max) break; if (!b.going) { b.t = Math.max(b.t, b.life); b.going = true; n--; } }
  }
  _img(key, frame) {
    const im = this.freeImgs.pop() || this.scene.add.image(0, 0, key, frame).setName('m1-body');
    im.setTexture(key, frame); im.isCropped = false;
    return im.clearTint().setAlpha(1).setAngle(0).setScale(1).setFlip(false, false).setOrigin(0.5).setVisible(true);
  }
  _drop(im) { im.setVisible(false); this.freeImgs.push(im); }

  // SHOT: thrown off the feet away from the bolt, a short flight, the landing, and he stays down
  _topple(d, sheet, sg) {
    // sheets are painted falling LEFT; struck in the back he goes down on his face
    const behind = Math.cos(d.aim - d.push) > 0.25, view = d.view === 'side' ? (behind ? 'sideF' : 'side') : d.view;
    const im = this._img(sheet.key, FALL_VIEWS.indexOf(view) * FALL_FRAMES), heavy = d.type === 'shielded' || d.big, sp = Phaser.Math.Clamp(Math.hypot(d.vx, d.vy), 90, 260) * (heavy ? 0.6 : 1);
    im.setFlipX(sg > 0).setScale(d.scale).setPosition(d.x, d.y);
    im._displayOriginX = (sheet.F / 2) * sheet.cell; im._displayOriginY = sheet.oy * sheet.cell;
    this.bodies.push({ img: im, kind: 'fall', base: FALL_VIEWS.indexOf(view) * FALL_FRAMES, x: d.x, y: d.y, z: 0, vx: Math.cos(d.push) * sp, vy: Math.sin(d.push) * sp * 0.7, t: 0, slow: heavy ? 1.45 : 1, life: M1.corpse.ms, blood: d.type === 'swarmling' ? RAMPS.oil : RAMPS.blood, sg, shell: sheet.shell, heavy, legs: d.seed });
  }
  // CUT: the trunk slides off the legs along the stroke; the legs stand a moment longer
  _cut(d, sg) {
    const tex = this.scene.textures.get(d.tex), fr = tex.get(d.frame), cell = 4, H = fr.cutHeight / cell, y = Math.round(H * 0.6) * cell;
    const part = (y0, y1, o) => { const im = this._img(d.tex, d.frame).setFlipX(d.flip).setScale(d.scale); im.setCrop(0, y0, fr.cutWidth, y1 - y0); const cy = (y0 + y1) / 2; im._displayOriginX = fr.cutWidth / 2; im._displayOriginY = cy; const off = (cy - d.doy) * d.scale; this.bodies.push({ img: im, kind: 'part', x: d.x, y: d.y + 34, z: 34 - off, floor: ((y1 - y0) / 2) * d.scale * 0.55, vx: 0, vy: 0, vz: 0, t: 0, life: M1.corpse.ms * 0.8, spin: 0, q: 0, blood: d.type === 'swarmling' ? RAMPS.oil : RAMPS.blood, ...o }); };
    part(y, fr.cutHeight, { stand: 190, tip: -sg, vx: 0 });
    part(0, y, { vx: Math.cos(d.push) * 150 + sg * 40, vy: Math.sin(d.push) * 90, vz: 150, spin: sg * 150, stop: 1 });
    // the edge still glows where the blade went through
    const Y = d.y + (y - d.doy) * d.scale;
    for (let i = -4; i <= 4; i++) this.px.emit({ x: d.x + i * CELL, y: Y, life: this.px.r(260, 460), ramp: [0xffffff, 0xd9fbff, 0x7fe8ff, 0xf08030, 0x8a3a1c], size: 1, end: 1 });
    this.px.sparks(d.x, Y, d.push, 0.6, 10, 320, RAMPS.jet, 2);
  }
  // GIBS: a blast takes him apart: five pieces of his own body on ballistic arcs
  _gibs(d) {
    const fr = this.scene.textures.get(d.tex).get(d.frame), W = fr.cutWidth, H = fr.cutHeight, sw = d.type === 'swarmling';
    const cuts = sw ? [[0, 0, 0.5, 0.6], [0.5, 0, 0.5, 0.6], [0.2, 0.6, 0.6, 0.4]] : [[0.25, 0, 0.5, 0.42], [0.1, 0.42, 0.4, 0.28], [0.5, 0.42, 0.4, 0.28], [0.2, 0.68, 0.3, 0.32], [0.5, 0.68, 0.3, 0.32]];
    cuts.forEach(([x, y, w, h], i) => {
      const q = (v) => Math.round(v / 4) * 4, cx = q(x * W), cy = q(y * H), cw = q(w * W), ch = q(h * H), im = this._img(d.tex, d.frame).setFlipX(d.flip).setScale(d.scale).setTint(0x8c8480);
      im.setCrop(cx, cy, cw, ch); im._displayOriginX = d.flip ? cx + cw / 2 : cx + cw / 2; im._displayOriginY = cy + ch / 2;
      const a = d.push + this.px.r(-1.1, 1.1) + (i - cuts.length / 2) * 0.35, v = this.px.r(90, 230);
      this.bodies.push({ img: im, kind: 'part', x: d.x + (cx + cw / 2 - W / 2) * (d.flip ? -1 : 1) * d.scale, y: d.y + 30, z: 30 - (cy + ch / 2 - d.doy) * d.scale, floor: (ch / 2) * 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: this.px.r(170, 290), t: 0, life: M1.corpse.ms * 0.6, spin: this.px.r(50, 90) * (this.rnd() < 0.5 ? -1 : 1), q: 0, bounce: 0.35, smoke: true, blood: sw ? RAMPS.oil : RAMPS.blood });
    });
  }
  // BURNT: the Super. The body chars where it stands and leaves from the head down, cell by cell, on the wind of it
  _burn(d) {
    const im = this._img(d.tex, d.frame).setFlipX(d.flip).setScale(d.scale).setPosition(d.x, d.y).setTintFill(0x1a1210), cell = d.type === 'swarmling' && FALLS[d.tex] ? FALLS[d.tex].cell : 4;
    im._displayOriginX = d.dox; im._displayOriginY = d.doy;
    this.bodies.push({ img: im, kind: 'burn', d, cell, g: readFrame(this.scene, d.tex, d.frame, cell), row: 0, x: d.x, y: d.y, t: -70, life: 1e9 });
    this.px.glow(d.x, d.y + 20, 56, 0xff7a30, 260, 0.16);
    this.px.scorch(d.x, d.y + 32, 26);
  }
  // his weapon leaves his hands
  _throw(key, ox, oy, x, y, push, v, life) {
    if (this.scene.textures.exists(`m1-dead-${key}`)) key = `m1-dead-${key}`;
    const im = this._img(key).setOrigin(0.5), a = push + this.px.r(-0.7, 0.7);
    this.bodies.push({ img: im, kind: 'part', weapon: true, x, y: y + 30, z: 34, floor: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: 150, t: 0, life, spin: (this.rnd() < 0.5 ? -1 : 1) * 60, q: 0, eighth: true, bounce: 0.3, ang0: Math.round(this.rnd() * 7) * 45 });
  }
  _clearBodies() { for (const b of [...this.bodies, ...this.pieces]) this._drop(b.img); this.bodies.length = this.pieces.length = 0; }

  _bodies(dt) {
    const s = dt / 1000;
    let w = 0;
    for (const p of this.pieces) { p.t += dt; if (p.t >= p.life) { this._drop(p.img); continue; } p.img.setAlpha(p.t < 70 ? 0.5 : p.t < 140 ? 0.3 : 0.15).setDepth(Math.min(p.y, this.scene.player.depth) - 2); this.pieces[w++] = p; }
    this.pieces.length = w; w = 0;
    for (const b of this.bodies) {
      b.t += dt;
      const im = b.img;
      if (b.kind === 'burn') { if (this._burnStep(b)) { this.bodies[w++] = b; } else this._drop(im); continue; }
      // going: three stages of coming apart (the falls are painted for it), or three steps of alpha for a loose part
      const over = b.t - b.life;
      if (over > M1.corpse.thinMs * 3) { this._drop(im); continue; }
      if (over > 0) b.going = true;
      this.bodies[w++] = b;
      if (b.kind === 'fall') {
        const t = b.t / b.slow, k = Math.exp(-(b.down ? 9 : 2.4) * s);
        b.vx *= k; b.vy *= k; b.x += b.vx * s; b.y += b.vy * s;
        const f = b.shell ? (t < 50 ? 0 : t < 105 ? 1 : 2) : t < 70 ? 0 : t < 135 ? 1 : 2;
        const hop = t < 135 ? Math.sin((t / 135) * Math.PI) * (b.heavy ? 6 : 14) : t < 235 ? Math.sin(((t - 135) / 100) * Math.PI) * (b.heavy ? 2 : 5) : 0;
        if (f === 2 && !b.down) { b.down = true; this.px.dust(b.x + b.sg * 10, b.y + 30, b.heavy ? 14 : 8, b.heavy ? 150 : 100); if (b.heavy) this.px.ring(b.x, b.y + 30, { r0: 10, r1: 52, ms: 220, w: 1, ramp: RAMPS.dust, squash: 0.6 }); }
        if (b.down && !b.p1 && t > 260) { b.p1 = true; this.px.puddle(b.x - b.sg * 6, b.y + 32, b.shell ? 12 : 15, b.blood); }
        if (b.down && !b.p2 && t > 900) { b.p2 = true; if (!b.shell) this.px.puddle(b.x - b.sg * 6, b.y + 33, 25, b.blood); }
        if (b.shell && t > 240 && t < 1400 && this.rnd() < 0.05) this.px.sparks(b.x, b.y + 10, -1.57, 1.2, 2, 120);
        im.setFrame(b.base + (over > 0 ? Math.min(FALL_FRAMES - 1, 3 + Math.floor(over / M1.corpse.thinMs)) : f), false, false);
        im.setPosition(b.x, b.y - Math.round(hop / 2) * 2).setDepth(b.down ? 14 + b.y * 0.001 : b.y);
        if (t < 34) im.setTintFill(0xffffff); else if (t < 500) im.clearTint(); else im.setTint(t < 900 ? 0xb4b0b4 : 0x8a868c);
        continue;
      }
      // a loose part
      if (b.stand > 0) { b.stand -= dt; if (b.stand <= 0) { b.vx = b.tip * 34; b.vz = 40; b.spin = b.tip * 90; b.stop = 1; } }
      else if (!b.down) {
        b.vz -= 700 * s; b.z += b.vz * s; b.x += b.vx * s; b.y += b.vy * s; b.q += dt;
        if (b.smoke && b.z > 14 && b.t < 420 && this.rnd() < 0.3) this.px.emit({ x: b.x, y: b.y, z: b.z, vz: 14, life: 240, ramp: RAMPS.smoke, size: 2, end: 1 });
        if (b.z <= b.floor && b.vz < 0) {
          b.z = b.floor;
          if (b.bounce && b.vz < -90) { b.vz *= -b.bounce; b.vx *= 0.5; b.vy *= 0.5; this.px.dust(b.x, b.y, 2, 50); }
          else { b.down = true; if (!b.weapon) { this.px.dust(b.x, b.y, 4, 70); this.px.puddle(b.x, b.y + 2, 11, b.blood); } }
        }
      }
      // turned in quarter steps, so its pixels stay square; a thrown weapon in eighths, like every held one
      const step = b.eighth ? 45 : 90, turns = b.spin ? Math.min(b.stop ? 1 : 99, Math.floor(b.q / Math.abs(b.spin))) * Math.sign(b.spin) : 0;
      let ang = turns * step + (b.ang0 || 0);
      if (b.down) { if (b.stop) ang = 90 * Math.sign(b.spin); else if (b.weapon) ang = Math.round(ang / 90) * 90 + 22.5 * (b.ang0 % 2 ? 1 : -1); }
      im.setPosition(b.x, b.y - Math.round(b.z / 2) * 2).setAngle(ang).setDepth(b.down ? 14 + b.y * 0.001 + (b.weapon ? 0.5 : 0) : b.y);
      if (b.down && !b.dimmed && !b.smoke) { b.dimmed = true; im.setTint(b.weapon ? 0xb8b8c0 : 0x9a969c); }
      if (over > 0) im.setAlpha([0.7, 0.45, 0.2][Math.min(2, Math.floor(over / M1.corpse.thinMs))]);
    }
    this.bodies.length = w;
  }
  _burnStep(b) {
    if (b.t < 0) return true;
    const g = b.g, d = b.d, rows = Math.min(g.h, Math.floor(b.t / 13)), c = b.cell * d.scale, L = d.x - d.dox * d.scale, T = d.y - d.doy * d.scale;
    const keep = this.bodies.length > 6 ? 0.34 : 0.6;
    for (; b.row < rows; b.row++) for (let x = 0; x < g.w; x++) {
      if (!g.c[b.row * g.w + x] || this.rnd() > keep) continue;
      const X = L + (d.flip ? g.w - 1 - x : x) * c;
      this.px.emit({ x: X, y: d.y + 34, z: d.y + 34 - (T + b.row * c), vx: Math.cos(d.push) * this.px.r(20, 130), vy: Math.sin(d.push) * this.px.r(10, 70), vz: this.px.r(10, 90), drag: 1.2, life: this.px.r(260, 720), ramp: RAMPS.ash, size: 1, end: 1 });
    }
    if (rows >= g.h) return false;
    b.img.setCrop(0, rows * b.cell, g.w * b.cell, (g.h - rows) * b.cell);
    return true;
  }
}
/** Read-only state for the tests. */
export function motionState() { return ctl; }
