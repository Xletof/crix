// THE EDGE OF THE PICTURE: what is happening where he cannot see. Teeth where a hit came from, teeth all round when he is nearly gone,
// arrowheads for what is off the screen, one green arrow for the way out. Eight directions, whole cells, a pool made once.
import { VIEW, HUDCFG } from '../config.js';
import { C } from './pix.js';
import { CELL, pic, hex } from './kit.js';

const T = HUDCFG.topBarHeight, W = VIEW.width, H = VIEW.height - T, snap = (v) => Math.round(v / CELL) * CELL, WAY = 8;
const FOES = 6, SHOTS = 4, FAST = 600, NEAR = 620;
const RED = hex(C.red), DARKRED = hex(C.blood), GREEN = hex(C.green), HOT = 0xffffff;

export class Edge {
  constructor(scene) {
    this.s = scene; const p = (f, d) => pic(scene, 0, 0, f, { depth: d }).setVisible(false);
    this.bites = [0, 1, 2, 3].map(() => ({ o: p('bite-a', 35).setOrigin(0.5, 0), age: -1 })); this.next = 0;
    // the four rows of teeth: top, right, bottom, left. The arrows' own frame turned by quarters stays on the grid
    this.low = [[W / 2, T, 0], [W, T + H / 2, 90], [W / 2, VIEW.height, 180], [0, T + H / 2, 270]].map(([x, y, a]) => p('low', 8).setOrigin(0.5, 0).setPosition(x, y).setAngle(a).setTint(RED));
    this.arrows = Array.from({ length: FOES + SHOTS + 1 }, () => p('arrow-0', 34)); this.face = p('i-vader', 34); this.way = p('arrow-0', 36).setTint(GREEN);
    this.foes = []; this.shots = []; this.lowOn = false;
  }
  /** A hit from `ang` (screen angle toward whoever did it). */
  bite(ang) {
    const b = this.bites[this.next++ % this.bites.length], c = Math.cos(ang), s = Math.sin(ang), side = Math.abs(c) * H > Math.abs(s) * W ? (c > 0 ? 1 : 3) : s > 0 ? 2 : 0, hw = W / 2, hh = H / 2, half = 128;
    const x = side === 1 ? W : side === 3 ? 0 : snap(Math.max(half, Math.min(W - half, hw + (c / Math.max(0.001, Math.abs(s))) * hh))), y = side === 0 ? T : side === 2 ? VIEW.height : snap(T + Math.max(half, Math.min(H - half, hh + (s / Math.max(0.001, Math.abs(c))) * hw)));
    b.o.setPosition(x, y).setAngle(side * 90).setFrame('bite-a').setTint(HOT).setVisible(true); b.age = 0;
  }
  clearBites() { for (const b of this.bites) { b.age = -1; b.o.setVisible(false); } }
  tick(dt, time, gs) {
    for (const b of this.bites) if (b.age >= 0) { const a = (b.age += dt); if (a >= 720) { b.age = -1; b.o.setVisible(false); } else if (a > 480) b.o.setFrame('bite-c').setTint(DARKRED); else if (a > 260) b.o.setFrame('bite-b').setTint(RED); else if (a > 70) b.o.setTint(RED); }
    const P = gs?.player, f = P?.alive ? P.hp / P.hpMax : 1, on = f < 0.3;
    if (on !== this.lowOn) { this.lowOn = on; for (const o of this.low) o.setVisible(on); }
    if (on) { const beat = 260 + 440 * (f / 0.3), k = Math.floor(time / beat) & 1; if (k !== this.beat) { this.beat = k; for (const o of this.low) o.setTint(k ? RED : DARKRED); } }
    this.point(gs, P);
  }
  /** Where the line from the middle of the camera's view to a thing meets the view's edge (px, py), and which of the eight ways it lies. */
  aim(cam, vw, wx, wy, inset) {
    const cx = cam.x + cam.width / 2, cy = cam.y + cam.height / 2, dx = cam.x + (wx - vw.x) * cam.zoom - cx, dy = cam.y + (wy - vw.y) * cam.zoom - cy;
    const k = Math.min((cam.width / 2) / Math.max(1e-3, Math.abs(dx)), (cam.height / 2) / Math.max(1e-3, Math.abs(dy))) * inset;
    this.px = snap(cx + dx * k); this.py = snap(cy + dy * k); return (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8;
  }
  arrow(o, cam, vw, t, tint) { const f = 'arrow-' + this.aim(cam, vw, t.x, t.y, 0.92); if (o.frame.name !== f) o.setFrame(f); o.setPosition(this.px, this.py).setTint(tint).setVisible(true); }
  point(gs, P) {
    let n = 0; const A = this.arrows, cam = gs?.cameras?.main, vw = cam?.worldView; this.face.setVisible(false);
    if (P?.alive && vw && vw.width > 0) {
      const off = (o) => o.x < vw.x || o.x > vw.x + vw.width || o.y < vw.y || o.y > vw.y + vw.height, near = (list, max, o) => { const d = Math.hypot(o.x - P.x, o.y - P.y); let i = list.length; while (i > 0 && list[i - 1].d > d) i--; if (i >= max) return; list.splice(i, 0, { o, d }); if (list.length > max) list.length = max; };
      const F = this.foes, S = this.shots; F.length = S.length = 0;
      const all = gs.enemies?.getChildren(); if (all) for (const e of all) if (e.alive && off(e)) near(F, FOES, e);
      for (const g of gs.hostileBullets ?? [gs.enemyBullets]) { const L = g?.getChildren(); if (L) for (const b of L) { if (!b.active || !off(b)) continue; const v = b.body?.velocity; if (!v || Math.hypot(v.x, v.y) < FAST || v.x * (P.x - b.x) + v.y * (P.y - b.y) <= 0) continue; near(S, SHOTS, b); } }
      for (const { o, d } of F) { this.arrow(A[n++], cam, vw, o, d < NEAR ? RED : DARKRED); }
      for (const { o } of S) { this.arrow(A[n++], cam, vw, o, GREEN); }
      const B = gs.boss; if (B?.active && B.alive !== false && off(B)) { this.arrow(A[n++], cam, vw, B, RED); this.aim(cam, vw, B.x, B.y, 0.78); this.face.setPosition(this.px, this.py).setVisible(true); }
    }
    for (; n < A.length; n++) if (A[n].visible) A[n].setVisible(false);
  }
  /** The way out: an arrow at the edge while the door is off the screen, one standing over the door when it is on it. */
  exit(gs, on, time) {
    const o = this.way; if (!on) { if (o.visible) o.setVisible(false); return; }
    const cam = gs.cameras.main, vw = cam.worldView; if (!vw || vw.width <= 0) return;
    const { x, y } = gs.doorZone, hop = (Math.floor(time / 260) & 1) * WAY;
    if (x >= vw.x && x <= vw.x + vw.width && y >= vw.y && y <= vw.y + vw.height) { if (o.frame.name !== 'arrow-2') o.setFrame('arrow-2'); o.setScale(WAY).setPosition(snap(cam.x + (x - vw.x) * cam.zoom), snap(Math.max(T + 60, cam.y + (y - vw.y) * cam.zoom - 72)) + hop).setVisible(true); return; }
    const d = this.aim(cam, vw, x, y, 0.82), a = d * Math.PI / 4, f = 'arrow-' + d; if (o.frame.name !== f) o.setFrame(f);
    o.setScale(WAY).setPosition(this.px + Math.round(Math.cos(a)) * hop, this.py + Math.round(Math.sin(a)) * hop).setVisible(true);
  }
}
