// M1 — TEXTURES (`&motion=m1`). Paints the protagonist's motion sheets, the blasts, the hurt edge and, from the
// APPROVED roster frames themselves, each role's fall. Runs once, from PreloadScene, on new `m1-*` keys only.
//
// Nothing approved is repainted: the roster, swarm and hero sheets are only READ. The fall frames are those sheets'
// own cells turned on the 4 px grid (m1Pixels.js), so a dead Gunner is the same Gunner.
import { SpriteSheet } from './pixelArt.js';
import { M1H, M1_HERO_FRAMES, HERO_GROUPS, heroGroup, heroCell } from './m1HeroPaint.js';
import { RAMP, BLAST, blastFrame, blastSize } from './m1FxPaint.js';
import { isModelS1 } from './debug.js';
import { tidy } from '../models/hero.js';
import { cells, cellAt, place, rot90, scale2x, stripOutline, outline, turn, bounds } from './m1Pixels.js';

export const KEYLINE = 0xff0a0706;                          // '#06070a' as 0xAABBGGRR
const word = (h) => { const n = parseInt(h.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const words = (g) => ({ w: g.w, h: g.h, c: g.c.map((v) => (typeof v === 'string' ? word(v) : v || 0)) });
const hex = (v) => `#${((v & 255) << 16 | (v & 0xff00) | ((v >> 16) & 255)).toString(16).padStart(6, '0')}`;

/** Every hero frame by name: { key, i }. Filled by `paintMotionM1`. */
export const HERO = {};
/** Fall sheets: texture key of a body → { key, w, h, cell, ox, oy, views } */
export const FALLS = {};
export const FALL_FRAMES = 6;                        // per view: two topples, lying, three stages of coming apart
// side: thrown on his back along the screen; sideF: on his face; up / down: thrown up or down it, on his back; upF /
// downF: the same, face down
export const FALL_VIEWS = ['front', 'back', 'side', 'sideF', 'up', 'down', 'upF', 'downF'];
/** How far below his feet a frame of a fall reaches, in cells: a body going down toward the camera lands past them. */
export const FALL_DROP = { down: [3, 9, 15, 15, 15, 15], downF: [3, 9, 15, 15, 15, 15] };

/**
 * A sheet of cell grids as one texture, frames 0..n-1, `s` texture px per cell. With the engine's `tex` token on, the
 * cells ARE the texture's true resolution, so they are handed over as numbers; otherwise they are painted as runs.
 */
export function sheet(scene, key, frames, s = 4, cols = 12) {
  const w = frames[0].w, h = frames[0].h, C = Math.min(cols, frames.length), R = Math.ceil(frames.length / C), W = w * C, H = h * R;
  const px = new Uint32Array(W * H);
  frames.forEach((f, i) => { const X = (i % C) * w, Y = Math.floor(i / C) * h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = f.c[y * w + x]; if (v) px[(Y + y) * W + X + x] = v; } });
  const tex = scene.textures.createCanvas(key, W * s, H * s), ras = tex._raster;
  if (tex._crixLogical && ras && !ras.n && !ras.px) { ras.px = px; ras.g = ras.g0 = s; }
  else {
    const c = tex.getContext();
    for (let y = 0; y < H; y++) for (let x = 0; x < W;) { const v = px[y * W + x]; let n = 1; while (x + n < W && px[y * W + x + n] === v) n++; if (v) { c.fillStyle = hex(v); c.fillRect(x * s, y * s, n * s, s); } x += n; }
  }
  tex.refresh();
  frames.forEach((_, i) => tex.add(i, 0, (i % C) * w * s, Math.floor(i / C) * h * s, w * s, h * s));
  return tex;
}

const cellCache = new Map();
/** A sheet was painted again: its frames are read afresh. */
export function forget(key) { for (const id of [...cellCache.keys()]) if (id.startsWith(`${key}/`)) cellCache.delete(id); }
/** One frame of a painted sheet as cells (0xAABBGGRR), read once. `s` = texture px per cell. `data.cut` is the painted
 * size; `cutWidth` is the size it is drawn at, which models/install.js sets apart for the swarmling. */
export function readFrame(scene, key, name, s = 4) {
  const id = `${key}/${name}`;
  if (cellCache.has(id)) return cellCache.get(id);
  const tex = scene.textures.get(key), fr = tex.get(name), cut = fr.data.cut, w = Math.round(cut.w / s), h = Math.round(cut.h / s), g = cells(w, h), ras = tex._raster;
  if (tex._crixLogical && ras?.px && !ras.n && s % ras.g === 0) {
    const k = s / ras.g, W = tex.width / ras.g, X = fr.cutX / ras.g, Y = fr.cutY / ras.g;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g.c[y * w + x] = ras.px[(Y + y * k) * W + X + x * k];
  } else {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d', { willReadFrequently: true }); c.imageSmoothingEnabled = false;
    c.drawImage(tex.getSourceImage(), fr.cutX, fr.cutY, cut.w, cut.h, 0, 0, w, h);
    const d = new Uint32Array(c.getImageData(0, 0, w, h).data.buffer);
    for (let i = 0; i < d.length; i++) g.c[i] = d[i] >>> 24 ? d[i] : 0;
  }
  cellCache.set(id, g);
  return g;
}

// ── the protagonist ────────────────────────────────────────────────────────
// One sheet per action. They go through SpriteSheet at 4 px per cell because the shield's edge light (b2Reactor.js)
// reads the hero's frame as pixels and expects that grain.
function paintHero(scene) {
  const groups = {};
  for (const f of M1_HERO_FRAMES) (groups[f.name.split('-')[0]] ||= []).push(f);
  for (const [k, list] of Object.entries(groups)) heroSheet(scene, k, list);
  for (const v of ['side', 'down', 'front', 'up', 'back']) { const d = { side: 0, down: 1, front: 2, back: 6, up: 7 }[v]; for (const k of ['run', 'dash']) warmHero(scene, `${k}-${v}-${d}`); }      // going where he looks: ready from the first step
}
function heroSheet(scene, id, list) {
  const key = `m1-hero-${id}`, ss = new SpriteSheet(scene, key, M1H.w, M1H.h, list.length, 4);
  list.forEach((f, i) => {
    const g = heroCell(f);
    if (isModelS1()) tidy(g);                                       // `&model=s1`: his small shapes in clean patches
    ss.frame(i); HERO[f.name] = { key, i };
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w;) { const v = g.c[y * g.w + x]; let n = 1; while (x + n < g.w && g.c[y * g.w + x + n] === v) n++; if (v) ss.rect(x, y, n, 1, v); x += n; }
  });
  ss.finish();
}
// Aim and travel are two directions, so there are 120 sets of eight (what he aims at x where he goes x run, shoot, dash).
// Each is painted the first time it is wanted, about a millisecond; `warmHero` with no name paints the next one still
// missing, so that a quiet moment pays for a busy one.
export function warmHero(scene, id = HERO_GROUPS.find((g) => !scene.textures.exists(`m1-hero-${g}`))) {
  if (id && !scene.textures.exists(`m1-hero-${id}`)) heroSheet(scene, id, heroGroup(id));
  return !!id;
}
// B2's shield reads his frames back as an image, and the engine keeps that full-size copy (0.7 MB a set): the last few are
// enough, it never asks twice for a frame it has read.
const KEPT = 6, shown = [];
/** Where a frame of his is, painting its set if this is the first time he has moved that way. */
export function heroFrame(scene, name) {
  if (!HERO[name]) warmHero(scene, name.slice(0, name.lastIndexOf('-')));
  const h = HERO[name], i = shown.indexOf(h.key);
  if (i !== 0) {
    if (i > 0) shown.splice(i, 1);
    shown.unshift(h.key);
    if (shown.length > KEPT) { const t = scene.textures.get(shown.pop()); if (t._snap) t._snap = null; }
  }
  return h;
}

