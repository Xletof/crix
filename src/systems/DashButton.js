import { SHEET, CELL } from '../ui/kit.js';

// A lid that stands up while there is a dash in it, in a ring with one lamp per dash; the next lamp fills while it recharges.

export class DashButton {
  constructor(scene, opts) {
    this.scene = scene;
    this.x = opts.x;
    this.y = opts.y;
    this.scale = opts.scale || 1;
    this.baseRadius = opts.radius || 42;
    this.radius = this.baseRadius * this.scale;
    this.onPress = opts.onPress || (() => {});
    this.isReady = opts.isReady || (() => true);

    this.gauge = scene.add.image(this.x, this.y, SHEET, 'ring-dash2-0').setDepth(40).setScale(CELL * this.scale);
    this.image = scene.add.image(this.x, this.y, SHEET, 'dash-on').setDepth(41).setScale(CELL * this.scale);
    this._charges = 1;

    this.pointerId = null;

    scene.input.on('pointerdown', this.handleDown, this);
    scene.input.on('pointerup', this.handleUp, this);
  }

  containsPoint(x, y) {
    return Math.hypot(x - this.x, y - this.y) <= this.radius;
  }

  handleDown(pointer) {
    if (this.pointerId !== null) return;
    if (!this.containsPoint(pointer.x, pointer.y)) return;
    if (!this.isReady()) return;
    this.pointerId = pointer.id;
    this._face();
    this.onPress();
  }

  handleUp(pointer) {
    if (this.pointerId !== pointer.id) return;
    this.pointerId = null;
    this._face();
  }

  // Apply a layout from controlLayout.js. HUD.update() sets the gauge
  // every frame, so it needs no repaint here.
  setLayout({ x, y, scale }) {
    this.x = x ?? this.x;
    this.y = y ?? this.y;
    this.scale = scale ?? this.scale;
    this.radius = this.baseRadius * this.scale;
    for (const o of [this.image, this.gauge]) o.setPosition(this.x, this.y).setScale(CELL * this.scale);
  }

  _face() {
    const f = this.pointerId !== null ? 'dash-down' : this._charges > 0 ? 'dash-on' : 'dash-off';
    if (this.image.frame.name !== f) this.image.setFrame(f);
  }

  drawGauge(charges, maxCharges, rechargeRatio) {
    this._charges = charges;
    this._face();
    // The ring is painted for two to five dashes; past that it counts in shares of five.
    const n = Math.max(2, Math.min(5, maxCharges)), lit = maxCharges > 5 ? (charges * 5) / maxCharges : charges;
    const at = charges >= maxCharges ? n * 5 : Math.min(n * 5 - 1, Math.floor(lit) * 5 + Math.min(4, Math.floor(Math.max(0, rechargeRatio) * 5)));
    const f = `ring-dash${n}-${at}`;
    if (this.gauge.frame.name !== f) this.gauge.setFrame(f);
  }

  shutdown() {
    this.scene.input.off('pointerdown', this.handleDown, this);
    this.scene.input.off('pointerup', this.handleUp, this);
    this.image.destroy();
    this.gauge.destroy();
  }
}
