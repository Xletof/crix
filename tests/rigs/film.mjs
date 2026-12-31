// FILM: before and now, the same thumbs on both builds, as JPEG frames (the previous build on :5174, see prev.sh).
//   node tests/rigs/film.mjs DIR ["<flags only the new side has>"]
//   ffmpeg -framerate 30 -i DIR/old/%04d.jpg -framerate 30 -i DIR/now/%04d.jpg -filter_complex vstack -pix_fmt yuv420p -crf 25 film.mp4
// `plan` is the script of the thumbs. For a change behind a flag take that flag out of the old side.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'; import { bootPage } from '../diag-stuck-audit.mjs'; import { LOOK } from './look.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const dir = process.argv[2], more = process.argv[3] || '', E = `nodlg=1&world=w1&${LOOK}`, b = await chromium.launch({ args: ['--no-sandbox'] });
await Promise.all([['old', '', 5174], ['now', more, 5173]].map(async ([k, f, port]) => { mkdirSync(`${dir}/${k}`, { recursive: true }); const p = await bootPage(b, { flags: E + f, baseline: null, base: `http://localhost:${port}/`, q: 'room=hangar', viewport: { width: 720, height: 1280 } });
  const N = await p.evaluate(async () => { const gs = window.__gs, { ROOMS } = await import('/src/data/rooms.js'), W = window.__crixWorld; await new Promise((r) => { const f = () => (W.built.has('hangar') ? r() : setTimeout(f, 50)); f(); }); gs._roomModifier = null; window.__headless = true; gs.loadRoom(ROOMS.find((x) => x.id === 'hangar')); window.__adv(200);
    const P = gs.player, hud = window.game.scene.getScene('HUD'), cam = gs.cameras.main; P.damage = P.takeDamage = () => {}; for (const w of gs.walls.getChildren()) if (w.body.width < 400 && w.body.height < 400) { w.body.enable = false; w.active = false; }
    const X = gs.roomSpec.bounds.w / 2, Y = gs.roomSpec.bounds.h / 2, q = Math.SQRT1_2, R = 0, L = Math.PI;
    // [ticks, move x, move y, aim (null: not shooting), dash]
    const plan = [[66, 1, 0, null], [60, -1, 0, null], [50, 0, 1, null], [50, 0, -1, null], [70, 1, 0, R], [80, -1, 0, R], [40, 1, 0, R], [40, 1, 0, R, R], [50, -1, 0, R], [36, q, q, Math.PI / 4], [36, -q, -q, Math.PI / 4], [30, 0, 0, null]];
    const T = plan.flatMap(([n, x, y, a, d]) => Array.from({ length: n }, (_, i) => [x, y, a, i === 6 && d != null ? d : null])); P.body.reset(X - 200, Y); window.__adv(40); let n = 0;
    const cv = document.createElement('canvas'); cv.width = 880; cv.height = 400; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
    const tick = () => { gs._spawnQueue = []; for (const e of gs.enemies.getChildren().slice()) gs._destroyEnemyFully(e); for (const g of gs.hostileBullets) for (const z of g.getChildren()) if (z.active) z.kill(); const [x, y, a, d] = T[Math.min(n++, T.length - 1)]; gs._b2.state.mag = 40; P.setMoveInput({ x, y, force: x || y ? 1 : 0 }); const s = hud.fireStick; s.active = a != null; s.vec = a != null ? { x: Math.cos(a), y: Math.sin(a), force: 1 } : { x: 0, y: 0, force: 0 }; P.aiming = a != null; if (a != null) P.aim = a; if (d != null) P.tryDash(d); window.__adv(1); };
    window.__frame = () => { window.__headless = true; tick(); window.__headless = false; tick(); const z = cam.zoom, sx = (P.x - cam.worldView.x) * z + cam.x, sy = (P.y - cam.worldView.y) * z + cam.y, src = window.game.canvas, w = 440, h = 200; c.fillStyle = '#000'; c.fillRect(0, 0, 880, 400); c.drawImage(src, Math.round(Math.max(0, Math.min(src.width - w, sx - 120))), Math.round(sy - h / 2), w, h, 0, 0, 880, 400); return cv.toDataURL('image/jpeg', 0.93); };
    return Math.floor(T.length / 2); });
  for (let i = 0; i < N; i++) writeFileSync(`${dir}/${k}/${String(i).padStart(4, '0')}.jpg`, Buffer.from((await p.evaluate(() => window.__frame())).split(',')[1], 'base64')); console.log(k, N); }));
await b.close();
