import { SHEET, CELL, hex, C } from '../ui/kit.js';

// Melee "Broken Wings" button. A drag-aim widget: tap-release lunges along the
// auto-aim direction, press-and-drag points the cast anywhere and shows the
// telegraph while held. Plus a ring of charge lamps and combo lamps showing how far
// through the 3-cast chain you are.
//
// The gesture rig below is a port of SuperButton's, with one deliberate
// difference: this one does NOT fire onAim at touch-down. The super's cone
// appears the instant you touch it; a melee tap has to fire with no telegraph
// at all, so the aim state arms only once the drag passes `tapMax` or the hold
// outlives PLAYER.meleeAimArmMs (that timer lives on Player, which is the only
// place that sees frames).
//
// NOTE: anything placed in the right-thumb zone must also be added to the fire
// joystick's `shouldClaim` exclusion list in HUD.js, or the stick will claim
// the same pointer and tapping this will also discharge the primary weapon.
export class MeleeButton {
  constructor(scene, opts) {
    this.scene = scene;
    this.x = opts.x;
    this.y = opts.y;
    this.scale = opts.scale || 1;
    this.baseRadius = opts.radius || 46;
    this.baseDragRadius = opts.dragRadius || 78;
    this.radius = this.baseRadius * this.scale;
    this.dragRadius = this.baseDragRadius * this.scale;
    this.deadzone = opts.deadzone ?? 0.18;
    // Peak-drag tap threshold — see SuperButton.js:17. Below it the release is
    // treated as a tap and reports force 0, immunising taps against the ~20-30px
    // of incidental finger roll that would otherwise read as a deliberate aim.
    this.tapFrac = opts.tapMax ?? 0.42;
    this.tapMax = this.tapFrac * this.dragRadius;
    this.onAim = opts.onAim || (() => {});
    this.onRelease = opts.onRelease || (() => {});
    this.isReady = opts.isReady || (() => true);

    this._ready = false; this._wasReady = false; this._blink = null; const k = CELL * this.scale;
    this.gauge = scene.add.image(this.x, this.y, SHEET, 'ring-melee-0').setDepth(40).setScale(k);
    this.readyGlow = scene.add.image(this.x, this.y, SHEET, 'ring-melee-hot').setDepth(40.5).setScale(k).setVisible(false);
    this.image = scene.add.image(this.x, this.y, SHEET, 'melee-off').setDepth(41).setScale(k);
    this.lock = scene.add.image(this.x, this.y, SHEET, 'i-lock').setDepth(42).setScale(k).setVisible(false);
    // Which cast of the 3-hit chain comes next: three lamps above the button (below would butt against the dash button).
    this.pips = [0, 1, 2].map(() => scene.add.image(0, 0, SHEET, 'lamp-off').setDepth(42).setScale(CELL).setVisible(false));
    // Drag knob — only visible once the gesture becomes a real aim-drag.
    this.knob = scene.add.image(this.x, this.y, SHEET, 'knob').setDepth(42).setAlpha(0).setScale(3 * this.scale);
    this._placePips();

    this.pointerId = null;
    this.vec = { x: 0, y: 0, force: 0, angle: 0 };
    this._downX = 0;
    this._downY = 0;
    this._peakDist = 0;

    scene.input.on('pointerdown', this.handleDown, this);
    scene.input.on('pointermove', this.handleMove, this);
    scene.input.on('pointerup', this.handleUp, this);
    scene.input.on('pointerupoutside', this.handleUp, this);
  }

  containsPoint(x, y) {
    return Math.hypot(x - this.x, y - this.y) <= this.radius;
  }

  _placePips() { this.pips.forEach((o, i) => o.setPosition(this.x + (i - 1) * 24, this.y - this.radius - 18)); }

  _face() {
    const f = this.pointerId !== null ? 'melee-down' : this._ready ? 'melee-on' : 'melee-off';
    if (this.image.frame.name !== f) this.image.setFrame(f);
  }

  // Apply a layout from controlLayout.js — see SuperButton.setLayout().
  setLayout({ x, y, scale }) {
    this.x = x ?? this.x;
    this.y = y ?? this.y;
    this.scale = scale ?? this.scale;
    this.radius = this.baseRadius * this.scale;
    this.dragRadius = this.baseDragRadius * this.scale;
    this.tapMax = this.tapFrac * this.dragRadius;
    for (const o of [this.image, this.gauge, this.readyGlow, this.lock]) o.setPosition(this.x, this.y).setScale(CELL * this.scale);
    this.knob.setPosition(this.x, this.y).setScale(3 * this.scale);
    this._placePips();
  }

