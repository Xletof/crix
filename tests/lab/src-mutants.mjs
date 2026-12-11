// SOURCE MUTANTS — deliberately broken versions of a candidate's REAL source, built as their own artifacts
// (tests/exp/identity.mjs buildPatched; `--base=mutant:<name>`). A judge that cannot reject one of these cannot see
// that class of defect. Each patch must match exactly once, or the mutant build is refused.
const F = 'src/systems/gfxCache.js', R = 'src/systems/perfRecorder.js';
export const SRC_MUTANTS = {
  // never invalidates after the first copy: replays geometry the game has since changed
  'gfx-stale': { why: 'stale cache', patches: [{ file: F, find: '    const a = e.cmds, n = cb.length;\n    let i = 0;\n', replace: '    const a = e.cmds, n = cb.length;\n    if (a.length) return true;\n    let i = 0;\n' }] },
  // compares only the first 8 entries: a change further into the buffer is missed
  'gfx-prefix': { why: 'incomplete comparison', patches: [{ file: F, find: '      for (; i < n; i++) if (!Object.is(a[i], cb[i])) break;\n      if (i === n) return true;', replace: '      for (; i < Math.min(n, 8); i++) if (!Object.is(a[i], cb[i])) break;\n      if (i === Math.min(n, 8)) return true;' }] },
  // treats -0 and +0 as equal. EQUIVALENT MUTANT in Phaser 3.90 (EFI-2 review): every vertex passes through a matrix
  // whose translation is +0 or non-zero, and +0 + -0 = +0; tints go through |0. Kept to document that, not as coverage.
  'gfx-negzero': { why: 'signed zero', expect: 'equivalent', patches: [{ file: F, find: '      for (; i < n; i++) if (!Object.is(a[i], cb[i])) break;', replace: '      for (; i < n; i++) if (a[i] !== cb[i]) break;' }] },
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
  'gfx-pipeline': { why: 'pipeline eligibility (fill)', patches: [{ file: F, find: 'if (!pl || pl.batchFillPath !== nativeFillPath || pl.batchStrokePath !== nativeStrokePath)', replace: 'if (!pl || pl.batchStrokePath !== nativeStrokePath)' }] },
  // replays through a custom pipeline whose batchStrokePath is not MultiPipeline's (it receives cached point arrays)
  'gfx-strokeguard': { why: 'pipeline eligibility (stroke)', patches: [{ file: F, find: 'if (!pl || pl.batchFillPath !== nativeFillPath || pl.batchStrokePath !== nativeStrokePath)', replace: 'if (!pl || pl.batchFillPath !== nativeFillPath)' }] },
  // compiles on the second identical RENDER instead of after a frame boundary (cost regression only: output must stay
  // identical, so the judges must ACCEPT it; the stats show it compiling every frame for a twice-rendered object)
  'gfx-noframe': { why: 'frame-boundary rule removed (cost only)', expect: 'equivalent', patches: [{ file: F, find: '        if (e.frame === loop.frame) {', replace: '        if (false) {' }] },
  // ── recorder v2 mutants: each reintroduces one EFI v1 defect; tests/lab/perf-recorder-check.mjs must fail on it ──
  // v1 pairing: frame N's interval paired with frame N's own work (instead of the work that preceded it)
  'perf-pairing': { why: 'interval paired with the wrong frame', patches: [{ file: R, find: '    const interval = game.loop.rawDelta || 0;', replace: '    const interval = globalThis.__mutLastRaw || 0; globalThis.__mutLastRaw = game.loop.rawDelta || 0;' }] },
  // v1 rates: fps over the session's wall-clock seconds, not the category's own measured seconds
  'perf-rate-wall': { why: 'wrong rate denominator', patches: [{ file: R, find: 'fps: C.seconds > 0 ? r1(C.frames / C.seconds) : null,', replace: 'fps: C.seconds > 0 ? r1(C.frames / ((performance.now() - S.t0) / 1000)) : null,' }] },
  // v1 reset: a new id, but the histograms, counters and series of the old session carry on
  'perf-reset-partial': { why: 'reset not a fresh session', patches: [{ file: R, find: '  const reset = () => { S = newSession(now());', replace: '  const reset = () => { S.id = newSession(now()).id;' }] },
  // hidden-page intervals counted as ordinary frames
  'perf-hidden': { why: 'interrupted interval not excluded', patches: [{ file: R, find: '      if (hiddenSpan) { S.interrupted.n++', replace: '      if (false) { S.interrupted.n++' }] },
  // ── game-behaviour mutants for negative controls of browser suites (tests/exp/suite-mutant.mjs) ──
  // the Champion placement puts the Captain one slot EARLY (over a leading shield)
  'champion-slot-early': { why: 'placement slot', patches: [{ file: 'src/data/encounters.js', find: '  out[slot] = placement.champion;', replace: '  out[Math.max(0, slot - 1)] = placement.champion;' }] },
  // the Captain's armour-state sheet swap restarts the animation cycle instead of keeping the pose
  'captain-swap-restart': { why: 'pose not carried across the sheet swap', patches: [{ file: 'src/entities/ShockCaptain.js', find: '        if (wasPlaying) this.anims.setCurrentFrame(', replace: '        if (false) this.anims.setCurrentFrame(' }] },
  // the Arc Grenade field's tick removes half its authored damage
  'nade-tick-half': { why: 'tick damage', patches: [{ file: 'src/systems/Hazard.js', find: "        p.damage(this.damage, Math.atan2(p.y - this.y, p.x - this.x));\n        this.scene.fx?.burst?.(p.x, p.y, 'white', 4);", replace: "        p.damage(this.damage * 0.5, Math.atan2(p.y - this.y, p.x - this.x));\n        this.scene.fx?.burst?.(p.x, p.y, 'white', 4);" }] },
  // the Captain's step trace is never removed: its images stay up after the step. (A first version only stopped the
  // fade reaching 0; the catch removes a trace on the step's own clock anyway, so that mutant was EQUIVALENT and
  // passed — measured, docs/evidence/efi-2/raw/w5/.)
  'captain-trace-sticks': { why: 'step FX left behind', patches: [{ file: 'src/entities/ShockCaptain.js', find: '      if (!u || !this.alive) {\n        for (const [o] of parts) { this._dropFx(o); o.destroy(); }\n        return;', replace: '      if (!u || !this.alive) {\n        return;' }] },
  // the Captain telemetry counts only the first Super cast of a session
  'captel-one-super': { why: 'instrument miscounts Supers', patches: [{ file: 'src/systems/CaptainTelemetry.js', find: '    S.shots.superCasts++;', replace: '    if (S.shots.superCasts === 0) S.shots.superCasts++;' }] },
  // the Shock Captain's death no longer takes his own Arc Grenade field with him
  'captain-keeps-field': { why: 'ownership cleanup removed', patches: [{ file: 'src/entities/ShockCaptain.js', find: '    this._clearPlan();\n    this._dropGrenade();\n    this._endStep();\n    return super.die(...args);', replace: '    this._clearPlan();\n    this._endStep();\n    return super.die(...args);' }] },
  // his death sweeps EVERY hazard in the room, other Captains' fields included
  'captain-sweeps-all': { why: 'over-removal', patches: [{ file: 'src/entities/ShockCaptain.js', find: '    this._clearPlan();\n    this._dropGrenade();\n    this._endStep();\n    return super.die(...args);', replace: '    this._clearPlan();\n    this._dropGrenade();\n    this.scene.clearHazards?.();\n    this._endStep();\n    return super.die(...args);' }] },
  // `?eng=hudtext` ignores fonts: re-renders the hp readout only on a colour change, so a font that lands after the
  // HUD drew its first frame is never picked up (the readout keeps the fallback glyphs until the hp next changes)
  'hudtext-nofont': { why: 'late font not picked up', patches: [{ file: 'src/systems/HUD.js', find: "    const due = this.hpText.style.color !== color || fonts !== 'loaded' || sig !== this._hpFontSig;", replace: '    const due = this.hpText.style.color !== color;' }] },
  // `?eng=hudtext` without the font-event count: a font set change between two frames that both read status
  // 'loaded' and the same set size goes unseen
  'hudtext-noevents': { why: 'between-frame font load unseen', patches: [{ file: 'src/systems/HUD.js', find: '    const sig = `${fonts}|${ff?.size ?? 0}|${hudFontEvents()}|${hudGlRestores(this.game?.renderer)}`;', replace: '    const sig = `${fonts}|${ff?.size ?? 0}|${hudGlRestores(this.game?.renderer)}`;' }] },
  // `?eng=hudtext` without the WebGL-restore count: after a GPU reset that wiped the readout's canvas, the texture is
  // rebuilt blank and the readout stays blank until the hp changes (shipped: repaired on the next frame)
  'hudtext-norestore': { why: 'GPU reset leaves the readout blank', patches: [{ file: 'src/systems/HUD.js', find: '    const sig = `${fonts}|${ff?.size ?? 0}|${hudFontEvents()}|${hudGlRestores(this.game?.renderer)}`;', replace: '    const sig = `${fonts}|${ff?.size ?? 0}|${hudFontEvents()}`;' }] },
};
