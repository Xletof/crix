// THE INTERFACE KIT, Phaser's side of it: lettering, lids to press, lamps, big painted numbers. Every screen is built from these and
// from nothing else (docs/engineering/ui.md). Sizes are cells; one cell is 4 px of the 720 x 1280 picture, the fighters' own pixel.
import Phaser from 'phaser';
import { VIEW } from '../config.js';
import { SFX } from '../systems/FX.js';
import { build } from './sheet.js';
import { Pix, C, TONES, face, foot, well, card, hash, noise } from './pix.js';
import { GLYPHS, ROWS } from './glyphs.js';
export { C, TONES, Pix };

export const CELL = 4, SHEET = 'crix-ui';
export const hex = (c) => (typeof c === 'number' ? c : parseInt(c.slice(1), 16));
const FONT = { ink: 'crix-ink', flat: 'crix-flat' };

/** A painted picture as a texture of its own, one texel per cell. */
export function texture(scene, key, pix) {
  const tx = scene.textures; if (tx.exists(key)) return key;
  const c = document.createElement('canvas'); c.width = pix.w; c.height = pix.h; const g = c.getContext('2d'); g.putImageData(new ImageData(pix.d, pix.w, pix.h), 0, 0);
  tx.addCanvas(key, c); return key;
}
/** The sheet and its two alphabets, once per page. */
export function ensure(scene) {
  if (scene.textures.exists(SHEET)) return;
  const s = build(); texture(scene, SHEET, s); const t = scene.textures.get(SHEET);
  for (const [k, [x, y, w, h]] of Object.entries(s.frames)) t.add(k, 0, x, y, w, h);
  for (const [k, f] of Object.entries(s.fonts)) {
    const chars = {}; for (const [code, g] of Object.entries(f.chars)) chars[code] = { x: g.x, y: g.y, width: g.w, height: g.h, centerX: g.w >> 1, centerY: g.h >> 1, xOffset: 0, yOffset: 0, xAdvance: g.adv, data: {}, kerning: {}, u0: g.x / s.w, v0: g.y / s.h, u1: (g.x + g.w) / s.w, v1: (g.y + g.h) / s.h };
    scene.cache.bitmapFont.add(FONT[k], { data: { retroFont: true, font: FONT[k], size: ROWS, lineHeight: f.h, chars }, texture: SHEET, frame: null });
  }
}

// ── WORDS ── capitals, because the alphabet has no others; what it cannot say is swapped for the nearest thing it can
const SWAP = { '\u2019': "'", '\u2018': "'", '\u201c': '"', '\u201d': '"', '\u2013': '-', '\u2026': '...', '\u00b7': '-', '\u203a': '>', '\u2039': '<', '\u25b8': '>', '\t': ' ' };
export const say = (s) => { const u = String(s ?? '').toUpperCase(); let o = ''; for (const ch of u) o += ch === '\n' || GLYPHS[ch] ? ch : SWAP[ch] ?? (/[\u0300-\u036f]/.test(ch) ? '' : GLYPHS[ch.normalize('NFD')[0]] ? ch.normalize('NFD')[0] : ' '); return o; };
/** Width of one line in cells, ink included. */
export const width = (s, ink = true) => { let w = 0; for (const ch of s) w += (GLYPHS[ch]?.[0] ?? 3) + 2; return Math.max(0, w - (ink ? 0 : 2)); };
/** Break a text at its spaces so that no line is wider than `w` px at this cell. */
export function wrap(str, w, cell) { const out = []; for (const para of say(str).split('\n')) { let cur = ''; for (const q of para.split(' ')) { const t = cur ? `${cur} ${q}` : q; if (cur && width(t) * cell > w) { out.push(cur); cur = q; } else cur = t; } out.push(cur); } return out; }
/** The shortest set of lines, evenly filled: a caption never leaves one word alone on the last line. */
export function balance(str, w, cell) { const n = wrap(str, w, cell).length; if (n < 2) return wrap(str, w, cell); let best = wrap(str, w, cell); for (let k = w; k > w * 0.45; k -= 4 * cell) { const l = wrap(str, k, cell); if (l.length > n) break; best = l; } return best; }

