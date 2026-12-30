// DIAG: PERF-0 — WHERE DOES A FRAME GO? (measurement only, no pass/fail, no source change)
//
// Runs one or more (configuration x workload) cells against a served build — by default a PRODUCTION
// build (`npm run build` + `vite preview`), because the dev server serves unbundled modules — and prints a
// one-line summary per cell plus a JSON record (`--out=dir`).
//
// Everything is harness-side. An init script, injected before any game code:
//   - seeds Math.random from page start (boot paint, AI and FX draw from it; identical schedule per cell);
//   - captures the Phaser.Game instance through the `window.Phaser` global Phaser sets on load
//     (production does not expose `window.game`), by wrapping `Game.prototype.step`;
//   - counts WebGL calls per frame (drawArrays/drawElements, texture uploads and their bytes, buffer
//     uploads, blend/program/texture/framebuffer state changes) — CPU-side SUBMISSION counts, not GPU time;
//   - counts Web Audio nodes created and sources started.
// It never writes a gameplay field EXCEPT the documented harness inputs: key states / key events, the
// Super and melee charge it spends, a per-tick hp refill (production has no god-mode entry; the refill
// keeps hurt effects running, so the frame still pays for them), spawnBoss / scene restart in the boss and
// restart workloads.
//
// Two clocks, never mixed:
//   STEPPED (default): the rAF loop is put to sleep and the rig calls game.step(t, 1000/60) itself. Per
//     step it times `update` (prestep → poststep: every scene's systems, physics, AI, tweens, update lists)
//     and `render` (poststep → postrender: display-list walk, batching, GL command submission). Fixed
//     workload per tick; main-thread CPU only.
//   REALTIME (--rt): the browser's own rAF loop runs; input is applied per frame from a `prestep` hook. It
//     records rawDelta (the frame INTERVAL, which includes GPU-process rasterisation, compositing and idle)
//     beside the same update/render split. Workload per second differs with frame rate.
//
// The container renders through SwiftShader (software GL, in the GPU process). NEITHER clock is a phone
// measurement. Read counts and ratios; absolute milliseconds only rank costs on this machine.
//
// usage:
//   node tests/diag-perf0.mjs --base=http://localhost:4173/ --cfg=A,E --work=fire,super [--ticks=600]
//        [--rep=1] [--rt] [--profile] [--heapprof] [--attr] [--finish] [--cpu=1] [--vp=390x844x3] [--out=docs/evidence/perf-0/raw] [--tag=x]
//   --profile  CDP sampling CPU profile over the measured ticks, self time aggregated by function and by
//              source bucket. Function names are only meaningful on the dev server (production is minified).
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'node:fs';

const opt = (k, d) => { const a = process.argv.find((x) => x === `--${k}` || x.startsWith(`--${k}=`)); if (!a) return d; const v = a.split('=').slice(1).join('='); return v === '' ? true : v; };
const BASE = String(opt('base', 'http://localhost:4173/'));
const TICKS = +opt('ticks', 600), REP = +opt('rep', 1), CPU = +opt('cpu', 1), RT = !!opt('rt', false), PROFILE = !!opt('profile', false);
const [VW, VH, DPR] = String(opt('vp', '390x844x3')).split('x').map(Number);
const OUT = opt('out', null), TAG = String(opt('tag', ''));
const EXE = opt('exe', null);
const HEAPPROF = !!opt('heapprof', false);
const HIDEOPT = opt('hide', false) ? String(opt('hide')) : '';

