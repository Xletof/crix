// LIVE: is the build on Pages the one we think, and does it run? After every deploy.
//   node tests/rigs/live.mjs DIR
// The default page, the full look in both arenas: errors, which layers are up, and he really runs and shoots. Then look at the pictures in DIR.
import { mkdirSync } from 'node:fs'; import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'; import { LOOK } from './look.mjs';
const O = 'https://xletof.github.io/crix/', dir = process.argv[2] || '.'; mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ args: ['--no-sandbox'], proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
await Promise.all([['default', O], ['w1', `${O}?${LOOK}&world=w1&room=corridor`], ['w2', `${O}?${LOOK}&world=w2&room=corridor`]].map(async ([n, u]) => {
  const p = await b.newPage({ viewport: { width: 480, height: 800 } }), errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await p.goto(u, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(8000); for (const [x, y] of [[240, 620], [240, 620], [240, 400]]) { await p.mouse.click(x, y); await p.waitForTimeout(1500); }
  await p.keyboard.down('Space'); for (const k of ['KeyD', 'KeyA', 'KeyW', 'KeyS']) { await p.keyboard.down(k); await p.waitForTimeout(1100); await p.keyboard.up(k); } await p.screenshot({ path: `${dir}/live-${n}.png` }); await p.keyboard.up('Space');
  console.log(n, JSON.stringify({ errs, layers: await p.evaluate(() => ({ world: !!globalThis.__crixWorld, shots: !!globalThis.__crixShots, zones: !!globalThis.__crixZones, carry: globalThis.__crixCarry?.stats || null })) })); }));
await b.close();
