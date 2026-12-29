// PROBE: the browser's GPU process dies while a run is on (CDP Browser.crashGpuProcess). Three screenshots in /tmp/crix-gpu-loss: before,
// after, and after a restart, plus the context events and the GPU log. Findings: docs/evidence/perf-tex/gpu-loss.md
// usage: node tests/lab/probes/gpu-loss.mjs <tag> gl|canvas "<eng tokens>" <kills>
import pw from '/opt/node22/lib/node_modules/playwright/index.mjs'; import fs from 'node:fs'; import { openBuild, CFG } from '../lab.mjs';
const [tag, mode, eng, kills] = process.argv.slice(2); const S = '/tmp/crix-gpu-loss'; fs.mkdirSync(S, { recursive: true });
const b = await openBuild('WORKTREE');
const args = ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-accelerated-2d-canvas', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-process-crash-limit', ...(mode === 'canvas' ? ['--disable-3d-apis'] : [])];
const br = await pw.chromium.launch({ args }); const cdp = await br.newBrowserCDPSession();
const ctx = await br.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); const log = [];
p.on('pageerror', (e) => log.push('ERR ' + String(e).slice(0, 160))); p.on('crash', () => log.push('PAGE CRASH')); p.on('console', (m) => /error|warn/.test(m.type()) && log.push(m.text().slice(0, 160)));
await ctx.addInitScript(() => { let P; Object.defineProperty(window, 'Phaser', { configurable: true, get: () => P, set(v) { P = v; const st = v.Game.prototype.step; v.Game.prototype.step = function (...a) { window.__g ||= this; window.__n = (window.__n || 0) + 1; return st.apply(this, a); }; } });
  window.__ev = []; for (const t of ['webglcontextlost', 'webglcontextrestored', 'contextlost', 'contextrestored']) addEventListener(t, (e) => window.__ev.push([t, e.defaultPrevented]), true);
  const gc = HTMLCanvasElement.prototype.getContext; let n2 = 0; window.__c2 = { lost: 0, restored: 0 }; HTMLCanvasElement.prototype.getContext = function (t, ...a) { const c = gc.call(this, t, ...a); if (!this.__s) { this.__s = 1; this.addEventListener('contextlost', () => window.__c2.lost++); this.addEventListener('contextrestored', () => window.__c2.restored++); this.addEventListener('webglcontextlost', () => window.__ev.push('gl lost')); this.addEventListener('webglcontextrestored', () => window.__ev.push('gl restored')); } return c; }; });
await p.goto(`${b.url}?${CFG.EP.q}&nodlg=1${eng ? '&eng=' + eng : ''}`); await p.waitForTimeout(3000);
const start = () => p.evaluate(() => { const g = window.__g; for (const k of ['HUD', 'Game', 'Title']) g.scene.stop(k); g.scene.start('Game', { mode: 'endless', seed: 4242 }); });
await start(); await p.waitForTimeout(3000); await p.screenshot({ path: `${S}/gpu-${tag}-0.png` });
for (let i = 0; i < +(kills || 1); i++) { await cdp.send('Browser.crashGpuProcess').catch((e) => log.push('cdp ' + e.message.slice(0, 80))); await p.waitForTimeout(3000); }
await p.screenshot({ path: `${S}/gpu-${tag}-1.png` }).catch((e) => log.push('shot ' + e.message.slice(0, 80)));
const st = () => p.evaluate(() => ({ r: window.__g.renderer.gl ? 'gl lost=' + window.__g.renderer.gl.isContextLost() : 'canvas', phaserLost: window.__g.renderer.contextLost, ev: window.__ev, c2: window.__c2, steps: window.__n }));
console.log(tag, 'after kill', JSON.stringify(await st()));
await start(); await p.waitForTimeout(3000); await p.screenshot({ path: `${S}/gpu-${tag}-2.png` }); console.log(tag, 'after restart', JSON.stringify(await st()), 'LOG', JSON.stringify(await p.evaluate(() => window.__crixPerf.report().gpuLog.map((x) => x.s + 's ' + x.what + ' ' + (x.renderer || x.runs + ' ' + x.room)))), log.slice(0, 5));
await br.close(); process.exit(0);
