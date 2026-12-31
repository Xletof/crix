import Phaser from 'phaser';
import { VIEW } from '../config.js';
import { SFX } from '../systems/FX.js';
import { ensure, dim, box, words, balance, pool, pic, C, CELL } from '../ui/kit.js';

// The dialogue card — a character talking to you about what has happened
// between you.
//
// ── Why it is a full stop ──────────────────────────────────────────────────
//
// This pauses Game and HUD and waits for a tap. On a phone, in the middle of a
// fight, a non-blocking overlay is a thing you do not read: the eye is on the
// enemy, the thumb is on the stick, and the line is gone. The cost is real —
// every card is a break in pace — and it is paid for by making cards RARE:
// `GameScene.queueDialogue` refuses one for a nemesis with no history, so a
// first-time stranger never raises this at all. If it ever starts firing on
// every mini-boss spawn, that is the bug, and `smoke-dialogue` asserts it.
//
// ── The picture ────────────────────────────────────────────────────────────
//
// Whoever talks is the fighter you are about to meet, the same pixels three times as large, standing in his own colour of light. What he
// says comes a sentence at a time, on a cut. A tap brings the rest at once; the next tap ends it.
const BODY = { grunt: 'nem-brute', swarmling: 'nem-brute', bomber: 'nem-demo', shooter: 'nem-marks', shielded: 'nem-marks', sniper: 'nem-marks', vader: 'boss' };
const BAND = 560, BIG = 3, SAY = 3;

export class DialogueScene extends Phaser.Scene {
  constructor() {
    super('Dialogue');
  }

  /**
   * @param data.game     the GameScene, for resume + the completion callback
   * @param data.bust     whose portrait, e.g. 'bust-sniper'
   * @param data.name     the nameplate line (displayName(entry), or 'DARTH VADER')
   * @param data.color    '#rrggbb' — the nemesis tint: the light he stands in, and his name
   * @param data.sub      the small line under the name (grudgeLine(entry))
   * @param data.text     the speech itself
   * @param data.traits   trait ids, for the regalia badge strip
   */
  create(data) {
    this.gs = data?.game || null;
    this._closing = false;
    this._done = false;
    ensure(this); dim(this, 0.78);
    const W = VIEW.width, color = data?.color || C.gold, base = String(data?.bust || '').replace('bust-', '');

    // ── What is said ─── one sentence, one line of its own
    const lines = []; for (const s of (data?.text || '').replace(/\s+/g, ' ').match(/[^.!?]+(?:\.\.\.|[.!?])+|[^.!?]+$/g) || []) lines.push(balance(s.trim(), W - 96, SAY));
    const LH = 45, GAP = 12, tall = lines.reduce((h, l) => h + l.length * LH + GAP, 0) + 104;
    box(this, 0, BAND, W, tall, C.ink, 0.94, 2); box(this, 0, BAND, W, 8, color, 1, 2.1); box(this, 0, BAND + 8, W, 4, color, 0.35, 2.1); box(this, 0, BAND + tall - 4, W, 4, color, 0.35, 2.1);
    let y = BAND + 60; this.said = lines.map((l) => { const t = words(this, 48, y, l, { cell: SAY, ox: 0, oy: 0, align: 0, lead: 2, depth: 3 }).setVisible(false); t.y = y - 14; y += l.length * LH + GAP; return t; });
    this.bodyText = this.said[0] || null;

    // ── Who says it ───
    const key = this.textures.exists(BODY[base]) ? BODY[base] : data?.bust; this.who = null;
    pool(this, 190, BAND - 118, 104, 66, color, 0.8, 1).setCrop(0, 0, 104, 62);
    if (key && this.textures.exists(key)) {
      const im = this.who = this.add.image(196, 0, key, key === data?.bust ? undefined : 0).setDepth(1.5), k = key === data?.bust ? 1.5 : BIG, f = im.frame, cut = key === data?.bust ? f.height : Math.round((key === 'boss' ? 27 : 21)) * CELL;
      im.setScale(k).setOrigin(0.5, 0).setCrop(0, 0, f.width, cut); im.y = BAND - cut * k;
    }
    // ── His name, and what is between you ───
    const nx = 392, wide = W - nx - 24, name = balance(data?.name || '', wide, 4), sub = data?.sub ? balance(data.sub, wide, 2) : [], nh = name.length * 52;
    let ny = BAND - 40 - sub.length * 30; if (data?.sub) words(this, nx, ny + 14, sub, { cell: 2, ox: 0, oy: 0, align: 0, lead: 2, color: C.pale, depth: 3 });
    words(this, nx, ny - nh, name, { cell: 4, ox: 0, oy: 0, align: 0, lead: 0, color, depth: 3 }).fit(wide, 4);
    // Trait regalia as badges: the same pictures the enemy wears.
    (data?.traits || []).slice(0, 3).forEach((id, i) => { const k = `reg-${id}`; if (this.textures.exists(k)) this.add.image(nx + 40 + i * 92, ny - nh - 60, k).setDepth(3); });

    this.hint = pic(this, W - 52, BAND + tall - 48, 'arrow-2', { depth: 3 }).setVisible(false);
    this._n = 0; this._next();
    this._typeTimer = this.time.addEvent({ delay: 420, loop: true, callback: () => this._next() });

    // Full-screen, so a tap anywhere advances. Created last, above everything.
    const zone = this.add.zone(W / 2, VIEW.height / 2, W, VIEW.height).setDepth(9).setInteractive();
    zone.on('pointerdown', () => this._advance());
    this.input.keyboard?.on('keydown', () => this._advance());
  }

  /** The next sentence, on a cut. */
  _next() {
    if (this._done) return;
    this.said[this._n++]?.setVisible(true); SFX.hackTick?.();
    if (this._n >= this.said.length) this._finishTyping();
  }

  _finishTyping() {
    if (this._done) return;
    this._typeTimer?.remove();
    this._typeTimer = null;
    this._done = true;
    for (const t of this.said) t.setVisible(true);
    this.hint.setVisible(true);
    this.time.addEvent({ delay: 460, loop: true, callback: () => { this.hint.y += this.hint.__d ? -8 : 8; this.hint.__d = !this.hint.__d; } });
  }

  // First tap completes the text, the second dismisses. An impatient player is
  // never held here longer than two taps.
  _advance() {
    if (this._closing) return;
    if (!this._done) {
      this._finishTyping();
      SFX.uiClick?.();
      return;
    }
    this._close();
  }

  _close() {
    if (this._closing) return;
    this._closing = true;
    this._typeTimer?.remove();
    SFX.uiClick?.();

    // RESUME UNCONDITIONALLY AND SYNCHRONOUSLY. This used to hang off
    // `camerafadeoutcomplete`, and that is a bad gate for the one action that
    // must not be missed: if the event is late or never fires, Game and HUD
    // stay paused behind a card that has already gone. A dismissal has to be a
    // state change, not an animation callback.
    //
    // `isPaused` guards because PauseScene._restart() can tear the run down
    // while the card is open — resuming a scene that no longer exists throws.
    if (this.scene.isPaused('Game')) this.scene.resume('Game');
    if (this.scene.isPaused('HUD')) this.scene.resume('HUD');
    this.gs?._dialogueClosed?.();
    this.scene.stop();
  }
}
