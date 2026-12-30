// ── PERFORMANCE RECORDER v2 — `?perf=1` (overlay) / `?perf=2` (record only) ──────────────────────────────────
//
// Engineering candidate (EFI / EFI-2), opt-in and NOT a default. For measuring a build ON A HANDSET with no tools:
// play, open the Pause menu (or reach Game Over), press PERF DATA, Share or Download the JSON (systems/perfExport.js).
//
// THE CONTRACT (checked in tests/lab/ by the state / GL-stream / pixel judges and tests/lab/perf-recorder-check.mjs):
//   1. Flag OFF: nothing exists. No listener, no wrapper, no DOM, no timer, no storage.
//   2. Flag ON: the game is unchanged. Never Math.random, never a gameplay event emitted or listened to, never a
//      Phaser object created or drawn, never input read or consumed. Its only presence: listeners on the Game's own
//      step events (prestep / poststep / prerender / postrender); PURE wrappers (original arguments, original result,
//      original exceptions) on the WebGL context's draw and upload methods, on the Web Audio node factories, and on
//      the InputManager's touch / mouse entry points (instance properties over the prototype methods: they time the
//      call, nothing else); a `visibilitychange` DOM listener; READS of game fields for context. Every hook of its
//      own is in try/catch.
//   3. Bounded: fixed-size histograms, a capped slow-frame log, a capped per-second series. No network.
//   4. Cheap: no allocation per frame in steady state (records and context are reused; a slow frame or a per-second
//      row allocates its own entry), and its own time is measured and reported (`recorder`).
//
// MEASUREMENT DEFINITIONS (v2 corrects EFI's v1; docs/evidence/efi-2 §recorder):
//   RECORD           one per frame interval: from the start of frame k's step (prestep) to the start of frame k+1's.
//                    It holds frame k's update and render AND everything the page did before frame k+1 began: touch
//                    and mouse handlers (Phaser runs them inside the DOM event, between frames), texture uploads and
//                    audio nodes those handlers caused, timers. Its interval is game.loop.rawDelta read at frame
//                    k+1's start: the browser's time from frame k to frame k+1.
//                    `unaccountedMs` = interval − (update + render + input + recorder): time outside everything the
//                    record measured (GC, compositor, vsync wait, timers, other tabs). An association, never a cause.
//   CATEGORIES       each record is classified when it closes, from scene state only:
//                      play        Game scene running, not paused, not in a transition
//                      transition  the first 0.5 s (of frame intervals) after a run starts / restarts or the room
//                                  changes, and any frame while the Game scene is being built (room build, first-use
//                                  uploads and audio graph construction land here, visible, not discarded)
//                      paused      Game scene paused (Pause menu, upgrade draft)
//                      menu        no Game scene running (Title, Game Over)
//                      boot        before the Title first runs (Boot, Preload)
//   EXCLUDED         a record during which the page was hidden (app switch, call, lock) is not a frame of any category:
//                    it is counted under `excluded.interrupted.intervals`. The hidden TIME is measured from the
//                    visibilitychange timestamps (Phaser resets its delta on return, so no frame interval shows it).
//   RATES            per category, over that category's own measured seconds (the sum of its frame intervals):
//                    fps = frames / seconds, uploads / frame, audio nodes / second. Never over wall time since install.
//   RENDER           renderMs is MAIN-THREAD CPU time to build and submit the frame (prerender → postrender). It is not
//                    GPU execution time; no GPU timer is used (rarely exposed on phones).
//   TIMER            every time is performance.now(), whose resolution is the browser's (Safari ~1 ms, Chrome ~0.1 ms):
//                    `meta.timerResolutionMs` gives the step observed at install. Single-frame values are quantized.
//   HEAP             performance.memory where the browser exposes it (Chrome / Android), coarse (bucketed by the
//                    browser); null elsewhere (Safari).
//   RESET            reset() starts a genuinely new session: every histogram, counter, time origin, the per-second
//                    window, the open record, the slow logs, the recorder's own timing and the session id.
import { installPerfExport } from './perfExport.js';
import { engReport } from './engFlags.js';
import { gfxCacheStats } from './gfxCache.js';
import { texStats } from './texRaster.js';
import { leanBootStats } from './leanBoot.js';
import { floorStats } from './floorAhead.js';
import { frameClockStats } from './frameClock.js';
import { recoveryStats } from './gpuRecovery.js';
import { installGpuLog, gpuLog } from './gpuLog.js';