// ── CONFIGURATION LADDER (PERF-0 brief §1) ────────────────────────────────
const VIS = 'visualPilot=v2c&polish=p1&fxPilot=p2a3';
const B2CLOSE = 'b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE';
export const CFG = {
  A: { name: 'R1 default (no flags)', q: '' },
  B: { name: 'R1 + V2C + P1 + P2-A3', q: VIS },
  C: { name: 'B1-G held trigger', q: `${VIS}&b1=G` },
  D: { name: 'B2-B flagship (original)', q: `${VIS}&b2=B` },
  E: { name: 'B2-R10 approved package', q: `${VIS}&${B2CLOSE}&b2tb=1&b2ti=1&b2ud=1` },
};
// ── WORKLOADS (brief §3) ───────────────────────────────────────────────────
// enc: URL fragment that fixes the encounter; inputs per tick decided in-page by `kind`.
export const WORK = {
  idle:    { enc: '', note: 'no input; natural opening wave of endless (enemies present and attacking)' },
  move:    { enc: '', note: 'FIGHT_SEG movement, no fire (camera follows)' },
  fire:    { enc: '', note: 'FIGHT_SEG movement + sustained fire (B1/B2: held; R1: press every 7 ticks)' },
  dense:   { enc: 'encdbg=swarmTide&room=hangar&sector=8', note: 'forced SWARM TIDE s8 + movement + fire (encdbg HUD panel present)' },
  super:   { enc: '', note: 'fire + a Super every 150 ticks (F held 24 ticks then released); per-cast spike, cold #1 vs later' },
  melee:   { enc: '', note: 'fire + a three-tap Broken Wings chain every 160 ticks' },
  boss:    { enc: '', note: 'Vader spawned beside the player (encounter 1) in the opening room + fire + Supers' },
  restart: { enc: '', note: 'five Pause-menu-equivalent restarts (stop HUD, stop Game, start Game), fire between' },
  soak:    { enc: '', note: 'long natural endless with fire + Supers + melee; trend of heap, objects, tweens, listeners' },
};
const SEG = [[0, 160, ''], [160, 260, 'A'], [260, 380, 'W'], [380, 480, 'D'], [480, 600, 'S'], [600, 700, ''], [700, 820, 'A'], [820, 940, 'D'], [940, 1040, 'S'], [1040, 1200, ''], [1200, 1320, 'W'], [1320, 1440, 'A'], [1440, 1560, 'D'], [1560, 99999, '']];

