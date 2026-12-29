// GRAPHICS GEOMETRY CACHE — token `gfx` (EFI-2; on by default since 2026-12-29, `?eng=off` turns it off).
//
// WHAT IT REMOVES. Phaser 3.90's GraphicsWebGLRenderer re-interprets every visible Graphics' command buffer on every
// render: each ARC becomes ~101 `new Point`, each fillPath is re-triangulated by Earcut, each strokePath is walked
// again. Measured (tests/lab/gfx-lifetime.mjs, docs/evidence/efi-2): 81–89% of Graphics renders repeat the
// previous render's command buffer exactly, and 90–99% of the renderer's time is spent on those repeats.
//
// HOW. The renderer has a PURE part and an IMPURE part.
//   pure    path construction (points depend only on the commands) and Earcut's triangle indices (a pure function
//           of the flat point array) — computed once per distinct buffer and kept;
//   impure  tints (camera.alpha × object alpha), matrices (object, camera, parent container) and EVERY pipeline call
//           — re-executed on every render, with the same arguments in the same order as Phaser's renderer, so the
//           WebGL command stream is byte-identical (the lab's GL-stream judge checks exactly that).
// A buffer is replayed only while it is element-for-element identical (Object.is: -0 ≠ +0, NaN = NaN) to the one it
// was compiled from; the check is a fused compare-and-copy into a buffer the entry owns, so a changing buffer costs
// one pass and no allocation. A buffer is compiled only once it has survived a FRAME boundary unchanged (game.loop.frame),
// so a buffer that changes every frame never compiles, even when it is rendered twice in a frame (a second camera, a
// geometry mask shared by several objects). A buffer that keeps changing — every frame, or so often that its geometry
// is replayed fewer than twice per compile — is not even compared for a while (backoff): it renders through Phaser's
// own renderer, which is always correct.
//
// FAIL SAFE. The original renderer is the fallback for everything this module has not established:
//   - not installed unless Phaser is exactly 3.90.0 and the renderer is WebGL (Canvas never calls renderWebGL);
//   - a render whose pipeline's batchFillPath or batchStrokePath is not MultiPipeline's own (a custom pipeline: the
//     replay re-implements the first and hands the second long-lived cached point arrays) uses the original, and the
//     object keeps no entry; MobilePipeline (phones) overrides neither;
//   - a buffer is compiled only if every opcode is known and every operand is present and numeric (anticlockwise may
//     be a boolean); SAVE / RESTORE (Phaser shares one matrix stack across all Graphics) and anything unknown or
//     malformed are declined whole — nothing is partially compiled;
//   - buffers above MAX_CMDS are rendered by the original WITHOUT being copied, and compiled geometry above
//     MAX_POINTS is declined (bounded memory per object); an emptied buffer drops the object's entry.
// LIFETIME. Entries live in a WeakMap keyed by the Graphics (nothing is written onto game objects) and are dropped in
// preDestroy, so a destroyed Graphics that something still references does not keep its geometry. No GPU resource is
// held: nothing to restore after a WebGL context loss. uninstall() restores both prototype methods (or, if something
// wrapped them after install, turns the wrappers into pass-throughs instead of discarding the later wrapper).
// STATS. `entries` counts objects registered and not yet destroyed: a Graphics garbage-collected without destroy()
// is never subtracted (its WeakMap entry is collected with it), so `entries` / `points` are upper bounds.
import Phaser from 'phaser';

const MAX_CMDS = 1 << 16;        // command-buffer entries: larger buffers render uncached
const MAX_POINTS = 1 << 17;      // compiled path points per object
const BACKOFF_AFTER = 16;        // consecutive changed renders before comparison pauses
const BACKOFF_MAX = 64;          // longest pause (renders)

// Phaser 3.90.0 src/gameobjects/graphics/Commands.js, with each opcode's operand count.
const C = { ARC: 0, BEGIN_PATH: 1, CLOSE_PATH: 2, FILL_RECT: 3, LINE_TO: 4, MOVE_TO: 5, LINE_STYLE: 6, FILL_STYLE: 7,
  FILL_PATH: 8, STROKE_PATH: 9, FILL_TRIANGLE: 10, STROKE_TRIANGLE: 11, SAVE: 14, RESTORE: 15, TRANSLATE: 16, SCALE: 17,
  ROTATE: 18, GRADIENT_FILL_STYLE: 21, GRADIENT_LINE_STYLE: 22 };