export class Words extends Phaser.GameObjects.BitmapText {
  constructor(scene, x, y, str, o = {}) { super(scene, x, y, FONT[o.font || 'ink'], Array.isArray(str) ? str.map(say).join('\n') : say(str), ROWS * (o.cell || 2), o.align ?? 1); this.setOrigin(o.ox ?? 0.5, o.oy ?? 0.5); this.setColor(o.color || C.pale); this.setLineSpacing(o.lead ?? (o.font === 'flat' ? 5 : 3));      /* cells between two lines */ if (o.depth !== undefined) this.setDepth(o.depth); scene.add.existing(this); }
  get cell() { return this.fontSize / ROWS; }
  setText(v) { const t = Array.isArray(v) ? v.map(say).join('\n') : say(v); return t === this.text ? this : super.setText(t); }
  setColor(c) { const v = hex(c || C.pale); if (v !== this.hue) { this.hue = v; this.setTint(v); } return this; }
  /** As a Text would: some of those who relabel a thing in the world still call it. */
  setAlign(a) { return super.setAlign?.(a) ?? ((this._align = a === 'center' ? 1 : a === 'right' ? 2 : 0), this); }
  /** Largest whole cell (max..min) at which every line fits `w` px. */
  fit(w, max = 4, min = 2) { const m = Math.max(...this.text.split('\n').map((l) => width(l))); let k = max; while (k > min && m * k > w) k--; return this.fontSize === k * ROWS ? this : this.setFontSize(k * ROWS); }
}
export const words = (scene, x, y, str, o) => new Words(scene, x, y, str, o);
export const pic = (scene, x, y, frame, o = {}) => { const im = scene.add.image(x, y, SHEET, frame).setScale(o.scale ?? CELL); if (o.depth !== undefined) im.setDepth(o.depth); if (o.tint !== undefined) im.setTint(hex(o.tint)); return im; };
export const box = (scene, x, y, w, h, c, a = 1, depth) => { const im = scene.add.image(x, y, SHEET, 'dot').setOrigin(0).setDisplaySize(w, h).setTint(hex(c)).setAlpha(a); if (depth !== undefined) im.setDepth(depth); return im; };
/** The picture behind a card goes dark; it does not fade. */
export const dim = (scene, a = 0.72) => box(scene, 0, 0, VIEW.width, VIEW.height, C.ink, a, 0).setInteractive();

/** Light on the deck: a pool in four whole steps, white, to be tinted. w, h in cells. */
export function pool(scene, x, y, w, h, c, a = 0.5, depth) {
  const key = `pool-${w}x${h}`; if (!scene.textures.exists(key)) { const p = new Pix(w, h); for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const r = Math.hypot((u - w / 2 + 0.5) / (w / 2), (v - h / 2 + 0.5) / (h / 2)), k = Math.floor((1 - r) * 5 + (((u + v) & 1) ? 0.18 : -0.18)); if (k > 0) p.set(u, v, '#ffffff', 1, Math.min(4, k) * 52); } texture(scene, key, p); }
  const im = scene.add.image(x, y, key).setScale(CELL).setTint(hex(c)).setAlpha(a); if (depth !== undefined) im.setDepth(depth); return im;
}