const INIT = (seed) => {
  let s = seed >>> 0;
  Math.random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const C = window.__pc = { draw: 0, verts: 0, tex: 0, texBytes: 0, buf: 0, bufBytes: 0, blend: 0, prog: 0, bindTex: 0, fb: 0, clear: 0, aNodes: 0, aStart: 0, aBuf: 0, aBufSamples: 0 };
  const wrap = (proto, name, f) => { const o = proto[name]; if (!o) return; proto[name] = function (...a) { f(a); return o.apply(this, a); }; };
  for (const P of [window.WebGLRenderingContext?.prototype, window.WebGL2RenderingContext?.prototype].filter(Boolean)) {
    wrap(P, 'drawArrays', (a) => { C.draw++; C.verts += a[2] | 0; });
    wrap(P, 'drawElements', (a) => { C.draw++; C.verts += a[1] | 0; });
    wrap(P, 'texImage2D', (a) => { C.tex++; const src = a[a.length - 1]; C.texBytes += (src && src.width && src.height) ? src.width * src.height * 4 : ((a[3] | 0) * (a[4] | 0) * 4); });
    wrap(P, 'texSubImage2D', (a) => { C.tex++; const src = a[a.length - 1]; C.texBytes += (src && src.width && src.height) ? src.width * src.height * 4 : ((a[4] | 0) * (a[5] | 0) * 4); });
    wrap(P, 'bufferData', (a) => { C.buf++; C.bufBytes += a[1]?.byteLength ?? (typeof a[1] === 'number' ? a[1] : 0); });
    wrap(P, 'bufferSubData', (a) => { C.buf++; C.bufBytes += a[2]?.byteLength ?? 0; });
    for (const n of ['blendFunc', 'blendFuncSeparate', 'blendEquation', 'blendEquationSeparate']) wrap(P, n, () => { C.blend++; });
    wrap(P, 'useProgram', () => { C.prog++; });
    wrap(P, 'bindTexture', () => { C.bindTex++; });
    wrap(P, 'bindFramebuffer', () => { C.fb++; });
    wrap(P, 'clear', () => { C.clear++; });
  }
  const AC = window.BaseAudioContext?.prototype;
  if (AC) {
    for (const n of Object.getOwnPropertyNames(AC)) if (/^create(?!Buffer$|PeriodicWave$)/.test(n) && typeof AC[n] === 'function') wrap(AC, n, () => { C.aNodes++; });
    wrap(AC, 'createBuffer', (a) => { C.aBuf++; C.aBufSamples += (a[0] | 0) * (a[1] | 0); });
  }
  if (window.AudioScheduledSourceNode) wrap(window.AudioScheduledSourceNode.prototype, 'start', () => { C.aStart++; });
  let PH;
  Object.defineProperty(window, 'Phaser', { configurable: true, get() { return PH; }, set(v) {
    PH = v;
    // --attr (dev server only: needs unminified stacks): tag every Graphics made through scene.add.graphics
    // with its creation site, time each Graphics' renderWebGL, and attribute canvas-texture uploads by key.
    if (window.__attr) try {
      const GF = v.GameObjects.GameObjectFactory.prototype, og = GF.graphics;
      const site = () => { const L = (new Error().stack || '').split('\n').slice(2).map((x) => x.trim()).filter((x) => /\/src\//.test(x)); return (L[0] || '?').replace(/^at /, '').replace(/https?:\/\/[^/]+\/src\//, '').replace(/\?[^:]*/, ''); };
      GF.graphics = function (...a) { const o = og.apply(this, a); o.__site = site(); return o; };
      const G = v.GameObjects.Graphics.prototype, orw = G.renderWebGL;
      const A = window.__gattr = new Map();
      G.renderWebGL = function (...a) { const t = performance.now(); const r = orw.apply(this, a); const d = performance.now() - t; const k = this.__site || '(direct new Graphics)'; const e = A.get(k) || { ms: 0, calls: 0, cmds: 0, objs: new Set() }; e.ms += d; e.calls++; e.cmds += this.commandBuffer.length; e.objs.add(this); A.set(k, e); return r; };
      const T = window.__tattr = new Map();
      const CT = v.Textures.CanvasTexture.prototype, orf = CT.refresh;
      CT.refresh = function (...a) { const k = this.key + ' <' + site() + '>'; const e = T.get(k) || { n: 0, px: 0 }; e.n++; e.px += this.width * this.height; T.set(k, e); return orf.apply(this, a); };
      const TX = v.GameObjects.Text.prototype, out = TX.updateText;
      TX.updateText = function (...a) { const k = 'Text <' + site() + '>'; const e = T.get(k) || { n: 0, px: 0 }; e.n++; T.set(k, e); return out.apply(this, a); };
    } catch (e) { window.__attrErr = String(e); }
    try { const st = v.Game.prototype.step; v.Game.prototype.step = function (t, d) { if (!window.__g) window.__g = this; return st.call(this, t, d); }; } catch (_) {}
  } });
};

// ── IN-PAGE DRIVER ──────────────────────────────────────────────────────────
async function cell(browser, cfgKey, workKey, rep) {
  const cfg = CFG[cfgKey], W = WORK[workKey];
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: DPR, hasTouch: true, isMobile: true });
  await ctx.addInitScript(INIT, 12345);
  if (!opt('finish', false)) await ctx.addInitScript(() => { window.__noFinish = true; });
  if (opt('attr', false)) await ctx.addInitScript(() => { window.__attr = true; });
  if (opt('hide', false)) await ctx.addInitScript((h) => { window.__hide = h; }, String(opt('hide')));
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  const cdp = await ctx.newCDPSession(page);
  const q = ['nodlg=1', 'nofreeze=1', cfg.q, W.enc].filter(Boolean).join('&');
  const url = `${BASE}?${q}`;
  await page.goto(url);
  await page.waitForFunction(() => { const g = window.__g || window.game; return g?.scene?.getScene('Title')?.sys?.isActive(); }, null, { timeout: 90000 });
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  if (PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); }
  const arg = { ticks: TICKS, seg: SEG, kind: workKey, rt: RT };
  // phase 1: start the run and warm up (not measured)
  await page.evaluate(async ({ rt }) => {
    const g = window.__g || window.game; window.__G = g;
    // FX.initAudio creates its AudioContext on the first pointerdown / keydown; an untrusted event is enough
    // with --autoplay-policy=no-user-gesture-required. Without it the run is silent and audio costs nothing.
    window.dispatchEvent(new Event('pointerdown'));
    if (!rt) { g.loop.sleep(); g.loop.delta = 15; }
    let t = 1e5; window.__t = () => t; window.__step = () => { t += 1000 / 60; g.step(t, 1000 / 60); };
    g.scene.getScene('Title').scene.start('Game', { mode: 'endless', seed: 4242 });
    const wait = async (fn, n) => { for (let i = 0; i < n && !fn(); i++) { if (rt) await new Promise((r) => requestAnimationFrame(r)); else window.__step(); } };
    await wait(() => g.scene.getScene('Game')?.roomSpec && g.scene.getScene('Game')?.player, 600);
    await wait(() => false, 30);
    const gl = g.renderer?.gl, dbg = gl?.getExtension('WEBGL_debug_renderer_info');
    window.__env = { renderer: g.renderer?.type === 2 ? 'WEBGL' : 'CANVAS', glRenderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : null, canvas: [g.canvas.width, g.canvas.height], css: [g.canvas.clientWidth, g.canvas.clientHeight], dpr: devicePixelRatio, build: document.querySelector('meta[name=build]')?.content || null, ua: navigator.userAgent };
  }, arg);
  if (PROFILE) await cdp.send('Profiler.start');
  if (HEAPPROF) { await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); }
  const r = await page.evaluate(async ({ ticks, seg, kind, rt }) => {
    const g = window.__G, PC = window.__pc;
    if (window.__gattr) { window.__gattr.clear(); window.__tattr.clear(); }
    const gsOf = () => g.scene.getScene('Game');
    let gs = gsOf();
    // update / render split from Phaser's own step events
    // --finish: after postrender call gl.finish() and time it. MEASURED (PERF-0): the finish itself returns in
    // ~0 ms, but it spreads the GPU-process back-pressure evenly over every frame's submission (render ~30 ms
    // per frame instead of 3 ms with a 0.3-1.1 s stall every ~15 frames). Without it (the default), the
    // stalls are separated statistically: `render.trim90` (slowest 10% cut) is the CPU submission estimate and
    // `stallShare` the share of step time spent blocked on the software rasteriser. Neither is a phone GPU.
    const FIN = !window.__noFinish; const glc = g.renderer?.gl; const gpu = [];
    let tA = 0, tB = 0; const upd = [], ren = [], tot = [], raw = [], heapD = [];
    const glRows = [];
    let lastHeap = performance.memory?.usedJSHeapSize || 0, allocPos = 0, gcDrops = 0, gcBytes = 0;
    const snapPC = () => ({ ...PC });
    let pc0 = snapPC();
    const onPre = () => { tA = performance.now(); pc0 = snapPC(); };
    const onPost = () => { tB = performance.now(); };
    let measuring = false;
    const onRen = () => {
      if (!measuring) return;
      const t2 = performance.now(); let t3 = t2; if (FIN && glc) { glc.finish(); t3 = performance.now(); }
      upd.push(tB - tA); ren.push(t2 - tB); gpu.push(t3 - t2); tot.push(t2 - tA); if (rt) raw.push(g.loop.rawDelta);
      const d = {}; for (const k in PC) d[k] = PC[k] - pc0[k]; glRows.push(d);
      const h = performance.memory?.usedJSHeapSize || 0, dh = h - lastHeap; heapD.push(dh);
      if (dh >= 0) allocPos += dh; else { gcDrops++; gcBytes -= dh; } lastHeap = h;
    };
    // --hide=<cat>: DIAGNOSTIC ISOLATION, render pass only. Objects of the category are made invisible on
    // `prerender` and restored on `postrender`, so update (and the fight) never sees the change: the workload
    // is identical to the full run and the difference is that category's render + raster cost.
    const HIDE = window.__hide || null; let hidden = [];
    const pick = (o, sceneKey) => HIDE === 'hud' ? sceneKey === 'HUD' : sceneKey !== 'Game' ? false
      : HIDE === 'add' ? o.blendMode === 1 || o.blendMode === 'ADD'
      : HIDE === 'gfx' ? o.type === 'Graphics'
      : HIDE === 'particles' ? o.type === 'ParticleEmitter'
      : HIDE === 'room' ? o === g.scene.getScene('Game').roomLayer   // the arena: floor image, props, cover art
      : HIDE === 'world' ? true : false;
    const onPreRen = () => { if (!HIDE || !measuring) return; for (const key of ['Game', 'HUD']) { const sc = g.scene.getScene(key); for (const o of sc?.children?.list || []) if (o.visible && pick(o, key)) { o.visible = false; hidden.push(o); } } };
    const onPostRenRestore = () => { for (const o of hidden) o.visible = true; hidden = []; };
    if (HIDE) { g.events.on('prerender', onPreRen); }
    g.events.on('prestep', onPre); g.events.on('poststep', onPost); g.events.on('postrender', onRen);
    if (HIDE) g.events.on('postrender', onPostRenRestore);
    const cnt = () => {
      gs = gsOf(); const hud = g.scene.getScene('HUD');
      const L = gs?.children?.list || [];
      let vis = 0, parts = 0, emitters = 0, gfx = 0, gfxCmds = 0, text = 0, add = 0, offcam = 0;
      const view = gs?.cameras?.main?.worldView;
      const walk = (list) => { for (const o of list) {
        if (o.visible) vis++;
        if (o.type === 'ParticleEmitter') { emitters++; parts += o.getAliveParticleCount?.() || 0; }
        if (o.type === 'Graphics') { gfx++; gfxCmds += o.commandBuffer?.length || 0; }
        if (o.type === 'Text') text++;
        if (o.blendMode === 1) add++;
        if (o.visible && view && o.x !== undefined && o.width !== undefined && o.type !== 'Graphics' && o.type !== 'Container' && o.scrollFactorX !== 0 && !view.contains(o.x, o.y)) offcam++;
        if (o.type === 'Container' && o.list) walk(o.list);
      } };
      walk(L);
      const hl = hud?.children?.list || [];
      let listeners = 0; const ev = gs?.events; if (ev) for (const n of ev.eventNames()) listeners += ev.listenerCount(n);
      const enemies = gs?.enemies?.getChildren?.().filter((e) => e.active).length || 0;
      let bullets = 0; for (const grp of [...(gs?.hostileBullets || []), gs?.playerBullets, gs?.playerRifleBullets, gs?.playerSuperBullets]) bullets += grp?.getChildren?.().filter((b) => b.active).length || 0;
      let pooled = 0; for (const grp of [...(gs?.hostileBullets || []), gs?.playerBullets, gs?.playerRifleBullets, gs?.playerSuperBullets]) pooled += grp?.getChildren?.().length || 0;
      return { objs: L.length, vis, hudObjs: hl.length, parts, emitters, gfx, gfxCmds, text, add, offcam, tweens: gs?.tweens?.getTweens?.().length ?? null, timers: gs?.time?._active?.length ?? null, listeners, enemies, bullets, pooled, bodies: gs?.physics?.world?.bodies?.size ?? null, heapMB: (performance.memory?.usedJSHeapSize || 0) / 1048576, textures: Object.keys(g.textures.list).length };
    };
    const K = () => gsOf().keys; const kb = () => gsOf().input.keyboard; const Pl = () => gsOf().player;
    const isB = () => !!(gsOf()._b2 || gsOf()._b1);
    let fireHold = false; const samples = []; const casts = []; const restarts = [];
    let superDown = -1;
    const firing = (i) => kind === 'fire' || kind === 'dense' || kind === 'super' || kind === 'melee' || kind === 'boss' || kind === 'soak' || kind === 'restart' ? (i % 300 < 260) : false;
    const input = (i) => {
      gs = gsOf(); const P = gs.player; if (!P) return;
      const k = gs.keys, cur = kind === 'idle' ? '' : seg.find(([a, b]) => i >= a && i < b)[2];
      if (k) { k.A.isDown = cur.includes('A'); k.D.isDown = cur.includes('D'); k.W.isDown = cur.includes('W'); k.S.isDown = cur.includes('S'); }
      const f = firing(i);
      if (isB()) { gs.cursors.space.isDown = f; } else if (f && i % 7 === 0) P.keyboardFire();
      if ((kind === 'super' || kind === 'boss' || kind === 'soak') && i % 150 === 100) { P.superCharge = 99; kb().emit('keydown-F', { repeat: false }); superDown = i; casts.push({ i, n: casts.length + 1 }); }
      if (superDown >= 0 && i === superDown + 24) { kb().emit('keyup-F', {}); superDown = -1; }
      if ((kind === 'melee' || kind === 'soak') && (i % 160 === 40 || i % 160 === 52 || i % 160 === 64)) { P.meleeCharge = 99; P.tryMeleeCombo(); }
      if (kind === 'boss' && i === 5 && !gs.boss) gs.spawnBoss(P.x + 300, P.y, { encounter: 1 });
      if (kind === 'restart' && i > 0 && i % Math.floor(ticks / 6) === 0 && restarts.length < 5) {
        const before = cnt(); const t0 = performance.now();
        g.scene.stop('HUD'); g.scene.stop('Game'); g.scene.start('Game', { mode: 'endless', seed: 4242 });
        restarts.push({ i, before, callMs: performance.now() - t0 });
      }
    };
    const after = () => { const P = gsOf().player; if (P) { P.hp = P.hpMax; if (!P.alive) { P.alive = true; P.setActive(true).setVisible(true).setAlpha(1); } } };
    const t0wall = performance.now();
    let i = 0;
    if (!rt) {
      measuring = true;
      for (; i < ticks; i++) { input(i); window.__step(); after(); if (i % 30 === 0) samples.push({ i, ...cnt() }); }
    } else {
      // realtime: the browser's rAF drives game.step; input per frame from prestep
      const onIn = () => { if (i < ticks) { input(i); } };
      const onAfter = () => { after(); if (i % 30 === 0) samples.push({ i, ...cnt() }); i++; };
      g.events.on('prestep', onIn); g.events.on('postrender', onAfter);
      measuring = true;
      await new Promise((res) => { const chk = () => (i >= ticks ? res() : setTimeout(chk, 50)); chk(); });
      g.events.off('prestep', onIn); g.events.off('postrender', onAfter);
    }
    measuring = false;
    g.events.off('prestep', onPre); g.events.off('poststep', onPost); g.events.off('postrender', onRen);
    if (HIDE) { g.events.off('prerender', onPreRen); g.events.off('postrender', onPostRenRestore); }
    const wall = performance.now() - t0wall;
    // restart residue: counts 60 ticks after each restart
    for (const r of restarts) { const s = samples.find((x) => x.i >= r.i + 60); r.after60 = s || null; }
    // per-cast spike: max total step in the 40 ticks after each Super press
    for (const c of casts) { const w = tot.slice(c.i, c.i + 40); c.maxMs = w.length ? Math.max(...w) : null; c.meanMs = w.length ? w.reduce((a, b) => a + b, 0) / w.length : null; const gw = glRows.slice(c.i, c.i + 40); c.aNodes = gw.reduce((a, b) => a + b.aNodes, 0); c.texBytes = gw.reduce((a, b) => a + b.texBytes, 0); }
    const gsx = gsOf();
    const attr = window.__gattr ? { gfx: [...window.__gattr.entries()].map(([k, e]) => [k, +(e.ms / ticks).toFixed(3), e.objs.size, +(e.cmds / Math.max(1, e.calls)).toFixed(0), +(e.calls / ticks).toFixed(2)]).sort((a, b) => b[1] - a[1]).slice(0, 40),
      tex: [...window.__tattr.entries()].map(([k, e]) => [k, +(e.n / ticks).toFixed(2), +(e.px / Math.max(1, e.n)).toFixed(0)]).sort((a, b) => b[1] - a[1]).slice(0, 30), err: window.__attrErr || null } : null;
    return { attr, upd, ren, gpu, tot, raw, glRows, heapD, allocPos, gcDrops, gcBytes, samples, casts, restarts, wall, env: window.__env,
      kills: gsx?.runKills ?? null, rounds: gsx?._b2?.stats?.shots ?? null, supers: casts.length, sector: gsx?.sector, room: gsx?.roomSpec?.id };
  }, arg);
  let prof = null;
  if (PROFILE) prof = aggregateProfile((await cdp.send('Profiler.stop')).profile);
  let heap = null;
  if (HEAPPROF) heap = aggregateHeap((await cdp.send('HeapProfiler.stopSampling')).profile, TICKS);
  await ctx.close();
  return { cfgKey, cfg: cfg.name, work: workKey, rep, url, rt: RT, cpu: CPU, vp: [VW, VH, DPR], errs, ...summarise(r), attr: r.attr, prof, heapProf: heap, raw: r };
}