// ── the roster's falls ─────────────────────────────────────────────────────
const dither = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const thin = (g, k) => { const o = cells(g.w, g.h, Array.from(g.c)); for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (dither[y & 3][x & 3] < k * 16) o.c[y * g.w + x] = 0; return o; };
const mirror = (g) => { const o = cells(g.w, g.h); for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) o.c[y * g.w + x] = g.c[y * g.w + (g.w - 1 - x)]; return o; };
// THE DEAD GO DARK: small green points in the dark mean enemy fire here, so lamps and optics go out with their owner
// (and the skitter's shell loses most of its green).
function dead(g, shell = false) {
  const o = cells(g.w, g.h, Array.from(g.c));
  for (let i = 0; i < o.c.length; i++) {
    const v = o.c[i]; if (!v) continue;
    const r = v & 255, G = (v >> 8) & 255, b = (v >> 16) & 255;
    if (shell) { if (G > r + 24 && G > b + 24) { const l = (r * 2 + G * 3 + b) / 6; o.c[i] = (0xff000000 | (Math.round(l * 0.42 + b * 0.3) << 16) | (Math.round(l * 0.5 + G * 0.22) << 8) | Math.round(l * 0.5 + r * 0.2)) >>> 0; } }
    else if ((G > r + 34 && G > b + 34 && G > 70) || (r > 170 && b > 170 && G < 150)) o.c[i] = 0xff241d1c;
  }
  return o;
}
// laid down head-left, the body's width foreshortened to about 3/4 for the game's raised camera
function laid(src, F, floorY) {
  const r = rot90(stripOutline(src, KEYLINE), 3), b = bounds(r), h = b.y1 - b.y0 + 1, H = Math.max(6, Math.round(h * 0.76)), o = cells(F, F), w = b.x1 - b.x0 + 1, X = Math.round((F - w) / 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const v = cellAt(r, b.x0 + x, b.y0 + Math.floor(((y + 0.5) * h) / H)); if (v) o.c[(floorY - H + 1 + y) * F + X + x] = v; }
  return outline(o, KEYLINE);
}
// thrown up or down the screen: turned `deg` off his feet and flattened to `k` of the height for the raised camera. Never
// quite straight: a body lying exactly up the screen is a short man standing.
function flat(src, deg, k, F, floorY) {
  const N = Math.ceil(Math.hypot(src.w, src.h)) + 4, g = stripOutline(turn(src, deg, src.w / 2, src.h / 2, N, N, N / 2, N / 2, KEYLINE), KEYLINE), b = bounds(g), h = b.y1 - b.y0 + 1, w = b.x1 - b.x0 + 1, H = Math.max(6, Math.round(h * k)), o = cells(F, F), X = Math.round((F - w) / 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const v = cellAt(g, b.x0 + x, b.y0 + Math.floor(((y + 0.5) * h) / H)); if (v) o.c[(floorY - H + 1 + y) * F + X + x] = v; }
  return outline(o, KEYLINE);
}
function fallSheet(scene, texKey, frameOf, s) {
  const probe = readFrame(scene, texKey, frameOf.front, s), F = Math.ceil(Math.max(probe.w, probe.h) * 1.42), floorY = F - 5, frames = [];
  for (const view of FALL_VIEWS) {
    if (/^(up|down)/.test(view)) {
      // who shot him decides which side of him we saw: thrown away from the shot he was facing it, or he was struck from behind
      const up = view[0] === 'u', F0 = readFrame(scene, texKey, frameOf.front, s), B0 = readFrame(scene, texKey, frameOf.back, s), face = /F$/.test(view), stood = dead(up !== face ? F0 : B0), top = dead(face ? B0 : F0);
      const L = flat(top, up ? -46 : -134, 0.74, F, floorY);
      frames.push(flat(stood, up ? -14 : 12, 0.88, F, floorY), up ? flat(stood, -32, 0.78, F, floorY) : flat(stood, -8, 0.56, F, floorY), L, thin(L, 0.3), thin(L, 0.58), thin(L, 0.82));
      continue;
    }
    let src = dead(readFrame(scene, texKey, frameOf[view === 'sideF' ? 'side' : view], s));
    if (view === 'sideF') src = mirror(src);
    const b = bounds(src), cx = src.w / 2, cy = b.y1, up = scale2x(scale2x(stripOutline(src, KEYLINE)));
    frames.push(turn(src, -34, cx, cy, F, F, F / 2 + 3, floorY + 0.5, KEYLINE, up));
    frames.push(turn(src, -64, cx, cy, F, F, F / 2 + 8, floorY - 2.5, KEYLINE, up));
    // thrown off his feet he lands on his back, face up; struck from behind, face down
    const L = dead(laid(view === 'side' ? readFrame(scene, texKey, frameOf.front, s) : view === 'sideF' ? readFrame(scene, texKey, frameOf.back, s) : src, F, floorY));
    frames.push(L, thin(L, 0.3), thin(L, 0.58), thin(L, 0.82));
  }
  const key = `m1-fall-${texKey}`;
  sheet(scene, key, frames, s, 12);
  FALLS[texKey] = { key, cell: s, F, oy: floorY - (probe.h / 2 - (probe.h - 1 - bounds(probe).y1)) + 1 };
}
// the skitter drone goes over on its shell
function swarmSheet(scene, texKey, s) {
  const src = readFrame(scene, texKey, 0, s), F = 22, floorY = F - 4, up = scale2x(scale2x(stripOutline(src, KEYLINE))), frames = [];
  const over = (q) => { const r = rot90(src, q), b = bounds(r), w = b.x1 - b.x0 + 1, h = b.y1 - b.y0 + 1; return place(r, F, F, Math.round((F - w) / 2) - b.x0, floorY - h + 1 - b.y0); };
  const L = dead(over(2), true), one = [turn(src, -50, src.w / 2, src.h / 2, F, F, F / 2, floorY - 6, KEYLINE, up), over(3), L, thin(L, 0.3), thin(L, 0.58), thin(L, 0.82)];
  for (let v = 0; v < FALL_VIEWS.length; v++) frames.push(...one);
  const key = `m1-fall-${texKey}`;
  sheet(scene, key, frames, s, 12);
  FALLS[texKey] = { key, cell: s, F, oy: floorY - 5, shell: true };
}

