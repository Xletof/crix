// LAB BENCH: interleaved A/B measurement of a candidate against its baseline, with the workload PROVEN equal.
//
// Each rep boots a fresh page per arm, alternating the arm order (AB, BA, AB, ...) so drift in machine load
// spreads over both arms. Both arms run the same seeded, Date.now-pinned, stepped fight; the per-tick sim digests
// must match (a lossless candidate cannot change the fight), so per-frame costs compare equal work.
//
// Metrics (main thread; this container renders through SwiftShader, so none is a phone figure):
//   upd / ren      — Phaser prestep→poststep and poststep→postrender per frame: median and trimmed mean (the
//                    slowest 10% cut: the software rasteriser back-pressures ~1 frame in 15, README PERF-0 §2)
//   alloc MB/frame — from V8 GC trace events: Σ over GC intervals of (heap before this GC − heap after the
//                    previous one), i.e. bytes allocated, not retained growth and not a usedJSHeapSize delta
//   GC n / ms      — minor (scavenge) and major GC count and total pause in the measured window
//   frame          — update + render per frame (prestep→postrender): the main thread's whole frame, CPU only
//   GL per frame   — draw calls, texture uploads (count and KB), buffer upload KB, from the lab's GL counters
//   gfx cache      — when the candidate carries one: hit rate, fallbacks by kind, live entries, cached points
//   cold start     — the warm-up frames right after the run starts (first use of textures, pipelines, pools),
//                    reported separately; every other figure is the steady window after them
// usage: node tests/lab/bench.mjs --proto=gfxCache [--cfg=E] [--work=fire] [--ticks=600] [--rep=3] [--cpu=1]
//        [--base=http://localhost:4173/] [--flag=x=1] [--vs-flag=x=0] [--json=out.json]
import { launch, boot, run, firstDiff, CFG, WORK, PROD, opt, pct, mean, trimMean, traceStart, traceStop, writeJSON, openBuild, openedIdentities } from './lab.mjs';
import { gfxCacheInstaller } from './proto/gfxCache.mjs';

const PROTOS = { gfxCache: gfxCacheInstaller };
const BASE = String(opt('base', PROD)), TICKS = +opt('ticks', 600), REP = +opt('rep', 3), CPU = +opt('cpu', 1), WARM = +opt('warm', 60);
const cfgs = String(opt('cfg', 'E')).split(','), works = String(opt('work', 'fire')).split(',');
const PROTO = opt('proto', null), FLAG = opt('flag', null), VSFLAG = opt('vs-flag', null), JSONOUT = opt('json', null);

// allocation and GC from trace events (devtools.timeline MinorGC/MajorGC carry usedHeapSizeBefore/After)
function gcStats(events) {
  const gcs = events.filter((e) => (e.name === 'MinorGC' || e.name === 'MajorGC') && e.ph === 'X' && e.args?.usedHeapSizeBefore != null).sort((a, b) => a.ts - b.ts);
  let alloc = 0, prevAfter = null, minor = 0, major = 0, minorMs = 0, majorMs = 0;
  for (const e of gcs) {
    if (prevAfter != null) alloc += Math.max(0, e.args.usedHeapSizeBefore - prevAfter);
    prevAfter = e.args.usedHeapSizeAfter;
    if (e.name === 'MinorGC') { minor++; minorMs += e.dur / 1000; } else { major++; majorMs += e.dur / 1000; }
  }
  return { alloc, minor, major, minorMs, majorMs, intervals: Math.max(0, gcs.length - 1) };
}

