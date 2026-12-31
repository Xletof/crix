// WHAT IS SAID OVER THE FIGHT: one big line, one medal, one count, the way out, the bar of whoever has a name, and the points that come
// off a kill. A line lands whole on one frame, a size too big and white; next frame it is itself; then it is cut. Nothing drifts or fades.
// Every line is measured in cells and fits the picture, clear of the pause lid (the P1 rules, HUMAN-approved: systems/p1Banner.js had them).
import { VIEW, HUDCFG } from '../config.js';
import { Pix, C } from './pix.js';
import { CELL, texture, words, box, hex, comma, width, wrap, balance, say } from './kit.js';
import { ROWS } from './glyphs.js';
import { call } from './voice.js';

const T = HUDCFG.topBarHeight, MIDX = VIEW.width / 2, SAFE = VIEW.width - 48, LINE = (c) => (ROWS + 3) * c;
export const LANE = { banner: T + 66, duel: T + 112, combo: T + 146, medal: T + 232, gap: 8 }, HOLD = { banner: 1250, medal: 800, combo: [420, 760, 1300] };
const POPS = 14;

/** How a text is set in `w` px: one line at the biggest cell that takes it, down to `two`; else two even lines at `two`; else what it needs at the smallest. */
export function lay(text, w, cells, two) {
  const t = say(text), fits = (l, c) => l.every((q) => width(q) * c <= w); for (const c of cells) if (c >= two && fits([t], c)) return { cell: c, lines: [t] };
  for (const c of cells) if (c <= two) { const l = balance(t, w, c); if (l.length <= 2 && fits(l, c)) return { cell: c, lines: l }; }
  const c = cells[cells.length - 1]; return { cell: c, lines: wrap(t, w, c) };
}

function duelPlate(w) {
  const p = new Pix(w, 7); for (let y = 0; y < 7; y++) for (let x = 0; x < w; x++) if (!((x === 0 || x === w - 1) && (y === 0 || y === 6))) p.set(x, y, x === 0 || y === 0 || x === w - 1 || y === 6 ? C.ink : y === 1 ? '#070910' : '#1a1f2d');
  return p;
}

