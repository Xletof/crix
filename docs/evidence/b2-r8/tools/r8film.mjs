// B2-R3 evidence films: every game tick rendered and captured at 60 fps (seeded, deterministic),
// driven through REAL input (CDP touch on the floating sticks and buttons, Playwright keyboard,
// mouse), with every weapon-voice call logged per tick and, with --mix, the WHOLE game audio
// (music, enemy fire, impacts, Supers, the weapon kit) captured on the same virtual clock.
//
// usage: node r3film.mjs OUTDIR FLAGS SCENARIO TICKS [--mix] [--desk]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { CHROME, FIGHT_SEG } from '/home/user/crix/tests/diag-stuck-audit.mjs';
import fs from 'fs';
const [out, flags, SCN, TICKS_S] = process.argv.slice(2);
const TICKS = +TICKS_S, MIX = process.argv.includes('--mix'), DESK = process.argv.includes('--desk'), NOMUSIC = process.argv.includes('--nomusic');
const PORT = process.env.CRIX_PORT || 5173;
fs.mkdirSync(out, { recursive: true });
const args = ['--no-sandbox', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'];
if (MIX) args.push('--autoplay-policy=no-user-gesture-required');
const browser = await chromium.launch({ executablePath: CHROME, args });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: !DESK, isMobile: !DESK });
const MIX_SECS = Math.ceil(TICKS / 60) + 40;
if (MIX) await ctx.addInitScript(({ SECS }) => {
  // the game's only AudioContext becomes an OfflineAudioContext whose clock is the stepped game
  // clock; AudioParam.value writes and the game's own timers (the music's bar loop) follow it
  const SR = 44100, RealOAC = window.OfflineAudioContext;
  window.__t = 1e5;                // the stepped clock's origin, before the context exists
  window.__vt = () => (window.__t || 0);
  window.__vnow = () => (window.__mixCtx ? Math.max(0, (window.__vt() - window.__mixT0) / 1000) : 0);
  window.AudioContext = window.webkitAudioContext = function () {
    const c = new RealOAC(2, SR * SECS, SR);
    window.__mixCtx = c; window.__mixT0 = window.__vt();
    Object.defineProperty(c, 'currentTime', { get: () => window.__vnow() });
    Object.defineProperty(c, 'state', { get: () => 'running' });
    c.resume = () => Promise.resolve(); c.suspend = () => Promise.resolve(); c.close = () => Promise.resolve();
    return c;
  };
  const d = Object.getOwnPropertyDescriptor(AudioParam.prototype, 'value');
  Object.defineProperty(AudioParam.prototype, 'value', { get: d.get, set(v) { if (window.__vparam) this.setValueAtTime(v, window.__vnow()); else d.set.call(this, v); }, configurable: true });
  window.__vparam = true;
  const rST = window.setTimeout.bind(window), rCT = window.clearTimeout.bind(window);
  window.__timers = []; let tid = 1e6;
  window.setTimeout = function (fn, ms = 0, ...a) { if (!window.__vtOn) return rST(fn, ms, ...a); const id = ++tid; window.__timers.push({ id, at: window.__vt() + (ms || 0), fn, a }); return id; };
  window.clearTimeout = function (id) { const i = window.__timers.findIndex((q) => q.id === id); if (i >= 0) window.__timers.splice(i, 1); else rCT(id); };
  window.__runTimers = () => { for (let guard = 0; guard < 200; guard++) { window.__timers.sort((x, y) => x.at - y.at); const q = window.__timers[0]; if (!q || q.at > window.__vt()) break; window.__timers.shift(); try { typeof q.fn === 'function' && q.fn(...q.a); } catch (e) { console.log('timer', e.message); } } };
}, { SECS: MIX_SECS });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('pageerror', e.message));
page.on('console', (m) => { if (/timer|error/i.test(m.text())) console.log('console', m.text()); });
const Q = { expire: 'b2range=1&room=hangar', range: 'b2range=1&room=hangar', strafe: 'b2range=1&room=hangar', stages: 'b2range=1&room=hangar', flick: 'b2range=1&room=hangar', flickdesk: 'b2range=1&room=hangar',
  shield: 'b2range=1&room=hangar', suppress: 'b2range=1&room=hangar', target: 'b2range=1&room=hangar', super: 'b2range=1&room=hangar',
  swarm: 'encdbg=swarmTide&room=hangar&sector=3', crowdshield: 'encdbg=swarmTide&room=hangar&sector=3', aurafight: 'encdbg=swarmTide&room=hangar&sector=3', mix: 'encdbg=mixed&room=hangar&sector=3' }[SCN];
