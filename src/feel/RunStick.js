// THE MOVE STICK ON SCREEN (`?feel=f1|f2`): the shipped stick's touch handling with the rule of stick.js. The ring is his bearing, not his
// speed: its rim is lit where he is running, and it comes along behind the thumb.
import { Joystick } from '../systems/Joystick.js';
import { getFeel } from '../systems/debug.js';
import { Stick, STICK, LEADS, FOLLOW } from './stick.js';
import { FEEL, AT, art } from './art.js';
import { WAYS } from './paint.js';

const KNOB = 40;      // the knob is drawn this far out at the end of the lead, so the lit rim stays clear of it (the thumb hides the knob anyway)

export class RunStick extends Joystick {
  constructor(scene, side, opts) {
    super(scene, side, opts); art(scene);
    this.rule = new Stick(LEADS[getFeel()] * this.scale, STICK, ...FOLLOW[getFeel()]); this.lost = null;
    this.way = scene.add.image(this.homeX, this.homeY, FEEL, 'way-0').setDepth(50.5).setVisible(false); this._size();
    scene.events.on('preupdate', this.feed, this);
  }
  _size() { super._size(); this.way?.setScale(this.base.scaleX); }
  shutdown() { this.scene.events.off('preupdate', this.feed, this); super.shutdown(); this.way.destroy(); }

  /** How far the thumb is out, for the Super's heading: 1 a meant push, under its 0.5 a drift (B2-R9's own rule). */
  get share() { return !this.active || this.rule.meant ? 1 : 0.3; }

  handleDown(pointer) { this.lost = null; if (this.pointerId === null) this.rule.reset(); super.handleDown(pointer); }
  handleMove(pointer) {
    // A card closed over a thumb that never left the glass: its next movement takes the stick up again.
    if (this.pointerId === null && pointer.id === this.lost) { if (pointer.isDown && this.isOnMySide(pointer.x)) this.handleDown(pointer); else this.lost = null; return; }
    super.handleMove(pointer);
  }
  handleUp(pointer) { if (pointer.id === this.lost) this.lost = null; if (this.pointerId === pointer.id) this.rule.reset(); super.handleUp(pointer); this._way(); }
  forceRelease() { if (this.pointerId !== null) this.lost = this.pointerId; super.forceRelease(); this.rule?.reset(); this._way(); }
  setLayout(l) { super.setLayout(l); this.rule.lead = LEADS[getFeel()] * this.scale; }

  /** Every frame while it is held: a thumb that rests still means it still (after a card, a hit, a new life). */
  feed() { if (this.active) this.onMove(this.vec); }

  updateVec(px, py) {
    const r = this.rule; if (!r.held) r.down(px, py); r.move(px, py);
    const k = KNOB * this.scale / (r.lead * r.far); this.base.setPosition(r.bx, r.by); this.knob.setPosition(r.bx + (r.x - r.bx) * k, r.by + (r.y - r.by) * k);
    const v = this.vec; v.x = r.run ? r.ux : 0; v.y = r.run ? r.uy : 0; v.force = r.run ? 1 : 0; v.angle = Math.atan2(r.uy, r.ux); this._way();
  }
  _way() {
    const w = this.way; if (!w) return; const on = !!this.rule?.run; if (w.visible !== on) w.setVisible(on); if (!on) return;
    const i = (Math.round(Math.atan2(this.rule.uy, this.rule.ux) / (2 * Math.PI) * WAYS) + WAYS) % WAYS, k = this.base.scaleX; w.setPosition(this.base.x + AT[i][0] * k, this.base.y + AT[i][1] * k); if (w.frame.name !== `way-${i}`) w.setFrame(`way-${i}`);
  }
}