const ARITY = new Map([[C.ARC, 7], [C.BEGIN_PATH, 0], [C.CLOSE_PATH, 0], [C.FILL_RECT, 4], [C.LINE_TO, 2], [C.MOVE_TO, 2],
  [C.LINE_STYLE, 3], [C.FILL_STYLE, 2], [C.FILL_PATH, 0], [C.STROKE_PATH, 0], [C.FILL_TRIANGLE, 6], [C.STROKE_TRIANGLE, 6],
  [C.TRANSLATE, 2], [C.SCALE, 2], [C.ROTATE, 1], [C.GRADIENT_FILL_STYLE, 8], [C.GRADIENT_LINE_STYLE, 6]]);
// SAVE (14) and RESTORE (15) are deliberately absent: declined.

let installed = null;
const stats = { hits: 0, misses: 0, compiles: 0, bypass: 0, declined: 0, pipelineFallback: 0, oversize: 0, unsettled: 0, entries: 0, points: 0, declineReasons: {} };

export function gfxCacheStats() {
  return { ...stats, declineReasons: { ...stats.declineReasons }, installed: !!installed, hitRate: stats.hits / Math.max(1, stats.hits + stats.misses + stats.bypass) };
}
export function resetGfxCacheStats() { for (const k of ['hits', 'misses', 'compiles', 'bypass', 'declined', 'pipelineFallback']) stats[k] = 0; stats.declineReasons = {}; }

// Validate the whole buffer before compiling any of it. Returns null when supported, else the reason.
function validate(cb) {
  if (cb.length > MAX_CMDS) return 'too-long';
  for (let i = 0; i < cb.length; i++) {
    const op = cb[i];
    const n = ARITY.get(op);
    if (n === undefined) return op === C.SAVE || op === C.RESTORE ? 'save-restore' : 'unknown-opcode';
    if (i + n > cb.length - 1) return 'truncated';   // operands occupy i+1 … i+n
    for (let k = 1; k <= n; k++) {
      const v = cb[i + k];
      if (typeof v !== 'number' && !(op === C.ARC && k === 6 && typeof v === 'boolean')) return 'operand';
    }
    i += n;
  }
  return null;
}

function Point(x, y, width) { this.x = x; this.y = y; this.width = width; }
function Path(x, y, width) { this.points = [new Point(x, y, width)]; this.pointsLength = 1; }

