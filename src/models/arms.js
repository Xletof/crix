// S1 — GUNS ON THE GRID. A gun is one sprite turned to any angle, and at 4 px a texel that breaks it into slanted, uneven
// blocks beside a body whose pixels stand upright. Here every angle is its own picture on the body's own grid: the gun is
// turned while still clean (Scale2x twice, sampled, a fresh outline: `turn`, the same way M1's falling guns are made).
//
// Only the DRAWN sprite changes: the swap goes in on the game's `prerender` and comes out on `postrender`, so the aim, the
// muzzle, the kick and everything placed on the gun still read the sprite the game keeps. Sixteen steps in each half
// circle; the left half is the right one mirrored. A step is held until the aim has clearly left it, so a gun that tracks
// the hero turns in clean ticks and does not flicker between two.
import Phaser from 'phaser';
import { turn, scale2x, stripOutline, outline } from '../systems/m1Pixels.js';
import { readFrame, sheet, KEYLINE } from '../systems/m1Paint.js';
import { sheets as MARKS, TRAIT, WEAR } from './marks.js';

const S = 4, STEP = Math.PI / 16, HOLD = 0.62;                       // canvas px a texel; one step; how far (in steps) the aim must go
const made = new Map();                                              // texture key + pivot -> { key }
export const armStats = { sheets: 0, ms: 0, drawn: 0 };
/** Gun sprite -> how it was last drawn: { x, y, rot, left }, and the picture it was turned from. The fire (src/shots/) leaves from there. */
export const drawnArm = new WeakMap();

function sheetFor(scene, w) {
  const src = w.texture.key, id = `s1-arm-${src}-${Math.round(w.displayOriginX)}-${Math.round(w.displayOriginY)}`;
  if (made.get(src) === id && scene.textures.exists(id)) return id;
  if (!scene.textures.exists(id)) {
    const t0 = performance.now(), g = readFrame(scene, src, w.frame.name, S), cx = w.displayOriginX / S, cy = w.displayOriginY / S;
    let r = 0; for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.c[y * g.w + x]) r = Math.max(r, Math.hypot(x + 0.5 - cx, y + 0.5 - cy));
    const F = Math.ceil(r + 2) * 2, up = scale2x(scale2x(stripOutline(g, KEYLINE))), frames = [];
    for (let i = -8; i <= 8; i++) frames.push(i ? turn(g, i * 11.25, cx, cy, F, F, F / 2, F / 2, KEYLINE, up) : flat(g, F, cx, cy));
    sheet(scene, id, frames, S, 6);
    armStats.sheets++; armStats.ms += performance.now() - t0;
  }
  made.set(src, id);
  return id;
}
// unturned, it is the picture itself, with an outline if it was painted without one
function flat(g, F, cx, cy) { const o = { w: F, h: F, c: new Array(F * F).fill(0) }, X = Math.round(F / 2 - cx), Y = Math.round(F / 2 - cy); for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const v = g.c[y * g.w + x]; if (v && Y + y >= 0 && Y + y < F && X + x >= 0 && X + x < F) o.c[(Y + y) * F + X + x] = v; } return outline(o, KEYLINE); }

// A NEMESIS wears its leading trait as a flat multiply over the whole body, which leaves one colour of the four it is painted
// in. Drawn, the tint goes halfway back to white: the trait still colours the body and the armour, cloth and lamps stay apart.
const soft = new Map();
const half = (t) => { let v = soft.get(t); if (v === undefined) soft.set(t, (v = [16, 8, 0].reduce((a, b) => a | Math.round((((t >> b) & 255) + 255) / 2) << b, 0))); return v; };

