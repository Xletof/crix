// B2-R8 (from the B2-R7 tool) consecutive rendered frames (60 fps game ticks) around a Super, the shipped link, with or without
// the &b2pd=2 overlay. usage: node pfilm.mjs OUTDIR SCENARIO [--ov] [--dpr=2] [--pre=4] [--n=40] [--flags=..]
import fs from 'fs';
import { launch, boot } from './pboot.mjs';
const LINK = 'visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2a=B2RE&b2aura=1&b2pf=1&b2fc=1';
const [outDir, scn] = process.argv.slice(2);
const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const HEADLESS = process.argv.includes('--headless'), OV = process.argv.includes('--ov'), DPR = +opt('dpr', '1'), N = +opt('n', '40'), EXTRA = opt('flags', '');
fs.mkdirSync(outDir, { recursive: true });
const LIBSRC = fs.readFileSync(new URL('./pmatrix.mjs', import.meta.url), 'utf8');
const LIB = eval('(' + LIBSRC.slice(LIBSRC.indexOf('const LIB = () => {') + 'const LIB = '.length, LIBSRC.indexOf('\n};\n', LIBSRC.indexOf('const LIB = () => {')) + 2) + ')');
const SETUP = {
  crowdTap: [`const a = __lane(480, 20); const c = __at(a, 300); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const u = (i - 2.5) * 46, v = (j - 1.5) * 46; __dummy('grunt', c.x + Math.cos(a) * u - Math.sin(a) * v, c.y + Math.sin(a) * u + Math.cos(a) * v); } return { a };`, 'tapKey'],
  crowdHold: [`const a = __lane(480, 20); const c = __at(a, 300); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const u = (i - 2.5) * 46, v = (j - 1.5) * 46; __dummy('grunt', c.x + Math.cos(a) * u - Math.sin(a) * v, c.y + Math.sin(a) * u + Math.cos(a) * v); } return { a };`, 'holdTouch:12'],
  lineHold: [`const a = __lane(480, 12); for (const d of [140, 200, 260, 320, 380]) { const p = __at(a, d); __dummy('grunt', p.x, p.y); } return { a };`, 'holdTouch:20'],
  lineTap: [`const a = __lane(480, 12); for (const d of [140, 200, 260, 320, 380]) { const p = __at(a, d); __dummy('grunt', p.x, p.y); } return { a };`, 'tapKey'],
  pivotMove: [`const a = __lane(440, 12), L = a - Math.PI / 2; const pl = __at(L, 170); __dummy('grunt', pl.x, pl.y); for (const d of [260, 320, 380]) { const p = __at(a, d); __dummy('grunt', p.x, p.y); } window.__A = a; return { a };`, 'holdMoveA:24'],
  sweep: [`const a = __lane(380, 40); [-40, -20, 0, 20, 40].forEach((s) => { const p = __at(a + s * Math.PI / 180, 300); __dummy('grunt', p.x, p.y); }); window.__A = a; return { a };`, 'holdSweep:48'],
  coverFront: [`const w = __wallLane(180, 360); const p = __at(w.a, w.d - 34); __dummy('grunt', p.x, p.y); return { a: w.a };`, 'tapKey'],
  wall: [`const w = __wallLane(150, 300); P.facing = w.a; return { a: w.a };`, 'tapKey'],
  crowdReal: [`gs.arenaActive = false; gs._spawnQueue = []; const a = __lane(480, 20); const c = __at(a, 300); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const u = (i - 2.5) * 46, v = (j - 1.5) * 46; const e = gs.spawnEnemyAt('grunt', c.x + Math.cos(a) * u - Math.sin(a) * v, c.y + Math.sin(a) * u + Math.cos(a) * v); e.cfg = { ...e.cfg, speed: 0 }; } return { a };`, 'tapKey'],
  crowdRealHold: [`gs.arenaActive = false; gs._spawnQueue = []; const a = __lane(480, 20); const c = __at(a, 300); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const u = (i - 2.5) * 46, v = (j - 1.5) * 46; const e = gs.spawnEnemyAt('grunt', c.x + Math.cos(a) * u - Math.sin(a) * v, c.y + Math.sin(a) * u + Math.cos(a) * v); e.cfg = { ...e.cfg, speed: 0 }; } return { a };`, 'holdTouch:12'],
  pivotDrag: [`const a = __lane(440, 12), L = a - Math.PI / 2; const pl = __at(L, 170); __dummy('grunt', pl.x, pl.y); for (const d of [260, 320, 380]) { const p = __at(a, d); __dummy('grunt', p.x, p.y); } window.__A = a; return { a };`, 'holdDragA:24'],
  behindDrag: [`const a = __lane(300, 12); window.__prefer = null; const n = __at(a, 170); __dummy('grunt', n.x, n.y); for (const d of [200, 250, 300]) { const p = __at(a + Math.PI, d); __dummy('grunt', p.x, p.y); } window.__A = a + Math.PI; return { a };`, 'holdDragA:36'],
  range: [`window.__prefer = null; const a = __lane(720, 20); P.facing = a; return { a };`, 'tapKey'],
}[scn];
const browser = await launch();
const page = await boot(browser, `${LINK}&b2pd=${OV ? 2 : 1}${EXTRA ? `&${EXTRA}` : ''}`, { dpr: DPR });
await page.evaluate(LIB);
const info = await page.evaluate(({ src }) => { window.__prefer = -Math.PI / 2; window.__stage(800, 900); const r = new Function('P', 'gs', src)(window.__gs.player, window.__gs); window.__adv(2); return r; }, { src: SETUP[0] });
let f = 0;
const shot = async () => { if (HEADLESS) { f++; return; } await page.screenshot({ path: `${outDir}/f${String(f++).padStart(3, '0')}.png` }); };
await page.evaluate((H) => { window.__render = !H; window.__adv(2); }, HEADLESS);
// the cast, frame by frame: for a hold, every tick of the hold is filmed too
const [m, nS] = SETUP[1].split(':'); const n = +nS || 0;
await page.evaluate(({ m, n }) => {
  const A = window.__A;
  window.__plan = [];
  if (m === 'tapKey') { window.__plan.push(() => { window.__charge(); window.__keyF(true); }); window.__plan.push(() => window.__keyF(false)); }
  else {
    window.__plan.push(() => { window.__charge(); window.__touchDown(); });
    for (let i = 0; i < n; i++) window.__plan.push(() => {
      if (m === 'holdSweep') window.__touchDrag(A - 0.85 + 1.7 * (i / Math.max(1, n - 1)));
      if (m === 'holdMoveA') window.__move(Math.round(Math.cos(A) * 1.4), Math.round(Math.sin(A) * 1.4));
      if (m === 'holdDragA' && i >= 2) window.__touchDrag(A);
    });
    window.__plan.push(() => { window.__move(0, 0); window.__touchUp(); });
  }
}, { m, n });
const planLen = await page.evaluate(() => window.__plan.length);
const firstFrameOfBlast = { tick: null };
for (let i = 0; i < planLen + N; i++) {
  await page.evaluate((i) => { if (window.__plan[i]) window.__plan[i](); window.__adv(1); }, i);
  if (i >= planLen - 3) await shot();
}
const rep = await page.evaluate(() => { const r = window.__castReport(window.__lastCast()); const c = window.__pd().export().casts.find((q) => q.id === window.__lastCast()); return { ...r, actionable: c.actionable ?? null, remembered: c.remembered ?? null }; });
fs.writeFileSync(`${outDir}/${HEADLESS ? 'report-headless' : 'report'}.json`, JSON.stringify({ scn, info, rep, frames: f }, null, 1));
console.log(scn, OV ? 'overlay' : 'plain', 'frames', f, JSON.stringify({ input: rep?.input, locks: rep?.locks, maxDev: rep?.maxDevFromCentreDeg, ends: rep?.ends, merged: rep?.merged, occl: `${rep?.occludedTicks}/${rep?.liveTicks}` }), page.__errs.length ? page.__errs : '');
await browser.close();
