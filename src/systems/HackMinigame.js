import { VIEW } from '../config.js';
import { SFX } from './FX.js';
import { C, CELL, hex, words, box, pic, plate } from '../ui/kit.js';

// Three-round Imperial-cipher timing puzzle. The cursor sweeps a horizontal
// bar; the player must tap when the cursor is inside the highlighted safe
// zone. Each successful round narrows the zone and speeds the cursor; three
// in a row = terminal sliced. Missing a tap fires the room alarm and resets
// to round 1 (no damage — failure is social, not mechanical).
//
// State machine:
//   idle    — not visible
//   active  — bar live, waiting for tap
//   success — round passed, briefly green-flashing before next round
//   fail    — round failed, red-flashing klaxon before restart
//   done    — all 3 rounds passed; closing
//
// Owns no game-state — emits events on the GameScene events bus:
//   'hack-success' (terminal)
//   'hack-fail'    (terminal)
// HackMinigame is owned by HUDScene and ticked from its update().

const ROUNDS = [
  { zone: 0.34, speed: 0.0011 },  // wide & slow   — generous warm-up
  { zone: 0.24, speed: 0.0015 },  // medium        — pay attention
  { zone: 0.18, speed: 0.0018 },  // narrow & fast — fair skill check
];

const BAR_W = 540, BAR_H = 36;
const BAR_Y = VIEW.height * 0.42;

export class HackMinigame {
  constructor(hudScene) {
    this.hud = hudScene;
    this.state = 'idle';
    this.terminal = null;
    this.round = 0;
    this.cursor = 0;
    this.cursorSpeed = 0;
    this.zoneStart = 0;
    this.zoneEnd = 0;
    this.stateTimer = 0;

    // ── What it looks like (starts hidden): a lock set into the picture. One groove, a green stretch of it, a white pin that runs, a lamp
    // per round. Built once; `_draw` moves four quads.
    const x0 = -BAR_W / 2, y0 = -BAR_H / 2, on = (o) => { this.container.add(o); return o; };
    this.container = hudScene.add.container(VIEW.width / 2, BAR_Y).setDepth(40);
    on(plate(hudScene, x0 - 24, -116, BAR_W + 48, 220));
    on(plate(hudScene, x0 - CELL, y0 - CELL, BAR_W + 2 * CELL, BAR_H + 2 * CELL, { base: '#1a1f2d' }));
    this.zoneBox = on(box(hudScene, 0, y0, CELL, BAR_H, C.green)); this.zoneLip = on(box(hudScene, 0, y0, CELL, CELL, '#ffffff', 0.6));
    this.pinBack = on(box(hudScene, 0, y0 - 3 * CELL, 3 * CELL, BAR_H + 6 * CELL, C.ink)); this.pin = on(box(hudScene, 0, y0 - 2 * CELL, CELL, BAR_H + 4 * CELL, '#ffffff'));
    this.lamps = [0, 1, 2].map((i) => on(pic(hudScene, -x0 - 72 + i * 28, -78, 'lamp-off')));
    this.headerText = on(words(hudScene, x0, -78, '', { ox: 0, cell: 3 }));
    this.hintText = on(words(hudScene, 0, 66, '', { cell: 2 }));
    this.container.setActive(false).setVisible(false);

    // ── Tap-to-lock input ────────────────────────────────────────────────
    // While a hack is active, a tap ANYWHERE on the right half of the screen
    // locks the cursor — not just on the little bar window. The LEFT half is
    // left untouched so the movement joystick stays live and the player can
    // walk away to abort. (The fire joystick is separately disabled during a
    // hack via HUD's shouldClaim guard, so right-side taps never shoot.)
    this._onPointerDown = (pointer) => {
      if (this.state !== 'active') return;
      if (pointer.x < VIEW.width / 2) return; // left half = movement, ignore
      this.handleTap();
    };
    hudScene.input.on('pointerdown', this._onPointerDown);
    // Desktop fallback
    this._spaceKey = hudScene.input.keyboard?.on('keydown-ENTER', () => this.handleTap());
    this._spaceKey2 = hudScene.input.keyboard?.on('keydown-F', () => this.handleTap());
  }

  // GameScene calls this when the player enters a terminal's radius.
  start(terminal) {
    if (this.state !== 'idle' && this.terminal === terminal) return; // already running
    this.terminal = terminal;
    this.round = 1;
    this._setupRound();
    this.container.setActive(true).setVisible(true);
  }