async function measure(browser, c, w, armSpec) {
  const q = [CFG[c].q, WORK[w].enc, armSpec.flag].filter(Boolean).join('&');
  const { ctx, page } = await boot(browser, { base: BASE, q, protos: armSpec.proto ? [[PROTOS[armSpec.proto], {}]] : [] });
  const cdp = await ctx.newCDPSession(page);
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const warm = WARM ? await run(page, { kind: w, ticks: WARM, render: true, state: false, timing: true }) : null;
  const tr = await traceStart(page, 'devtools.timeline,disabled-by-default-devtools.timeline,v8');
  const r = await run(page, { kind: w, ticks: TICKS, render: true, state: true, timing: true });
  const ev = await traceStop(tr);
  r.gc = gcStats(ev);
  r.gcStats = await page.evaluate(() => (window.__gcStats || (window.__crixGfxCache ? (() => { const s = window.__crixGfxCache(); return { ...s, hit: s.hits, miss: s.misses + s.bypass, compiled: s.compiles }; })() : null)));
  if (warm) { const fr = warm.upd.map((u, i) => u + warm.ren[i]); r.cold = { frames: fr.length, frameP50: pct(fr, 0.5), frameMax: Math.max(...fr), tex: warm.pc.reduce((n, d) => n + (d.tex || 0), 0), texKB: warm.pc.reduce((n, d) => n + (d.texBytes || 0), 0) / 1024 }; }
  r.errs = page.__errs; await ctx.close();
  return r;
}

