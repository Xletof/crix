// Drag-aim widget for the super attack. Behaves like a small radial
// joystick anchored to a fixed button position: tap-release fires the
// super forward, press-and-drag aims it in any direction and shows the
// super cone on the player while held.

import { SHEET, CELL } from '../ui/kit.js';

// The lid stands up and its four lamps blink when the super is there; one that is not lies flush and dark, and the lamps count.
const BLINK = 420;

export class SuperButton {
  constructor(scene, opts) {
    this.scene = scene;
    this.x = opts.x;
    this.y = opts.y;
    this.scale = opts.scale || 1;
    this.baseRadius = opts.radius || 60;
    this.baseDragRadius = opts.dragRadius || 90;
    this.radius = this.baseRadius * this.scale;
    this.dragRadius = this.baseDragRadius * this.scale;
    this.deadzone = opts.deadzone ?? 0.18;
    // Peak-drag tap threshold: the finger must travel at least this far from
    // its touch-down point *at some point during the hold* for the gesture to
    // count as a deliberate aim-drag. Below it, we treat the release as a tap
    // and auto-aim the nearest enemy — this immunises taps against the ~20–30px
    // of incidental finger roll that used to read as a manual drag and fire the
    // super in a random direction.
    this.tapFrac = opts.tapMax ?? 0.42;
    this.tapMax = this.tapFrac * this.dragRadius;
    this.onAim = opts.onAim || (() => {});
    this.onRelease = opts.onRelease || (() => {});
    this.isReady = opts.isReady || (() => true);

    this._wasReady = false; this._ready = false; this._lit = 0; this._blink = null;
    this.gauge = scene.add.image(this.x, this.y, SHEET, 'ring-super-0').setDepth(40).setScale(CELL * this.scale);
    // The ring again, all lamps hot: shown on and off while the super waits to be used.
    this.readyGlow = scene.add.image(this.x, this.y, SHEET, 'ring-super-hot').setDepth(40.5).setScale(CELL * this.scale).setVisible(false);
    this.image = scene.add.image(this.x, this.y, SHEET, 'super-off').setDepth(41).setScale(CELL * this.scale);
    this.lock = scene.add.image(this.x, this.y, SHEET, 'i-lock').setDepth(42).setScale(CELL * this.scale).setVisible(false);
    // Optional drag knob — only visible while dragging.
    this.knob = scene.add.image(this.x, this.y, SHEET, 'knob').setDepth(42).setAlpha(0).setScale(3 * this.scale);

    this.pointerId = null;
    this.vec = { x: 0, y: 0, force: 0, angle: 0 };
    // Gesture tracking for the tap/drag classifier.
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

  // What the lid shows: held down, ready, or not there yet.
  _face() {
    const f = this.pointerId !== null ? 'super-down' : this._ready ? 'super-on' : 'super-off';
    if (this.image.frame.name !== f) this.image.setFrame(f);
  }

  // Apply a layout from controlLayout.js. Scale drives the hit radius, the drag
  // throw and the tap/drag threshold together, so a resized button keeps the
  // same gesture proportions.
  setLayout({ x, y, scale }) {
    this.x = x ?? this.x;
    this.y = y ?? this.y;
    this.scale = scale ?? this.scale;
    this.radius = this.baseRadius * this.scale;
    this.dragRadius = this.baseDragRadius * this.scale;
    this.tapMax = this.tapFrac * this.dragRadius;
    for (const o of [this.image, this.gauge, this.readyGlow, this.lock]) o.setPosition(this.x, this.y).setScale(CELL * this.scale);
    this.knob.setPosition(this.x, this.y).setScale(3 * this.scale);
  }

  handleDown(pointer) {
    if (this.pointerId !== null) return;
    if (!this.containsPoint(pointer.x, pointer.y)) return;
    if (!this.isReady()) return;
    this.pointerId = pointer.id;
    // Anchor the gesture at the touch-down point and reset drag travel.
    this._downX = pointer.x;
    this._downY = pointer.y;
    this._peakDist = 0;
    this.knob.setAlpha(0.9);
    this._face();
    this.updateVec(pointer.x, pointer.y);
    this.onAim(this._emitVec()); // initial fire of aim event (cone appears immediately)
  }

  handleMove(pointer) {
    if (this.pointerId !== pointer.id) return;
    this.updateVec(pointer.x, pointer.y);
    this.onAim(this._emitVec());
  }

  handleUp(pointer) {
    if (this.pointerId !== pointer.id) return;
    this.pointerId = null;
    const final = this._emitVec();
    this.vec.x = 0;
    this.vec.y = 0;
    this.vec.force = 0;
    this.knob.setPosition(this.x, this.y);
    this.knob.setAlpha(0);
    this._face();
    this.onRelease(final);
  }

  // The vec handed to the aim/release callbacks. Until the finger has moved a
  // deliberate distance from the touch-down point (peak drag ≥ tapMax), force
  // is reported as 0 so both the preview cone and the fire path take the
  // auto-aim branch — a tap can't be misread as a manual drag. Once it's a real
  // drag, the true force and center-relative direction pass through unchanged.
  _emitVec() {
    if (this._peakDist < this.tapMax) {
      return { x: this.vec.x, y: this.vec.y, force: 0, angle: this.vec.angle };
    }
    return { ...this.vec };
  }

  updateVec(px, py) {
    const dx = px - this.x;
    const dy = py - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    // Track how far the finger has drifted from where it landed (peak over the
    // whole hold) — this drives the tap/drag classification, independent of the
    // center-relative aim direction below.
    const mdx = px - this._downX;
    const mdy = py - this._downY;
    this._peakDist = Math.max(this._peakDist, Math.sqrt(mdx * mdx + mdy * mdy));
    const max = this.dragRadius;
    const clamped = Math.min(dist, max);
    const nx = dist > 0 ? (dx / dist) * clamped : 0;
    const ny = dist > 0 ? (dy / dist) * clamped : 0;
    this.knob.setPosition(this.x + nx, this.y + ny);
    const raw = clamped / max;
    const force = raw < this.deadzone ? 0 : (raw - this.deadzone) / (1 - this.deadzone);
    this.vec.x = dist > 0 ? dx / dist : 0;
    this.vec.y = dist > 0 ? dy / dist : 0;
    this.vec.force = force;
    this.vec.angle = Math.atan2(dy, dx);
  }

  // Hard reset without firing the super (used on resume from pause).
  forceRelease() {
    this.pointerId = null;
    this.vec = { x: 0, y: 0, force: 0, angle: 0 };
    this.knob.setPosition(this.x, this.y);
    this.knob.setAlpha(0);
    this._face();
  }

  // External setter so HUD can refresh the button when super ready/not-ready.
  setReady(ready) {
    this._ready = !!ready;
    this._face();
  }

  drawGauge(charge, max) {
    const ready = charge >= max, at = ready ? 16 : Math.min(15, Math.floor((Math.max(0, charge) / max) * 16 + 1e-6)), f = `ring-super-${at}`;
    if (this.gauge.frame.name !== f) this.gauge.setFrame(f);
    // Ready-edge transitions drive the blink + one-shot snap.
    if (ready && !this._wasReady) this._onBecameReady();
    else if (!ready && this._wasReady) this.setReadyGlow(false);
    this._wasReady = ready;
  }

  /** A hit fed the meter: every lamp of the ring answers for a moment. */
  tick() {
    if (this._ready || this._blink) return;
    this.readyGlow.setVisible(true);
    this.scene.time.delayedCall(70, () => { if (!this._blink && this.readyGlow.scene) this.readyGlow.setVisible(false); });
  }

  // Start/stop the blinking lamps. Idempotent and leak-free: one picture, one timer.
  setReadyGlow(on) {
    if (on) {
      if (this._blink) return;               // already blinking
      this.readyGlow.setVisible(true);
      this._blink = this.scene.time.addEvent({ delay: BLINK, loop: true, callback: () => this.readyGlow.setVisible(!this.readyGlow.visible) });
    } else {
      this._blink?.remove();
      this._blink = null;
      this.readyGlow.setVisible(false);
    }
  }

  // One-shot "charged!" snap on the ready edge: the ring jumps out in two whole steps and is gone.
  _onBecameReady() {
    this.setReadyGlow(true);
    const k = CELL * this.scale, snap = this.scene.add.image(this.x, this.y, SHEET, 'ring-super-hot').setDepth(43).setScale(k * 1.25);
    this.scene.time.delayedCall(60, () => snap.scene && snap.setScale(k * 1.5));
    this.scene.time.delayedCall(130, () => snap.destroy());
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
    this.readyGlow.destroy();
    this.knob.destroy();
  }
}
