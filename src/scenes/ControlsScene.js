import Phaser from 'phaser';
import { VIEW } from '../config.js';
import { SFX } from '../systems/FX.js';
import {
  CONTROL_IDS,
  SCALE_MIN,
  SCALE_MAX,
  getControl,
  setControl,
  resetControls,
} from '../systems/controlLayout.js';
import { ensure, dim, box, words, pic, Lid, Row, C, CELL } from '../ui/kit.js';
import { isRedKey } from '../systems/debug.js';
import { FEEL } from '../feel/art.js';

const SLIDER_Y = 254, STEPS = 16;       // sixteen lamps between the smallest and the largest, 5% each
const LOOK = { moveStick: { frame: 'stick', knob: 'knob-move' }, fireStick: { frame: 'stick', knob: 'knob-aim' }, superBtn: { frame: 'super-on' }, meleeBtn: { frame: 'melee-on' }, dashBtn: { frame: 'dash-on' } };

// Touch-control layout editor, opened from Pause > CONTROLS.
//
// Drag a control to move it, then the row of lamps to resize the selected
// one. Everything is written straight through to controlLayout.js (which
// persists), and HUD.applyControlLayout() picks it up when this closes — so a
// layout edited mid-run applies without a restart.
//
// Two things it deliberately does NOT do:
//
//  * It does not rebind which half of the screen each stick claims. The sticks
//    float: they re-anchor under your thumb on touch, so their x/y is only a
//    resting spot. That is why the store clamps each stick to its own half —
//    showing one where it can never be dragged would be a lie.
//  * It has no live game underneath. Game and HUD stay paused, exactly as they
//    are under the pause and debug overlays, so the proxies below are drawn
//    from the same pictures rather than being the real widgets.
//
// Pointer routing note: Phaser emits a Game Object's `pointerdown` BEFORE the
// scene-level one, so a "did I grab a control this gesture?" flag set in the
// global handler is not yet set when the card's zones run. The card guards
// itself by hit-testing the controls directly (_controlAt) instead.
export class ControlsScene extends Phaser.Scene {
  constructor() {
    super('Controls');
  }

  create(data) {
    this.gs = data?.game || null;
    // Phaser reuses this instance on every launch — same trap PauseScene
    // documents. Reset every piece of gesture state here, not just _closing.
    this._closing = false;
    this._dragId = null;
    this._dragCtrl = null;
    this._grabDX = 0;
    this._grabDY = 0;
    this.selected = CONTROL_IDS[0];

    const cx = VIEW.width / 2;
    ensure(this); dim(this, 0.8);
    // Half-screen divider: which stick claims which side is fixed, and this is the only thing on screen that says so.
    for (let y = 408; y < VIEW.height; y += 32) box(this, cx - 2, y, 4, 16, C.steel, 0.4, 1);

    // Everything the player is arranging lives in the bottom two thirds, so nothing up here ever sits under a thumb.
    words(this, cx, 84, 'CONTROLS', { cell: 6, depth: 3 });
    words(this, cx, 134, 'DRAG EACH ONE TO WHERE YOUR THUMB IS.', { cell: 2, color: C.steel, depth: 3 });
    this.selText = words(this, 100, 194, '', { cell: 3, ox: 0, depth: 3 });
    this.sizeText = words(this, VIEW.width - 100, 194, '', { cell: 3, ox: 1, depth: 3 });
    this.size = new Row(this, { x: 100, y: SLIDER_Y, n: STEPS, pitch: 32.5, scale: 6, depth: 3,
      // A control lying over the row wins the pointer — see the routing note above for why this is a hit test and not a flag.
      veto: (q) => !!this._controlAt(q.x, q.y), onChange: (f) => { setControl(this.selected, { scale: SCALE_MIN + f * (SCALE_MAX - SCALE_MIN) }); this._refresh(); } });
    this.reset = new Lid(this, { x: cx - 122, y: 338, w: 232, h: 72, tone: 'dark', label: 'RESET', onPress: () => this._idle() && this._reset() });
    this.done = new Lid(this, { x: cx + 122, y: 338, w: 232, h: 72, tone: 'pale', label: 'DONE', onPress: () => this._idle() && this._close() });

    // ── Proxies ──────────────────────────────────────────────────────
    // Blank the real widgets underneath: two sets of controls on screen at once
    // reads as clutter, and the stale pair is the one you cannot drag.
    this.scene.get('HUD')?.setTouchControlsVisible?.(false);
    this.proxies = {};
    for (const id of CONTROL_IDS) this.proxies[id] = this._buildProxy(id);
    this._refresh();

    this.input.on('pointerdown', this._onDown, this);
    this.input.on('pointermove', this._onMove, this);
    this.input.on('pointerup', this._onUp, this);
    this.input.on('pointerupoutside', this._onUp, this);

    this.input.keyboard?.on('keydown-ESC', () => this._close());
  }

