import Phaser from 'phaser';
import { VIEW } from '../config.js';
import { SFX } from '../systems/FX.js';
import { ensure, words, balance, paper, pic, Lid, C } from '../ui/kit.js';
import { floor } from '../ui/floors.js';
import { leave } from '../ui/doors.js';
import { BRIEF } from '../ui/voice.js';

// The job, between the title and a campaign: four cards on the deck, stamped down one after another. Each carries the picture the HUD
// will use for the same thing. The first tap puts down whatever is missing, the next one opens the door.
const X = 40, TOP = 296, H = 148, STEP = 176;
export class IntroScene extends Phaser.Scene {
  constructor() {
    super('Intro');
  }

  create() {
    ensure(this); this._launching = false; this._done = false; this._n = 0;
    this.cameras.main.setBackgroundColor(C.ink);
    const cx = VIEW.width / 2;
    floor(this, 'log');
    // Full-screen skip/advance zone, beneath the lid.
    const skip = this.add.zone(cx, VIEW.height / 2, VIEW.width, VIEW.height).setDepth(0).setInteractive();
    skip.on('pointerdown', () => this._advance());
    this.input.keyboard?.on('keydown', () => this._advance());

    words(this, cx, 176, 'THE JOB', { cell: 10, depth: 3 });
    this.cards = BRIEF.map(([icon, line], i) => {
      const y = TOP + i * STEP, w = VIEW.width - X * 2, im = pic(this, X + 76, y + H / 2, `i-${icon}`, { scale: 8, depth: 4 }), k = Math.min(12, Math.floor(104 / Math.max(im.width, im.height))); im.setScale(k);
      return [paper(this, X, y, w, H, { depth: 3 }), im, words(this, X + 156, y + H / 2, balance(line, w - 190, 3), { cell: 3, font: 'flat', color: C.ink, ox: 0, align: 0, lead: 4, depth: 4 })].map((o) => o.setVisible(false));
    });
    this.go = new Lid(this, { x: cx, y: 1100, w: 480, h: 112, tone: 'pale', label: 'GO', cell: 6, stay: true, onPress: () => this._startGame() });
    this._timer = this.time.addEvent({ delay: 520, loop: true, startAt: 340, callback: () => this._put() });
  }

  _put() { const c = this.cards[this._n++]; if (c) { for (const o of c) o.setVisible(true); SFX.uiClick(); } if (this._n >= this.cards.length) this._finish(); }
  _finish() { if (this._done) return; this._done = true; this._timer?.remove(); this._timer = null; for (const c of this.cards) for (const o of c) o.setVisible(true); }

  // First tap puts the rest of the cards down; once they lie there, a tap begins the game.
  _advance() {
    if (!this._done) { this._finish(); SFX.uiClick(); return; }
    this._startGame();
  }

  _startGame() {
    if (this._launching) return;
    this._launching = true;
    leave(this, 'Game', { mode: 'campaign' });
  }
}
