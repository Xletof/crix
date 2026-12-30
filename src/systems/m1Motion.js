// M1 — MOTION & IMPACT (`?visualPilot=v2c&polish=p1&motion=m1`). OPT-IN PRESENTATION CANDIDATE, NOT A DEFAULT.
//
// New animations for the protagonist (a run and a step dash whose legs follow the travel while the body follows the aim,
// in eight directions each; breathing, hit, melee, somersault, death) and for every ordinary enemy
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
import { isMotionM1, isMotionSound } from './debug.js';
import { createM1Voice } from './m1Voice.js';
import { isLowQuality } from './FX.js';
import { M1Fx, RAMPS, CELL } from './m1Fx.js';
import { paintMotion, gunSheet, heroFrame, warmHero, FALLS, FALL_FRAMES, FALL_VIEWS, FALL_DROP, readFrame } from './m1Paint.js';
import { M1H } from './m1HeroPaint.js';
import { legWay, gunShift, gunRide, gunTip } from './m1RunPoses.js';
import { blastSize } from './m1FxPaint.js';
import { prng } from './m1Pixels.js';

const EV = Phaser.Scenes.Events, TAU = Math.PI * 2, GUN_STEP = TAU / 64;
const HOX = (M1H.ox + 12) * 4, HOY = (M1H.oy + 13) * 4;      // where the approved frame's centre sits on an M1 frame
// what a super pellet, a super pop or a nemesis move asks for: those looks are approved or out of scope
const KEEP_BLAST = new Set([1.5, 1.1, 2.6, 1.4, 1.2]);
export const M1 = {
  // the step dash: coiled and pushing off; the legs blur under him; heels out ahead while he is still travelling; then he
  // folds down over them and stands up. `run`: the same stop when he is already running on
  step: { goMs: 34, beatMs: 40, skidMs: 48, hitMs: 60, riseMs: 62, run: 38, jetMs: 160, trace: [[0.42, 210], [0.52, 175], [0.62, 140]] },
  run: { px: 17, min: 50, recoilMs: 56 },                     // ground covered per frame of the cycle; slower than `min` he stands
  // how he carries the gun. `low`: steps of its 64 pictures the muzzle is off the aim when he runs and is not shooting, per
  // body: tipped to the deck in profile, slung across him from the front and behind. It comes down slowly and up at once.
  // `spring`: it swings on when he starts, turns or stops: [stiffness, damping, how far a change of speed throws it, most]
  carry: { low: { side: 3, down: 2, up: 4, front: -7, back: 7 }, afterMs: 300, downMs: 150, upMs: 40, restMs: 120, spring: [260, 15, 0.16, 4] },
  lungeGhost: { ms: 62, n: 3 },
  hurt: { snapMs: 70, ms: 170, whiteMs: 34 },
  idle: [560, 150, 430, 150],                                 // base, helmet down, shoulders down, helmet up
  // [frame, ms]: the arch, the knees go, the topple, his back hits the deck, he comes off it once, down, still
  death: [[0, 80], [1, 100], [2, 80], [4, 45], [3, 120], [4, 150], [5, 240], [6, 1e9]],
  slam: [140, 110],
  // the first two strokes: wound up through the lunge, through the target as the hit lands, home `after` later
  swing: { wind: 1.35, before: 55, after: 32, recoverMs: 46 },
  enemyHit: { snapMs: 60, ms: 135, whiteMs: 34 },
  corpse: { ms: 5200, thinMs: 110, max: 12, parts: 44, goMs: 120 },           // `max` counts the dead, `parts` the images
  shot: { drawnMs: 12, snapMs: 50, holdMs: 100, ms: 130, long: 1.6 },      // an enemy's own shot; `long` for the Marksman's rifle
  emergeMs: 230,
};

// the shipped reward washes, by colour -> the edge each one lights
const REWARDS = new Map([
  [0x40ff80, '-green'], [0x50ff96, '-green'],                       // wave clear, room clear
  [0x28ff78, '-green'], [0x32dc64, '-green'], [0x3cff78, '-green'],  // door open, exit open, stealth kill
  [0x3cc8ff, '-cyan'], [0xdca03c, '-amber'],                        // healed, weapon found
]);

// where the gun goes with a struck body, in cells, x along his facing (side) or the push (front, back)
const HURT_GUN = { b: [[-2, 1], [-1, 1]], f: [[2, 2], [1, 1]], v: [[2, 2], [1, 1]] };

