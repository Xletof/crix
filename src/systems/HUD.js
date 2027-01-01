// THE HUD: what lies over the fight. This scene owns the state, the events and the touch; what it looks like is in `src/ui/`: the beam
// on top (bar.js), the picture's edge (edge.js), what is said over the fight (call.js), what lies by the thumbs (hands.js), and the door
// or the dark over a change of room (doors.js). Design and rules: docs/engineering/ui.md.
import Phaser from 'phaser';
import { VIEW, PLAYER, HUDCFG, DARKNESS } from '../config.js';
import { Joystick } from './Joystick.js';
import { SuperButton } from './SuperButton.js';
import { DashButton } from './DashButton.js';
import { MeleeButton } from './MeleeButton.js';
import { HackMinigame } from './HackMinigame.js';
import { getControl } from './controlLayout.js';
import { isEncDebug, getEncForce, setEncForce, isChampDebug, getFeel, isRedKey } from './debug.js';
import { RunStick } from '../feel/RunStick.js';
import { CoreKey } from '../feel/CoreKey.js';
import { BladeKey } from '../feel/BladeKey.js';
import { ENCOUNTERS } from '../data/encounters.js';
import { ROOMS } from '../data/rooms.js';
import { SFX } from './FX.js';
import { isEng } from './engFlags.js';
import { ensure, pic, words, box, wrap, Lid, comma, C, hex } from '../ui/kit.js';
import { Bar } from '../ui/bar.js';
import { Edge } from '../ui/edge.js';
import { Calls } from '../ui/call.js';
import { letterWorld } from '../ui/signs.js';
import { Second, Offer, cell } from '../ui/hands.js';
import { Doors, Iris } from '../ui/doors.js';
import { ODD } from '../ui/voice.js';

const DOOR_DEPTH = 33;   // over the fight and the edge's teeth, under everything he holds or reads

export class HUDScene extends Phaser.Scene {
  constructor() {
    super('HUD');
  }

