// FILMS the staged squad scenes (`?gunners=g2`): the real game frame by frame, with each man's walked path, his spot, his line to
// the player and his state drawn on the copy. Nothing is drawn in the game. Scenes: the SCENES table. Needs the dev server on :5173 and ffmpeg.
//   node tests/film-squad.mjs <scene> <out.mp4>      also writes <out>.jpg, the last frame; about 30 s a scene
// cut: [[ticks, speed], ...]; player: [[tick, x, y], ...] or `pilot` (diag-tactical-engagement.mjs); hurt: [[tick, man, share of full health]]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { CHROME, bootPage } from './diag-stuck-audit.mjs';
import { GLYPHS } from '../src/ui/glyphs.js';
import { spawn } from 'child_process'; import { writeFileSync } from 'fs';
import { installTac } from './diag-tactical-engagement.mjs';
const crate = { men: [['grunt', 1320, 385]], player: [[0, 1320, 520]], seed: 1320 * 7 + 1320 + 520, mid: 470, h: 720 };
const SCENES = {
  crateG1: { ...crate, flags: 'gunners=g1', cut: [[480, 1], [2160, 8]] },
  crateG2: { ...crate, flags: 'gunners=g2', cut: [[600, 1]] },
  pitG1: { flags: 'gunners=g1', seed: 1280 * 7 + 1320 + 520, men: [['shooter', 1280, 360, { elite: true }]], player: [[0, 1320, 520]], mid: 470, h: 720, cut: [[420, 1], [3180, 8]] },
  pitG2: { flags: 'gunners=g2', seed: 1280 * 7 + 1320 + 520, men: [['shooter', 1280, 360, { elite: true }]], player: [[0, 1320, 520]], mid: 470, h: 720, cut: [[600, 1]] },
  pair: { flags: 'gunners=g2', seed: 1, men: [['grunt', 1300, 380], ['shooter', 1340, 370]], player: [[0, 1320, 520]], mid: 500, h: 720, cut: [[720, 1]] },
  open: { flags: 'gunners=g2', seed: 1, men: [['shooter', 760, 250], ['shooter', 860, 250], ['grunt', 800, 220]], player: [[0, 820, 640]], mid: 560, h: 840, cut: [[720, 1]] },
  hide: { flags: 'gunners=g2', seed: 1, pilot: 'hide', men: [['shooter', 760, 330]], player: [[0, 800, 760]], h: 840, cut: [[900, 1]] },
  hideG1: { flags: 'gunners=g1', seed: 1, pilot: 'hide', men: [['shooter', 760, 330]], player: [[0, 800, 760]], h: 840, cut: [[300, 1], [1200, 4]] },
  hurt: { flags: 'gunners=g2', seed: 1, men: [['grunt', 760, 420], ['shooter', 900, 380]], player: [[0, 820, 640]], hurt: [[90, 0, 0.55]], mid: 540, h: 840, cut: [[600, 1]] },
};
const [, , name, out] = process.argv, sc = SCENES[name], H = sc.h || 840;
const b = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const p = await bootPage(b, { base: sc.base || 'http://localhost:5173/', q: `encdbg=1&room=${sc.room || 'hangar'}&sector=1`, seed: 1001, baseline: null, plain: true, flags: sc.flags || '' });
if (sc.pilot) await installTac(p);
for (let k = 0; k < 6; k++) { await p.evaluate((a) => { const gs = window.__gs; gs.arenaActive = false; gs._spawnQueue = []; for (const e of gs.enemies.getChildren().slice()) gs._destroyEnemyFully(e); window.__headless = false; for (let i = 0; i < 12; i++) { gs.player.body.reset(a[1], a[2]); window.__adv(1); } }, sc.player[0]); await p.waitForTimeout(350); }
await p.evaluate(({ G, sc, H }) => {
  const gs = window.__gs, g = window.game, P = gs.player; window.__headless = true; gs.arenaActive = false; gs._spawnQueue = [];
  for (const s of g.scene.scenes) if (s !== gs && s.sys.isActive()) s.sys.setVisible(false);
  for (const e of gs.enemies.getChildren().slice()) gs._destroyEnemyFully(e); gs.__squad = null;
  const keys = sc.player, at = (t) => { let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= t) i++; const a = keys[i], n = keys[i + 1]; if (!n) return [a[1], a[2]]; const k = (t - a[0]) / (n[0] - a[0]); return [a[1] + (n[1] - a[1]) * k, a[2] + (n[2] - a[2]) * k]; };
  P.body.reset(...at(0)); window.__seed(sc.seed || 7); window.__adv(sc.before || 30);  P.body.reset(...at(0)); window.__seed(sc.seed || 7);
  const T = sc.pilot && window.__tac; if (T) T.stage({ seed: sc.seed || 7, fire: 0, player: { mode: sc.pilot, x: sc.player[0][1], y: sc.player[0][2] }, actors: [] });
  const M = sc.men.map(([type, x, y, o]) => ({ e: gs.spawnEnemyAt(type, x, y, o || {}), tr: [], sp: [], pk: [], pin: 0, stuck: 0, max: 0, first: -1, hurt: 0 }));
  const cv = document.createElement('canvas'); cv.width = 720; cv.height = H; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; let t = 0;
  const wid = (s, k) => { let w = 0; for (const ch of s) w += ((G[ch] || [3])[0] + 1) * k; return w - k; };
  const text = (s, x, y, k, col) => { c.fillStyle = col; for (const ch of s) { const q = G[ch]; if (q) for (let r = 0; r < 10; r++) for (let i = 0; i < q[0]; i++) if (q[r + 1] >> (q[0] - 1 - i) & 1) c.fillRect(x + i * k, y + r * k, k, k); x += ((q || [3])[0] + 1) * k; } };
  const plate = (s, x, y, k, ink, bg) => { const w = wid(s, k) + 6 * k, h = 16 * k; x = Math.round(Math.max(6, Math.min(714 - w, x - w / 2))); y = Math.round(Math.max(6, Math.min(H - h - 6, y))); c.fillStyle = bg; c.fillRect(x, y, w, h); text(s, x + 3 * k, y + 3 * k, k, ink); };
  const state = (m) => {
    const e = m.e, q = e._man, sq = gs.__squad; if (m.stuck >= 90) return [`STUCK ${(m.stuck / 60).toFixed(0)} S`, '#fff', '#d81818'];
    if (m.pk.length >= 240) return [`PINNED ${(m.pk.length / 60).toFixed(0)} S`, '#fff', '#d81818'];
    if (q) { if (q.phase === 'back') return [q.path ? 'HURT. TAKES COVER.' : 'CATCHES HIS BREATH', '#080a12', '#ffd050']; if (sq.push) return [m.see ? 'CLOSES IN, SHOOTS' : 'CLOSES IN', '#080a12', '#ffd050']; if (!m.see) return ['COMES ROUND', '#080a12', '#90d8ff']; if (q.flank) return [q.side || q.errand ? 'SWINGS TO THE SIDE' : 'SHOOTS FROM THE SIDE', '#080a12', '#90d8ff']; return [sq.men.length > 1 && sq.front === q ? 'HOLDS HIM THERE' : 'SEES HIM, SHOOTS', '#080a12', '#eef3fa']; }
    if (!m.see) return [e._dest ? 'TAKES A STEP' : 'FINDS NO WAY', '#080a12', '#eef3fa']; return ['SEES HIM, SHOOTS', '#080a12', '#eef3fa'];
  };
  window.__tick = (n) => { for (let i = 0; i < n; i++) { const [x, y] = at(t); if (T) {} else if (sc.walk) { const dx = x - P.x, dy = y - P.y; P.body.reset(x, y); if (dx || dy) P.facing = Math.atan2(dy, dx); } else P.body.reset(x, y); P.hp = P.hpMax; for (const [at0, who, part] of sc.hurt || []) if (at0 === t) M[who].e.damage(M[who].e.hpMax * part, 0, -1); window.__headless = i < n - 1; if (T) T.step(); else window.__adv(1); t++;
    for (const m of M) { const e = m.e; if (!e.active) continue; m.see = e.canSee(P); if (m.see && m.first < 0) m.first = t; if (t % 4 === 0) { m.tr.push([e.x, e.y]); if (m.tr.length > 240) m.tr.shift(); }
      { m.pk.push([e.x, e.y]); for (;;) { let a = 1e9, b2 = -1e9, d = 1e9, f = -1e9; for (const [x2, y2] of m.pk) { a = Math.min(a, x2); b2 = Math.max(b2, x2); d = Math.min(d, y2); f = Math.max(f, y2); } if (Math.hypot(b2 - a, f - d) > 40) m.pk.shift(); else break; } m.pin = Math.max(m.pin, m.pk.length); }
      if (m.see) { m.sp.length = 0; m.stuck = 0; } else { m.sp.push([e.x, e.y]); for (;;) { let a = 1e9, b2 = -1e9, d = 1e9, f = -1e9; for (const [x2, y2] of m.sp) { a = Math.min(a, x2); b2 = Math.max(b2, x2); d = Math.min(d, y2); f = Math.max(f, y2); } if (Math.hypot(b2 - a, f - d) > 40) m.sp.shift(); else break; } m.stuck = m.sp.length; m.max = Math.max(m.max, m.stuck); } } } };
  window.__frame = (speed) => {
    const cam = gs.cameras.main, v = cam.worldView, z = cam.zoom, X = (x) => (x - v.x) * z + cam.x, Yc = (y) => (y - v.y) * z + cam.y, oy = Math.round(Math.max(0, Math.min(1280 - H, (sc.mid != null ? Yc(sc.mid) : Yc(P.y)) - H / 2))), Y = (y) => Yc(y) - oy;
    c.drawImage(g.canvas, 0, oy, 720, H, 0, 0, 720, H);
    for (const m of M) { const e = m.e; if (!e.active) continue; const ex = X(e.x), ey = Y(e.y), px = X(P.x), py = Y(P.y);
      for (let i = 0; i < m.tr.length; i++) { c.fillStyle = `rgba(144,216,255,${(0.25 + 0.7 * i / m.tr.length).toFixed(2)})`; c.fillRect(Math.round(X(m.tr[i][0])) - 3, Math.round(Y(m.tr[i][1]) + 30) - 3, 6, 6); }
      c.setLineDash(m.see ? [] : [10, 10]); c.lineWidth = 3; c.strokeStyle = m.see ? 'rgba(238,243,250,.55)' : 'rgba(255,48,48,.9)'; c.beginPath(); c.moveTo(ex, ey); c.lineTo(px, py); c.stroke(); c.setLineDash([]);
      const q = e._man, d = q ? (q.path ? { x: q.gx, y: q.gy } : null) : e._dest;
      if (d) { const dx = X(d.x), dy = Y(d.y) + 30; if (q) { c.strokeStyle = 'rgba(255,208,80,.9)'; c.lineWidth = 4; c.beginPath(); c.moveTo(ex, ey + 30); for (let i = q.i * 2; i < q.path.length; i += 2) c.lineTo(X(q.path[i]), Y(q.path[i + 1]) + 30); c.stroke(); } c.strokeStyle = '#080a12'; c.lineWidth = 11; const cross = () => { c.beginPath(); c.moveTo(dx - 13, dy - 13); c.lineTo(dx + 13, dy + 13); c.moveTo(dx + 13, dy - 13); c.lineTo(dx - 13, dy + 13); c.stroke(); }; cross(); c.strokeStyle = '#ffd050'; c.lineWidth = 6; cross(); if (M.length === 1) plate('HIS SPOT', dx, dy + 22, 2, '#080a12', '#ffd050'); } }
    for (const m of M) if (m.e.active) { const [s, ink, bg] = state(m); plate(s, X(m.e.x), Y(m.e.y) + (M.length > 1 && m.e.y > P.y + 20 ? 62 : -96), 2, ink, bg); }
    plate(`${(t / 60).toFixed(1)} S${speed > 1 ? `   ×${speed} SPEED` : ''}`.replace('×', 'X'), 90, 8, 3, '#eef3fa', '#080a12');
    return cv.toDataURL('image/jpeg', 0.93);
  };
  window.__sum = () => M.map((m) => ({ type: m.e.enemyType, first: m.first < 0 ? null : +(m.first / 60).toFixed(1), stuck: +(m.max / 60).toFixed(1), pinned: +(m.pin / 60).toFixed(1), at: [Math.round(m.e.x), Math.round(m.e.y)] }));
}, { G: GLYPHS, sc: JSON.parse(JSON.stringify(sc)), H });
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '25', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-threads', '1', out], { stdio: ['pipe', 'inherit', 'inherit'] });
let last, n = 0; for (const [ticks, speed] of sc.cut) for (let i = 0; i < ticks;) { const k = Math.min(12, Math.ceil((ticks - i) / (2 * speed))); const F = await p.evaluate(({ k, speed }) => { const r = []; for (let j = 0; j < k; j++) { window.__tick(2 * speed); r.push(window.__frame(speed).slice(23)); } return r; }, { k, speed }); for (const f of F) { last = Buffer.from(f, 'base64'); ff.stdin.write(last); if (sc.still === n) writeFileSync(out.replace('.mp4', '.jpg'), last); n++; } i += k * 2 * speed; }
for (let i = 0; i < 30; i++) ff.stdin.write(last); if (sc.still == null) writeFileSync(out.replace('.mp4', '.jpg'), last); ff.stdin.end(); await new Promise((r) => ff.on('close', r));
console.log(name, JSON.stringify(await p.evaluate(() => window.__sum())), n, 'frames'); await b.close();