await page.goto(`http://localhost:${PORT}/?nodlg=1&nofreeze=1&visualPilot=v2c&polish=p1&fxPilot=p2a3&${flags}&${Q}`);
await page.waitForFunction(() => window.game?.scene?.getScene('Title')?.sys?.isActive(), null, { timeout: 60000 });
if (MIX) { await page.keyboard.press('Shift'); }   // the game creates its audio on the first gesture
const cdp = DESK ? null : await ctx.newCDPSession(page);
await page.evaluate(async ({ SCN, MIX }) => {
  const g = window.game; g.loop.sleep();
  let s = 12345; Math.random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  window.__t = 1e5; Date.now = () => window.__t;
  if (MIX) window.__vtOn = true;
  window.__adv = (n = 1, render = true) => { for (let i = 0; i < n; i++) { window.__t += 1000 / 60; if (MIX) window.__runTimers(); if (render) g.step(window.__t, 1000 / 60); else g.headlessStep(window.__t, 1000 / 60); } };
  g.scene.getScene('Title').scene.start('Game', { mode: 'endless', seed: 4242 }); window.__adv(2, false);
  const gs = window.__gs = g.scene.getScene('Game');
  for (let i = 0; i < 400 && !gs.roomSpec; i++) window.__adv(1, false);
  const dbg = await import(performance.getEntriesByType('resource').map((r) => r.name).find((n) => /systems\/debug\.js/.test(n)));
  dbg.setGodMode(SCN !== 'shield' && SCN !== 'crowdshield' && SCN !== 'aurafight');
  const P = gs.player;
  const cast = () => { gs.input.keyboard.emit('keydown-F', { repeat: false }); gs.input.keyboard.emit('keyup-F', { repeat: false }); };
  const mk = (x, y, type = 'grunt') => { const e = gs.spawnEnemyAt(type, x, y); e.hp = e.hpMax = 1e6; e.cfg = { ...e.cfg, speed: 0 }; return e; };
  window.__mk = mk;
  if (SCN === 'swarm' || SCN === 'mix' || SCN === 'crowdshield' || SCN === 'aurafight') {
    window.__adv(20, false);
    P.superCharge = 4; cast(); window.__adv(120, false); P.superCharge = 0; gs.events.emit('player-super-changed');
  } else {
    window.__adv(200, false);
    const el = document.getElementById('b2-range'); if (el) el.style.display = 'none';
    P.x = 620; P.y = 1000; P.body.reset(620, 1000);
    // burn the room's one-time alarm flash before the film
    P.superCharge = 4; P.facing = 0; cast(); window.__adv(260, false);
    P.superCharge = 0; gs.events.emit('player-super-changed');
    for (const gg of [...gs.hostileBullets]) for (const bb of gg.getChildren()) if (bb.active) bb.kill();
    const at = { range: [620, 1000], strafe: [800, 900], stages: [700, 900], flick: [800, 860], flickdesk: [800, 860], shield: [800, 900], suppress: [800, 900], target: [800, 900], super: [800, 900] }[SCN] || [800, 900];
    P.x = at[0]; P.y = at[1]; P.body.reset(at[0], at[1]);
    if (SCN === 'range') { mk(P.x + 300, P.y - 80); mk(P.x + 330, P.y + 10); mk(P.x + 290, P.y + 95); }
    if (SCN === 'super' || SCN === 'target') { for (let i = 0; i < 5; i++) mk(P.x + Math.cos(-1.1 + i * 0.36) * 240, P.y + Math.sin(-1.1 + i * 0.36) * 240); }
    if (SCN === 'shield') P.shieldHp = 0;
    if (SCN === 'expire') {
      // a lane bullets cross without touching a wall body or line-of-sight rect, steep enough to keep the end in frame
      const los = gs.losRects || [], bd = gs.roomSpec?.bounds ?? { w: 1600, h: 1600 };
      const walls = (gs.walls?.getChildren?.() || []).map((w) => { const b = w.body; return b ? { x: b.x, y: b.y, right: b.x + b.width, bottom: b.y + b.height } : null; }).filter(Boolean);
      const rects = [...los, ...walls];
      const clear = (x1, y1, a, L) => { for (let k = 0; k <= 60; k++) { const x = x1 + Math.cos(a) * L * k / 60, y = y1 + Math.sin(a) * L * k / 60; if (x < 90 || y < 130 || x > bd.w - 90 || y > bd.h - 90) return false; if (rects.some((r) => x > r.x - 26 && x < r.right + 26 && y > r.y - 26 && y < r.bottom + 26)) return false; } return true; };
      let lane = null;
      for (const a of [-Math.PI / 3, -2 * Math.PI / 3]) { for (let y = 500; y <= bd.h - 200 && !lane; y += 40) for (let x = 250; x <= bd.w - 250 && !lane; x += 40) { if (rects.some((r) => x > r.x - 40 && x < r.right + 40 && y > r.y - 40 && y < r.bottom + 40)) continue; if (clear(x, y, a, 560)) lane = { x, y, a }; } if (lane) break; }
      if (lane) { P.x = lane.x; P.y = lane.y; P.body.reset(lane.x, lane.y); window.__laneA = lane.a; }
      window.__lane = lane;
    }
    window.__adv(30, false); P.facing = 0;
  }
  // every call to the weapon voice, with its tick (the audio stems replay it offline)
  window.__vlog = []; window.__ti = 0;
  const vo = gs._b2?.voice;
  if (vo) for (const m of Object.keys(vo)) if (typeof vo[m] === 'function' && m !== 'destroy') { const f = vo[m]; vo[m] = function (...a) { window.__vlog.push([window.__ti, m, JSON.parse(JSON.stringify(a ?? null))]); return f.apply(this, a); }; }
  window.__mixStart = MIX ? window.__vnow() : 0;
  window.__state = () => {
    const cam = gs.cameras.main, r = window.game.canvas.getBoundingClientRect(), k = r.width / 720, sk = gs._b2?.stats.feel.skin;
    return { c: +((P.superCharge || 0) / 4).toFixed(2), hx: r.left + (P.x - cam.scrollX + cam.x) * k, hy: r.top + (P.y - cam.scrollY + cam.y) * k, rx: r.left, ry: r.top, k,
      gun: sk?.gun?.frame ?? null, sh: P.shieldHp, sup: (P._suppressedMs || 0) > 0, locks: gs._b2?.superInput?.stats?.locks ?? null };
  };
}, { SCN, MIX });