  handleDown(pointer) {
    if (this.pointerId !== null) return;
    if (!this.containsPoint(pointer.x, pointer.y)) return;
    if (!this.isReady()) return;
    this.pointerId = pointer.id;
    this._downX = pointer.x;
    this._downY = pointer.y;
    this._peakDist = 0;
    this._face();
    this.updateVec(pointer.x, pointer.y);
    // Note: no onAim() here, unlike SuperButton. Firing it now would flash the
    // telegraph on every tap, which is exactly what this must not do.
    this.onAim(this._emitVec());
  }

  handleMove(pointer) {
    if (this.pointerId !== pointer.id) return;
    this.updateVec(pointer.x, pointer.y);
    // The knob only appears once the drag is unambiguous, so a tap shows no
    // aiming affordance at all.
    this.knob.setAlpha(this._peakDist >= this.tapMax ? 0.9 : 0);
    this.onAim(this._emitVec());
  }

  handleUp(pointer) {
    if (this.pointerId !== pointer.id) return;
    this.pointerId = null;
    const final = this._emitVec();
    this.vec.x = 0;
    this.vec.y = 0;
    this.vec.force = 0;
    this.knob.setPosition(this.x, this.y).setAlpha(0);
    this._face();
    this.onRelease(final);
  }

  // Reports force 0 until the finger has travelled a deliberate distance from
  // its touch-down point, so both the telegraph and the fire path take the
  // auto-aim branch for a tap.
  _emitVec() {
    if (this._peakDist < this.tapMax) {
      return { x: this.vec.x, y: this.vec.y, force: 0, angle: this.vec.angle };
    }
    return { ...this.vec };
  }

  updateVec(px, py) {
    const dx = px - this.x;
    const dy = py - this.y;
    const dist = Math.hypot(dx, dy);
    const mdx = px - this._downX;
    const mdy = py - this._downY;
    this._peakDist = Math.max(this._peakDist, Math.hypot(mdx, mdy));
    const clamped = Math.min(dist, this.dragRadius);
    const nx = dist > 0 ? (dx / dist) * clamped : 0;
    const ny = dist > 0 ? (dy / dist) * clamped : 0;
    this.knob.setPosition(this.x + nx, this.y + ny);
    const raw = clamped / this.dragRadius;
    const force = raw < this.deadzone ? 0 : (raw - this.deadzone) / (1 - this.deadzone);
    this.vec.x = dist > 0 ? dx / dist : 0;
    this.vec.y = dist > 0 ? dy / dist : 0;
    this.vec.force = force;
    this.vec.angle = Math.atan2(dy, dx);
  }

  // Hard reset without casting (used on resume from pause).
  forceRelease() {
    this.pointerId = null;
    this.vec = { x: 0, y: 0, force: 0, angle: 0 };
    this._peakDist = 0;
    this.knob.setPosition(this.x, this.y).setAlpha(0);
    this._face();
  }

  setReady(ready) {
    this._ready = !!ready;
    this._face();
  }

  // charge 0..max; stage 0..2 = how many casts of the chain are already spent.
  drawGauge(charge, max, stage = 0) {
    const ready = charge >= max, at = ready ? 12 : Math.min(11, Math.floor((Math.max(0, charge) / max) * 12 + 1e-6)), f = `ring-melee-${at}`;
    if (this.gauge.frame.name !== f) this.gauge.setFrame(f);
    this.pips.forEach((o, i) => o.setVisible(stage > 0).setFrame(i < stage ? 'lamp-on' : 'lamp-off').setTint(i < stage ? hex(C.sky) : 0xffffff));
    if (ready && !this._wasReady) this.setReadyGlow(true);
    else if (!ready && this._wasReady) this.setReadyGlow(false);
    this._wasReady = ready;
  }

  setReadyGlow(on) {
    if (on) {
      if (this._blink) return;
      this.readyGlow.setVisible(true);
      this._blink = this.scene.time.addEvent({ delay: 480, loop: true, callback: () => this.readyGlow.setVisible(!this.readyGlow.visible) });
    } else {
      this._blink?.remove();
      this._blink = null;
      this.readyGlow.setVisible(false);
    }
  }

  shutdown() {
    const scene = this.scene;
    scene.input.off('pointerdown', this.handleDown, this);
    scene.input.off('pointermove', this.handleMove, this);
    scene.input.off('pointerup', this.handleUp, this);
    scene.input.off('pointerupoutside', this.handleUp, this);
    this._blink?.remove();
    this._blink = null;
    this.image.destroy();
    this.gauge.destroy();
    this.lock.destroy();
    for (const o of this.pips) o.destroy();
    this.readyGlow.destroy();
    this.knob.destroy();
  }
}