// GraphicsWebGLRenderer's path logic, verbatim in arithmetic, emitting ops instead of pipeline calls.
function compile(commands, Earcut) {
  const ops = [];
  let lineWidth = 1, points = 0;
  const iterStep = 0.01, PI2 = Math.PI * 2;
  const path = [];
  let pathOpen = true, lastPath = null, x, y, tx, ty, ta;
  for (let cmdIndex = 0; cmdIndex < commands.length; cmdIndex++) {
    const cmd = commands[cmdIndex];
    switch (cmd) {
      case C.BEGIN_PATH: path.length = 0; lastPath = null; pathOpen = true; break;
      case C.CLOSE_PATH:
        pathOpen = false;
        if (lastPath && lastPath.points.length) lastPath.points.push(lastPath.points[0]);
        break;
      case C.FILL_PATH: {
        const subs = [];
        for (let p = 0; p < path.length; p++) {
          const pts = path[p].points, flat = new Array(pts.length * 2);
          for (let i = 0; i < pts.length; i++) { flat[i * 2] = pts[i].x; flat[i * 2 + 1] = pts[i].y; }
          subs.push({ flat, idx: Earcut(flat) });
          points += pts.length;
        }
        ops.push({ k: C.FILL_PATH, subs });
        break;
      }
      case C.STROKE_PATH: {
        const subs = [];
        for (let p = 0; p < path.length; p++) { subs.push(path[p].points.slice()); points += path[p].points.length; }
        ops.push({ k: C.STROKE_PATH, subs, open: pathOpen });
        break;
      }
      case C.LINE_STYLE: lineWidth = commands[++cmdIndex]; ops.push({ k: C.LINE_STYLE, w: lineWidth, c: commands[++cmdIndex], a: commands[++cmdIndex] }); break;
      case C.FILL_STYLE: ops.push({ k: C.FILL_STYLE, c: commands[++cmdIndex], a: commands[++cmdIndex] }); break;
      case C.GRADIENT_FILL_STYLE: { const v = []; for (let i = 0; i < 8; i++) v.push(commands[++cmdIndex]); ops.push({ k: C.GRADIENT_FILL_STYLE, v }); break; }
      case C.GRADIENT_LINE_STYLE: { lineWidth = commands[++cmdIndex]; const v = [lineWidth]; for (let i = 0; i < 5; i++) v.push(commands[++cmdIndex]); ops.push({ k: C.GRADIENT_LINE_STYLE, v }); break; }
      case C.ARC: {
        let iteration = 0;
        x = commands[++cmdIndex]; y = commands[++cmdIndex];
        const radius = commands[++cmdIndex], startAngle = commands[++cmdIndex];
        let endAngle = commands[++cmdIndex];
        const anticlockwise = commands[++cmdIndex], overshoot = commands[++cmdIndex];
        endAngle -= startAngle;
        if (anticlockwise) {
          if (endAngle < -PI2) endAngle = -PI2;
          else if (endAngle > 0) endAngle = -PI2 + endAngle % PI2;
        } else if (endAngle > PI2) endAngle = PI2;
        else if (endAngle < 0) endAngle = PI2 + endAngle % PI2;
        if (lastPath === null) {
          lastPath = new Path(x + Math.cos(startAngle) * radius, y + Math.sin(startAngle) * radius, lineWidth);
          path.push(lastPath);
          iteration += iterStep;
        }
        while (iteration < 1 + overshoot) {
          ta = endAngle * iteration + startAngle;
          tx = x + Math.cos(ta) * radius; ty = y + Math.sin(ta) * radius;
          lastPath.points.push(new Point(tx, ty, lineWidth));
          iteration += iterStep;
        }
        ta = endAngle + startAngle;
        tx = x + Math.cos(ta) * radius; ty = y + Math.sin(ta) * radius;
        lastPath.points.push(new Point(tx, ty, lineWidth));
        break;
      }
      case C.FILL_RECT: ops.push({ k: C.FILL_RECT, v: [commands[++cmdIndex], commands[++cmdIndex], commands[++cmdIndex], commands[++cmdIndex]] }); break;
      case C.FILL_TRIANGLE: case C.STROKE_TRIANGLE: { const v = []; for (let i = 0; i < 6; i++) v.push(commands[++cmdIndex]); ops.push({ k: cmd, v }); break; }
      case C.LINE_TO:
        if (lastPath !== null) lastPath.points.push(new Point(commands[++cmdIndex], commands[++cmdIndex], lineWidth));
        else { lastPath = new Path(commands[++cmdIndex], commands[++cmdIndex], lineWidth); path.push(lastPath); }
        break;
      case C.MOVE_TO: lastPath = new Path(commands[++cmdIndex], commands[++cmdIndex], lineWidth); path.push(lastPath); break;
      case C.TRANSLATE: case C.SCALE: ops.push({ k: cmd, v: [commands[++cmdIndex], commands[++cmdIndex]] }); break;
      case C.ROTATE: ops.push({ k: C.ROTATE, v: [commands[++cmdIndex]] }); break;
      default: return null;   // unreachable after validate(): never compile part of a buffer
    }
    if (points > MAX_POINTS) return null;
  }
  ops.points = points;
  return ops;
}

// MultiPipeline.batchFillPath with Earcut's (pure) result supplied: identical arithmetic, identical calls.
function fillCached(pipeline, flat, idx, currentMatrix, parentMatrix) {
  pipeline.renderer.pipelines.set(pipeline);
  const calcMatrix = pipeline.calcMatrix;
  if (parentMatrix) parentMatrix.multiply(currentMatrix, calcMatrix);
  const tintTL = pipeline.fillTint.TL, tintTR = pipeline.fillTint.TR, tintBL = pipeline.fillTint.BL;
  for (let index = 0; index < idx.length; index += 3) {
    const p0 = idx[index] * 2, p1 = idx[index + 1] * 2, p2 = idx[index + 2] * 2;
    const x0 = flat[p0], y0 = flat[p0 + 1], x1 = flat[p1], y1 = flat[p1 + 1], x2 = flat[p2], y2 = flat[p2 + 1];
    const tx0 = calcMatrix.getX(x0, y0), ty0 = calcMatrix.getY(x0, y0);
    const tx1 = calcMatrix.getX(x1, y1), ty1 = calcMatrix.getY(x1, y1);
    const tx2 = calcMatrix.getX(x2, y2), ty2 = calcMatrix.getY(x2, y2);
    pipeline.batchTri(null, tx0, ty0, tx1, ty1, tx2, ty2, 0, 0, 1, 1, tintTL, tintTR, tintBL, 2);
  }
}

