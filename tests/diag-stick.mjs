// DIAG: FROM THE THUMB TO HIS FEET. Measures the move stick on the real game: the HUD's own touch handlers, the player's own update and the
// physics, 60 steps a second, nothing random in the room (no enemies). Prints numbers; it does not pass or fail.
//
// usage: node tests/diag-stick.mjs [--base=http://localhost:5173/] [--q=feel=f1] [--json]
// Lengths are picture px (720 wide): on a phone about 10 to 11 to the millimetre. The thumb of "play" is a model, not a person: strokes of 45 to
// 95 px at 500 to 1000 px/s toward a wanted direction that changes every 0.25 to 0.7 s, inside the reach of a thumb, with 1 px of tremor.
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const base = opt('base', 'http://localhost:5173/'), q = opt('q', '');
const br = await chromium.launch({ args: ['--no-sandbox'] }), page = await br.newPage({ viewport: { width: 720, height: 1280 } }), errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto(`${base}?nodlg=1&room=hangar${q ? `&${q}` : ''}`); await page.waitForFunction(() => window.game?.scene?.getScene('Title')?.sys?.isActive(), null, { timeout: 60000 });
const out = await page.evaluate(() => {
  const g = window.game, DT = 1000 / 60; g.loop.sleep(); let T = 1e5; Date.now = () => T; let s = 99; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const adv = (n = 1) => { for (let i = 0; i < n; i++) { T += DT; g.headlessStep(T, DT); } };
  g.scene.getScene('Title').scene.start('Game', { mode: 'endless', seed: 7 }); adv(60);
  const gs = g.scene.getScene('Game'), hud = g.scene.getScene('HUD'), P = gs.player, TOP = 380, stick = hud.moveStick;
  gs.arenaActive = false; gs._spawnQueue = []; const sweep = () => { for (const e of gs.enemies.getChildren().slice()) gs._destroyEnemyFully(e); }; sweep();
  const spot = { x: 1260, y: 720 }, V = () => P.body.velocity, sp = () => Math.hypot(V().x, V().y), ptr = (x, y) => ({ id: 1, x, y, time: T, moveTime: T, downTime: T, event: { timeStamp: T } });
  const rest = () => { stick.forceRelease(); P.setMoveInput({ x: 0, y: 0, force: 0 }); P._hurtStaggerMs = 0; P.hp = P.hpMax; sweep(); P.body.reset(spot.x, spot.y); adv(20); P.body.reset(spot.x, spot.y); };
  const down = (x, y) => stick.handleDown(ptr(x, y)), move = (x, y) => stick.handleMove(ptr(x, y)), up = (x, y) => stick.handleUp(ptr(x, y));
  /** Thumb from a to b at v px/s, two moves a frame as a 120 Hz screen gives; f(tick) after every tick. */
  const stroke = (a, b, v, f) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / v / DT * 1000 * 2)); for (let i = 1; i <= n; i++) { move(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); if (i % 2 === 0 || i === n) { adv(); f?.(); } } };
  const r = {}, X = 180, Y = 1050;
  r.push = [8, 12, 16, 20, 27, 36, 45, 60, 75, 90, 120].map((d) => { rest(); down(X, Y); adv(2); stroke([X, Y], [X + d, Y], 600); adv(15); const v = Math.round(100 * sp() / TOP); up(X + d, Y); return [d, v]; });
  { rest(); down(X, Y); let n = 0, first = 0, full = 0; stroke([X, Y], [X + 130, Y], 700, () => { n++; if (!first && sp() > 0.1 * TOP) first = n; if (!full && sp() > 0.9 * TOP) full = n; }); while (!full && n < 60) { adv(); n++; if (sp() > 0.9 * TOP) full = n; } r.start = { firstMs: Math.round(first * DT), fullMs: Math.round(full * DT) }; adv(15); const x0 = P.x; up(X + 130, Y); let k = 0; while (sp() > 1 && k < 60) { adv(); k++; } r.stop = { ms: Math.round(k * DT), px: Math.round(P.x - x0) }; }
  const turn = (over, dir, v) => { rest(); down(X, Y); stroke([X, Y], [X + over, Y], 700); adv(12); const x0 = P.x; let n = 0, done = 0, far = P.x; const ok = () => (V().x * dir[0] + V().y * dir[1]) > 0.7 * TOP; stroke([X + over, Y], [X + over + dir[0] * 170, Y + dir[1] * 170], v, () => { n++; far = Math.max(far, P.x); if (!done && ok()) done = n; }); while (!done && n < 90) { adv(); n++; far = Math.max(far, P.x); if (ok()) done = n; } up(0, Y); return { ms: done ? Math.round(done * DT) : null, wrongWayPx: Math.round(far - x0) }; };
  r.reverse = { atRing: turn(90, [-1, 0], 800), over40: turn(130, [-1, 0], 800), over80: turn(170, [-1, 0], 800) };
  r.quarter = { atRing: turn(90, [0, -1], 800), over40: turn(130, [0, -1], 800) };
  { rest(); const e = 24; down(e, Y); adv(2); stroke([e, Y], [1, Y], 400); adv(15); r.edge = { landedPx: e, leftSpeed: Math.round(100 * sp() / TOP) }; up(1, Y); }
  const hold = (n) => { for (let i = 0; i < n; i++) { const a = V().x, b = V().y; P.body.reset(spot.x, spot.y); P.body.setVelocity(a, b); adv(); } };      // run on the spot: no wall in the answer
  { rest(); down(X, Y); stroke([X, Y], [X + 110, Y], 700); hold(10); P._hurtStaggerMs = 110; hold(3); up(X + 110, Y); hold(60); r.liftWhileHurt = { speedASecondLater: Math.round(100 * sp() / TOP) }; }
  { rest(); down(X, Y); stroke([X, Y], [X + 100, Y], 700); hold(10); P._hurtStaggerMs = 110; for (let i = 1; i <= 12; i++) { move(X + 100 - i * 16.7, Y); if (i % 2 === 0) hold(1); } hold(40); r.turnWhileHurt = { thumb: 'left', runs: V().x > 20 ? 'right' : V().x < -20 ? 'left' : 'not' }; up(X - 100, Y); }
  // a tremor of 2 px at 30 px out: does his heading shake?
  { rest(); down(X, Y); stroke([X, Y], [X + 30, Y], 300); let lo = 9, hi = -9; for (let i = 0; i < 60; i++) { move(X + 30 + (rnd() - 0.5) * 4, Y + (rnd() - 0.5) * 4); hold(1); if (i > 8 && sp() > 20) { const a = Math.atan2(V().y, V().x); lo = Math.min(lo, a); hi = Math.max(hi, a); } } r.tremor = { headingSwingDeg: hi > lo ? Math.round((hi - lo) * 180 / Math.PI) : null }; up(X, Y); }
  // PLAY: half a minute each of two ways to use a thumb, the same half minute in every build. STROKES: he pushes the way he wants from wherever
  // the thumb is. SPOTS: he puts the thumb on that side of where it landed (the habit a fixed ring teaches). People do both.
  const play = (spots) => { s = 4242; rest(); let px = X, py = Y, left = 0, want = 0, slow = 0, off = 0, n = 0, since = 0, met = true, goal = [X, Y], v = 700; const lag = []; down(px, py);
    for (let i = 0; i < 1800; i++) {
      if (left <= 0) { const th = rnd() * 2 * Math.PI, L = spots ? 30 + rnd() * 80 : 45 + rnd() * 50; left = 15 + rnd() * 27; v = 500 + rnd() * 500;
        if (spots) { goal = [X + Math.cos(th) * L, Y + Math.sin(th) * L]; want = th; } else { goal = [px + Math.cos(th) * L, py + Math.sin(th) * L]; const dx = goal[0] - X, dy = goal[1] - Y, d = Math.hypot(dx, dy); if (d > 150) goal = [X + dx / d * 150, Y + dy / d * 150]; want = Math.atan2(goal[1] - py, goal[0] - px); }
        if (!met) lag.push(since); since = 0; met = false; }
      left--; for (let k = 0; k < 2; k++) { const dx = goal[0] - px, dy = goal[1] - py, d = Math.hypot(dx, dy), m = Math.min(d, v / 120); if (d > 0.5) { px += dx / d * m; py += dy / d * m; } move(px + (rnd() - 0.5) * 2, py + (rnd() - 0.5) * 2); }
      hold(1); n++; since++; const e = Math.abs(Math.atan2(Math.sin(Math.atan2(V().y, V().x) - want), Math.cos(Math.atan2(V().y, V().x) - want))); if (sp() < 0.8 * TOP) slow++; if (e > Math.PI / 4) off++; if (!met && e < Math.PI / 6 && sp() > 0.8 * TOP) { met = true; lag.push(since); } if (i % 200 === 0) sweep(); }
    up(px, py); lag.sort((a, b) => a - b); return { slowerThan80pct: `${Math.round(100 * slow / n)}%`, over45degOff: `${Math.round(100 * off / n)}%`, medianMsToAnswer: Math.round(lag[lag.length >> 1] * DT), p90Ms: Math.round(lag[Math.floor(lag.length * 0.9)] * DT) }; };
  r.strokes = play(false); r.spots = play(true);
  // WALLS: a crate standing free. Leaning on its face while running along it; and running straight at it, clipping a corner by so many px.
  { const b = gs.walls.getChildren().map((w) => w.body).find((c) => Math.round(c.width) === 70 && Math.round(c.height) === 70); rest(); const wish = (x, y, a, n) => { P.body.reset(x, y); for (let i = 0; i < n; i++) { P.setMoveInput({ x: Math.cos(a), y: Math.sin(a), force: 1 }); adv(); } const k = Math.round(100 * sp() / TOP); return k; };
    r.alongAWall = Object.fromEntries([30, 45, 60, 75].map((d) => [`${d}deg into it`, wish(b.x - 24, b.bottom - 4, (d - 90) * Math.PI / 180, 10) + '%'])); r.clipsACornerBy = Object.fromEntries([1, 4, 8, 12, 16, 30].map((d) => [`${d}px`, (wish(b.x - 90, b.y + d, 0, 60), P.x > b.x + 20 ? 'passes' : 'stopped dead')])); rest(); }
  return r;
});
await br.close(); if (process.argv.includes('--json')) console.log(JSON.stringify(out)); else for (const [k, v] of Object.entries(out)) console.log(k.padEnd(14), JSON.stringify(v)); if (errs.length) console.log('PAGE ERRORS', errs.slice(0, 3));