if (NOMUSIC) await page.evaluate(async () => { const u = performance.getEntriesByType('resource').map((r) => r.name).find((n) => /systems\/FX\.js/.test(n)); (await import(u)).setMusicVolume(0); });
// ── input ────────────────────────────────────────────────────────────────
let geo = await page.evaluate(() => window.__state());
const LANE = await page.evaluate(() => window.__lane ?? null);
if (SCN === 'expire') console.log('lane', JSON.stringify(LANE));
const scr = (vx, vy) => ({ x: geo.rx + vx * geo.k, y: geo.ry + vy * geo.k });
const FIRE = { x: 600, y: 1150 }, MOVE = { x: 130, y: 1150 }, DASH = { x: 416, y: 1102 }, SUPER = { x: 534, y: 984 }, R = 80;
const touches = new Map();      // id -> {x, y} (view coords)
const sendTouches = async (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...touches.entries()].map(([id, p]) => ({ ...scr(p.x, p.y), id, radiusX: 4, radiusY: 4, force: 1 })) });
const touch = {
  async down(id, p) { touches.set(id, { ...p }); await sendTouches('touchStart'); },
  async move(id, p) { touches.set(id, { ...p }); await sendTouches('touchMove'); },
  async up(id) {
    if (!touches.has(id)) return;
    touches.delete(id);
    // CDP models each event as the set of fingers still down: lifting one while others stay is
    // a touchMove without it; the last one is a touchEnd with no points
    if (touches.size) await sendTouches('touchMove');
    else await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  },
};
const stick = async (id, home, ang, on) => {
  if (!on) { await touch.up(id); return; }
  const p = { x: home.x + Math.cos(ang) * R, y: home.y + Math.sin(ang) * R };
  if (!touches.has(id)) { await touch.down(id, home); await touch.move(id, p); } else await touch.move(id, p);
};
const keys = new Set();
const key = async (k, down) => { if (down && !keys.has(k)) { keys.add(k); await page.keyboard.down(k); } else if (!down && keys.has(k)) { keys.delete(k); await page.keyboard.up(k); } };
const wasd = async (dirs) => { for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) await key(k, dirs.includes(k[3])); };
const evalP = (fn, a) => page.evaluate(fn, a);
const setCharge = (c) => evalP((c) => { const P = window.__gs.player; if (Math.abs((P.superCharge || 0) - c * 4) > 1e-6) { P.superCharge = c * 4; window.__gs.events.emit('player-super-changed'); } }, c);