const BUILD = await openBuild(BASE);
console.log(`build: ${BUILD.label}`);
const browser = await launch();
const out = [];
console.log(`BENCH ${BASE} | ${PROTO ? 'proto ' + PROTO : 'flag ' + FLAG} vs ${VSFLAG ? 'flag ' + VSFLAG : 'baseline'} | ticks ${TICKS} (+${WARM} warm) | reps ${REP} | cpu x${CPU} | ${new Date().toISOString()}`);
for (const w of works) for (const c of cfgs) {
  const arms = { base: { flag: VSFLAG }, cand: { proto: PROTO, flag: FLAG } };
  const res = { base: [], cand: [] };
  for (let rep = 0; rep < REP; rep++) {
    const order = rep % 2 ? ['cand', 'base'] : ['base', 'cand'];
    for (const a of order) res[a].push(await measure(browser, c, w, arms[a]));
  }
  const ref = res.base[0].st;
  const workloadSame = [...res.base, ...res.cand].every((r) => firstDiff(r.st, ref) < 0);
  const summ = (arr) => {
    const ren = arr.flatMap((r) => r.ren), upd = arr.flatMap((r) => r.upd);
    const g = arr.map((r) => r.gc);
    return {
      renP50: pct(ren, 0.5), renTrim: trimMean(ren, 0.9), updP50: pct(upd, 0.5), updTrim: trimMean(upd, 0.9),
      allocMBf: mean(g.map((x) => x.alloc / 1048576 / TICKS)), minorPer1k: mean(g.map((x) => (1000 * x.minor) / TICKS)), minorMsPer1k: mean(g.map((x) => (1000 * x.minorMs) / TICKS)), major: mean(g.map((x) => x.major)),
      renP50reps: arr.map((r) => +pct(r.ren, 0.5).toFixed(3)), allocReps: g.map((x) => +(x.alloc / 1048576 / TICKS).toFixed(3)),
      hit: arr[0].gcStats ? arr.map((r) => +(r.gcStats.hit / Math.max(1, r.gcStats.hit + r.gcStats.miss)).toFixed(3)) : null,
      frameP50: pct(arr.flatMap((r) => r.upd.map((u, i) => u + r.ren[i])), 0.5), frameTrim: trimMean(arr.flatMap((r) => r.upd.map((u, i) => u + r.ren[i])), 0.9),
      drawsF: mean(arr.map((r) => r.pc.reduce((n, d) => n + d.draw, 0) / TICKS)), texF: mean(arr.map((r) => r.pc.reduce((n, d) => n + d.tex, 0) / TICKS)),
      texKBf: mean(arr.map((r) => r.pc.reduce((n, d) => n + d.texBytes, 0) / 1024 / TICKS)), bufKBf: mean(arr.map((r) => r.pc.reduce((n, d) => n + d.bufBytes, 0) / 1024 / TICKS)),
      cache: arr[0].gcStats?.declineReasons ? (({ pipelineFallback, oversize, unsettled, bypass, declined, entries, points, compiles }) => ({ pipelineFallback, oversize, unsettled, bypass, declined, entries, points, compiles }))(arr[arr.length - 1].gcStats) : null,
      cold: arr[0].cold ? { frameP50: mean(arr.map((r) => r.cold.frameP50)), frameMax: mean(arr.map((r) => r.cold.frameMax)), tex: mean(arr.map((r) => r.cold.tex)), texKB: mean(arr.map((r) => r.cold.texKB)), frames: arr[0].cold.frames } : null,
      errs: arr.reduce((n, r) => n + r.errs.length, 0),
    };
  };
  const B = summ(res.base), C = summ(res.cand);
  const f = (v, d = 2) => (v == null ? '-' : (+v).toFixed(d));
  const dp = (a, b) => (a ? `${(100 * (b - a) / a).toFixed(1)}%` : '-');
  console.log(`\n${c} ${w} — workload identical across all ${REP * 2} runs: ${workloadSame ? 'YES' : 'NO (do not compare)'}`);
  console.log(`  render p50      ${f(B.renP50, 3)} → ${f(C.renP50, 3)} ms (${dp(B.renP50, C.renP50)})   reps base ${B.renP50reps.join(' ')} | cand ${C.renP50reps.join(' ')}`);
  console.log(`  render trim90   ${f(B.renTrim, 3)} → ${f(C.renTrim, 3)} ms (${dp(B.renTrim, C.renTrim)})`);
  console.log(`  update p50      ${f(B.updP50, 3)} → ${f(C.updP50, 3)} ms (${dp(B.updP50, C.updP50)})`);
  console.log(`  alloc MB/frame  ${f(B.allocMBf, 3)} → ${f(C.allocMBf, 3)} (${dp(B.allocMBf, C.allocMBf)})   reps base ${B.allocReps.join(' ')} | cand ${C.allocReps.join(' ')}`);
  console.log(`  minor GC /1k frames ${f(B.minorPer1k, 1)} → ${f(C.minorPer1k, 1)}; minor GC pause ms /1k frames ${f(B.minorMsPer1k, 1)} → ${f(C.minorMsPer1k, 1)}; major GCs/run ${f(B.major, 1)} → ${f(C.major, 1)}`);
  console.log(`  frame p50       ${f(B.frameP50, 3)} → ${f(C.frameP50, 3)} ms (${dp(B.frameP50, C.frameP50)}); trim90 ${f(B.frameTrim, 3)} → ${f(C.frameTrim, 3)} ms (${dp(B.frameTrim, C.frameTrim)})   [update + render, CPU]`);
  console.log(`  GL per frame    draws ${f(B.drawsF, 1)} → ${f(C.drawsF, 1)}; tex uploads ${f(B.texF, 2)} → ${f(C.texF, 2)} (${f(B.texKBf, 1)} → ${f(C.texKBf, 1)} KB); buffer uploads ${f(B.bufKBf, 1)} → ${f(C.bufKBf, 1)} KB`);
  if (B.cold) console.log(`  cold start (first ${B.cold.frames} frames) frame p50 ${f(B.cold.frameP50, 3)} → ${f(C.cold.frameP50, 3)} ms, max ${f(B.cold.frameMax, 1)} → ${f(C.cold.frameMax, 1)} ms, tex uploads ${f(B.cold.tex, 0)} → ${f(C.cold.tex, 0)} (${f(B.cold.texKB, 0)} → ${f(C.cold.texKB, 0)} KB)`);
  if (C.hit) console.log(`  cache hit rate per run: ${C.hit.join(' ')}`);
  if (C.cache) console.log(`  cache (last run) compiles ${C.cache.compiles}, pipeline fallback ${C.cache.pipelineFallback}, oversize ${C.cache.oversize}, unsettled ${C.cache.unsettled}, bypass ${C.cache.bypass}, declined ${C.cache.declined}, live entries ${C.cache.entries}, cached points ${C.cache.points}`);
  if (B.errs || C.errs) console.log(`  page errors base ${B.errs} cand ${C.errs}`);
  out.push({ cfg: c, work: w, ticks: TICKS, reps: REP, cpu: CPU, base: B, cand: C, workloadSame });
}
await browser.close();
if (JSONOUT) writeJSON(JSONOUT, { base: BASE, identities: openedIdentities(), cpu: CPU, ticks: TICKS, warm: WARM, proto: PROTO, flag: FLAG, vsFlag: VSFLAG, at: new Date().toISOString(), cells: out });
