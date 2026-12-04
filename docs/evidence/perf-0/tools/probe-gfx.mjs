import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.addInitScript(() => { window.__attr = true; let PH; Object.defineProperty(window, 'Phaser', { configurable: true, get() { return PH; }, set(v) { PH = v; const GF = v.GameObjects.GameObjectFactory.prototype, og = GF.graphics; GF.graphics = function (...a) { const o = og.apply(this, a); const L = (new Error().stack || '').split('\n').slice(2).map((x) => x.trim()).filter((x) => /\/src\//.test(x)); o.__site = (L[0] || '?').replace(/^at /, '').replace(/https?:\/\/[^/]+\/src\//, '').replace(/\?[^:]*/, ''); return o; }; } }); });
await page.goto('http://localhost:5173/?nodlg=1&nofreeze=1&' + (process.argv[2] || ''));
await page.waitForFunction(() => window.game?.scene?.getScene('Title')?.sys?.isActive(), null, { timeout: 90000 });
const r = await page.evaluate(async () => {
  const g = window.game; g.loop.sleep(); let t = 1e5; const step = () => { t += 16.67; g.step(t, 16.67); };
  g.scene.getScene('Title').scene.start('Game', { mode: 'endless', seed: 4242 });
  for (let i = 0; i < 400 && !g.scene.getScene('Game')?.roomSpec; i++) step();
  for (let i = 0; i < 200; i++) step();
  const out = [];
  for (const key of ['Game', 'HUD']) {
    const sc = g.scene.getScene(key);
    const walk = (list, path) => { for (const o of list) {
      let area = null;
      if (o.type === 'Graphics') { let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9; const cb = o.commandBuffer; for (let i = 0; i < cb.length; i++) { const v = cb[i]; /* fillRect: code 3? record numeric pairs heuristically */ } const b = o.getBounds ? null : null; }
      const w = o.displayWidth ?? o.width, h = o.displayHeight ?? o.height;
      if (o.type !== 'Graphics' && w && h) area = Math.round(w * h);
      out.push({ scene: key, path, type: o.type, site: o.__site || o.texture?.key || o.name || '', vis: o.visible, alpha: +(o.alpha ?? 1).toFixed(2), blend: o.blendMode, depth: o.depth, sf: o.scrollFactorX, cmds: o.commandBuffer?.length ?? null, area, n: o.list?.length ?? null });
      if ((o.type === 'Container' || o.type === 'Layer') && o.list) walk(o.list, path + '/' + (o.name || o.type));
    } };
    walk(sc.children.list, '');
  }
  return out;
});
for (const o of r.filter((x) => x.vis && (x.area > 100000 || x.type === 'Graphics' && x.cmds > 20 || x.type === 'Layer' || x.type === 'Container' && x.n > 5))) console.log(JSON.stringify(o));
console.log('total', r.length, 'visible', r.filter((x) => x.vis).length);
await browser.close();