// one controller per scenario: input for tick i (before the tick runs)
const FLICKS = [0, 2.5, -1.9, 0.7, 3.0, -0.8, 1.8, -2.6, 0.2, 2.1, -1.2, 2.9, -0.3, 1.2, -2.2, 0.9, 2.6, -1.6, 0.4, -2.9];
const C = {
  async stages(i) { // 0 / 50% / full, 120 ticks each: three bursts and a sweep
    const ph = Math.floor(i / 120), u = i % 120;
    await setCharge([0, 0.5, 1][Math.min(2, ph)]);
    const on = (u >= 6 && u < 40) || (u >= 52 && u < 70) || (u >= 82 && u < 116);
    await stick(2, FIRE, u < 82 ? -0.15 : -0.15 + (u - 82) * 0.012, on);
  },
  async flick(i) { // manual aim through empty space, abrupt flicks; still then moving
    const k = Math.floor(i / 21);
    await setCharge(i < 240 ? 0.5 : 1);
    await stick(2, FIRE, FLICKS[k % FLICKS.length], i % 21 < 18 || i < 6);
    await stick(1, MOVE, i * 0.03, i >= 240);
  },
  async flickdesk(i) { // desktop: SPACE held, WASD flicks (the aim follows the facing), then mouse on the aim stick
    const DIRS = ['D', 'SA', 'W', 'DS', 'A', 'WD', 'S', 'AW', 'D', 'A', 'W', 'S'];
    await setCharge(i < 200 ? 0.5 : 1);
    if (i < 300) { await key('Space', i >= 4 && i < 290); await wasd(DIRS[Math.floor(i / 22) % DIRS.length]); }
    else {
      await key('Space', false); await wasd('');
      const a = FLICKS[Math.floor((i - 300) / 20) % FLICKS.length], h = scr(FIRE.x, FIRE.y), p = scr(FIRE.x + Math.cos(a) * R, FIRE.y + Math.sin(a) * R);
      if (i === 300) { await page.mouse.move(h.x, h.y); await page.mouse.down(); }
      await page.mouse.move(p.x, p.y);
      if (i === TICKS - 2) await page.mouse.up();
    }
  },
  async strafe(i) { // east 0-300, west 300-540, rotating 540+; N/S legs of 50; dash taps at 150 and 420
    const a = i < 300 ? 0 : i < 540 ? Math.PI : Math.PI + (i - 540) * 0.11;
    await setCharge(i < 200 ? 0 : i < 400 ? 0.55 : 1);
    await stick(2, FIRE, a, true);
    const leg = Math.floor(i / 50) & 1;
    await stick(1, MOVE, leg ? Math.PI / 2 : -Math.PI / 2, i < 540);
    if (i === 150 || i === 420) await touch.down(3, DASH);
    if (i === 152 || i === 422) await touch.up(3);
  },
  async range(i) { await key('Space', i >= 30 && i < TICKS - 120); },
  async expire(i) { // range expiry on screen: up a clear diagonal lane, bursts at 0 / 50% / full (touch aim)
    const ph = Math.floor(i / 150), u = i % 150;
    await setCharge([0, 0.5, 1][Math.min(2, ph)]);
    await stick(2, FIRE, LANE ? LANE.a : -Math.PI / 3, u >= 10 && u < 70);
  },
  async super(i) { // tap casts from B2-B's own Super; the second after a recharge
    if (i === 20 || i === 200) await setCharge(1);
    if (i === 60 || i === 260) await key('KeyF', true);
    if (i === 63 || i === 263) await key('KeyF', false);
  },
  async swarm(i) {
    const cur = (FIGHT_SEG.find(([a, b]) => i >= a && i < b) || FIGHT_SEG[FIGHT_SEG.length - 1])[2];
    await wasd(cur); await key('Space', i >= 10);
    if (i === 300) await setCharge(1);
    if (i === 340) await key('KeyF', true);
    if (i === 343) await key('KeyF', false);
  },
  async shield(i) { // facings S, N, E, W; hits from each side; 400 -> break; a refill; bush-free hangar
    if (i === 10) await evalP(() => window.__gs.player.addShield(400));
    const dirs = [[40, 'S'], [80, 'W'], [120, 'D'], [160, 'A'], [200, 'S']];
    const d = dirs.find(([t]) => i >= t - 40 && i < t - 32);
    await wasd(d ? d[1] : '');
    const hits = { 60: 0, 100: Math.PI, 140: Math.PI / 2, 180: -Math.PI / 2, 220: 0, 250: Math.PI, 280: 0.6, 310: 2.4, 340: 0 };
    if (hits[i] != null) await evalP(([a, i]) => { const P = window.__gs.player; P.damage(i === 310 ? P.shieldHp : 45, a); }, [hits[i], i]);
    if (i === 400) await evalP(() => window.__gs.player.addShield(300));
    // a bush (the game's own flag, held for the frames it should apply to)
    await evalP((b) => { const P = window.__gs.player; P.hp = P.hpMax ?? P.hp; if (b) P.hiddenInBush = true; }, i >= 430 && i < 470);
  },
  async suppress(i) { // ready -> suppressed while full (firing, a denied cast) -> released
    if (i === 4) await setCharge(1);
    await stick(2, FIRE, -0.2, (i >= 40 && i < 90) || (i >= 200 && i < 260) || (i >= 420 && i < 460));
    if (i === 120) await evalP(() => window.__gs.player.suppress(4200));
    if (i === 300) { await key('KeyF', true); }
    if (i === 303) { await key('KeyF', false); }
  },
  async target(i) { // desktop: hold F, steer the cone with WASD across five targets, release; recharge; hold and cancel (suppressed)
    if (i === 10) await setCharge(1);
    if (i === 40) await key('KeyF', true);
    if (i >= 50 && i < 150) await wasd(i < 80 ? 'W' : i < 115 ? 'D' : 'S'); else await wasd('');
    if (i === 160) await key('KeyF', false);
    if (i === 300) await setCharge(1);
    if (i === 360) await key('KeyF', true);
    if (i >= 370 && i < 420) await wasd('D'); else if (i >= 150) await wasd('');
    if (i === 430) await evalP(() => window.__gs.player.suppress(1500));
    if (i === 460) await key('KeyF', false);
  },
  async crowdshield(i) { // a real crowd firing at a shielded hero (health topped up so the film continues)
    const cur = (FIGHT_SEG.find(([a, b]) => i >= a && i < b) || FIGHT_SEG[FIGHT_SEG.length - 1])[2];
    if (i === 5) await evalP(() => window.__gs.player.addShield(400));
    await wasd(cur); await key('Space', i >= 10);
    await evalP(() => { const P = window.__gs.player; P.hp = P.hpMax ?? P.hp; });
  },
  async aurafight(i) { // the aura in a sustained fight: shield topped to 400 every 150 ticks, moving through every facing, firing, a held-F Super, a Broken Wings chain
    const cur = (FIGHT_SEG.find(([a, b]) => i >= a && i < b) || FIGHT_SEG[FIGHT_SEG.length - 1])[2];
    if (i % 150 === 5) await evalP(() => window.__gs.player.addShield(400));
    await wasd(cur); await key('Space', i >= 10 && !(i >= 300 && i < 345));
    if (i === 280) await setCharge(1);
    if (i === 300) await key('KeyF', true);
    if (i === 330) await key('KeyF', false);
    if (i === 480 || i === 505 || i === 530) await evalP(() => { const P = window.__gs.player; P.meleeCharge = 99; P.tryMeleeCombo(); });
    await evalP(() => { const P = window.__gs.player; P.hp = P.hpMax ?? P.hp; });
  },
  async mix(i) { // a normal fight with music: moving, held fire, a held-F targeted Super once charged
    const cur = (FIGHT_SEG.find(([a, b]) => i >= a && i < b) || FIGHT_SEG[FIGHT_SEG.length - 1])[2];
    const holdF = i >= 520 && i < 600;
    await wasd(holdF ? (i < 560 ? 'D' : 'W') : cur);
    await key('Space', i >= 10 && !holdF);
    if (i === 480) await setCharge(1);
    await key('KeyF', holdF);
  },
};
const WIDE = SCN === 'swarm' || SCN === 'mix' || SCN === 'crowdshield' || SCN === 'aurafight' || SCN === 'super' || SCN === 'target' || SCN === 'expire';
const log = [];
for (let i = 0; i < TICKS; i++) {
  await C[SCN](i);
  const r = await page.evaluate((i) => { window.__ti = i; window.__adv(1, true); return window.__state(); }, i);
  geo = r; log.push(r);
  const clip = WIDE ? { x: 0, y: Math.max(84, Math.min(844 - 540, Math.round(r.hy - 300))), width: 390, height: 540 } : { x: 0, y: Math.max(84, Math.min(844 - 300, Math.round(r.hy - 150))), width: 390, height: 300 };
  if (!process.argv.includes('--noshots')) await page.screenshot({ path: `${out}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 88, clip });
}
for (const k of [...keys]) await key(k, false);
const st = await page.evaluate(() => { const b = window.__gs._b2.stats; const sk = b.feel.skin; return { shots: b.shots, presses: b.presses, pressTouch: b.pressTouch, pressMouse: b.pressMouse, pressKey: b.pressKey, skin: sk ? { name: sk.name, rounds: sk.rounds, links: sk.r2?.links?.drawn ?? null, dis: sk.r2?.dis ?? null, ends: sk.r2?.ends ?? null, r3: sk.r3 ?? null, cloak: sk.cloak, inv: b.feel.inv.bad, drawnBad: sk.drawn.bad } : null, superInput: b.superInput, voice: window.__gs._b2.voice?.stats ?? null }; });
st.fx = await page.evaluate(async () => { const u = performance.getEntriesByType('resource').map((r) => r.name).find((n) => /systems\/FX\.js/.test(n)); const d = (await import(u)).__fxDebug(); return { audio: d.hasAudioCtx, music: d.musicStarted, tier: d.musicTier, barVoices: d.musicBarVoices, timer: d.hasMusicLoopTimer }; });
console.log('fx', JSON.stringify(st.fx));
fs.writeFileSync(`${out}/vlog.json`, JSON.stringify(await page.evaluate(() => window.__vlog)));
fs.writeFileSync(`${out}/log.json`, JSON.stringify({ log, st }));
console.log(JSON.stringify(st));
if (MIX) {
  // render the whole game's audio and cut it to the film (tick 0 = the first captured frame)
  const b64 = await page.evaluate(async () => {
    window.__vparam = false;
    const c = window.__mixCtx; if (!c) return null;
    const buf = await c.startRendering();
    const SR = buf.sampleRate, off = Math.round(window.__mixStart * SR);
    const n = Math.min(buf.length - off, Math.round((window.__ti + 1) / 60 * SR));
    const L = buf.getChannelData(0).subarray(off, off + n), Rr = buf.getChannelData(buf.numberOfChannels > 1 ? 1 : 0).subarray(off, off + n);
    let peak = 0; const pcm = new Int16Array(n * 2);
    for (let i = 0; i < n; i++) { peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rr[i])); pcm[2 * i] = Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767))); pcm[2 * i + 1] = Math.max(-32767, Math.min(32767, Math.round(Rr[i] * 32767))); }
    const hdr = new ArrayBuffer(44), v = new DataView(hdr), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + pcm.byteLength, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, pcm.byteLength, true);
    const all = new Uint8Array(44 + pcm.byteLength); all.set(new Uint8Array(hdr), 0); all.set(new Uint8Array(pcm.buffer), 44);
    let bin = ''; for (let i = 0; i < all.length; i += 0x8000) bin += String.fromCharCode.apply(null, all.subarray(i, i + 0x8000));
    return { b64: btoa(bin), peak, start: window.__mixStart, music: !!(window.__fxd?.musicStarted) };
  });
  if (b64) { fs.writeFileSync(`${out}/mix.wav`, Buffer.from(b64.b64, 'base64')); console.log(`mix: peak ${b64.peak.toFixed(3)}, starts at ${b64.start.toFixed(3)}s of the context`); }
  else console.log('mix: no audio context was created');
}
await browser.close();
