import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { CHROME } from '/home/user/crix/tests/diag-stuck-audit.mjs';
const URL0 = process.env.CRIX_URL || 'http://localhost:5173/';
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
for (const a of ['B2RZ', 'B2RE']) {
  const page = await browser.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`${URL0}?nodlg=1&nofreeze=1&visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2a=${a}&b2aura=1&b2pf=1&b2fc=1&b2tb=1&room=hangar&encdbg=mixed&sector=1`);
  await page.waitForFunction(() => window.game?.scene?.getScene('Title')?.sys?.isActive(), null, { timeout: 60000 });
  await page.keyboard.press('Shift');
  await page.evaluate(() => { const g = window.game; g.scene.getScene('Title').scene.start('Game', { mode: 'endless', seed: 4242 }); });
  await page.waitForFunction(() => { const s = window.game.scene.getScene('Game')?._b2?.voice?.stats?.super?.render; return s && s.readyAtMs > 0; }, null, { timeout: 30000 }).catch(() => null);
  const r = await page.evaluate(() => { const v = window.game.scene.getScene('Game')._b2.voice; return { kind: v.kind, design: v.stats.super.design, render: v.stats.super.render, ctx: v.ctx?.sampleRate ?? null }; });
  console.log(a, JSON.stringify(r), errs.length ? 'ERR ' + errs[0] : '');
  await page.close();
}
await browser.close();
