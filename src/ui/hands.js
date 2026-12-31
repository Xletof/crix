// WHAT LIES BY THE THUMBS: the second weapon over the left stick, the pistol's cells over the right one, the lid that stops the game, and
// the one that comes up when there is something to do here. (The sticks and the round lids are widgets of their own: systems/*Button.js.)
import { C } from './pix.js';
import { CELL, pic, words, hex } from './kit.js';

const LAMPS = 9, LOAD = { rifle: { n: 27, by: 3, icon: 'i-rifle', color: C.orange }, cluster: { n: 3, by: 1, icon: 'i-cluster', color: C.orange } };

/** The second weapon: what it is, how much is in it, one lamp a pull. Gone when it is empty, and it says so. */
export class Second {
  constructor(scene) {
    this.s = scene; this.icon = pic(scene, 0, 0, 'i-rifle', { depth: 5 }).setVisible(false); this.num = words(scene, 0, 0, '', { cell: 3, depth: 5, ox: 0 }).setVisible(false);
    this.lamps = Array.from({ length: LAMPS }, () => pic(scene, 0, 0, 'lamp-off', { depth: 5 }).setVisible(false)); this.gone = words(scene, 0, 0, 'EMPTY.', { cell: 2, color: C.steel, depth: 5 }).setVisible(false); this.id = null; this.ammo = -1; this.goneT = 0;
  }
  set(id, ammo, x, y) {
    const d = LOAD[id]; if (!d) { if (this.id) { for (const o of [this.icon, this.num, ...this.lamps]) o.setVisible(false); this.gone.setPosition(x, y).setVisible(true); this.goneT = 900; } this.id = null; this.ammo = -1; return; }
    const n = Math.ceil(d.n / d.by), lit = Math.ceil(ammo / d.by), fresh = this.id !== id; this.id = id; this.ammo = ammo; this.gone.setVisible(false); this.goneT = 0;
    this.num.setText(String(ammo)).setColor(ammo <= d.by * 2 && d.by > 1 ? C.red : C.pale); if (fresh) this.icon.setFrame(d.icon); const iw = this.icon.displayWidth, all = iw + 14 + this.num.width, l = x - all / 2;
    this.icon.setPosition(Math.round(l + iw / 2), y - 20).setVisible(true); this.num.setPosition(Math.round(l + iw + 14), y - 20).setVisible(true);
    this.lamps.forEach((o, i) => { o.setVisible(i < n); if (i < n) o.setPosition(x + (i - (n - 1) / 2) * 20, y + 20).setFrame(i < lit ? 'lamp-on' : 'lamp-off').setTint(i < lit ? hex(d.color) : 0xffffff); });
  }
  tick(dt) { if (this.goneT > 0 && (this.goneT -= dt) <= 0) this.gone.setVisible(false); }
}

/** One cell of the pistol: a container at scale 1, because others move, hide and shrink it as a whole. */
export function cell(scene) { const o = pic(scene, 0, 0, 'cell-off'), c = scene.add.container(0, 0, [o]); c.lamp = o; c.was = ''; c.show = (f) => { const k = f >= 1 ? 'on' : f > 0 ? 'some' : 'off'; if (k === c.was) return; c.was = k; o.setFrame(k === 'off' ? 'cell-off' : 'cell-on').setTint(k === 'on' ? hex(C.sky) : k === 'some' ? hex(C.deep) : 0xffffff); }; return c; }

/** A lid that is only there while it can be used: it is there at once, bobs a cell so the eye finds it, and is gone at once. */
export class Offer {
  constructor(scene, x, y, frame, label) { this.x = x; this.y = y; this.box = scene.add.container(x, y, [pic(scene, 0, 0, frame), words(scene, 0, 74, label, { cell: 2 })]).setDepth(30).setAlpha(0).setVisible(false); this.on = false; }
  show(v) { this.on = v; this.box.setVisible(v).setAlpha(v ? 1 : 0).setY(this.y); }
  tick(time) { if (this.on) { const y = this.y - (Math.floor(time / 360) & 1) * CELL; if (y !== this.box.y) this.box.y = y; } }
}
