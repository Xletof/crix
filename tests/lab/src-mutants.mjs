// SOURCE MUTANTS — deliberately broken versions of a candidate's REAL source, built as their own artifacts
// (tests/exp/identity.mjs buildPatched; `--base=mutant:<name>`). A judge that cannot reject one of these cannot see
// that class of defect. Each patch must match exactly once, or the mutant build is refused.
const F = 'src/systems/gfxCache.js', R = 'src/systems/perfRecorder.js', X = 'src/systems/perfExport.js', TR = 'src/systems/texRaster.js', FA = 'src/systems/floorAhead.js';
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
  // ── recorder v2 mutants: each reintroduces one defect of EFI's v1 or of the first v2 cut (the recorder review);
  //    tests/lab/perf-recorder-check.mjs must fail on every one ──
  // v1 pairing: an interval closes the record AFTER the one whose span it is
  'perf-pairing': { why: 'interval paired with the wrong record', patches: [{ file: R, find: '      if (open) close(t, game.loop.rawDelta || 0);', replace: '      if (open) close(t, globalThis.__mutLastRaw || 0); globalThis.__mutLastRaw = game.loop.rawDelta || 0;' }] },
  // first v2 cut: records closed at postrender, so work done BETWEEN frames (touch handlers, the uploads and audio
  // they cause) is booked to the next frame instead of the interval that contains it
  'perf-between': { why: 'between-frame work booked to the next frame', patches: [
    { file: R, find: '  const onPostRender = () => { const t = now(); ren = t - tR0;', replace: '  const onPostRender = () => { const t = now(); ren = t - tR0; globalThis.__mutHold = [fUploads, fUpBytes, fAudio, fIns, fInMs]; fUploads = 0; fUpBytes = 0; fAudio = 0; fIns = 0; fInMs = 0;' },
    { file: R, find: '      if (open) close(t, game.loop.rawDelta || 0);\n      open = true; recHidden = hiddenAt !== null;\n      fDraws = 0; fUploads = 0; fUpBytes = 0; fAudio = 0; fIns = 0; fInMs = 0; upd = 0; ren = 0; recOwn = 0;', replace: '      const carry = [fUploads, fUpBytes, fAudio, fIns, fInMs];\n      [fUploads, fUpBytes, fAudio, fIns, fInMs] = globalThis.__mutHold || [0, 0, 0, 0, 0];\n      if (open) close(t, game.loop.rawDelta || 0);\n      open = true; recHidden = hiddenAt !== null;\n      fDraws = 0; [fUploads, fUpBytes, fAudio, fIns, fInMs] = carry; upd = 0; ren = 0; recOwn = 0;' }] },
  // v1 rates: fps over the session's wall-clock seconds, not the category's own measured seconds
  'perf-rate-wall': { why: 'wrong rate denominator', patches: [{ file: R, find: 'fps: C.seconds > 0 ? r1(C.frames / C.seconds) : null,', replace: 'fps: C.seconds > 0 ? r1(C.frames / ((performance.now() - S.t0) / 1000)) : null,' }] },
  // v1 reset: a new id, but the histograms, counters and series of the old session carry on
  'perf-reset-partial': { why: 'reset not a fresh session', patches: [{ file: R, find: '    S = newSession(now()); open = false;', replace: '    S.id = newSession(now()).id; open = false;' }] },
  // hidden-page records counted as ordinary frames
  'perf-hidden': { why: 'interrupted record not excluded', patches: [{ file: R, find: '    if (recHidden) { S.interrupted.n++; return; }', replace: '    if (false) { S.interrupted.n++; return; }' }] },
  // first v2 cut: hidden seconds read from the spanning interval, which Phaser's resume() has already reset
  'perf-hidden-delta': { why: 'hidden time from a reset delta', patches: [
    { file: R, find: '    if (recHidden) { S.interrupted.n++; return; }', replace: '    if (recHidden) { S.interrupted.n++; S.interrupted.seconds += interval / 1000; return; }' },
    { file: R, find: '    else if (hiddenAt !== null) { S.interrupted.seconds += (t - hiddenAt) / 1000; hiddenAt = null; }', replace: '    else if (hiddenAt !== null) { hiddenAt = null; }' }] },
  // percentiles report the bin's upper edge even above the observed maximum (p50 16.75 for a constant 16.67)
  'perf-pct-uncapped': { why: 'percentile above the maximum', patches: [{ file: R, find: 'return +Math.min(edge, h.max).toFixed(2);', replace: 'return +edge.toFixed(2);' }] },
  // a restart's first room (replacing the previous run's roomSpec) counted as a room change
  'perf-restart-room': { why: 'restart counted as a room change', patches: [{ file: R, find: 'if (room && lastRoom && !runStarting) S.events.roomChanges++;', replace: 'if (room && lastRoom) S.events.roomChanges++;' }] },
  // the context carries the wave OBJECT (the first v2 cut serialised GameScene._wave into every slow entry)
  'perf-wave-object': { why: 'game object in the context', patches: [{ file: R, find: "    cWave = typeof gs._waveIdx === 'number' ? gs._waveIdx : null;", replace: '    cWave = gs._wave ?? null;' }] },
  // touch / mouse handling not timed: between-frame input work disappears into "unaccounted"
  'perf-input-unwrapped': { why: 'input not measured', patches: [{ file: R, find: '  wrapGL(); wrapAudio(); wrapInput();', replace: '  wrapGL(); wrapAudio();' }] },
  // every store rewrites the session even when nothing new was recorded
  'perf-store-always': { why: 'store not gated on new records', patches: [{ file: X, find: '    if (id === storedId && ver === storedVersion) return false;          // nothing new since the last store\n', replace: '' }] },
  // Share offers only application/json, which Android's share sheet refuses (the phone then gets no share at all)
  'perf-btn-lag': { why: 'PERF DATA outlives the menu by a timer tick', patches: [{ file: R, find: "    if ((cat === 'play' || cat === 'transition') && uiPlaying) uiPlaying();   // hide PERF DATA the moment play resumes\n", replace: '' }] },
  'perf-eng-meta': { why: 'the export cannot show which candidate ran', patches: [{ file: R, find: 'meta: { ...meta, eng: engine, ua:', replace: 'meta: { ...meta, ua:' }] },
  'perf-gfx-page': { why: 'gfx counters per page, not per session', patches: [{ file: R, find: '      for (const k of GFX_COUNTERS) d[k] = g[k] - (S.gfx0[k] || 0);', replace: '      for (const k of GFX_COUNTERS) d[k] = g[k];' }] },
  'perf-share-json-only': { why: 'no Android share', patches: [{ file: X, find: "[[fileName(rep), 'application/json'], [fileName(rep).replace(/\\.json$/, '.json.txt'), 'text/plain']]", replace: "[[fileName(rep), 'application/json']]" }] },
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
  // a trace's role-less blue hint copy is left behind (only the mass is cleaned up): a frozen ghost behind him.
  // The step-FX role filter alone missed it (EFI-2 review finding 1)
  'captain-hint-sticks': { why: 'trace hint left behind', patches: [{ file: 'src/entities/ShockCaptain.js', find: '      if (!u || !this.alive) {\n        for (const [o] of parts) { this._dropFx(o); o.destroy(); }\n        return;', replace: '      if (!u || !this.alive) {\n        this._dropFx(mass); mass.destroy();\n        return;' }] },
  'captel-one-super': { why: 'instrument miscounts Supers', patches: [{ file: 'src/systems/CaptainTelemetry.js', find: '    S.shots.superCasts++;', replace: '    if (S.shots.superCasts === 0) S.shots.superCasts++;' }] },
  // the Shock Captain's death no longer takes his own Arc Grenade field with him
  'captain-keeps-field': { why: 'ownership cleanup removed', patches: [{ file: 'src/entities/ShockCaptain.js', find: '    this._clearPlan();\n    this._dropGrenade();\n    this._endStep();\n    return super.die(...args);', replace: '    this._clearPlan();\n    this._endStep();\n    return super.die(...args);' }] },
  // his death sweeps EVERY hazard in the room, other Captains' fields included
  // his death leaves an owner-less field behind (a death discharge that outlives him): the owner filter alone misses
  // it; the repaired §2(a) counts hazards made at his death that no living actor owns (EFI-2 review finding 4)
  'captain-death-orphan': { why: 'owner-less field outlives him', patches: [{ file: 'src/entities/ShockCaptain.js', find: '    this._clearPlan();\n    this._dropGrenade();\n    this._endStep();\n    return super.die(...args);', replace: '    this._clearPlan();\n    this._dropGrenade();\n    this.scene.spawnArcGrenade?.({ ...this.def.grenade, x: this.x, y: this.y, tx: this.x, ty: this.y, owner: null });\n    this._endStep();\n    return super.die(...args);' }] },
  // the room sweep misses arc grenades (they stay on the list, alive): the contract smoke-arcgrenade's room-sweep
  // check guards (EFI-2 repair of that check)
  'sweep-skips-nades': { why: 'room sweep misses arc fields', patches: [{ file: 'src/systems/Hazard.js', find: '    live.splice(0).forEach((h) => h.destroy());', replace: '    const keep = live.filter((h) => h instanceof ArcGrenade); live.splice(0).forEach((h) => { if (!(h instanceof ArcGrenade)) h.destroy(); }); live.push(...keep);' }] },
  // the sweep leaves a residual field behind, owned by the swept field's own (living) Captain (reviews.md §8)
  'sweep-defers-residual': { why: 'room sweep leaves a field behind, made a tick later', patches: [{ file: 'src/systems/Hazard.js', find: '    live.splice(0).forEach((h) => h.destroy());', replace: '    const was = live.splice(0); was.forEach((h) => h.destroy()); const g = was.find((h) => h instanceof ArcGrenade); if (g) scene.time.delayedCall(1, () => live.push(new ArcGrenade(scene, { x: g.x, y: g.y, tx: g.x, ty: g.y, owner: g.owner })));' }] },
  'sweep-spawns-residual': { why: 'room sweep leaves a field behind', patches: [{ file: 'src/systems/Hazard.js', find: '    live.splice(0).forEach((h) => h.destroy());', replace: '    const was = live.splice(0); was.forEach((h) => h.destroy()); const g = was.find((h) => h instanceof ArcGrenade); if (g) live.push(new ArcGrenade(scene, { x: g.x, y: g.y, tx: g.x, ty: g.y, owner: g.owner }));' }] },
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
  // ── eng=tex / eng=floor (perf-tex) ──
  // the block size ignores widths and heights: a 2-pixel-wide line on a 4-pixel grid is lost or doubled
  'tex-gcd': { why: 'block size not checked against every edge', patches: [{ file: TR, find: 'if (g > 1 && (x % g || y % g || w % g || h % g)) g = this.g = gcd(gcd(gcd(gcd(g, x), y), w), h);', replace: 'if (g > 1 && (x % g || y % g)) g = this.g = gcd(gcd(g, x), y);' }] },
  // clearRect paints the current colour instead of transparency
  'tex-clear': { why: 'clearRect recorded as a fill', patches: [{ file: TR, find: 'y1 - y, colour ? 0 : this._c);', replace: 'y1 - y, this._c);' }] },
  // red and blue swapped
  'tex-bgr': { why: 'colour channel order', patches: [{ file: TR, find: '((n & 0xff) << 16) | (n & 0xff00) | (n >> 16)', replace: '(n & 0xff) | (n & 0xff00) | ((n >> 16) << 16)' }] },
  // what was recorded before a gradient or an alpha colour is lost when the texture falls back to a real canvas
  'tex-demote': { why: 'fallback drops the recorded image', patches: [{ file: TR, find: 'if (!this._snap && !blankSoFar) paint(this, ctx);', replace: '' }] },
  // a canvas is uploaded once and its later redraws never reach the GPU (texts freeze)
  'tex-stale': { why: 'coalesced upload lost', patches: [{ file: TR, find: 'texStats.uploads++; process.call(w);', replace: 'if (w.__up) return; w.__up = true; texStats.uploads++; process.call(w);' }] },
  // the prepared floor draws one random value fewer than the painter would have: the fight changes
  'floor-draws': { why: 'random stream shifted by one', patches: [{ file: FA, find: 'for (let i = 0; i < f.draws; i++) Math.random();', replace: 'for (let i = 1; i < f.draws; i++) Math.random();' }] },
};
