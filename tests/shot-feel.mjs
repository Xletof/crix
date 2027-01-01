// PICTURES OF `?feel=`: the red Super key filling, full, held and used, the blade key and its chain, and the stick's light, as strips of consecutive frames. Look at them.
// usage: node tests/shot-feel.mjs OUTDIR [--q=feel=f1]
import { createRequire } from 'module'; import { mkdirSync, writeFileSync } from 'fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const out = process.argv[2] || 'shots', q = (process.argv.find((a) => a.startsWith('--q=')) || '--q=feel=f1').slice(4); mkdirSync(out, { recursive: true });
const br = await chromium.launch({ args: ['--no-sandbox'] }), page = await br.newPage({ viewport: { width: 720, height: 1280 } }); page.on('pageerror', (e) => console.log('ERR', e.message, (e.stack || '').split('\n')[1]));
await page.goto(`http://localhost:5173/?nodlg=1&room=hangar&${q}`); await page.waitForFunction(() => window.game?.scene?.getScene('Title')?.sys?.isActive(), null, { timeout: 60000 });
await page.evaluate(() => { const g = window.game, DT = 1000 / 60; g.loop.sleep(); let T = 1e5; Date.now = () => T; window.adv = (n = 1) => { for (let i = 0; i < n; i++) { T += DT; g.step(T, DT); } };
  g.scene.getScene('Title').scene.start('Game', { mode: 'endless', seed: 7 }); adv(80); const gs = window.gs = g.scene.getScene('Game'); window.hud = g.scene.getScene('HUD'); gs.arenaActive = false; gs._spawnQueue = []; window.sweep = () => { for (const e of gs.enemies.getChildren().slice()) gs._destroyEnemyFully(e); }; sweep(); adv(40);
  window.charge = (c) => { const p = gs.player; p.superCharge = c; gs.events.emit(c >= 4 ? 'player-super-ready' : 'player-super-changed'); };
  // a strip: n pictures, every `each` ticks, of a square round (x, y)
  window.strip = (n, each, x, y, r, f) => { const c = document.createElement('canvas'), k = Math.min(8, n); c.width = k * r * 2; c.height = Math.ceil(n / k) * r * 2; const G = c.getContext('2d'); for (let i = 0; i < n; i++) { f?.(i); adv(each); G.drawImage(g.canvas, (x - r) * g.canvas.width / 720, (y - r) * g.canvas.height / 1280, r * 2 * g.canvas.width / 720, r * 2 * g.canvas.height / 1280, (i % k) * r * 2, Math.floor(i / k) * r * 2, r * 2, r * 2); } return c.toDataURL('image/png'); }; });
const save = async (name, fn) => writeFileSync(`${out}/${name}.png`, Buffer.from((await page.evaluate(fn)).split(',')[1], 'base64')), full = async (n) => save(n, () => { adv(1); return window.game.canvas.toDataURL('image/png'); });
await save('1-fill', () => { charge(0); adv(60); const B = hud.superButton; return strip(40, 3, B.x, B.y, 110, (i) => { if (i % 10 === 2) charge(Math.min(3.9, (Math.floor(i / 10) + 1) * 0.97)); }); });
await full('1-screen-nearly');
await save('2-ready', () => { const B = hud.superButton; charge(3.9); adv(40); return strip(40, 3, B.x, B.y, 150, (i) => { if (i === 1) charge(4); }); });
await full('2-screen-ready');
await save('3-used', () => { const B = hud.superButton, e = (x, y) => ({ id: 2, x, y, isDown: true }); return strip(24, 3, B.x, B.y, 150, (i) => { if (i === 1) B.handleDown(e(B.x, B.y)); if (i === 5) B.handleUp(e(B.x, B.y)); }); });
await save('4-stick', () => { const S = hud.moveStick, e = (x, y) => ({ id: 1, x, y, isDown: true }); S.handleDown(e(180, 1050)); return strip(24, 3, 180, 1050, 150, (i) => { const a = i / 24 * Math.PI * 3; S.handleMove(e(180 + Math.cos(a) * i * 6, 1050 + Math.sin(a) * i * 5)); }); });
await full('4-screen-run');
// the blade key: three hits, ready, the chain of three, a chain let go
await page.evaluate(() => { hud.moveStick.forceRelease(); hud.moveStick.lost = null; adv(40); window.blade = (c, st = 0, lunge = 0) => { const p = gs.player; p.meleeCharge = c; p._comboStage = st; p._comboWindowMs = st ? 2000 : 0; p._meleeLungeMs = lunge; hud.refreshMelee(); p._meleeLungeMs = 0; }; });
await save('5-blade-fill', () => { blade(0); adv(40); const B = hud.meleeButton; return strip(40, 3, B.x, B.y, 110, (i) => { if (i === 2 || i === 14) blade((i === 2 ? 1 : 2)); }); });
await save('6-blade-ready', () => { const B = hud.meleeButton; return strip(40, 3, B.x, B.y, 130, (i) => { if (i === 2) blade(3); }); });
await save('7-blade-chain', () => { const B = hud.meleeButton; return strip(48, 3, B.x, B.y, 150, (i) => { if (i === 2) blade(0, 1, 180); if (i === 17) blade(0, 2, 180); if (i === 32) blade(0, 0, 200); }); });
await page.evaluate(() => { charge(4); blade(3); adv(70); }); await full('7-screen-both-ready'); await page.evaluate(() => { charge(2); blade(2); adv(70); }); await full('7-screen-both-filling'); await page.evaluate(() => { charge(2); blade(1, 2); adv(30); }); await full('7-screen-chain');
await br.close(); console.log('done');
