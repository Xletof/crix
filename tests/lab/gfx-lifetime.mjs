// LAB: GRAPHICS LIFETIME AND STABILITY — where can a geometry cache pay, and where does it only cost? (EFI-2 W1)
//
// Per Graphics object, over a stepped seeded fight: how many frames it lives, how often it renders, how often its
// command buffer differs from its previous render, the lengths of its identical-buffer streaks, its buffer size, and
// the time Phaser's renderer spends on it. Objects are then grouped by stability:
//   static    never changes after its first render
//   stable    ≥ 80% of renders repeat the previous buffer
//   mixed     20–80%
//   dynamic   < 20% (a cache can only cost here: compare, copy, never reuse)
// A cache's cost on an object is one buffer compare per render (plus a copy whenever it changed); its saving is the
// renderer's path work on every repeat render. The table says how much renderer time lives in each group.
// Harness-only hook (init script); nothing in src/ changes. Build: --base (default: the working-tree artifact).
// usage: node tests/lab/gfx-lifetime.mjs [--cfg=A,E] [--work=fire,dense] [--ticks=600] [--json=out.json]
import { launch, boot, run, CFG, WORK, opt, writeJSON, openedIdentities } from './lab.mjs';

export function lifetimeInstaller(P) {
  const G = P.GameObjects.Graphics.prototype, orw = G.renderWebGL;
  const GF = P.GameObjects.GameObjectFactory.prototype, og = GF.graphics;
  const site = () => { const L = (new Error().stack || '').split('\n').slice(2).map((x) => x.trim()).filter((x) => /\/src\/|\/assets\/index/.test(x)); return (L[0] || '?').replace(/^at /, '').replace(/https?:\/\/[^/]+\//, '').replace(/\?[^:]*/, ''); };
  GF.graphics = function (...a) { const o = og.apply(this, a); o.__site = site(); return o; };
  const odestroy = G.destroy;
  G.destroy = function (...a) { if (this.__lt) this.__lt.died = window.__ltFrame; return odestroy.apply(this, a); };
  const all = window.__lt = [];
  window.__ltFrame = 0; window.__ltOn = false;
  G.renderWebGL = function (renderer, src, camera, parent) {
    if (!window.__ltOn || src.commandBuffer.length === 0) return orw.call(this, renderer, src, camera, parent);
    let e = src.__lt;
    if (!e) { e = src.__lt = { site: src.__site || '?', born: window.__ltFrame, last: 0, renders: 0, repeats: 0, streak: 0, streaks: [], maxLen: 0, sumLen: 0, ms: 0, msRepeat: 0, died: null, prev: null }; all.push(e); }
    const cb = src.commandBuffer, prev = e.prev;
    let same = !!prev && prev.length === cb.length;
    if (same) for (let i = 0; i < cb.length; i++) if (!Object.is(prev[i], cb[i])) { same = false; break; }
    e.renders++; e.last = window.__ltFrame; e.sumLen += cb.length; if (cb.length > e.maxLen) e.maxLen = cb.length;
    if (same) { e.repeats++; e.streak++; } else { if (e.streak) e.streaks.push(e.streak); e.streak = 0; e.prev = cb.slice(); }
    const t = performance.now(); const r = orw.call(this, renderer, src, camera, parent); const dt = performance.now() - t;
    e.ms += dt; if (same) e.msRepeat += dt;
    return r;
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const BASE = String(opt('base', 'WORKTREE')), TICKS = +opt('ticks', 600), JSONOUT = opt('json', null);
  const cfgs = String(opt('cfg', 'A,E')).split(','), works = String(opt('work', 'fire,dense')).split(',');
  const browser = await launch();
  const cells = [];
  for (const w of works) for (const c of cfgs) {
    const q = [CFG[c].q, WORK[w].enc].filter(Boolean).join('&');
    const { ctx, page } = await boot(browser, { base: BASE, q, protos: [[lifetimeInstaller, {}]] });
    await page.evaluate(() => { window.__ltOn = true; const g = window.__G; g.events.on('poststep', () => { window.__ltFrame++; }); });
    await run(page, { kind: w, ticks: TICKS, render: true, state: false });
    const res = await page.evaluate((T) => {
      const all = window.__lt.map((e) => { if (e.streak) e.streaks.push(e.streak); return e; });
      const cls = (e) => (e.renders < 2 ? 'single' : e.repeats === e.renders - 1 ? 'static' : e.repeats / e.renders >= 0.8 ? 'stable' : e.repeats / e.renders >= 0.2 ? 'mixed' : 'dynamic');
      const groups = {};
      for (const e of all) {
        const k = cls(e); const g = groups[k] || (groups[k] = { objs: 0, renders: 0, repeats: 0, ms: 0, msRepeat: 0, sumLen: 0, life: [] });
        g.objs++; g.renders += e.renders; g.repeats += e.repeats; g.ms += e.ms; g.msRepeat += e.msRepeat; g.sumLen += e.sumLen; g.life.push((e.died ?? e.last) - e.born + 1);
      }
      for (const g of Object.values(groups)) { g.life.sort((a, b) => a - b); g.lifeP50 = g.life[g.life.length >> 1]; g.life = undefined; g.avgLen = Math.round(g.sumLen / Math.max(1, g.renders)); }
      const sites = {};
      for (const e of all) { const s = sites[e.site] || (sites[e.site] = { objs: 0, renders: 0, repeats: 0, ms: 0, died: 0, maxLen: 0 }); s.objs++; s.renders += e.renders; s.repeats += e.repeats; s.ms += e.ms; if (e.died != null) s.died++; s.maxLen = Math.max(s.maxLen, e.maxLen); }
      const top = Object.entries(sites).sort((a, b) => b[1].ms - a[1].ms).slice(0, 14).map(([k, v]) => ({ site: k, ...v, ms: +v.ms.toFixed(1) }));
      const totMs = all.reduce((a, e) => a + e.ms, 0), totRep = all.reduce((a, e) => a + e.msRepeat, 0);
      const streakHist = {}; for (const e of all) for (const s of e.streaks) { const b = s >= 64 ? '64+' : s >= 16 ? '16-63' : s >= 4 ? '4-15' : s >= 2 ? '2-3' : '1'; streakHist[b] = (streakHist[b] || 0) + 1; }
      return { objects: all.length, destroyed: all.filter((e) => e.died != null).length, renders: all.reduce((a, e) => a + e.renders, 0), repeats: all.reduce((a, e) => a + e.repeats, 0), msTotal: +totMs.toFixed(1), msOnRepeats: +totRep.toFixed(1), groups, streakHist, top };
    }, TICKS);
    await ctx.close();
    cells.push({ cfg: c, work: w, ...res });
    console.log(`\n${c} ${w}: ${res.objects} Graphics (${res.destroyed} destroyed), ${res.renders} renders, ${(100 * res.repeats / res.renders).toFixed(1)}% repeat the previous buffer; renderer ${res.msTotal} ms, of which on repeats ${res.msOnRepeats} ms (${(100 * res.msOnRepeats / res.msTotal).toFixed(1)}%)`);
    for (const [k, g] of Object.entries(res.groups)) console.log(`  ${k.padEnd(8)} objs ${String(g.objs).padStart(5)}  renders ${String(g.renders).padStart(6)}  repeat ${(100 * g.repeats / Math.max(1, g.renders)).toFixed(0).padStart(3)}%  renderer ${g.ms.toFixed(1).padStart(7)} ms (on repeats ${g.msRepeat.toFixed(1)})  avg len ${g.avgLen}  life p50 ${g.lifeP50} fr`);
    console.log(`  streaks: ${JSON.stringify(res.streakHist)}`);
    for (const t of res.top.slice(0, 8)) console.log(`  ${t.ms.toFixed(1).padStart(7)} ms  ${String(t.objs).padStart(4)} objs ${String(t.renders).padStart(6)} r ${(100 * t.repeats / Math.max(1, t.renders)).toFixed(0).padStart(3)}% rep  maxLen ${t.maxLen}  ${t.site}`);
  }
  await browser.close();
  if (JSONOUT) writeJSON(JSONOUT, { identities: openedIdentities(), ticks: TICKS, cells });
}
