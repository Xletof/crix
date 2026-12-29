// THE NEXT FLOOR, PAINTED AHEAD OF TIME — token `floor` (on by default since 2026-12-29; `?eng=off` turns it off).
//
// WHAT WAS FOUND (docs/evidence/perf-tex/README.md). `loadRoom` paints a 1600×1400 floor on the main thread every time a
// room loads, and every restart paints the Hangar's again: about half of the worst frame of a restart. The painters are
// pure functions of the room spec, the sprites already painted and `Math.random`, so a Web Worker can run them while the
// player is still in the previous room.
//
// WHAT THIS DOES. After a room loads it asks the worker (systems/floorWorker.js, the same painters) for the floors that
// can come next: the Hangar, where a restart begins, and the next arena. When `loadRoom` asks whether its backdrop
// texture exists, a finished floor is put under that key and the answer is yes; the painter is then not called.
//   - THE LOOK is the shipped one: every floor is still rolled afresh, scuffs and all. Given the same random values the
//     worker's Corridor and Detention are byte-identical to the main thread's and its Hangar differs in 15 of 2.24 million
//     pixels by 1 level of 255 (tests/lab/floor-check.mjs): Chrome anti-aliases clip() on a page canvas and not on an
//     OffscreenCanvas. Vader's chamber clips to an octagon, where that shows as a hairline (938 pixels, up to 7 levels),
//     so it is NOT painted ahead: it is always painted by loadRoom, as shipped.
//   - THE FIGHT is the shipped one: exactly as many `Math.random` values are drawn at that point as the painter draws.
//   - ANY DOUBT IS THE SHIPPED PATH: a floor that is not ready, or whose inputs are not exactly those of this room load,
//     is not used and `loadRoom` paints as always. At most two finished floors are held (9 MB each).
// GameScene is not touched: the seam is its own `textures.exists('backdrop-…')` question.
import Phaser from 'phaser';
import { ROOMS } from '../data/rooms.js';
import { perimeterOpenings } from '../data/mapUtils.js';
import { ENDLESS } from '../config.js';
import { getVisualPilot, isVisualPilotV2 } from './debug.js';
import { hangarPilotTex } from './vpHangar.js';
import { texHooks } from './texRaster.js';

export const floorStats = { installed: false, declineReasons: {}, asked: 0, painted: 0, used: 0, missed: 0, stale: 0, failed: 0, lastError: null };
const PRE = 'backdrop-';
let installed = false;

// What GameScene.loadRoom hands its painter for this room, as plain data. tests/lab/floor-check.mjs fails if they part.
function inputs(spec) {
  const variant = isVisualPilotV2() && spec.id === 'hangar' ? getVisualPilot() : null;
  const opts = {
    ...(spec.floor || {}), perimeter: spec.perimeter || null, openings: perimeterOpenings(spec),
    grounding: spec.floor?.grounded ? [
      ...(spec.cover || []).map((c) => ({ kind: 'ground', x: c.x, y: c.y + 30, r: 76, a: 0.5, squash: 0.40 })),
      ...(spec.props || []).map((pr) => ({ kind: 'ground', x: pr.x, y: pr.y - 6, r: Math.max(70, (pr.bodyW ?? 160) * 0.75), a: 0.5, squash: 0.34 })),
    ] : [],
  };
  // everything the painters can read: not the enemy list, which the game writes to when a room first loads
  const { enemies, ...room } = spec;
  return { spec: room, opts, variant };
}
// Every sprite the Hangar pass may look up: the room's own cover and props, and their Visual Identity versions.
const spriteKeys = (textures, spec, variant) => {
  if (!variant) return [];
  const own = [spec.coverTex, 'bush', ...(spec.cover || []).map((c) => c.tex), ...(spec.props || []).map((p) => p.tex)].filter(Boolean);
  return [...new Set([...own, ...own.map((k) => hangarPilotTex('v2')[k]), ...own.map((k) => hangarPilotTex('v2b')[k])])].filter((k) => k && textures.exists(k));
};