  create({ game }) {
    this.gameScene = game;
    this.cameras.main.setRoundPixels(true);

    ensure(this);

    // The beam: lives, health, sector, wave, score, objective. Its height is the shared inset the game camera is pushed down by, so the
    // world never renders behind it (GameScene camera setViewport).
    this.bar = new Bar(this);
    this.hpText = this.bar.hp; this.chamberText = this.bar.place; this.timerText = this.bar.wave; this.surgeText = this.bar.left;
    this.scoreText = this.bar.score; this.objText = this.bar.job;
    // Under the beam, left: what is odd about this room, and the hit streak that charges the super and the blade faster.
    this.modifierText = words(this, 16, 0, '', { ox: 0, color: C.red, depth: 34 });
    this.multText = words(this, 16, 0, '', { ox: 0, color: C.sky, depth: 34 }).setAlpha(0);

    // The edge: where a hit came from, how close he is to gone, who is off the screen, where the way out is.
    this.edge = new Edge(this);
    this._bossPhase = 1;

    // What is said: the banner, the medals, the count, the sign over an open door, a nemesis' own bar, points.
    this.calls = new Calls(this);
    this.banner = this.calls.banner; this.sectorSign = this.calls.sign; this.signMain = this.calls.signMain; this.signSub = this.calls.signSub;
    this.duelBar = this.calls.duelBar; this.duelName = this.calls.duelName; this.comboText = this.calls.combo;
    this._signShown = false;
    // `_duelFoe` is the live enemy; it is dropped on duel-end so a recycled pool sprite can never keep the bar alive.
    this._duelFoe = null;
    this._underBar();
    this.drawLives(3);

    // The pistol's cells (above the aim stick) and the second weapon (above the move stick). Both ride with their stick, so their
    // positions come from _layoutChrome() rather than from HUDCFG directly.
    this.ammoPips = [];
    for (let i = 0; i < PLAYER.ammoMax; i++) this.ammoPips.push(cell(this));
    this.second = new Second(this);

    // Super button (lightsaber hilt) — by default big and inside the right-thumb
    // arc. Tap auto-aims + fires; drag to aim manually.
    //
    // Every touch widget below takes its x / y / scale from controlLayout.js
    // (Pause > CONTROLS edits it). The `radius` passed here is the *unscaled*
    // base; the widget multiplies it by the layout scale itself.
    const superL = getControl('superBtn');
    this.superButton = new (isRedKey() ? CoreKey : SuperButton)(this, {
      x: superL.x,
      y: superL.y,
      scale: superL.scale,
      radius: 58,
      joystick: this.joystickRight,
      onAim: (v) => this.gameScene?.player?.setSuperAimInput(v),
      onRelease: (v) => this.gameScene?.player?.releaseSuperAim(v),
      isReady: () =>
        !!this.gameScene?.player &&
        this.gameScene.player.superCharge >= PLAYER.superHitsToCharge,
    });

    // Dash button (chevrons pointing right >>) — thumb-arc diagonal below super
    const dashL = getControl('dashBtn');
    this.dashButton = new DashButton(this, {
      x: dashL.x,
      y: dashL.y,
      scale: dashL.scale,
      radius: 56,
      onPress: () => {
        const p = this.gameScene?.player;
        if (p?.alive) {
          p.tryDash();
        }
      },
      isReady: () => {
        const p = this.gameScene?.player;
        return !!p?.alive && p.dashCharges > 0 && !p.isDashing;
      }
    });

    // Melee "Broken Wings" button — left of super, above dash. Must also be
    // listed in fireStick.shouldClaim above or taps here leak into the primary.
    const meleeL = getControl('meleeBtn');
    this.meleeButton = new (isRedKey() ? BladeKey : MeleeButton)(this, {
      x: meleeL.x,
      y: meleeL.y,
      scale: meleeL.scale,
      radius: 46,
      onAim: (v) => {
        const p = this.gameScene?.player;
        if (!p?.alive) return;
        // First aim event of a press starts the hold clock; the rest just steer.
        if (!p._meleeHoldActive) p.beginMeleeAim();
        p.setMeleeAimInput(v);
      },
      onRelease: (v) => this.gameScene?.player?.releaseMeleeAim(v),
      isReady: () => {
        const p = this.gameScene?.player;
        if (!p?.alive) return false;
        // Mid-combo the button stays live even with an empty meter, because
        // casts 2 and 3 are free inside the window.
        return p.meleeReady || (p._comboStage > 0 && p._comboWindowMs > 0);
      },
    });

    // Pause button — top-right play-area corner (right half, excluded from the
    // fire stick's claim region so tapping it never starts an aim drag).
    this._buildPauseButton();
    // PHASE A TEST HARNESS. Built only under `?encdbg` — see systems/debug.js.
    // Either flag raises it: `?champdbg=1` on its own still needs a way to
    // confirm the Champion is actually on the floor.
    if (isEncDebug() || isChampDebug()) this._buildEncounterDebug();

    // Joysticks
    const moveL = getControl('moveStick');
    const fireL = getControl('fireStick');
    this.moveStick = new (getFeel() ? RunStick : Joystick)(this, 'left', {
      x: moveL.x, y: moveL.y, scale: moveL.scale,
      onMove: (v) => this.gameScene?.player?.setMoveInput(v),
      onEnd: () => this.gameScene?.player?.setMoveInput({ x: 0, y: 0, force: 0 }),
    });
    this.fireStick = new Joystick(this, 'right', {
      x: fireL.x, y: fireL.y, scale: fireL.scale,
      shouldClaim: (pointer) => {
        // Don't claim the pointer if the user is interacting with the
        // hack mini-game or the super button — keeps fire input from
        // leaking into other UI.
        if (this.hackMinigame && this.hackMinigame.state !== 'idle') return false;
        return !this.superButton.containsPoint(pointer.x, pointer.y)
          && !this.dashButton.containsPoint(pointer.x, pointer.y)
          // Optional chaining: the stick is constructed before the buttons, so
          // before meleeButton exists this correctly falls through to "claim".
          && !this.meleeButton?.containsPoint(pointer.x, pointer.y)
          && !this._overPauseBtn(pointer.x, pointer.y)
          // Debug only: the strip does not exist without `?encdbg`, and this
          // returns false immediately when it does not, so ordinary play
          // pays one null check and changes in no other way.
          && !this._overEncBtn(pointer.x, pointer.y);
      },
      onStart: () => this.gameScene?.player?.setAimInput({ x: 0, y: 0, force: 0 }),
      onMove: (v) => {
        if (this.hackMinigame && this.hackMinigame.state !== 'idle') return;
        this.gameScene?.player?.setAimInput(v);
      },
      onEnd: (v) => {
        if (this.hackMinigame && this.hackMinigame.state !== 'idle') return;
        this.gameScene?.player?.releaseAim(v);
      },
    });

    // ── Something to do here: the knife behind a guard, the slice at a terminal ───
    // Same place, never both: a terminal and a guard's back do not coincide. The terminal does NOT open the puzzle by itself. It lies left
    // of the blade's lid, which it used to cover, and wholly in the left half: a tap there can never start (and fire) the aim stick.
    const ox = 276, oy = VIEW.height - 330;
    this._knife = new Offer(this, ox, oy, 'btn-knife', 'KNIFE'); this._slice = new Offer(this, ox, oy, 'btn-slice', 'SLICE');
    this.takedownBtn = this._knife.box; this.hackBtn = this._slice.box;
    this._takedownReady = false;
    this.takedownZone = this.add.zone(ox, oy, 110, 110).setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    this.takedownZone.on('pointerdown', () => {
      if (this._takedownReady) this.gameScene?.performTakedown();
    });
    this.input.keyboard?.on('keydown-Q', () => {
      if (this._takedownReady) this.gameScene?.performTakedown();
    });
    this._hackReady = false;
    this.hackZone = this.add.zone(ox, oy, 110, 110).setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    this.hackZone.on('pointerdown', () => {
      if (this._hackReady) this.gameScene?.requestHack();
    });
    this.input.keyboard?.on('keydown-E', () => {
      if (this._hackReady) this.gameScene?.requestHack();
    });

    // Events
    const ge = this.gameScene.events;
    // Bind to the GAME scene's emitter, tracking each handler so it can be
    // removed by REFERENCE on shutdown.
    //
    // This used to be a long list of `ge.off('name')` calls, which remove EVERY
    // listener for that name — including GameScene's own. GameScene listens for
    // boss-start, boss-phase and boss-died too, and `scene.stop('HUD')` is
    // deferred to the end of the frame, so on a restart the HUD's shutdown ran
    // AFTER the new GameScene had already re-registered: the HUD silently tore
    // the fresh scene's boss handlers straight back off again. Caught by
    // tests/smoke-restart.mjs, which counts listeners across four restarts.
    const bound = [];
    const gbind = (event, fn, ctx) => { bound.push([event, fn, ctx]); ge.on(event, fn, ctx); };

    gbind('player-hp-changed',    this.refreshHp,    this);
    this._onPlayerHurt = (amt, dir) => { this.refreshHp(); if (typeof dir === 'number') this.edge.bite(dir + Math.PI); };
    gbind('player-hurt',          this._onPlayerHurt);
    gbind('player-ammo-changed',  this.refreshAmmo,  this);
    gbind('player-fire',          this.refreshAmmo,  this);
    gbind('player-super-changed', this.refreshSuper, this);
    gbind('player-super-ready',   this.refreshSuper, this);
    gbind('player-melee-changed', this.refreshMelee, this);
    gbind('player-melee-ready',   this.refreshMelee, this);
    gbind('player-melee-cast',    this.refreshMelee, this);
    // SUPPRESSION. The HUD REFLECTS the rule; it does not create it — the gate
    // lives in Player.tryFireSuper / Player.tryMeleeCombo, so a hidden or
    // stale button cannot let a Super through.
    gbind('player-suppressed',    this._onSuppressed, this);
    gbind('player-suppress-end',  this._onSuppressEnd, this);
    gbind('player-super-denied',  this._onSuperDenied, this);
    // Player.accuracyMult: hits in a row, reset by a miss; the super and the blade fill that many times faster. Not the chain of kills
    // (showCombo), which is why it is called CHARGE and wears his colour.
    this._onMultChanged = (mult, streak) => {
      const on = streak > 0;
      if (on) this.multText.setText(`CHARGE X${mult.toFixed(1)}`).setColor(mult > 1 ? C.sky : C.steel);
      this.multText.setAlpha(on ? 1 : 0);
    };
    gbind('player-mult-changed',  this._onMultChanged);
    gbind('room-start',           (n, total, spec) => {
      // Belt-and-braces hide: the per-frame driver also clears the sign when
      // doorZone is destroyed on room load, but a stale permanent sign burned
      // onto a fresh room is the worst failure mode for this element.
      this.hideSectorSign();
      this.refreshChamber(n, total, spec);
    });
    gbind('boss-start',           ()               => this.showBanner('VADER APPROACHES', '#ff2828'));
    gbind('boss-phase',           (phase)          => { this._bossPhase = phase; this.showBanner('ENRAGED!', '#ff8888'); });
    gbind('boss-died',            ()               => { this._bossPhase = 1; });
    gbind('show-banner',          (text, color)    => this.showBanner(text, color));
    gbind('duel-start',           (foe)            => this.startDuel(foe));
    gbind('duel-end',             ()               => this.endDuel());
    gbind('lives-changed',        (n)              => this.drawLives(n));
    gbind('secondary-equipped',     (id)           => this.refreshSecondary(id));
    gbind('secondary-ammo-changed', ()             => this.refreshSecondary());
    gbind('postupdate',             ()             => this._afterGame());
    gbind('takedown-available',     (avail)        => this.setTakedownVisible(avail));
    gbind('objective-update',       (done, total)  => this.refreshObjective(done, total));
    gbind('wave-update',            (n, total)     => this.refreshWave(n, total));
    gbind('score-changed',          (t, d)         => this.refreshScore(t, d));
    gbind('score-popup',            (x, y, n, l, m) => this.showScorePopup(x, y, n, l, m));
    gbind('score-medal',            (name, pts, col) => this.showMedal(name, pts, col));
    gbind('wave-remaining',         (k)            => this.refreshWaveRemaining(k));
    gbind('modifier-active',        (name, color)  => this.refreshModifier(name, color));
    gbind('set-darkness',           (on, mode)     => this.setDarkness(on, mode));
    gbind('hack-prompt',            (avail)        => this.setHackVisible(avail));
    gbind('show-combo',             (n)            => this.showCombo(n));
    gbind('hack-start',             (terminal)     => {
      this.setHackVisible(false);
      this.hackMinigame?.start(terminal);
    });
    gbind('hack-cancel',            ()             => this.hackMinigame?.cancel());

    // Spin up the slicing mini-game (hidden until hack-start fires)
    this.hackMinigame = new HackMinigame(this);

    this._installDoors();

    const onHudShutdown = () => {
      for (const [event, fn, ctx] of bound) ge.off(event, fn, ctx);
      this._closeDoors();
      // THE SCENE INSTANCE OUTLIVES ITS DISPLAY LIST. Phaser reuses the scene object across `scene.start()`, so anything drawable cached on
      // `this` survives the restart destroyed, and the next setText on it reaches into nothing and takes the run with it. The parts are
      // rebuilt in `create`; what is made on first use (the medal) and what counts time (its queue: a `_medalShowing` left true means
      // every later medal waits for a drain that never comes) goes here.
      this.comboText = null;
      this._medalText = null;
      this._medalQueue = null;
      this._medalShowing = false;
      this.calls = null; this.edge = null; this.bar = null; this.second = null;
      for (const ov of Object.values(this._overlays || {})) ov.destroy();
      this._overlays = null;
      this._darkTweens = null;
      this.darknessOverlay = null;
      this.hackMinigame?.shutdown();
      this.hackMinigame = null;
      this.moveStick?.shutdown();
      this.fireStick?.shutdown();
      this.superButton?.shutdown();
      this.meleeButton?.shutdown();
      this.dashButton?.shutdown();
      // `?eng=lc31` (register #31): the pause-button resume handler is per run, like this one.
      if (isEng('lc31') && this._onPauseResume) { this.events.off('resume', this._onPauseResume); this._onPauseResume = null; }
    };
    // `?eng=lc31` (register #31): Phaser reuses the scene instance, so `on` stacked one shutdown handler per
    // restart (each re-ran the whole teardown at every later shutdown). `once` removes itself.
    if (isEng('lc31')) this.events.once('shutdown', onHudShutdown);
    else this.events.on('shutdown', onHudShutdown);

    this._layoutChrome();
    this.refreshHp();
    this.refreshAmmo();
    this.refreshSuper();
    this.refreshScore(this.gameScene?.runScore ?? 0);
    this.refreshChamber(1, ROOMS.length, ROOMS[0]);
  }

