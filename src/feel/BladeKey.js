// THE BLADE KEY (`?feel=`), the red key's sibling: his blade lies in a dark steel lid and cold light runs up it. Each hit strikes chips off it and
// drives the light up a third; full, the blade springs out past the rim and two wings of light whip round it on a beat. In the chain of three the
// wings do not rest, the lid burns brighter with each stroke, and the three marks above say how many are gone. The touch handling is MeleeButton's.
import { MeleeButton } from '../systems/MeleeButton.js';
import { CELL } from '../ui/kit.js';
import { FEEL, art } from './art.js';
import { RUNGS, HUM, GLEAM, WHEEL, CUT, CHIP } from './bladePaint.js';

const D = { glow: 39, rim: 40, lid: 41, over: 41.5 }, put = (im, f) => { if (im.frame.name !== f) im.setFrame(f); };

export class BladeKey extends MeleeButton {
  constructor(scene, opts) {
    super(scene, opts); art(scene);
    this.gauge.setTexture(FEEL, 'edge-0').setDepth(D.rim); this.image.setTexture(FEEL, 'fill-0-0').setDepth(D.lid); this.readyGlow.setTexture(FEEL, 'wheel-0').setDepth(D.glow); this.knob.setTexture(FEEL, 'bead-ice');
    for (const o of this.pips) o.setTexture(FEEL, 'tick-off');
    this.over = scene.add.image(this.x, this.y, FEEL, 'chip-0').setDepth(D.over).setVisible(false); this._size();
    this.want = this.level = this.vel = this.fed = this.part = this.clock = this.hum = this.flash = this.hot = this.since = 0; this.stage = 0; this.shot = null;
    scene.events.on('update', this.step, this);
  }
  _size() { const k = CELL * this.scale; for (const o of [this.image, this.gauge, this.readyGlow, this.over, this.knob]) o?.setPosition(this.x, this.y).setScale(k); }
  /** The three marks stand over the lid, clear of the blade's point. */
  _placePips() { this.pips.forEach((o, i) => o.setPosition(this.x + (i - 1) * 24 - 20, this.y - this.radius - 26)); }
  setLayout(l) { super.setLayout(l); this._size(); }
  shutdown() { this.scene.events.off('update', this.step, this); super.shutdown(); this.over.destroy(); }

  // MeleeButton's own words, answered here
  _face() {}
  setReadyGlow() {}
  drawGauge(charge, max, stage = 0) {
    const c = Math.max(0, Math.min(1, charge / max)), ready = charge >= max, part = Math.floor(c * 3 + 1e-6), gain = Math.max(0, c * RUNGS - this.want); this.want = c * RUNGS;
    if (ready && !this._wasReady) { this.flash = 120; this.since = 0; this.shot = ['cut', CUT, 0]; }
    else if (!ready && gain) { this.vel = Math.min(80, this.vel + 9 + gain * 6); this.fed += gain; if (part > this.part) this.hot = 90; if (this.hot || (this.fed >= 1 && !this.shot)) { this.fed = 0; this.shot = ['chip', CHIP, 0]; } }
    // a stroke: the next step of the chain, or the last one (the chain's end by the clock is no stroke)
    if (stage > this.stage || (this.stage === 2 && !stage && this.scene.gameScene?.player?._meleeLungeMs > 0)) { this.flash = 70; this.shot = ['cut', CUT, 0]; this.level = ready ? RUNGS : this.want; this.vel = 0; }
    if (stage !== this.stage) this.pips.forEach((o, i) => o.setVisible(stage > 0).setFrame(i < stage ? 'tick-on' : 'tick-off'));
    this.part = part; this.stage = stage; this._wasReady = ready;
  }

  step(time, delta) {
    if (!this.image.visible) { if (this.over.visible) this.over.setVisible(false); return; }      // the layout editor shows its own
    const dt = Math.min(delta, 50), s = dt / 1000, out = this._ready, held = this.pointerId !== null, still = this.lock.visible, chain = out && this.stage; this.clock += dt; this.since += dt; this.flash = Math.max(0, this.flash - dt); this.hot = Math.max(0, this.hot - dt);
    // the light is a weight on a spring, as the plasma is: it overshoots what the hit gave it and settles
    const fall = this.want < this.level - 5; this.vel += ((this.want - this.level) * 210 - this.vel * (fall ? 36 : 12)) * s; this.level += this.vel * s;
    if (this.level < 0) { this.level = 0; this.vel = 0; } else if (this.level > RUNGS) { this.level = RUNGS; this.vel = Math.min(0, this.vel); }
    this.hum += still ? 0 : dt / (Math.abs(this.vel) > 9 ? 55 : 110); const h = Math.floor(this.hum) % HUM;
    put(this.image, out ? (this.flash ? (held ? 'drawn-white-down' : 'drawn-white') : held ? 'drawn-down' : chain ? `chain${this.stage}-${h}` : this.since < 170 ? 'drawn-half' : `drawn-${Math.floor(this.clock / 90) % GLEAM}`) : this.flash ? 'drawn-white-down' : `fill-${Math.round(this.level)}-${h}`);
    put(this.gauge, this.hot || this.flash ? 'edge-hot' : `edge-${this.part}`);
    if (this.readyGlow.visible !== out) this.readyGlow.setVisible(out); if (out) put(this.readyGlow, chain ? `storm-${Math.floor(this.clock / 55) % 6}` : this.since < 360 ? `storm-${Math.floor(this.since / 60) % 6}` : `wheel-${Math.floor((this.since - 360) / 90) % WHEEL}`);
    const o = this.shot; if (o) { const f = Math.floor(o[2] / 45); o[2] += dt; if (f >= o[1]) { this.shot = null; this.over.setVisible(false); } else { put(this.over, `${o[0]}-${f}`); this.over.setVisible(true); } } else if (this.over.visible) this.over.setVisible(false);
  }
}
