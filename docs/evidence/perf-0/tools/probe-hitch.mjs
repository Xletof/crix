// Attribute update-phase hitches (>40ms) to functions: CPU profile + in-page frame windows aligned by a marker.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const Q = process.argv[2] || '', TICKS = +(process.argv[3] || 260), BASE = process.argv[4] || 'http://localhost:5173/';
const browser = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await ctx.addInitScript(() => { let s = 12345; Math.random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; });
const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
await page.goto(BASE + '?nodlg=1&nofreeze=1&' + Q);
await page.waitForFunction(() => window.game?.scene?.getScene('Title')?.sys?.isActive(), null, { timeout: 90000 });
await page.evaluate(() => { const g = window.game; window.dispatchEvent(new Event('pointerdown')); g.loop.sleep(); let t = 1e5; window.__st = () => { t += 1000 / 60; g.step(t, 1000 / 60); }; g.scene.getScene('Title').scene.start('Game', { mode: 'endless', seed: 4242 }); for (let i = 0; i < 600 && !g.scene.getScene('Game')?.roomSpec; i++) window.__st(); for (let i = 0; i < 30; i++) window.__st(); });
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start');
const r = await page.evaluate(({ ticks }) => {
  function __marker() { const t = performance.now(); while (performance.now() - t < 30); return t; }
  const m0 = __marker();
  const g = window.game, gs = g.scene.getScene('Game'), frames = [];
  let tA = 0, tB = 0;
  g.events.on('prestep', () => { tA = performance.now(); }); g.events.on('poststep', () => { tB = performance.now(); });
  const seg = [[0, 160, ''], [160, 260, 'A'], [260, 380, 'W'], [380, 99999, 'D']];
  for (let i = 0; i < ticks; i++) {
    const k = gs.keys, cur = seg.find(([a, b]) => i >= a && i < b)[2];
    k.A.isDown = cur.includes('A'); k.D.isDown = cur.includes('D'); k.W.isDown = cur.includes('W');
    const f = i % 300 < 260; if (gs._b2 || gs._b1) gs.cursors.space.isDown = f; else if (f && i % 7 === 0) gs.player.keyboardFire();
    window.__st(); gs.player.hp = gs.player.hpMax;
    frames.push([i, tA, tB]);
  }
  return { m0, frames, room: gs.roomSpec?.id, wave: gs._wave, phase: gs._wavePhase };
}, { ticks: TICKS });
const prof = (await cdp.send('Profiler.stop')).profile;
// align: find the samples in __marker; their first timestamp ~ m0
const byId = new Map(prof.nodes.map((n) => [n.id, n])); const parent = new Map(); for (const n of prof.nodes) for (const c of n.children || []) parent.set(c, n.id);
let ts = prof.startTime; const T = prof.samples.map((id, k) => (ts += prof.timeDeltas[k]));
const mk = prof.samples.findIndex((id) => byId.get(id).callFrame.functionName === '__marker');
const off = T[mk] / 1000 - r.m0;
const hitches = r.frames.filter(([i, a, b]) => b - a > 40);
console.log('hitch frames:', hitches.map(([i, a, b]) => `${i}:${(b - a).toFixed(0)}ms`).join(' '));
for (const [i, a, b] of hitches) {
  const self = new Map(), incl = new Map();
  for (let k = 0; k < prof.samples.length; k++) { const t = T[k] / 1000 - off; if (t < a || t > b) continue; const dt = (prof.timeDeltas[k + 1] || 200) / 1000;
    let n = byId.get(prof.samples[k]); const key = (n) => `${n.callFrame.functionName || '(anon)'} ${(n.callFrame.url || '').replace(/^.*\/(src|deps)\//, '$1/').replace(/\?.*$/, '')}:${n.callFrame.lineNumber + 1}`;
    self.set(key(n), (self.get(key(n)) || 0) + dt);
    const seen = new Set(); let id = n.id; while (id != null) { const nn = byId.get(id); const kk = key(nn); if (!seen.has(kk) && /src\//.test(kk)) { incl.set(kk, (incl.get(kk) || 0) + dt); seen.add(kk); } id = parent.get(id); } }
  console.log(`\n== tick ${i} update ${(b - a).toFixed(0)}ms`);
  console.log(' self:', [...self].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([k, v]) => `${k} ${v.toFixed(0)}ms`).join(' | '));
  console.log(' game-code inclusive:', [...incl].sort((x, y) => y[1] - x[1]).slice(0, 10).map(([k, v]) => `${k} ${v.toFixed(0)}ms`).join(' | '));
}
await browser.close();