  refreshHp() {
    const p = this.gameScene.player;
    if (!p || !this.bar) return;
    this.bar.health(p.hp, p.hpMax, !!(p.alive && p.isRegenerating));
  }

  // One lit cell a round; the one that is loading glows low.
  refreshAmmo() {
    const p = this.gameScene.player;
    if (!p) return;
    for (let i = 0; i < this.ammoPips.length; i++) this.ammoPips[i].show(i < p.ammo ? 1 : i === p.ammo && p.ammoTimers.length > 0 ? 0.5 : 0);
  }

  // ── Touch-control layout ───────────────────────────────────────────────
  // Re-read controlLayout.js and push it into the live widgets. Called by
  // ControlsScene when the editor closes, so a layout edited mid-run applies
  // without a restart.
  applyControlLayout() {
    this.moveStick?.setLayout(getControl('moveStick'));
    this.fireStick?.setLayout(getControl('fireStick'));
    this.superButton?.setLayout(getControl('superBtn'));
    this.meleeButton?.setLayout(getControl('meleeBtn'));
    this.dashButton?.setLayout(getControl('dashBtn'));
    this._layoutChrome();
    // The gauges were cleared by setLayout; these repaint them at the new
    // radius. The dash gauge is polled every frame, so it needs no nudge.
    this.refreshAmmo();
    this.refreshSuper();
    this.refreshMelee();
    this.refreshSecondary();
  }

