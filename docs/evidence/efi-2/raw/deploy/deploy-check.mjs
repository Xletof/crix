// EFI-2 deployment check (not a suite): drives a PRODUCTION build the way a handset does, for the three handset arms.
// Title -> ENDLESS -> ~20 s of play -> Pause button -> PERF DATA -> Download JSON. Verifies the build stamp, the
// resolved ?eng tokens, gfx-cache activation and the exported crix-perf/2 JSON; screenshots each arm in play.
// usage: node deploy-check.mjs <baseUrl> <expectedShortSha> <outDir>
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'node:fs';
import path from 'node:path';

const [base, sha, out] = process.argv.slice(2);
if (!base || !sha || !out) { console.error('usage: node deploy-check.mjs <baseUrl> <sha> <outDir>'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
const B2 = 'visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1&b2a=B2RE&b2tb=1&b2ti=1&b2ud=1';
const ARMS = [
  { name: 'r1', q: 'perf=2', active: [], gfx: false },
  { name: 'b2r10', q: `${B2}&perf=2`, active: [], gfx: false },
  { name: 'candidate', q: `${B2}&eng=efi2,b2td&perf=2`, active: ['b2td', 'gfx', 'hudtext', 'lc31'], gfx: true },
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const check = (ok, what, detail = '') => { console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${what}${detail ? ` — ${detail}` : ''}`); if (!ok) failures++; };

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required'] });
for (const arm of ARMS) {
  const url = `${base}${base.includes('?') ? '&' : '?'}${arm.q}`;
  console.log(`\n## ${arm.name}: ${url}`);
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, acceptDownloads: true, hasTouch: false });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message || e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__crixPerf && !!document.querySelector('canvas'), null, { timeout: 60000 });
  await sleep(2500);
  const r0 = await page.evaluate(() => window.__crixPerf.report());
  check(String(r0.meta.build || '').startsWith(sha), 'served build stamp is the deployed commit', r0.meta.build);
  check(r0.meta.flags === `?${arm.q}`, 'the page received the arm\'s query', r0.meta.flags);
  const act = [...(r0.meta.eng?.active || [])].sort();
  check(JSON.stringify(act) === JSON.stringify(arm.active), 'resolved ?eng tokens', `active ${JSON.stringify(act)}, ignored ${JSON.stringify(r0.meta.eng?.ignored)}`);
  check(!!r0.gfxCache?.installed === arm.gfx, 'gfx cache activation', `installed ${r0.gfxCache?.installed}`);
  check(await page.locator('#perf-btn').isVisible(), 'PERF DATA shown on the Title');

  // Title -> ENDLESS (720x1280 view; ENDLESS at (360, 0.782 * 1280))
  const box = await page.locator('canvas').boundingBox();
  const at = (x, y) => [box.x + x * box.width / 720, box.y + y * box.height / 1280];
  await page.mouse.click(...at(360, 1280 * 0.782));
  await sleep(1500);
  check(!(await page.locator('#perf-btn').isVisible()), 'PERF DATA hidden in play');
  // play: hold a move key and keep the mouse moving on the right half for ~20 s
  await page.keyboard.down('KeyW');
  for (let i = 0; i < 20; i++) { await page.mouse.move(...at(500 + (i % 4) * 30, 900)); await sleep(1000); if (i === 8) { await page.keyboard.up('KeyW'); await page.keyboard.down('KeyD'); } }
  await page.keyboard.up('KeyD');
  await page.screenshot({ path: path.join(out, `${arm.name}-play.png`) });
  // Pause button (676, 120)
  await page.mouse.click(...at(720 - 44, 120));
  await sleep(1500);
  check(await page.locator('#perf-btn').isVisible(), 'PERF DATA shown in the Pause menu');
  const stored = await page.evaluate(() => Object.keys(localStorage).filter((k) => /perf/i.test(k)));
  check(stored.length >= 2, 'opening Pause stored the session on the device', JSON.stringify(stored));
  await page.locator('#perf-btn').click();
  await sleep(800);
  check(await page.locator('#perf-panel').isVisible(), 'the PERF DATA panel opens');
  const dl = page.waitForEvent('download', { timeout: 15000 });
  await page.locator('#perf-panel button[data-a="dl"]').click();
  const d = await dl;
  const file = path.join(out, `${arm.name}-${d.suggestedFilename()}`);
  await d.saveAs(file);
  let j = null; try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { /* */ }
  check(!!j, 'Download JSON produced a file that parses', d.suggestedFilename());
  if (j) {
    check(j.schema === 'crix-perf/2', 'schema crix-perf/2', j.schema);
    check(String(j.meta.build).startsWith(sha), 'export carries the build stamp', j.meta.build);
    check(JSON.stringify([...(j.meta.eng?.active || [])].sort()) === JSON.stringify(arm.active) && (j.meta.eng?.ignored || []).length === 0, 'export meta.eng', JSON.stringify(j.meta.eng));
    check(!!j.gfxCache?.installed === arm.gfx, 'export gfxCache.installed', String(j.gfxCache?.installed));
    const play = j.categories?.play;
    check(!!play && play.frames > 0, 'play frames recorded', play ? `${play.frames} frames, ${play.fps ?? play.fpsMean ?? '?'} fps` : 'none');
    check(j.session.starts >= 1, 'a run start recorded', `starts ${j.session.starts}`);
  }
  check(errors.length === 0, 'no page errors', errors.slice(0, 3).join(' | '));
  await ctx.close();
}
await browser.close();
console.log(`\n${failures === 0 ? 'PASS' : `FAIL: ${failures}`} — deployment check of ${base} at ${sha}`);
process.exit(failures ? 1 : 0);