  // GameScene calls this when the player walks out of range (or terminal dies).
  cancel() {
    if (this.state === 'idle') return;
    this._close();
  }

  _setupRound() {
    const cfg = ROUNDS[Math.min(ROUNDS.length - 1, this.round - 1)];
    // Random starting direction so muscle memory can't trivialise rounds.
    this.cursorSpeed = cfg.speed * (Math.random() < 0.5 ? 1 : -1);
    this.cursor = 0.5;
    // Safe zone placed somewhere in the middle 70% of the bar so it's never
    // pinned to an edge (which would let players just slam-tap at the wall).
    const innerSpan = 0.7 - cfg.zone;
    this.zoneStart = 0.15 + Math.random() * Math.max(0, innerSpan);
    this.zoneEnd   = this.zoneStart + cfg.zone;
    this.state = 'active';
    this.stateTimer = 0;
    this.headerText.setText(['LOCK 1.', 'LOCK 2. FASTER.', 'LOCK 3. THE LAST.'][this.round - 1]).setColor(C.pale);
    this.hintText.setText('TAP WHEN THE PIN IS IN THE GREEN.');
  }

  handleTap() {
    if (this.state !== 'active') return;
    const inZone = this.cursor >= this.zoneStart && this.cursor <= this.zoneEnd;
    if (inZone) {
      SFX.hackTick();
      this.state = 'success';
      this.stateTimer = 220;
    } else {
      SFX.alarm();
      this.state = 'fail';
      this.stateTimer = 700;
      this.headerText.setText('THEY HEARD THAT.').setColor(C.red);
      this.hintText.setText('AGAIN, FROM THE FIRST.');
      // Tell the world we got pinged.
      this.hud.gameScene?.events.emit('hack-fail', this.terminal);
    }
  }

  update(delta) {
    if (this.state === 'idle') return;

    if (this.state === 'active') {
      this.cursor += this.cursorSpeed * delta;
      if (this.cursor < 0) { this.cursor = 0; this.cursorSpeed = -this.cursorSpeed; }
      if (this.cursor > 1) { this.cursor = 1; this.cursorSpeed = -this.cursorSpeed; }
    } else if (this.state === 'success') {
      this.stateTimer -= delta;
      if (this.stateTimer <= 0) {
        if (this.round >= 3) {
          this._complete();
          return;
        }
        this.round += 1;
        this._setupRound();
      }
    } else if (this.state === 'fail') {
      this.stateTimer -= delta;
      if (this.stateTimer <= 0) {
        this.round = 1;
        this._setupRound();
      }
    }

    this._draw();
  }

  _draw() {
    // What is green is truly inside: the stretch is rounded inward to whole cells, and the pin turns green exactly while a tap would hold.
    const at = (u) => -BAR_W / 2 + u * BAR_W, a = Math.ceil(at(this.zoneStart) / CELL) * CELL, b = Math.floor(at(this.zoneEnd) / CELL) * CELL, x = Math.round(at(this.cursor) / CELL) * CELL - CELL / 2;
    const bad = this.state === 'fail', hit = this.state === 'success' || (this.state === 'active' && this.cursor >= this.zoneStart && this.cursor <= this.zoneEnd);
    this.zoneBox.setX(a).setDisplaySize(b - a, BAR_H).setTint(hex(bad ? C.blood : this.state === 'success' ? '#ffffff' : hit ? C.green : C.moss)); this.zoneLip.setX(a).setDisplaySize(b - a, CELL).setVisible(!bad);
    this.pin.setX(x).setTint(hex(bad ? C.red : '#ffffff')); this.pinBack.setX(x - CELL);
    this.lamps.forEach((o, i) => { const lit = i + 1 < this.round || (i + 1 === this.round && this.state === 'success'); o.setFrame(lit ? 'lamp-on' : 'lamp-off').setTint(hex(bad ? C.red : lit ? C.green : '#ffffff')); });
  }

  _complete() {
    SFX.hackComplete();
    this.hud.gameScene?.events.emit('hack-success', this.terminal);
    this._close();
  }

  _close() {
    this.state = 'idle';
    this.terminal = null;
    this.container.setActive(false).setVisible(false);
  }

  shutdown() {
    this.hud.input?.off('pointerdown', this._onPointerDown);
    this.container?.destroy();
  }
}