// Sampling heap profile (includes objects already collected): bytes allocated per measured tick, by the
// allocating function (self) and by source file.
function aggregateHeap(p, ticks) {
  const self = new Map(), file = new Map(); let total = 0;
  const walk = (n) => {
    const cf = n.callFrame, f = (cf.url || '').replace(/^.*\/(src|node_modules|assets)\//, '$1/').replace(/\?.*$/, '');
    const b = n.selfSize || 0; total += b;
    const key = `${cf.functionName || '(anon)'} @ ${f}:${cf.lineNumber + 1}`;
    if (b) { self.set(key, (self.get(key) || 0) + b); file.set(f || cf.functionName || '(native)', (file.get(f || cf.functionName || '(native)') || 0) + b); }
    for (const c of n.children || []) walk(c);
  };
  walk(p.head);
  const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k, +(v / 1024 / ticks).toFixed(1), +(100 * v / total).toFixed(1)]);
  return { KBperTick: +(total / 1024 / ticks).toFixed(1), topSelf: top(self, 40), files: top(file, 25) };
}

function aggregateProfile(p) {
  const byId = new Map(p.nodes.map((n) => [n.id, n]));
  const self = new Map(), bucket = new Map();
  const dt = p.timeDeltas; let total = 0;
  for (let k = 0; k < p.samples.length; k++) {
    const n = byId.get(p.samples[k]); const d = (dt[k] || 0) / 1000; total += d;
    const cf = n.callFrame; const file = (cf.url || '').replace(/^.*\/(src|node_modules|assets)\//, '$1/').replace(/\?.*$/, '');
    const key = `${cf.functionName || '(anon)'} @ ${file}:${cf.lineNumber + 1}`;
    self.set(key, (self.get(key) || 0) + d);
    let b = cf.url ? (/phaser/.test(file) ? 'phaser' : /src\/systems\//.test(file) ? `systems/${file.split('/').pop()}` : /src\/scenes\//.test(file) ? `scenes/${file.split('/').pop()}` : /src\/entities\//.test(file) ? `entities/${file.split('/').pop()}` : /src\/data\//.test(file) ? 'data' : /assets\//.test(file) ? 'bundle' : file || 'other') : (cf.functionName || '(native)');
    if (/systems\/(b2|p1|p2|fx)/i.test(b) === false && /^systems\//.test(b)) b = b; // keep per-file
    bucket.set(b, (bucket.get(b) || 0) + d);
  }
  const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k, +v.toFixed(1), +(100 * v / total).toFixed(1)]);
  return { totalMs: +total.toFixed(0), topSelf: top(self, 40), buckets: top(bucket, 40) };
}

const pct = (arr, p) => { if (!arr.length) return null; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const trim = (a, q) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y).slice(0, Math.max(1, Math.floor(q * a.length))); return s.reduce((x, y) => x + y, 0) / s.length; };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
function summarise(r) {
  const gl = {}; for (const k of Object.keys(r.glRows[0] || {})) gl[k] = mean(r.glRows.map((x) => x[k]));
  const S = r.samples, avg = (k) => mean(S.map((s) => s[k]).filter((v) => v != null));
  const last = S[S.length - 1] || {}, first = S[0] || {};
  return {
    env: r.env, wallS: +(r.wall / 1000).toFixed(1),
    step: { mean: mean(r.tot), p50: pct(r.tot, 0.5), p95: pct(r.tot, 0.95), p99: pct(r.tot, 0.99), max: Math.max(...r.tot) },
    update: { mean: mean(r.upd), p95: pct(r.upd, 0.95) }, render: { mean: mean(r.ren), p50: pct(r.ren, 0.5), p95: pct(r.ren, 0.95), trim90: trim(r.ren, 0.9) },
    // CPU estimate (STEPPED, --nofinish): update + render with the GPU back-pressure stalls (the slowest 10%) cut.
    cpu: { mean: mean(r.upd) + trim(r.ren, 0.9), updP95: pct(r.upd, 0.95) }, stallShare: (mean(r.ren) - trim(r.ren, 0.9)) / Math.max(1e-9, mean(r.tot)), gpu: { mean: mean(r.gpu), p95: pct(r.gpu, 0.95) },
    interval: r.raw.length ? { mean: mean(r.raw), p50: pct(r.raw, 0.5), p95: pct(r.raw, 0.95), p99: pct(r.raw, 0.99), over33: r.raw.filter((x) => x > 33.4).length / r.raw.length, over50: r.raw.filter((x) => x > 50).length / r.raw.length } : null,
    gl, heap: { allocMBperFrame: r.allocPos / 1048576 / Math.max(1, r.tot.length), gcDrops: r.gcDrops, gcMB: r.gcBytes / 1048576, startMB: first.heapMB, endMB: last.heapMB },
    counts: { objs: avg('objs'), vis: avg('vis'), hudObjs: avg('hudObjs'), parts: avg('parts'), emitters: avg('emitters'), gfx: avg('gfx'), gfxCmds: avg('gfxCmds'), text: avg('text'), add: avg('add'), offcam: avg('offcam'), tweens: avg('tweens'), timers: avg('timers'), listeners: avg('listeners'), enemies: avg('enemies'), bullets: avg('bullets'), pooled: avg('pooled'), bodies: avg('bodies'), textures: last.textures },
    trend: { objs: [first.objs, last.objs], tweens: [first.tweens, last.tweens], listeners: [first.listeners, last.listeners], heapMB: [first.heapMB, last.heapMB], textures: [first.textures, last.textures], pooled: [first.pooled, last.pooled] },
    workload: { kills: r.kills, rounds: r.rounds, supers: r.supers, sector: r.sector, room: r.room, peakEnemies: Math.max(0, ...S.map((s) => s.enemies)), peakParts: Math.max(0, ...S.map((s) => s.parts)), peakBullets: Math.max(0, ...S.map((s) => s.bullets)) },
    casts: r.casts, restarts: r.restarts.map((x) => ({ i: x.i, callMs: +x.callMs.toFixed(1), before: { objs: x.before.objs, listeners: x.before.listeners, tweens: x.before.tweens, heapMB: +x.before.heapMB.toFixed(1), textures: x.before.textures }, after60: x.after60 && { objs: x.after60.objs, listeners: x.after60.listeners, tweens: x.after60.tweens, heapMB: +x.after60.heapMB.toFixed(1), textures: x.after60.textures } })),
  };
}

