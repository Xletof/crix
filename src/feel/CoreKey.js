// THE RED SUPER KEY (`?feel=`): a reactor core under the thumb. Every hit throws plasma into it: it jumps, slops over its mark and settles,
// boiling, and the mark turns hot from below. Near the top it licks over the rim and shakes. Full, the lid stands up in a flash of white
// and burns, and a beat runs out of it until it is used. Used, it drains. The touch handling is SuperButton's, untouched.
import { SuperButton } from '../systems/SuperButton.js';
import { CELL } from '../ui/kit.js';
import { FEEL, art } from './art.js';
import { LEVELS, BOIL, TURN, BEAT, SIMMER, POP, SPARK } from './paint.js';

const HIGH = 15, D = { glow: 39, rim: 40, core: 41, over: 41.5 };
const put = (im, f) => { if (im.frame.name !== f) im.setFrame(f); };

export class CoreKey extends SuperButton {
  constructor(scene, opts) {
    super(scene, opts); art(scene);
    this.gauge.setTexture(FEEL, 'rim-0'); this.image.setTexture(FEEL, 'core-0-0'); this.readyGlow.setTexture(FEEL, 'beat-0').setDepth(D.glow);
    this.knob.setTexture(FEEL, 'bead');
    this.over = scene.add.image(this.x, this.y, FEEL, 'pop-0').setDepth(D.over).setVisible(false); this._size();
    this.want = 0; this.part = 0; this.gain = 0; this.fed = 0; this.level = 0; this.vel = 0; this.clock = 0; this.flash = 0; this.shot = null; this.hot = 0;
    scene.events.on('update', this.step, this);
  }
  _size() { const k = CELL * this.scale; for (const o of [this.image, this.gauge, this.readyGlow, this.over, this.knob]) o?.setPosition(this.x, this.y).setScale(k); }
  setLayout(l) { super.setLayout(l); this._size(); }
  shutdown() { this.scene.events.off('update', this.step, this); super.shutdown(); this.over.destroy(); }

  // SuperButton's own words, answered here
  _face() {}
  setReadyGlow() {}
  _onBecameReady() { this.flash = 120; this.beat = 0; this.shot = ['pop', POP, 0]; }
  drawGauge(charge, max) {
    const c = Math.max(0, Math.min(1, charge / max)), ready = charge >= max, part = Math.floor(c * 4 + 1e-6); this.gain = c * LEVELS - this.want; this.want = c * LEVELS; if (part > this.part && !ready) this.hot = 90; this.part = part;
    if (ready && !this._wasReady) this._onBecameReady(); else if (!ready && this._wasReady) { this.flash = 70; this.level = LEVELS; this.vel = 0; this.shot = null; }      // used: white, then it runs out
    this._wasReady = ready;
  }
  /** A hit fed it: the plasma jumps by what it got. Sparks when enough has come in, so steady fire does not turn them into a flicker. */
  tick() {
    if (this._ready) return; this.vel = Math.min(70, this.vel + 9 + Math.max(0, this.gain) * 6); this.fed += Math.max(0, this.gain);
    if (this.hot || (this.fed >= 1 && !this.shot)) { this.fed = 0; this.shot = ['spark', SPARK, 0]; }
  }

  step(time, delta) {
    if (!this.image.visible) return;      // the layout editor shows its own
    const dt = Math.min(delta, 50), s = dt / 1000, full = this._ready, held = this.pointerId !== null, k = CELL * this.scale; this.clock += dt; this.flash = Math.max(0, this.flash - dt); this.hot = Math.max(0, this.hot - dt);
    // the plasma is a weight on a spring: it overshoots what the hit gave it and slops back
    const fall = this.want < this.level - 6; this.vel += ((this.want - this.level) * 190 - this.vel * (fall ? 34 : 11)) * s; this.level += this.vel * s;
    if (this.level < 0) { this.level = 0; this.vel = 0; } else if (this.level > LEVELS) { this.level = LEVELS; this.vel = Math.min(0, this.vel); }
    const lv = Math.round(this.level), high = !full && this.want >= HIGH && !this.lock.visible, still = this.lock.visible, fast = Math.abs(this.vel) > 9 ? 55 : high ? 80 : 120;
    this.boil = (this.boil || 0) + (still ? 0 : dt / fast); this.beat = (this.beat || 0) + dt / 90;
    put(this.image, full ? (this.flash ? (held ? 'flash-down' : 'flash') : held ? 'down' : `on-${Math.floor(this.clock / 90) % TURN}`) : this.flash ? 'flash-down' : `core-${lv}-${Math.floor(this.boil) % BOIL}`);
    put(this.gauge, this.hot || this.flash ? 'rim-hot' : `rim-${full ? 4 : this.part}`);
    const g = full || high; if (this.readyGlow.visible !== g) this.readyGlow.setVisible(g); if (g) put(this.readyGlow, full ? `beat-${Math.floor(this.beat) % BEAT}` : `simmer-${Math.floor(this.clock / 90) % SIMMER}`);
    // whole cells only: it shakes when it is nearly there
    const j = high ? [0, 1, 0, -1][Math.floor(this.clock / 70) % 4] * (this.want >= 18 || this.hot ? 1 : Math.floor(this.clock / 560) % 3 === 0 ? 1 : 0) : 0; if (j !== this.shake) { this.shake = j; this.image.setX(this.x + j * k); }
    const o = this.shot; if (o) { const f = Math.floor(o[2] / 50); o[2] += dt; if (f >= o[1]) { this.shot = null; this.over.setVisible(false); } else { put(this.over, `${o[0]}-${f}`); this.over.setVisible(true); } } else if (this.over.visible) this.over.setVisible(false);
  }
}
