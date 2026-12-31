import Phaser from 'phaser';
import { VIEW } from '../config.js';
import { stopMusic } from '../systems/FX.js';
import { ensure, dim, words, Lid, comma, C } from '../ui/kit.js';
import { settings } from '../ui/parts.js';
import { leave } from '../ui/doors.js';

// Overlay over a paused Game and HUD. The picture stays where it was, only darker. One pale lid: go on. What would throw the run away
// asks a second time, on the same lid, under the same thumb.
export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(data) {
    this.gs = data?.game || null;
    // PauseScene is a persistent singleton — Phaser reuses the same instance on
    // every launch. Reset the guard here or a second pause stays frozen (all of
    // _resume/_restart/_quit early-return on a stale _closing === true).
    this._closing = false; this._asked = null;
    ensure(this); dim(this, 0.8);
    const cx = VIEW.width / 2, gs = this.gs;
    words(this, cx, 176, 'PAUSED', { cell: 10, depth: 3 });
    const wave = this.scene.get('HUD')?.timerText?.text || '', bits = [gs?.mode === 'endless' && gs.sector ? `SECTOR ${gs.sector}.` : '', wave && !/^0/.test(wave) ? `${wave}.` : '', gs ? `${comma(gs.runScore)} POINTS.` : ''].filter(Boolean);
    words(this, cx, 262, bits.join(' '), { cell: 2, color: C.steel, depth: 3 });

    new Lid(this, { x: cx, y: 368, w: 480, h: 112, tone: 'pale', label: 'RESUME', cell: 5, onPress: () => this._resume() });
    settings(this, 482);
    new Lid(this, { x: cx, y: 874, w: 480, h: 76, label: 'MOVE THE CONTROLS', fit: 440, onPress: () => this._controls() });
    this._guarded(cx - 122, 986, 'RESTART', 'Game', () => this._restart());
    this._guarded(cx + 122, 986, 'QUIT', 'Title', () => this._quit());
    new Lid(this, { x: cx, y: 1164, w: 180, h: 56, deep: 3, tone: 'dark', label: 'DEBUG', cell: 2, color: C.steel, onPress: () => this._debug() });

    // Hardware/keyboard: Esc or P resumes too.
    this.input.keyboard?.on('keydown-ESC', () => this._resume());
    this.input.keyboard?.on('keydown-P', () => this._resume());
  }

  /** A lid that asks before it does it. The first press turns it over; it turns back by itself. */
  _guarded(x, y, label, to, act) {
    const lid = new Lid(this, { x, y, w: 232, h: 72, tone: 'dark', label, onPress: () => {
      if (this._asked === lid) { this._asked = null; leave(this, to, null, null, act); return; }
      this._asked?.calm(); this._asked = lid; lid.setLabel('SURE?'); lid.label.setColor(C.red);
      this.time.delayedCall(2600, () => { if (this._asked === lid) { this._asked = null; lid.calm(); } });
    } });
    lid.calm = () => { lid.setLabel(label); lid.label.setColor(C.pale); };
    return lid;
  }

  _resume() {
    if (this._closing) return;
    this._closing = true;
    this.scene.resume('Game');
    this.scene.resume('HUD');
    this.scene.stop(); // stop self
  }

  _restart() {
    if (this._closing) return;
    this._closing = true;
    stopMusic();
    this.scene.stop('HUD');
    this.scene.stop('Game');
    this.scene.start('Game');
  }

  _quit() {
    if (this._closing) return;
    this._closing = true;
    stopMusic();
    this.scene.stop('Game');
    this.scene.stop('HUD');
    this.scene.start('Title'); // stops self (Pause) and runs Title
  }

  // Hand off to the debug panel. Game and HUD are already paused; this scene
  // stops itself so only one overlay is live, and DebugScene resumes them both
  // when it closes.
  _debug() { this._hand('Debug'); }

  // Hand off to the touch-control layout editor. Same contract as _debug():
  // ControlsScene resumes Game and HUD when it closes.
  _controls() { this._hand('Controls'); }

  _hand(key) {
    if (this._closing) return;
    this._closing = true;
    this.scene.launch(key, { game: this.gs });
    this.scene.stop();
  }
}
