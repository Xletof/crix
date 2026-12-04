import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto('http://localhost:5173/?nodlg=1&nofreeze=1&' + (process.argv[2] || ''));
await page.waitForFunction(() => window.game?.scene?.getScene('Title')?.sys?.isActive(), null, { timeout: 90000 });
const r = await page.evaluate(async () => {
  const g = window.game; g.loop.sleep(); let t = 1e5; const step = (n) => { for (let i = 0; i < n; i++) { t += 16.67; g.step(t, 16.67); } };
  g.scene.getScene('Title').scene.start('Game', { mode: 'endless', seed: 4242 }); step(200);
  const snap = () => { const out = {}; for (const [k, em] of [['game.events', g.scene.getScene('Game').events], ['sys.events', g.scene.getScene('Game').sys.events], ['hud.events', g.scene.getScene('HUD')?.events], ['game.loopEvents', g.events], ['registry', g.registry.events], ['input', g.scene.getScene('Game').input], ['kb', g.scene.getScene('Game').input?.keyboard], ['scale', g.scale]]) { if (!em) continue; for (const n of em.eventNames()) out[k + ':' + String(n)] = em.listenerCount(n); } return out; };
  const res = []; let prev = snap();
  for (let k = 0; k < 3; k++) {
    g.scene.stop('HUD'); g.scene.stop('Game'); g.scene.start('Game', { mode: 'endless', seed: 4242 }); step(150);
    const cur = snap(); const diff = {}; for (const key of new Set([...Object.keys(prev), ...Object.keys(cur)])) if ((cur[key] || 0) !== (prev[key] || 0)) diff[key] = `${prev[key] || 0}->${cur[key] || 0}`;
    res.push(diff); prev = cur;
  }
  return res;
});
console.log(JSON.stringify(r, null, 1));
await browser.close();
