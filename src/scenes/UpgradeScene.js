import Phaser from 'phaser';
import { VIEW } from '../config.js';
import { SFX } from '../systems/FX.js';
import { pickThree, stackScale } from '../data/upgrades.js';
import { ensure, dim, words, balance, Lid, C } from '../ui/kit.js';
import { CARDS } from '../ui/voice.js';

// Overlay scene launched on top of a paused Game + HUD after a room clear.
// Picking a card applies the upgrade to the (persistent) Player instance,
// resumes play, and opens the room's door — the door was deliberately left
// shut by GameScene until a pick is made.
//
// Three lids on the deck. Each says what it is with a picture, what it gives in pale letters and what it takes in red ones.
const W = 640, H = 208, PITCH = 256;
export class UpgradeScene extends Phaser.Scene {
  constructor() {
    super('Upgrade');
  }

  create(data) {
    this.gs = data?.game || null;
    this._closing = false;
    ensure(this); dim(this, 0.8);
    const cx = VIEW.width / 2, has = this.gs?.player?._upgrades || [];
    words(this, cx, 196, 'TAKE ONE.', { cell: 8, depth: 3 });
    words(this, cx, 268, 'THE DOOR OPENS WHEN YOU DO.', { cell: 2, color: C.steel, depth: 3 });
    // Pass what the run has already taken so a card is never offered twice.
    const cards = pickThree(has);
    this.cards = cards.map((up, i) => this._card(cx, 442 + i * PITCH, up, has.filter((x) => x === up.id).length));
  }

  _card(x, y, up, held) {
    const lid = new Lid(this, { x, y, w: W, h: H, seed: up.id.length + 3, stay: true, icon: `i-${up.id}`, is: 9, ix: x - W / 2 + 104, onPress: () => this._pick(up, lid) });
    const left = x - W / 2 + 200, wide = W - 232, put = (Y, t, o) => lid.on(words(this, left, Y, t, { ox: 0, ...o }));
    // A repeat is worth a decayed share, and a card that still reads "+25%
    // weapon damage" while delivering 7% is the dishonest half of the fix.
    const [gain, price, note] = CARDS[up.id] || [up.desc], long = gain.length > 40 ? 2 : 3, lines = balance(gain, wide, long).map((l) => [l, C.pale, long]);
    if (price) lines.push([price, C.red, 3]);
    if (note) lines.push(...balance(note, wide, 2).map((l) => [l, C.steel, 2]));
    if (held) lines.push([`YOU HOLD ${held}. IT GIVES LESS NOW.`, C.gold, 2]);
    const tall = 56 + lines.reduce((s, l) => s + (l[2] === 3 ? 44 : 32), 0); let Y = y - tall / 2 + 22;
    put(Y, up.name, { color: C.sky }).fit(wide, 4); Y += 54;
    for (const [t, color, cell] of lines) { put(Y, t, { color, cell }).fit(wide, cell); Y += cell === 3 ? 44 : 32; }
    lid.up = up; return lid;
  }

  _pick(up, lid) {
    if (this._closing || !this.gs) return;
    this._closing = true;
    SFX.superReady();

    // The scale must be read BEFORE the id is recorded — it counts how many
    // times this card is already held. See the diminishing-returns note in
    // upgrades.js.
    const taken = this.gs.player._upgrades;
    up.apply(this.gs.player, stackScale(taken, up.id));
    taken.push(up.id);

    for (const c of this.cards) if (c !== lid) c.setVisible(false);     // the one that was taken stays down for a moment, alone
    this.time.delayedCall(150, () => {
      this.scene.resume('Game');
      this.scene.resume('HUD');
      this.gs._openDoor();
      this.scene.stop();
    });
  }
}