  // ── Proxies ──────────────────────────────────────────────────────────────

  // A stand-in from the same frame as the real widget at the same size, so what you arrange here is what you get in the HUD.
  _buildProxy(id) {
    const c = getControl(id), look = LOOK[id];
    const img = pic(this, c.x, c.y, look.frame, { depth: 6 });
    if (id === 'superBtn' && isRedKey()) img.setTexture(FEEL, 'on-0');
    if (id === 'meleeBtn' && isRedKey()) img.setTexture(FEEL, 'drawn-0');
    const knob = look.knob ? pic(this, c.x, c.y, look.knob, { depth: 7 }) : null;
    const label = words(this, c.x, c.y, c.label, { cell: 2, color: C.gold, depth: 8 });
    return { img, knob, label };
  }

  _placeProxy(id) {
    const c = getControl(id);
    const p = this.proxies[id], on = id === this.selected;
    p.img.setPosition(c.x, c.y).setScale(CELL * c.scale).setAlpha(on ? 1 : 0.7);
    p.knob?.setPosition(c.x, c.y).setScale(CELL * c.scale).setAlpha(on ? 1 : 0.7);
    p.label.setVisible(on);
    // Label below, unless that would run off the bottom edge — a stick resting
    // in its default corner is 130px tall and its caption would be off screen.
    const below = c.y + c.radius + 22;
    p.label.setPosition(Math.max(p.label.width / 2 + 8, Math.min(VIEW.width - p.label.width / 2 - 8, c.x)), below > VIEW.height - 18 ? c.y - c.radius - 22 : below);
  }

  _refresh() {
    for (const id of CONTROL_IDS) this._placeProxy(id);
    const sel = getControl(this.selected);
    this.selText.setText(sel.label);
    this.sizeText.setText(`${Math.round(sel.scale * 100)}%`);
    this.size.set((sel.scale - SCALE_MIN) / (SCALE_MAX - SCALE_MIN));
  }

  // Topmost control under a point, or null. Buttons are tested before sticks
  // because the melee/dash/super cluster sits inside the aim stick's half and
  // can overlap its resting circle.
  _controlAt(x, y) {
    const order = ['dashBtn', 'meleeBtn', 'superBtn', 'fireStick', 'moveStick'];
    for (const id of order) {
      const c = getControl(id);
      // A small grab margin: the smallest control is 46px and a thumb is not.
      if (Math.hypot(x - c.x, y - c.y) <= c.radius + 12) return id;
    }
    return null;
  }

  // ── Gestures ─────────────────────────────────────────────────────────────

  _onDown(pointer) {
    if (this._dragId !== null || this.size.drag) return;
    const id = this._controlAt(pointer.x, pointer.y);
    if (!id) return;
    const c = getControl(id);
    this._dragId = pointer.id;
    this._dragCtrl = id;
    // Grab offset, so a control does not snap its centre to the finger.
    this._grabDX = c.x - pointer.x;
    this._grabDY = c.y - pointer.y;
    if (this.selected !== id) {
      this.selected = id;
      SFX.uiClick();
    }
    this._refresh();
  }

  _onMove(pointer) {
    if (this._dragId !== pointer.id || !this._dragCtrl) return;
    setControl(this._dragCtrl, { x: pointer.x + this._grabDX, y: pointer.y + this._grabDY });
    this._refresh();
  }

  _onUp(pointer) {
    if (this._dragId !== pointer.id) return;
    this._dragId = null;
    this._dragCtrl = null;
  }

  // ── Actions ──────────────────────────────────────────────────────────────

  _reset() {
    resetControls();
    SFX.uiClick();
    this._refresh();
  }

  // Push the edited layout into the live HUD, then hand control back exactly as
  // DebugScene does: Game and HUD were paused by the pause button and are ours
  // to resume.
  _close() {
    if (this._closing) return;
    this._closing = true;
    SFX.uiClick();
    const hud = this.scene.get('HUD');
    hud?.applyControlLayout?.();
    hud?.setTouchControlsVisible?.(true);
    this.scene.resume('Game');
    this.scene.resume('HUD');
    this.scene.stop();
  }

  /** A control dragged across a lid must not press it. */
  _idle() { return this._dragId === null && !this.size.drag; }
}
