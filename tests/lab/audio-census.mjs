// LAB: AUDIO CENSUS — Web Audio work per second of GAME time, per Super, and its average concurrency.
//
// PERF-0 reported "3–10 nodes per frame". Per-frame counts in a stepped harness depend on how many frames are
// rendered per second, so this normalises:
//   rate        — nodes created per second of game time (ticks × 1000/60 ms), by factory (createGain, …)
//   per Super   — nodes created in the 40 ticks after each Super trigger (the `super` workload's F presses)
//   buffer samples — samples allocated per second by createBuffer (FX.js fills each one with Math.random: the
//                 main-thread cost of per-call noise, and the gameplay-RNG draws it takes when audio is live)
//   concurrency — average number of scheduled SOURCES sounding at once, by Little's law: Σ scheduled source
//                 durations (start → stop, or buffer length / playbackRate) ÷ game seconds. The audio clock runs in
//                 real time while the game is stepped, so instantaneous playback concurrency is not measurable
//                 here; scheduled durations are (they are set by game code in audio-time seconds).
// Measurement only: the wrappers count and record arguments, then call the original with the same arguments.
// The audio graph and its output are unchanged (and are frozen: B2-R6 / R8 kits). Container figures, no thresholds.
// usage: node tests/lab/audio-census.mjs [--cfg=A,B,E] [--work=fire,super] [--ticks=600] [--base=URL] [--json=f]
import { launch, boot, run, CFG, WORK, PROD, opt, writeJSON } from './lab.mjs';

const BASE = String(opt('base', PROD)), TICKS = +opt('ticks', 600);
const cfgs = String(opt('cfg', 'A,B,E')).split(','), works = String(opt('work', 'fire,super')).split(',');

function audioInstaller() {
  const A = window.__ac = { byType: {}, tick: 0, starts: [], perTick: [], bufSamples: 0 };
  const P = window.BaseAudioContext?.prototype; if (!P) return;
  for (const n of Object.getOwnPropertyNames(P)) {
    if (!/^create/.test(n) || typeof P[n] !== 'function') continue;
    const o = P[n];
    P[n] = function (...a) { if (n === 'createBuffer' && !(window.OfflineAudioContext && this instanceof OfflineAudioContext)) A.bufSamples += +a[1] || 0; A.byType[n] = (A.byType[n] || 0) + 1; A.perTick[A.tick] = (A.perTick[A.tick] || 0) + (n === 'createBuffer' || n === 'createPeriodicWave' ? 0 : 1); return o.apply(this, a); };
  }
  const S = window.AudioScheduledSourceNode?.prototype; if (!S) return;
  const os = S.start, ot = S.stop;
  S.start = function (when = 0, offset = 0, duration) {
    const ctx = this.context, t0 = Math.max(when || 0, ctx.currentTime);
    let len = Infinity;
    if (this instanceof AudioBufferSourceNode && this.buffer && !this.loop) len = (duration ?? (this.buffer.duration - offset)) / Math.max(1e-6, this.playbackRate?.value || 1);
    this.__rec = { type: this.constructor.name, t0, t1: t0 + len, tick: A.tick, offline: (window.OfflineAudioContext && ctx instanceof OfflineAudioContext) };
    A.starts.push(this.__rec);
    return os.call(this, when, offset, duration);
  };
  S.stop = function (when = 0) { if (this.__rec) this.__rec.t1 = Math.min(this.__rec.t1, Math.max(when || 0, this.context.currentTime)); return ot.call(this, when); };
}

const browser = await launch();
const out = [];
console.log(`AUDIO CENSUS @ ${BASE} | ${TICKS} ticks (${(TICKS / 60).toFixed(1)} s of game time) | audio unlocked`);
for (const c of cfgs) for (const w of works) {
  const q = [CFG[c].q, WORK[w].enc].filter(Boolean).join('&');
  const { ctx, page } = await boot(browser, { base: BASE, q, audio: true, protos: [[audioInstaller, {}]] });
  await page.evaluate(() => { const g = window.__G; g.events.on('prestep', () => { window.__ac.tick++; }); window.__ac.tick = 0; window.__ac.perTick = []; window.__ac.starts = []; window.__ac.byType = {}; window.__ac.bufSamples = 0; });
  const r = await run(page, { kind: w, ticks: TICKS, render: true, state: true });
  const A = await page.evaluate(() => window.__ac);
  await ctx.close();
  const secs = TICKS / 60;
  const live = A.starts.filter((s) => !s.offline);
  const finite = live.filter((s) => Number.isFinite(s.t1));
  const sumDur = finite.reduce((t, s) => t + Math.max(0, s.t1 - s.t0), 0);
  const nodes = A.perTick.reduce((t, x) => t + (x || 0), 0);
  // Super windows: lab.mjs presses F (superCharge 99) at ticks i % 150 === 100 in the super / boss / soak workloads;
  // __ac.tick counts presteps from 1, so tick i of the run is index i + 1
  const superTicks = (w === 'super' || w === 'boss' || w === 'soak') ? Array.from({ length: TICKS }, (_, i) => i).filter((i) => i % 150 === 100).map((i) => i + 1) : [];
  const perSuper = superTicks.map((t0) => A.perTick.slice(t0, t0 + 40).reduce((t, x) => t + (x || 0), 0));
  const row = { cfg: c, work: w, nodesPerSec: +(nodes / secs).toFixed(1), sourcesPerSec: +(live.length / secs).toFixed(1), avgConcurrency: +(sumDur / secs).toFixed(2), unbounded: live.length - finite.length, bufferSamplesPerSec: Math.round(A.bufSamples / secs), offlineSources: A.starts.length - live.length, byType: Object.fromEntries(Object.entries(A.byType).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, +(v / secs).toFixed(1)])), perSuper, labErr: r.labErr || null };
  out.push(row);
  console.log(`${c} ${w.padEnd(6)} nodes/s ${String(row.nodesPerSec).padStart(6)} | sources/s ${String(row.sourcesPerSec).padStart(5)} | avg concurrent sources ${String(row.avgConcurrency).padStart(5)} | looping/unstopped ${row.unbounded} | offline-render sources ${row.offlineSources} | buffer samples/s ${row.bufferSamplesPerSec}${perSuper.length ? ' | nodes per Super (40 ticks) ' + perSuper.join(',') : ''}`);
  console.log(`         per second by factory: ${Object.entries(row.byType).slice(0, 8).map(([k, v]) => `${k.replace('create', '')} ${v}`).join(', ')}`);
}
const J = opt('json', null); if (J) writeJSON(J, out);
await browser.close();