// ── the screen's edge: ordered dither along one side; red for a hit, three colours for rewards ─────────
// painted, not tinted: the Canvas renderer (a phone that lost its GPU) ignores tints, and a red WAVE CLEAR! would lie
function paintEdges(scene) {
  const strip = (w, h, along, red, deep) => { const g = cells(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = along === 'y' ? y / h : x / w, k = Math.pow(1 - d, 1.7) * 0.95; if ((dither[y & 3][x & 3] + 0.5) / 16 < k) g.c[y * w + x] = d < 0.18 ? deep : red; } return g; };
  for (const [k, a, b] of [['', '#b3121a', '#6e0b12'], ['-green', '#40ff80', '#1f9e55'], ['-cyan', '#3cc8ff', '#1f6f9e'], ['-amber', '#dca03c', '#8a5f1c']]) {
    sheet(scene, `m1-edge-h${k}`, [strip(184, 26, 'y', word(a), word(b))], 4, 1);
    sheet(scene, `m1-edge-v${k}`, [strip(26, 308, 'x', word(a), word(b))], 4, 1);
  }
}

// THE GUNS OF THE DEAD, turned on the grid: flat, at 45 degrees, at rest, and the rest pose coming apart. The other
// angles are quarter turns of these.
export function gunSheet(scene, key, s = 4) {
  const id = `m1-gun-${key}`;
  if (scene.textures.exists(id)) return id;
  const src = dead(readFrame(scene, key, '__BASE', s)), F = Math.ceil(Math.hypot(src.w, src.h)) + 2, cx = src.w / 2, cy = src.h / 2, t = (deg) => (deg ? turn(src, deg, cx, cy, F, F, F / 2, F / 2, KEYLINE) : place(src, F, F, Math.floor((F - src.w) / 2), Math.floor((F - src.h) / 2))), rest = t(22);
  sheet(scene, id, [t(0), t(45), rest, thin(rest, 0.3), thin(rest, 0.58), thin(rest, 0.82)], s, 6);
  return id;
}
// every frame of a body with its lamps out, for the deaths that keep a frame he was standing in
function deadSheet(scene, key, n, s, shell = false) { const f = []; for (let i = 0; i < n; i++) f.push(dead(readFrame(scene, key, i, s), shell)); sheet(scene, `m1-dead-${key}`, f, s, 8); }

