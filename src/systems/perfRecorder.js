// ── PERFORMANCE RECORDER — `?perf=1` (overlay) / `?perf=2` (record only) ─────────────────────────────────────
//
// Engineering Foundation Initiative, opt-in and NOT a default. For measuring a build ON A HANDSET: frame interval,
// update and render CPU time, draw calls and texture uploads per frame, JS heap where the browser exposes it.
//
// THE CONTRACT (the same one B0 telemetry keeps, checked in tests/lab/ by state / GL-stream / pixel judges):
//   1. Flag OFF: nothing exists. No listener, no wrapper, no DOM, no timer, no storage.
//   2. Flag ON: the game is unchanged. This module never calls Math.random, never emits or listens to a gameplay
//      event, never creates a Phaser object or draws in the canvas, never writes a game field, never reads input.
//      Its only presence: listeners appended to the Game's own step events (prestep / poststep / prerender /
//      postrender), and PURE wrappers on the WebGL context's draw and upload methods (they call the original with
//      the original arguments and return its result), and the same pure counting wrappers on the Web Audio node
//      factories (BaseAudioContext.prototype.create*: the audio graph and its output are unchanged). Context for a
//      slow frame is READ from game fields (room, wave phase, live enemies, boss), never listened for.
//      Every handler is wrapped in try/catch.
//   3. Bounded: fixed-size typed-array histograms and ring buffers; the long-frame log and the per-second series are
//      capped. No network, no localStorage. `window.__crixPerf.report()` returns the summary as JSON.
//   4. `?perf=1` adds a small DOM text overlay OUTSIDE the canvas (pointer-events: none, so it cannot take a touch),
//      refreshed twice a second from the histograms alone. `?perf=2` records without it (for automated runs).
//      `?perf=0` / `?perf=off` mean OFF (the recorder is not installed at all).
//   Audio nodes count live playback only (OfflineAudioContext renders are excluded).
// It sets NO acceptance threshold: percentiles and counts are reported as measured. It implements the recorder
// PERF-0 proposed (docs/evidence/perf-0/handset-protocol.md §5): per-second frame-interval percentiles, a ring of
// every frame over 33 ms with its update / render split, uploads and audio nodes, and the game context nearest it.
const BIN_MS = 0.25, MAX_MS = 250, NB = Math.ceil(MAX_MS / BIN_MS) + 1;   // 0.25 ms bins to 250 ms, then overflow
const RING = 3600;                                                          // last 3600 frames in detail

// times: 0.25 ms bins, a percentile is reported as its bin's UPPER edge (never optimistic); counts: integer bins,
// reported exactly. Values past the last bin report the maximum seen.
function H(count = false) { const bin = count ? 1 : BIN_MS, nb = count ? 1024 : NB; return { b: new Uint32Array(nb + 1), bin, nb, count, n: 0, sum: 0, max: 0 }; }
function hAdd(h, v) { if (!(v >= 0)) return; h.n++; h.sum += v; if (v > h.max) h.max = v; const i = Math.floor(v / h.bin); h.b[i > h.nb ? h.nb : i]++; }
function hPct(h, p) {
  if (!h.n) return null; const want = Math.ceil(h.n * p); let c = 0;
  for (let i = 0; i <= h.nb; i++) { c += h.b[i]; if (c >= want) return i >= h.nb ? +h.max.toFixed(2) : +((h.count ? i : i + 1) * h.bin).toFixed(2); }
  return +h.max.toFixed(2);
}
function hPcts(h, ps) { return ps.map((p) => hPct(h, p)); }
const sum = (h) => ({ n: h.n, mean: h.n ? +(h.sum / h.n).toFixed(2) : null, p50: hPct(h, 0.5), p95: hPct(h, 0.95), p99: hPct(h, 0.99), max: +h.max.toFixed(2) });