const BIN_MS = 0.25, MAX_MS = 250, NB = Math.ceil(MAX_MS / BIN_MS) + 1;   // 0.25 ms bins to 250 ms, then overflow
const SLOW_MS = 33.4, SECS_CAP = 900, TRANSITION_MS = 500;
const SLOW_FIRST = 50, SLOW_WORST = 100, SLOW_RECENT = 200;              // the slow log: first N, worst K, latest M
const GFX_COUNTERS = ['hits', 'misses', 'compiles', 'bypass', 'declined', 'pipelineFallback', 'oversize', 'unsettled'];
export const PERF_SCHEMA = 'crix-perf/2';
export const CATEGORIES = ['play', 'transition', 'paused', 'menu', 'boot'];
const TAGS = ['fire', 'super', 'brokenWings', 'dense', 'boss', 'bossMove', 'input', 'uploads', 'audioNodes'];
const BIT = Object.fromEntries(TAGS.map((t, i) => [t, 1 << i]));
const INPUT_METHODS = ['onTouchStart', 'onTouchMove', 'onTouchEnd', 'onTouchCancel', 'onMouseDown', 'onMouseMove', 'onMouseUp', 'onMouseWheel'];
const AUDIO_METHODS = ['createGain', 'createOscillator', 'createBufferSource', 'createBiquadFilter', 'createStereoPanner', 'createDynamicsCompressor', 'createWaveShaper', 'createConvolver', 'createDelay', 'createPanner'];
const wrapped = new WeakSet();   // objects whose methods this module wrapped (no marker property is written on them)

// times: 0.25 ms bins, a percentile reports its bin's UPPER edge (never optimistic) capped at the observed maximum;
// counts: integer bins.
function H(count = false) { const bin = count ? 1 : BIN_MS, nb = count ? 1024 : NB; return { b: new Uint32Array(nb + 1), bin, nb, count, n: 0, sum: 0, max: 0 }; }
function hAdd(h, v) { if (!(v >= 0)) return; h.n++; h.sum += v; if (v > h.max) h.max = v; const i = Math.floor(v / h.bin); h.b[i > h.nb ? h.nb : i]++; }
function hClear(h) { h.b.fill(0); h.n = 0; h.sum = 0; h.max = 0; }
function hPct(h, p) {
  if (!h.n) return null; const want = Math.ceil(h.n * p); let c = 0;
  for (let i = 0; i <= h.nb; i++) {
    c += h.b[i];
    if (c >= want) { const edge = i >= h.nb ? h.max : (h.count ? i : (i + 1) * h.bin); return +Math.min(edge, h.max).toFixed(2); }
  }
  return +h.max.toFixed(2);
}
const hSum = (h) => ({ n: h.n, mean: h.n ? +(h.sum / h.n).toFixed(2) : null, p50: hPct(h, 0.5), p95: hPct(h, 0.95), p99: hPct(h, 0.99), max: +h.max.toFixed(2) });
const r1 = (v) => (v == null ? null : +v.toFixed(1));
const r2 = (v) => (v == null ? null : +v.toFixed(2));
const r3 = (v) => (v == null ? null : +v.toFixed(3));

function newCat() { return { seconds: 0, frames: 0, interval: H(), update: H(), render: H(), input: H(), draws: H(true), over: [0, 0, 0], uploads: 0, uploadBytes: 0, audioNodes: 0, inputEvents: 0 }; }
let sessionN = 0;
function newSession(now) {
  const cats = {}; for (const c of CATEGORIES) cats[c] = newCat();
  const tags = {}; for (const t of TAGS) tags[t] = { frames: 0, slow: 0 };
  return {
    id: `${Math.floor(Date.now()).toString(36)}-${(++sessionN).toString(36)}`, startedAt: new Date().toISOString(), t0: now,
    gfx0: (() => { try { const g = gfxCacheStats(); return Object.fromEntries(GFX_COUNTERS.map((k) => [k, g[k]])); } catch (_) { return {}; } })(),
    cats, tags, interrupted: { n: 0, seconds: 0 }, slowSeen: 0, slowFirst: [], slowWorst: [], slowRecent: [], perSecond: [],
    sec: { frames: 0, ms: 0, h: H(), cat: null }, heap: { startMB: null, peakMB: null }, events: { starts: 0, roomChanges: 0 },
    own: { hookMs: 0, overlayMs: 0, records: 0, maxRecordMs: 0 }, version: 0,
  };
}

