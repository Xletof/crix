// THE LINTEL: the beam over the picture that carries what he has to know. 84 px, shared with the camera's inset (HUDCFG.topBarHeight).
// Two rows. Left is him (lives, health), middle is where he is (sector, wave, how many are left), right is the score and the job.
// Everything is a quad of the one sheet; nothing is drawn again unless its value changed.
import { VIEW, HUDCFG } from '../config.js';
import { Pix, C, noise, hash } from './pix.js';
import { CELL, SHEET, ensure, texture, words, pic, box, hex, comma } from './kit.js';

const TOP = 95, W = 180, H = HUDCFG.topBarHeight / CELL, ROW1 = 24, ROW2 = 60, X0 = 16, X1 = VIEW.width - 16, MID = 344;
const HP = { x: X0 + CELL, y: ROW2 - 12, w: 74 * CELL, h: 6 * CELL };   // the channel inside its frame

function lintel() {
  const p = new Pix(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c = '#131826', k = 0.9 + 0.16 * noise(x * 0.07, y * 0.3, 11); if (hash(x, y, 4) > 0.985) k *= 0.8;
    if (y === 0) c = '#2b3345'; if (y === H - 3) { c = '#0b0e17'; k = 1; } if (y === H - 2) { c = '#4b566f'; k = 0.85 + 0.3 * noise(x * 0.2, 3, 5); } if (y === H - 1) { c = C.ink; k = 1; }
    if ((x === 82 || x === 83) && y > 0 && y < H - 3) { c = x === 82 ? '#0b0e17' : '#232b3b'; k = 1; }
    p.set(x, y, c, k);
  }
  return p;
}

export class Bar {
  constructor(scene) {
    ensure(scene); this.s = scene; const w = (x, y, o) => words(scene, x, y, '', { depth: TOP + 1, ...o }).setDepth(TOP + 1);
    scene.add.image(0, 0, texture(scene, 'lintel', lintel())).setOrigin(0).setScale(CELL).setDepth(TOP);
    this.lip = box(scene, 0, VIEW.height, VIEW.width, CELL, C.red, 1, TOP + 0.5).setY((H - 2) * CELL).setVisible(false);
    this.men = [0, 1, 2].map((i) => pic(scene, X0 + 18 + i * 42, ROW1, 'i-me', { depth: TOP + 1 }));
    this.trail = box(scene, HP.x, HP.y, 0, HP.h, C.pale, 1, TOP + 1).setVisible(false);
    this.fill = box(scene, HP.x, HP.y, HP.w, HP.h, C.blue, 1, TOP + 1.1);
    this.shine = box(scene, HP.x, HP.y, HP.w, CELL, C.sky, 1, TOP + 1.2);
    pic(scene, HP.x - CELL, HP.y - CELL, 'hp-frame', { depth: TOP + 1.3 }).setOrigin(0);
    this.hp = w(HP.x + HP.w, ROW1, { color: C.sky, ox: 1 });
    this.place = w(MID, ROW1, { ox: 0 });
    this.wave = w(MID, ROW2, { ox: 0, color: C.steel });
    this.man = pic(scene, 520, ROW2, 'i-trooper', { depth: TOP + 1 }).setVisible(false);
    this.left = w(546, ROW2, { ox: 0 });
    this.score = w(X1, ROW1 + 1, { ox: 1, cell: 3 });
    this.job = w(X1, ROW2, { ox: 1 });
    this.jobPic = pic(scene, 0, ROW2, 'i-terminal', { depth: TOP + 1 }).setVisible(false);
    this.at = -1; this.lag = 0; this.lagT = 0; this.points = 0; this.shown = -1; this.hot = 0;
  }
  lives(n) { this.men.forEach((m, i) => m.setFrame(i < n ? 'i-me' : 'i-meOut')); }
  health(hp, max, healing) {
    const f = Math.max(0, Math.min(1, hp / max)), at = hp > 0 ? Math.max(1, Math.round((f * HP.w) / CELL)) : 0, low = f <= 0.3, key = `${at}${low}${healing}`;
    this.hp.setText(String(Math.max(0, Math.ceil(hp)))); if (key === this.key) return; this.key = key;
    if (at < this.at) { if (!this.trail.visible) this.lag = this.at; this.lagT = 260; this.trail.setVisible(true).setDisplaySize(this.lag * CELL, HP.h); } else if (at >= this.lag) this.trail.setVisible(false);
    this.at = at; for (const [o, h] of [[this.fill, HP.h], [this.shine, CELL]]) o.setVisible(at > 0).setDisplaySize(Math.max(1, at) * CELL, h);
    this.fill.setTint(hex(low ? C.red : healing ? C.sky : C.blue)); this.shine.setTint(hex(low ? C.orange : healing ? '#ffffff' : C.sky)); this.hp.setColor(low ? C.red : healing ? '#ffffff' : C.sky);
  }
  points_(total, add) { this.points = total; this.hot = Math.abs(add) >= 1000 ? 220 : 90; this.score.setText(comma(total)).setColor(add < 0 ? C.red : C.gold); }
  many(k) { const on = k > 0; this.man.setVisible(on); this.left.setText(on ? String(k) : ''); if (on) this.left.setColor(k <= 3 ? C.gold : C.pale); }
  todo(done, total) {
    if (!total) { this.job.setText(''); this.jobPic.setVisible(false); return; }
    const all = done >= total; this.job.setText(all ? 'DONE.' : `${done}/${total}`).setColor(all ? C.green : C.gold); this.jobPic.setVisible(true).setX(Math.round(X1 - this.job.width - 26));
  }
  rage(on) { this.lip.setVisible(on); }
  tick(dt) {
    if (this.hot > 0 && (this.hot -= dt) <= 0) this.score.setColor(C.pale);
    if (this.trail.visible && (this.lagT -= dt) <= 0) { this.lag -= Math.max(1, Math.round((this.lag - this.at) / 6)); if (this.lag <= this.at) this.trail.setVisible(false); else { this.trail.setDisplaySize(this.lag * CELL, HP.h); this.lagT = 30; } }
  }
}
export { SHEET };
