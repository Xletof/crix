// S1 — THE FIGHTERS REPAINTED FOR THEIR SIZE (`…&model=s1`, opt-in candidate; docs/engineering/models.md).
//
// PreloadScene has painted every approved sheet by the time this runs. Here the same textures get new pixels: same keys,
// same frames in the same order, same frame size, so every animation, body, muzzle and move works on them untouched.
// It runs before `armMotion`, whose fall and corpse frames are read from the painted sheets.
//
// The Bulwark's emitter core and the Demolisher's lamps are painted where other systems already look for them.
// The swarmling's sheet has a new grid: see `swarm` below. The hero's are M1's own frames, cleared up (hero.js).
// Never draws Math.random, never touches a body, a timer or a stat. Without the flag nothing here runs.
import Phaser from 'phaser';
import { isModelS1 } from '../systems/debug.js';
import { registerStockAnims } from '../systems/vpPaint.js';
import { SpriteSheet } from '../systems/pixelArt.js';
import { readFrame, forget } from '../systems/m1Paint.js';
import { armArms, armStats } from './arms.js';
import * as troopers from './troopers.js';
import * as heavies from './heavies.js';
import * as swarm from './swarm.js';
import * as nemesis from './nemesis.js';
import * as vader from './vader.js';
import * as guns from './guns.js';
import * as captain from './captain.js';
import { clearLegs } from './hero.js';

export const modelStats = { ms: 0, sheets: [], skipped: [] };
const word = (() => { const seen = new Map(); return (c) => { if (!c) return 0; let v = seen.get(c); if (v === undefined) { const n = parseInt(c.slice(1), 16); v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; seen.set(c, v); } return v; }; })();

/** New pixels on a texture that exists: a strip of `n` frames, `s` canvas pixels a texel. */
function repaint(tex, frames, s) {
  const { w, h } = frames[0], n = Math.round(tex.width / (w * s)), W = w * n;
  if (n * w * s !== tex.width || h * s !== tex.height || frames.length < n) return false;
  const px = new Uint32Array(W * h);
  for (let f = 0; f < n; f++) for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const c = frames[f].c[i]; if (c) px[y * W + f * w + x] = word(c); }
  const ras = tex._raster;
  if (tex._crixLogical && ras && !tex._snap) { ras.px = px; ras.g = ras.g0 = s; ras.n = 0; }
  else {
    const c = tex.getContext(); c.clearRect(0, 0, tex.width, tex.height);
    for (let y = 0; y < h; y++) for (let x = 0; x < W;) { const v = px[y * W + x]; let k = 1; while (x + k < W && px[y * W + x + k] === v) k++; if (v) { c.fillStyle = `#${((v & 255) << 16 | (v & 0xff00) | ((v >> 16) & 255)).toString(16).padStart(6, '0')}`; c.fillRect(x * s, y * s, k * s, s); } x += k; }
  }
  tex.refresh();
  return true;
}

// THE SWARMLING is drawn at scale 0.7 (its body's size hangs on that number), so a texel of its shipped sheet is 4.2 px on
// screen: every fifth column and row is a pixel wider than its neighbours, and at fifteen texels across that is enough to
// bend a leg. Its new frames are 16x15, and the QUAD they are drawn on is trimmed so a texel is exactly 4 px after the 0.7.
// The frame still reports the shipped 90x84, so the body, its offsets and every bar over its head stay where they were.
const SW = { key: 'vp-swarm', s: 6, w: 90, h: 84, scale: 0.7 };
function swarmSheet(scene, frames) {
  const { w, h } = frames[0], dirs = ['front', 'back', 'side'], names = dirs.flatMap((d) => ['idle', 'walk', 'fire', 'raise', 'thrust', 'recoil'].map((a) => `${SW.key}-${a}-${d}`));
  for (const k of names) scene.anims.remove(k);
  scene.textures.remove(SW.key);
  const ss = new SpriteSheet(scene, SW.key, w, h, frames.length, SW.s);
  frames.forEach((f, i) => { ss.frame(i); f.c.forEach((c, q) => { if (c) ss.px(q % w, (q / w) | 0, c); }); });
  ss.finish();
  registerStockAnims(scene, SW.key, SW.key);
}
/** After M1 has read the sheet: the quads. (The Canvas renderer cuts its source by the same numbers, so there they stay.) */
function trimSwarm(scene) {
  const tex = scene.textures.get(SW.key), k = 4 / SW.scale / SW.s;
  for (const name of tex.getFrameNames()) {
    const f = tex.get(name); f.width = SW.w; f.height = SW.h; f.halfWidth = SW.w / 2; f.halfHeight = SW.h / 2; f.centerX = SW.w / 2; f.centerY = SW.h / 2;
    f.data.sourceSize.w = SW.w; f.data.sourceSize.h = SW.h;
    if (scene.game.renderer.type !== Phaser.WEBGL) { f.x = (SW.w - f.cutWidth) / 2; f.y = SW.h - f.cutHeight; continue; }
    f.cutWidth *= k; f.cutHeight *= k; f.x = (SW.w - f.cutWidth) / 2; f.y = SW.h - f.cutHeight;       // its feet stay on the line they stood on
  }
}

/** PreloadScene, after every sheet and before `armMotion`. Returns what must run after it. */
export function armModels(scene) {
  if (!isModelS1()) return () => {};
  const t0 = performance.now(), T = scene.textures;
  clearLegs();                                                            // M1 paints the hero from its own tables, right after this
  for (const m of [troopers, heavies, nemesis, vader, guns]) for (const [key, paint] of Object.entries(m.sheets)) {
    if (!T.exists(key)) { modelStats.skipped.push(key); continue; }
    const frames = paint(), s = T.get(key).height / frames[0].h;
    (Number.isInteger(s) && repaint(T.get(key), frames, s) ? modelStats.sheets : modelStats.skipped).push(key);
  }
  // the Captain keeps his own pixels: read back, lit, put back
  const hex = (v) => (v ? `#${((v & 255) << 16 | (v & 0xff00) | ((v >> 16) & 255)).toString(16).padStart(6, '0')}` : null);
  for (const key of captain.keys) if (T.exists(key)) {
    const tex = T.get(key), names = tex.getFrameNames(), one = names.length ? names : ['__BASE'];
    const frames = one.map((f) => { const g = readFrame(scene, key, f, 4); return captain.relight({ w: g.w, h: g.h, c: Array.from(g.c, hex) }); });
    (repaint(tex, frames, 4) ? modelStats.sheets : modelStats.skipped).push(key); forget(key);
  }
  const small = T.exists(SW.key);
  if (small) { swarmSheet(scene, swarm.sheets[SW.key]()); modelStats.sheets.push(SW.key); }
  modelStats.ms = performance.now() - t0;
  if (typeof window !== 'undefined') window.__crixModels = { stats: modelStats, arms: armStats };
  const gs = scene.scene.get('Game');
  if (gs && !gs.__s1armed) { gs.__s1armed = true; gs.sys.events.on(Phaser.Scenes.Events.CREATE, () => armArms(gs)); }
  return () => { if (small) trimSwarm(scene); };
}