  // Every sprite that makes up a touch control. Order is stable across calls,
  // which is what lets setTouchControlsVisible() restore by index.
  _touchControlObjects() {
    return [
      this.moveStick?.base, this.moveStick?.knob,
      this.fireStick?.base, this.fireStick?.knob,
      this.superButton?.image, this.superButton?.gauge, this.superButton?.knob, this.superButton?.readyGlow, this.superButton?.lock,
      this.meleeButton?.image, this.meleeButton?.gauge, this.meleeButton?.knob, this.meleeButton?.readyGlow, this.meleeButton?.lock, ...(this.meleeButton?.pips || []),
      this.dashButton?.image, this.dashButton?.gauge,
    ].filter(Boolean);
  }

  // Used by ControlsScene, which draws its own draggable proxies on top: two
  // sets of controls on screen at once is unreadable. Restores the PREVIOUS
  // visibility rather than forcing true — the ready-glows are shown and hidden
  // on charge edges, so blanket-restoring would light a halo that should be off.
  setTouchControlsVisible(visible) {
    const objs = this._touchControlObjects();
    if (!visible) {
      this._ctrlVisWas = objs.map((o) => o.visible);
      objs.forEach((o) => o.setVisible(false));
    } else if (this._ctrlVisWas) {
      objs.forEach((o, i) => o.setVisible(this._ctrlVisWas[i] ?? true));
      this._ctrlVisWas = null;
    }
  }

  // Position the readouts that ride with a stick: ammo pips above the aim
  // stick, secondary-weapon panel above the move stick. Both were pinned to the
  // HUDCFG defaults before the sticks could move.
  _layoutChrome() {
    const fire = getControl('fireStick');
    const pipSpacing = 28;
    for (let i = 0; i < this.ammoPips.length; i++) {
      this.ammoPips[i].x = fire.x + (i - (this.ammoPips.length - 1) / 2) * pipSpacing;
      this.ammoPips[i].y = fire.y - fire.radius - 50;
    }
    const move = getControl('moveStick');
    this._secX = move.x;
    this._secY = move.y - move.radius - 60;
  }

  // ── Pause button ───────────────────────────────────────────────────────
  _buildPauseButton() {
    const r = 30;
    const x = VIEW.width - 44, y = 120;
    this._pauseBtn = { x, y, r };
    this.pausePic = pic(this, x, y, 'btn-pause', { depth: 46 });
    const zone = this.add.zone(x, y, r * 2, r * 2).setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => this._openPause());
    this.pauseZone = zone;

