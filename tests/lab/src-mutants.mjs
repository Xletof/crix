// SOURCE MUTANTS — deliberately broken versions of a candidate's REAL source, built as their own artifacts
// (tests/exp/identity.mjs buildPatched; `--base=mutant:<name>`). A judge that cannot reject one of these cannot see
// that class of defect. Each patch must match exactly once, or the mutant build is refused.
const F = 'src/systems/gfxCache.js';
export const SRC_MUTANTS = {
  // never invalidates after the first copy: replays geometry the game has since changed
  'gfx-stale': { why: 'stale cache', patches: [{ file: F, find: '    const a = e.cmds, n = cb.length;\n    let i = 0;\n', replace: '    const a = e.cmds, n = cb.length;\n    if (a.length) return true;\n    let i = 0;\n' }] },
  // compares only the first 8 entries: a change further into the buffer is missed
  'gfx-prefix': { why: 'incomplete comparison', patches: [{ file: F, find: '      for (; i < n; i++) if (!Object.is(a[i], cb[i])) break;\n      if (i === n) return true;', replace: '      for (; i < Math.min(n, 8); i++) if (!Object.is(a[i], cb[i])) break;\n      if (i === Math.min(n, 8)) return true;' }] },
  // treats -0 and +0 as equal (the review finding the prototype fixed)
  'gfx-negzero': { why: 'signed zero', patches: [{ file: F, find: '      for (; i < n; i++) if (!Object.is(a[i], cb[i])) break;', replace: '      for (; i < n; i++) if (a[i] !== cb[i]) break;' }] },
  // ignores camera and object alpha in tints
  'gfx-alpha': { why: 'alpha', patches: [{ file: F, find: '    const alpha = camera.alpha * src.alpha;', replace: '    const alpha = 1;' }] },
  // drops the last triangle of every cached fill
  'gfx-droptri': { why: 'geometry', patches: [{ file: F, find: '  for (let index = 0; index < idx.length; index += 3) {', replace: '  for (let index = 0; index < idx.length - 3; index += 3) {' }] },
  // moves one cached vertex by 1e-6 px (sub-pixel: pixels may not see it, the GL stream must)
  'gfx-eps': { why: 'arithmetic', patches: [{ file: F, find: 'const x0 = flat[p0], y0 = flat[p0 + 1]', replace: 'const x0 = flat[p0] + 1e-6, y0 = flat[p0 + 1]' }] },
  // accepts SAVE / RESTORE and ignores them (Phaser shares one matrix stack across all Graphics)
  'gfx-save': { why: 'unsupported command accepted', patches: [
    { file: F, find: '  [C.TRANSLATE, 2], [C.SCALE, 2]', replace: '  [C.SAVE, 0], [C.RESTORE, 0], [C.TRANSLATE, 2], [C.SCALE, 2]' },
    { file: F, find: '      case C.ROTATE: ops.push({ k: C.ROTATE, v: [commands[++cmdIndex]] }); break;\n      default:', replace: '      case C.ROTATE: ops.push({ k: C.ROTATE, v: [commands[++cmdIndex]] }); break;\n      case C.SAVE: case C.RESTORE: break;\n      default:' }] },
  // replays through a custom pipeline whose batchFillPath is not MultiPipeline's
  'gfx-pipeline': { why: 'pipeline eligibility', patches: [{ file: F, find: 'if (!src.pipeline || src.pipeline.batchFillPath !== nativeFillPath)', replace: 'if (!src.pipeline)' }] },
  // ── game-behaviour mutants for negative controls of browser suites (tests/exp/suite-mutant.mjs) ──
  // the Shock Captain's death no longer takes his own Arc Grenade field with him
  'captain-keeps-field': { why: 'ownership cleanup removed', patches: [{ file: 'src/entities/ShockCaptain.js', find: '    this._clearPlan();\n    this._dropGrenade();\n    this._endStep();\n    return super.die(...args);', replace: '    this._clearPlan();\n    this._endStep();\n    return super.die(...args);' }] },
  // his death sweeps EVERY hazard in the room, other Captains' fields included
  'captain-sweeps-all': { why: 'over-removal', patches: [{ file: 'src/entities/ShockCaptain.js', find: '    this._clearPlan();\n    this._dropGrenade();\n    this._endStep();\n    return super.die(...args);', replace: '    this._clearPlan();\n    this._dropGrenade();\n    this.scene.clearHazards?.();\n    this._endStep();\n    return super.die(...args);' }] },
};