// the smallest non-zero step of performance.now() seen in a short burst (bounded: at most ~2 ms of spinning, once)
function timerResolution() {
  try {
    let best = Infinity; const end = performance.now() + 2; let last = performance.now();
    for (let i = 0; i < 20000; i++) { const t = performance.now(); if (t > last) { if (t - last < best) best = t - last; last = t; } if (t > end) break; }
    return best === Infinity ? null : +best.toFixed(4);
  } catch (_) { return null; }
}

export function installPerfRecorder(game, mode = '1', meta = {}) {
  const now = () => performance.now();
  const safe = (fn) => (...a) => { try { return fn(...a); } catch (_) { /* an instrument bug must never break the game */ } };
  meta = { ...meta, timerResolutionMs: timerResolution() };
  let S = newSession(now());
  // the open record (the frame interval in progress): counters the wrappers add to, and the frame's own times
  let open = false, recHidden = false, recOwn = 0;
  let fDraws = 0, fUploads = 0, fUpBytes = 0, fAudio = 0, fIns = 0, fInMs = 0;
  let tPre = 0, upd = 0, tR0 = 0, ren = 0;
  let uiPlaying = null;             // the export's synchronous hide (set once the export is installed)
  let hiddenAt = null;              // performance.now() when the page went hidden, while it is hidden
  let bootDone = false, lastPlayer = null, lastRoom = null, transitionMs = 0, runStarting = false;
  // the context of the record being closed (fields reused every frame)
  let cRoom = null, cWave = null, cSector = null, cPhase = null, cEnemies = 0, cHostile = 0, cShots = 0, cPellets = 0, cTags = 0;

  // ── pure wrappers (installed once per context / prototype / input manager) ──
  const wrapGL = () => {
    const gl = game.renderer?.gl; if (!gl || wrapped.has(gl)) return; wrapped.add(gl);
    for (const m of ['drawArrays', 'drawElements']) { const o = gl[m]; gl[m] = function (...a) { fDraws++; return o.apply(this, a); }; }
    // upload size (RGBA estimate): explicit-size overloads carry width / height; the source overloads take them from
    // the source (canvas, image, bitmap, video)
    const dims = (m, a) => {
      if (m === 'texImage2D' && a.length >= 9) return [a[3], a[4]];
      if (m === 'texSubImage2D' && a.length >= 9) return [a[4], a[5]];
      const s = a[a.length - 1];
      return [s?.videoWidth || s?.naturalWidth || s?.width, s?.videoHeight || s?.naturalHeight || s?.height];
    };
    for (const m of ['texImage2D', 'texSubImage2D']) {
      const o = gl[m];
      gl[m] = function (...a) {
        fUploads++;
        try { const [w, h] = dims(m, a); if (w > 0 && h > 0) fUpBytes += w * h * 4; } catch (_) { /* size unknown */ }
        return o.apply(this, a);
      };
    }
  };
  const wrapAudio = () => {
    const P = typeof BaseAudioContext !== 'undefined' ? BaseAudioContext.prototype : (typeof AudioContext !== 'undefined' ? AudioContext.prototype : null);
    if (!P || wrapped.has(P)) return; wrapped.add(P);
    for (const m of AUDIO_METHODS) {
      const o = P[m]; if (typeof o !== 'function') continue;
      // live playback only: an OfflineAudioContext render (a kit pre-rendering a buffer) is not counted
      P[m] = function (...a) { if (!(typeof OfflineAudioContext !== 'undefined' && this instanceof OfflineAudioContext)) fAudio++; return o.apply(this, a); };
    }
  };
  // Phaser's Touch / Mouse managers call `manager.onTouchStart(event)` etc. from their DOM listeners, between
  // frames: the game's whole pointer handling (pointer events, joysticks, buttons) runs inside these calls.
  const wrapInput = () => {
    const im = game.input; if (!im || wrapped.has(im)) return; wrapped.add(im);
    for (const m of INPUT_METHODS) {
      const o = im[m]; if (typeof o !== 'function') continue;
      im[m] = function (...a) { const t = now(); try { return o.apply(this, a); } finally { fInMs += now() - t; fIns++; } };
    }
  };

  // ── classification and context: READS only ──
  const sm = game.scene;
  const gameScene = () => { try { return sm.getScene('Game'); } catch (_) { return null; } };
  safe(installGpuLog)(game, { build: meta.build, state: () => ({ runs: S.events.starts, room: gameScene()?.roomSpec?.id || null }) });
  const classify = (interval) => {
    const gs = gameScene();
    // Phaser.Scenes: INIT 1 (also a scene that was never started: Systems.init sets it), START 2, LOADING 3,
    // CREATING 4, RUNNING 5, PAUSED 6
    const st = gs ? gs.sys.settings.status : 0;
    const gameRunning = st === 5 || st === 6;
    if (!bootDone && (sm.isActive('Title') || gameRunning)) bootDone = true;
    if (st >= 2 && st <= 4) { transitionMs = TRANSITION_MS; return 'transition'; }   // a run being built
    if (!gameRunning) return bootDone ? 'menu' : 'boot';
    if (gs.sys.isPaused()) return 'paused';
    // a run start / restart (a new player object) or a room change opens a transition window. A run's first room
    // (loaded ~200 ms into the run, replacing the previous run's roomSpec) is part of its start, not a room change.
    const pl = gs.player || null, room = gs.roomSpec || null;
    if (pl !== lastPlayer) { if (pl) S.events.starts++; lastPlayer = pl; lastRoom = room; transitionMs = TRANSITION_MS; runStarting = true; }
    else if (room !== lastRoom) { if (room && lastRoom && !runStarting) S.events.roomChanges++; lastRoom = room; transitionMs = TRANSITION_MS; }
    if (transitionMs > 1e-6) { transitionMs -= interval; return 'transition'; }
    runStarting = false;
    return 'play';
  };
  const countActive = (grp) => { try { return grp?.countActive?.() ?? 0; } catch (_) { return 0; } };
  const readContext = (cat) => {
    cTags = 0;
    const gs = gameScene();
    if (!gs || cat === 'menu' || cat === 'boot') { cRoom = cWave = cSector = cPhase = null; cEnemies = cHostile = cShots = cPellets = 0; return; }
    const P = gs.player;
    cEnemies = countActive(gs.enemies);
    // the four hostile pools read directly: GameScene's `hostileBullets` getter builds a new array per call
    // (GameScene.js, hostileBullets; integrated review finding 5). Keep this list in step with that getter.
    cHostile = countActive(gs.enemyBullets) + countActive(gs.deflectedBullets) + countActive(gs.bossSuperOrbs) + countActive(gs.captainBullets);
    cShots = countActive(gs.playerBullets) + countActive(gs.playerRifleBullets);
    cPellets = countActive(gs.playerSuperBullets);
    cRoom = gs.roomSpec?.key ?? gs.roomSpec?.id ?? null;
    cWave = typeof gs._waveIdx === 'number' ? gs._waveIdx : null;
    cSector = typeof gs.sector === 'number' ? gs.sector : null;
    cPhase = typeof gs._wavePhase === 'string' ? gs._wavePhase : null;
    if ((P?.fireCooldown || 0) > 0 || cShots > 0) cTags |= BIT.fire;
    if (cPellets > 0 || P?.superAiming) cTags |= BIT.super;
    if ((P?._meleeAnimT || 0) > 0 || P?.meleeAiming) cTags |= BIT.brokenWings;
    if (cEnemies >= 12 || cHostile >= 40) cTags |= BIT.dense;
    if (gs.boss?.alive) cTags |= BIT.boss;
    if (gs.boss?._performing) cTags |= BIT.bossMove;
  };
  const tagList = (bits) => { const out = []; for (let i = 0; i < TAGS.length; i++) if (bits & (1 << i)) out.push(TAGS[i]); return out; };
  const sceneKey = () => { try { return sm.getScenes(true)[0]?.sys.settings.key || null; } catch (_) { return null; } };

  const logSlow = (t, cat, interval, tags) => {
    S.slowSeen++;
    const e = {
      i: S.slowSeen, t: r2((t - S.t0) / 1000), cat, frameMs: r1(interval),
      work: { updateMs: r2(upd), renderMs: r2(ren), inputMs: r2(fInMs), inputEvents: fIns, recorderMs: r3(recOwn), draws: fDraws, uploads: fUploads, uploadKB: Math.round(fUpBytes / 1024), audioNodes: fAudio },
      unaccountedMs: r1(interval - upd - ren - fInMs - recOwn),
      ctx: cat === 'menu' || cat === 'boot'
        ? { scene: sceneKey(), tags: tagList(tags) }
        : { room: cRoom, sector: cSector, wave: cWave, phase: cPhase, enemies: cEnemies, hostile: cHostile, shots: cShots, pellets: cPellets, tags: tagList(tags) },
    };
    if (S.slowFirst.length < SLOW_FIRST) S.slowFirst.push(e);
    S.slowRecent.push(e); if (S.slowRecent.length > SLOW_RECENT) S.slowRecent.shift();
    const W = S.slowWorst;                                 // kept sorted, slowest first
    if (W.length < SLOW_WORST || e.frameMs > W[W.length - 1].frameMs) {
      let k = W.length; while (k > 0 && W[k - 1].frameMs < e.frameMs) k--;
      W.splice(k, 0, e); if (W.length > SLOW_WORST) W.pop();
    }
  };

  // close the open record with the interval the browser gave it
  const close = (t, interval) => {
    if (recHidden) { S.interrupted.n++; return; }
    const cat = classify(interval);
    readContext(cat);
    let tags = cTags; if (fIns) tags |= BIT.input; if (fUploads) tags |= BIT.uploads; if (fAudio) tags |= BIT.audioNodes;
    if ((cat === 'play' || cat === 'transition') && uiPlaying) uiPlaying();   // hide PERF DATA the moment play resumes
    const C = S.cats[cat];
    C.frames++; C.seconds += interval / 1000;
    hAdd(C.interval, interval); hAdd(C.update, upd); hAdd(C.render, ren); hAdd(C.input, fInMs); hAdd(C.draws, fDraws);
    C.uploads += fUploads; C.uploadBytes += fUpBytes; C.audioNodes += fAudio; C.inputEvents += fIns;
    const slow = interval > SLOW_MS;
    if (slow) C.over[0]++; if (interval > 50) C.over[1]++; if (interval > 100) C.over[2]++;
    if (cat === 'play') for (let i = 0; i < TAGS.length; i++) if (tags & (1 << i)) { const e = S.tags[TAGS[i]]; e.frames++; if (slow) e.slow++; }
    if (slow) logSlow(t, cat, interval, tags);
    // per-second window over the summed frame intervals, the same clock as the category rates: a row closes once
    // its frames span a second, and fps = frames × 1000 / that span (not "frames counted in a wall-clock window")
    const W = S.sec; W.frames++; W.ms += interval; hAdd(W.h, interval); W.cat = W.cat === null || W.cat === cat ? cat : 'mixed';
    if (W.ms >= 999.999) {
      const heap = performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null;
      if (heap != null) { if (S.heap.startMB == null) S.heap.startMB = r1(heap); if (heap > (S.heap.peakMB || 0)) S.heap.peakMB = r1(heap); }
      // [t s (wall, since the session started), category, fps, interval p50, p95, max (ms), heap MB]
      S.perSecond.push([r1((t - S.t0) / 1000), W.cat, r1(W.frames * 1000 / W.ms), hPct(W.h, 0.5), hPct(W.h, 0.95), r1(W.h.max), heap == null ? null : r1(heap)]);
      if (S.perSecond.length > SECS_CAP) S.perSecond.shift();
      W.frames = 0; W.ms = 0; hClear(W.h); W.cat = null;
    }
    S.own.records++; if (recOwn > S.own.maxRecordMs) S.own.maxRecordMs = recOwn;
    S.version++;
  };

  // ── per-frame hooks: each times itself into the open record's own time and the session total ──
  const onPre = () => {
    const t = now();
    try {
      if (open) close(t, game.loop.rawDelta || 0);
      open = true; recHidden = hiddenAt !== null;
      fDraws = 0; fUploads = 0; fUpBytes = 0; fAudio = 0; fIns = 0; fInMs = 0; upd = 0; ren = 0; recOwn = 0;
    } catch (_) { /* an instrument bug must never break the game */ }
    const e = now(); recOwn += e - t; S.own.hookMs += e - t;
    tPre = e;
  };
  const onPost = () => { const t = now(); upd = t - tPre; const e = now(); recOwn += e - t; S.own.hookMs += e - t; };
  const onPreRender = () => { const t = now(); tR0 = now(); recOwn += tR0 - t; S.own.hookMs += tR0 - t; };
  const onPostRender = () => { const t = now(); ren = t - tR0; const e = now(); recOwn += e - t; S.own.hookMs += e - t; };
  const onVis = safe(() => {
    const t = now();
    if (document.visibilityState === 'hidden') { if (hiddenAt === null) hiddenAt = t; }
    else if (hiddenAt !== null) { S.interrupted.seconds += (t - hiddenAt) / 1000; hiddenAt = null; }
    if (open) recHidden = true;                           // the open record spans the change: it is not a frame
  });
  wrapGL(); wrapAudio(); wrapInput();
  game.events.on('prestep', onPre);
  game.events.on('poststep', onPost);
  game.events.on('prerender', onPreRender);
  game.events.on('postrender', onPostRender);
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);

  const catReport = (C) => ({
    seconds: r1(C.seconds), frames: C.frames, fps: C.seconds > 0 ? r1(C.frames / C.seconds) : null,
    frameMs: hSum(C.interval), updateMs: hSum(C.update), renderMs: hSum(C.render), inputMs: hSum(C.input), drawsPerFrame: hSum(C.draws),
    framesOver: { '33.4ms': C.over[0], '50ms': C.over[1], '100ms': C.over[2] },
    uploads: { count: C.uploads, perFrame: C.frames ? +(C.uploads / C.frames).toFixed(3) : null, MB: r1(C.uploadBytes / 1048576) },
    audioNodes: { count: C.audioNodes, perSecond: C.seconds > 0 ? r1(C.audioNodes / C.seconds) : null },
    inputEvents: { count: C.inputEvents, perSecond: C.seconds > 0 ? r1(C.inputEvents / C.seconds) : null },
  });
  const report = () => {
    const cats = {}; for (const c of CATEGORIES) cats[c] = catReport(S.cats[c]);
    const heapNow = performance.memory ? r1(performance.memory.usedJSHeapSize / 1048576) : null;
    // the cache's counters whether or not it installed (a decline keeps its reasons), per page and since this session
    // began (integrated review findings 3 and 6)
    let gfx = null; try {
      const g = gfxCacheStats(), d = {};
      for (const k of GFX_COUNTERS) d[k] = g[k] - (S.gfx0[k] || 0);
      gfx = { installed: g.installed, requested: engReport(null).active.includes('gfx'), declineReasons: g.declineReasons, entries: g.entries, points: g.points, sincePageLoad: Object.fromEntries(GFX_COUNTERS.map((k) => [k, g[k]])), sinceSessionStart: d };
    } catch (_) { /* */ }
    let engine = null; try { engine = engReport(globalThis.location ? new URLSearchParams(globalThis.location.search) : null); } catch (_) { /* */ }
    // which renderer Phaser chose (perf-tex): 'canvas' means the browser gave the game no WebGL
    const renderer = game.renderer?.gl ? 'webgl' : game.renderer ? 'canvas' : null;
    const hiddenNow = hiddenAt !== null ? (now() - hiddenAt) / 1000 : 0;
    return {
      schema: PERF_SCHEMA, mode: String(mode), meta: { ...meta, eng: engine, renderer, ua: navigator.userAgent, dpr: globalThis.devicePixelRatio || null, screen: globalThis.screen ? `${screen.width}x${screen.height}` : null, cores: navigator.hardwareConcurrency || null, memoryGB: navigator.deviceMemory || null },
      session: { id: S.id, startedAt: S.startedAt, seconds: r1((now() - S.t0) / 1000), starts: S.events.starts, roomChanges: S.events.roomChanges },
      categories: cats,
      excluded: { interrupted: { intervals: S.interrupted.n, seconds: r1(S.interrupted.seconds + hiddenNow) } },
      tags: S.tags,
      slowFrames: { thresholdMs: SLOW_MS, seen: S.slowSeen, first: S.slowFirst.slice(), worst: S.slowWorst.slice(), recent: S.slowRecent.slice() },
      perSecond: S.perSecond.slice(),
      heapMB: { available: heapNow !== null, precision: heapNow !== null ? 'coarse (browser-bucketed)' : null, start: S.heap.startMB, peak: S.heap.peakMB, now: heapNow },
      recorder: { hookMs: r1(S.own.hookMs), overlayMs: r1(S.own.overlayMs), perRecordUs: S.own.records ? r1(S.own.hookMs * 1000 / S.own.records) : null, maxRecordUs: r1(S.own.maxRecordMs * 1000) },
      gfxCache: gfx,
      candidates: { tex: { ...texStats }, nofx: { ...leanBootStats }, floor: { ...floorStats }, clock: { ...frameClockStats }, keep: { ...recoveryStats } },
      gpuLog: gpuLog(),
      definitions: DEFINITIONS,
    };
  };
  const reset = () => {
    S = newSession(now()); open = false; recHidden = false; transitionMs = 0;
    fDraws = 0; fUploads = 0; fUpBytes = 0; fAudio = 0; fIns = 0; fInMs = 0; recOwn = 0;
    if (hiddenAt !== null) hiddenAt = now();
  };
  const live = () => S;
  const api = { report, reset, live, version: () => S.version, sessionId: () => S.id, schema: PERF_SCHEMA };
  if (typeof window !== 'undefined') window.__crixPerf = api;
  // the handset export (PERF DATA, outside play); both modes, since a measurement is useless if it cannot leave the phone
  try { api.ui = installPerfExport(api, game); uiPlaying = api.ui?.playing || null; } catch (_) { /* */ }

  if (String(mode) !== '2' && typeof document !== 'undefined') {
    const el = document.createElement('pre');
    el.id = 'crix-perf';
    el.style.cssText = 'position:fixed;right:2px;top:2px;margin:0;padding:3px 5px;z-index:99999;pointer-events:none;'
      + 'font:10px/1.25 monospace;color:#cfe;background:rgba(0,0,0,0.55);white-space:pre;max-width:60vw;';
    document.body.appendChild(el);
    // Reads only the figures it prints, straight from the histograms (no report() copy), twice a second. It is a DOM
    // layer over the canvas, which a mobile compositor may treat differently: compare builds with the SAME perf mode.
    setInterval(safe(() => {
      const t = now();
      const C = S.cats.play, last = S.perSecond[S.perSecond.length - 1];
      el.textContent = `${meta.build || ''} ${meta.flags || ''}\n`
        + `fps ${last ? last[2] : '-'} (${last ? last[1] : '-'})  play ${C.seconds.toFixed(0)}s ${C.frames}f\n`
        + `play frame p50 ${hPct(C.interval, 0.5)} p95 ${hPct(C.interval, 0.95)} p99 ${hPct(C.interval, 0.99)} max ${C.interval.max.toFixed(1)}\n`
        + `upd p50 ${hPct(C.update, 0.5)} p95 ${hPct(C.update, 0.95)} | ren p50 ${hPct(C.render, 0.5)} p95 ${hPct(C.render, 0.95)}\n`
        + `>33ms ${C.over[0]} >50ms ${C.over[1]} >100ms ${C.over[2]}  slow ${S.slowSeen}\n`
        + `draws/f ${hPct(C.draws, 0.5)} up/f ${C.frames ? (C.uploads / C.frames).toFixed(3) : '-'} audio/s ${C.seconds > 0 ? (C.audioNodes / C.seconds).toFixed(1) : '-'}${performance.memory ? ' heap ' + (performance.memory.usedJSHeapSize / 1048576).toFixed(1) + 'MB' : ''}`;
      S.own.overlayMs += now() - t;
    }), 500);
  }
  return api;
}

