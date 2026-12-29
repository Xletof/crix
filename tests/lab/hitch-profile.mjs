// CRIX PERFORMANCE LAB — one-off stalls: what is the main thread doing in the few frames that take 50 ms or more?
//
//   node tests/lab/hitch-profile.mjs [--base=<spec>+nomin] [--cfg=E] [--eng=] [--cpu=1] [--reps=3] [--canvas] [--top=25] [--out=f.json]
//
// Walks one page through the stalls the handsets reported (docs/evidence/efi-2/handset-results.md): page load to
// Title, the first run start, three restarts, a room change and the last clear of a sector. For each it prints the
// longest single step and the phase total, and (--profile) the V8 sampling profile, inclusive and self time by
// function. CONTAINER figures: a desktop CPU with software GL. Shares are informative, milliseconds are not a phone's.
import { boot, launch, openBuild, CFG, UA, LAB_INIT, opt } from './lab.mjs';
import fs from 'node:fs';

const base = opt('base', 'WORKTREE+nomin'), cfg = opt('cfg', 'E'), eng = opt('eng', ''), cpu = +opt('cpu', 1), reps = +opt('reps', 1);
const prof = !!opt('profile', false), top = +opt('top', 25), only = opt('phase', '');
const q = [CFG[cfg].q, `eng=${eng || 'off'}`].filter(Boolean).join('&');