// ── LIDS ── a button is a lid on the deck. The thumb pushes it down in the same frame; what it does happens when the thumb lets go of it.
const DEPTH = 5;   // cells of front under a lid
export class Lid {
  /** x, y: the middle of the lid, px. w, h px. tone: pale (the one thing to do here) | steel | dark. */
  constructor(scene, o) {
    ensure(scene); this.scene = scene; this.o = o; const w = Math.round(o.w / CELL), h = Math.round(o.h / CELL), tone = o.tone || 'steel', seed = o.seed ?? w * 7 + h, d = o.deep ?? DEPTH; this.d = d; this.tone = tone;
    const f = texture(scene, `lid-${w}x${h}-${tone}-${seed}`, face(w, h, tone, seed)), b = texture(scene, `foot-${w}x${h}x${d}-${tone}`, foot(w, h, d, tone)), X = Math.round(o.x - w * CELL / 2), Y = Math.round(o.y - h * CELL / 2);
    this.x = o.x; this.y = o.y; this.w = w * CELL; this.h = h * CELL; this.down = false; this.objs = []; const D = o.depth ?? 2;
    this.foot = scene.add.image(X, Y, b).setOrigin(0).setScale(CELL).setDepth(D); this.face = scene.add.image(X, Y, f).setOrigin(0).setScale(CELL).setDepth(D + 0.1); this.objs.push(this.foot, this.face); this.top = [];
    if (o.label !== undefined) { this.label = this.on(words(scene, o.lx ?? (o.x + (o.icon ? 26 : 0)), o.y + (o.ly || 0), o.label, { font: tone === 'pale' ? 'flat' : 'ink', color: o.color || TONES[tone].text, ox: o.lox ?? 0.5 })); this.label.fit(o.fit ?? this.w - 40 - (o.icon ? 60 : 0), o.cell || 3); }
    if (o.icon) this.icon = this.on(pic(scene, o.ix ?? (X + 44), o.y, o.icon, { scale: o.is || CELL }));
    if (o.lamp !== undefined) { this.lampOn = null; this.lamp = this.on(pic(scene, X + this.w - 34, o.y, 'lamp-off')); this.setLamp(o.lamp); }
    if (o.onPress) this.arm(o.onPress);
    if (!scene.lids) { scene.lids = new Set(); scene.events.once('shutdown', () => { scene.lids = null; }); } scene.lids.add(this);
  }
  /** Anything that lies on the lid and goes down with it. */
  on(obj) { obj.setDepth((this.o.depth ?? 2) + 0.2); obj.__y = obj.y; this.top.push(obj); this.objs.push(obj); return obj; }
  arm(fn) {
    const z = this.zone = this.scene.add.zone(this.x, this.y + this.d * 2, Math.max(this.w, this.o.reach ?? 88), Math.max(this.h + this.d * CELL, this.o.reach ?? 88)).setInteractive({ useHandCursor: true }).setDepth((this.o.depth ?? 2) + 0.3); this.objs.push(z);
    z.on('pointerdown', () => { if (!this.dead) { this.push(true); if (this.o.sound !== false) SFX.uiClick?.(); } }); z.on('pointerout', () => this.push(false));
    z.on('pointerup', () => { if (this.dead || !this.down) return; if (!this.o.stay) this.push(false); fn(this); });
  }
  push(v) { if (v === this.down) return this; this.down = v; const dy = v ? (this.d - 2) * CELL : 0; this.face.y = Math.round(this.y - this.h / 2) + dy; for (const t of this.top) t.y = t.__y + dy; return this; }
  setLabel(t) { this.label?.setText(t); this.label?.fit(this.o.fit ?? this.w - 40 - (this.o.icon ? 60 : 0), this.o.cell || 3); return this; }
  setLamp(on, c = C.sky) { if (!this.lamp) return this; this.lampOn = !!on; this.lamp.setFrame(on ? 'lamp-on' : 'lamp-off').setTint(on ? hex(c) : 0xffffff); return this; }
  setVisible(v) { for (const o of this.objs) o.setVisible(v); return this; }
  setDepth(d) { this.foot.setDepth(d); this.face.setDepth(d + 0.1); for (const t of this.top) t.setDepth(d + 0.2); this.zone?.setDepth(d + 0.3); return this; }
  destroy() { this.scene.lids?.delete(this); for (const o of this.objs) o.destroy(); this.objs = []; }
}

// ── PLATES AND CARDS ──
export const plate = (scene, x, y, w, h, o = {}) => { const W = Math.round(w / CELL), H = Math.round(h / CELL); return scene.add.image(Math.round(x), Math.round(y), texture(scene, `well-${W}x${H}-${o.alpha ?? 255}`, well(W, H, W + H, o))).setOrigin(0).setScale(CELL).setDepth(o.depth ?? 1); };
export const paper = (scene, x, y, w, h, o = {}) => { const W = Math.round(w / CELL), H = Math.round(h / CELL); return scene.add.image(Math.round(x), Math.round(y), texture(scene, `card-${W}x${H}`, card(W, H))).setOrigin(0).setScale(CELL).setDepth(o.depth ?? 1); };

