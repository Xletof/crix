// B2 CLOSURE CANDIDATE — SUPER TARGETING ON RELEASE (`?b2=A|B&b2c=1`, opt-in,
// HUMAN-authorized 2026-11-16; NOT approved, NOT a default).
//
// THE INTERACTION
//   Tap F (or ENTER, or the Super button): released inside TAP_MS, the Super
//     fires at the nearest eligible enemy — exactly the shipped fan.
//   Hold: keydown enters TARGETING without firing. The nearest eligible enemy
//     is locked at once. The hero keeps moving and the gun keeps working.
//     The TARGETING HEADING pivots with, in order of authority: a dragged
//     Super button (touch), the mouse pointer once it has moved, else the
//     movement direction. The movement direction only steers the cone; the
//     fan's centre follows the heading only after an EXPLICIT aim (the mouse
//     moved on purpose, a touch drag), else it aims like a tap (first lock or
//     nearest). Any eligible enemy that stays inside the cone around
//     the heading for DWELL_MS is locked and STAYS locked (up to one per
//     pellet). keyup commits: the Super fires exactly once.
//     B2-R9 `&b2ti=1` (over `&b2tb=1`): a DELIBERATE stick or key pivot also
//     owns the heading, and the cone, the locks and the release all follow the
//     one heading (see "B2-R9" below).
//   Cancelled, with no cast and nothing left armed: focus loss, pause, death,
//     a suppression, the meter emptied (respawn), scene shutdown, and a touch
//     hold whose Super button is no longer pressed (the HUD's resume reset).
//
// WHAT A LOCK DOES (and does not)
//   The Super is still the shipped 5-pellet, 30-degree fan at the shipped
//   damage, speed, range, pierce and knockback, fired through the frozen
//   `firePlayerSuper` -> `_superBlast` path; charge, cooldown and eligibility
//   rules are untouched. On a hold every lock takes over the fan pellet
//   nearest to it in angle, re-aimed straight at that target when the blast
//   leaves — ONE directed pellet per locked target, never more, so a lock
//   cannot stack pellets on one enemy. A tap is bit-for-bit the shipped fan.
//
// DRAWN (one pooled Graphics, player-owned ice-white / violet; never red):
//   1 preparation  the cone: two thin ice-white rays to the Super's reach and
//                  an arc, faint, after the tap window
//   2 acquisition  violet corner brackets close in on an enemy in the cone as
//                  its dwell fills
//   3 lock         the brackets become an ice-white diamond with a violet
//                  core; a faint violet tether to the hero; one pip per lock
//   4 release      every lock pops, the tethers flash and retract
//   5 impact       a locked target hit by its pellet throws one violet ring;
//                  the mark is gone
//
// B2-R10 `&b2ud=1` (UNIFIED DISCHARGE; HUMAN-directed 2026-12-02): the HUMAN never wanted
//   individually directed pellets. With it, NO lock re-aims a pellet: every Super, tap or hold,
//   leaves through the shipped `_superBlast` as the symmetrical 5-pellet fan (-15, -7.5, 0, +7.5,
//   +15 deg) around the ONE committed heading (R9's intent under `&b2tb=1&b2ti=1`), and the fan
//   turns as a unit. Locks still feed the heading rule and mark targets inside the discharge area
//   (brackets, diamond, core, pops, impact ring, the lock sounds), but nothing drawn ties a lock to
//   a pellet: no hero-to-target tether, no per-lock pip, no tether on the release.
// No camera movement and no slow-motion are added; `superAiming` (the red
// cone and the camera's ability lead) is never set by a KEYBOARD hold; a
// TOUCH hold sets it as the shipped touch hold did, for the frozen camera's
// lead, with the red cone hidden.
import Phaser from 'phaser';
import { PLAYER } from '../config.js';
import { isB2CancelFix, isB2TargetBound, isB2Intent, isB2Unified } from './debug.js';

export const B2C_SUPER = {
  tapMs: 160,       // released before this: a tap
  showMs: 90,       // the cone appears after this (a tap never flashes it)
  coneDeg: 22,      // half-angle of the acquisition cone
  dwellMs: 110,     // time inside the cone that makes a lock
  mouseMovePx: 24,  // the mouse takes the heading once it has moved this far (a deliberate move, not a nudge)
  sectorDeg: 22,    // B2-R8 `&b2tb=1`: half-angle of the discharge sector around the committed heading (= coneDeg)
  // B2-R9 `&b2ti=1` (directional intent), read live:
  pivotMs: 160,     // a move that leaves the cone must hold its direction this long to take the heading (= tapMs)
  pivotForce: 0.5,  // ...at this share of full stick (of the hero's live speed); less is incidental drift
  pivotNeedsTarget: 1, // ...and only toward an eligible enemy inside the cone at the new direction (presence, not a lock)
  pivotAnchor: 1,   // ...and the heading then tracks that enemy (the one nearest the stick inside the cone), like R8's first lock
  pivotReanchor: 0, // ...if it dies, its last bearing holds (1: the enemy nearest that bearing inside the cone takes over; measured worse)
};
const ICE = 0xeef8ff, VIOLET = 0x8c9cff, KEY = 0x10142c;   // KEY: the dark keyline that keeps a mark legible on white armour
const TAU = Math.PI * 2;
const wrapAng = (a) => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };

export function installB2Super(scene, api, wrap, voice) {
  const p0 = scene.player;
  if (!p0) return null;
  const C = B2C_SUPER;
  const MAX_LOCKS = PLAYER.superPellets;
  const st = {
    phase: 'idle', src: null, downAt: 0, heading: 0, locks: [], dwell: new Map(),
    touchVec: null, mouse0: null, mouseOn: false, aimed: false, plan: null, lastLocks: [], fx: [],
  };
  const stats = { taps: 0, holds: 0, casts: 0, locks: 0, maxLocks: 0, directed: 0, cancels: {}, denied: 0, impacts: 0, ignoredRepeat: 0 };
  // ── B2-R8 `&b2fc=1`: A CANCELLED PRESS STAYS CANCELLED ─────────────────────
  // Why the idle fallbacks below exist: the HUD Super button calls `setSuperAimInput` on its
  // touch-down, so a press normally begins targeting there. The fallbacks let a press that did
  // not begin (a suppressed touch-down: the deny cue, then the release retries and denies again;
  // a direct call) still act on its release, as the shipped button did. They also let a press
  // that a CANCEL ended begin again: blur cancels but leaves the button holding its finger, so
  // that finger's next move or its release began and committed a fresh Super (B2-R7 row 17).
  // With the flag, the cancelled press is remembered by the browser's own identity for it (the
  // pointer id and its touch-down time) and nothing it does later can begin or commit a cast.
  // A new press (a new touch-down time) is never mistaken for it. A touchcancel (the system took
  // the touch) cancels instead of committing, and the page going hidden cancels like blur.
  const FC = isB2CancelFix();
  if (FC) stats.staleIgnored = 0;
  const hudOf = () => scene.game?.scene?.getScene?.('HUD');
  function pressOf() {
    const hud = hudOf(), btn = hud?.superButton;
    if (!btn || btn.pointerId == null) return null;
    const ptr = hud.input?.manager?.pointers?.[btn.pointerId];
    return ptr ? { pid: btn.pointerId, down: ptr.downTime, ptr } : null;
  }
  const samePress = (a, b) => !!a && !!b && a.pid === b.pid && a.down === b.down;
  let clock = 0;
  const live = (e) => e && e.active && e.alive;
  const reachOf = (e) => PLAYER.superRange + (e.cfg?.radius ?? 22);
  const candidates = () => {
    const list = scene.enemies?.getChildren?.() || [];
    return scene.boss?.alive ? [...list, scene.boss] : list;
  };
  const eligible = (p, e) => live(e) && Math.hypot(e.x - p.x, e.y - p.y) <= reachOf(e);
  const nearest = (p) => {
    let best = null, bd = Infinity;
    for (const e of candidates()) { if (!eligible(p, e)) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } }
    return best;
  };
  const ready = (p) => p?.alive && (p.superCharge || 0) >= PLAYER.superHitsToCharge;
  // THE FAN'S CENTRE on a hold (commit's rule; also what the bounded feedback previews). An EXPLICIT aim
  // (the mouse moved on purpose, or a touch drag) owns it. Otherwise the heading only steered the
  // acquisition cone (a held move key, a pushed move stick) and must not throw the Super away from the
  // fight: the centre is the first lock, or the nearest enemy, exactly as a tap would aim.
  const holdHeading = (p, locks) => {
    if (TI) return intentHeading(p, locks);
    const first = locks[0] || nearest(p);
    return st.aimed ? st.heading : first ? Math.atan2(first.y - p.y, first.x - p.x) : st.heading;
  };
  // ── B2-R8 `&b2tb=1`: BOUNDED DIRECTIONAL TARGETING ──────────────────────────
  // One rule, used by the feedback while holding and by the launch: a lock is ACTIONABLE when it is
  // eligible (alive, in reach) from the hero's position AND its bearing lies within the discharge sector
  // around the committed heading. Only actionable locks re-aim a pellet; the rest stay remembered (drawn
  // dim) and their slots keep the fan's direction, so no pellet leaves more than sectorDeg off the heading.
  const TB = isB2TargetBound();
  const inSector = (p, e, heading) => eligible(p, e) && Math.abs(wrapAng(Math.atan2(e.y - p.y, e.x - p.x) - heading)) <= Phaser.Math.DegToRad(C.sectorDeg);
  if (TB) Object.assign(stats, { bounded: true, actionableAtLaunch: 0, rememberedAtLaunch: 0, maxLaunchDevDeg: 0 });

  // ── B2-R9 `&b2ti=1`: DIRECTIONAL INTENT ─────────────────────────────────────
  // R8 drew the cone (and acquired) along the move direction, but an un-aimed release fired at the
  // first lock, so a stick pivot filled the cone with locks the bound then refused. Here ONE heading,
  // intentHeading(), drives the cone, the acquisition, the actionable/remembered split, the release
  // and (through the committed angle) the launch. Who owns it, per hold:
  //   'explicit'  a Super-button drag (force > 0.05) or a deliberate mouse (moved mouseMovePx): the aim's
  //               own direction, kept when the drag returns to centre. Movement never takes it back.
  //   'pivot'     a DELIBERATE move: full enough (pivotForce), out of the current cone (> coneDeg), held
  //               in one direction for pivotMs, toward an eligible enemy in the cone there (pivotNeedsTarget),
  //               and not a stick direction already spent (the locomotion running when the press began, one
  //               the cone already covered, or the one that made the last pivot). The pivot RE-ANCHORS the
  //               aim (pivotAnchor): the heading tracks the enemy nearest the stick inside that cone, live, as
  //               R8's rule tracks the first lock, so walking or a thumb a few degrees off keeps the group in
  //               the sector. Stick moves inside the cone do not steer it; neutral keeps it; if the anchor dies
  //               its last bearing holds (never the first lock; re-anchoring to a neighbour shifted the
  //               whole fan and measured worse, pivotReanchor). Another departure needs the same test again.
  //   'initial'   otherwise: the first lock, else the nearest enemy (R8's un-aimed rule), so a hold that only
  //               moves, dodges or drifts fires where it was pressed.
  const TI = TB && isB2Intent();
  // B2-R10 `&b2ud=1`: one fan, no per-pellet bearings (see the header); stats.unified counts the held casts it kept whole
  const UD = isB2Unified();
  if (UD) Object.assign(stats, { unifiedFan: true, unified: 0 });
  const moveOf = (p) => { const mx = p._moveTargetX || 0, my = p._moveTargetY || 0, full = PLAYER.speed * (p.moveMult || 1); return { a: Math.atan2(my, mx), f: full > 0 ? Math.hypot(mx, my) / full * (hudOf()?.moveStick?.share ?? 1) : 0 }; };   // `?feel`: he always runs flat out, so the stick says how far it is pushed
  // the eligible enemy nearest in angle to direction a, inside the cone around it (null when none)
  const enemyNear = (p, a) => { const half = Phaser.Math.DegToRad(C.coneDeg); let best = null, bd = Infinity; for (const e of candidates()) { if (!eligible(p, e)) continue; const d = Math.abs(wrapAng(Math.atan2(e.y - p.y, e.x - p.x) - a)); if (d <= half && d < bd) { bd = d; best = e; } } return best; };
  const bearing = (p, e) => Math.atan2(e.y - p.y, e.x - p.x);
  function intentHeading(p, locks) {
    if (st.aimed) return st.heading;
    if (st.intent === 'pivot') return st.anchor && eligible(p, st.anchor) ? bearing(p, st.anchor) : st.pivotH;
    const first = locks[0] || nearest(p);
    return first ? bearing(p, first) : (st.h0 ?? st.heading);
  }
  const mark = (to, h) => { if (st.intent === to) return; st.intent = to; st.trans.push({ t: Math.round(clock - st.downAt), to, deg: Math.round(h * 180 / Math.PI) }); stats.transitions[to] = (stats.transitions[to] || 0) + 1; };
  function intentStep(p, dt) {
    const tv = st.touchVec, ptr = scene.input?.activePointer;
    if (st.src === 'touch' && tv && tv.force > 0.05) { st.aimed = true; st.heading = Math.atan2(tv.y, tv.x); }
    else if (st.src === 'key' && ptr && st.mouse0) {
      if (!st.mouseOn && Math.hypot(ptr.x - st.mouse0.x, ptr.y - st.mouse0.y) >= C.mouseMovePx) st.mouseOn = true;
      if (st.mouseOn) { st.aimed = true; const w = ptr.positionToCamera(scene.cameras.main); st.heading = Math.atan2(w.y - p.y, w.x - p.x); }
    }
    if (st.aimed) { st.pend = null; mark('explicit', st.heading); return; }
    const half = Phaser.Math.DegToRad(C.coneDeg);
    // an anchored pivot whose enemy died or left reach re-anchors inside the cone it was aiming, else holds that bearing
    if (st.intent === 'pivot' && st.anchor && !eligible(p, st.anchor)) { st.anchor = C.pivotAnchor && C.pivotReanchor ? enemyNear(p, st.pivotH) : null; if (st.anchor) stats.reanchors++; }
    if (st.intent === 'pivot' && st.anchor) st.pivotH = bearing(p, st.anchor);
    const cur = intentHeading(p, st.locks.filter((e) => eligible(p, e)));
    const m = moveOf(p);
    st.heading = cur;
    if (m.f < C.pivotForce) { st.pend = null; if (m.f < 0.05) st.m0 = null; return; }   // neutral ends a consumed stick direction
    // a stick direction already spent (carried in from before the press, absorbed by the cone, or the one that made
    // the current pivot) changes nothing until the stick itself turns more than the cone's half-angle away from it
    if (st.m0 != null) { if (Math.abs(wrapAng(m.a - st.m0)) <= half) { st.pend = null; return; } st.m0 = null; }
    if (Math.abs(wrapAng(m.a - cur)) <= half) {   // inside the cone
      st.pend = null;
      if (st.intent === 'pivot' && !C.pivotAnchor) { st.pivotH = m.a; st.heading = m.a; }   // (unanchored variant: the stick steers)
      else st.m0 = m.a;                                                                        // anchored: the cone already covers it
      return;
    }
    if (!st.pend || Math.abs(wrapAng(m.a - st.pend.a)) > half) st.pend = { a: m.a, t: 0 }; else st.pend.a = m.a;
    st.pend.t += dt;
    if (st.pend.t >= C.pivotMs) {
      const e = enemyNear(p, m.a);
      if (!C.pivotNeedsTarget || e) {
        st.anchor = C.pivotAnchor ? e : null;
        st.pivotH = st.anchor ? bearing(p, st.anchor) : m.a; st.heading = st.pivotH; st.pend = null;
        if (C.pivotAnchor) st.m0 = m.a;   // this stick direction is spent: the hero walking it does not re-pivot
        st.intent = null; mark('pivot', st.pivotH); stats.pivots++;
      } else if (!st.pend.noTarget) { st.pend.noTarget = true; stats.pivotsNoTarget++; }   // counted once per departure
    }
  }
  if (TI) Object.assign(stats, { intent: true, transitions: {}, pivots: 0, pivotsNoTarget: 0, reanchors: 0, commitsBy: {} });

  function begin(src) {
    const p = scene.player;
    if (!p?.alive || st.phase !== 'idle') return;
    if (p.suppressed) { p._denySuper?.(); stats.denied++; return; }
    if (!ready(p)) return;
    st.phase = 'targeting'; st.src = src; st.downAt = clock; st.dwell.clear();
    const n = nearest(p);
    st.locks = n ? [n] : [];
    st.heading = n ? Math.atan2(n.y - p.y, n.x - p.x) : (p.facing ?? 0);
    const ptr = scene.input?.activePointer;
    st.mouse0 = ptr ? { x: ptr.x, y: ptr.y } : null; st.mouseOn = false; st.aimed = false;
    st.touchVec = null;
    if (TI) {
      st.intent = 'initial'; st.pivotH = null; st.anchor = null; st.pend = null; st.h0 = st.heading; st.trans = [{ t: 0, to: 'initial', deg: Math.round(st.heading * 180 / Math.PI) }];
      const m = moveOf(p); st.m0 = m.f >= C.pivotForce ? m.a : null;   // locomotion already running at the press
    }
    if (n) stats.locks++;
  }
  function cancel(reason) {
    if (st.phase === 'idle') return;
    if (FC) st.deadPress = st.src === 'touch' ? st.press : null;
    st.phase = 'idle'; st.locks = []; st.dwell.clear(); st.touchVec = null; touchLead(false);
    if (TI) { st.intent = null; st.pivotH = null; st.anchor = null; st.pend = null; st.m0 = null; }
    stats.cancels[reason] = (stats.cancels[reason] || 0) + 1;
  }
  function commit() {
    if (st.phase !== 'targeting') return false;
    const p = scene.player;
    const held = clock - st.downAt;
    // a flick of the touch button inside the tap window is AIMED, not a tap
    const flick = st.src === 'touch' && st.touchVec && st.touchVec.force > 0.05;
    const tap = held < C.tapMs;
    st.phase = 'idle';
    if (!p?.alive) { cancel('dead'); return false; }
    const locks = st.locks.filter((e) => eligible(p, e));
    let heading;
    if (tap) {
      // a tap is the shipped cast: the fan at the nearest enemy, now
      const n = nearest(p);
      heading = flick ? Math.atan2(st.touchVec.y, st.touchVec.x) : n ? Math.atan2(n.y - p.y, n.x - p.x) : (p.facing ?? 0);
      stats.taps++;
    } else {
      // THE FAN'S CENTRE on a hold. An EXPLICIT aim (the mouse moved on purpose, or a touch
      // drag) owns it. Otherwise the heading only steered the acquisition cone (a held move
      // key, a pushed move stick) and must not throw the Super away from the fight: the
      // centre is the first lock, or the nearest enemy, exactly as a tap would aim.
      heading = holdHeading(p, locks);
      stats.holds++;
      if (TI) { stats.commitsBy[st.intent] = (stats.commitsBy[st.intent] || 0) + 1; st.committed = { intent: st.intent, h0: st.h0, heading, trans: st.trans.slice() }; }
      if (st.aimed) stats.aimedHolds = (stats.aimedHolds || 0) + 1;
    }
    touchLead(false);
    const plan = tap ? null : { locks: locks.slice(0, MAX_LOCKS) };
    st.plan = plan;
    const ok = p.tryFireSuper(heading);
    if (TI) { st.intent = null; st.anchor = null; st.pend = null; st.m0 = null; if (tap) st.committed = { intent: 'tap', h0: st.h0, heading, trans: [] }; }
    if (!ok) { st.plan = null; st.locks = []; return false; }
    stats.casts++;
    if (plan && plan.locks.length > stats.maxLocks) stats.maxLocks = plan.locks.length;
    st.lastLocks = plan ? plan.locks.slice() : [];
    if (TB && plan) {   // the release pops only what the discharge will serve; a remembered lock just fades
      for (const e of st.lastLocks) if (!inSector(p, e, heading)) st.fx.push({ kind: 'drop', e, x: e.x, y: e.y, t: 0, life: 160 });
      st.lastLocks = st.lastLocks.filter((e) => inSector(p, e, heading));
    }
    for (const e of st.lastLocks) st.fx.push({ kind: 'release', e, x: e.x, y: e.y, t: 0, life: 160 });
    st.locks = []; st.dwell.clear();
    return true;
  }

  // ── the blast: one directed pellet per extra lock ────────────────────────
  // 4 RELEASE, on the camera: the shipped blast washes the screen warm orange (255,150,60),
  // the family of every enemy warning. The candidate's release flash is the player's own
  // ice-violet; everything else the blast does (pellets, sparks, shake, punch) is untouched.
  const coolFlash = (fn) => {
    const cam = scene.cameras.main, f0 = cam.flash;
    cam.flash = function (dur, r, gg, b, force, ...rest) {
      if (dur === 220 && r === 255 && gg === 150 && b === 60) return f0.call(this, 180, 150, 170, 255, force, ...rest);
      return f0.call(this, dur, r, gg, b, force, ...rest);
    };
    try { return fn(); } finally { cam.flash = f0; }
  };
  wrap(scene, '_superBlast', (prev) => function (angle) {
    const plan = st.plan; st.plan = null;
    const p = this.player;
    // (b2tb) checked again HERE, at the launch, from the hero's live position after the wind-up
    const locks = plan ? plan.locks.filter((e) => (TB ? inSector(p, e, angle) : live(e))) : [];
    if (TB && plan) {
      st.launch = { heading: angle, actionable: locks.slice(), remembered: plan.locks.filter((e) => !locks.includes(e)) };
      st.lastLocks = locks.slice();
      stats.actionableAtLaunch += locks.length; stats.rememberedAtLaunch += st.launch.remembered.length;
    }
    // a tap (no plan) is the shipped fan; on a hold EVERY lock takes a pellet, a lone one too
    // (b2ud) a hold is the shipped fan too: the locks never touch a pellet's bearing
    if (UD && p && plan) {
      stats.unified++;
      if (TB) { const d = PLAYER.superSpreadDeg / 2; if (d > stats.maxLaunchDevDeg) stats.maxLaunchDevDeg = d; }
    }
    if (!p || !plan || locks.length === 0 || UD) return coolFlash(() => prev.call(this, angle));
    const n = PLAYER.superPellets, half = (n - 1) / 2;
    const step = Phaser.Math.DegToRad(PLAYER.superSpreadDeg) / Math.max(1, n - 1);
    const slots = Array.from({ length: n }, (_, i) => angle + (i - half) * step);
    const assigned = new Array(n).fill(null);
    // the lock nearest the fan's centre keeps the centre pellet's neighbourhood
    // by the same rule as the rest: nearest free slot in angle, one each
    const order = locks.map((e) => ({ e, a: Math.atan2(e.y - p.y, e.x - p.x) }))
      .sort((u, v) => Math.abs(wrapAng(u.a - angle)) - Math.abs(wrapAng(v.a - angle)));
    for (const { a } of order) {
      let bi = -1, bd = Infinity;
      for (let i = 0; i < n; i++) { if (assigned[i] != null) continue; const d = Math.abs(wrapAng(a - slots[i])); if (d < bd) { bd = d; bi = i; } }
      if (bi >= 0) { assigned[bi] = a; stats.directed++; }
    }
    if (TB) for (let k = 0; k < n; k++) { const d = Math.abs(wrapAng((assigned[k] != null ? assigned[k] : slots[k]) - angle)) * 180 / Math.PI; if (d > stats.maxLaunchDevDeg) stats.maxLaunchDevDeg = d; }
    const group = this.playerSuperBullets;
    const fire0 = group.fire;
    let i = 0;
    group.fire = function (x, y, a, ...rest) { const k = i++; return fire0.call(this, x, y, assigned[k] != null ? assigned[k] : a, ...rest); };
    try { return coolFlash(() => prev.call(this, angle)); } finally { group.fire = fire0; }
  });

  // ── inputs ───────────────────────────────────────────────────────────────
  const kb = scene.input?.keyboard;
  const keyDown = (ev) => { if (ev?.repeat) { stats.ignoredRepeat++; return; } begin('key'); };
  const keyUp = () => { if (st.src === 'key') commit(); };
  if (kb) {
    kb.on('keydown-F', keyDown); kb.on('keyup-F', keyUp);
    kb.on('keydown-ENTER', keyDown); kb.on('keyup-ENTER', keyUp);
  }
  // touch: the Super button's own hold / drag / release, into the same machine
  wrap(p0, 'setSuperAimInput', () => function (vec) {
    if (st.phase === 'idle') {
      if (FC && st.deadPress) {
        if (samePress(pressOf(), st.deadPress)) { stats.staleIgnored++; return; }   // the cancelled press moving
        st.deadPress = null;                                                          // a new press
      }
      begin('touch');
      if (FC) st.press = st.phase === 'targeting' && st.src === 'touch' ? pressOf() : null;
    }
    if (st.src !== 'touch') return;
    st.touchVec = vec || null;
    if (vec && vec.force > 0.05) st.aimed = true;
  });
  // TOUCH KEEPS THE SHIPPED CAMERA. The frozen camera leads toward a held Super aim by reading
  // `superAiming` / `superAim`; the shipped touch hold set them, so the candidate sets them
  // too while a TOUCH hold is targeting (keyboard holds add no camera movement). The one thing
  // `superAiming` also brings, the red aim cone, is hidden: GameScene.drawAimCone runs with
  // the flag lowered for that call only.
  function touchLead(onOff) {
    const p = scene.player;
    if (!p) return;
    if (onOff) { p.superAiming = true; p.superAim = st.heading; }
    else if (st.leading) p.superAiming = false;
    st.leading = !!onOff;
  }
  wrap(scene, 'drawAimCone', (prev) => function (...a) {
    const p = this.player;
    if (!st.leading || !p) return prev.apply(this, a);
    const was = p.superAiming; p.superAiming = false;
    try { return prev.apply(this, a); } finally { p.superAiming = was; }
  });
  wrap(p0, 'releaseSuperAim', () => function (vec) {
    if (FC) {
      // the button holds one press at a time and a new press clears `deadPress` on its touch-down,
      // so an idle release while it is set is the cancelled press's (or a stray pointer the stuck
      // button took for it): never a cast
      if (st.phase === 'idle' && st.deadPress) { st.deadPress = null; stats.staleIgnored++; return; }
      if (st.phase === 'targeting' && st.src === 'touch' && st.press?.ptr?.wasCanceled) { cancel('pointercancel'); st.deadPress = null; return; }
    }
    if (st.phase === 'idle') begin('touch');
    if (st.phase !== 'targeting' || st.src !== 'touch') return;
    st.touchVec = vec || null;
    if (vec && vec.force > 0.05) { st.heading = Math.atan2(vec.y, vec.x); st.aimed = true; }
    commit();
  });
  const onBlur = () => cancel('focus');
  if (typeof window !== 'undefined') window.addEventListener('blur', onBlur);
  const onVis = () => { if (document.hidden) cancel('hidden'); };
  if (FC && typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
  const onPause = () => cancel('pause');
  scene.events.on('pause', onPause);
  const onHit = (e) => {
    if (scene._dmgSrc !== 'super') return;
    const k = st.lastLocks.indexOf(e);
    if (k < 0) return;
    st.lastLocks.splice(k, 1);
    stats.impacts++;
    st.fx.push({ kind: 'impact', e: null, x: e.x, y: e.y, t: 0, life: 240 });
  };
  scene.events.on('enemy-hit', onHit);

  // ── the frame ────────────────────────────────────────────────────────────
  const g = scene.add.graphics().setDepth(8800);
  function headingSource(p) {
    const tv = st.touchVec;
    if (st.src === 'touch' && tv && tv.force > 0.05) { st.aimed = true; return Math.atan2(tv.y, tv.x); }
    const ptr = scene.input?.activePointer;
    if (st.src === 'key' && ptr && st.mouse0) {
      if (!st.mouseOn && Math.hypot(ptr.x - st.mouse0.x, ptr.y - st.mouse0.y) >= C.mouseMovePx) st.mouseOn = true;
      if (st.mouseOn) { st.aimed = true; const w = ptr.positionToCamera(scene.cameras.main); return Math.atan2(w.y - p.y, w.x - p.x); }
    }
    const mx = p._moveTargetX || 0, my = p._moveTargetY || 0;
    if (Math.hypot(mx, my) > 1) return Math.atan2(my, mx);
    return null;
  }
  function tick(dt) {
    clock += dt;
    const p = scene.player;
    // (b2fc) a button reset without a release (the HUD's resume reset) ends the cancelled press too
    if (FC && st.deadPress && st.phase === 'idle') { const btn = hudOf()?.superButton; if (!btn || btn.pointerId == null) st.deadPress = null; }
    if (st.phase === 'targeting') {
      if (!p?.alive) cancel('dead');
      else if (p.suppressed) cancel('suppressed');
      else if (!ready(p)) cancel('meter');
      // A touch hold lives only while its finger is on the Super button. The HUD's
      // resume hard-reset (SuperButton.forceRelease) clears the button without a
      // release callback, so a hold it drops must not stay armed and cast later.
      else if (st.src === 'touch') {
        const btn = scene.game?.scene?.getScene?.('HUD')?.superButton;
        if (btn && btn.pointerId == null) cancel('released');
      }
    }
    if (st.phase === 'targeting') {
      if (TI) intentStep(p, dt);
      else { const h = headingSource(p); if (h != null) st.heading = h; }
      if (st.src === 'touch') touchLead(true);
      st.locks = st.locks.filter((e) => live(e));
      const half = Phaser.Math.DegToRad(C.coneDeg);
      for (const e of candidates()) {
        if (!eligible(p, e) || st.locks.includes(e)) { st.dwell.delete(e); continue; }
        const a = Math.atan2(e.y - p.y, e.x - p.x);
        if (Math.abs(wrapAng(a - st.heading)) <= half) {
          const d = (st.dwell.get(e) || 0) + dt;
          if (d >= C.dwellMs && st.locks.length < MAX_LOCKS) {
            st.locks.push(e); st.dwell.delete(e); stats.locks++;
            st.fx.push({ kind: 'lock', e, t: 0, life: 140 });
            voice?.lockTick?.(st.locks.length);
          } else st.dwell.set(e, Math.min(d, C.dwellMs));
        } else st.dwell.delete(e);
      }
    }
    draw(p, dt);
  }

  const diamondPath = (x, y, r, w, col, a) => {
    g.lineStyle(w, col, a);
    g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.strokePath();
  };
  const diamond = (x, y, r, col, a, w = 2) => { diamondPath(x, y, r, w + 2.5, KEY, 0.7 * a); diamondPath(x, y, r, w, col, a); };
  const brackets = (x, y, r, col, a) => {
    const k = r * 0.45;
    for (const [w, c, al] of [[5, KEY, 0.6 * a], [2.5, col, a]]) {
      g.lineStyle(w, c, al);
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        g.beginPath(); g.moveTo(x + sx * r, y + sy * (r - k)); g.lineTo(x + sx * r, y + sy * r); g.lineTo(x + sx * (r - k), y + sy * r); g.strokePath();
      }
    }
  };
  function draw(p, dt) {
    g.clear();
    const showing = st.phase === 'targeting' && clock - st.downAt >= C.showMs && p?.alive;
    if (showing) {
      // 1 preparation: the cone
      const half = Phaser.Math.DegToRad(C.coneDeg), R = PLAYER.superRange;
      const a0 = st.heading - half, a1 = st.heading + half;
      const grow = Math.min(1, (clock - st.downAt - C.showMs) / 120);
      // the zone itself, barely there, so the edges read as a shape and not two stray lines
      g.fillStyle(VIOLET, 0.07 * grow);
      g.beginPath(); g.moveTo(p.x + Math.cos(a0) * 40, p.y + Math.sin(a0) * 40); g.arc(p.x, p.y, R * grow, a0, a1, false);
      g.lineTo(p.x + Math.cos(a1) * 40, p.y + Math.sin(a1) * 40); g.closePath(); g.fillPath();
      g.lineStyle(2, ICE, 0.45 * grow);
      g.lineBetween(p.x + Math.cos(a0) * 40, p.y + Math.sin(a0) * 40, p.x + Math.cos(a0) * R * grow, p.y + Math.sin(a0) * R * grow);
      g.lineBetween(p.x + Math.cos(a1) * 40, p.y + Math.sin(a1) * 40, p.x + Math.cos(a1) * R * grow, p.y + Math.sin(a1) * R * grow);
      g.lineStyle(3, VIOLET, 0.5 * grow);
      g.beginPath(); g.arc(p.x, p.y, R * grow, a0, a1, false); g.strokePath();
      // centre ticks along the heading, so the pivot reads
      g.lineStyle(2, ICE, 0.35 * grow);
      for (let d = 90; d < R * grow; d += 110) g.lineBetween(p.x + Math.cos(st.heading) * d, p.y + Math.sin(st.heading) * d, p.x + Math.cos(st.heading) * (d + 14), p.y + Math.sin(st.heading) * (d + 14));
      // 2 acquisition
      for (const [e, d] of st.dwell) {
        if (!live(e)) continue;
        const u = d / C.dwellMs, r = (e.cfg?.radius ?? 22) * (1.7 - 0.55 * u);
        brackets(e.x, e.y, r, VIOLET, 0.45 + 0.5 * u);
      }
      // 3 locks + tethers + pips (b2tb: a lock outside the discharge sector of the heading a release
      // would commit to now is REMEMBERED: a dim diamond, no tether, no core, no pip)
      const hh = TB ? holdHeading(p, st.locks.filter((e) => eligible(p, e))) : 0;
      if (TI) st.drawn = { cone: st.heading, split: hh, t: Date.now() };   // (b2ti, for tests: the two headings this frame drew)
      let nAct = 0;
      st.locks.forEach((e, k0) => {
        if (!live(e)) return;
        const r = (e.cfg?.radius ?? 22) * 1.15;
        if (TB && !inSector(p, e, hh)) { diamond(e.x, e.y, r, ICE, 0.55, 2); return; }
        const k = TB ? nAct++ : k0;
        if (!UD) { g.lineStyle(2, VIOLET, 0.45); g.lineBetween(p.x, p.y, e.x, e.y); }
        diamond(e.x, e.y, r, ICE, 0.95, 3);
        g.fillStyle(KEY, 0.7); g.fillCircle(e.x, e.y, 5); g.fillStyle(VIOLET, 1); g.fillCircle(e.x, e.y, 3.5);
        if (!UD) for (let i = 0; i <= k; i++) { g.fillStyle(KEY, 0.7); g.fillRect(e.x - r + i * 7 - 1, e.y - r - 11, 6, 6); g.fillStyle(ICE, 1); g.fillRect(e.x - r + i * 7, e.y - r - 10, 4, 4); }
      });
    }
    // 4 release / 5 impact / lock pops (independent of the phase)
    for (let i = st.fx.length - 1; i >= 0; i--) {
      const f = st.fx[i]; f.t += dt;
      const u = f.t / f.life;
      if (u >= 1) { st.fx.splice(i, 1); continue; }
      const x = f.e && live(f.e) ? f.e.x : f.x, y = f.e && live(f.e) ? f.e.y : f.y;
      const R0 = (f.e?.cfg?.radius ?? 22);
      if (f.kind === 'lock') diamond(x, y, R0 * (1.9 - 0.75 * u), ICE, 1 - u, 3);
      else if (f.kind === 'drop') diamond(x, y, R0 * 1.15, ICE, 0.55 * (1 - u), 2);
      else if (f.kind === 'release') {
        diamond(x, y, R0 * (1.15 + 0.6 * u), ICE, 1 - u, 3);
        if (p?.alive && !UD) { g.lineStyle(2.5, VIOLET, 0.7 * (1 - u)); g.lineBetween(p.x + (x - p.x) * u, p.y + (y - p.y) * u, x, y); }
      } else if (f.kind === 'impact') {
        g.lineStyle(3, VIOLET, 0.85 * (1 - u)); g.strokeCircle(x, y, 14 + 46 * u);
        g.lineStyle(1.5, ICE, 0.7 * (1 - u)); g.strokeCircle(x, y, 8 + 30 * u);
      }
    }
  }

  const onPost = (time, delta) => tick(typeof delta === 'number' && delta > 0 ? delta : 0);
  scene.events.on('postupdate', onPost);
  return {
    state: st, stats, begin, commit, cancel, config: C,
    // (b2tb, read-only, for tests) each held lock and whether the discharge would serve it if released now
    // (b2ti, read-only, for tests) who owns the heading now, and the hold's transitions
    drawView: () => (TI ? st.drawn || null : null),
    intentView: () => (TI ? { intent: st.intent, heading: st.heading, h0: st.h0, pivotH: st.pivotH, anchor: st.anchor || null, pend: st.pend ? { ...st.pend } : null, m0: st.m0, trans: (st.trans || []).slice(), committed: st.committed || null } : null),
    lockView: () => { const p = scene.player; if (!TB || !p || st.phase !== 'targeting') return null; const hh = holdHeading(p, st.locks.filter((e) => eligible(p, e))); return st.locks.filter((e) => live(e)).map((e) => ({ e, actionable: inSector(p, e, hh) })); },
    destroy() {
      scene.events.off('postupdate', onPost);
      scene.events.off('pause', onPause);
      scene.events.off('enemy-hit', onHit);
      if (kb) { kb.off('keydown-F', keyDown); kb.off('keyup-F', keyUp); kb.off('keydown-ENTER', keyDown); kb.off('keyup-ENTER', keyUp); }
      if (typeof window !== 'undefined') window.removeEventListener('blur', onBlur);
      if (FC && typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
      try { g.destroy(); } catch (_) { /* */ }
    },
  };
}