export class Calls {
  constructor(scene) {
    this.s = scene; const w = (o) => words(scene, MIDX, LANE.banner, ' ', { ...o }).setAlpha(0);
    this.banner = w({ cell: 6, depth: 36, lead: 1 }); this.combo = w({ cell: 4, depth: 35 }); this.medal = null;
    this.bottom = 0; this.timers = {}; this.pops = []; this.popAt = 0;
    this.sign = scene.add.container(MIDX, T + 78).setDepth(37).setVisible(false).setAlpha(0);
    this.signMain = words(scene, 0, 0, 'GO.', { cell: 8, color: C.green }); this.signSub = words(scene, 0, 68, '', { cell: 2 }); this.sign.add([this.signMain, this.signSub]); this.signOn = false;
    const W = 154; this.duelX = 16; this.duelW = (W - 2) * CELL; this.duelY = T + 40;
    this.duelBack = scene.add.image(this.duelX, this.duelY, texture(scene, `duel-${W}`, duelPlate(W))).setOrigin(0).setScale(CELL); this.duelFill = box(scene, this.duelX + CELL, this.duelY + CELL, 1, 5 * CELL, C.red); this.duelShine = box(scene, this.duelX + CELL, this.duelY + CELL, 1, CELL, '#ffffff', 0.55);
    this.duelMarks = [0.33, 0.66].map((f) => box(scene, this.duelX + CELL + Math.round((f * this.duelW) / CELL) * CELL, this.duelY + CELL, CELL, 5 * CELL, C.ink));
    this.duelBar = scene.add.container(0, 0, [this.duelBack, this.duelFill, this.duelShine, ...this.duelMarks]).setDepth(37).setVisible(false); this.duelName = words(scene, this.duelX, T + 22, '', { cell: 2, ox: 0, depth: 38 }).setVisible(false);
  }
  /** Land it: a size up and white for one beat of two frames, then itself, then nothing. `sizes`: the cell it settles at. */
  slam(o, cell, color, ms, slot, big = 2) {
    for (const t of this.timers[slot] || []) t.remove(); o.setFontSize(ROWS * (cell + big)).setColor('#ffffff').setAlpha(1);
    const later = (d, f) => this.s.time.delayedCall(d, () => { if (o.scene) f(); });
    this.timers[slot] = [later(50, () => o.setFontSize(ROWS * cell).setColor(color)), later(ms, () => o.setAlpha(0))];
  }
  floor() { return Math.max(this.duelBar.visible ? T + 72 : 0, this.signOn ? this.sign.y + 90 : 0); }
  /** A banner is there for as long as it can be seen: its timer stands still in a pause and stretches over dropped frames, the clock does not. */
  get said() { return this.banner.alpha > 0; }
  live() { return this.said ? this.bottom : 0; }
  say(text, own) {
    const [line, color] = call(text, own), b = this.banner, pause = this.s._pauseBtn, w = pause ? 2 * (pause.x - pause.r - 8 - MIDX) : SAFE, { cell, lines } = lay(line, w, [6, 4, 3], 4);
    b.setText(lines).setAlpha(1); this.bannerH = LINE(cell) * lines.length; this.place(true);
    // At its loudest it is still clear of the pause lid: a line with no room to be a size up drops onto its place from two cells above.
    const big = lines.length === 1 && width(lines[0]) * (cell + 2) <= w; this.slam(b, cell, color, HOLD.banner, 'banner', big ? 2 : 0);
    if (!big) { b.y -= 2 * CELL; this.timers.banner.push(this.s.time.delayedCall(50, () => { if (b.scene) this.place(); })); }
  }
  /** Everybody's lane: the banner at home or under a bar or the sign, then the count, then the medal. Who is already there is pushed down, never up. */
  place(fresh) {
    const h = this.bannerH || 0; this.banner.y = Math.round(Math.max(this.duelBar.visible ? LANE.duel : LANE.banner, this.floor() + LANE.gap + h / 2, T + 18 + h / 2, !fresh && this.live() ? this.banner.y : 0)); this.bottom = this.banner.y + h / 2; let under = Math.max(this.floor(), this.live());
    for (const [o, k] of [[this.combo, this.comboH], [this.medal, this.medalH]]) if (o?.alpha) { o.y = Math.round(Math.max(o.y, under + LANE.gap + k / 2)); under = o.y + k / 2; }
  }
  award(name, points, own) {
    const [line, color] = call(name, own), m = this.medal ||= words(this.s, MIDX, LANE.medal, ' ', { cell: 3, depth: 35, lead: 1 }), t = points ? `${line} ${points < 0 ? '-' : '+'}${comma(Math.abs(points))}` : line, { cell, lines } = lay(t, SAFE, [3, 2], 2), h = LINE(cell) * lines.length;
    m.setText(lines); this.medalH = h; this.slam(m, cell, points < 0 ? C.red : color, HOLD.medal, 'medal', 0); m.y = LANE.medal; this.place();
  }
  count(n) {
    const tier = n >= 10 ? 2 : n >= 5 ? 1 : 0, mile = n >= 10 && n % 10 === 0, cell = [3, 4, 6][tier], big = mile ? 4 : tier ? 2 : 1, c = this.combo;
    c.setText(`X${n}`); this.comboH = LINE(cell + big); this.slam(c, cell, mile ? '#ffffff' : [C.pale, C.gold, C.gold][tier], HOLD.combo[tier], 'combo', big); c.y = LANE.combo + (tier === 2 ? 26 : 0); this.place();
  }
  open(sector, down) {
    const t = down > 0 ? `SECTOR ${sector} IS EMPTY. ${down} DOWN.` : `SECTOR ${sector} IS EMPTY.`; if (t !== this.signText) { this.signText = t; this.signSub.setText(t); }
    if (this.signOn) return false; this.signOn = true; this.sign.setVisible(true).setAlpha(1); this.place(); return true;
  }
  /** All of it out of sight, or back: for a menu lying over a paused fight. */
  show(v) { for (const o of [this.banner, this.combo, this.medal]) o?.setVisible(v); this.sign.setVisible(v && this.signOn); }
  shut() { if (!this.signOn) return; this.signOn = false; this.sign.setVisible(false).setAlpha(0); }
  duel(name, tint) { this.duelAt = -1; this.duelFill.setTint(tint); this.duelName.setText(name).setTint(tint); this.duelName.hue = tint; this.duelName.fit(this.duelW, 3, 2); this.duelBar.setVisible(true); this.duelName.setVisible(true); this.place(); }
  duelHp(f) { const at = f > 0 ? Math.max(1, Math.round((f * this.duelW) / CELL)) : 0; if (at === this.duelAt) return; this.duelAt = at; for (const [o, h] of [[this.duelFill, 5 * CELL], [this.duelShine, CELL]]) o.setVisible(at > 0).setDisplaySize(Math.max(1, at) * CELL, h); }
  over() { this.duelBar.setVisible(false); this.duelName.setVisible(false); }
  /** Points off a kill: they climb a cell at a time and are gone. Fourteen of them, made once each, the oldest reused. */
  pop(x, y, text, hot) {
    const i = this.popAt++ % POPS, p = this.pops[i] ||= { o: words(this.s, 0, 0, ' ', { cell: 2, depth: 34 }) }; p.o.setText(text).setColor(hot ? C.gold : C.pale).setPosition(Math.round(x), Math.round(y)).setVisible(true); p.y = Math.round(y); p.age = 0; p.life = hot ? 760 : 560; p.on = true;
  }
  tick(dt) { for (const p of this.pops) if (p?.on) { p.age += dt; if (p.age >= p.life) { p.on = false; p.o.setVisible(false); } else p.o.y = p.y - Math.round(Math.sqrt(p.age / p.life) * 11) * CELL; } }
}
