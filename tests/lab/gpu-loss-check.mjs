// LAB: RECOVERY FROM A GPU LOSS (`?eng=on,keep`, systems/gpuRecovery.js; HANDOVER register #33).
//
// The browser's GPU process is really killed (CDP Browser.crashGpuProcess), in the WebGL and in the Canvas renderer.
//   art      a paused run: every texture (as an image, and in WebGL as the GPU holds it), every Text and the whole frame
//            are the same bytes before and after each of three losses 
//            (Chrome's block on WebGL after a second loss is switched off here, or it would never return; the notice
//            check covers that case). The decal layer (blood, scorch) is hidden: it is not kept.
//   title    a loss on the title screen: every texture is the same bytes, no Pause menu
//   pause    a loss in play opens the Pause menu within a second, the fight stands still, and Resume plays on
//   notice   (WebGL) a context that stays away: the notice at once, the reload button after 4 s; a late return removes
//            it; the button reloads the page
//   control  --control: the same art check with `eng=on` must FAIL, or this check proves nothing
//
// usage: node tests/lab/gpu-loss-check.mjs [--mode=gl|canvas] [--cfg=A|E] [--x=motion=m1] [--control]      one browser; about 40 s
import pw from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { openBuild, CFG, opt } from './lab.mjs';

const mode = String(opt('mode', 'gl')), cfg = String(opt('cfg', 'E')), control = !!opt('control', false), webgl = mode === 'gl';
const build = await openBuild(String(opt('base', 'WORKTREE')));
const br = await pw.chromium.launch({ args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-accelerated-2d-canvas', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-process-crash-limit', '--disable-domain-blocking-for-3d-apis', ...(webgl ? [] : ['--disable-3d-apis'])] });
const cdp = await br.newBrowserCDPSession(), results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + String(detail).slice(0, 420) : ''}`); };
const ctx = await br.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await ctx.addInitScript(() => { let P; Object.defineProperty(window, 'Phaser', { configurable: true, get: () => P, set(v) { P = v; const st = v.Game.prototype.step; v.Game.prototype.step = function (...a) { window.__g ||= this; return st.apply(this, a); }; } }); });
const p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e)));
const url = `${build.url}?${[CFG[cfg].q, String(opt('x', '')), 'nodlg=1', 'perf=2', `eng=${control ? 'on' : 'on,keep'}`].filter(Boolean).join('&')}`;
const wait = (ms) => p.waitForTimeout(ms), keep = () => p.evaluate(() => window.__crixPerf.report().candidates.keep);
const title = async () => { await p.waitForFunction(() => window.__g?.scene.isActive('Title'), null, { timeout: 30000 }); await wait(1200); };
const start = async () => { await p.evaluate(() => { const g = window.__g; g.scene.stop('Title'); g.scene.start('Game', { mode: 'endless', seed: 4242 }); }); await wait(3500); };
const kill = async () => { await cdp.send('Browser.crashGpuProcess').catch(() => {}); await wait(3200); };

// every texture's image and GPU pixels, every Text's canvas
const look = () => p.evaluate((webgl) => {
  const g = window.__g, out = {}, gl = webgl ? g.renderer.gl : null;
  const hash = (d) => { const u = new Uint32Array(d.buffer, d.byteOffset, d.byteLength >> 2); let h = 0x811c9dc5, n = 0; for (let i = 0; i < u.length; i++) { h = Math.imul(h ^ u[i], 16777619) >>> 0; if (u[i]) n++; } return `${h.toString(16)}/${n}`; };
  const pic = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return hash(x.getImageData(0, 0, c.width, c.height).data); };
  const gpu = (w) => { const f = gl.createFramebuffer(), old = gl.getParameter(gl.FRAMEBUFFER_BINDING), t = w.webGLTexture, d = new Uint8Array(w.width * w.height * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.readPixels(0, 0, w.width, w.height, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.bindFramebuffer(gl.FRAMEBUFFER, old); gl.deleteFramebuffer(f); return hash(d); };
  for (const [k, t] of Object.entries(g.textures.list)) {
    const s = t.source[0]; if (!s || s.isRenderTexture || /^__/.test(k)) continue;
    const im = t.getSourceImage(); if (im instanceof HTMLCanvasElement) out['img ' + k] = pic(im);
    if (gl && s.glTexture) out['gpu ' + k] = gpu(s.glTexture);
  }
  let n = 0; const walk = (l) => { for (const o of l) { if (o.type === 'Text' && o.text !== '') { out[`text ${n++} ${o.text.slice(0, 16)}`] = pic(o.canvas); if (gl) out[`gputext ${n} ${o.text.slice(0, 16)}`] = gpu(o.frame.source.glTexture); } if (o.list) walk(o.list); } };
  for (const s of g.scene.getScenes(false)) if (s.sys.displayList) walk(s.sys.displayList.list);
  return out;
}, webgl);
const same = (a, b) => { const ks = new Set([...Object.keys(a), ...Object.keys(b)]); return [...ks].filter((k) => a[k] !== b[k]); };

console.log(`GPU LOSS CHECK @ ${build.label}  ${mode} ${cfg}${control ? '  CONTROL (no keep)' : ''}`);
await p.goto(url); await title();
if (!control) {
  await wait(5000);
  const pics = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !/text /.test(k) && !/[0-9a-f]{8}-[0-9a-f]{4}-/.test(k)));
  const a = pics(await look()); await kill(); const d = same(a, pics(await look()));
  const on = await p.evaluate(() => { const s = window.__g.scene; return s.isActive('Title') && !s.isActive('Pause'); });
  check(`title: all ${Object.keys(a).length} textures are the same bytes, no menu opens`, d.length === 0 && Object.keys(a).length > 100 && on, d.slice(0, 8).join(' | '));
}
await start();
const r0 = await p.evaluate(() => window.__g.renderer.type);
check(`the renderer is ${mode}`, r0 === (webgl ? 2 : 1));

// ── art ──
await p.evaluate(() => { const g = window.__g, h = g.scene.getScene('HUD'); g.scene.getScene('Game').decalRT?.setVisible(false); h._openPause(); });
await wait(5000);                       // the copies wait for quiet frames
const a = await look(); await wait(300); const f0 = await p.screenshot(), f00 = await p.screenshot();
const stat0 = await keep();
for (let i = 1; i <= (control ? 1 : 3); i++) {
  await kill();
  const b = await look(), d = same(a, b), f1 = await p.screenshot();
  check(`art, loss ${i}: all ${Object.keys(a).length} pictures are the same bytes`, d.length === 0 && Object.keys(a).length > 200, d.length ? `${d.length} differ: ${d.slice(0, 8).join(' | ')}` : '');
  check(`art, loss ${i}: the frame is the same`, f0.equals(f00) && f0.equals(f1), f0.equals(f00) ? '' : 'the frame was not still before the loss');
}
if (!control) {
  const k = await keep();
  check('nothing was left unrepaired', k.unkept.length === 0 && k.losses === 4 && k.restored === 4, JSON.stringify(k));
  console.log(`      copies ${stat0.copies}, ${stat0.copiedMB.toFixed(1)} MB, held in ${stat0.heldMB.toFixed(2)} MB; copying ${stat0.copyMs.toFixed(0)} ms in all, worst frame ${stat0.worstFrameMs.toFixed(1)} ms (container)`);

  // ── pause ──
  await p.evaluate(() => { const s = window.__g.scene; s.stop('Pause'); s.resume('Game'); s.resume('HUD'); }); await wait(700);
  const st = () => p.evaluate(() => { const s = window.__g.scene, gs = s.getScene('Game'); return { play: s.isActive('Game'), menu: s.isActive('Pause'), hp: gs.player.hp, alive: gs.player.alive, t: Math.round(gs.time.now), e: gs.enemies.getChildren().map((x) => [Math.round(x.x), Math.round(x.y)]).join(';') }; });
  await p.evaluate(() => { window.__g.scene.getScene('Game').player.hp = 900; });
  const before = await st();
  await cdp.send('Browser.crashGpuProcess').catch(() => {}); await wait(1000); const s1 = await st(); await wait(2200); const s2 = await st();
  check('pause: a loss in play opens the Pause menu and the fight stands still', before.play && !before.menu && !s1.play && s1.menu && s1.alive && s1.hp === s2.hp && s1.e === s2.e, JSON.stringify([before.play, s1.menu, s1.hp, s2.hp]));
  await p.evaluate(() => window.__g.scene.getScene('Pause')._resume()); await wait(1500); const s3 = await st();
  check('pause: Resume plays on', s3.play && !s3.menu && s3.e !== s2.e, JSON.stringify([s3.play, s3.hp]));

  // ── notice ──
  const nt = () => p.evaluate(() => { const n = document.getElementById('gpu-notice'); return n && { button: getComputedStyle(n.querySelector('button')).display !== 'none', text: n.innerText.replace(/\s+/g, ' ') }; });
  check('notice: none is left after the losses', (await nt()) === null);
  if (webgl) {
    await p.evaluate(() => { const gl = window.__g.renderer.gl; window.__x = gl.getExtension('WEBGL_lose_context'); window.__x.loseContext(); });
    await wait(700); const n1 = await nt(); await p.screenshot({ path: '/tmp/crix-gpu-notice-1.png' }); await wait(4200); const n2 = await nt(); await p.screenshot({ path: '/tmp/crix-gpu-notice-2.png' });
    check('notice: shown while WebGL is away, with a reload button once it does not return', n1 && !n1.button && n2?.button, JSON.stringify([n1, n2]));
    await p.evaluate(() => window.__x.restoreContext()); await wait(1200);
    check('notice: a late return removes it, the run is still there', (await nt()) === null && (await st()).menu);
    await p.evaluate(() => { window.__mark = 1; window.__x.loseContext(); }); await wait(5300);
    await p.locator('#gpu-notice button').tap(); await p.waitForFunction(() => !window.__mark && window.__crixPerf, null, { timeout: 15000 });
    const log = await p.evaluate(() => window.__crixPerf.report().gpuLog.map((x) => x.what));
    check('notice: the button reloads the page, and the GPU log tells the story', log.at(-1) === 'load' && log.includes('crixrecovered') && log.includes('crixgaveup'), log.slice(-6).join());
  }
}
check('no page errors', errs.length === 0, errs.slice(0, 2).join(' | '));
await br.close();
const bad = results.filter((x) => !x).length;
console.log(control ? (bad ? 'CONTROL OK: without keep the check fails' : 'CONTROL FAILED: the check passes without keep') : bad ? `${bad} of ${results.length} checks FAILED` : `PASS: ${results.length} checks`);
process.exit(control ? (bad ? 0 : 1) : bad ? 1 : 0);