// his eight bodies, clockwise from the right: which painted view, and whether it is mirrored
const BODY = [['side', false], ['down', false], ['front', false], ['down', true], ['side', true], ['up', true], ['back', false], ['up', false]];
const MELEE_HAND = { down: { low: [8, 20], mid: [17, 18], high: [19, 12] }, up: { low: [20, 18], mid: [20, 9], high: [14, 4] } };      // the painted fists, for the blade's grip
// one texel of a swarmling in its own units: 6, or what 4 px on screen is when its quad is trimmed (`&model=s1`)
const grain = (e) => (e.frame.cutWidth === e.frame.data.cut.w ? 6 : 4 / 0.7);
const turnOf = (a) => Math.round(a / (Math.PI / 4)) & 7;
/** The eighth `a` falls in, holding on to `was` until it is clearly past the corner: a thumb resting on the line must not flicker. */
function eighth(a, was) { if (was != null) { const d = Phaser.Math.Angle.Wrap(a - was * (Math.PI / 4)); if (Math.abs(d) < Math.PI / 8 + 0.11) return was; } return turnOf(a); }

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
    this.dead = null; this.dying = []; this.hitOn = null; this.melee = null; this.dashing = null; this.pHurt = null; this.lastBlast = null; this.playerDead = false;
    this.bodies = []; this.pieces = []; this.freeImgs = []; this.saved = []; this.enemyData = new WeakMap();
    this.stats = { hero: {}, flinch: 0, breathe: 0, emerge: 0, falls: {}, cloaked: 0, restores: 0, foreign: 0, flashesSwallowed: 0 };
    const on = (ev, fn) => { scene.events.on(ev, fn); this.off.push(() => scene.events.off(ev, fn)); };
    this.off = [];
    // the scene's own handlers register later, in create(): these run BEFORE them and only set context
    on('player-dash', () => { this._catch('dash'); });
    on('player-hurt', (amt, dir) => { this.pHurt = { dir }; });
    on('player-dead', () => { this.playerDead = true; });
    on('enemy-hit', (e) => { this.hitOn = e.isChampion || e === scene.boss ? null : e; });      // Vader and the Captain keep their own look
    // a death can hold another inside it (a VOLATILE body's blast): each one keeps its own snapshot
    on('enemy-died', (e) => { this.dying.push(this.dead = e.isChampion ? null : this._snapshot(e)); });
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
    this.voice = createM1Voice(isMotionSound());
    this.room = s.decalRT;
    const on = (ev, fn) => { s.events.on(ev, fn); this.off.push(() => s.events.off(ev, fn)); };
    // these run AFTER the scene's handlers
    on('player-dash', () => { this.dashing?.done(); this.dashing = null; this.onDash(); });
    on('player-hurt', (amt, dir) => { this.pHurt = null; this.onHurt(amt, dir); });
    on('player-dead', () => { this.playerDead = false; this.onDeath(); });
    on('enemy-hit', () => { this.hitOn = null; });
    on('enemy-died', () => { const d = this.dying.pop(); this.dead = this.dying[this.dying.length - 1] || null; if (d) this.fall(d); });
    on('player-melee-land', (dir, stage, fin) => { if (fin) { this.slamAt = this.clock; this.slamDir = dir; } });
    on(EV.POST_UPDATE, (t, d) => this.late(d));
    // the scene draws his sight line and cones where he stood before the step (its first act is this clear); `late`
    // carries them on to where he stands
    const g = s.aimGraphics, wipe = g.clear;
    g.clear = () => { this.aimed = [s.player.x, s.player.y]; return wipe.call(g); };
    this.edges = ['top', 'bottom', 'left', 'right'].map((k, i) => s.add.image(0, 0, i < 2 ? 'm1-edge-h' : 'm1-edge-v').setScrollFactor(0).setDepth(1970).setVisible(false).setName(`m1-edge-${k}`));
    this.hero = { dashAt: -1e9, dashEnd: -1e9, meleeEnd: -1e9, firedAt: -1e9, was: false, bit: true, way: null, face: null, phase: 0, shotAt: -1e9, wound: 0, hurtAt: -1e9, hurtDir: 0, deadAt: null, ghosts: 0, ghostAt: 0, idleT: 0, low: 0, swing: 0, swingV: 0, vx: 0, vy: 0, side: 0, tip: 0 };
    this.slamAt = -1e9; this.edgeAt = -1e9;
  }
  end() {
    for (const f of this.off) f();
    this.off.length = 0;
    this.px?.destroy();
    this.saved.length = 0; this.bodies.length = this.pieces.length = this.freeImgs.length = 0; this.rim = this.skin = null;   // the display list destroys the images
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
    const P = this.scene.player, H = this.hero, px = this.px, a = P.dashAngle, c = Math.cos(a), s = Math.sin(a), back = Math.atan2(-s, -c);
    Object.assign(H, { dashAt: this.clock, was: true, bit: false, digs: false, way: turnOf(a), ms: P.dashTimer, x0: P.x, y0: P.y, traces: 0 });
    this.voice.push();
    // what he leaves behind is at the spot he left: the jets' breath on the deck, and grit kicked straight back
    px.glow(P.x, P.y + 38, 40, 0x3fb4ff, 130, 0.22);
    px.dust(P.x - c * 12, P.y + 44 - s * 6, 8, 230, back, 0.5, 2);
    px.sparks(P.x - c * 14, P.y + 42 - s * 8, back, 0.5, 7, 330, RAMPS.jet, 2);
  }
  // both heels dig in: what he was carrying goes on ahead of him
  _bite(P) {
    const H = this.hero, px = this.px, a = P.dashAngle, c = Math.cos(a), s = Math.sin(a), x = P.x + c * 26, y = P.y + 42 + s * 14;
    H.bit = true;
    this.voice.bite();
    this.stats.bites = (this.stats.bites || 0) + 1;
    px.dust(x, y, 10, 270, a, 0.45, 2); px.dust(P.x, P.y + 42, 5, 110);
    px.sparks(x, y, a, 0.45, 7, 360, RAMPS.spark, 2);
    px.chips(x, y, 3, [0x8d99a6, 0x5d6672, 0x3b424c], 170, a, 0.5);
    px.scuff(x, y, a, 8);
  }
  onHurt(amt, dir) {
    const P = this.scene.player, H = this.hero;
    H.hurtAt = this.clock; H.hurtDir = typeof dir === 'number' ? dir : P.facing + Math.PI;
    this.edgeCol = null; this.edgeAt = this.clock; this.edgeDir = typeof dir === 'number' ? dir : null; this.edgeK = Math.min(1, 0.55 + (amt || 0) / 500);
    if (P.hp > 0) { this.px.blood(P.x + Math.cos(H.hurtDir) * 22, P.y + Math.sin(H.hurtDir) * 14, H.hurtDir, 6, RAMPS.blood, 190, 0.5); this.px.sparks(P.x - Math.cos(H.hurtDir) * 14, P.y - Math.sin(H.hurtDir) * 14, H.hurtDir + Math.PI, 0.9, 5, 190); }
  }
  onDeath() {
    const P = this.scene.player, H = this.hero, d = H.hurtDir, c = Math.cos(d);
    H.deadAt = this.clock; H.deadT = 0; H.deadFlip = c > 0;                          // painted falling left
    this.edgeCol = null; this.edgeAt = this.clock; this.edgeDir = null; this.edgeK = 1.6;
    this.px.blood(P.x + c * 22, P.y + Math.sin(d) * 14, d, 16, RAMPS.blood, 210, 0.7);
    const w = this._gun();
    if (w) this._throw(w, P.y + 34, d + Math.PI, 150, 1e9);
  }
  onLunge(dir, finisher) {
    const P = this.scene.player;
    this.hero.ghosts = finisher ? 1 : 0; this.hero.ghostAt = this.clock;
    this.px.dust(P.x, P.y + 30, finisher ? 9 : 6, 150, dir + Math.PI, 0.7);
  }
  _may(k) { return this.rnd() < (k * this.dt) / 16.7; }                              // `k` per 60 Hz tick, whatever the screen runs at
  _flashed(spr) { if (spr) { const d = this._data(spr); d.flashAt = this.clock; } }
  _step(x, y) { this.px.emit({ x: x + this.px.r(-6, 6), y: y + 14, vx: this.px.r(-12, 12), vy: this.px.r(-4, 4), vz: this.px.r(10, 24), drag: 3, life: this.px.r(200, 320), ramp: RAMPS.dust, size: 2, end: 1, floor: true }); }

  // back at the door after a death: he comes down on the pack, and the old body's gun is gone
  _respawned(P) {
    for (const b of this.bodies) if (b.life > 1e8 && b.weapon) { b.life = 0; b.t = M1.corpse.thinMs * 4; }
    this.slamAt = this.clock + 150; this.slamDir = P.facing || 0;                  // the picture is still coming back up from black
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
      while (t >= M1.death[i][1]) t -= M1.death[i++][1];
      const f = M1.death[i][0], slide = Math.min(1, H.deadT / 520), sg = H.deadFlip ? 1 : -1;
      // `death-3` is painted four cells off the deck: the one bounce rises into it and falls out of it
      const hop = i === 2 ? CELL : f === 3 ? (Math.round(Math.sin((t / M1.death[i][1]) * Math.PI) * 3) - 2) * CELL : 0;
      return { f: `death-${f}`, flip: H.deadFlip, dx: Math.round((1 - (1 - slide) * (1 - slide)) * 8) * CELL * sg, hop, kind: 'death' };
    }
    if (H.deadAt != null) { H.deadAt = null; this._respawned(P); }
    const view = (a) => BODY[turnOf(a)], [bv, bf] = BODY[H.face], vx = P.body.velocity.x, vy = P.body.velocity.y, speed = Math.hypot(vx, vy);
    const going = speed > 120, firing = c - H.firedAt < 260;
    // a set of frames for this body going that way: a mirrored body sees the world mirrored
    const go = (kind, way, k) => ({ f: `${kind}-${bv}-${bf ? (12 - way) & 7 : way}-${k}`, flip: bf });
    // melee: the finisher turns him over, on the lunge's own clock: right way up as he touches down
    if (P._meleeAnimT > 0 && P._meleeAnimStage >= 3 && P._meleeLungeMs > 0 && !P.isDashing) {
      const u = this._blade(P) / TAU, k = Math.min(7, Math.floor(Math.abs(u) * 8 + 1e-6));
      return { f: `flip-${k}`, flip: u < 0, hop: Math.round((Math.sin(Math.abs(u) * Math.PI) * 24) / CELL) * CELL, kind: 'flip' };
    }
    const sl = Math.max(0, c - this.slamAt), sd = this.slamDir || 0;
    if (sl < M1.slam[0] + M1.slam[1] && !P.isDashing && (P._meleeAnimT > 0 || !(going || firing || Math.cos(P.facing - sd) < 0.8))) {
      const [v, flip] = view(sd);
      return { f: `slam-${v}-${sl < M1.slam[0] ? 0 : 1}`, flip, hop: 0, kind: 'slam', gun: v === 'front' ? [0, 4] : v === 'back' ? [0, 3] : [flip ? -1 : 1, v === 'side' ? 5 : 4] };
    }
    if (P._meleeAnimT > 0 && P._meleeAnimStage < 3 && !P.isDashing) {
      H.meleeEnd = c;
      const [v, flip] = view(P._meleeCastDir), off = this._blade(P) / M1.swing.wind, tall = v === 'front' || v === 'back';
      // blade offset > 0 is clockwise on screen: below him facing right, above him facing left
      const s = flip ? -off : off;
      const f = !tall ? (s > 0.4 ? 'low' : s < -0.4 ? 'high' : 'mid') : Math.abs(s) < 0.4 ? 'mid' : (s > 0) === (v === 'front') ? 'l' : 'r';
      return { f: `melee-${v}-${f}`, flip, hop: 0, kind: 'melee', s };
    }
    if (c - H.meleeEnd < M1.swing.recoverMs && !going && !firing && !P.isDashing) { const [v, flip] = view(P._meleeCastDir); return { f: `rest-${v}-2`, flip, hop: 0, kind: 'melee' }; }
    // THE STEP. The legs, the lean and the cloth go where the dash goes; the helmet, the trunk and the gun stay on the aim
    if ((P.isDashing || H.was) && !(H.hurtAt > H.dashEnd)) {
      const S = M1.step, t = c - H.dashAt, u = c - H.dashEnd, hit = going ? S.run : S.hitMs;
      const k = P.isDashing ? (P.dashTimer <= Math.min(S.skidMs, H.ms * 0.3) ? 'skid' : t < S.goMs ? 'go' : 'abcd'[Math.floor((t - S.goMs) / S.beatMs) & 3]) : u < hit ? 'hit' : !going && u < hit + S.riseMs ? 'rise' : null;
      if (k) { const p = go('dash', H.way, k), q = p.f.split('-'), [gx, gy] = gunShift(bv, +q[2], k); return { ...p, kind: P.isDashing ? 'dash' : 'brake', beat: k, gun: [bf ? -gx : gx, gy] }; }
      H.was = false;
    }
    const ht = c - H.hurtAt;
    if (ht < M1.hurt.ms) {
      const i = ht < M1.hurt.snapMs ? 0 : 1, push = cs(H.hurtDir) >= 0 ? 1 : -1;
      if (bv === 'front' || bv === 'back') return { f: `hurt-${bv}-${i}`, flip: push < 0, hop: 0, kind: 'hurt', gun: [HURT_GUN.v[i][0] * push, HURT_GUN.v[i][1]] };
      const facing = bf ? -1 : 1, k = push === facing ? 'f' : 'b', q = HURT_GUN[k][i];
      return { f: `hurt-${bv}-${k}-${i}`, flip: bf, hop: 0, kind: 'hurt', gun: [q[0] * facing, q[1]] };
    }
    const shot = c - H.shotAt < M1.run.recoilMs;
    // running: the cycle turns with the ground he covers, backward when he is backing away from what he aims at
    if (speed > M1.run.min) {
      H.trav = eighth(Math.atan2(vy, vx), H.trav);
      const way = bf ? (12 - H.trav) & 7 : H.trav;
      H.phase = (H.phase + ((legWay(bv, way).back ? -1 : 1) * speed * this.dt) / 1000 / M1.run.px + 8) % 8;
      const k = Math.floor(H.phase), [gx, gy] = gunRide(bv, k);
      return { ...go(shot ? 'gun' : 'run', H.trav, k), kind: 'run', beat: k, view: bv, gun: [bf ? -gx : gx, gy] };
    }
    H.trav = null; H.phase = 1;
    if (shot || firing) return { f: shot ? `shot-${bv}` : `rest-${bv}-0`, flip: bf, kind: 'stand' };
    let t = H.idleT % 1290, i = 0;
    while (t >= M1.idle[i]) t -= M1.idle[i++];
    return { f: `rest-${bv}-${i}`, flip: bf, hop: 0, kind: 'idle', drop: i >= 2 ? CELL : 0 };
  }

  // The blade's angle off the cast, on the lunge's clock. The shipped sweep is spread over the whole animation and eased
  // out, so it was over well before the hit it belongs to: here it waits behind him while he closes in and goes through
  // the target as the hit lands. The finisher makes one full turn, the way his body turns, and points along the cast as
  // he touches down.
  _blade(P) {
    const dur = P._meleeAnimDur, W = M1.swing;
    if (P._meleeAnimStage >= 3) return (Math.cos(P._meleeCastDir) < 0 ? -1 : 1) * TAU * Phaser.Math.Clamp(1 - P._meleeLungeMs / Math.max(1, dur - 140), 0, 1);
    const L = dur - 90, t = dur - P._meleeAnimT, s0 = Math.max(0, L - W.before), u = Phaser.Math.Clamp((t - s0) / (L + W.after - s0), 0, 1), from = P._meleeAnimStage === 2 ? -W.wind : W.wind;
    return u <= 0 ? from * (1 + 0.14 * (t / Math.max(1, s0))) : from * (1.14 * (1 - u) + u - 2 * u * u * (3 - 2 * u));
  }
  // POST_UPDATE, first: the clock, then the hero's frame, so the shield's edge light (B2) follows the pose he shows
  early(delta) {
    const s = this.scene, P = s.player;
    if (!this.px || !P?.scene) return;
    // these live only while one event is being handled; a handler that threw must not leave the next frame cloaked
    if (this.dashing) { this.dashing.done(); this.dashing = null; }
    this.pHurt = this.hitOn = this.dead = null; this.dying.length = 0; this.playerDead = false;
    const scale = Phaser.Math.Clamp(s.time.timeScale, 0.12, 1), dt = Math.min(50, delta) * scale;
    this.dt = dt; this.clock += dt;
    if (this.room !== s.decalRT) { this.room = s.decalRT; this._clearBodies(); this.px.forget(); }
    const H = this.hero;
    // his body sorted by where he stood before this step, his gun by where he stands now: running, one of them lost
    P.setDepth(P.y);
    P.glowRing?.setPosition(P.x, P.y).setDepth(P.y - 2);
    if (P.isDashing) { H.was = true; H.dashEnd = this.clock; }
    if (P._wKickT > 0 || P._fireAnimTimer > 0) H.firedAt = this.clock;
    // a shot winds its timers up; between shots they only run down
    const wound = Math.max(P._wKickT || 0, P._fireAnimTimer || 0);
    if (wound > H.wound) H.shotAt = this.clock;
    H.wound = wound;
    H.face = eighth(P.superAiming ? P.superAim : P.aiming ? P.aim : P.facing, H.face);              // the angle his gun is drawn at
    if ((this.warm = (this.warm || 0) + 1) % 7 === 0) warmHero(s);
    if (!P.alive) H.deadT = (H.deadT || 0) + Math.min(50, delta) * Math.max(0.5, scale);
    H.idleT = (P.anims?.currentAnim?.key || '').startsWith('mando-idle') ? H.idleT + dt : 0;
    const p = this.pose = this._heroPose();
    if (!p) { if (P.alive && P.tintFill) this._whiteOff(P, M1.hurt.whiteMs); return; }
    this._save(P);
    P.angle = 0; P.setScale(1);
    if (P.tintFill && (P.alive ? this.clock - (this._data(P).flashAt ?? -1e9) : H.deadT) > M1.hurt.whiteMs) P.clearTint();      // a death runs in slow motion, its white does not
    if (!p.f) return;
    const h = heroFrame(s, p.f), tex = s.textures.get(h.key);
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
    if (this.aimed) s.aimGraphics.setPosition(P.x - this.aimed[0], P.y - this.aimed[1]);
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
    let z = b.y + 24, floor = 35;                                                       // 35: the shipped blast's own depth
    const under = (o, pad) => { if (Math.abs(o.x - b.x) < R + pad && Math.abs(o.y - b.y) < R + pad) z = Math.min(z, Math.min(o.y, o.depth > 30 ? o.depth : o.y) - 2); };
    if (s.player.alive) under(s.player, 24);
    for (const e of s.enemies.getChildren()) if (e.alive) under(e, 24);
    for (const g of s.hostileBullets) for (const q of g?.getChildren?.() || []) if (q.active && Math.abs(q.x - b.x) < R + 12 && Math.abs(q.y - b.y) < R + 12) { z = Math.min(z, q.depth - 1); floor = 0; }      // a round's own depth is 26
    b.img.setDepth(Math.max(floor, z));
  }
  _heroExtras(P) {
    const H = this.hero, p = this.pose, c = this.clock;
    if (p) {
      // on a shot the gun comes up to its true line, where the bolt leaves; otherwise it stays with the body that holds it
      if (P._meleeAnimT > 0 && !P.isDashing) this._setBlade(P, p);
      else if (p.gun && (p.kind === 'run' || c - H.firedAt >= 260)) this._moveGun(p.gun[0] * CELL, p.gun[1] * CELL);
      else if (p.drop) this._moveGun(0, p.drop);
    }
    this._carry(P, H, p, c);
    if (P.alive && (P.isDashing || H.was)) this._stepFx(P, H, p, c);
    else if (this.rim?.visible) this.rim.setVisible(false);
    // seen from behind, he holds the gun beyond himself
    const w = this._gun();
    if (w && P.alive && !(P._meleeAnimT > 0) && w.depth > P.depth && (H.face === 5 || H.face === 7)) for (const o of this._held()) o.setDepth(o.depth - 2);
    if (P.isMeleeLunging && H.ghosts < M1.lungeGhost.n && c >= H.ghostAt) { H.ghostAt = c + M1.lungeGhost.ms; H.ghosts++; this._ghost(P); }
    if (!P.alive && H.deadAt != null) {
      P.glowRing?.setVisible(false);
      const t = H.deadT, sg = H.deadFlip ? 1 : -1;
      if (!H.landed && t > 260) { H.landed = true; this.px.dust(P.x + sg * 16, P.y + 32, 14, 130); this.px.puddle(P.x + sg * 44, P.y + 34, 20); this.px.glow(P.x, P.y + 20, 60, 0x3fb4ff, 200, 0.12); }
      if (H.landed === true && t > 425) { H.landed = 2; this.px.dust(P.x + sg * 26, P.y + 34, 7, 90); }
      if (H.landed && !H.pool && t > 900) { H.pool = true; this.px.puddle(P.x + sg * 48, P.y + 34, 30); }
      // the pack coughs itself out
      if (t > 420 && t < 2600 && this._may(0.16)) this.px.sparks(P.x + sg * 38, P.y + 22, -Math.PI / 2, 1.2, 2, 150, RAMPS.jet, 6);
      if (t > 420 && this._may(0.12)) this.px.smoke(P.x + sg * 38, P.y + 22, 1, 6, 6);
    } else if (H.landed || H.pool) { H.landed = H.pool = false; P.glowRing?.setVisible(true); }
    else if (P.alive && P.glowRing && !P.glowRing.visible) P.glowRing.setVisible(true);
  }
  // the blade in his hands: its grip rides the painted fist from the wind-up to the follow-through
  _setBlade(P, p) {
    const w = this._gun(), d = P._meleeCastDir;
    if (!w || (p.kind !== 'melee' && p.kind !== 'flip' && p.kind !== 'slam')) return;
    const slam = p.kind === 'slam', a = slam ? d : d + this._blade(P), c = Math.cos(a), s = Math.sin(a), v = p.f.split('-')[1], way = p.flip ? -1 : 1, R = PLAYER.radius - 8;
    let x = 0, y = 0;
    if (p.kind === 'flip') y = -p.hop;
    else if (slam) { x = c * 12; y = v === 'side' ? 26 : v === 'front' ? 18 : v === 'down' ? 24 : v === 'up' ? 14 : 10; }
    else if (MELEE_HAND[v]) { const M = MELEE_HAND[v], q = Phaser.Math.Clamp(p.s, -1, 1), to = q > 0 ? M.low : M.high, k = Math.abs(q); x = way * (M.mid[0] + (to[0] - M.mid[0]) * k - 11) * CELL - c * R; y = (M.mid[1] + (to[1] - M.mid[1]) * k - 12) * CELL - s * R; }
    else if (v === 'side') { const q = p.s; x = way * CELL * (q > 0 ? 4.5 - 3.5 * q : 4.5 - 1.5 * q); y = CELL * (q > 0 ? 3 + q : 3 + 7 * q); }
    else { x = c * 5 * CELL; y = v === 'front' ? 3 * CELL : 0; }
    w.x = P.x + c * R + x; w.y = P.y + s * R + y; w.rotation = a;
  }
  // The gun he is drawn with: the P2-A2 loadout's own Image when that layer is up, P1's otherwise. Everything pinned to it
  // (its glow, the power cell, a muzzle flash) is placed anew by its owner every frame, so all of it can be moved along.
  _gun() { return this.scene._p2a?.loadout?.view || this.scene._p1Player?.weapon || null; }
  _moveGun(dx, dy) { if (dx || dy) for (const o of this._held()) { o.x += dx; o.y += dy; } }
  // THE GUN IN HIS HANDS. Where it rides is in the run's own frames (`gunRide`); this is which way it points. Shooting, it is
  // on the aim and only its muzzle rides the stride. Running without shooting he lets it down, and brings it up the moment
  // he shoots. Any change of his speed swings it, and it settles. Whole steps of its 64 pictures, nothing in between.
  _carry(P, H, p, c) {
    const K = M1.carry, w = this._gun(), v = P.body.velocity, dt = Math.min(this.dt, 40) / 1000, run = p?.kind === 'run', a = w ? w.rotation : 0, cs = Math.cos(a), sn = Math.sin(a);
    const hot = c - H.firedAt < K.afterMs || P.aiming || P.superAiming, to = run && !hot ? 1 : 0;
    H.low += Phaser.Math.Clamp(to - H.low, -this.dt / (hot ? K.upMs : K.restMs), this.dt / K.downMs);
    // thrown by what his body does along the barrel; a dash is a throw like any other, and is over sooner than the swing
    const [k, d, throwBy, most] = K.spring, dv = Phaser.Math.Clamp((v.x - H.vx) * cs + (v.y - H.vy) * sn, -260, 260);
    H.vx = v.x; H.vy = v.y; H.swingV += -dv * throwBy - (H.swing * k + H.swingV * d) * dt; H.swing = Phaser.Math.Clamp(H.swing + H.swingV * dt, -most, most);
    if (!w?.visible || !P.alive || P._meleeAnimT > 0 || !p || (hot && P.isDashing)) { H.tip = 0; return; }
    if (Math.abs(cs) > 0.17 || !H.side) H.side = cs < 0 ? -1 : 1;                                  // running straight up or down, a thumb a degree off must not turn it over
    const view = p.view || BODY[H.face][0], n = H.tip = Math.round(K.low[view] * H.low + (run ? gunTip(view, p.beat) * (hot ? 0.6 : 1) : 0) + (hot ? 0.3 : 1) * H.swing);
    // slung across him it hangs a cell lower, or the stock covers his visor
    if (H.low > 0.5 && view !== 'side' && view !== 'up') this._moveGun(0, CELL);
    if (n) this._turnGun(w, H.side * n * GUN_STEP, H.low > 0 ? H.side < 0 : null);
  }
  _turnGun(w, da, flip) {
    const c = Math.cos(da), s = Math.sin(da), x0 = w.x, y0 = w.y, r0 = w.rotation;
    for (const o of this._held()) {
      const dx = o.x - x0, dy = o.y - y0;
      if (dx || dy) { o.x = x0 + c * dx - s * dy; o.y = y0 + s * dx + c * dy; }
      o.rotation = o.rotation === r0 && o !== w ? r0 + da : o === w ? o.rotation : o.rotation + da;
      if (flip !== null) o.flipY = flip;
    }
    w.rotation = r0 + da;
  }
  // Everything drawn on the gun: B2's reactor skin (its gun, heat and swirl images, which have no names: known by their
  // frames), the power cell and glows, a muzzle flash. Moved without its skin, there are two guns.
  _held() {
    const s = this.scene, A = s._p2a, L = this.skin ||= s.sys.displayList.list.filter((o) => o.type === 'Image' && /^b2r/.test(o.texture?.key) && /^(gun|heat|sw|sh)-/.test(o.frame?.name));
    return [this._gun(), A?.heatGlow, A?.p2a3?.cell, A?.p2a3?.glow, ...L, ...(A?.flashes || []).flatMap((f) => [f.img, f.glow])].filter((o) => o?.scene && o.visible);
  }
  // What the step does to the air and the deck. The Shock Captain's grammar in his own cyan: jets at the spot he left, three
  // exposures of him on the way, a contour of light on the side the force is on, and jets the other way as he stops.
  _stepFx(P, H, p, c) {
    const S = M1.step, px = this.px, a = P.dashAngle, ca = Math.cos(a), sa = Math.sin(a), back = Math.atan2(-sa, -ca), t = c - H.dashAt, k = p?.beat, u = c - H.dashEnd;
    if (t < S.jetMs) {
      const len = 46 * (1 - t / S.jetMs) + 8, sx = Math.abs(sa) * 13;                               // two boots, side by side across the way he went
      for (const q of [-1, 1]) px.flame(H.x0 + q * sx - ca * 10, H.y0 + 40 - sa * 6 + (sx < 4 ? q * 3 : 0), back, len, 2.2, P.depth - 2.5);
    }
    const gone = Math.hypot(P.x - H.x0, P.y - H.y0), way = H.ms * PLAYER.dashSpeed / 1000;
    if (P.isDashing && H.traces < 3 && gone >= (way * H.traces) / 3) this._trace(P, H.traces++);
    if (k === 'skid' || k === 'hit') {
      if (!H.digs) { H.digs = true; px.sparks(P.x + ca * 26, P.y + 42 + sa * 12, a, 0.3, 5, 300, RAMPS.jet, 2); }
      const f = P.isDashing ? 1 : 1 - u / S.hitMs;
      if (f > 0) { const sx = Math.abs(sa) * 12; for (const q of [-1, 1]) px.flame(P.x + ca * 24 + q * sx, P.y + 40 + sa * 14 + (sx < 4 ? q * 3 : 0), a, 30 * f + 6, 1.8, P.depth - 2.5); }
      if (P.isDashing && this._may(0.55)) px.dust(P.x + ca * 24, P.y + 43 + sa * 10, 2, 170, a, 0.6, 2);
    }
    if (!P.isDashing && !H.bit) this._bite(P);
    // the contour: behind him as he is thrown, ahead of him as he is stopped, white the moment it lands
    const lead = k === 'skid' || k === 'hit', e = this.rim ||= this.scene.add.image(0, 0, P.texture.key).setName('m1-step-edge');
    if (!k || k === 'rise') { e.setVisible(false); return; }
    const sg = lead ? 1 : -1, hot = k === 'go' || (lead && (P.isDashing || u < 24));
    e.setTexture(P.texture.key, P.frame.name).setPosition(P.x + Math.round(ca) * sg * CELL, P.y + Math.round(sa) * sg * CELL).setFlipX(P.flipX).setDepth(P.depth - 0.4).setAlpha(hot ? 0.95 : lead ? 0.6 : 0.55).setTintFill(hot ? 0xe4fbff : lead ? 0x9fe6ff : 0x59c8ff).setVisible(P.visible);
    e._displayOriginX = P._displayOriginX; e._displayOriginY = P._displayOriginY;
  }
  /** One exposure of him, left on the way. The later it was taken the stronger it is and the sooner it goes. */
  _trace(P, i) {
    const [alpha, life] = M1.step.trace[i], g = this._img(P.texture.key, P.frame.name);
    g.setPosition(P.x, P.y).setFlipX(P.flipX).setScale(P.scaleX, P.scaleY).setDepth(P.depth - 3).setAlpha(alpha).setTintFill([0x2b7fc0, 0x3a9fdc, 0x59c8ff][i]);
    g._displayOriginX = P._displayOriginX; g._displayOriginY = P._displayOriginY;
    this.pieces.push({ img: g, y: P.y, t: 0, life, a: alpha });
    this.stats.traces = (this.stats.traces || 0) + 1;
  }
  // an afterimage: his own pose in one flat colour, stepping down twice and gone; crisp, never a fade
  _ghost(P) {
    const g = this._img(P.texture.key, P.frame.name);
    g.setPosition(P.x, P.y).setFlipX(P.flipX).setScale(P.scaleX, P.scaleY).setDepth(P.depth - 2).setAlpha(0.5).setTintFill(0x2b8fd0);
    g._displayOriginX = P._displayOriginX; g._displayOriginY = P._displayOriginY;
    this.pieces.push({ img: g, y: P.y, t: 0, life: 210, a: 0.5 });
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
      // a reward is a rim of light, not a wall; and the rim belongs to the glass, so a punch of the camera must not crop it
      const W = cam.width, h = cam.height, out = this.edgeCol != null ? 52 : 8, z = cam.zoom || 1, gx = (v) => W / 2 + (v - W / 2) / z, gy = (v) => h / 2 + (v - h / 2) / z;
      e.setOrigin(i === 3 ? 1 : 0, i === 1 ? 1 : 0).setFlip(i === 3, i === 1).setPosition(gx(i === 3 ? W + out : -out), gy(i === 1 ? h + out : -out)).setScale(1 / z).setAlpha(a * 0.85).setVisible(true);
    }
  }

  // ═════════════════════════════════════════════════════════════════════════
  // MELEE
  // ═════════════════════════════════════════════════════════════════════════
  _slash(x, y, ang, radius, stage) {
    const fin = stage >= 3;
    this.px.arc(x, y, ang, { radius: fin ? radius * 1.05 : radius, dir: stage === 2 ? 1 : -1, span: fin ? Math.PI * 1.7 : Math.PI * 0.95, thick: fin ? 4 : 4.6, sweep: fin ? 60 : 32, fade: fin ? 120 : 140 });
    if (!fin) { this.px.dust(x + Math.cos(ang) * 20, y + 30, 6, 130, ang, 0.8); this.px.glow(x + Math.cos(ang) * 40, y + Math.sin(ang) * 40, 74, 0x3fb4ff, 130, 0.13); }
    // sparks off the blade's edge as it passes
    for (let i = 0; i < (fin ? 14 : 7); i++) { const a = ang + this.px.r(-1.2, 1.2) * (fin ? 2 : 1); this.px.emit({ x: x + Math.cos(a) * radius, y: y + Math.sin(a) * radius, z: 4, vx: Math.cos(a) * this.px.r(40, 160), vy: Math.sin(a) * this.px.r(40, 160), life: this.px.r(120, 280), ramp: RAMPS.jet, size: 1, end: 1, drag: 3, delay: this.px.r(0, 80) }); }
  }
  _slam(x, y, radius) {
    // the ring is the blow's true reach, from where it is dealt; what breaks, breaks under the boots he comes to rest on
    const d = this.melee?.dir ?? 0, X = x + Math.cos(d) * 28, Y = y + Math.sin(d) * 28;
    this.px.glow(x, y + 16, radius * 0.8, 0x59c8ff, 220, 0.24);
    this.px.ring(x, y + 14, { r0: 20, r1: radius, ms: 330, w: 2.8, ramp: [0xffffff, 0xd9fbff, 0x7fe8ff, 0x2f9fe0, 0x1b5fa8] });
    this.px.dust(X, Y + 26, 22, 300);
    this.px.chips(X, Y + 18, 16, [0x8d99a6, 0x5d6672, 0x3b424c, 0x262b32], 260);
    this.px.sparks(X, Y + 14, 0, Math.PI, 12, 330, RAMPS.jet, 4);
    this._cracks(X, Y + 16, radius * 0.62);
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
    if (B && B.at === this.clock && Math.hypot(e.x - B.x, e.y - B.y) > 6) return Math.atan2(e.y - B.y, e.x - B.x);       // not from his own blast: that has no side
    if (this.melee && !this.melee.finisher) return this.melee.dir;
    const v = e.body?.velocity, P = this.scene.player, dx = e.x - P.x, dy = e.y - P.y;
    if (v && Math.hypot(v.x, v.y) > 90 && v.x * dx + v.y * dy > 0) return Math.atan2(v.y, v.x);      // a charger is still coming on when the shot lands
    return Math.atan2(dy, dx);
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
    if (swarm) { const k = snap ? 1 : 0.5, c = grain(e); e._displayOriginX -= Math.round(cs * k) * c; e._displayOriginY += (snap ? 1 : 0) * c; return used; }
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
    if (swarm) { const k = snap ? 2 : held ? 1 : 0, c = grain(e); e._displayOriginX -= Math.round(cs * k) * c; e._displayOriginY -= Math.round(sn * k) * c; return used; }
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
    // the shipped hit handler has already put him in his FRONT hurt frame: he dies as he was last drawn
    const D = this._data(e), L = D.last?.[0] === e.texture ? D.last : [e.texture, e.frame, e.flipX], w = e.weaponSprite, key = D.key || e.anims?.currentAnim?.key || '';
    // a swarmling of `&model=s1` is drawn on a trimmed quad, 4 px a texel. Its corpse frames are whole: the same size on
    // screen is their own scale, and the same place their own middle (its feet are 29.4 px under it)
    const fr = L[1], cut = fr.data.cut, trim = fr.cutWidth !== cut.w, scale = trim ? 4 / 6 : e._baseScale || 1;
    return { e, x: e.x, y: e.y, kind, push: this._pushOf(e), tex: e.texture.key, skin: trim ? `m1-dead-${e.texture.key}` : e.texture.key, frame: fr.name, flip: L[2], scale, dox: trim ? cut.w / 2 : e._displayOriginX, doy: trim ? cut.h - 29.4 / scale : e._displayOriginY,
      type: e.enemyType, vx: e.body?.velocity.x || 0, vy: e.body?.velocity.y || 0, aim: e._aim ?? 0, view: key.endsWith('back') ? 'back' : key.endsWith('front') ? 'front' : 'side',
      weapon: w?.active && w.visible && w.texture.key !== '__MISSING' ? w : null, seed: this._data(e).seed, fell: false, big: e._elite || e._miniBoss };
  }
  fall(d) {
    d.fell = true; this.fallId = (this.fallId || 0) + 1;
    this.stats.falls[d.kind] = (this.stats.falls[d.kind] || 0) + 1;
    const blood = d.type === 'swarmling' ? RAMPS.oil : RAMPS.blood, sg = Math.cos(d.push) >= 0 ? 1 : -1;
    const sheet = FALLS[d.tex];
    if (d.kind === 'burn') this._burn(d);
    else if (d.kind === 'cut' && d.type !== 'swarmling') { this._cut(d, sg); this.px.blood(d.x, d.y - 4, d.push, 14, blood, 260, 0.6); }
    else if (d.kind === 'gib') { this._gibs(d); this.px.blood(d.x, d.y, 0, 12, blood, 260, Math.PI); this.px.puddle(d.x, d.y + 28, 22, blood); }
    else if (sheet) { this._topple(d, sheet, sg); this.px.blood(d.x, d.y - 6, d.push, d.type === 'swarmling' ? 7 : 11, blood, 210); if (d.type === 'swarmling') this.px.sparks(d.x, d.y, d.push, 1, 8, 260); }
    else this._gibs(d);
    if (d.weapon) this._throw(d.weapon, d.y + 34, d.push, d.kind === 'gib' ? 260 : 200, M1.corpse.ms);
  }
  // Bodies are a trail, not a carpet: the oldest DEAD goes first, all of him, one every `goMs`.
  _budget() {
    const dead = new Set(); let imgs = 0, old = null;
    for (const b of this.bodies) { if (b.kind === 'burn' || b.life > 1e8 || b.going) continue; imgs++; dead.add(b.id); old ??= b.id; }
    if ((dead.size <= M1.corpse.max && imgs <= M1.corpse.parts) || this.clock - (this.goneAt ?? -1e9) < M1.corpse.goMs) return;
    this.goneAt = this.clock;
    for (const b of this.bodies) if (b.id === old && b.kind !== 'burn') { b.t = Math.max(b.t, b.life); b.going = true; }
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
    const behind = Math.cos(d.aim - d.push) > 0.25, tall = !sheet.shell && Math.abs(Math.cos(d.push)) < 0.5, view = tall ? (Math.sin(d.push) < 0 ? 'up' : 'down') + (behind ? 'F' : '') : d.view === 'side' ? (behind ? 'sideF' : 'side') : d.view;
    const im = this._img(sheet.key, FALL_VIEWS.indexOf(view) * FALL_FRAMES), heavy = d.type === 'shielded' || d.big, sp = Phaser.Math.Clamp(Math.hypot(d.vx, d.vy), 90, 260) * (heavy ? 0.6 : 1);
    im.setFlipX(tall ? d.seed > 0.5 : sg > 0).setScale(d.scale).setPosition(d.x, d.y);
    im._displayOriginX = (sheet.F / 2) * sheet.cell; im._displayOriginY = sheet.oy * sheet.cell;
    this.bodies.push({ id: this.fallId, img: im, kind: 'fall', base: FALL_VIEWS.indexOf(view) * FALL_FRAMES, x: d.x, y: d.y, z: 0, vx: Math.cos(d.push) * sp, vy: Math.sin(d.push) * sp * 0.7, t: 0, slow: heavy ? 1.45 : 1, life: M1.corpse.ms, blood: d.type === 'swarmling' ? RAMPS.oil : RAMPS.blood, sg, shell: sheet.shell, heavy, tall: tall ? (view[0] === 'u' ? -1 : 1) : 0, oy: sheet.oy * sheet.cell, drop: FALL_DROP[view] });
  }
  // CUT: the trunk slides off the legs along the stroke; the legs stand a moment longer
  _dark(d) { const k = `m1-dead-${d.tex}`; return this.scene.textures.exists(k) ? k : d.tex; }
  _cut(d, sg) {
    const key = this._dark(d), fr = this.scene.textures.get(d.tex).get(d.frame), cell = 4, H = fr.cutHeight / cell, y = Math.round(H * 0.6) * cell;
    const part = (y0, y1, o) => { const im = this._img(key, d.frame).setFlipX(d.flip).setScale(d.scale); im.setCrop(0, y0, fr.cutWidth, y1 - y0); const cy = (y0 + y1) / 2; im._displayOriginX = fr.cutWidth / 2; im._displayOriginY = cy; const off = (cy - d.doy) * d.scale; this.bodies.push({ id: this.fallId, img: im, kind: 'part', x: d.x, y: d.y + 34, z: 34 - off, floor: ((y1 - y0) / 2) * d.scale * 0.55, vx: 0, vy: 0, vz: 0, t: 0, life: M1.corpse.ms * 0.8, spin: 0, q: 0, blood: d.type === 'swarmling' ? RAMPS.oil : RAMPS.blood, ...o }); };
    part(y, fr.cutHeight, { stand: 190, tip: -sg, vx: 0 });
    part(0, y, { vx: Math.cos(d.push) * 150 + sg * 40, vy: Math.sin(d.push) * 90, vz: 95, spin: sg * 210, stop: 1 });
    // the edge still glows where the blade went through
    const Y = d.y + (y - d.doy) * d.scale;
    for (let i = -4; i <= 4; i++) this.px.emit({ x: d.x + i * CELL, y: Y, life: this.px.r(260, 460), ramp: [0xffffff, 0xd9fbff, 0x7fe8ff, 0xf08030, 0x8a3a1c], size: 1, end: 1 });
    this.px.sparks(d.x, Y, d.push, 0.6, 10, 320, RAMPS.jet, 2);
  }
  // GIBS: a blast takes him apart: five pieces of his own body on ballistic arcs
  _gibs(d) {
    const fr = this.scene.textures.get(d.skin).get(d.frame), W = fr.cutWidth, H = fr.cutHeight, sw = d.type === 'swarmling';
    const cuts = sw ? [[0, 0, 0.5, 0.6], [0.5, 0, 0.5, 0.6], [0.2, 0.6, 0.6, 0.4]] : [[0.25, 0, 0.5, 0.42], [0.1, 0.42, 0.4, 0.28], [0.5, 0.42, 0.4, 0.28], [0.2, 0.68, 0.3, 0.32], [0.5, 0.68, 0.3, 0.32]];
    cuts.forEach(([x, y, w, h], i) => {
      const q = (v) => Math.round(v / 4) * 4, cx = q(x * W), cy = q(y * H), cw = q(w * W), ch = q(h * H), im = this._img(this._dark(d), d.frame).setFlipX(d.flip).setScale(d.scale).setTint(0x8c8480);
      im.setCrop(cx, cy, cw, ch); im._displayOriginX = d.flip ? W - cx - cw / 2 : cx + cw / 2;      // a flipped frame is cropped from its other side
      im._displayOriginY = cy + ch / 2;
      const a = d.push + this.px.r(-1.1, 1.1) + (i - cuts.length / 2) * 0.35, v = this.px.r(90, 230);
      this.bodies.push({ id: this.fallId, img: im, kind: 'part', x: d.x + (cx + cw / 2 - W / 2) * (d.flip ? -1 : 1) * d.scale, y: d.y + 30, z: 30 - (cy + ch / 2 - d.doy) * d.scale, floor: (ch / 2) * 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: this.px.r(170, 290), t: 0, life: M1.corpse.ms * 0.6, spin: this.px.r(50, 90) * (this.rnd() < 0.5 ? -1 : 1), q: 0, bounce: 0.35, smoke: true, blood: sw ? RAMPS.oil : RAMPS.blood });
    });
  }
  // BURNT: the Super. The body chars where it stands and leaves from the head down, cell by cell, on the wind of it
  _burn(d) {
    const im = this._img(d.skin, d.frame).setFlipX(d.flip).setScale(d.scale).setPosition(d.x, d.y).setDepth(d.y).setTintFill(0xffffff), cell = d.type === 'swarmling' && FALLS[d.tex] ? FALLS[d.tex].cell : 4;
    im._displayOriginX = d.dox; im._displayOriginY = d.doy;
    this.bodies.push({ id: this.fallId, img: im, kind: 'burn', d, cell, g: readFrame(this.scene, d.skin, d.frame, cell), row: 0, x: d.x, y: d.y, t: -90, life: 1e9 });
    this.px.glow(d.x, d.y + 20, 56, 0xff7a30, 260, 0.16);
    this.px.scorch(d.x, d.y + 32, 26);
  }
  // his weapon leaves his hands: from where they held it, at the nearest eighth of a turn
  _throw(w, floorY, push, v, life) {
    const key = gunSheet(this.scene, w.texture.key), fl = w.flipY ? -1 : 1, ox = (0.5 - w.originX) * w.width, oy = (0.5 - w.originY) * w.height * fl, c = Math.cos(w.rotation), s = Math.sin(w.rotation);
    const x = w.x + ox * c - oy * s, cy = w.y + ox * s + oy * c, im = this._img(key, 0).setFlipY(fl < 0).setScale(Math.abs(w.scaleX) || 1), a = push + (this.rnd() < 0.5 ? -1 : 1) * this.px.r(0.8, 1.35);      // wide of him, not onto him
    this.bodies.push({ id: this.fallId, img: im, kind: 'part', weapon: true, x, y: floorY, z: Math.max(6, floorY - cy), floor: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: 105, t: 0, life, spin: this.rnd() < 0.5 ? -1 : 1, q: 0, bounce: 0.3, ang0: Math.round(w.rotation / (Math.PI / 4)) });
  }
  // eighths of a turn from two painted frames: flat and 45 degrees, the rest are quarter turns
  _gunPose(b, over) {
    const im = b.img;
    const e = (((b.ang0 + b.spin * Math.floor(b.q / 62)) % 8) + 8) % 8, odd = e & 1;
    // at rest it lies a little off the horizontal, muzzle toward the quarter it was turning through
    if (b.down) { im.setFrame(over > 0 ? Math.min(5, 3 + Math.floor(over / M1.corpse.thinMs)) : 2, false, false).setAngle(0).setFlip(e > 2 && e < 6, e > 4); return; }
    im.setFrame(odd, false, false).setAngle((im.flipY && odd ? e + 1 : e - odd) * 45);
  }
  _clearBodies() { for (const b of [...this.bodies, ...this.pieces]) this._drop(b.img); this.bodies.length = this.pieces.length = 0; }

  _bodies(dt) {
    const s = dt / 1000;
    let w = 0;
    for (const p of this.pieces) { p.t += dt; if (p.t >= p.life) { this._drop(p.img); continue; } p.img.setAlpha(p.a * (p.t < p.life / 3 ? 1 : p.t < (p.life * 2) / 3 ? 0.6 : 0.3)).setDepth(Math.min(p.y, this.scene.player.depth) - 2); this.pieces[w++] = p; }
    this.pieces.length = w; w = 0;
    this._budget();
    const B = this.scene.roomSpec?.bounds, x0 = 28, y0 = 28, x1 = (B?.w ?? 1e9) - 28, y1 = (B?.h ?? 1e9) - 40;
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
        b.vx *= k; b.vy *= k; b.x = Phaser.Math.Clamp(b.x + b.vx * s, x0, x1); b.y = Phaser.Math.Clamp(b.y + b.vy * s, y0, y1);
        const f = b.shell ? (t < 50 ? 0 : t < 105 ? 1 : 2) : t < 70 ? 0 : t < 135 ? 1 : 2;
        const hop = t < 135 ? Math.sin((t / 135) * Math.PI) * (b.heavy ? 6 : 14) : t < 235 ? Math.sin(((t - 135) / 100) * Math.PI) * (b.heavy ? 2 : 5) : 0;
        if (f === 2 && !b.down) { b.down = true; this.px.dust(b.x + (b.tall ? 0 : b.sg * 10), b.y + 30 + b.tall * 14, b.heavy ? 14 : 8, b.heavy ? 150 : 100); if (b.heavy) this.px.ring(b.x, b.y + 30, { r0: 10, r1: 52, ms: 220, w: 1, ramp: RAMPS.dust, squash: 0.6 }); }
        if (b.down && !b.p1 && t > 260) { b.p1 = true; this.px.puddle(b.x - (b.tall ? 0 : b.sg * 6), b.y + (b.tall < 0 ? 14 : b.tall ? 62 : 32), b.shell ? 12 : 15, b.blood); }
        if (b.down && !b.p2 && t > 900) { b.p2 = true; if (!b.shell) this.px.puddle(b.x - (b.tall ? 0 : b.sg * 6), b.y + (b.tall < 0 ? 12 : b.tall ? 64 : 33), 25, b.blood); }
        if (b.shell && t > 240 && t < 1400 && this._may(0.05)) this.px.sparks(b.x, b.y + 10, -1.57, 1.2, 2, 120);
        im.setFrame(b.base + (over > 0 ? Math.min(FALL_FRAMES - 1, 3 + Math.floor(over / M1.corpse.thinMs)) : f), false, false);
        if (b.drop) im._displayOriginY = b.oy - b.drop[Math.min(5, f)] * CELL;
        im.setPosition(b.x, b.y - Math.round(hop / 2) * 2).setDepth(b.down ? 9 + b.y * 0.0003 : b.y);      // the dead lie under every warning on the floor (10 to 13)
        if (t < 34) im.setTintFill(0xffffff); else if (t < 500) im.clearTint(); else im.setTint(t < 900 ? 0xb4b0b4 : 0x8a868c);
        continue;
      }
      // a loose part
      if (b.stand > 0) { b.stand -= dt; if (b.stand <= 0) { b.vx = b.tip * 34; b.vz = 40; b.spin = b.tip * 90; b.stop = 1; } }
      else if (!b.down) {
        b.vz -= (b.smoke ? 760 : 1050) * s; b.z += b.vz * s; b.x = Phaser.Math.Clamp(b.x + b.vx * s, x0, x1); b.y = Phaser.Math.Clamp(b.y + b.vy * s, y0 + 20, y1 + 30); b.q += dt;
        if (b.smoke && b.z > 14 && b.t < 420 && this._may(0.3)) this.px.emit({ x: b.x, y: b.y, z: b.z, vz: 14, life: 240, ramp: RAMPS.smoke, size: 2, end: 1 });
        if (b.z <= b.floor && b.vz < 0) {
          b.z = b.floor;
          if (b.bounce && b.vz < -90) { b.vz *= -b.bounce; b.vx *= 0.5; b.vy *= 0.5; this.px.dust(b.x, b.y, 2, 50); }
          else { b.down = true; if (!b.weapon) { this.px.dust(b.x, b.y, 4, 70); this.px.puddle(b.x, b.y + 2, 11, b.blood); } }
        }
      }
      // turned in quarter steps, so its pixels stay square; a thrown weapon in eighths, from its own two painted angles
      if (b.weapon) this._gunPose(b, over);
      else {
        const turns = b.spin ? Math.min(b.stop ? 1 : 99, Math.floor(b.q / Math.abs(b.spin))) * Math.sign(b.spin) : 0;
        im.setAngle(b.down && b.stop ? 90 * Math.sign(b.spin) : turns * 90);
        if (over > 0) im.setAlpha([0.7, 0.45, 0.2][Math.min(2, Math.floor(over / M1.corpse.thinMs))]);
      }
      im.setPosition(b.x, b.y - Math.round(b.z / 2) * 2).setDepth(b.down ? 9 + b.y * 0.0003 + (b.weapon ? 0.3 : 0) : b.y);
      if (b.down && !b.dimmed && !b.smoke) { b.dimmed = true; im.setTint(b.weapon ? 0xb8b8c0 : 0x9a969c); }
    }
    this.bodies.length = w;
  }
  _burnStep(b) {
    // white, orange, then char where he stands
    const lit = b.t < -56 ? 0xffffff : b.t < -20 ? 0xf08a30 : 0x1a1210;
    if (b.lit !== lit) { b.lit = lit; b.img.setTintFill(lit); }
    if (b.t < 0) return true;
    const g = b.g, d = b.d, rows = Math.min(g.h, Math.floor(b.t / 13)), c = b.cell * d.scale, L = d.x - d.dox * d.scale, T = d.y - d.doy * d.scale, X = (x) => L + (d.flip ? g.w - 1 - x : x) * c;
    const keep = this.bodies.length > 6 ? 0.34 : 0.6;
    for (; b.row < rows; b.row++) for (let x = 0; x < g.w; x++) {
      if (!g.c[b.row * g.w + x] || this.rnd() > keep) continue;
      this.px.emit({ x: X(x), y: d.y + 34, z: d.y + 34 - (T + b.row * c), vx: Math.cos(d.push) * this.px.r(20, 130), vy: Math.sin(d.push) * this.px.r(10, 70), vz: this.px.r(10, 90), drag: 1.2, life: this.px.r(260, 720), ramp: RAMPS.ash, size: 1, end: 1 });
    }
    if (rows >= g.h) return false;
    b.img.setCrop(0, rows * b.cell, g.w * b.cell, (g.h - rows) * b.cell);
    // the edge it is eaten along: ragged, and still burning
    for (let x = 0; x < g.w; x++) {
      const n = Math.imul(x * 73 + (rows >> 1) * 37 + 11, 2654435761) >>> 30;
      for (let j = 0; j <= n; j++) { const r = rows - j; if (r >= 0 && g.c[r * g.w + x]) this.px.dot(X(x), T + r * c, c, j === n ? (n > 1 ? 0xffd9a0 : 0xf08030) : j ? 0x1a1210 : 0x8a3a1c); }
    }
    return true;
  }
}
/** Read-only state for the tests. */
export function motionState() { return ctl; }