// ── LAMPS IN A ROW ── a level the thumb can drag along. Whole lamps only, so what you hear is what is lit.
export class Row {
  constructor(scene, o) {
    ensure(scene); this.o = o; this.n = o.n || 10; const p = this.p = o.pitch || 34; this.x = o.x; this.y = o.y; this.cells = [];
    for (let i = 0; i < this.n; i++) this.cells.push(pic(scene, o.x + i * p + p / 2, o.y, 'cell-off', { scale: o.scale || 6, depth: o.depth ?? 3 }));
    this.zone = scene.add.zone(o.x + this.n * p / 2, o.y, this.n * p + 60, 88).setInteractive({ useHandCursor: true }).setDepth(o.depth ?? 3); this.drag = false;
    const at = (q) => { const v = Phaser.Math.Clamp(Math.ceil((q.x - o.x) / p), 0, this.n); if (v !== this.v) { this.set(v / this.n); o.onChange?.(v / this.n); } };
    this.zone.on('pointerdown', (q) => { if (o.veto?.(q)) return; this.drag = true; at(q); }); this.move = (q) => { if (this.drag) at(q); }; this.up = () => { if (this.drag) { this.drag = false; o.onRelease?.(this.v / this.n); } };
    scene.input.on('pointermove', this.move); scene.input.on('pointerup', this.up); scene.input.on('pointerupoutside', this.up);
    scene.events.once('shutdown', () => { scene.input.off('pointermove', this.move); scene.input.off('pointerup', this.up); scene.input.off('pointerupoutside', this.up); });
    this.set(o.value ?? 1);
  }
  set(f) { this.v = Math.round(f * this.n); this.cells.forEach((c, i) => c.setFrame(i < this.v ? 'cell-on' : 'cell-off').setTint(i < this.v ? hex(this.o.color || C.sky) : 0xffffff)); return this; }
}

// ── BIG NUMBERS ── painted on the deck, worn by whoever walked over them. `k` cells of deck per cell of the letter.
export function painted(str, k, o = {}) {
  const t = say(str), w = width(t, false) * k, h = ROWS * k, sh = o.shadow ?? Math.max(2, Math.round(k * 0.45)), p = new Pix(w + sh, h + sh), col = o.color || '#dfe6f1', s = o.seed || 5, on = new Uint8Array(w * h); let X = 0;
  for (const ch of t) { const [gw, ...r] = GLYPHS[ch] || GLYPHS[' ']; for (let y = 0; y < h; y++) for (let x = 0; x < gw * k; x++) if ((r[(y / k) | 0] >> (gw - 1 - ((x / k) | 0))) & 1) on[y * w + X + x] = 1; X += (gw + 2) * k; }
  if (sh) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x]) for (let q = 1; q <= sh; q++) p.set(x + q, y + q, C.ink, 1, 170);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!on[y * w + x]) continue; const q = hash(x >> 1, y >> 1, s), n = noise(x * 0.09, y * 0.09, s); if (q * 0.5 + (1 - n) * 0.5 < 0.135 || hash(x, y, s + 2) > 0.994) { if (hash(x, y, s + 3) > 0.35) { p.set(x, y, '#4a5468'); continue; } } p.set(x, y, col, n > 0.62 ? 0.94 : 1); }
  return p;
}
/** x, y: the middle of the number, px. */
export function number(scene, x, y, str, k, o = {}) { const key = `num-${say(str)}-${k}-${o.color || ''}`, im = scene.add.image(Math.round(x), Math.round(y), texture(scene, key, painted(str, k, o))).setScale(CELL).setDepth(o.depth ?? 1); return im; }
export const comma = (n) => Math.round(n || 0).toLocaleString('en-US');