const f = (v, d = 1) => (v == null ? '-' : (+v).toFixed(d));
function line(c) {
  const s = c.step, g = c.gl, k = c.counts, w = c.workload;
  return `${c.cfgKey} ${c.work.padEnd(7)} r${c.rep}${HIDEOPT ? ' hide=' + HIDEOPT : ''} | step ${f(s.mean)} p50 ${f(s.p50)} p95 ${f(s.p95)} p99 ${f(s.p99)} max ${f(s.max, 0)} | CPU ${f(c.cpu.mean, 2)} (upd ${f(c.update.mean, 2)} p95 ${f(c.update.p95, 1)} + ren ${f(c.render.trim90, 2)}) stall ${f(100 * c.stallShare, 0)}%`
    + (c.interval ? ` | int p50 ${f(c.interval.p50)} p95 ${f(c.interval.p95)} >33 ${(100 * c.interval.over33).toFixed(0)}%` : '')
    + ` | draw ${f(g.draw)} tex ${f(g.tex)} (${f(g.texBytes / 1024, 0)}KB) blend ${f(g.blend)} aNode ${f(g.aNodes, 2)} | alloc ${f(c.heap.allocMBperFrame * 1024, 0)}KB/f gc ${c.heap.gcDrops}`
    + ` | objs ${f(k.objs, 0)} vis ${f(k.vis, 0)} hud ${f(k.hudObjs, 0)} add ${f(k.add, 0)} gfx ${f(k.gfx, 0)} parts ${f(k.parts, 0)} tw ${f(k.tweens, 0)} en ${f(k.enemies, 0)} bul ${f(k.bullets, 0)}`
    + ` | kills ${w.kills} rounds ${w.rounds ?? '-'} peakEn ${w.peakEnemies}` + (c.errs.length ? ` | ERR ${c.errs.length}` : '');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const cfgs = String(opt('cfg', 'A,E')).split(','), works = String(opt('work', 'fire')).split(',');
  const args = ['--no-sandbox', '--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required'];
  const browser = await chromium.launch({ ...(EXE ? { executablePath: EXE } : {}), args });
  console.log(`PERF-0 ${BASE} | ${RT ? 'REALTIME (rAF)' : 'STEPPED'} | ticks ${TICKS} | vp ${VW}x${VH}@${DPR} | cpu x${CPU} | ${new Date().toISOString()}`);
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  let envShown = false;
  for (const w of works) for (const c of cfgs) for (let rep = 1; rep <= REP; rep++) {
    const res = await cell(browser, c, w, rep);
    if (!envShown) { console.log(`env: ${JSON.stringify(res.env)}`); envShown = true; }
    console.log(line(res));
    if (res.casts?.length) console.log(`   casts: ${res.casts.map((x) => `#${x.n}@${x.i} max ${f(x.maxMs)} mean ${f(x.meanMs)} aNodes ${x.aNodes} tex ${f(x.texBytes / 1024, 0)}KB`).join(' | ')}`);
    if (res.restarts?.length) console.log(`   restarts: ${res.restarts.map((x) => `@${x.i} call ${x.callMs}ms objs ${x.before.objs}->${x.after60?.objs} lis ${x.before.listeners}->${x.after60?.listeners} tw ${x.before.tweens}->${x.after60?.tweens} heap ${x.before.heapMB}->${x.after60?.heapMB} tex ${x.before.textures}->${x.after60?.textures}`).join(' | ')}`);
    if (res.prof) { console.log(`   profile ${res.prof.totalMs}ms buckets: ${res.prof.buckets.slice(0, 14).map(([k, v, p]) => `${k} ${p}%`).join(', ')}`); console.log(`   top self: ${res.prof.topSelf.slice(0, 15).map(([k, v, p]) => `${k} ${p}%`).join(' ; ')}`); }
    if (res.attr) { console.log(`   graphics (site, ms/tick, objects, cmds/render, renders/tick):`); for (const x of res.attr.gfx.slice(0, 25)) console.log(`     ${x.join(' | ')}`); console.log(`   texture refresh (key <site>, per tick, px):`); for (const x of res.attr.tex.slice(0, 15)) console.log(`     ${x.join(' | ')}`); if (res.attr.err) console.log('   attr error', res.attr.err); }
    if (res.heapProf) { console.log(`   heap ${res.heapProf.KBperTick}KB/tick sampled; files: ${res.heapProf.files.slice(0, 10).map(([k, v, p]) => `${k} ${p}%`).join(', ')}`); console.log(`   alloc top: ${res.heapProf.topSelf.slice(0, 15).map(([k, v, p]) => `${k} ${v}KB`).join(' ; ')}`); }
    if (OUT) { const { raw, ...rest } = res; fs.writeFileSync(`${OUT}/${TAG ? TAG + '-' : ''}${c}-${w}-r${rep}${RT ? '-rt' : ''}.json`, JSON.stringify({ ...rest, series: { upd: raw.upd.map((x) => +x.toFixed(2)), ren: raw.ren.map((x) => +x.toFixed(2)), gpu: raw.gpu.map((x) => +x.toFixed(2)), texKB: raw.glRows.map((x) => +(x.texBytes / 1024).toFixed(0)), aNodes: raw.glRows.map((x) => x.aNodes), raw: raw.raw.map((x) => +(+x).toFixed(1)) } })); }
  }
  await browser.close();
}
