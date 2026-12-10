// Diagnostic only (not a test): repeats smoke-arcgrenade §2(a) exactly — same query, seed and waits — and reports
// WHO owns each hazard still live 200 ms after the spawned Captain (c1) dies.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const BASE = 'http://localhost:5173/';
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
page.on('pageerror', (e) => console.log('pageerror', String(e)));
await page.goto(BASE + '?nodlg=1&champdbg=1');
await page.waitForTimeout(4500);
await page.mouse.click(360, 640);
await page.waitForTimeout(800);
await page.evaluate(() => window.game.scene.getScene('Title').scene.start('Game', { mode: 'endless', seed: 5150 }));
await page.waitForFunction(() => !!window.game?.scene?.getScene('Game')?.player, null, { timeout: 20000 });
await page.waitForTimeout(2200);
const out = await page.evaluate(async () => {
  const gs = window.game.scene.getScene('Game');
  const { setGodMode } = await import('/src/systems/debug.js');
  setGodMode(true);
  gs.lives = 9999;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const champsBefore = gs.enemies.getChildren().filter((e) => e.alive && e.isChampion).length;
  const c = gs.spawnChampion(gs.player.x + 380, gs.player.y, 'captain');
  c._nadeCd = 0;
  for (let i = 0; i < 90 && !c._nade; i++) await wait(120);
  const hadFlight = !!c._nade, myNade = c._nade;
  c.hp = 1; c.damage(99999, null);
  await wait(200);
  const live = gs._hazards.filter((h) => !h.dead).map((h) => ({
    kind: h.constructor?.name, isC1sNade: h === myNade, ownerIsC1: h.owner === c,
    ownerKind: h.owner ? (h.owner.isChampion ? 'champion' : h.owner.constructor?.name) : null,
    ownerAlive: !!h.owner?.alive, age: Math.round(h.age ?? -1) }));
  const champsAfter = gs.enemies.getChildren().filter((e) => e.alive && e.isChampion).length;
  return { champsBefore, champsAfter, hadFlight, c1NadeDead: myNade ? myNade.dead : null, live };
});
console.log(JSON.stringify(out));
await browser.close();
