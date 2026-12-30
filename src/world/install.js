// THE LIVING ARENAS IN THE GAME (`…&world=w1`). Installed once by PreloadScene; without the flag nothing here runs.
//
// `GameScene.js` is frozen and not edited. This layer wraps a few of that scene's methods on the instance: it hands `loadRoom`
// a finished floor (the scene paints only when the texture is missing), then stands its own pictures where the shipped ones
// were and hides those. Bodies, cover, navigation, line of sight, gates, spawns and the fight's own random numbers stay the
// scene's: with `w1` a seeded fight is the same fight (tests/smoke-world.mjs).
//
// WHAT IT DRAWS, by depth: far pictures (-30) · the lit room (-10) · changing lights (-8, and just over each object) ·
// objects at the row they stand on · everything the game already draws.
import Phaser from 'phaser';
import { getWorld, isShotsF1 } from '../systems/debug.js';
import { ROOMS } from '../data/rooms.js';
import { buildRoom, hasRoom } from './build.js';
import { Live } from './live.js';
import { LAYOUTS } from './layouts.js';
import { Pits, guide } from './levels.js';

const EV = Phaser.Scenes.Events, T = 4;
// how many numbers the shipped floor painter takes from Math.random, per room: taken here too, so the fight that follows is the same
const DRAWS = { hangar: 310, corridor: 226, detention: 162, vader: 114 };
export const worldStats = { baked: {}, sync: 0, errors: [] };
const built = new Map(); let worker = null, variant = null, arrive = null;

function startWorker() {
  try { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); } catch (e) { worldStats.errors.push(String(e)); return; }
  worker.onmessage = ({ data }) => { if (data.error) { worldStats.errors.push(data.error); fell(); return; } if (built.has(data.id)) return; built.set(data.id, data.room); worldStats.baked[data.id] = 'worker'; arrive?.(data.id); };
  worker.onerror = (e) => { worldStats.errors.push(e?.message || 'worker'); fell(); };
  const fell = () => { worker = null; for (const id of ['hangar', 'corridor', 'detention', 'vader']) arrive?.(id); };   // no painter off the thread: the page paints
  for (const id of ['hangar', 'corridor', 'detention', 'vader']) if (hasRoom(variant, id)) worker.postMessage({ variant, id });
}
function roomOf(id) {
  let r = built.get(id); if (r || worker) return r;   // still being painted: the room is entered bare and dressed when it arrives (`arrive`)
  r = buildRoom(variant, id); built.set(id, r); worldStats.sync++; worldStats.baked[id] ||= 'page'; return r;
}

export function armWorld(preload) {
  variant = getWorld(); if (!variant) return;
  const gs = preload.scene.get('Game'); if (!gs || gs.__worldArmed) return; gs.__worldArmed = true;
  startWorker();
  let view = null, pits = null, sealed = true, first = true; const E = gs.sys.events, wrap = (name, fn) => { const was = gs[name]; gs[name] = function (...a) { return fn.call(this, was, a); }; };
  const leave = () => { view?.end(); pits?.end(); view = pits = null; sealed = true; };
  E.on(EV.START, () => { view = pits = null; first = true; }); E.on(EV.SHUTDOWN, leave);
  // blasts light the deck: the scene's FX is made anew with each game
  const lit = (fx) => { if (!fx || fx.__lit) return; fx.__lit = true; const was = fx.explosion; fx.explosion = function (x, y, k = 1.5) { if (!fx.__hush?.(k)) view?.flash('blast', x, y + 16, 260, Math.min(1, 0.4 + k * 0.3)); return was.apply(this, arguments); }; };
  E.on(EV.POST_UPDATE, (t, d) => { d = Math.min(d, 60); pits?.tick(d); view?.tick(d); });
  wrap('_clearRoomEntities', function (was, a) { leave(); return was.apply(this, a); });
  wrap('loadRoom', function (was, [spec]) {
    // `&room=vader`: a run starts in that arena, so each one is a link on the phone
    if (first) { first = false; spec = ROOMS.find((r) => r.id === new URLSearchParams(location.search).get('room')) || spec; }
    if (!hasRoom(variant, spec.id)) return was.call(this, spec);
    if (variant === 'w2') spec = { ...spec, ...LAYOUTS[spec.id] };
    const key = `backdrop-${spec.id}`;
    // the scene clears the last room first; only then may the new floor's key exist
    const clear = this._clearRoomEntities; this._clearRoomEntities = function (...a) { const r = clear.apply(this, a); if (!this.textures.exists(key)) { const c = this.textures.createCanvas(key, 4, 4), g = c.getContext(); g.fillStyle = '#23262f'; g.fillRect(0, 0, 4, 4); c.refresh(); for (let i = 0; i < DRAWS[spec.id]; i++) Math.random(); } return r; };
    let r; try { r = was.call(this, spec); } finally { this._clearRoomEntities = clear; }
    lit(this.fx); if (spec.pits) pits = new Pits(this, spec.pits); dress(spec);
    return r;
  });
  if (variant === 'w2') wrap('spawnEnemyAt', function (was, a) { const r = was.apply(this, a); for (const e of this.enemies.getChildren()) guide(e, () => pits); return r; });
  const dress = (spec) => { const data = roomOf(spec.id); if (data && !view) view = new View(gs, spec, data, pits, sealed); };
  arrive = (id) => { if (gs.sys.isActive() && !view && gs.roomSpec?.id === id) dress(gs.roomSpec); };
  // the coloured film over the whole screen that marks the sector: these rooms carry their own light
  wrap('_applySectorTint', function (was, a) { const r = was.apply(this, a); this._sectorTint?.setVisible?.(false); return r; });
  wrap('drawDoor', function (was, a) { const r = was.apply(this, a); sealed = !!a[1]; view?.door(sealed); return r; });
  // a gate opens as its telegraph starts: the first thing `spawnAtGate` animates stands where the enemy will
  wrap('spawnAtGate', function (was, a) {
    const tw = this.tweens, add = tw.add; let at = null;
    tw.add = function (c) { if (!at && Number.isFinite(c?.targets?.x)) at = [c.targets.x, c.targets.y]; return add.apply(this, arguments); };
    try { return was.apply(this, a); } finally { delete tw.add; if (tw.add !== add) tw.add = add; if (at) view?.openGate(at[0], at[1]); }
  });
  globalThis.__crixWorld = { stats: worldStats, view: () => view, pits: () => pits, built, arrive: (id, room) => { built.set(id, room); arrive(id); } };
}

