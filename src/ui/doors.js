// NOTHING FADES. Between places a blast door shuts and opens; when he goes down, the dark closes on him. Whole cells, no blends.
//
// `Doors` lives in any scene (the HUD uses it over a room change); `DoorScene` is the one that lies over all scenes, for going from one
// screen to another. A door never holds anything up: the shipped fades it replaces took longer, and what is behind it starts meanwhile.
import Phaser from 'phaser';
import { VIEW } from '../config.js';
import { SFX } from '../systems/FX.js';
import { Pix, C, noise, hash } from './pix.js';
import { CELL, ensure, texture, number, pic } from './kit.js';

const W = 180, H = 162;
/** One leaf, seen from the south: the upper one hangs its lip at the bottom, the lower one carries its own on top. */
function leaf(upper) {
  const p = new Pix(W, H), base = [44, 51, 68];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = upper ? H - 1 - y : y, bay = (x + 15) % 30, row = (v - 22 + 400) % 46; let k = 0.92 + 0.12 * noise(x * 0.08, y * 0.1, 3), c = base;
    if (v < 2) { c = [8, 10, 18]; k = 1; } else if (v < 4) { c = upper ? [30, 35, 48] : [168, 184, 210]; k = 1; } else if (v < 14) { c = [92, 103, 127]; if (v === 4 || v === 13) k *= v === 13 ? 0.5 : 0.8; if (v > 6 && v < 11 && (x + v) % 16 < 8) { c = [201, 138, 38]; if (hash(x, y, 7) > 0.86) c = [92, 103, 127]; } else if (v > 6 && v < 11) c = [26, 30, 42]; }
    else if (v < 17) k = 0.4; else if (bay < 2) k *= bay ? 0.42 : 1.5; else if (row < 2) k *= row ? 0.42 : 1.4; else if ((bay === 5 || bay === 26) && (row === 6 || row === 40)) k *= 1.7;
    p.set(x, y, c, k);
  }
  return p;
}
export class Doors {
  constructor(scene, { top = 0, depth = 90, up = false } = {}) { this.scene = scene; this.up = up; this.top = top; this.depth = depth; this.mid = Math.round((top + VIEW.height) / 2 / CELL) * CELL; this.objs = null; this.t = null; this.shut = 0; }
  make(mark) {
    const s = this.scene; ensure(s); if (!this.objs) { const a = s.add.image(0, 0, texture(s, 'door-a', leaf(true))).setOrigin(0, 1), b = s.add.image(0, 0, texture(s, 'door-b', leaf(false))).setOrigin(0, 0); this.objs = [a, b]; for (const o of this.objs) o.setScale(CELL).setDepth(this.depth); }
    this.num?.destroy(); this.num = null; if (mark !== undefined && mark !== null && mark !== '') { this.num = number(s, VIEW.width / 2, 0, String(mark), String(mark).length > 2 ? 8 : 12, { depth: this.depth + 0.1 }); }
    this.at(0);
  }
  at(k) { this.shut = k; const span = VIEW.height - this.mid + 8, d = Math.round((1 - k) * span / CELL) * CELL; this.objs[0].setPosition(0, this.mid - d).setVisible(k > 0); this.objs[1].setPosition(0, this.mid + d).setVisible(k > 0); this.num?.setPosition(VIEW.width / 2, this.up ? this.mid - d - 300 : this.mid + d + 320).setVisible(k > 0); }
  run(from, to, ms, ease, done) { this.t?.remove(); this.t = this.scene.tweens.addCounter({ from, to, duration: ms, ease, onUpdate: (t) => this.at(t.getValue()), onComplete: () => { this.t = null; this.at(to); done?.(); } }); }
  close(ms = 150, mark, done) { this.make(mark); this.run(0, 1, ms, 'Quad.easeIn', () => { SFX.doorShut?.(); done?.(); }); }
  open(ms = 200, done) { if (!this.objs) { done?.(); return; } this.run(1, 0, ms, 'Quad.easeIn', () => { this.clear(); done?.(); }); }
  clear() { this.t?.remove(); this.t = null; for (const o of this.objs || []) o.destroy(); this.num?.destroy(); this.objs = this.num = null; this.shut = 0; }
}

/** The dark that closes on somebody: a hole in whole cells of 8 px. */
export class Iris {
  constructor(scene, { top = 0, depth = 90 } = {}) { this.scene = scene; this.top = top; this.depth = depth; this.g = null; this.t = null; }
  draw(x, y, r) {
    const g = this.g ||= this.scene.add.graphics().setDepth(this.depth), Q = 8, w = VIEW.width; g.clear(); g.fillStyle(0x080a12, 1); this.r = r;
    if (r <= 0) { g.fillRect(0, this.top, w, VIEW.height - this.top); return; }
    for (let v = this.top; v < VIEW.height; v += Q) { const d = v + Q / 2 - y, k = r * r - d * d; if (k <= 0) { g.fillRect(0, v, w, Q); continue; } const h = Math.sqrt(k), a = Math.max(0, Math.round((x - h) / Q) * Q), b = Math.min(w, Math.round((x + h) / Q) * Q); if (a > 0) g.fillRect(0, v, a, Q); if (b < w) g.fillRect(b, v, w - b, Q); }
  }
  far(x, y) { return Math.hypot(Math.max(x, VIEW.width - x), Math.max(y - this.top, VIEW.height - y)); }
  run(at, from, to, ms, ease, done) { this.t?.remove(); this.t = this.scene.tweens.addCounter({ from, to, duration: ms, ease, onUpdate: (t) => { const [x, y] = at(); this.draw(x, y, t.getValue()); }, onComplete: () => { this.t = null; done?.(); } }); }
  close(at, ms, done) { const [x, y] = at(); this.run(at, this.far(x, y), 0, ms, 'Cubic.easeOut', done); }
  open(at, ms, done) { const [x, y] = at(); this.run(at, 0, this.far(x, y), ms, 'Cubic.easeIn', () => { this.clear(); done?.(); }); }
  clear() { this.t?.remove(); this.t = null; this.g?.destroy(); this.g = null; }
}

export class DoorScene extends Phaser.Scene {
  constructor() { super('Doors'); }
  create() { this.doors = new Doors(this, {}); this.wait = null; }
  /** Shut, start `key`, open when it is there. */
  go(from, key, data, mark, how) {
    this.scene.wake(); this.scene.bringToTop(); this.wait = null; this.busy = true;
    this.doors.close(150, mark, () => { if (how) how(); else from.scene.start(key, data); this.wait = { key, n: 0 }; });
  }
  update() { const w = this.wait; if (!w) return; if (this.scene.isActive(w.key) && ++w.n > (w.key === 'Game' ? 4 : 2)) { this.wait = null; this.doors.open(200, () => { this.busy = false; this.scene.sleep(); }); } }
}
export function installDoors(scene) { const m = scene.scene.manager; if (!m.getScene('Doors')) m.add('Doors', DoorScene, true); }
/** Leave a screen for another; `how` does the switch when it is more than one `start`. Without the door scene (a test rig, a torn page) it simply goes. */
export function leave(scene, key, data, mark, how) { const d = scene.scene.manager.getScene('Doors'); if (scene.__leaving) return; scene.__leaving = true; scene.events.once('shutdown', () => { scene.__leaving = false; }); if (d?.doors) d.go(scene, key, data, mark, how); else if (how) how(); else scene.scene.start(key, data); }
