// STRIP: the hero moving, one row per way of moving, the same frames every time. The first tool to reach for on any pose.
//   node tests/rigs/strip.mjs OUT.png "<extra flags>" http://localhost:5173/ rows [W H Z N EV]
// A row is travel:aim:fire[:dash], travel and aim in eighths of a turn clockwise from the right (travel -1 stands), fire and dash 0|1.
// W H = crop, Z = enlargement, N = pictures, EV = ticks between them. Run it on the previous build too and look at both.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'; import { bootPage } from '../diag-stuck-audit.mjs'; import { LOOK } from './look.mjs'; import { writeFileSync } from 'node:fs';
const [out, more, base, rows, W = '150', H = '120', Z = '2', N = '10', EV = '3'] = process.argv.slice(2), E = `nodlg=1&world=w1&${LOOK}` + more
const b = await chromium.launch({ args: ['--no-sandbox'] }), p = await bootPage(b, { flags: E, baseline: null, base, q: 'room=hangar', viewport: { width: 720, height: 760 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
const url = await p.evaluate(async ([rows, W, H, Z, N, EV]) => {
  const gs = window.__gs, { ROOMS } = await import('/src/data/rooms.js'), Wd = window.__crixWorld; await new Promise((r) => { const f = () => (Wd.built.has('hangar') ? r() : setTimeout(f, 50)); f(); });
  gs._roomModifier = null; window.__headless = true; gs.loadRoom(ROOMS.find((x) => x.id === 'hangar')); window.__adv(200); gs._spawnQueue = []; gs.enemies.getChildren().slice().forEach((e) => gs._destroyEnemyFully(e));
  const R = gs.roomSpec, P = gs.player, sol = [...R.cover.map((c) => [c.x, c.y]), ...R.props.filter((q) => q.solid).map((q) => [q.x, q.y - 40])]; let best = null;
  for (let y = 420; y < R.bounds.h - 380; y += 40) for (let x = 400; x < R.bounds.w - 400; x += 40) { const d = Math.min(...sol.map(([a, c]) => Math.max(Math.abs(a - x) / 330, Math.abs(c - y) / 260))); if (!best || d > best[0]) best = [d, x, y]; }
  P.takeDamage = () => {}; const c = document.createElement('canvas'); c.width = W * Z * N; c.height = H * Z * rows.length; const k = c.getContext('2d'); k.imageSmoothingEnabled = false; const hud = window.game.scene.getScene('HUD'), cam = gs.cameras.main;
  const Q = Math.PI / 4;
  rows.forEach(([tr, aim, fire, dash], r) => {
    const dx = tr < 0 ? 0 : Math.cos(tr * Q), dy = tr < 0 ? 0 : Math.sin(tr * Q); P.body.reset(best[1] - dx * 230, best[2] - dy * 200); window.__adv(1);
    const st = () => { gs._spawnQueue = []; for (const e of gs.enemies.getChildren().slice()) gs._destroyEnemyFully(e); for (const g of gs.hostileBullets) for (const q of g.getChildren()) if (q.active) q.kill(); const mv = tr < 0 ? 0 : 1; P.setMoveInput({ x: dx * mv, y: dy * mv, force: mv }); if (fire) { const f = hud.fireStick; f.active = true; f.vec = { x: Math.cos(aim * Q), y: Math.sin(aim * Q), force: 1 }; P.aim = aim * Q; } else P.facing = aim * Q; };
    gs._spawnQueue = []; for (let i = 0; i < 22; i++) { st(); window.__adv(1); }
    for (let i = 0; i < N; i++) { if (dash && i === 1) P.tryDash(Math.atan2(dy, dx)); for (let j = 0; j < EV - 1; j++) { st(); window.__adv(1); } st(); window.__headless = false; window.__adv(1); const sx = (P.x - cam.worldView.x) * cam.zoom + cam.x, sy = (P.y - cam.worldView.y) * cam.zoom + cam.y; k.drawImage(window.game.canvas, Math.round(sx - W / 2), Math.round(sy - H / 2), W, H, i * W * Z, r * H * Z, W * Z - 4, H * Z - 4); window.__headless = true; }
    hud.fireStick.active = false; hud.fireStick.vec = { x: 0, y: 0, force: 0 }; P.setMoveInput({ x: 0, y: 0, force: 0 }); window.__adv(60);
  }); return c.toDataURL('image/png'); }, [rows.split(',').map((q) => q.split(':').map(Number)), +W, +H, +Z, +N, +EV]);
writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close();