export const DEFINITIONS = {
  record: 'One per frame interval: from the start of frame k (prestep) to the start of frame k+1. It holds frame k\'s update and render and everything the page did before frame k+1 began (touch / mouse handlers, the uploads and audio nodes they caused, timers).',
  frameMs: 'Frame interval: game.loop.rawDelta at the start of frame k+1, i.e. the browser\'s time from frame k to frame k+1, the span of the record. Percentiles report the upper edge of a 0.25 ms bin, capped at the observed maximum.',
  updateMs: 'Main-thread time of the game update (Phaser prestep to poststep) of the record\'s frame.',
  renderMs: 'Main-thread CPU time to build and submit the frame (prerender to postrender). NOT GPU execution time.',
  inputMs: 'Main-thread time inside Phaser\'s touch / mouse handlers during the record (they run between frames, inside the DOM event). Keyboard handling is not timed.',
  recorderMs: 'The recorder\'s own time in that record (its step hooks); excluded from update / render.',
  unaccountedMs: 'interval − (updateMs + renderMs + inputMs + recorderMs): time outside everything measured (GC, compositor, vsync wait, timers, other work). An association, not a cause.',
  categories: 'play: Game running and unpaused, outside transitions. transition: the first 0.5 s of frame intervals after a run start/restart or a room change, and frames while the Game scene is being built. paused: Game paused (Pause menu, upgrade draft). menu: no Game running (Title, Game Over). boot: before the Title first ran.',
  excluded: 'Records during which the page was hidden (app switch, lock, call) are excluded from every category and counted here; their seconds come from the visibilitychange timestamps.',
  rates: 'fps = frames / seconds of that category (the sum of its intervals); uploads per frame; audio nodes and input events per second of that category.',
  tags: 'play frames only: how many records carried each context tag, and how many of those were slow (> 33.4 ms). Game-state tags are read when the record closes: fire (shots alive or fire cooldown), super (pellets alive or aiming), brokenWings (melee swing or aim), dense (>= 12 enemies or >= 40 hostile bullets), boss, bossMove (a scripted boss move running); input, uploads, audioNodes: the record had touch / mouse handling, texture uploads, audio nodes created. Co-occurrence only.',
  slowFrames: 'Records over 33.4 ms. seen counts all of them; first keeps the first 50, worst the 100 longest, recent the latest 200 (an entry can appear in more than one list; i is its sequence number).',
  timer: 'performance.now(), at the browser\'s resolution (meta.timerResolutionMs: the step observed at install). Safari ~1 ms: single-frame values are quantized there.',
  heapMB: 'performance.memory.usedJSHeapSize where exposed (Chrome), coarse (browser-bucketed); null on browsers without it (Safari).',
  perSecond: 'Rows [t (s, wall clock since the session started), category (or mixed), fps, interval p50, p95, max (ms), heap MB]. A row closes once its records\' intervals sum to one second; fps = frames × 1000 / that sum. Hidden-page records are not in any row.',
  recorder: 'The recorder\'s own main-thread time: hookMs in its step hooks (perRecordUs on average, maxRecordUs at most per record), overlayMs in the ?perf=1 overlay timer.',
  gfxCache: 'Graphics geometry cache (?eng=gfx): requested (it is in force), installed (it is running; false with declineReasons when it refused, e.g. Canvas or another Phaser), live entries and cached points, and its counters since page load and since this session began.',
  renderer: "meta.renderer: 'webgl', or 'canvas' when the browser gave the game no WebGL (then draws, uploads and gfxCache read zero because there is nothing to count).",
  candidates: 'Counters since page load of the engine fixes tex (textures at true resolution), nofx (unused effect pipelines not built), floor (next floor painted in a worker) and the opt-in keep (recovery from a GPU loss): installed, why not (declineReasons), and what each did.',
  gpuLog: 'The last 40 page loads and GPU events on this device, across reloads: the renderer each load got, and every loss and recovery of the graphics context, s seconds after that load, with the run count and room. Kept in localStorage because a run that ends in a white screen cannot be exported.',
  eng: 'meta.eng: every eng parameter as given (only the first is read), byDefault (there was none, so all the engine fixes are on), the tokens in force, and requested tokens that switched nothing on. A session with active [] ran without the fixes (?eng=off), whatever its link says. Builds before 2026-12-29 had them off by default.',
};
