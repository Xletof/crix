// LAB: ALLOCATION ATTRIBUTION — which functions allocate the per-frame churn (not what is retained).
//
// V8's sampling heap profiler (CDP HeapProfiler.startSampling) records a stack for one allocation every
// `--interval` bytes on average. Sampled allocations are attributed to their SELF function (the frame that
// allocated) and rolled up by owner: phaser (node_modules/phaser), game (src/), lab, other. With
// includeObjectsCollectedByMajorGC/MinorGC the profile covers short-lived objects too, i.e. churn.
// Limits, stated: sampling attributes bytes statistically (±√n per bucket); a SELF frame inside Phaser says who
// called `new`, not which game object caused it — the game caller is reported as the nearest src/ frame on the
// stack ("via"), which is broader than an exact triangulation and is labelled as such.
// usage: node tests/lab/alloc-profile.mjs [--cfg=E] [--work=fire] [--ticks=600] [--proto=gfxCache] [--flag=x]
//        [--interval=16384] [--top=25] [--base=URL] [--json=out.json]
import { launch, boot, run, CFG, WORK, DEV, opt, writeJSON } from './lab.mjs';
import { gfxCacheInstaller } from './proto/gfxCache.mjs';

const PROTOS = { gfxCache: gfxCacheInstaller };
// default: the DEV server, whose unbundled modules keep Phaser (/node_modules/.vite/deps/phaser.js) and the game
// (/src/…) apart; the production bundle inlines both into one file and cannot be attributed by owner
const BASE = String(opt('base', DEV)), TICKS = +opt('ticks', 600), WARM = +opt('warm', 60), INT = +opt('interval', 16384), TOP = +opt('top', 25);
const C = String(opt('cfg', 'E')), W = String(opt('work', 'fire')), PROTO = opt('proto', null), FLAG = opt('flag', null);

const owner = (url) => (/phaser/.test(url) ? 'phaser' : /\/src\//.test(url) ? 'game' : /\/assets\/index-/.test(url) ? 'bundle (phaser+game)' : !url ? 'native/runtime' : 'other');

const browser = await launch();
const q = [CFG[C].q, WORK[W].enc, FLAG].filter(Boolean).join('&');
const { ctx, page } = await boot(browser, { base: BASE, q, protos: PROTO ? [[PROTOS[PROTO], {}]] : [] });
const cdp = await ctx.newCDPSession(page);
await run(page, { kind: W, ticks: WARM, render: true, state: false });
await cdp.send('HeapProfiler.enable');
await cdp.send('HeapProfiler.startSampling', { samplingInterval: INT, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
const r = await run(page, { kind: W, ticks: TICKS, render: true, state: true });
const { profile } = await cdp.send('HeapProfiler.stopSampling');
await ctx.close(); await browser.close();

// walk the tree: self bytes per (function, url:line), and the nearest game frame up the stack
const self = new Map(), byOwner = {}, via = new Map();
let total = 0;
const walk = (n, stack) => {
  const cf = n.callFrame, key = `${cf.functionName || '(anon)'} ${cf.url.replace(/^.*\//, '')}:${cf.lineNumber + 1}`;
  const st = [...stack, n];
  const bytes = n.selfSize;
  if (bytes) {
    total += bytes;
    self.set(key, (self.get(key) || 0) + bytes);
    const o = owner(cf.url); byOwner[o] = (byOwner[o] || 0) + bytes;
    const g = [...st].reverse().find((x) => /\/src\//.test(x.callFrame.url));
    const vk = g ? `${g.callFrame.functionName || '(anon)'} ${g.callFrame.url.replace(/^.*\/src\//, 'src/').replace(/\?.*$/, '')}:${g.callFrame.lineNumber + 1}` : '(no src frame)';
    via.set(vk, (via.get(vk) || 0) + bytes);
  }
  for (const c of n.children) walk(c, st);
};
walk(profile.head, []);
const mb = (b) => (b / 1048576).toFixed(3);
const perF = (b) => (b / TICKS / 1024).toFixed(1);
console.log(`ALLOCATION ATTRIBUTION  ${C} ${W}${PROTO ? ' +' + PROTO : ''}${FLAG ? ' ' + FLAG : ''} @ ${BASE} | ${TICKS} ticks after ${WARM} warm-up | sampling every ~${INT} B`);
console.log(`sampled total ${mb(total)} MB = ${perF(total)} KB/frame (sampled estimate; compare with bench.mjs's GC-trace figure)`);
console.log('by owner (self frame):', Object.entries(byOwner).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(100 * v / total).toFixed(1)}%`).join(', '));
console.log(`\ntop ${TOP} self-allocating functions (KB/frame, share):`);
for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, TOP)) console.log(`  ${perF(v).padStart(7)}  ${(100 * v / total).toFixed(1).padStart(5)}%  ${k}`);
console.log(`\ntop ${TOP} nearest game frames on the allocating stack ("via" — broader than exact attribution):`);
for (const [k, v] of [...via].sort((a, b) => b[1] - a[1]).slice(0, TOP)) console.log(`  ${perF(v).padStart(7)}  ${(100 * v / total).toFixed(1).padStart(5)}%  ${k}`);
const J = opt('json', null); if (J) writeJSON(J, { C, W, PROTO, FLAG, TICKS, INT, total, byOwner, self: [...self].sort((a, b) => b[1] - a[1]).slice(0, 200), via: [...via].sort((a, b) => b[1] - a[1]).slice(0, 200), workload: r.workload });