export function installPerfRecorder(game, mode = '1', meta = {}) {
  const now = () => performance.now();
  const R = {
    schema: 'crix-perf/1', mode: String(mode), meta, startedAt: new Date().toISOString(), ua: navigator.userAgent,
    frame: H(), update: H(), render: H(), frames: 0, over: { f33: 0, f50: 0, f100: 0 },
    draws: H(true), uploads: 0, uploadBytes: 0, audioNodes: 0, slow: [], slowSeen: 0, perSecond: [],
  };
  const SLOW_CAP = 600;   // ring of the most recent frames over 33.4 ms
  const ring = { frame: new Float32Array(RING), update: new Float32Array(RING), render: new Float32Array(RING), draws: new Uint16Array(RING), uploads: new Uint16Array(RING), i: 0 };
  let tPre = 0, tPost = 0, tR0 = 0, frameDraws = 0, frameUploads = 0, frameAudio = 0, secStart = now(), secFrames = 0;
  const secH = H();
  const safe = (fn) => (...a) => { try { fn(...a); } catch (_) { /* an instrument bug must never break the game */ } };

  // pure wrappers on the context instance: count draw calls and texture uploads
  const wrapGL = () => {
    const gl = game.renderer?.gl; if (!gl || gl.__perfWrapped) return; gl.__perfWrapped = true;
    for (const m of ['drawArrays', 'drawElements']) { const o = gl[m]; gl[m] = function (...a) { frameDraws++; return o.apply(this, a); }; }
    // upload size (RGBA estimate): the explicit-size overloads carry width / height as arguments —
    // texImage2D(target, level, internalformat, WIDTH, HEIGHT, border, format, type, pixels) and
    // texSubImage2D(target, level, xoffset, yoffset, WIDTH, HEIGHT, format, type, pixels) — the source overloads
    // (texImage2D with 6 arguments, texSubImage2D with 7) take it from the source (canvas, image, bitmap, video)
    const dims = (m, a) => {
      if (m === 'texImage2D' && a.length >= 9) return [a[3], a[4]];
      if (m === 'texSubImage2D' && a.length >= 9) return [a[4], a[5]];
      const s = a[a.length - 1];
      return [s?.videoWidth || s?.naturalWidth || s?.width, s?.videoHeight || s?.naturalHeight || s?.height];
    };
    for (const m of ['texImage2D', 'texSubImage2D']) {
      const o = gl[m];
      gl[m] = function (...a) {
        frameUploads++;
        try { const [w, h] = dims(m, a); if (w > 0 && h > 0) R.uploadBytes += w * h * 4; } catch (_) { /* size unknown */ }
        return o.apply(this, a);
      };
    }
  };

  // pure counting wrappers on the Web Audio node factories (installed once per page)
  const wrapAudio = () => {
    const P = typeof BaseAudioContext !== 'undefined' ? BaseAudioContext.prototype : (typeof AudioContext !== 'undefined' ? AudioContext.prototype : null);
    if (!P || P.__perfWrapped) return; P.__perfWrapped = true;
    for (const m of ['createGain', 'createOscillator', 'createBufferSource', 'createBiquadFilter', 'createStereoPanner', 'createDynamicsCompressor', 'createWaveShaper', 'createConvolver', 'createDelay', 'createPanner']) {
      const o = P[m]; if (typeof o !== 'function') continue;
      // live playback only: an OfflineAudioContext render (a kit pre-rendering a buffer) is not counted
      P[m] = function (...a) { if (!(typeof OfflineAudioContext !== 'undefined' && this instanceof OfflineAudioContext)) frameAudio++; return o.apply(this, a); };
    }
  };
  // read-only context for a slow frame
  const context = () => {
    try {
      const gs = game.scene.getScene('Game');
      if (!gs || !gs.sys.isActive()) return { scene: (game.scene.getScenes(true)[0]?.sys.settings.key) || null };
      return { room: gs.roomSpec?.key ?? gs.roomSpec?.id ?? null, phase: gs._wavePhase ?? null, enemies: gs.enemies?.countActive?.() ?? null, boss: !!(gs.boss && gs.boss.alive) };
    } catch (_) { return null; }
  };
  const onPre = safe(() => { tPre = now(); });
  const onPost = safe(() => { tPost = now(); });
  const onPreRender = safe(() => { tR0 = now(); });
  const onPostRender = safe(() => {
    const t = now(), upd = tPost - tPre, ren = t - tR0, fr = game.loop.rawDelta || 0;
    R.frames++; hAdd(R.frame, fr); hAdd(R.update, upd); hAdd(R.render, ren); hAdd(R.draws, frameDraws);
    if (fr > 33.4) R.over.f33++; if (fr > 50) R.over.f50++; if (fr > 100) R.over.f100++;
    R.uploads += frameUploads; R.audioNodes += frameAudio; hAdd(secH, fr);
    if (fr > 33.4) {
      R.slowSeen++;
      R.slow.push({ t: +((t - secStart0) / 1000).toFixed(2), frameMs: +fr.toFixed(1), updateMs: +upd.toFixed(2), renderMs: +ren.toFixed(2), uploads: frameUploads, audioNodes: frameAudio, ctx: context() });
      if (R.slow.length > SLOW_CAP) R.slow.shift();
    }
    const k = ring.i++ % RING; ring.frame[k] = fr; ring.update[k] = upd; ring.render[k] = ren; ring.draws[k] = Math.min(65535, frameDraws); ring.uploads[k] = Math.min(65535, frameUploads);
    frameDraws = 0; frameUploads = 0; frameAudio = 0; secFrames++;
    if (t - secStart >= 1000) {
      const heap = performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null;
      // [t s, frames, frame-interval p50, p95, max (ms), heap MB]
      R.perSecond.push([+((t - secStart0) / 1000).toFixed(1), secFrames, hPct(secH, 0.5), hPct(secH, 0.95), +secH.max.toFixed(1), heap]);
      if (R.perSecond.length > 600) R.perSecond.shift();
      secStart = t; secFrames = 0; secH.b.fill(0); secH.n = 0; secH.sum = 0; secH.max = 0;
    }
  });
  const secStart0 = now();
  wrapGL(); wrapAudio();
  game.events.on('prestep', onPre);
  game.events.on('poststep', onPost);
  game.events.on('prerender', onPreRender);
  game.events.on('postrender', onPostRender);

  const report = () => ({
    schema: R.schema, mode: R.mode, meta: R.meta, startedAt: R.startedAt, ua: R.ua, seconds: +((now() - secStart0) / 1000).toFixed(1),
    frames: R.frames, frameMs: sum(R.frame), updateMs: sum(R.update), renderMs: sum(R.render), drawsPerFrame: sum(R.draws),
    framesOver: { '33.4ms': R.over.f33, '50ms': R.over.f50, '100ms': R.over.f100 },
    uploadsPerFrame: R.frames ? +(R.uploads / R.frames).toFixed(3) : null, uploadMBTotal: +(R.uploadBytes / 1048576).toFixed(1),
    audioNodesPerSecond: R.frames ? +(R.audioNodes / ((now() - secStart0) / 1000)).toFixed(1) : null,
    heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
    slowFrames: { seen: R.slowSeen, kept: R.slow.length, recent: R.slow.slice() }, perSecond: R.perSecond.slice(),
  });
  const reset = () => { for (const k of ['frame', 'update', 'render']) R[k] = H(); R.draws = H(true); R.frames = 0; R.over = { f33: 0, f50: 0, f100: 0 }; R.uploads = 0; R.uploadBytes = 0; R.audioNodes = 0; R.slow = []; R.slowSeen = 0; R.perSecond = []; };
  const api = { report, reset, ring };
  if (typeof window !== 'undefined') window.__crixPerf = api;

  if (String(mode) !== '2' && typeof document !== 'undefined') {
    const el = document.createElement('pre');
    el.id = 'crix-perf';
    el.style.cssText = 'position:fixed;right:2px;top:2px;margin:0;padding:3px 5px;z-index:99999;pointer-events:none;'
      + 'font:10px/1.25 monospace;color:#cfe;background:rgba(0,0,0,0.55);white-space:pre;max-width:60vw;';
    document.body.appendChild(el);
    // The overlay reads only the figures it prints, straight from the histograms: it does NOT build report()
    // (which copies the slow-frame log and the per-second series), so the recorder adds no measurable garbage
    // of its own between two refreshes. It is still a DOM layer over the canvas, which a mobile compositor may
    // treat differently from a bare canvas: compare builds with `?perf=1` in BOTH arms (or `?perf=2` in both).
    setInterval(safe(() => {
      const [f50, f95, f99] = hPcts(R.frame, [0.5, 0.95, 0.99]), [u50, u95] = hPcts(R.update, [0.5, 0.95]), [d50, d95] = hPcts(R.render, [0.5, 0.95]);
      const last = R.perSecond[R.perSecond.length - 1], secs = (now() - secStart0) / 1000;
      const heap = performance.memory ? (performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null;
      el.textContent = `${meta.build || ''} ${meta.flags || ''}\n`
        + `fps ${last ? last[1] : '-'} (1s p95 ${last ? last[3] : '-'}ms)  frames ${R.frames}\n`
        + `frame p50 ${f50} p95 ${f95} p99 ${f99} max ${R.frame.max.toFixed(2)}\n`
        + `upd p50 ${u50} p95 ${u95} | ren p50 ${d50} p95 ${d95}\n`
        + `>33ms ${R.over.f33} >50ms ${R.over.f50} >100ms ${R.over.f100}\n`
        + `draws/f ${hPct(R.draws, 0.5)} uploads/f ${R.frames ? (R.uploads / R.frames).toFixed(3) : '-'} audio/s ${secs > 0 ? (R.audioNodes / secs).toFixed(1) : '-'}${heap !== null ? ' heap ' + heap + 'MB' : ''}`;
    }), 500);
  }
  return api;
}