const ROLES = ['ro-gun-R', 'ro-gun-E', 'ro-rif-R', 'ro-rif-E', 'ro-mrk-R', 'ro-mrk-E', 'ro-blw-R', 'ro-blw-E', 'ro-dem-R', 'ro-dem-E', 'nem-brute', 'nem-demo', 'nem-marks'];

export function paintMotion(scene) {
  if (scene.textures.exists('m1-blast-S')) return;
  paintHero(scene);
  for (const k of ['S', 'M', 'L']) {
    const n = blastSize(k), frames = [];
    for (const seed of [3, 8]) for (let f = 0; f < BLAST.frames; f++) frames.push(words(blastFrame(k, f, seed)));
    sheet(scene, `m1-blast-${k}`, frames, 4, Math.max(1, Math.floor(2048 / (n * 4))));
  }
  paintEdges(scene);
  // stock sheets: 8 frames a facing, front / back / side
  for (const k of ROLES) if (scene.textures.exists(k) && scene.textures.get(k).has(16)) { fallSheet(scene, k, { front: 0, back: 8, side: 16 }, 4); deadSheet(scene, k, scene.textures.get(k).frameTotal - 1, 4); }
  if (scene.textures.exists('vp-swarm')) { swarmSheet(scene, 'vp-swarm', 6); deadSheet(scene, 'vp-swarm', scene.textures.get('vp-swarm').frameTotal - 1, 6, true); }
  // their weapons, unpowered
  for (const k of ['gun', 'rif', 'mrk', 'blw']) for (const t of ['R', 'E']) { const key = `ro-w-${k}-${t}`; if (scene.textures.exists(key)) gunSheet(scene, key); }
  cellCache.clear();
}
export { RAMP };