class View {
  constructor(scene, spec, data, pits, sealed) {
    this.scene = scene; this.spec = spec; this.data = data; this.pits = pits; this.objs = []; this.keys = []; this.gates = []; this.dark = []; this.power = 0; this.t = 0; this.ears = [];
    const tx = scene.textures, gl = scene.game.renderer?.type === Phaser.WEBGL;
    const tex = (name, p) => { const key = `world-${data.id}-${name}`; if (tx.exists(key)) tx.remove(key); if (gl) tx.addUint8Array(key, p.px, p.w, p.h); else { const c = tx.createCanvas(key, p.w, p.h); c.getContext().putImageData(new ImageData(new Uint8ClampedArray(p.px), p.w, p.h), 0, 0); c.refresh(); } tx.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST); this.keys.push(key); return key; };
    this.sheet = tex('sheet', data.sheet); const sheet = tx.get(this.sheet); this.nf = 0;
    this.frame = (p) => { if (!p.f) p.f = `f${p.fx}-${p.fy}`; if (!sheet.has(p.f)) sheet.add(p.f, 0, p.fx, p.fy, p.w, p.h); return p.f; };
    // ── the room
    this.base = this.place(tex('base', data.base), null, data.base.x, data.base.y, -10, 'floor');
    this.dark.push(this.place(tex('dark', data.dark), null, data.dark.x, data.dark.y, -9.5).setAlpha(0));
    for (const o of scene.roomLayer.getChildren()) if (o.texture?.key === `backdrop-${data.id}`) o.setVisible(false);
    // ── objects: the shipped cover and props keep their bodies and lose their pictures
    const mine = new Set(this.objs); for (const o of scene.roomLayer.getChildren()) if (!mine.has(o) && (o._loClass === 'prop' || o._loClass === 'console') && !scene.terminals.some((t) => t.sprite === o)) o.setVisible(false);
    this.solids = data.props.map((p) => { const im = this.place(this.sheet, p, p.x, p.y, p.row * T, 'prop'), dark = this.place(this.sheet, p.dark, p.dark.x, p.dark.y, p.row * T + 0.3).setAlpha(0).setVisible(false); this.dark.push(dark); return { p, im, dark, z: p.row * T, x0: p.x * T, y0: p.y * T, x1: (p.x + p.w) * T, y1: (p.y + p.h) * T, k: 1, want: 1 }; });
    // ── doors and lights
    for (const g of data.gates) { const pics = g.frames.map((f) => this.place(this.sheet, f, f.x, f.y, -9, 'wall')); this.gates.push({ ...g, pics, open: 0, want: 0, hold: 0, light: this.lights(g.light) }); }
    // ── the far pictures
    const cam = scene.cameras.main, b = cam.getBounds(), sy = b.bottom - cam.height, sx = b.x;
    data.far.forEach((f, i) => { const im = this.place(tex(`far${i}`, f), null, 0, 0, -30 + i); im.setScrollFactor(f.sf); 
      if (f.full) im.setPosition(sx * f.sf - 24, b.y * f.sf - 24); else if (f.north) im.setPosition(sx * f.sf - 24, b.y * f.sf - 20); else im.setPosition(sx * f.sf - (f.mx || 0) * T, spec.bounds.h - sy + sy * f.sf - (f.my || 0) * T); });
    // ── a mirror floor: objects once, whoever is in the room every frame
    if (data.mirror) for (const p of data.props) if (p.mirror) { const m = this.place(this.sheet, p, p.x, 2 * p.row - (p.y + p.h), -8.6, 'prop').setFlipY(true).setAlpha(data.mirror); this.scene.roomLayer.remove(m); }
    if (data.mirror) { const f = () => this.reflect(); scene.game.events.on('prerender', f); this.unhook = () => scene.game.events.off('prerender', f); }
    this.ghosts = []; this.flashes = []; this.terms = data.terminals.map((q) => this.lights(q));
    // ── LIGHTS OUT drives this room's emergency picture
    scene.envLight?.destroy(); scene.envLight = { setPower: (v) => this.setPower(v), destroy() {}, power: 0 };
    this.live = new Live(this);
    if (!isShotsF1()) this.hear('player-fire', (a) => { const p = scene.player; this.flash('shot', p.x + Math.cos(a) * 46, p.y + Math.sin(a) * 46 + 22, 90); });
    this.door(sealed); this.openGateById('in', 900);
  }
  hear(name, fn) { this.scene.events.on(name, fn); this.ears.push([name, fn]); }
  place(key, p, x, y, depth, lo) { const im = this.scene.add.image(x * T, y * T, key, p ? this.frame(p) : undefined).setOrigin(0, 0).setScale(T).setDepth(depth); if (lo) { im._loClass = lo; this.scene.roomLayer.add(im); } this.objs.push(im); return im; }
  lights(parts) { return (parts || []).map((p) => this.place(this.sheet, p, p.x, p.y, p.depth).setBlendMode(Phaser.BlendModes.ADD).setVisible(false)); }
  setPower(v) { this.power = v; for (const d of this.dark) d.setAlpha(v).setVisible(v > 0.004); for (const p of this.solids) p.dark.setAlpha(v * p.k); }
  door(sealed) { const s = this.scene; s.doorGfx?.setVisible(false); s._doorLabel?.setVisible(!sealed); const g = this.gates.find((q) => q.exit); if (g) { g.want = sealed ? 0 : 1; g.hold = sealed ? 0 : 1e9; } }
  openGate(x, y) { let best = null, bd = 190; for (const g of this.gates) { if (g.exit || g.id === 'in') continue; const d = Math.hypot(g.x * T - x, g.y * T - y); if (d < bd) { bd = d; best = g; } } if (best) { best.want = 1; best.hold = 1700; } }
  openGateById(id, ms) { const g = this.gates.find((q) => q.id === id); if (g) { g.open = g.want = 1; g.hold = ms; } }
  tick(dt) {
    this.t += dt;
    for (const g of this.gates) {
      if (g.want && g.hold < 1e8 && (g.hold -= dt) <= 0) g.want = 0;
      const was = g.open; g.open += Math.max(-dt / 420, Math.min(dt / 190, g.want - g.open));
      if (was !== g.open || g.shown === undefined) { const k = g.open < 0.08 ? 0 : g.open < 0.5 ? 1 : g.open < 0.92 ? 2 : 3; if (k !== g.shown) { g.shown = k; g.pics.forEach((p, i) => p.setVisible(i === k)); } const a = Math.round(g.open * 6) / 6; for (const l of g.light) l.setVisible(a > 0).setAlpha(a); }
    }
    this.terms.forEach((q, i) => { const m = this.scene.terminals[i], k = !m ? 0 : m.hacked ? 0.25 : Math.round((0.72 + 0.28 * Math.sin(this.t / 420 + i)) * 8) / 8; for (const l of q) l.setVisible(k > 0).setAlpha(k); });
    this.live.tick(dt); this.stand(); this.fade(dt);
    for (const p of this.solids) if (p.k !== p.want) { p.k += Math.max(-dt / 170, Math.min(dt / 260, p.want - p.k)); if (Math.abs(p.k - p.want) < 0.004) p.k = p.want; p.im.setAlpha(p.k); p.dark.setAlpha(this.power * p.k); }
  }
  // everyone in the room stands on the floor: a shadow under the boots, thrown the way the room's main light throws them all, and
  // on a mirror the reflection (placed here, given its picture by `reflect` once every layer has posed the body)
  stand() {
    const s = this.scene, m = this.data.mirror, who = [s.player, ...s.enemies.getChildren(), s.boss].filter((a) => a?.active && a.visible && a.frame); let i = 0;
    for (const a of who) {
      const q = this.ghosts[i] ||= { sh: this.place(this.sheet, this.data.marks.cast, 0, 0, -8.4), g: m ? this.fresh() : null }, big = a === s.boss, w = big ? 1.75 : Math.max(0.75, Math.min(1.35, a.displayHeight / 100)); i++;
      const feet = a.y + Math.min(60, a.displayHeight * (1 - a.originY)) * (big ? 0.92 : 0.84), over = this.pits?.inside(a.x, feet, -4), c = this.data.marks.cast;
      q.sh.setPosition(Math.round((a.x - c.ox * T * w) / T) * T, Math.round((feet - c.oy * T * w) / T) * T).setScale(T * w).setAlpha(a.alpha * (1 - 0.6 * this.power)).setVisible(!over);
      if (q.g) { q.a = a; q.feet = feet; q.g.setVisible(!over && !this.pits?.inside(a.x, feet + 12)); }
    }
    for (; i < this.ghosts.length; i++) { const q = this.ghosts[i]; q.sh.setVisible(false); q.g?.setVisible(false); q.a = null; }
    this.clear(who);
  }
  // just before the picture is drawn: a reflection wears exactly the frame its body wears
  reflect() {
    for (const { g, a, feet } of this.ghosts) { if (!g?.visible || !a?.frame) continue; if (g.texture !== a.texture || g.frame !== a.frame) g.setTexture(a.texture.key, a.frame.name); g.setOrigin(a.originX, 1 - a.originY).setPosition(a.x, 2 * feet - a.y).setScale(a.scaleX, a.scaleY).setRotation(-a.rotation).setFlip(a.flipX, !a.flipY).setAlpha(this.data.mirror * a.alpha); }
  }
  // Whoever is really hidden by a tall object is seen through it: the OBJECT thins out, the fighter stays whole and sharp.
  // Nine points of a body are looked up in the object's own picture; standing near it does nothing.
  clear(who) {
    const px = this.data.sheet.px, W = this.data.sheet.w, s = this.scene; for (const p of this.solids) p.want = 1;
    for (const a of who) {
      const hw = Math.min(26, a.displayWidth * 0.2), hh = Math.min(44, a.displayHeight * 0.34), need = a === s.player ? 3 : 5;
      for (const p of this.solids) {
        if (p.z <= a.depth || a.x + hw < p.x0 || a.x - hw > p.x1 || a.y + hh < p.y0 || a.y - hh > p.y1) continue; let n = 0;
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const u = Math.floor((a.x + i * hw - p.x0) / T), v = Math.floor((a.y + j * hh - p.y0) / T); if (u >= 0 && v >= 0 && u < p.p.w && v < p.p.h && px[((p.p.fy + v) * W + p.p.fx + u) * 4 + 3]) n++; }
        if (n >= need) p.want = Math.min(p.want, a === s.player ? 0.42 : 0.55);
      }
    }
  }
  // a shot or a blast lights the deck for a moment, in steps
  flash(kind, x, y, ms, k = 1) { let f = this.flashes.find((q) => q.left <= 0 && q.kind === kind); if (!f) { if (this.flashes.length > 11) return; const p = this.data.marks[kind]; f = { kind, im: this.place(this.sheet, p, 0, 0, -7.9).setOrigin(0.5).setBlendMode(Phaser.BlendModes.ADD) }; this.flashes.push(f); } f.left = f.ms = ms; f.k = k; f.im.setPosition(Math.round(x / T) * T, Math.round(y / T) * T).setVisible(true).setAlpha(k); }
  fade(dt) { for (const f of this.flashes) { if (f.left <= 0) continue; f.left -= dt; f.im.setVisible(f.left > 0).setAlpha(Math.ceil(f.left / f.ms * 4) / 4 * f.k); } }
  fresh() { const g = this.scene.add.image(0, 0, '__WHITE').setDepth(-8.55); this.objs.push(g); return g; }
  end() { this.live?.end(); this.unhook?.(); for (const [n, f] of this.ears) this.scene.events.off(n, f); this.ears = []; for (const o of this.objs) if (o.active) o.destroy(); this.objs = []; const tx = this.scene.textures; for (const k of this.keys) if (tx.exists(k)) tx.remove(k); this.keys = []; }
}
