// ISOLATED PROTOTYPE — Graphics geometry cache for Phaser 3.90.0 (not installed by the game; the lab injects it).
//
// Problem (measured, tests/lab/gfx-census.mjs): Phaser's GraphicsWebGLRenderer re-interprets every visible
// Graphics' command buffer on every render. Each ARC becomes ~101 `new Point` (iterStep 0.01 regardless of
// radius; a rounded rect is four arcs), each fillPath is re-triangulated by Earcut (which allocates a linked
// list per call), each strokePath walks its points again. 84% of Graphics renders in the approved B2-R10 fight
// re-process a command buffer identical to the previous render.
//
// Technique: memoise the PURE part of the renderer and re-execute the IMPURE part exactly.
//   pure   — path construction from the command buffer (points depend only on the commands), and Earcut's
//            triangle indices (a pure function of the flat point array).
//   impure — tints (depend on camera.alpha * src.alpha), matrices (transform, camera, parent), and every
//            pipeline call (batchTri / batchQuad / batchFillRect / batchStrokePath / flushes).
// A Graphics' compiled op list is reused while its command buffer is element-for-element identical to the
// buffer it was compiled from. It is compiled only after the buffer has been identical for two consecutive
// renders, so geometry that changes every frame never pays for compilation (it renders through Phaser's own
// renderer, untouched) — but it does still pay one buffer compare and one buffer copy (slice) per render, which
// is the prototype's overhead on dynamic Graphics (review correction, EFI). Every pipeline method is called with the same arguments, in the same order, as Phaser
// would call it, so the WebGL command stream must be byte-identical: the lab's GL-stream judge checks this.
//
// Memory: the cache lives on the Graphics object (src.__gc) and dies with it; no global map, no GPU resource,
// nothing to restore on context loss. Bound per object: one copy of its command buffer, its points and indices.
//
// Installer is self-contained (it is serialised into the page): (Phaser, opts) => void.
export function gfxCacheInstaller(P, opts) {
  if (P.VERSION !== '3.90.0') { window.__gcErr = 'gfxCache: built for Phaser 3.90.0, found ' + P.VERSION; return; }
  const G = P.GameObjects.Graphics.prototype;
  const original = G.renderWebGL;
  const GetCalcMatrix = P.GameObjects.GetCalcMatrix;
  const TransformMatrix = P.GameObjects.Components.TransformMatrix;
  const Earcut = P.Geom.Polygon.Earcut;
  const getTint = P.Renderer.WebGL.Utils.getTintAppendFloatAlpha;
  // Phaser 3.90.0 src/gameobjects/graphics/Commands.js
  const ARC = 0, BEGIN_PATH = 1, CLOSE_PATH = 2, FILL_RECT = 3, LINE_TO = 4, MOVE_TO = 5, LINE_STYLE = 6, FILL_STYLE = 7,
    FILL_PATH = 8, STROKE_PATH = 9, FILL_TRIANGLE = 10, STROKE_TRIANGLE = 11, SAVE = 14, RESTORE = 15, TRANSLATE = 16,
    SCALE = 17, ROTATE = 18, GRADIENT_FILL_STYLE = 21, GRADIENT_LINE_STYLE = 22;
  const stats = window.__gcStats = { hit: 0, miss: 0, compiled: 0, bypass: 0 };
  const Point = function (x, y, width) { this.x = x; this.y = y; this.width = width; };
  const Path = function (x, y, width) { this.points = []; this.pointsLength = 1; this.points[0] = new Point(x, y, width); };

  // ── compile: run GraphicsWebGLRenderer's path logic, emitting ops instead of pipeline calls ──
  // Op codes: 'f' fill paths, 's' stroke paths, and every non-path command re-emitted with its arguments.
  function compile(commands) {
    const ops = [];
    let lineWidth = 1;
    let tx = 0, ty = 0, ta = 0;
    const iterStep = 0.01, PI2 = Math.PI * 2;
    const path = [];
    let pathOpen = true, lastPath = null;
    let x, y;
    for (let cmdIndex = 0; cmdIndex < commands.length; cmdIndex++) {
      const cmd = commands[cmdIndex];
      switch (cmd) {
        case BEGIN_PATH: path.length = 0; lastPath = null; pathOpen = true; break;
        case CLOSE_PATH:
          pathOpen = false;
          if (lastPath && lastPath.points.length) lastPath.points.push(lastPath.points[0]);
          break;
        case FILL_PATH: {
          const subs = [];
          for (let p = 0; p < path.length; p++) {
            const pts = path[p].points, flat = new Array(pts.length * 2);
            for (let i = 0; i < pts.length; i++) { flat[i * 2] = pts[i].x; flat[i * 2 + 1] = pts[i].y; }
            subs.push({ flat, idx: Earcut(flat) });
          }
          ops.push({ k: 'f', subs });
          break;
        }
        case STROKE_PATH: {
          const subs = [];
          for (let p = 0; p < path.length; p++) subs.push(path[p].points.slice());
          ops.push({ k: 's', subs, open: pathOpen });
          break;
        }
        case LINE_STYLE: {
          lineWidth = commands[++cmdIndex];
          ops.push({ k: LINE_STYLE, w: lineWidth, c: commands[++cmdIndex], a: commands[++cmdIndex] });
          break;
        }
        case FILL_STYLE: ops.push({ k: FILL_STYLE, c: commands[++cmdIndex], a: commands[++cmdIndex] }); break;
        case GRADIENT_FILL_STYLE: {
          const v = []; for (let i = 0; i < 8; i++) v.push(commands[++cmdIndex]);
          ops.push({ k: GRADIENT_FILL_STYLE, v });
          break;
        }
        case GRADIENT_LINE_STYLE: {
          lineWidth = commands[++cmdIndex];
          const v = [lineWidth]; for (let i = 0; i < 5; i++) v.push(commands[++cmdIndex]);
          ops.push({ k: GRADIENT_LINE_STYLE, v });
          break;
        }
        case ARC: {
          let iteration = 0;
          x = commands[++cmdIndex]; y = commands[++cmdIndex];
          const radius = commands[++cmdIndex];
          const startAngle = commands[++cmdIndex];
          let endAngle = commands[++cmdIndex];
          const anticlockwise = commands[++cmdIndex];
          const overshoot = commands[++cmdIndex];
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
            tx = x + Math.cos(ta) * radius;
            ty = y + Math.sin(ta) * radius;
            lastPath.points.push(new Point(tx, ty, lineWidth));
            iteration += iterStep;
          }
          ta = endAngle + startAngle;
          tx = x + Math.cos(ta) * radius;
          ty = y + Math.sin(ta) * radius;
          lastPath.points.push(new Point(tx, ty, lineWidth));
          break;
        }
        case FILL_RECT: ops.push({ k: FILL_RECT, v: [commands[++cmdIndex], commands[++cmdIndex], commands[++cmdIndex], commands[++cmdIndex]] }); break;
        case FILL_TRIANGLE: case STROKE_TRIANGLE: {
          const v = []; for (let i = 0; i < 6; i++) v.push(commands[++cmdIndex]);
          ops.push({ k: cmd, v });
          break;
        }
        case LINE_TO:
          if (lastPath !== null) lastPath.points.push(new Point(commands[++cmdIndex], commands[++cmdIndex], lineWidth));
          else { lastPath = new Path(commands[++cmdIndex], commands[++cmdIndex], lineWidth); path.push(lastPath); }
          break;
        case MOVE_TO: lastPath = new Path(commands[++cmdIndex], commands[++cmdIndex], lineWidth); path.push(lastPath); break;
        case SAVE: case RESTORE: ops.push({ k: cmd }); break;
        case TRANSLATE: case SCALE: ops.push({ k: cmd, v: [commands[++cmdIndex], commands[++cmdIndex]] }); break;
        case ROTATE: ops.push({ k: ROTATE, v: [commands[++cmdIndex]] }); break;
      }
    }
    return ops;
  }

  // MultiPipeline.batchFillPath with Earcut's (pure) result supplied: identical arithmetic, identical calls.
  function fillCached(pipeline, flat, idx, currentMatrix, parentMatrix) {
    pipeline.renderer.pipelines.set(pipeline);
    const calcMatrix = pipeline.calcMatrix;
    if (parentMatrix) parentMatrix.multiply(currentMatrix, calcMatrix);
    const tintTL = pipeline.fillTint.TL, tintTR = pipeline.fillTint.TR, tintBL = pipeline.fillTint.BL;
    const n = M === 'droptri' ? idx.length - 3 : idx.length;
    for (let index = 0; index < n; index += 3) {
      const p0 = idx[index + 0] * 2, p1 = idx[index + 1] * 2, p2 = idx[index + 2] * 2;
      const x0 = flat[p0 + 0] + (M === 'eps' && index === 0 ? 1e-6 : 0), y0 = flat[p0 + 1], x1 = flat[p1 + 0], y1 = flat[p1 + 1], x2 = flat[p2 + 0], y2 = flat[p2 + 1];
      const tx0 = calcMatrix.getX(x0, y0), ty0 = calcMatrix.getY(x0, y0);
      const tx1 = calcMatrix.getX(x1, y1), ty1 = calcMatrix.getY(x1, y1);
      const tx2 = calcMatrix.getX(x2, y2), ty2 = calcMatrix.getY(x2, y2);
      pipeline.batchTri(null, tx0, ty0, tx1, ty1, tx2, ty2, 0, 0, 1, 1, tintTL, tintTR, tintBL, 2);
    }
  }

  const matrixStack = [];
  const tempMatrix = new TransformMatrix();

  function replay(renderer, src, camera, parentMatrix, ops) {
    camera.addToRenderList(src);
    const pipeline = renderer.pipelines.set(src.pipeline, src);
    renderer.pipelines.preBatch(src);
    const calcMatrix = GetCalcMatrix(src, camera, parentMatrix).calc;
    const currentMatrix = tempMatrix.loadIdentity();
    const alpha = M === 'alpha' ? 1 : camera.alpha * src.alpha;
    let lineWidth = 1;
    const fillTint = pipeline.fillTint, strokeTint = pipeline.strokeTint;
    for (let i = 0; i < ops.length; i++) {
      const op = ops[i];
      switch (op.k) {
        case 'f': for (let p = 0; p < op.subs.length; p++) fillCached(pipeline, op.subs[p].flat, op.subs[p].idx, currentMatrix, calcMatrix); break;
        case 's': for (let p = 0; p < op.subs.length; p++) pipeline.batchStrokePath(op.subs[p], lineWidth, op.open, currentMatrix, calcMatrix); break;
        case LINE_STYLE: {
          lineWidth = op.w;
          const t = getTint(op.c, op.a * alpha);
          strokeTint.TL = t; strokeTint.TR = t; strokeTint.BL = t; strokeTint.BR = t;
          break;
        }
        case FILL_STYLE: {
          const t = getTint(op.c, op.a * alpha);
          fillTint.TL = t; fillTint.TR = t; fillTint.BL = t; fillTint.BR = t;
          break;
        }
        case GRADIENT_FILL_STYLE: {
          const v = op.v;
          const aTL = v[0] * alpha, aTR = v[1] * alpha, aBL = v[2] * alpha, aBR = v[3] * alpha;
          fillTint.TL = getTint(v[4], aTL); fillTint.TR = getTint(v[5], aTR); fillTint.BL = getTint(v[6], aBL); fillTint.BR = getTint(v[7], aBR);
          break;
        }
        case GRADIENT_LINE_STYLE: {
          const v = op.v; lineWidth = v[0];
          const a = v[1] * alpha;
          strokeTint.TL = getTint(v[2], a); strokeTint.TR = getTint(v[3], a); strokeTint.BL = getTint(v[4], a); strokeTint.BR = getTint(v[5], a);
          break;
        }
        case FILL_RECT: pipeline.batchFillRect(op.v[0], op.v[1], op.v[2], op.v[3], currentMatrix, calcMatrix); break;
        case FILL_TRIANGLE: pipeline.batchFillTriangle(op.v[0], op.v[1], op.v[2], op.v[3], op.v[4], op.v[5], currentMatrix, calcMatrix); break;
        case STROKE_TRIANGLE: pipeline.batchStrokeTriangle(op.v[0], op.v[1], op.v[2], op.v[3], op.v[4], op.v[5], lineWidth, currentMatrix, calcMatrix); break;
        case SAVE: matrixStack.push(currentMatrix.copyToArray()); break;
        case RESTORE: currentMatrix.copyFromArray(matrixStack.pop()); break;
        case TRANSLATE: currentMatrix.translate(op.v[0], op.v[1]); break;
        case SCALE: currentMatrix.scale(op.v[0], op.v[1]); break;
        case ROTATE: currentMatrix.rotate(op.v[0]); break;
      }
    }
    renderer.pipelines.postBatch(src);
  }

  // opts.mutate: DELIBERATELY BROKEN variants, used only to prove the lab's judges reject a wrong cache.
  //   stale  — never invalidate after the first compile (reuses geometry the game has since changed)
  //   alpha  — ignore the object/camera alpha in tints
  //   droptri — skip the last triangle of every cached fill
  //   eps    — shift one cached fill vertex by 1e-6 px (sub-pixel: pixels may not see it, the GL stream must)
  const M = (opts && opts.mutate) || null;
  // Object.is, not !==: +0 and -0 compare equal under !== but can produce different float bytes downstream
  // (e.g. Math.sin(-0) in Phaser's arc path), so a sign flip must count as a change (review finding, EFI)
  const same = M === 'stale' ? (a, b) => true : (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false; return true; };

  G.renderWebGL = function (renderer, src, camera, parentMatrix) {
    const cb = src.commandBuffer;
    if (cb.length === 0) return;   // Phaser's own early-out (nothing added to the render list)
    let rec = src.__gc;
    if (rec && same(rec.cmds, cb)) {
      if (!rec.ops) { rec.ops = compile(rec.cmds); stats.compiled++; }
      stats.hit++;
      return replay(renderer, src, camera, parentMatrix, rec.ops);
    }
    // changed (or first render): Phaser's renderer, untouched; remember the buffer for the next comparison
    if (!rec) rec = src.__gc = { cmds: null, ops: null };
    rec.cmds = cb.slice(); rec.ops = null;
    stats.miss++;
    return original.call(this, renderer, src, camera, parentMatrix);
  };
  window.__gcInstalled = true;
}