    // On resume, hard-reset the sticks: any pointer held across the pause never
    // delivered its pointerup to the paused scene, so clear state to avoid a
    // stuck joystick, and zero the player's move/aim input.
    this._onPauseResume = () => {
      this.moveStick?.forceRelease();
      this.fireStick?.forceRelease();
      this.superButton?.forceRelease();
      this.meleeButton?.forceRelease();
      const p = this.gameScene?.player;
      if (p) {
        p.setMoveInput({ x: 0, y: 0, force: 0 });
        p.setAimInput({ x: 0, y: 0, force: 0 });
        // Drop a melee hold outright rather than releasing it — resuming from
        // pause must not cast the combo the player never let go of.
        p._meleeHoldActive = false;
        p._kbMeleeHold     = false;
        p.meleeAiming      = false;
      }
    };
    this.events.on('resume', this._onPauseResume);
    // What was being said is not left standing behind a menu or a card; it is there again when the fight is.
    this.events.off('pause', this._quiet, this).on('pause', this._quiet, this); this.events.off('resume', this._speak, this).on('resume', this._speak, this);
  }

  // ── PHASE A ENCOUNTER TEST HARNESS (debug only) ──────────────────────────
  //
  // Nothing in this block is constructed unless `?encdbg` is on the URL, so the
  // production HUD is byte-identical without it. It is instrumentation for one
  // question — do the six authored encounter archetypes read as different
  // fights? — and it answers it in two passes: with the label ON you learn what
  // each one IS, then with the flag OFF you find out whether the composition
  // says so by itself. THE LABEL IS THE GROUND TRUTH, NOT A FEATURE: there is
  // deliberately no production title card, because a fight that only reads
  // because its name is printed across the screen has communicated nothing.
  //
  // WHY IT LIVES ON SCREEN AND NOT ON THE DEBUG CARD. The debug card is
  // 1168px tall on a 1280px viewport with CLOSE already inside a few px of its
  // border, so three more rows do not fit; and more importantly the selection
  // has to be changeable between waves without leaving the fight, which a modal
  // that pauses Game and HUD cannot be. Room selection DOES reuse the card —
  // LOAD REACTOR JUNCTION / LOAD DETENTION BLOCK already exist and already go
  // through `GameScene.loadRoom`.
  //
  // THE BUTTONS SIT IN THE RIGHT HALF ON PURPOSE. The move stick claims the
  // whole left half with no exclusion hook at all; the fire stick claims the
  // right half but takes a `shouldClaim`, which is how the pause button already
  // lives there. A button on the left would be unblockable without teaching the
  // move stick about exclusions, which is a change to a control the player
  // uses. The text label is not interactive, so it can sit top-left freely.
  _buildEncounterDebug() {
    // AUTO first: the authored plan, with the label still on. It is the only
    // way to watch the real per-arena selection happen and is the state the
    // overlay starts in unless `?encdbg=<id>` said otherwise.
    this._encIds = [null, ...Object.keys(ENCOUNTERS)];
    const cur = getEncForce();
    this._encSel = Math.max(0, this._encIds.indexOf(ENCOUNTERS[cur] ? cur : null));

    // A backing plate of fixed size: the label shares its corner with the banner, and a plate that resized with the text would flicker.
    box(this, 8, 88, 548, 172, C.ink, 0.72, 47);
    this.encText = words(this, 16, 94, '', { ox: 0, oy: 0, align: 0, color: C.gold, depth: 48, lead: 0 });

    const BW = 148, BH = 48, bx = VIEW.width - 82;
    this._encBtns = [];
    const mk = (y, label, onTap) => {
      new Lid(this, { x: bx, y, w: BW, h: BH, label, tone: 'dark', cell: 2, deep: 2, depth: 47, reach: 0, sound: false, onPress: onTap });
      this._encBtns.push({ x: bx, y, w: BW, h: BH });
    };

    mk(196, '< PREV', () => this._encCycle(-1));
    mk(254, 'NEXT >', () => this._encCycle(1));
    mk(312, 'REPLAY', () => this._encReplay());

    // Desktop convenience only. The primary validation is a phone, so the
    // buttons above are the real control and these are never the only way in.
    this.input.keyboard?.on('keydown-COMMA', () => this._encCycle(-1));
    this.input.keyboard?.on('keydown-PERIOD', () => this._encCycle(1));
    this.input.keyboard?.on('keydown-SLASH', () => this._encReplay());

    this._encMsg = '';
    this._encMsgUntil = 0;
    this._refreshEncLabel();
  }

  /**
   * Change the SELECTED archetype. It does not touch the wave already running.
   *
   * That is the honest contract and the label states it: an encounter's queue,
   * gate plan and pressure are all resolved once at `_startWave`, so changing
   * the selection mid-wave and pretending it applied would show a composition
   * the player is not actually fighting. REPLAY is what makes it immediate;
   * otherwise it lands on the next wave.
   */
  _encCycle(dir) {
    if (!this._encIds) return;
    const n = this._encIds.length;
    this._encSel = (this._encSel + dir + n) % n;
    setEncForce(this._encIds[this._encSel]);
    SFX.uiClick?.();
    this._refreshEncLabel();
  }

  _encReplay() {
    const gs = this.gameScene;
    if (!gs?._debugReplayWave) return;
    const why = gs._debugReplayWave();
    SFX.uiClick?.();
    // A refusal has to be visible on the phone — there is no console on the
    // deployed build, which is the whole reason DebugScene ships in production.
    this._encMsg = why ? `REFUSED: ${why}` : 'REPLAYED';
    this._encMsgUntil = this.time.now + 1800;
    this._refreshEncLabel();
  }

  /** Diagnostic text. Rebuilt only when the string actually changes. */
  _refreshEncLabel() {
    if (!this.encText || !this.gameScene?._encDebugState) return;
    const st = this.gameScene._encDebugState();
    const sel = this._encIds?.[this._encSel];
    const selName = sel ? (ENCOUNTERS[sel]?.name ?? sel) : 'AUTO (authored plan)';
    const msg = (this._encMsgUntil > this.time.now && this._encMsg) ? this._encMsg
      : (st.boss ? 'boss room — harness inactive'
        : st.duel ? 'duel wave — harness inactive' : '');
    // The Champion line is only printed under `?champdbg`, and it reports what
    // is actually alive rather than what was injected — a Champion the player
    // has killed must stop being listed, or the label is lying about the floor.
    // It is also printed whenever an AUTHORED placement is live on this wave,
    // or `&nochamp=1` is suppressing one, so the reviewer can tell the matched
    // A and B cases apart without reading the URL.
    const tag = st.placement ? ` \u00b7 PLACED (${st.placement})`
      : st.placementOff ? ' \u00b7 placement OFF' : '';
    const champ = (isChampDebug() || st.placement || st.placementOff)
      ? `CHAMP ${st.champions > 0 ? `${st.champion} x${st.champions}` : '\u2014 (none alive)'}${tag}`
      : '';
    const txt = [
      `SEL \u25b8 ${selName}`,
      `NOW   ${st.running ?? '\u2014'}`,
      `${st.room} \u00b7 S${st.sector} ${st.band} \u00b7 W${st.wave}/${st.waves}`,
      champ,
      st.front ? `FRONT ${st.front}` : '',
      msg,
    ].filter(Boolean).join('\n');
    if (txt !== this._encTxt) { this._encTxt = txt; this.encText.setText(txt.split('\n').flatMap((l) => wrap(l, 530, 2))); }
  }

  _overEncBtn(px, py) {
    const list = this._encBtns;
    if (!list) return false;
    for (const b of list) {
      if (Math.abs(px - b.x) <= b.w / 2 && Math.abs(py - b.y) <= b.h / 2) return true;
    }
    return false;
  }

  _overPauseBtn(px, py) {
    const b = this._pauseBtn;
    if (!b) return false;
    return Math.hypot(px - b.x, py - b.y) <= b.r;
  }

  _openPause() {
    if (!this.gameScene) return;
    SFX.uiClick();
    // Launch the overlay first, then freeze Game + HUD. The paused scenes stop
    // processing input, so the joysticks can't be left mid-drag.
    this.scene.launch('Pause', { game: this.gameScene });
    this.scene.pause('Game');
    this.scene.pause('HUD');
  }

  // Both Super controls go to their not-ready texture and take a locked
  // tint/alpha on top, so SUPPRESSED is distinguishable from merely uncharged:
  // an uncharged button is dim with a filling gauge, a suppressed one is dim
  // AND desaturated while its gauge still shows the charge it kept.
  //
  // TINT AND ALPHA ONLY, NEVER SCALE. A touch widget's `scale` is the player's
  // own setting from Pause -> CONTROLS, and writing a bare value here would
  // silently reset a resized button to 100%.
  _applySuppressLook(on) {
    for (const btn of [this.superButton, this.meleeButton]) {
      const img = btn?.image;
      if (!img) continue;
      if (on) img.setTint(0x6a6a86).setAlpha(0.8);
      else    { img.clearTint(); img.setAlpha(1); }
      btn.lock.clearTint().setVisible(on);
    }
  }

  _onSuppressed() {
    this._applySuppressLook(true);
    this.refreshSuper();
    this.refreshMelee();
  }

  _onSuppressEnd() {
    this._applySuppressLook(false);
    this.refreshSuper();
    this.refreshMelee();
    // Their lamps answer once, so "my Supers are back" needs no banner.
    for (const btn of [this.superButton, this.meleeButton]) btn?.tick?.();
    // Not on a revive: `clearSuppression` fires this too, and a ready chime
    // over a death fade belongs to nothing.
    if (this.gameScene?.player?.alive) SFX.superReady?.();
  }

  // Pressed a Super while it is offline. Rate-limited upstream by
  // Player._denyFxT, so a held button cannot machine-gun this.
  _onSuperDenied() {
    for (const btn of [this.superButton, this.meleeButton]) btn?.lock.setTint(hex(C.red));
    this.time.delayedCall(180, () => { for (const btn of [this.superButton, this.meleeButton]) btn?.lock?.clearTint(); });
    SFX.uiClick?.();
  }

  refreshMelee() {
    const p = this.gameScene?.player;
    if (!p || !this.meleeButton) return;
    const max = PLAYER.meleeHitsToCharge;
    const inCombo = p._comboStage > 0 && p._comboWindowMs > 0;
    this.meleeButton.setReady((p.meleeCharge >= max || inCombo) && !p.suppressed);
    this.meleeButton.drawGauge(p.meleeCharge, max, inCombo ? p._comboStage : 0);
  }

  refreshSuper() {
    const p = this.gameScene.player;
    if (!p) return;
    const ready = p.superCharge >= PLAYER.superHitsToCharge && !p.suppressed;
    this.superButton.setReady(ready);
    this.superButton.drawGauge(p.superCharge, PLAYER.superHitsToCharge);
    // The ring answers each time a hit feeds the meter.
    if (p.superCharge > (this._superPrevCharge || 0)) this.superButton.tick();
    this._superPrevCharge = p.superCharge;
  }

  refreshChamber(n, total, spec) {
    if (this.gameScene?.mode === 'endless') {
      this.chamberText.setText(`SECTOR ${this.gameScene.sector}`);
      return;
    }
    this.chamberText.setText(`ROOM ${n}/${total}`);
  }

  drawLives(n) { this.bar?.lives(n); }

  refreshSecondary(weaponId) {
    const p = this.gameScene?.player, id = weaponId !== undefined ? weaponId : p?.secondary;
    this.second?.set(id, p?.secondaryAmmo ?? 0, this._secX, this._secY);
  }

  // A line said over the fight lasts a second; what lies under the beam gives it the room, from the frame it lands.
  _giveRoom() { const quiet = !this.calls.said; if (this.modifierText.visible !== quiet) { this.modifierText.setVisible(quiet); this.multText.setVisible(quiet); } }

  // A burst spends its rounds one at a time and says nothing about it (register #28): after the game's own update, so the readout is never a
  // frame behind the gun.
  _afterGame() { this.followRounds(); letterWorld(this.gameScene); }
  followRounds() { const p = this.gameScene?.player; if (p?.secondary && p.secondaryAmmo !== this.second?.ammo) this.refreshSecondary(); }

  // What is under the beam at the left, one line each; a nemesis' bar pushes them down.
  _underBar() {
    const y = HUDCFG.topBarHeight + (this.duelBar?.visible ? 92 : 22), odd = this.modifierText.text ? 1 : 0;
    this.modifierText.y = y; this.multText.y = y + odd * 32;
  }

  // ── Between rooms, and when he goes down ───────────────────────────────
  // GameScene's camera fades to white, loads the next room, and fades in; when he falls it does the same through black. The timing is
  // its own and stays. What is seen is a blast door with the next sector's number on it, or the dark closing on him: the HUD listens to
  // the camera's own events, moves for the length of the fade, and keeps the fade itself from being drawn (rendering only).
  _installDoors() {
    const cam = this.gameScene.cameras.main, top = HUDCFG.topBarHeight, fx = cam.fadeEffect, white = (f) => f.red > 127;
    this._roomDoor = new Doors(this, { top, depth: DOOR_DEPTH, up: true }); this._iris = new Iris(this, { top, depth: DOOR_DEPTH });
    const hide = () => { fx.postRenderWebGL = () => false; fx.postRenderCanvas = () => false; }, show = () => { delete fx.postRenderWebGL; delete fx.postRenderCanvas; };
    const at = () => { const p = this.gameScene.player, v = cam.worldView; return p ? [cam.x + (p.x - v.x) * cam.zoom, cam.y + (p.y - v.y) * cam.zoom] : [VIEW.width / 2, VIEW.height / 2]; };
    const out = (c, f, ms) => { hide(); if (white(f)) { cam.flashEffect.reset(); this._roomDoor.close(Math.max(60, ms - 60), this._nextRoom()); } else this._iris.close(at, Math.max(60, ms - 40)); };
    const into = (c, f, ms) => { if (this._roomDoor.objs) this._roomDoor.open(ms); else if (this._iris.g) this._iris.open(at, ms); };
    cam.on('camerafadeoutstart', out); cam.on('camerafadeinstart', into); cam.on('camerafadeincomplete', show);
    if (fx.isRunning) hide();   // the run's own first fade-in is under the door it came through
    this._closeDoors = () => { cam.off('camerafadeoutstart', out); cam.off('camerafadeinstart', into); cam.off('camerafadeincomplete', show); show(); this._roomDoor.clear(); this._iris.clear(); this._closeDoors = () => {}; };
  }

  _nextRoom() { const g = this.gameScene; return g.mode === 'endless' ? g.sector : (g.roomManager?.index ?? 0) + 2; }

  update(time, delta) {
    // Polled rather than event-driven: the label has to follow a room change, a
    // sector cycled from the debug card and a wave advance, and one read of
    // already-computed fields beats three event subscriptions that could each
    // be forgotten. Guarded on the flag, so ordinary play does not reach it.
    if (this._encBtns) this._refreshEncLabel();
    const gs = this.gameScene, p = gs?.player;
    if (p && p.ammoTimers.length > 0) this.refreshAmmo();
    if (p) this.refreshHp();                       // regeneration moves it without an event; a value that did not change draws nothing
    // Tick the timing-puzzle mini-game (no-op when idle)
    this.hackMinigame?.update(delta);
    // The dash ring, from the player's UPGRADED values, so EXTRA THRUSTER (more charges) and QUICK CHARGE (faster recharge) show on it.
    if (p && p.alive && this.dashButton) {
      const maxCharges = (PLAYER.dashChargesMax || 3) + (p.dashChargesBonus || 0);
      const rechargeMs = (PLAYER.dashRechargeMs || 2800) * (p.dashRechargeMult || 1);
      const rechargeRatio = p.dashCharges < maxCharges ? p.dashRechargeTimer / rechargeMs : 0;
      this.dashButton.drawGauge(p.dashCharges, maxCharges, rechargeRatio);
    }
    this._drawDuelBar();
    this._drawExitWaypoint(time);
    this._giveRoom();
    this.bar.rage(this._bossPhase > 1); this.bar.tick(delta);
    this.edge.tick(delta, time, gs); this.calls.tick(delta); this.second.tick(delta);
    this._knife.tick(time); this._slice.tick(time);
  }

  // The sign over an open door. Latched: the per-frame driver may call it every tick.
  showSectorSign(sector, kills) {
    if (this.calls.open(sector, kills)) SFX.uiClick?.();
    this._signShown = true;
  }

  hideSectorSign() { this.calls?.shut(); this._signShown = false; }

  // Guidance to the open exit so a cleared room never leaves the player hunting for the way out. One condition drives BOTH the arrow and
  // the sign, so they can never disagree: an exit exists, is open, and hasn't been taken yet. It self-heals across room changes (doorZone
  // is destroyed on room load). The sign is endless-only.
  _drawExitWaypoint(time) {
    const gs = this.gameScene, p = gs?.player, active = !!(p && p.alive && gs.doorZone && !gs._doorTriggered);
    if (active && gs.mode === 'endless') this.showSectorSign(gs.sector ?? 1, Math.max(0, (gs.runKills || 0) - (gs._roomKillsAtStart || 0)));
    else this.hideSectorSign();
    if (active && gs._doorLabel?.visible) gs._doorLabel.setVisible(false);   // GameScene's own '[ EXIT ]': the arrow stands over the door
    this.edge.exit(gs, active, time);
  }

  refreshObjective(done, total) { this.bar?.todo(done, total); }

  refreshScore(total, delta = 0) { this.bar?.points_(total, delta || 0); }

  // Enemies left in this wave.
  refreshWaveRemaining(k) { this.bar?.many(this.timerText.text && k > 0 ? k : 0); }

  // The wave. null clears it (round over).
  refreshWave(n, total) {
    const on = n !== undefined && n !== null;
    this.timerText.setText(on ? `WAVE ${n}/${total}` : '');
    if (!on) this.bar?.many(0);
  }

  // What is different about this room, for as long as it is. null/'' clears it.
  refreshModifier(name) {
    this.modifierText.setText(name ? ODD[name] || name : '');
    this._underBar();
  }

  // Lazily build a DARKNESS radial vignette. It's a screen-space image at a
  // depth BELOW every HUD element, so it dims the gameplay showing through the
  // HUD scene without ever dimming the HUD chrome itself.
  //
  // NEITHER OVERLAY IS THE MECHANIC ANY MORE. `ambient` is the persistent
  // DARKNESS room modifier's established look; `blackout` is now only the
  // secondary edge emphasis riding on top of Vader's LIGHTS OUT, whose actual
  // transformation happens in GameScene on the arena's own sprites.
  // ONE OVERLAY PER MODE, each built from its own gradient in `DARKNESS`.
  //
  // They are separate objects rather than one image whose texture is swapped,
  // because a swap mid-tween would pop and because the ambient modifier and a
  // boss blackout are not guaranteed to be mutually exclusive forever — today
  // `loadRoom`'s boss branch lowers ambient before Vader walks in, and that is
  // a scene-side courtesy, not a contract this file may lean on. Two overlays
  // simply composite.
  _ensureOverlay(mode) {
    if (this._overlays?.[mode]) return this._overlays[mode];
    this._overlays = this._overlays || {};
    const cfg = DARKNESS[mode];
    // Exactly VIEW-sized and screen-locked. Neither gradient moves any more:
    // `ambient` never did, and `blackout` stopped when it stopped being a
    // pocket. A stationary overlay cannot expose an undarkened strip, so the
    // padded oversize texture the tracking pocket needed is gone with it.
    const w = VIEW.width, h = VIEW.height;
    const key = `darkness-${mode}`;
    if (!this.textures.exists(key)) {
      const tex = this.textures.createCanvas(key, w, h);
      const ctx = tex.getContext();
      const cx = w / 2, cy = h / 2;
      const grad = ctx.createRadialGradient(cx, cy, cfg.inner, cx, cy, cfg.outer);
      for (const [t, a] of cfg.stops) grad.addColorStop(t, `rgba(${cfg.color},${a})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      tex.refresh();
    }
    const ov = this.add.image(VIEW.width / 2, VIEW.height / 2, key)
      .setScrollFactor(0)
      .setDepth(-1)      // below all HUD chrome (>=0), above the game world
      .setAlpha(0)
      .setVisible(false);
    this._overlays[mode] = ov;
    // Legacy alias. Several rigs and the shutdown path reach for this by name.
    if (mode === 'ambient') this.darknessOverlay = ov;
    return ov;
  }

  // `mode` picks WHICH darkness. 'ambient' is the persistent DARKNESS room
  // modifier and is frozen as it always looked; 'blackout' is the soft edge
  // emphasis on Vader's LIGHTS OUT, which is a 2.6s EVENT and so cuts in with
  // a power-failure stutter rather than easing like a room dimming.
  setDarkness(on, mode = 'ambient') {
    if (!on && !this._overlays?.[mode]) return;   // nothing to fade out
    const cfg = DARKNESS[mode];
    const ov = this._ensureOverlay(mode);
    this._darkTweens = this._darkTweens || {};
    // A chain is not a tween and `killTweensOf` does not reliably reach into
    // one, so the handle is held and stopped explicitly. Both are done anyway.
    this._darkTweens[mode]?.stop?.();
    this._darkTweens[mode]?.destroy?.();
    this._darkTweens[mode] = null;
    this.tweens.killTweensOf(ov);
    if (on) {
      ov.setVisible(true);
      if (cfg.flicker) {
        // The room loses power: a hard stutter, not a dim. First darkening
        // lands at 55ms; settled by 190ms.
        this._darkTweens[mode] = this.tweens.chain({
          targets: ov,
          tweens: [
            { alpha: 0.88, duration: 55, ease: 'Quad.easeIn' },
            { alpha: 0.30, duration: 45 },
            { alpha: 1,    duration: Math.max(40, cfg.fadeInMs - 100), ease: 'Quad.easeOut' },
          ],
        });
      } else {
        this.tweens.add({ targets: ov, alpha: 1, duration: cfg.fadeInMs, ease: 'Sine.easeOut' });
      }
    } else {
      this.tweens.add({
        targets: ov, alpha: 0, duration: cfg.fadeOutMs, ease: 'Sine.easeIn',
        onComplete: () => ov.setVisible(false),
      });
    }
  }

  // Points off a kill, where it fell.
  showScorePopup(worldX, worldY, points, label = null, mult = 1) {
    const cam = this.gameScene?.cameras?.main;
    if (!cam) return;
    // World -> screen, then into HUD space. The game camera is inset below the
    // top bar (setViewport), so its own y offset has to come back in here or
    // every popup lands 84px high.
    const sx = (worldX - cam.worldView.x) * cam.zoom + cam.x;
    const sy = (worldY - cam.worldView.y) * cam.zoom + cam.y;
    if (sx < -40 || sx > VIEW.width + 40 || sy < 0 || sy > VIEW.height) return;
    this.calls.pop(sx, sy, `${label ? label + ' ' : ''}+${comma(points)}`, mult >= 2);
  }

  // A named bonus — FLAWLESS, FAST CLEAR, ARENA CLEAR. Its own lane, so it can
  // coexist with the banner and the chain splash that fire on the same frame as
  // a wave clear.
  //
  // QUEUED, not overwritten. _awardWaveBonuses can emit FLAWLESS and FAST CLEAR
  // in the same call and a room clear adds a third; sharing one text object
  // meant the last one silently ate the others, so a perfect wave showed only
  // its speed bonus and the flawless clear was invisible.
  showMedal(name, points, color = '#ffd040') {
    this._medalQueue = this._medalQueue || [];
    this._medalQueue.push({ name, points, color });
    if (!this._medalShowing) this._drainMedals();
  }

  _drainMedals() {
    const next = this._medalQueue?.shift();
    if (!next) { this._medalShowing = false; return; }
    this._medalShowing = true;
    this._renderMedal(next.name, next.points, next.color);
    // Slightly longer than the fade below, so two medals never overlap.
    this.time.delayedCall(1000, () => this._drainMedals());
  }

  _renderMedal(name, points, color = '#ffd040') {
    this.calls.award(name, points, color);
    this._medalText = this.calls.medal;
  }

  // The chain of kills: X2, X3… Every chained kill from the second on says it, so the routine ones are small and quick; size follows the
  // streak, and every tenth is a flourish on top of that.
  showCombo(n) { this.calls.count(n); }

  setHackVisible(avail) {
    if (avail === this._hackReady) return;
    this._hackReady = avail;
    this._slice.show(avail);
  }

  setTakedownVisible(avail) {
    if (avail === this._takedownReady) return;
    this._takedownReady = avail;
    this._knife.show(avail);
  }

  startDuel(foe) {
    if (!foe) return;
    this._duelFoe = foe;
    // In the nemesis's own tint, the colour of its regalia and its telegraphs, so the bar is identifiably THIS enemy's.
    this.calls.duel((foe._nemesis?.name || 'NEMESIS').toUpperCase(), hex(foe._nemesis?.tint || '#ff8020'));
    this._underBar();
  }

  endDuel() {
    this._duelFoe = null;
    this.calls.over();
    this._underBar();
  }

  /**
   * The duel bar. Read per frame from the foe's live hp rather than pushed on a damage event, because damage arrives from bullets, melee,
   * blasts and regen ticks: an event-driven bar would need a hook on every one of them and would silently desync the first time a new
   * damage source was added. It is drawn when the value moves a cell.
   */
  _drawDuelBar() {
    const foe = this._duelFoe;
    if (!foe) return;
    // The pool recycles sprites, so a dead or reassigned foe must drop the bar rather than keep rendering some other enemy's hp.
    if (!foe.active || !foe.alive || !foe._miniBoss) { this.endDuel(); return; }
    this.calls.duelHp(Phaser.Math.Clamp(foe.hp / (foe.hpMax || 1), 0, 1));
  }

  _quiet() { this.calls?.show(false); }
  _speak() { this.calls?.show(true); }
  showBanner(text, color) { this.calls.say(text, color); this._giveRoom(); }
}