export function installFloorAhead(game) {
  if (installed) return true;
  const no = (k, v = 1) => { floorStats.declineReasons[k] = v; return false; };
  if (Phaser.VERSION !== '3.90.0') return no('phaser-version', Phaser.VERSION);
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') return no('no worker canvas');
  try { if (!new OffscreenCanvas(1, 1).getContext('2d')) return no('no worker 2d context'); } catch (e) { return no('no worker 2d context', String(e)); }
  const textures = game.textures, webgl = game.renderer?.type === Phaser.WEBGL;
  let worker;
  try { worker = new Worker(new URL('./floorWorker.js', import.meta.url), { type: 'module' }); } catch (e) { return no('worker', String(e)); }

  const ready = new Map(), pending = new Map(), sent = new Map();   // room id -> floor; request id -> request; sprite key -> texture sent
  let seq = 0, dead = false, wanted = new Set(), idlers = [];
  const settled = () => { if (!pending.size) { for (const f of idlers) f(); idlers = []; } };
  const fail = (why) => { dead = true; floorStats.lastError = String(why); no('worker failed', String(why)); for (const r of pending.values()) r.done?.(null); pending.clear(); ready.clear(); settled(); };
  worker.onerror = (e) => { fail(e?.message || 'error'); };
  worker.onmessage = ({ data }) => {
    const r = pending.get(data.id); if (!r) return;
    pending.delete(data.id);
    if (r.done) r.done(data);
    else if (!data.ok) { floorStats.failed++; floorStats.lastError = data.why; }
    else { floorStats.painted++; if (wanted.has(r.room)) ready.set(r.room, { print: r.print, art: r.art, draws: data.draws, w: data.w, h: data.h, px: data.px }); }
    settled();
  };

  async function ask(spec, { draws = null, done = null } = {}) {
    const id = ++seq, inp = inputs(spec), print = JSON.stringify(inp), keys = spriteKeys(textures, spec, inp.variant), art = keys.map((k) => textures.get(k));
    pending.set(id, { room: spec.id, print, art, done });
    try {
      const sprites = [], gone = [...sent.keys()].filter((k) => !textures.exists(k));
      for (const k of keys) {
        const t = textures.get(k); if (sent.get(k) === t) continue;
        const img = t.getSourceImage(); if (!img?.width) continue;
        sent.set(k, t); sprites.push([k, await createImageBitmap(img)]);
      }
      for (const k of gone) sent.delete(k);
      if (dead) return;
      const plain = JSON.parse(print);
      worker.postMessage({ id, spec: plain.spec, opts: plain.opts, variant: plain.variant, sprites, gone, draws }, sprites.map((s) => s[1]));
      if (!done) floorStats.asked++;
    } catch (e) { fail(e); }
  }

  // The rooms that can load next: a restart's (the Hangar), and the one after this (never the boss room, see above). A wrong guess costs a paint, as shipped.
  function plan(gs) {
    const next = !gs ? null : gs.mode === 'endless'
      ? ((gs.sector + 1) % ENDLESS.bossEvery === 0 ? ROOMS.find((r) => r.boss) : ROOMS[gs._arenaCycle % 3])
      : ROOMS[(gs.roomManager?.index ?? -2) + 1];
    const specs = [...new Set([ROOMS[0], next].filter(Boolean))];
    wanted = new Set(specs.map((s) => s.id));
    for (const k of ready.keys()) if (!wanted.has(k)) ready.delete(k);
    for (const s of specs) if (!s.boss && !ready.has(s.id) && ![...pending.values()].some((p) => p.room === s.id)) ask(s);
  }

  // `loadRoom`: `if (!this.textures.exists(bgKey)) paint(…)`. By then the room is set and the previous backdrop released
  // (`_bgKey` null), which is what tells this question from any other.
  // Answered once per room load: creating the texture makes Phaser ask again.
  let answered = false;
  function take(key) {
    const gs = game.scene.getScene('Game'), spec = gs?.roomSpec;
    if (answered || !spec || key !== PRE + spec.id || gs._bgKey) return false;
    answered = true;
    const f = ready.get(spec.id);
    game.events.once(Phaser.Core.Events.POST_RENDER, () => { answered = false; if (!dead) plan(gs); });
    if (!f) { floorStats.missed++; return false; }
    ready.delete(spec.id);
    // the same room data, and the very sprites its shadows were cast from (one painted since then makes it stale)
    const inp = inputs(spec), art = spriteKeys(textures, spec, inp.variant).map((k) => textures.get(k));
    if (f.print !== JSON.stringify(inp) || art.length !== f.art.length || art.some((t, i) => t !== f.art[i])) { floorStats.stale++; return false; }
    for (let i = 0; i < f.draws; i++) Math.random();
    if (webgl) textures.addUint8Array(key, new Uint8Array(f.px), f.w, f.h);
    else {
      const t = textures.createCanvas(key, f.w, f.h);
      const img = new ImageData(new Uint8ClampedArray(f.px), f.w, f.h);
      t.getContext().putImageData(img, 0, 0); t.refresh(); texHooks.given?.(t, img);
    }
    floorStats.used++;
    return true;
  }
  const exists = textures.exists;
  textures.exists = function (key) {
    if (exists.call(this, key)) return true;
    return !dead && typeof key === 'string' && key.startsWith(PRE) ? take(key) : false;
  };

  // the first floor: once the Title has been drawn, so the worker never competes with the boot
  const onTitle = () => { if (game.scene.isActive('Title')) { game.events.off(Phaser.Core.Events.POST_RENDER, onTitle); plan(null); } };
  game.events.on(Phaser.Core.Events.POST_RENDER, onTitle);

  globalThis.__crixFloor = {
    stats: floorStats, ready: () => [...ready.keys()],
    idle: () => new Promise((res) => { if (pending.size) idlers.push(res); else res(); }),
    // `keep`: the GPU was lost; a floor being painted right now may have lost a layer, so it is not used
    distrust: () => { for (const r of pending.values()) if (!r.done) r.room = null; },
    paint: (spec, draws) => new Promise((res) => { ask(spec, { draws, done: res }); }),
  };
  installed = floorStats.installed = true;
  return true;
}