export function installGfxCache(game) {
  if (installed) return true;
  // a second copy of this module (a dev hot reload) must not wrap a wrapper
  if (Phaser.GameObjects.Graphics.prototype.renderWebGL.__crixGfx) { stats.declineReasons['already-wrapped'] = 1; return false; }
  const P = Phaser;
  if (P.VERSION !== '3.90.0') { stats.declineReasons['phaser-version'] = P.VERSION; return false; }
  if (!game?.renderer || game.renderer.type !== P.WEBGL) { stats.declineReasons['renderer'] = 'not WebGL'; return false; }
  const G = P.GameObjects.Graphics.prototype;
  const MultiPipeline = P.Renderer.WebGL.Pipelines.MultiPipeline;
  const nativeFillPath = MultiPipeline.prototype.batchFillPath, nativeStrokePath = MultiPipeline.prototype.batchStrokePath;
  const GetCalcMatrix = P.GameObjects.GetCalcMatrix;
  const Earcut = P.Geom.Polygon.Earcut;
  const getTint = P.Renderer.WebGL.Utils.getTintAppendFloatAlpha;
  if (typeof G.renderWebGL !== 'function' || typeof GetCalcMatrix !== 'function' || typeof Earcut !== 'function' || typeof getTint !== 'function' || typeof nativeFillPath !== 'function' || typeof nativeStrokePath !== 'function' || typeof game.loop?.frame !== 'number') {
    stats.declineReasons['phaser-shape'] = 1; return false;
  }
  const original = G.renderWebGL, originalPreDestroy = G.preDestroy;
  const cache = new WeakMap();
  const tempMatrix = new P.GameObjects.Components.TransformMatrix();

  const decline = (e, why) => { e.declined = why; e.ops = null; stats.declined++; stats.declineReasons[why] = (stats.declineReasons[why] || 0) + 1; };
  const drop = (e) => { if (e.ops) stats.points -= e.ops.points; e.ops = null; };

  function replay(renderer, src, camera, parentMatrix, ops) {
    camera.addToRenderList(src);
    const pipeline = renderer.pipelines.set(src.pipeline, src);
    renderer.pipelines.preBatch(src);
    const calcMatrix = GetCalcMatrix(src, camera, parentMatrix).calc;
    const currentMatrix = tempMatrix.loadIdentity();
    const alpha = camera.alpha * src.alpha;
    let lineWidth = 1;
    const fillTint = pipeline.fillTint, strokeTint = pipeline.strokeTint;
    for (let i = 0; i < ops.length; i++) {
      const op = ops[i];
      switch (op.k) {
        case C.FILL_PATH: for (let p = 0; p < op.subs.length; p++) fillCached(pipeline, op.subs[p].flat, op.subs[p].idx, currentMatrix, calcMatrix); break;
        case C.STROKE_PATH: for (let p = 0; p < op.subs.length; p++) pipeline.batchStrokePath(op.subs[p], lineWidth, op.open, currentMatrix, calcMatrix); break;
        case C.LINE_STYLE: { lineWidth = op.w; const t = getTint(op.c, op.a * alpha); strokeTint.TL = t; strokeTint.TR = t; strokeTint.BL = t; strokeTint.BR = t; break; }
        case C.FILL_STYLE: { const t = getTint(op.c, op.a * alpha); fillTint.TL = t; fillTint.TR = t; fillTint.BL = t; fillTint.BR = t; break; }
        case C.GRADIENT_FILL_STYLE: {
          const v = op.v; const aTL = v[0] * alpha, aTR = v[1] * alpha, aBL = v[2] * alpha, aBR = v[3] * alpha;
          fillTint.TL = getTint(v[4], aTL); fillTint.TR = getTint(v[5], aTR); fillTint.BL = getTint(v[6], aBL); fillTint.BR = getTint(v[7], aBR);
          break;
        }
        case C.GRADIENT_LINE_STYLE: {
          const v = op.v; lineWidth = v[0]; const a = v[1] * alpha;
          strokeTint.TL = getTint(v[2], a); strokeTint.TR = getTint(v[3], a); strokeTint.BL = getTint(v[4], a); strokeTint.BR = getTint(v[5], a);
          break;
        }
        case C.FILL_RECT: pipeline.batchFillRect(op.v[0], op.v[1], op.v[2], op.v[3], currentMatrix, calcMatrix); break;
        case C.FILL_TRIANGLE: pipeline.batchFillTriangle(op.v[0], op.v[1], op.v[2], op.v[3], op.v[4], op.v[5], currentMatrix, calcMatrix); break;
        case C.STROKE_TRIANGLE: pipeline.batchStrokeTriangle(op.v[0], op.v[1], op.v[2], op.v[3], op.v[4], op.v[5], lineWidth, currentMatrix, calcMatrix); break;
        case C.TRANSLATE: currentMatrix.translate(op.v[0], op.v[1]); break;
        case C.SCALE: currentMatrix.scale(op.v[0], op.v[1]); break;
        case C.ROTATE: currentMatrix.rotate(op.v[0]); break;
      }
    }
    renderer.pipelines.postBatch(src);
  }

  // Fused compare-and-copy: true if `cb` equals the entry's buffer; otherwise the entry's buffer becomes `cb`.
  function sync(e, cb) {
    const a = e.cmds, n = cb.length;
    let i = 0;
    if (a.length === n) {
      for (; i < n; i++) if (!Object.is(a[i], cb[i])) break;
      if (i === n) return true;
    } else { a.length = n; }
    for (; i < n; i++) a[i] = cb[i];
    return false;
  }

  const loop = game.loop;
  const forget = (src, e) => { drop(e); cache.delete(src); stats.entries--; };
  let active = true;
  const wrapped = function (renderer, src, camera, parentMatrix) {
    if (!active) return original.call(this, renderer, src, camera, parentMatrix);
    const cb = src.commandBuffer, n = cb.length;
    let e = cache.get(src);
    if (n === 0) { if (e !== undefined) forget(src, e); return; }   // Phaser's own early-out; an emptied buffer keeps nothing
    // A custom pipeline (anything but MultiPipeline's own fill / stroke path) or an oversized buffer: Phaser's renderer,
    // and nothing kept or copied for the object.
    const pl = src.pipeline;
    if (!pl || pl.batchFillPath !== nativeFillPath || pl.batchStrokePath !== nativeStrokePath) {
      if (e !== undefined) forget(src, e); stats.pipelineFallback++; return original.call(this, renderer, src, camera, parentMatrix);
    }
    if (n > MAX_CMDS) { if (e !== undefined) forget(src, e); stats.oversize++; return original.call(this, renderer, src, camera, parentMatrix); }
    if (e === undefined) { e = { cmds: [], ops: null, misses: 0, pause: 0, backoff: 0, declined: null, frame: -1, replays: 0 }; cache.set(src, e); stats.entries++; }
    if (e.pause > 0) { e.pause--; stats.bypass++; return original.call(this, renderer, src, camera, parentMatrix); }
    if (sync(e, cb)) {
      if (e.ops === null) {
        // Identical, but only within the frame it was copied in (a second camera, a shared mask): not settled yet.
        if (e.frame === loop.frame) { stats.unsettled++; return original.call(this, renderer, src, camera, parentMatrix); }
        if (e.declined === null) {
          const why = validate(cb);
          if (why) decline(e, why);
          else {
            const ops = compile(e.cmds, Earcut);
            if (ops === null) decline(e, 'too-many-points');
            else { e.ops = ops; e.replays = 0; stats.compiles++; stats.points += ops.points; }
          }
        }
        if (e.ops === null) { stats.misses++; return original.call(this, renderer, src, camera, parentMatrix); }
      }
      // a compile has paid for itself once its geometry is replayed twice: only then is the miss streak forgiven
      if (++e.replays >= 2) { e.misses = 0; e.backoff = 0; }
      stats.hits++;
      return replay(renderer, src, camera, parentMatrix, e.ops);
    }
    // Changed: Phaser's renderer, untouched. A buffer that keeps changing stops being compared for a while.
    drop(e); e.declined = null; e.frame = loop.frame; e.replays = 0; stats.misses++;
    if (++e.misses >= BACKOFF_AFTER) { e.backoff = Math.min(BACKOFF_MAX, e.backoff ? e.backoff * 2 : 4); e.pause = e.backoff; e.misses = 0; e.cmds.length = 0; }
    return original.call(this, renderer, src, camera, parentMatrix);
  };
  wrapped.__crixGfx = true;
  const wrappedPreDestroy = function () {
    const e = active ? cache.get(this) : undefined;
    if (e !== undefined) forget(this, e);
    return originalPreDestroy.call(this);
  };
  G.renderWebGL = wrapped;
  G.preDestroy = wrappedPreDestroy;
  installed = { G, original, originalPreDestroy, wrapped, wrappedPreDestroy, off: () => { active = false; } };
  globalThis.__crixGfxCache = gfxCacheStats;   // diagnostics for the lab and the recorder; only while installed
  game.events?.once?.('destroy', uninstallGfxCache);
  return true;
}

export function uninstallGfxCache() {
  if (!installed) return;
  const I = installed;
  I.off();   // our wrappers become pass-throughs, wherever they sit in a chain
  // restore a prototype method only if it is still ours: a wrapper installed later keeps working (it calls ours)
  if (I.G.renderWebGL === I.wrapped) I.G.renderWebGL = I.original;
  if (I.G.preDestroy === I.wrappedPreDestroy) I.G.preDestroy = I.originalPreDestroy;
  installed = null;
  delete globalThis.__crixGfxCache;
}
