// B2-R9: the B2-R8 cancellation matrix with real touch events, on the R8 link and the R9 link (both b2fc=1, the
// closure base with B2RE). usage: node fc9.mjs [out.json]   ('off' = the R8 link, 'fix' = the R9 link)
import fs from 'fs';
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { CHROME } from '/home/user/crix/tests/diag-stuck-audit.mjs';
import { TOUCH_LIB } from '/home/user/crix/docs/evidence/b2-r8/tools/fcboot.mjs';
const NOW = process.env.CRIX_URL || 'http://localhost:5173/';
const BASE = 'visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2a=B2RE&b2aura=1&b2pf=1&b2fc=1&b2tb=1';
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });

async function boot(flags) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`${NOW}?nodlg=1&nofreeze=1&${flags}&room=hangar&encdbg=mixed&sector=1`);
  await page.waitForFunction(() => window.game?.scene?.getScene('Title')?.sys?.isActive(), null, { timeout: 60000 });
  await page.evaluate(async () => {
    const g = window.game; g.loop.sleep();
    let s = 12345; Math.random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    window.__t = 1e5; Date.now = () => window.__t;
    window.__adv = (n = 1, dt = 1000 / 60) => { for (let i = 0; i < n; i++) { window.__t += dt; g.headlessStep(window.__t, dt); } };
    g.scene.getScene('Title').scene.start('Game', { mode: 'endless', seed: 4242 }); window.__adv(2);
    const u = performance.getEntriesByType('resource').map((r) => r.name).find((n) => /systems\/debug\.js/.test(n));
    (await import(u)).setGodMode(true);
    const gs = g.scene.getScene('Game'); for (let i = 0; i < 400 && !gs.roomSpec; i++) window.__adv(1); window.__adv(200);
  });
  await page.evaluate(TOUCH_LIB);
  const cdp = await ctx.newCDPSession(page);
  const T = {
    page, ctx, errs, cdp,
    adv: (n) => page.evaluate((n) => window.__adv(n), n),
    snap: () => page.evaluate(() => window.__snap()),
    ev: (fn, a) => page.evaluate(fn, a),
    btn: () => page.evaluate(() => window.__btnPage()),
    touch: (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts }),
  };
  return T;
}
const at = (b, dx = 0, dy = 0, id = 1) => ({ x: b.x + dx, y: b.y + dy, id, radiusX: 4, radiusY: 4, force: 1 });
async function prep(T) { await T.ev(() => { window.__hookScene(); window.__target(); window.__charge(); }); await T.adv(2); return T.btn(); }
const CASES = {
  async quickTap(T) { const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(4); await T.touch('touchEnd', []); await T.adv(30); },
  async holdRelease(T) { const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(20); await T.touch('touchEnd', []); await T.adv(30); },
  async blurRelease(T) { const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14); await T.ev(() => window.dispatchEvent(new Event('blur'))); await T.adv(3); await T.touch('touchEnd', []); await T.adv(40); },
  async blurMoveRelease(T) { const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14); await T.ev(() => window.dispatchEvent(new Event('blur'))); await T.adv(3); await T.touch('touchMove', [at(b, 6, 2)]); await T.adv(2); await T.touch('touchMove', [at(b, 12, 4)]); await T.adv(2); await T.touch('touchEnd', []); await T.adv(40); },
  async blurDragRelease(T) { const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14); await T.ev(() => window.dispatchEvent(new Event('blur'))); await T.adv(3); for (let i = 1; i <= 6; i++) { await T.touch('touchMove', [at(b, -12 * i, -10 * i)]); await T.adv(1); } await T.touch('touchEnd', []); await T.adv(40); },
  async blurThenNewTap(T) { const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14); await T.ev(() => window.dispatchEvent(new Event('blur'))); await T.adv(3); await T.touch('touchEnd', []); await T.adv(6); await T.touch('touchStart', [at(b)]); await T.adv(4); await T.touch('touchEnd', []); await T.adv(40); },
  async blurThenNewHold(T) { const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14); await T.ev(() => window.dispatchEvent(new Event('blur'))); await T.adv(3); await T.touch('touchEnd', []); await T.adv(6); await T.touch('touchStart', [at(b)]); await T.adv(20); await T.touch('touchEnd', []); await T.adv(40); },
  // cancel, then the button reset with NO release callback, then a new press at the same coordinates in
  // the same frame (no tick between): the new press is told apart by the browser's touch-down time
  async blurResetSamePidSameCoords(T) {
    const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14); await T.ev(() => window.dispatchEvent(new Event('blur'))); await T.adv(3);
    await T.ev(() => window.game.scene.getScene('HUD').superButton.forceRelease());   // a reset without a release
    await T.touch('touchEnd', []);                                                      // the old finger lifts: the button no longer holds it
    await T.touch('touchStart', [at(b, 0, 0, 3)]);                                     // a new finger, same spot, same Phaser pointer slot
    const pid = await T.ev(() => window.game.scene.getScene('HUD').superButton.pointerId);
    await T.adv(4); await T.touch('touchEnd', []); await T.adv(40); return { newPressPointerId: pid };
  },
  async blurResetOtherPid(T) {   // the old touch never ends (lost touchend): a new finger takes another slot
    const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14); await T.ev(() => window.dispatchEvent(new Event('blur'))); await T.adv(3);
    await T.ev(() => window.game.scene.getScene('HUD').superButton.forceRelease());
    await T.touch('touchStart', [at(b), at(b, 0, 0, 3)]);
    const pid = await T.ev(() => window.game.scene.getScene('HUD').superButton.pointerId);
    await T.adv(4); await T.touch('touchEnd', [at(b)]); await T.adv(4); await T.touch('touchEnd', []); await T.adv(40); return { newPressPointerId: pid };
  },
  async hiddenRelease(T) {
    const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14);
    await T.ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    await T.adv(3);
    await T.ev(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
    await T.touch('touchEnd', []); await T.adv(40);
  },
  async touchCancel(T) { const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14); await T.touch('touchCancel', []); await T.adv(40); },
  async touchCancelThenTap(T) { const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14); await T.touch('touchCancel', []); await T.adv(6); await T.touch('touchStart', [at(b)]); await T.adv(4); await T.touch('touchEnd', []); await T.adv(40); },
  async pauseResume(T) {
    const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14);
    await T.ev(() => window.game.scene.getScene('HUD')._openPause()); await T.adv(3);
    await T.touch('touchEnd', []); await T.adv(3);
    await T.ev(() => window.game.scene.getScene('Pause')._resume()); await T.adv(6);
    const mid = await T.snap();
    await T.touch('touchStart', [at(b)]); await T.adv(4); await T.touch('touchEnd', []); await T.adv(40); return { afterResume: { fire: mid.fire, phase: mid.phase, deadPress: mid.deadPress } };
  },
  async suppressedThenExpired(T) {   // suppression cancels the hold and ends BEFORE the finger lifts
    const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14);
    await T.ev(() => { const p = window.game.scene.getScene('Game').player; p._suppressedMs = 250; }); await T.adv(30);
    const mid = await T.ev(() => window.game.scene.getScene('Game').player._suppressedMs);
    await T.touch('touchEnd', []); await T.adv(40); return { suppressedMsAtRelease: mid };
  },
  async suppressedAtRelease(T) {   // suppression cancels the hold and is still on when the finger lifts
    const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14);
    await T.ev(() => { const p = window.game.scene.getScene('Game').player; p._suppressedMs = 3000; }); await T.adv(5);
    await T.touch('touchEnd', []); await T.adv(40);
  },
  async death(T) {
    const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14);
    await T.ev(async () => { const u = performance.getEntriesByType('resource').map((r) => r.name).find((n) => /systems\/debug\.js/.test(n)); (await import(u)).setGodMode(false); const p = window.game.scene.getScene('Game').player; p.hp = 0; p.die(); });
    await T.adv(3); await T.touch('touchEnd', []); await T.adv(40);
  },
  async secondFingerOnButton(T) {   // a second finger on the held button is ignored; the first finger's release casts once
    const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(6); await T.touch('touchStart', [at(b), at(b, 5, 5, 2)]); await T.adv(14);
    await T.touch('touchEnd', [at(b)]); await T.adv(4); await T.touch('touchEnd', []); await T.adv(40);
  },
  async moveStickFingerDuringHold(T) {   // a move-stick finger moves and lifts during the hold; the hold still casts once on release
    const b = await prep(T); const m = await T.ev(() => { const h = window.game.scene.getScene('HUD'); const j = h.moveStick; return window.__pagePt(j.baseX ?? j.x ?? 90, j.baseY ?? j.y ?? 700); });
    await T.touch('touchStart', [at(b)]); await T.adv(4); await T.touch('touchStart', [at(b), { x: m.x, y: m.y, id: 5 }]); await T.adv(3);
    for (let i = 1; i <= 5; i++) { await T.touch('touchMove', [at(b), { x: m.x + 8 * i, y: m.y - 4 * i, id: 5 }]); await T.adv(2); }
    await T.touch('touchEnd', [at(b)]); await T.adv(6); await T.touch('touchEnd', []); await T.adv(40);
  },
  async blurWithMoveStickFinger(T) {   // after a blur, a move-stick finger lifting must not reach the Super
    const b = await prep(T); const m = await T.ev(() => { const h = window.game.scene.getScene('HUD'); const j = h.moveStick; return window.__pagePt(j.baseX ?? j.x ?? 90, j.baseY ?? j.y ?? 700); });
    await T.touch('touchStart', [at(b)]); await T.adv(4); await T.touch('touchStart', [at(b), { x: m.x, y: m.y, id: 5 }]); await T.adv(8);
    await T.ev(() => window.dispatchEvent(new Event('blur'))); await T.adv(3);
    await T.touch('touchEnd', [at(b)]); await T.adv(6); await T.touch('touchEnd', []); await T.adv(40);
  },
  async repeatedTaps(T) { for (let k = 0; k < 3; k++) { const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(4); await T.touch('touchEnd', []); await T.adv(40); } },
  async restartDuringHold(T) {   // the real flow: the pause menu (Game and HUD paused), RESTART, the finger lifts in the new run
    const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14);
    await T.ev(() => window.game.scene.getScene('HUD')._openPause()); await T.adv(3);
    await T.ev(() => window.game.scene.getScene('Pause')._restart()); await T.adv(260);
    await T.ev(() => { window.__hookScene(); window.__target(); window.__charge(); }); await T.adv(2);
    const mid = await T.snap();
    await T.touch('touchEnd', []); await T.adv(40);
    const b2 = await T.btn(); await T.ev(() => window.__charge()); await T.touch('touchStart', [at(b2)]); await T.adv(4); await T.touch('touchEnd', []); await T.adv(40);
    return { charged: mid.charge, installs: await T.ev(() => !!window.game.scene.getScene('Game')._b2?.superInput) };
  },
  async quitToTitleDuringHold(T) {   // the real flow: the pause menu, QUIT TO TITLE, the finger lifts on the title
    const b = await prep(T); await T.touch('touchStart', [at(b)]); await T.adv(14);
    await T.ev(() => window.game.scene.getScene('HUD')._openPause()); await T.adv(3);
    await T.ev(() => window.game.scene.getScene('Pause')._quit()); await T.adv(30);
    await T.touch('touchEnd', []); await T.adv(30);
    return { title: await T.ev(() => window.game.scene.getScene('Title').sys.isActive()), gameActive: await T.ev(() => window.game.scene.getScene('Game').sys.isActive()) };
  },
};
const only = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1]?.split(',');
const rows = [];
for (const name of Object.keys(CASES)) {
  if (only && !only.includes(name)) continue;
  const row = { name };
  for (const fc of [0, 1]) {
    const T = await boot(`${BASE}${fc ? '&b2ti=1' : ''}`);
    const s0 = await T.snap(); let extra = null;
    try { extra = await CASES[name](T); } catch (e) { extra = { error: e.message }; }
    const s1 = await T.snap();
    row[fc ? 'fix' : 'off'] = { casts: s1.fire - s0.fire, blasts: s1.blast - s0.blast, deny: s1.deny - s0.deny, chargeAfter: s1.charge, phase: s1.phase, locks: s1.locks, superAiming: s1.superAiming, deadPress: s1.deadPress, btnHeld: s1.btnHeld, cancels: s1.cancels, stale: s1.stale, voice: { wind: (s1.vWind ?? 0) - (s0.vWind ?? 0), rel: (s1.vRel ?? 0) - (s0.vRel ?? 0), blast: (s1.vBlast ?? 0) - (s0.vBlast ?? 0) }, extra, errs: T.errs.slice() };
    await T.ctx.close();
  }
  rows.push(row);
  const f = (r) => `casts ${r.casts} blasts ${r.blasts} deny ${r.deny} charge ${r.chargeAfter} phase ${r.phase} aiming ${r.superAiming} held ${r.btnHeld} voice ${JSON.stringify(r.voice)} cancels ${JSON.stringify(r.cancels)}${r.stale != null ? ` stale ${r.stale}` : ''}${r.extra ? ` ${JSON.stringify(r.extra)}` : ''}${r.errs.length ? ` ERR ${r.errs[0]}` : ''}`;
  console.log(`${name.padEnd(28)} R8: ${f(row.off)}\n${''.padEnd(28)} R9: ${f(row.fix)}`);
}
if (process.argv[2] && !process.argv[2].startsWith('--')) fs.writeFileSync(process.argv[2], JSON.stringify(rows, null, 1));
await browser.close();