// Its trait marks: the crest behind the head, the piece on the near shoulder, on the body's own grid and moving with it.
const word = (c) => { if (!c) return 0; const n = parseInt(c.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
function marks(scene, e, put) {
  const f = +e.frame.name, view = f < 24 ? ['front', 'back', 'side'][f >> 3] : ['front', 'back', 'side'][Math.floor((f - 24) / 3)], k = e.scaleX, way = e.flipX ? -1 : 1, at = WEAR[e.texture.key]?.[view];
  if (!at) return;
  e.regaliaSprites.forEach((m, i) => {
    const t = TRAIT.indexOf(m.texture.key.slice(4)), kind = i ? 'piece' : 'crest', key = `s1-${kind}`;
    if (t < 0 || !m.active || !m.visible) return;
    if (!scene.textures.exists(key)) sheet(scene, key, MARKS[key]().map((g) => ({ w: g.w, h: g.h, c: g.c.map(word) })), S, 6);
    const tex = scene.textures.get(key), fr = tex.get(t), x = at[i ? 2 : 0], y = at[i ? 3 : 1];
    // from the middle of the body's frame, in its own texels; a crest stands on its row, a piece is centred on it
    put(m, { texture: tex, frame: fr, x: e.x + x * way * S * k, y: e.y + (y - e.height / S / 2) * S * k, _scaleX: k, _scaleY: k, flipX: way < 0, tintTopLeft: 0xffffff, tintTopRight: 0xffffff, tintBottomLeft: 0xffffff, tintBottomRight: 0xffffff,
      _displayOriginX: fr.width / 2, _displayOriginY: i ? fr.height / 2 : fr.height });
  });
}

export function armArms(scene) {
  const held = new WeakMap(), out = [];
  const put = (o, ks) => { const was = {}; for (const k of Object.keys(ks)) { was[k] = o[k]; o[k] = ks[k]; } out.push([o, was]); };
  const swap = () => {
    armStats.drawn = 0;
    for (const e of scene.enemies?.getChildren() || []) {
      const w = e.weaponSprite, t = e._nemesis && e.alive && !e.tintFill && e.tintTopLeft;
      if (t && t !== 0xffffff) { const v = half(t); put(e, { tintTopLeft: v, tintTopRight: v, tintBottomLeft: v, tintBottomRight: v }); }
      if (e._nemesis && e.alive && e.regaliaSprites?.length) marks(scene, e, put);
      if (!e.alive || !w?.active || !w.visible || !w.alpha || w.isCropped || w.scaleX !== w.scaleY || !(w.scaleX > 0.5) || w.texture.key === '__MISSING' || w.texture.key.startsWith('s1-arm-')) continue;
      const id = sheetFor(scene, w), a = Phaser.Math.Angle.Wrap(w.rotation);
      let k = held.get(w);
      if (k === undefined || Math.abs(Phaser.Math.Angle.Wrap(a - k * STEP)) > STEP * HOLD) { k = Math.round(a / STEP); held.set(w, k); }
      // the half it points to: right as painted, left mirrored. Straight up and down belong to the side it came from (flipY)
      const n = ((k + 16) % 32 + 32) % 32 - 16, left = n > 8 || n < -8 || (Math.abs(n) === 8 && w.flipY), i = left ? (n > 0 ? 16 - n : -16 - n) : n, tex = scene.textures.get(id), fr = tex.get(i + 8);
      // whole texels away from the body it belongs to, so both stand on one grid
      const x = e.x + Math.round((w.x - e.x) / S) * S, y = e.y + Math.round((w.y - e.y) / S) * S, rot = n * STEP;
      for (const g of e._attachments || []) if (g?.type === 'Graphics' && g.visible && g.rotation === w.rotation && g.x === w.x && g.y === w.y) put(g, { x, y, _rotation: rot });
      drawnArm.set(w, { x, y, rot, left, src: w.frame, ox: w.displayOriginX, oy: w.displayOriginY, k: w.scaleX });
      put(w, { x, y, texture: tex, frame: fr, _rotation: 0, flipX: left, flipY: false, _displayOriginX: fr.width / 2, _displayOriginY: fr.height / 2 });
      armStats.drawn++;
    }
  };
  const back = () => { for (let i = out.length - 1; i >= 0; i--) Object.assign(out[i][0], out[i][1]); out.length = 0; };
  const ev = scene.game.events;
  ev.on('prerender', swap); ev.on('postrender', back);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { ev.off('prerender', swap); ev.off('postrender', back); back(); });
}