function summarise(p) {
  const byId = new Map(p.nodes.map((n) => [n.id, n]));
  const self = new Map(); const dt = p.timeDeltas;
  p.samples.forEach((id, i) => self.set(id, (self.get(id) || 0) + dt[i] / 1000));
  const parent = new Map(); for (const n of p.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const nm = (n) => { const f = n.callFrame; return `${f.functionName || '(anon)'}${f.url ? ` :${f.lineNumber + 1}` : ''}`; };
  const S = new Map(), I = new Map();
  for (const [id, ms] of self) {
    const n = byId.get(id); S.set(nm(n), (S.get(nm(n)) || 0) + ms);
    const seen = new Set(); let k = id;
    while (k !== undefined) { const x = nm(byId.get(k)); if (!seen.has(x)) { seen.add(x); I.set(x, (I.get(x) || 0) + ms); } k = parent.get(k); }
  }
  // --under=fn: where the time below that function goes, two levels down
  const under = opt('under', ''); const U = new Map();
  if (under) for (const [id, ms] of self) {
    const path = []; let k = id; while (k !== undefined) { path.push(byId.get(k)); k = parent.get(k); } path.reverse();
    const at = path.findIndex((n) => nm(n).startsWith(under)); if (at < 0) continue;
    const key = path.slice(at, at + 1 + +opt('depth', 2)).map(nm).join(' > '); U.set(key, (U.get(key) || 0) + ms);
  }
  const srt = (m) => [...m].sort((a, b) => b[1] - a[1]);
  return { self: srt(S), incl: srt(I), under: srt(U) };
}

const browser = await launch({ extra: opt('no3d', false) ? ['--disable-3d-apis'] : [] });   // --no3d: WebGL unavailable, so Phaser.AUTO falls back to its Canvas renderer
const build = await openBuild(base);
const all = [];
// Page load to the Title, cold (a fresh context, nothing compiled): the profiler attaches on a blank page of the same
// origin, then the game is opened in it.
async function load(row) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, userAgent: UA.android });
  await ctx.addInitScript(LAB_INIT, { seed: 12345 });
  await ctx.addInitScript(() => {
    let last = 0; window.__gaps = [];
    const tick = (t) => { const n = performance.now(); if (last) window.__gaps.push([+(n - last).toFixed(1), window.__pc.tex]); last = n; if (!window.__titleAt && window.__g?.scene?.getScene('Title')?.sys?.isActive()) window.__titleAt = +n.toFixed(0); if (window.__gaps.length < 600) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  const page = await ctx.newPage();
  const root = new URL(build.url).origin;
  await page.goto(`${root}/__blank`).catch(() => {});
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  if (prof) await cdp.send('Profiler.start');
  await page.goto(`${build.url}?${['nodlg=1', q].filter(Boolean).join('&')}`);
  await page.waitForFunction(() => window.__g?.scene?.getScene('Title')?.sys?.isActive(), null, { timeout: 120000 });
  await page.waitForTimeout(400);
  const res = await page.evaluate(() => ({ titleAt: window.__titleAt, pre: 0, total: null, worst: window.__gaps.map((x, i) => [i, ...x]).sort((a, b) => b[1] - a[1]).slice(0, 4), tex: window.__pc.tex, texMB: +(window.__pc.texBytes / 1048576).toFixed(1), textures: Object.keys(window.__g.textures.list).length }));
  if (prof) { const { profile } = await cdp.send('Profiler.stop'); res.profile = summarise(profile); }
  row.load = res; await ctx.close();
}
for (let r = 0; r < reps; r++) {
  // audio: true would start the music scheduler; these stalls are reported with it on, so the audio graph is built too
  const init = {};
  const row = {};
  if (!only || only.split(',').includes('load')) await load(row);
  const { page } = await boot(browser, { base: build, q, start: false, ua: 'android', audio: true, routes: [], init });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const phase = async (name, fn, arg) => {
    if (only && !only.split(',').includes(name)) { await page.evaluate(fn, arg); return; }
    if (prof) await cdp.send('Profiler.start');
    const res = await page.evaluate(fn, arg);
    if (prof) { const { profile } = await cdp.send('Profiler.stop'); res.profile = summarise(profile); }
    row[name] = res;
  };
  await page.evaluate(() => {
    const PC = window.__pc;
    window.__phase = (n, before) => {
      const out = []; const c0 = { ...PC }; const t0 = performance.now(); if (before) before(); const pre = performance.now() - t0;
      for (let i = 0; i < n; i++) { const t = performance.now(); const u = PC.tex, b = PC.texBytes; window.__step(); out.push([+(performance.now() - t).toFixed(1), PC.tex - u, +((PC.texBytes - b) / 1048576).toFixed(1)]); }
      const s = [...out].map((x, i) => [i, ...x]).sort((a, b) => b[1] - a[1]).slice(0, 4);
      return { pre: +pre.toFixed(1), total: +out.reduce((a, x) => a + x[0], pre).toFixed(1), worst: s, tex: PC.tex - c0.tex, texMB: +((PC.texBytes - c0.texBytes) / 1048576).toFixed(1) };
    };
    // between phases; a floor being painted in the worker (eng=floor) gets the wall time a player's room would give it
    window.__settle = async (n = 60) => { for (let i = 0; i < n; i++) window.__step(); const F = window.__crixFloor; if (F) { await new Promise((r) => setTimeout(r, 0)); await F.idle(); } };
  });
  await phase('runStart', () => window.__phase(40, () => window.__G.scene.getScene('Title').scene.start('Game', { mode: 'endless', seed: 4242 })));
  await page.evaluate(() => window.__settle(120));
  for (let k = 1; k <= 3; k++) {
    await phase(`restart${k}`, () => window.__phase(40, () => { const g = window.__G; g.scene.stop('HUD'); g.scene.stop('Game'); g.scene.start('Game', { mode: 'endless', seed: 4242 }); }));
    await page.evaluate(() => window.__settle(120));
  }
  await phase('roomChange', () => window.__phase(60, () => window.__G.scene.getScene('Game')._transitionToNext()));
  await page.evaluate(() => window.__settle(120));
  await phase('lastClear', () => window.__phase(60, () => {
    const gs = window.__G.scene.getScene('Game');
    gs._waveIdx = (gs._roomArenaCfg?.waves?.length || 1) - 1; gs._spawnQueue = []; gs._waveSpawned = gs._waveCount;
    gs.enemies.getChildren().slice().forEach((e) => gs._destroyEnemyFully(e));
    gs._onWaveCleared(gs._wave);
  }));
  const errs = page.__errs.slice(0, 5); if (errs.length) console.log('page errors:', errs);
  all.push(row); await page.context().close();
}
console.log(`\n${build.label}  cfg ${cfg}  eng=${eng || '-'}  cpu×${cpu}  (container)`);
for (const name of Object.keys(all[0])) {
  console.log(`\n== ${name}`);
  for (const row of all) { const x = row[name]; console.log(`  ${x.titleAt ? `first frame after the Title at ${x.titleAt} ms, ` : ''}before ${x.pre} ms, total ${x.total} ms, uploads ${x.tex} (${x.texMB} MB); worst steps [i, ms, uploads, MB]: ${x.worst.map((w) => JSON.stringify(w)).join(' ')}`); }
  if (prof) {
    const p = all[all.length - 1][name].profile;
    console.log('  inclusive ms:'); for (const [n, ms] of p.incl.slice(0, top)) console.log(`    ${ms.toFixed(1).padStart(8)}  ${n}`);
    if (p.under.length) { console.log(`  under ${opt('under')}:`); for (const [n, ms] of p.under.slice(0, top)) console.log(`    ${ms.toFixed(1).padStart(8)}  ${n}`); continue; }
    console.log('  self ms:'); for (const [n, ms] of p.self.slice(0, Math.min(top, 15))) console.log(`    ${ms.toFixed(1).padStart(8)}  ${n}`);
  }
}
if (opt('out', '')) fs.writeFileSync(opt('out'), JSON.stringify(all.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, { ...v, profile: undefined }]))), null, 1));
await browser.close();
