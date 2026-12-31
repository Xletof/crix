// B2-R7 FINAL DISCHARGE & PROJECTILE INTEGRITY. Standalone, against the dev server on :5173.
//  A  `&b2a=B2RZ` (systems/b2Thunder.js ZAP): Reactor Thunder plus the electrical discharge. B2RT unchanged.
//  B  `&b2pd=1|2` (systems/b2Pellets.js): the Super pellet lifecycle diagnostic (2 = with its overlay);
//     `&b2pf=1` (systems/b2PelletDepth.js): Super pellets in the actors' depth sort (the one confirmed defect).
// Over B2-R4 `&b2r=4&b2iso=1&b2c=1` with the HUMAN-approved R5 aura (`&b2aura=1`).
//
//   0  FLAGS
//   1  RENDERS (Node): R6 pinned bit for bit (buffers and stems, 44.1 and 48 kHz); R7 = R6 + the layer
//      (R6's post-limiter stems identical inside R7; the wind-up rush and the impacts identical; the layer
//      alone: concentrated at the blast, no new onset, no falling glide, under its ceiling, deterministic)
//   2  IN THE GAME (live audio): B2RZ plays its own render (worker), one event per blast with the hand-over;
//      B2RT and B2RZ kits on one context each play their own buffers (null against the Node renders)
//   3  GAMEPLAY PARITY: B2RZ, the diagnostic (1 and 2) and the depth sort = B2-B tick for tick
//   4  THE DIAGNOSTIC: every termination classified (range, wall, Vader's catch, room clear); A/B on injected
//      faults (a stray kill, a silent deactivation, a mid-flight turn are flagged); the overlay only with 2
//   5  PROJECTILE INVARIANTS (the shipped link, taps and touch holds): 5 of 5 spawn, heading / speed /
//      rotation kept, ordinary enemies and the Bulwark field do not consume, one hit per enemy per pellet,
//      every end attributed, pool reuse clean
//   6  THE CORRECTION (&b2pf=1): pellets sorted with the actors (A/B: 26 without), fewer ticks under enemies
//   7  RESTARTS: one install each run, nothing left on the title
//   8  VOICES on the game clock (SWARM TIDE): B2RZ = B2RT's budget
//   9  COST: the R7 render off the main thread; the diagnostic's per-frame cost
//  10  SCOPE
//
// usage: node tests/smoke-b2r7.mjs [--only=0,4]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';
import { CHROME, FIGHT_SEG } from './diag-stuck-audit.mjs';
import { b0Scope } from './b0-scope.mjs';
import { SCOPE_END } from './scope-ledger.mjs';

const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const NOW = process.env.CRIX_URL || 'http://localhost:5173/';
const ONLY = opt('only', '') ? new Set(opt('only', '').split(',').map(Number)) : null;
const on = (n) => !ONLY || ONLY.has(n);
const VIS = 'visualPilot=v2c&polish=p1&fxPilot=p2a3';
const Q_MIXED = 'encdbg=mixed&room=hangar&sector=6';
const Q_SWARM = 'encdbg=swarmTide&room=hangar&sector=3';
const Q_STAGE = 'encdbg=mixed&room=hangar&sector=1';
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`); };
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const firstDiff = (a, b) => { const n = Math.max(a.length, b.length); for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i; return -1; };
const join = (...a) => a.filter(Boolean).join('&');
const HOLD = [[60, 400], [460, 900], [960, 1500]];
const B = join(VIS, 'b2=B');
const R4 = join(VIS, 'b2=B', 'b2r=4', 'b2iso=1', 'b2c=1');
const M = {
  RT: join(R4, 'b2a=B2RT', 'b2aura=1'),            // control: the approved R6 impact
  RZ: join(R4, 'b2a=B2RZ', 'b2aura=1'),            // A: R7 electrical refinement
  RTF: join(R4, 'b2a=B2RT', 'b2aura=1', 'b2pf=1'), // B: R6 + the depth sort
  RZF: join(R4, 'b2a=B2RZ', 'b2aura=1', 'b2pf=1'), // C: R7 + the depth sort
};
const ROOT = new URL('..', import.meta.url).pathname;
const thm = await import(new URL('../src/systems/b2Thunder.js', import.meta.url).href);

// the seeded harness of tests/smoke-b2c.mjs / smoke-b2r6.mjs (same helpers, same trace)
async function boot(flags, { base = NOW, q = Q_STAGE, seed = 4242, god = true, ctx = null, audio = false } = {}) {
  const page = ctx ? await ctx.newPage() : await browser.newPage({ viewport: { width: 720, height: 1280 } });
  page.on('pageerror', (e) => { console.error(`pageerror: ${e.message}`); results.push({ name: `pageerror ${e.message}`, ok: false }); });
  await page.goto(`${base}?nodlg=1&look=r1&nofreeze=1${flags ? `&${flags}` : ''}&${q}`);
  await page.waitForFunction(() => window.game?.scene?.getScene('Title')?.sys?.isActive(), null, { timeout: 60000 });
  if (audio) await page.keyboard.press('Shift');   // the game creates its AudioContext on the first gesture
  await page.evaluate(async ({ seed, god }) => {
    const g = window.game; g.loop.sleep(); g.loop.delta = 15;
    let s = 12345; window.__draws = 0;
    window.__seed = (n) => { s = (n >>> 0) || 1; };
    Math.random = () => { window.__draws++; s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    window.__t = 1e5; Date.now = () => window.__t;
    window.__headless = true;
    window.__adv = (n = 1, dt = 1000 / 60) => { for (let i = 0; i < n; i++) { window.__t += dt; if (window.__headless) g.headlessStep(window.__t, dt); else g.step(window.__t, dt); } };
    window.__mod = async (re) => { const u = performance.getEntriesByType('resource').map((r) => r.name).find((n) => re.test(n)); return u ? import(u) : null; };
    g.scene.getScene('Title').scene.start('Game', { mode: 'endless', seed }); window.__adv(2);
    window.__dbg = await window.__mod(/systems\/debug\.js/);
    if (god !== null) window.__dbg.setGodMode(god);
    window.__cfg = await window.__mod(/\/src\/config\.js/);
    const gs = window.__gs = g.scene.getScene('Game');
    for (let i = 0; i < 400 && !gs.roomSpec; i++) window.__adv(1);
    window.__adv(20);
    window.__ev = {}; window.__evN = 0;
    const em = gs.events.emit.bind(gs.events);
    gs.events.emit = (n, ...a) => { window.__ev[n] = (window.__ev[n] || 0) + 1; window.__evN++; return em(n, ...a); };
    const fnv = (str) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0; return h; };
    window.__clear = () => {
      gs.arenaActive = false; gs._spawnQueue = [];
      gs.enemies.getChildren().slice().forEach((e) => gs._destroyEnemyFully(e));
      for (const gg of [...gs.hostileBullets, gs.playerBullets, gs.playerRifleBullets, gs.playerSuperBullets]) for (const bb of gg.getChildren()) if (bb.active) bb.kill();
    };
    window.__stage = (x = 800, y = 900) => { window.__adv(200); window.__clear(); window.__adv(3); window.__clear(); const P = gs.player; P.x = x; P.y = y; P.body.reset(x, y); P.superCharge = 0; P.meleeCharge = 0; window.__adv(60); window.__clear(); P.superCharge = 0; P.meleeCharge = 0; };
    window.__spots = (d, n, gap = 0.16) => {
      const P = gs.player, rects = gs.losRects || [], b = gs.roomSpec?.bounds ?? { w: 1600, h: 1600 };
      const cut = (x1, y1, x2, y2, r) => {
        let t0 = 0, t1 = 1; const dx = x2 - x1, dy = y2 - y1;
        const pp = [-dx, dx, -dy, dy], qq = [x1 - (r.x - 30), (r.right + 30) - x1, y1 - (r.y - 30), (r.bottom + 30) - y1];
        for (let i = 0; i < 4; i++) {
          if (pp[i] === 0) { if (qq[i] < 0) return false; } else { const t = qq[i] / pp[i]; if (pp[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } }
        }
        return true;
      };
      const ok = (a) => { const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d; return x > 130 && y > 170 && x < b.w - 130 && y < b.h - 130 && !rects.some((r) => cut(P.x, P.y, x, y, r)); };
      for (let k = 0; k < 126; k++) {
        const a0 = k * 0.05;
        if (Array.from({ length: n }, (_, i) => ok(a0 + i * gap)).every(Boolean)) return Array.from({ length: n }, (_, i) => ({ x: P.x + Math.cos(a0 + i * gap) * d, y: P.y + Math.sin(a0 + i * gap) * d, a: a0 + i * gap }));
      }
      return null;
    };
    window.__dummy = (type, x, y, hp = 1e6) => { const e = gs.spawnEnemyAt(type, x, y); e.hp = e.hpMax = hp; e.cfg = { ...e.cfg, speed: 0 }; return e; };
    window.__ring = (n, r, a0 = -Math.PI / 2, step = 0.6) => { const P = gs.player; return Array.from({ length: n }, (_, i) => window.__dummy('grunt', P.x + Math.cos(a0 + i * step) * r, P.y + Math.sin(a0 + i * step) * r)); };
    window.__keyF = (down) => gs.input.keyboard.emit(down ? 'keydown-F' : 'keyup-F', { repeat: false });
    // pellets the next blast fires: angle and damage of each
    window.__pellets = [];
    const grp = gs.playerSuperBullets, f0 = grp.fire;
    grp.fire = function (x, y, a, sp, dmg, ...r) { const b = f0.call(this, x, y, a, sp, dmg, ...r); window.__pellets.push({ a, dmg }); return b; };
    window.__trace = ({ seed, ticks, seg, hold, superTaps = [], melee = [], kill = [] }) => {
      const K = gs.keys, cam = gs.cameras.main, kb = gs.input.keyboard;
      window.__seed(seed); window.__draws = 0; window.__evN = 0; window.__ev.addedtoscene = 0; window.__ev.removedfromscene = 0;
      const hashes = []; const f = (v) => (Math.round(v * 1000) / 1000).toString();
      for (let i = 0; i < ticks; i++) {
        const P = gs.player;
        const cur = seg.find(([a, bb]) => i >= a && i < bb)[2];
        K.A.isDown = cur.includes('A'); K.D.isDown = cur.includes('D'); K.W.isDown = cur.includes('W'); K.S.isDown = cur.includes('S');
        gs.cursors.space.isDown = hold.some(([a, bb]) => i >= a && i < bb);
        // the B2-1 F press (the path the closure edited): charge it, press it, release next tick
        if (superTaps.includes(i)) { P.superCharge = 4; kb.emit('keydown-F', { repeat: false }); }
        if (superTaps.includes(i - 1)) kb.emit('keyup-F', {});
        if (melee.includes(i)) { P.meleeCharge = 99; P.tryMeleeCombo(); }
        if (kill.includes(i)) P.damage(99999);
        window.__adv(1);
        const w = gs._b2?.state;
        let s2 = `${i}|${f(P.x)},${f(P.y)},${f(P.hp)},${P.shieldHp},${P.alive},${f(P.superCharge)},${f(P.meleeCharge)},${w ? `${w.mag},${f(w.cool)},${f(w.reloadLeft)}` : '-'}|${f(cam.scrollX)},${f(cam.scrollY)}|${f(gs.time.timeScale)}|k${gs.runKills}|`;
        for (const e of gs.enemies.getChildren()) if (e.active) s2 += `${e.enemyType}:${f(e.x)},${f(e.y)},${Math.round(e.hp)},${e.state};`;
        for (const g2 of [...gs.hostileBullets, gs.playerBullets, gs.playerRifleBullets, gs.playerSuperBullets]) for (const bb of g2?.getChildren?.() || []) if (bb.active) s2 += `b${f(bb.x)},${f(bb.y)},${bb.damage};`;
        // display-list bookkeeping (a pooled image created) is presentation, not the fight
        s2 += `|d${window.__draws}|e${window.__evN - (window.__ev.addedtoscene || 0) - (window.__ev.removedfromscene || 0)}`;
        hashes.push(fnv(s2)); if (window.__raw) { window.__raw.push(s2); (window.__evlog = window.__evlog || []).push({ ...window.__ev }); }
      }
      K.A.isDown = K.D.isDown = K.W.isDown = K.S.isDown = false; gs.cursors.space.isDown = false;
      return { hashes, draws: window.__draws, kills: gs.runKills, shots: gs._b2?.stats.shots ?? 0, supers: window.__ev['player-fire-super'] || 0 };
    };
  }, { seed, god });
  return page;
}

// helpers shared by the sections below (in page)
const prep = (p) => p.evaluate(() => {
  const gs = window.__gs;
  window.__ts = () => gs._b2.stats.feel.skin;
  window.__mine = () => gs.children.list.filter((o) => /^b2r-/.test(o.texture?.key || '') && o.visible);
  window.__charge = (c) => { gs.player.superCharge = c * 4; gs.events.emit('player-super-changed'); };
  window.__fire = (n, c = null, dt) => { gs.cursors.space.isDown = true; for (let i = 0; i < n; i++) { if (c != null) gs.player.superCharge = c * 4; window.__adv(1, dt); } gs.cursors.space.isDown = false; };
  window.__super = () => { gs.player.superCharge = 4; gs.input.keyboard.emit('keydown-F', { repeat: false }); gs.input.keyboard.emit('keyup-F', { repeat: false }); };
});

// the B2-R7 pellet library (lanes, the HUD Super button, casts, the per-cast report)
const LIB = () => {
  // (the R6 harness clears pellets itself: tell the diagnostic, and let __dummy keep a moving enemy)
  { const c0 = window.__clear; window.__clear = () => { window.__gs._b2?.pelletDiag?.setContext('rig-clear'); try { c0(); } finally { window.__gs._b2?.pelletDiag?.setContext(null); } }; }
  { const gs0 = window.__gs; window.__dummy = (type, x, y, hp = 1e6, still = true) => { const e = gs0.spawnEnemyAt(type, x, y); e.hp = e.hpMax = hp; if (still) e.cfg = { ...e.cfg, speed: 0 }; return e; }; }
  // (the hero is read each time: a restart makes a new Player on the same scene)
  const gs = window.__gs, PL = () => window.__gs.player, hud = window.game.scene.getScene('HUD');
  const rects = () => gs.losRects || [];
  const cut = (x1, y1, x2, y2, r, pad) => { let t0 = 0, t1 = 1; const dx = x2 - x1, dy = y2 - y1; const pp = [-dx, dx, -dy, dy], qq = [x1 - (r.x - pad), (r.right + pad) - x1, y1 - (r.y - pad), (r.bottom + pad) - y1]; for (let i = 0; i < 4; i++) { if (pp[i] === 0) { if (qq[i] < 0) return false; } else { const t = qq[i] / pp[i]; if (pp[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } } } return true; };
  const bounds = () => gs.roomSpec?.bounds ?? { w: 1600, h: 1600 };
  const laneClear = (a, d, pad = 40) => { const x = PL().x + Math.cos(a) * d, y = PL().y + Math.sin(a) * d, b = bounds(); return x > 120 && y > 160 && x < b.w - 120 && y < b.h - 120 && !rects().some((r) => cut(PL().x, PL().y, x, y, r, pad)); };
  // angles in order of closeness to window.__prefer (films: straight up, so a portrait view shows the whole path)
  const order = () => { let ks = Array.from({ length: 72 }, (_, k) => k * (Math.PI / 36)); if (window.__prefer == null) return ks; ks = ks.filter((x) => Math.abs(Math.atan2(Math.sin(x - window.__prefer), Math.cos(x - window.__prefer))) <= 0.44); return ks.sort((x, y) => Math.abs(Math.atan2(Math.sin(x - window.__prefer), Math.cos(x - window.__prefer))) - Math.abs(Math.atan2(Math.sin(y - window.__prefer), Math.cos(y - window.__prefer)))); };
  const lane0 = (d, spreadDeg) => { for (const a of order()) { let ok = true; for (let s = -spreadDeg; s <= spreadDeg; s += 5) if (!laneClear(a + (s * Math.PI) / 180, d)) { ok = false; break; } if (ok) return a; } return null; };
  const putP = (x, y) => { PL().x = x; PL().y = y; PL().body.reset(x, y); };
  // a clear lane of length d and half-spread spreadDeg: from here, else from the first grid spot that has one (the hero moves there)
  window.__lane = (d, spreadDeg = 20) => {
    let a = lane0(d, spreadDeg); if (a != null) return a;
    const b = bounds();
    for (let y = 250; y < b.h - 200; y += 75) for (let x = 250; x < b.w - 200; x += 75) {
      if (rects().some((r) => x > r.x - 60 && x < r.right + 60 && y > r.y - 60 && y < r.bottom + 60)) continue;
      putP(x, y); a = lane0(d, spreadDeg); if (a != null) return a;
    }
    throw new Error('no clear lane');
  };
  // a direction with a wall / cover between dMin and dMax and a clear approach
  const wall0 = (dMin, dMax) => { for (const a of order()) { if (!laneClear(a, dMin, 30)) continue; for (let d = dMin; d <= dMax; d += 10) if (!laneClear(a, d, 0)) return { a, d }; } return null; };
  window.__wallLane = (dMin = 160, dMax = 320) => {
    let w = wall0(dMin, dMax); if (w) return w;
    const b = bounds();
    for (let y = 250; y < b.h - 200; y += 75) for (let x = 250; x < b.w - 200; x += 75) {
      if (rects().some((r) => x > r.x - 60 && x < r.right + 60 && y > r.y - 60 && y < r.bottom + 60)) continue;
      putP(x, y); w = wall0(dMin, dMax); if (w) return w;
    }
    return null;
  };
  window.__at = (a, d) => ({ x: PL().x + Math.cos(a) * d, y: PL().y + Math.sin(a) * d });
  // the HUD Super button, through its own handlers (the touch path: onAim -> setSuperAimInput, onRelease -> releaseSuperAim)
  const btn = () => hud.superButton;
  window.__touchDown = () => { const b = btn(); b.handleDown({ id: 7, x: b.x, y: b.y }); };
  window.__touchDrag = (a, frac = 1) => { const b = btn(); const r = b.dragRadius * frac; b.handleMove({ id: 7, x: b.x + Math.cos(a) * r, y: b.y + Math.sin(a) * r }); };
  window.__touchUp = () => { const b = btn(); b.handleUp({ id: 7, x: b.x + (b.vec.x || 0) * b.dragRadius, y: b.y + (b.vec.y || 0) * b.dragRadius }); };
  window.__move = (dx, dy) => { const K = gs.keys; K.A.isDown = dx < 0; K.D.isDown = dx > 0; K.W.isDown = dy < 0; K.S.isDown = dy > 0; };
  window.__charge = () => { PL().superCharge = 4; gs.events.emit('player-super-changed'); };
  window.__pd = () => gs._b2?.pelletDiag;
  // run a cast and follow its pellets to the end; returns the cast's report
  window.__castReport = (castId) => {
    const pd = window.__pd(), ex = pd.export();
    const c = ex.casts.find((q) => q.id === castId); if (!c) return null;
    const ps = ex.pellets.filter((r) => r.cast === castId);
    const ends = {}; for (const r of ps) { const k = r.end ? r.end.reason : 'alive'; ends[k] = (ends[k] || 0) + 1; }
    const dev = ps.map((r) => Math.abs(((r.angDeg - c.angle * 180 / Math.PI + 540) % 360) - 180));
    // visual merge: two pellets whose centres stay within 24 px for at least half their shared ticks
    const merged = [];
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      const A = new Map(ps[i].path.map((q) => [q[0], q])); let n = 0, close = 0;
      for (const q of ps[j].path) { const a2 = A.get(q[0]); if (!a2) continue; n++; if (Math.hypot(a2[1] - q[1], a2[2] - q[2]) < 24) close++; }
      if (n >= 4 && close / n >= 0.5) merged.push(`${ps[i].k}-${ps[j].k}`);
    }
    return {
      cast: c.id, input: c.input, locks: c.locks.length, spawned: c.spawned, requested: c.requested, reported: c.reported,
      fanDeg: +(c.angle * 180 / Math.PI).toFixed(1), anglesDeg: ps.map((r) => r.angDeg), directed: ps.filter((r) => r.directed).length,
      maxDevFromCentreDeg: +Math.max(0, ...dev).toFixed(1), merged,
      ends, contacts: ps.reduce((s, r) => s + r.contacts.length, 0), kills: ps.reduce((s, r) => s + r.contacts.filter((q) => q.died).length, 0),
      contactsContinue: ps.every((r) => r.contacts.every((q) => q.continues || r.end?.tick === q.tick)),
      worstDirDeg: +Math.max(0, ...ps.map((r) => r.worst.dirDeg)).toFixed(4), worstSpeed: +Math.max(0, ...ps.map((r) => r.worst.speed)).toExponential(1), worstRotDeg: +Math.max(0, ...ps.map((r) => r.worst.rotDeg)).toFixed(4),
      hidden: ps.reduce((s, r) => s + r.hidden, 0), bodyOff: ps.reduce((s, r) => s + r.bodyOff, 0), occludedTicks: ps.reduce((s, r) => s + r.occluded, 0), liveTicks: ps.reduce((s, r) => s + r.ticks, 0),
      locksGeom: ps.filter((r) => r.lockGeom).map((r) => ({ k: r.k, lock: r.lock.type, perp: r.lockGeom.perp, thr: r.lockGeom.threshold, along: r.lockGeom.along, clears: r.lockGeom.clears, hit: r.hitLock })),
      traveled: ps.map((r) => r.end?.traveled ?? null), endTicks: ps.map((r) => (r.end ? r.end.tick - c.tick : null)),
      unexplained: ps.filter((r) => r.end?.reason.startsWith('unexplained')).map((r) => ({ id: r.id, ...r.end })),
    };
  };
  window.__follow = (maxTicks = 150) => { const pd = window.__pd(); for (let i = 0; i < maxTicks; i++) { window.__adv(1); if (pd.live.size === 0 && i > 10) break; } };
  window.__lastCast = () => { const c = window.__pd().casts; return c.length ? c[c.length - 1].id : null; };
  // casts
  window.__tapKey = () => { window.__charge(); window.__keyF(true); window.__adv(1); window.__keyF(false); };
  window.__tapTouch = (ticks = 4) => { window.__charge(); window.__touchDown(); window.__adv(ticks); window.__touchUp(); };
  window.__holdTouch = (ticks, { dragA = null, moveA = null, sweep = null } = {}) => {
    window.__charge(); window.__touchDown();
    for (let i = 0; i < ticks; i++) {
      if (sweep) window.__touchDrag(sweep[0] + (sweep[1] - sweep[0]) * (i / Math.max(1, ticks - 1)));
      else if (dragA != null && i >= 2) window.__touchDrag(dragA);
      if (moveA != null) window.__move(Math.round(Math.cos(moveA) * 1.4), Math.round(Math.sin(moveA) * 1.4));
      window.__adv(1);
    }
    window.__move(0, 0); window.__touchUp();
  };
  window.__holdKey = (ticks, { moveA = null } = {}) => { window.__charge(); window.__keyF(true); for (let i = 0; i < ticks; i++) { if (moveA != null) window.__move(Math.round(Math.cos(moveA) * 1.4), Math.round(Math.sin(moveA) * 1.4)); window.__adv(1); } window.__move(0, 0); window.__keyF(false); };
};
const bootLib = async (flags, o = {}) => { const p = await boot(flags, o); await p.evaluate(LIB); return p; };
const runFight = async (flags, q, o = {}) => { const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 } }); const p = await boot(flags, { q, god: o.god ?? true, ctx, audio: o.audio ?? false }); const r = await p.evaluate((x) => window.__trace(x), { seed: 9071, ticks: o.ticks ?? 1500, seg: FIGHT_SEG, hold: HOLD, superTaps: o.supers ?? [], melee: o.melee ?? [], kill: o.kill ?? [] }); const m = await p.evaluate(() => { const gs = window.__gs; return { kind: gs._b2?.voice?.kind ?? null, pd: gs._b2?.pelletDiag ? gs._b2.pelletDiag.summary() : null, pf: gs._b2?.pelletDepth ? { ...gs._b2.pelletDepth.stats } : null }; }); await ctx.close(); return { ...r, m }; };
const waitRender = (p) => p.waitForFunction(() => { const s = window.__gs?._b2?.voice?.stats?.super?.render; return !!s && (s.readyAtMs > 0 || s.steps > 0 || /job/.test(s.mode)); }, null, { timeout: 30000 }).catch(() => null);
const hash = (a) => createHash('sha256').update(Buffer.from(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 16);
const same = (x, y) => x.length === y.length && x.every((v, i) => Object.is(v, y[i]));

// ── 0. FLAGS ──────────────────────────────────────────────────────────────
if (on(0)) {
  console.log('\n== 0. flags');
  const cases = [
    ['control B2RT + aura', M.RT, { b2: true, kind: 'B2RT', pd: 0, pf: false }],
    ['A: B2RZ + aura', M.RZ, { b2: true, kind: 'B2RZ', pd: 0, pf: false }],
    ['B: B2RT + aura + b2pf=1', M.RTF, { b2: true, kind: 'B2RT', pd: 0, pf: true }],
    ['C: B2RZ + aura + b2pf=1', M.RZF, { b2: true, kind: 'B2RZ', pd: 0, pf: true }],
    ['diagnostic b2pd=1 (records, no overlay)', join(M.RT, 'b2pd=1'), { b2: true, kind: 'B2RT', pd: 1, pf: false }],
    ['diagnostic b2pd=2 (with the overlay)', join(M.RZ, 'b2pd=2'), { b2: true, kind: 'B2RZ', pd: 2, pf: false }],
    ['lower case b2a=b2rz', join(R4, 'b2a=b2rz'), { b2: true, kind: 'B2RZ', pd: 0, pf: false }],
    ['R5 Heavy Cannon still selectable', join(R4, 'b2a=B2HC', 'b2aura=1'), { b2: true, kind: 'B2HC', pd: 0, pf: false }],
    ['b2pd=3 and b2pf=2 are ignored', join(M.RT, 'b2pd=3', 'b2pf=2'), { b2: true, kind: 'B2RT', pd: 0, pf: false }],
    ['without b2= nothing installs (b2a=B2RZ&b2pd=2&b2pf=1)', 'b2r=4&b2a=B2RZ&b2pd=2&b2pf=1', { b2: false, kind: null, pd: 0, pf: false }],
  ];
  for (const [label, fl, w] of cases) {
    const p = await boot(fl);
    const r = await p.evaluate(() => { const gs = window.__gs, b = gs._b2; return { b2: !!b, kind: b?.voice?.kind ?? null, pd: window.__dbg.getB2PelletDiag(), pdObj: !!b?.pelletDiag, pf: !!b?.pelletDepth }; });
    await p.close();
    check(`${label}: ${w.b2 ? `B2 on, Super sound ${w.kind}, diagnostic ${w.pd}, depth sort ${w.pf ? 'on' : 'off'}` : 'nothing installed'}`, r.b2 === w.b2 && r.kind === w.kind && r.pd === w.pd && r.pdObj === (w.pd > 0) && r.pf === w.pf, JSON.stringify(r));
  }
}

// ── 1. RENDERS (Node) ─────────────────────────────────────────────────────
if (on(1)) {
  console.log('\n== 1. renders (structure and identity; NOT a listening test)');
  // R6 as approved: every buffer and stem, hashed at d3ecad6..398de56 (B2-R6 final) before B2-R7 touched the file
  const PIN = { 44100: { pre: '038f81affdfd3d4e', L: '78ea754a25c5b00e', R: 'd38b55fa220bd5db', imp: '4266380e6cf5c4c9,efc8404e40119a57,d590553e169a5bc5', st_energy: '7e8a6430fb843d48,7e8a6430fb843d48', st_dry: '243d79e322663cc1,42d2dd557547698b', st_body: '97646c9024edd043,97646c9024edd043', st_room: '465e7d987683bd83,2f9b15aee44c5e2b' },
    48000: { pre: '8f36b79fe182f2d4', L: 'dff9428735bdaaaf', R: '04f2a11783471729', imp: '89def0580c49fe25,8b7fe109bac7d88d,328f9c26966a872c', st_energy: '2a86244befd4f337,2a86244befd4f337', st_dry: 'a676b270062e2a9e,f4c789a16654f973', st_body: 'df8bfa9b68ca7a20,df8bfa9b68ca7a20', st_room: '2f91d63a7c4c014d,1e354147c644be1b' } };
  const R6 = {}, R7 = {};
  for (const sr of [44100, 48000]) {
    const a = thm.renderThunder(sr, { stems: true }); R6[sr] = a;
    const got = { pre: hash(a.pre), L: hash(a.L), R: hash(a.R), imp: a.impacts.map(hash).join(',') };
    for (const k of ['energy', 'dry', 'body', 'room']) got[`st_${k}`] = a.stems[k].map(hash).join(',');
    const bad = Object.keys(PIN[sr]).filter((k) => PIN[sr][k] !== got[k]);
    check(`R6 (B2RT) at ${sr / 1000} kHz is the approved render bit for bit: wind-up rush, event (L, R), three impacts and the four stems hash as pinned before B2-R7`, bad.length === 0, bad.length ? `differs: ${bad.join(', ')}` : 'all 10 identical');
    R7[sr] = thm.renderThunder(sr, { stems: true, variant: 'RZ', rawStems: true });
  }
  const sr = 48000, a = R6[sr], z = R7[sr];
  check('R7 keeps R6 inside it: the wind-up rush and the impacts identical; R6\'s energy, dry, body and room stems identical sample for sample in R7 (after the limiter: R6 is limited by its own curve and never again)',
    same(a.pre, z.pre) && a.impacts.every((b, k) => same(b, z.impacts[k])) && ['energy', 'dry', 'body', 'room'].every((k) => [0, 1].every((c) => same(a.stems[k][c], z.stems[k][c]))), '');
  // (the stems do not carry the event's last-60-ms end fade: compared before it, as in R6)
  let res = 0, pk = 0; const nF = z.L.length - Math.round(0.06 * sr); for (let i = 0; i < z.L.length; i++) { if (i < nF) for (const c of [0, 1]) { const S = (c ? z.R : z.L)[i], sum = ['energy', 'dry', 'body', 'room', 'zap', 'zapRoom'].reduce((s, k) => s + z.stems[k][c][i], 0); res = Math.max(res, Math.abs(S - sum)); } pk = Math.max(pk, Math.abs(z.L[i]), Math.abs(z.R[i])); }
  check(`R7 = R6 + the electrical discharge: the six stems sum to the event before its end fade (residual ${res.toExponential(1)}); its peak ${pk.toFixed(4)} stays under the layer's ceiling ${thm.ZAP.ceiling}`, res < 1e-6 && pk <= thm.ZAP.ceiling + 1e-6, '');
  // the layer alone (direct + its room): where its energy is, and its timbre over time
  const L7 = z.stems.zap[0].map((v, i) => v + z.stems.zapRoom[0][i]); let e150 = 0, eAll = 0; for (let i = 0; i < L7.length; i++) { const e = L7[i] * L7[i]; eAll += e; if (i < 0.15 * sr) e150 += e; }
  const lo = (x, f0) => { const X = []; let y = 0; const k = Math.exp(-2 * Math.PI * f0 / sr); for (const v of x) { y = v * (1 - k) + y * k; X.push(y); } return X; };
  const below = lo(L7, 120); let eLow = 0; for (const v of below) eLow += v * v;
  check(`the electrical discharge sits at the blast: ${(100 * e150 / eAll).toFixed(1)}% of its energy in the first 150 ms (>= 80%), and it leaves the low end to R6 (${(100 * eLow / eAll).toFixed(2)}% under 120 Hz; < 2%)`, e150 / eAll >= 0.8 && eLow / eAll < 0.02, '');
  // the timbre falls (YYU) while the buzz's pitch does not glide: spectral centroid early vs late; the R6 glide detector
  const cent = (x, t0) => { const n = 480, i0 = Math.round(t0 * sr); let num = 0, den = 0; for (let f = 200; f < 10000; f *= 1.06) { const w = 2 * Math.PI * f / sr; let re = 0, im = 0; for (let j = 0; j < n; j++) { const v = x[i0 + j] * (0.5 - 0.5 * Math.cos(2 * Math.PI * j / (n - 1))); re += v * Math.cos(w * j); im -= v * Math.sin(w * j); } const m = re * re + im * im; num += f * m; den += m; } return num / den; };
  const zd = z.stems.zap[0], c10 = cent(zd, 0.01), c80 = cent(zd, 0.08);
  check(`its timbre moves bright to dark (the "ZZYYU"): the direct layer's spectral centroid (log-spaced 200 Hz-10 kHz) ${Math.round(c10)} Hz at 10 ms, ${Math.round(c80)} Hz at 80 ms (above 1.5 kHz early, at least 40% lower by 80 ms)`, c10 > 1500 && c80 < c10 * 0.6, '');
  const glide = (x, t0) => {
    const n = Math.round(0.04 * sr), hop = Math.round(0.01 * sr), fs = Array.from({ length: 96 }, (_, k) => 60 * Math.pow(25, k / 95)), pkF = [], lv = [];
    for (let i = Math.round(t0 * sr); i < Math.round((t0 + 0.8) * sr) - n; i += hop) { let best = 0, bf = 0; for (const f of fs) { const w = 2 * Math.PI * f / sr; let re = 0, im = 0; for (let j = 0; j < n; j += 2) { const hw = 0.5 - 0.5 * Math.cos(2 * Math.PI * j / (n - 1)), v = x[i + j] * hw; re += v * Math.cos(w * j); im -= v * Math.sin(w * j); } const m = re * re + im * im; if (m > best) { best = m; bf = f; } } pkF.push(bf); lv.push(best); }
    const top = Math.max(...lv); let run = { dur: 0, semis: 0 };
    for (let i = 0; i < pkF.length;) { if (lv[i] < top * 0.01) { i++; continue; } let j = i; while (j + 1 < pkF.length && lv[j + 1] >= top * 0.01 && pkF[j + 1] <= pkF[j] * 1.03) j++; const dur = (j - i) * 0.01, semis = 12 * Math.log2(pkF[i] / pkF[j]); if (dur >= 0.1 && semis > run.semis) run = { dur: +dur.toFixed(2), semis: +semis.toFixed(1) }; i = j + 1; }
    return run;
  };
  const mono = (s) => s.L.map((v, i) => (v + s.R[i]) / 2);
  const gZ = glide(mono(z), 0), gL = glide(L7, 0);
  check('no falling glide (the rejected legacy signature): the dominant 60-1500 Hz peak never falls more than 3 semitones over 0.1 s or longer, in the R7 event and in the layer alone', gZ.semis <= 3 && gL.semis <= 3, JSON.stringify({ event: gZ, layer: gL }));
  // onsets: 5 ms RMS, a peak 6 dB over the previous 40 ms and within 30 dB of the top, 40 ms apart
  const onsets = (x) => { const hop = Math.round(0.005 * sr), e = []; for (let i = 0; i + hop <= x.length; i += hop) { let s = 0; for (let j = i; j < i + hop; j++) s += x[j] * x[j]; e.push(10 * Math.log10(s / hop + 1e-14)); } const top = Math.max(...e), out = []; for (let i = 8; i < e.length - 1; i++) if (e[i] >= e[i - 1] && e[i] > e[i + 1] && e[i] > top - 30 && e[i] - Math.min(...e.slice(i - 8, i)) >= 6) if (!out.length || (i - out[out.length - 1]) * 5 >= 40) out.push(i); return out.map((i) => i * 5); };
  const o6 = onsets(mono(a)), o7 = onsets(mono(z)), oL = onsets(L7);
  check('no second event: the R7 event has no onset R6 does not have (5 ms RMS, +6 dB over 40 ms), and the layer alone has none after its own start', o7.every((t) => o6.some((u) => Math.abs(t - u) <= 10)) && oL.filter((t) => t > 15).length === 0, JSON.stringify({ R6: o6, R7: o7, layer: oL }));
  const r2 = thm.renderThunder(44100, { variant: 'RZ' }), r1 = R7[44100];
  check('R7 is deterministic and clean at both rates: two renders identical, every sample finite, no edge at either end', same(r1.L, r2.L) && same(r1.R, r2.R) && [r1.L, r1.R, R7[48000].L, R7[48000].R].every((x) => x.every(Number.isFinite) && Math.abs(x[x.length - 1]) < 1e-4 && Math.abs(x[0]) < 1e-3), '');
  // the hand-over: the wind-up rush and the event's rush, as the kit lays them out (117 ms wind-up, 16 ms fade)
  const step = (r, withZap) => { const gapS = 0.117, W = Math.round(0.25 * sr), Rl = Math.round((0.25 + gapS) * sr), xf = Math.round(thm.THUNDER.xfadeS * sr), e = new Float64Array(Rl + r.L.length);
    for (let i = 0; i < r.pre.length && W + i < e.length; i++) { const j = W + i; e[j] += r.pre[i] * (j < Rl ? 1 : j - Rl < xf ? Math.cos((Math.PI / 2) * ((j - Rl) / xf)) : 0); }
    for (let i = 0; i < r.L.length; i++) { e[Rl + i] += r.stems.energy[0][i]; if (withZap) e[Rl + i] += r.stems.zap[0][i] + r.stems.zapRoom[0][i]; }
    const lv = (p, q) => { const i0 = Rl + Math.round(p * sr), i1 = Rl + Math.round(q * sr); let s = 0; for (let i = i0; i < i1; i++) s += e[i] * e[i]; return 10 * Math.log10(s / (i1 - i0) + 1e-20); };
    const ref = lv(-0.015, -0.005); return [[0, 0.01], [0.01, 0.02], [0.02, 0.03], [0.04, 0.05], [0.1, 0.11]].map(([p, q]) => +(lv(p, q) - ref).toFixed(1)); };
  const s6 = step(a, false), s7 = step(z, false), s7z = step(z, true);
  check('the rush across the hand-over is R6\'s exactly (no dip: every 10 ms window from the blast to 50 ms within 1.5 dB of the wind-up rush), and with the electrical discharge the electrical part bursts at the blast and is back under +3 dB by 100 ms', JSON.stringify(s6) === JSON.stringify(s7) && s6.slice(0, 4).every((d) => d >= -1.5) && s7z.slice(0, 3).every((d) => d >= 3) && s7z[4] < 3, JSON.stringify({ R6: s6, R7rush: s7, R7electrical: s7z }));
}

// ── 2. IN THE GAME (live audio) ───────────────────────────────────────────
if (on(2)) {
  console.log('\n== 2. in the game (live audio)');
  const p = await bootLib(M.RZ, { audio: true }); await waitRender(p);
  const r = await p.evaluate(() => {
    const gs = window.__gs, v = gs._b2.voice; window.__stage(); const a = window.__lane(500, 15); const q = window.__at(a, 260); window.__dummy('grunt', q.x, q.y);
    let blasts = 0; gs.events.on('player-super-blast', () => blasts++);
    window.__tapKey(); window.__adv(90); window.__tapKey(); window.__adv(90);
    const s = v.stats.super; return { kind: v.kind, design: s.design, windups: s.windups, blasts: s.blasts, hand: s.handovers, game: blasts, render: s.render };
  });
  await p.close();
  check('B2RZ in the game: its kit plays the R7 render (design RZ) made off the main thread in the worker; each committed cast is one wind-up, one hand-over and one event', r.kind === 'B2RZ' && r.design === 'RZ' && r.render.mode === 'worker' && r.render.mainMs === 0 && r.windups === 2 && r.blasts === 2 && r.hand === 2 && r.game === 2, JSON.stringify(r));
  // one context, both kits: each plays its own buffers (the caches are keyed by variant). B2RT's kit, then
  // B2RZ's, on ONE OfflineAudioContext, each into its own channel (mono); each channel nulled against the Node
  // render of its own design and of the other (a kit served the other's cached render would null the wrong one)
  const q = await boot(B);
  const SRn = 44100, nodeR = { RT: thm.renderThunder(SRn), RZ: thm.renderThunder(SRn, { variant: 'RZ' }) };
  const exp = (r) => { const n = SRn * 3, e = new Float64Array(n), tw = Math.round((30 / 60 + 0.02) * SRn), tr = Math.round((37 / 60 + 0.02) * SRn), xf = thm.THUNDER.xfadeS;
    const curve = Array.from({ length: 33 }, (_, i) => Math.max(0.0001, Math.cos((Math.PI / 2) * (i / 32)))), cg = (u) => { if (u <= 0) return 1; if (u >= xf) return 0; const p2 = (u / xf) * 32, i = Math.floor(p2); return curve[i] + (curve[Math.min(32, i + 1)] - curve[i]) * (p2 - i); };
    for (let i = 0; i < r.pre.length && tw + i < n; i++) { const j2 = tw + i; e[j2] += r.pre[i] * (j2 < tr ? 1 : cg((j2 - tr) / SRn)); }
    for (let i = 0; i < r.L.length && tr + i < n; i++) e[tr + i] += (r.L[i] + r.R[i]) / 2;
    return e; };
  const got = await q.evaluate(async () => {
    const mod = await window.__mod(/systems\/b2Audio\.js/), SR = 44100, ctx = new OfflineAudioContext(2, SR * 3, SR), mg = ctx.createChannelMerger(2); mg.connect(ctx.destination);
    const kits = [];
    for (const [k, kind] of [[0, 'B2RT'], [1, 'B2RZ']]) { const dest = ctx.createGain(); dest.channelCount = 1; dest.channelCountMode = 'explicit'; dest.channelInterpretation = 'speakers'; dest.connect(mg, 0, k); kits.push(mod.createB2Audio(kind, { ctx, dest, now: () => window.__T })); }
    window.__T = 0;
    for (let t = 0; t < 170; t++) { window.__T = t / 60; for (const a of kits) { if (t === 30) a.windup(); if (t === 37) a.release(); a.update(1000 / 60, { heat: 0, firing: false, suppressed: false, dead: false, sup: false }); } }
    const b = await ctx.startRendering();
    return { c0: Array.from(b.getChannelData(0)), c1: Array.from(b.getChannelData(1)), trim: mod.R6_TRIM, d: kits.map((a) => a.stats.super.design) };
  });
  await q.close();
  const nul = (x, e) => { let se = 0, sr2 = 0; for (let i = 0; i < x.length; i++) { const d = x[i] - e[i] * got.trim; se += x[i] * x[i]; sr2 += d * d; } return +(10 * Math.log10(sr2 / se)).toFixed(1); };
  const eRT = exp(nodeR.RT), eRZ = exp(nodeR.RZ);
  const n2 = { rtVsRT: nul(got.c0, eRT), rtVsRZ: nul(got.c0, eRZ), rzVsRZ: nul(got.c1, eRZ), rzVsRT: nul(got.c1, eRT), designs: got.d };
  check('one AudioContext, B2RT\'s kit then B2RZ\'s: each plays its own render (each channel nulls against its own design\'s Node render to its beds\' floor, and NOT against the other\'s)', n2.rtVsRT < -40 && n2.rzVsRZ < -40 && n2.rtVsRZ > -20 && n2.rzVsRT > -20, JSON.stringify(n2));
}

// ── 3. GAMEPLAY PARITY ────────────────────────────────────────────────────
if (on(3)) {
  console.log('\n== 3. gameplay parity: = B2-B (with the F-release candidate, as the links ship) tick for tick');
  const o = { supers: [300, 700, 1100, 1400], melee: [500, 525, 550] };
  const BC = join(B, 'b2c=1');
  const base = await runFight(BC, Q_MIXED, o);
  for (const [label, fl] of [['the control (B2RT + aura, the R6 link)', M.RT], ['A (B2RZ + aura)', M.RZ], ['B (B2RT + aura + b2pf=1)', M.RTF], ['C (B2RZ + aura + b2pf=1)', M.RZF], ['the diagnostic, recording (b2pd=1)', join(M.RT, 'b2pd=1')], ['the diagnostic with its overlay (b2pd=2) and C', join(M.RZF, 'b2pd=2')]]) {
    const r = await runFight(fl, Q_MIXED, o); const d = firstDiff(base.hashes, r.hashes);
    const ran = (!/b2pd/.test(fl) || (r.m.pd && r.m.pd.casts === 4 && r.m.pd.spawned === 20)) && (!/b2pf/.test(fl) || (r.m.pf && r.m.pf.sorted > 0));
    check(`${label}, MIXED s6, 1500 ticks, four Supers and a Broken Wings chain: = B2-B tick for tick${/b2pd|b2pf/.test(fl) ? ' (and it ran)' : ''}`, d < 0 && r.supers === 4 && r.shots > 100 && ran, d < 0 ? `${r.shots} rounds, ${r.supers} Supers, ${r.kills} kills, ${r.draws} draws${r.m.pd ? `, diagnostic ${r.m.pd.casts} casts ${r.m.pd.spawned} pellets ${r.m.pd.contacts} contacts` : ''}${r.m.pf ? `, depth-sorted ${r.m.pf.sorted} pellet-frames` : ''}` : `first divergent tick ${d}`);
  }
  for (const [label, q, god] of [['SWARM TIDE', Q_SWARM, true], ['MIXED s6, god mode off', Q_MIXED, false]]) {
    const oo = { ...o, god }; const a = await runFight(BC, q, oo), r = await runFight(join(M.RZF, 'b2pd=1'), q, oo); const d = firstDiff(a.hashes, r.hashes);
    check(`C + the diagnostic, ${label}: = B2-B (with b2c) tick for tick`, d < 0 && r.supers === 4, d < 0 ? `${r.shots} rounds, ${r.kills} kills, ${r.draws} draws` : `first divergent tick ${d}`);
  }
}

// ── 4. THE DIAGNOSTIC ─────────────────────────────────────────────────────
if (on(4)) {
  console.log('\n== 4. the diagnostic: every end classified; injected faults caught (the A/B)');
  const one = async (label, setup, cast = 'tap', flags = join(M.RT, 'b2pd=1')) => {
    const p = await bootLib(flags);
    const r = await p.evaluate(({ setup, cast }) => { const gs = window.__gs, P = gs.player; window.__stage(); const info = new Function('P', 'gs', setup)(P, gs); window.__adv(2); if (cast === 'tap') window.__tapKey(); if (info?.after) new Function('P', 'gs', info.after)(P, gs); window.__follow(); return { info, rep: window.__castReport(window.__lastCast()), sum: window.__pd().summary() }; }, { setup, cast });
    await p.close(); return r;
  };
  const rg = await one('range', 'const a = __lane(700, 20); P.facing = a; return {};');
  check('range: five pellets in an open lane end by `range` (Bullet.preUpdate) after their 620 px', rg.rep.ends.range === 5 && rg.rep.traveled.every((t) => t >= 620 && t < 660), JSON.stringify({ ends: rg.rep.ends, traveled: rg.rep.traveled }));
  const wl = await one('wall', 'const w = __wallLane(150, 300); P.facing = w.a; return {};');
  check('wall: pellets fired into cover end by `wall` (handleBulletWallHits)', (wl.rep.ends.wall || 0) >= 3 && !wl.rep.unexplained.length, JSON.stringify(wl.rep.ends));
  const vd = await one('vader', 'const a = __lane(700, 25); const q = __at(a, 260); gs.spawnBoss(q.x, q.y); window.__adv(2); gs.boss.cfg = { ...(gs.boss.cfg || {}), speed: 0 }; gs.boss.hp = gs.boss.hpMax = 1e9; gs.boss._reflectUntil = gs.time.now + 5000; return {};');
  check('Vader with the saber up: each pellet that reaches him ends by `vader-absorb` (the DEFLECTION catch)', vd.rep.ends['vader-absorb'] === 5, JSON.stringify(vd.rep.ends));
  const rc = await one('room clear', 'const a = __lane(700, 20); P.facing = a; return { after: "window.__adv(12); gs._clearRoomEntities();" };');
  check('room clear: pellets in flight when the room is cleared end by `room-clear`', rc.rep.ends['room-clear'] === 5, JSON.stringify(rc.rep.ends));
  // injected faults (A/B: what a real defect would look like)
  const f1 = await one('stray kill', 'const a = __lane(700, 20); P.facing = a; return { after: "window.__adv(12); gs.playerSuperBullets.getChildren().find((b) => b.active).kill();" };');
  check('A/B: a pellet killed outside every game path is flagged `unexplained`, with the call stack', f1.rep.unexplained.length === 1 && f1.rep.unexplained[0].reason === 'unexplained' && /\|/.test(f1.rep.unexplained[0].detail || ''), JSON.stringify(f1.rep.unexplained.map((u) => ({ reason: u.reason, detail: (u.detail || '').slice(0, 80) }))));
  const f2 = await one('silent off', 'const a = __lane(700, 20); P.facing = a; return { after: "window.__adv(12); const b = gs.playerSuperBullets.getChildren().find((b) => b.active); b.setActive(false); b.setVisible(false);" };');
  check('A/B: a pellet switched off without a kill is flagged `unexplained-diff` by the per-tick state diff', f2.rep.unexplained.length === 1 && f2.rep.unexplained[0].reason === 'unexplained-diff', JSON.stringify(f2.rep.unexplained.map((u) => u.reason)));
  const f3 = await one('turn', 'const a = __lane(700, 20); P.facing = a; return { after: "window.__adv(12); const b = gs.playerSuperBullets.getChildren().find((b) => b.active); const v = b.body.velocity; b.body.setVelocity(-v.y, v.x);" };');
  check('A/B: a pellet turned in mid flight is flagged (heading error 90 deg, listed as an anomaly)', f3.rep.worstDirDeg > 80 && f3.sum.anomalies.length === 1, JSON.stringify({ worstDirDeg: f3.rep.worstDirDeg, anomalies: f3.sum.anomalies }));
  // the overlay only with b2pd=2, never in ordinary play
  const ov = {};
  for (const [k, fl] of [['none', M.RZF], ['pd1', join(M.RZF, 'b2pd=1')], ['pd2', join(M.RZF, 'b2pd=2')]]) {
    const p = await bootLib(fl);
    ov[k] = await p.evaluate(() => { window.__stage(); const a = window.__lane(600, 15); const q = window.__at(a, 250); window.__dummy('grunt', q.x, q.y); window.__adv(2); window.__tapKey(); window.__adv(12); const gs = window.__gs; return gs.children.list.filter((o) => (o.type === 'Text' && /^b2pd|^\d+\.\d/.test(o.text || '') && o.visible) || (o.type === 'Graphics' && o.depth === 9600)).length; });
    await p.close();
  }
  check('the overlay (ids, bearings, paths, contacts, ends) exists only with b2pd=2: none in ordinary play (A, C) or with b2pd=1', ov.none === 0 && ov.pd1 === 0 && ov.pd2 >= 6, JSON.stringify(ov));
}

// ── 5. PROJECTILE INVARIANTS ─────────────────────────────────────────────
if (on(5)) {
  console.log('\n== 5. projectile invariants (the shipped link: taps and touch holds)');
  const S = [
    ['a line of five, tap', 'const a = __lane(700, 25); for (const d of [140, 200, 260, 320, 380]) { const p = __at(a, d); __dummy("grunt", p.x, p.y); } return {};', 'tapKey'],
    ['a line of five, 20-tick touch hold (five locks)', 'const a = __lane(700, 25); for (const d of [140, 200, 260, 320, 380]) { const p = __at(a, d); __dummy("grunt", p.x, p.y); } return {};', 'holdTouch:20'],
    ['a dense crowd (24), tap', 'const a = __lane(700, 30); const c = __at(a, 300); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const u = (i - 2.5) * 46, v = (j - 1.5) * 46; __dummy("grunt", c.x + Math.cos(a) * u - Math.sin(a) * v, c.y + Math.sin(a) * u + Math.cos(a) * v); } return {};', 'tapKey'],
    ['a dense crowd (24), touch hold', 'const a = __lane(700, 30); const c = __at(a, 300); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const u = (i - 2.5) * 46, v = (j - 1.5) * 46; __dummy("grunt", c.x + Math.cos(a) * u - Math.sin(a) * v, c.y + Math.sin(a) * u + Math.cos(a) * v); } return {};', 'holdTouch:12'],
    ['moving enemies, touch hold', 'const a = __lane(600, 30); for (let i = 0; i < 8; i++) { const p = __at(a + (i - 3.5) * 0.12, 330 + (i % 2) * 60); __dummy("grunt", p.x, p.y, 1e6, false); } return {};', 'holdTouch:20'],
    ['a Bulwark facing the hero, a grunt behind', 'const a = __lane(600, 20); const p = __at(a, 230); const e = __dummy("shielded", p.x, p.y); e._shieldFacing = Math.atan2(P.y - e.y, P.x - e.x); e.facing = e._shieldFacing; const q = __at(a, 320); __dummy("grunt", q.x, q.y); return {};', 'tapKey'],
    ['an enemy just in front of cover', 'const w = __wallLane(180, 360); const p = __at(w.a, w.d - 34); __dummy("grunt", p.x, p.y); return {};', 'tapKey'],
    ['a pivot (a lock on the left, the move stick ahead)', 'const a = __lane(600, 25), L = a - Math.PI / 2; const pl = __at(L, 170); __dummy("grunt", pl.x, pl.y); for (const d of [260, 320, 380]) { const p = __at(a, d); __dummy("grunt", p.x, p.y); } window.__A = a; return {};', 'holdMoveA:24'],
  ];
  const all = [];
  for (const [label, setup, mode] of S) {
    const p = await bootLib(join(M.RZF, 'b2pd=1'));
    const r = await p.evaluate(({ setup, mode }) => {
      const gs = window.__gs, P = gs.player; window.__stage(); new Function('P', 'gs', setup)(P, gs); window.__adv(2);
      const [m, nS] = mode.split(':'), n = +nS || 0, A = window.__A;
      if (m === 'tapKey') window.__tapKey(); else if (m === 'holdTouch') window.__holdTouch(n); else if (m === 'holdMoveA') window.__holdTouch(n, { moveA: A });
      window.__follow();
      const pd = window.__pd(), id = window.__lastCast(), rep = window.__castReport(id), ps = pd.export().pellets.filter((x) => x.cast === id);
      const dupHits = ps.some((x) => new Set(x.contacts.map((c) => c.enemy)).size !== x.contacts.length);
      const frontal = ps.reduce((s, x) => s + x.contacts.filter((c) => c.frontal).length, 0);
      return { rep, dupHits, frontal, gens: ps.map((x) => x.gen) };
    }, { setup, mode });
    await p.close();
    all.push([label, r]);
    const x = r.rep;
    check(`${label}: ${x.spawned}/5 spawned (${x.input}${x.locks ? `, ${x.locks} locks, ${x.directed} directed` : ''}); heading, speed and rotation kept (worst ${x.worstDirDeg} deg / ${x.worstSpeed} / ${x.worstRotDeg} deg); ${x.contacts} enemy contacts, every pellet carried on through them; one hit per enemy per pellet; ends ${JSON.stringify(x.ends)}, none unexplained`,
      x.spawned === 5 && x.reported === 5 && x.worstDirDeg < 1e-6 && +x.worstSpeed < 1e-9 && x.worstRotDeg < 1e-6 && x.hidden === 0 && x.bodyOff === 0 && x.contactsContinue && !r.dupHits && x.unexplained.length === 0 && !x.ends.alive && (label.startsWith('a Bulwark') ? r.frontal >= 1 : true),
      `${label.startsWith('a Bulwark') ? `frontal pierces ${r.frontal}; ` : ''}max deviation from the fan's centre ${x.maxDevFromCentreDeg} deg; merged pairs [${x.merged}]${x.locksGeom.length ? `; locks hit ${x.locksGeom.filter((g) => g.hit).length}/${x.locksGeom.length}` : ''}`);
  }
  // pool reuse: six casts 14 ticks apart, pellets still in flight
  const p = await bootLib(join(M.RZF, 'b2pd=1'));
  const rr = await p.evaluate(() => { window.__stage(); const a = window.__lane(700, 25); for (const d of [200, 300, 400]) { const q = window.__at(a, d); window.__dummy('grunt', q.x, q.y); } window.__adv(2); for (let i = 0; i < 6; i++) { window.__tapKey(); window.__adv(14); } window.__follow(); const pd = window.__pd(); const ex = pd.export(); return { sum: pd.summary(), slotsGens: ex.pellets.map((x) => `${x.slot}:${x.gen}`), reused: ex.pellets.filter((x) => x.gen > 1).length }; });
  await p.close();
  check(`pool reuse: six casts 14 ticks apart (pellets in flight); ${rr.sum.spawned}/30 spawned, ${rr.reused} pellets on reused pool objects, every (object, generation) unique, no anomaly, nothing unexplained`, rr.sum.spawned === 30 && rr.reused > 0 && new Set(rr.slotsGens).size === 30 && rr.sum.anomalies.length === 0 && rr.sum.unexplained === 0, JSON.stringify({ ends: rr.sum.ends, reused: rr.reused }));
}

// ── 6. THE CORRECTION (&b2pf=1) ───────────────────────────────────────────
if (on(6)) {
  console.log('\n== 6. the correction: Super pellets in the actors\' depth sort (&b2pf=1)');
  const res = {};
  for (const [k, fl] of [['off', join(M.RZ, 'b2pd=1')], ['on', join(M.RZF, 'b2pd=1')]]) {
    const p = await bootLib(fl);
    res[k] = await p.evaluate(() => {
      const gs = window.__gs; window.__stage(); const a = window.__lane(700, 30); const c = window.__at(a, 300);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const u = (i - 2.5) * 46, v = (j - 1.5) * 46; window.__dummy('grunt', c.x + Math.cos(a) * u - Math.sin(a) * v, c.y + Math.sin(a) * u + Math.cos(a) * v); }
      window.__adv(2); window.__tapKey();
      let n = 0, ysorted = 0, at26 = 0; const tex = new Set(), sc = new Set();
      for (let t = 0; t < 60; t++) { window.__adv(1); for (const b of gs.playerSuperBullets.getChildren()) if (b.active) { n++; if (Math.abs(b.depth - (b.y + 3)) < 1e-6) ysorted++; if (b.depth === 26) at26++; tex.add(b.texture.key); sc.add(`${b.scaleX},${b.scaleY}`); } }
      const rep = window.__castReport(window.__lastCast());
      return { n, ysorted, at26, tex: [...tex], scale: [...sc], occl: rep.occludedTicks, live: rep.liveTicks, ends: rep.ends };
    });
    await p.close();
  }
  check('without the flag every live pellet stays at the shared bullet depth 26 (under every y-sorted enemy); with b2pf=1 every live pellet, every frame, is at its y + 3 (the approved rifle streaks\' rule)', res.off.n > 50 && res.off.at26 === res.off.n && res.on.ysorted === res.on.n && res.on.n === res.off.n, JSON.stringify({ off: { n: res.off.n, at26: res.off.at26 }, on: { n: res.on.n, ysorted: res.on.ysorted } }));
  check('the artwork is untouched: the same texture (bullet-super) and scale with and without the flag', JSON.stringify(res.on.tex) === JSON.stringify(res.off.tex) && JSON.stringify(res.on.scale) === JSON.stringify(res.off.scale) && res.on.tex[0] === 'bullet-super', JSON.stringify({ tex: res.on.tex, scale: res.on.scale }));
  // what the eye gets: how much of each pellet is SEEN, by pixels. Each frame the Game scene is rendered twice
  // (pellets shown / hidden, gl.readPixels) and the difference counted, whatever covers a pellet (enemy sprites,
  // death explosions, hit flashes, numbers); normalised by pellets in an open lane. A crowd that DIES (real hp):
  // the matrix dummies never die, and a dying crowd is what a handset shows.
  const glB = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const seen = async (fl, crowd) => {
    const ctx = await glB.newContext({ viewport: { width: 390, height: 844 } }); const p = await boot(fl, { ctx, q: Q_STAGE }); await p.evaluate(LIB);
    const r = await p.evaluate((crowd) => {
      const gs = window.__gs, r = window.game.renderer, gl = r.gl; if (!gl) return { error: 'no WebGL' };
      const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, A = new Uint8Array(W * H * 4), Bf = new Uint8Array(W * H * 4);
      window.__stage(800, 900); gs.arenaActive = false; gs._spawnQueue = []; window.__prefer = -Math.PI / 2;
      const a = window.__lane(480, 20); gs.player.facing = a;
      if (crowd) { const c = window.__at(a, 300); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const u = (i - 2.5) * 46, v = (j - 1.5) * 46; const e = gs.spawnEnemyAt('grunt', c.x + Math.cos(a) * u - Math.sin(a) * v, c.y + Math.sin(a) * u + Math.cos(a) * v); e.cfg = { ...e.cfg, speed: 0 }; } }
      window.__adv(2); window.__tapKey();
      const rg = (buf) => { r.preRender(); gs.sys.render(r); r.postRender(); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf); };
      const per = [];
      for (let t = 0; t < 120; t++) {
        window.__adv(1); const ps = gs.playerSuperBullets.getChildren().filter((b) => b.active); if (!ps.length) { if (per.length) break; continue; }
        rg(A); for (const b of ps) b.setVisible(false); rg(Bf); for (const b of ps) b.setVisible(true);
        let d = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - Bf[i]) + Math.abs(A[i + 1] - Bf[i + 1]) + Math.abs(A[i + 2] - Bf[i + 2]) > 24) d++;
        const cam = gs.cameras.main, on = ps.filter((b) => b.x > cam.worldView.x + 10 && b.x < cam.worldView.right - 10 && b.y > cam.worldView.y + 10 && b.y < cam.worldView.bottom - 10).length;
        if (on) per.push(d / on);
      }
      return { per, kills: window.__castReport(window.__lastCast()).kills };
    }, crowd);
    await ctx.close(); return r;
  };
  const ref = await seen(join(M.RZ, 'b2pd=1'), false), off = await seen(join(M.RZ, 'b2pd=1'), true), on2 = await seen(join(M.RZF, 'b2pd=1'), true);
  await glB.close();
  const med = (a) => { const x = [...a].sort((p, q) => p - q); return x[x.length >> 1]; }, R0 = med(ref.per || [1]);
  const mean = (o) => +((o.per || []).reduce((s2, x) => s2 + x / R0, 0) / Math.max(1, (o.per || []).length)).toFixed(2);
  const vOff = mean(off), vOn = mean(on2);
  check(`a tap into a crowd that dies (24 grunts, real hp; ${off.kills} and ${on2.kills} kills): how much of each pellet is seen, by pixels, ${vOff} without the flag and ${vOn} with it (with: at least 0.75, and at least 0.25 more)`, !off.error && vOn >= 0.75 && vOn >= vOff + 0.25 && off.kills >= 15, JSON.stringify({ off: vOff, on: vOn, refPixels: R0, frames: [off.per?.length, on2.per?.length], error: off.error || null }));
}

// ── 7. RESTARTS ───────────────────────────────────────────────────────────
if (on(7)) {
  console.log('\n== 7. restarts');
  const p = await bootLib(join(M.RZF, 'b2pd=2'));
  const r = await p.evaluate(() => {
    const gs = window.__gs, out = [];
    const state = () => ({ post: gs.events.listeners('postupdate').length, hit: gs.events.listeners('enemy-hit').length, blast: gs.events.listeners('player-super-blast').length, pd: !!gs._b2?.pelletDiag, pf: !!gs._b2?.pelletDepth, fireIsDiag: gs.playerSuperBullets.fire !== Object.getPrototypeOf(gs.playerSuperBullets).fire });
    const use = () => { window.__stage(); const a = window.__lane(600, 15); const q = window.__at(a, 250); window.__dummy('grunt', q.x, q.y); window.__adv(2); window.__tapKey(); window.__follow(); const s = gs._b2.pelletDiag.summary(); return { casts: s.casts, spawned: s.spawned, unexplained: s.unexplained }; };
    const restart = () => { gs.scene.restart({ mode: 'endless', seed: 4242 }); window.__adv(3); for (let i = 0; i < 400 && !gs.roomSpec; i++) window.__adv(1); window.__adv(20); };
    out.push({ ...state(), ...use() }); restart(); out.push({ ...state(), ...use() }); restart(); out.push({ ...state(), ...use() });
    const kills = gs.playerSuperBullets.getChildren().filter((b) => Object.prototype.hasOwnProperty.call(b, 'kill')).length;
    gs.scene.stop('HUD'); gs.scene.start('Title'); window.__adv(5);
    return { runs: out, patchedNow: kills, title: { b2: !!gs._b2, overlay: gs.children.list.filter((o) => o.type === 'Text' && /^b2pd/.test(o.text || '')).length } };
  });
  await p.close();
  const [a, b, c] = r.runs, eq = (x, y) => x.post === y.post && x.hit === y.hit && x.blast === y.blast && x.pd && x.pf && x.fireIsDiag;
  check('restart twice (C + the diagnostic with its overlay): one install each run (postupdate, enemy-hit and blast listeners do not grow), a fresh diagnostic each run (one cast, five pellets, nothing unexplained)', eq(a, b) && eq(b, c) && r.runs.every((x) => x.casts === 1 && x.spawned === 5 && x.unexplained === 0), JSON.stringify(r.runs));
  check('quit to title: no B2, no overlay left', !r.title.b2 && r.title.overlay === 0, JSON.stringify(r.title));
}

// ── 8. VOICES ─────────────────────────────────────────────────────────────
// (on the game clock: the game's context is an OfflineAudioContext whose clock is the stepped clock)
const bootVirtual = async (flags, o = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 } });
  await ctx.addInitScript(() => {
    const RealOAC = window.OfflineAudioContext;
    window.AudioContext = window.webkitAudioContext = function () {
      const c = new RealOAC(2, 44100 * 60, 44100); let t0 = null;
      Object.defineProperty(c, 'currentTime', { get: () => { const t = window.__t; if (typeof t !== 'number') return 0; if (t0 == null) t0 = t; return (t - t0) / 1000; } });
      Object.defineProperty(c, 'state', { get: () => 'running' });
      c.resume = () => Promise.resolve(); c.suspend = () => Promise.resolve(); c.close = () => Promise.resolve();
      return c;
    };
  });
  const p = await boot(flags, { ...o, ctx, audio: true }); return { p, ctx };
};
if (on(8)) {
  console.log('\n== 8. dense fights: voices on the game clock');
  const res = {};
  for (const k of ['RT', 'RZ']) {
    const { p, ctx } = await bootVirtual(M[k], { q: Q_SWARM, god: true }); await waitRender(p);
    res[k] = await p.evaluate((x) => { const r = window.__trace(x); const v = window.__gs._b2.voice.stats; return { supers: r.supers, peak: v.peakVoices, dropped: v.dropped, sup: v.super }; }, { seed: 9071, ticks: 1500, seg: FIGHT_SEG, hold: [[20, 1480]], superTaps: [200, 450, 700, 950, 1200], melee: [600, 625] });
    await ctx.close();
  }
  check('SWARM TIDE, the rifle held, five Supers into the crowd: B2RZ drops nothing, plays an event for every blast, and peaks exactly where B2RT does (the same 1-3 buffer sources per Super)', res.RZ.dropped === 0 && res.RZ.sup.blasts === 5 && res.RZ.supers === 5 && res.RZ.peak === res.RT.peak, `B2RZ peak ${res.RZ.peak}/48, dropped ${res.RZ.dropped}, ${res.RZ.sup.blasts} events | B2RT peak ${res.RT.peak}/48, dropped ${res.RT.dropped}`);
}

// ── 9. COST ───────────────────────────────────────────────────────────────
if (on(9)) {
  console.log('\n== 9. cost');
  const p = await boot(M.RZ, { audio: true }); await waitRender(p);
  const w = await p.evaluate(() => ({ ...window.__gs._b2.voice.stats.super.render }));
  await p.close();
  check('the R7 render arrives off the main thread (worker; main-thread render time 0, nothing on the spot); its worker time reported', w.mode === 'worker' && w.readyAtMs > 0 && w.mainMs === 0 && w.sync === 0, JSON.stringify(w));
  const per = {};
  for (const [k, fl] of [['off', M.RZF], ['pd1', join(M.RZF, 'b2pd=1')]]) {
    const q = await boot(fl, { q: Q_SWARM });
    per[k] = await q.evaluate((x) => { const gs = window.__gs; let ms = 0, n = 0; const t0 = performance.now(); window.__trace(x); ms = performance.now() - t0; n = x.ticks; return { msPerTick: +(ms / n).toFixed(3) }; }, { seed: 9071, ticks: 600, seg: FIGHT_SEG, hold: HOLD, superTaps: [100, 250, 400, 550], melee: [] });
    await q.close();
  }
  check(`the diagnostic's recording costs little: a SWARM TIDE fight with four Supers runs ${per.pd1.msPerTick} ms per tick with it vs ${per.off.msPerTick} without (within +25%; this software-rendered harness, headless)`, per.pd1.msPerTick <= per.off.msPerTick * 1.25 + 0.2, JSON.stringify(per));
}

// ── 10. SCOPE ─────────────────────────────────────────────────────────────
if (on(10)) {
  console.log('\n== 10. scope');
  const s = b0Scope(ROOT);
  check('the B0 / B1 / B2 scope guard (GameScene and every frozen file untouched)', s.ok, s.detail);
  const cp = await import('child_process');
  // SCOPE LEDGER (tests/scope-ledger.mjs): this phase's claim is measured over its own range, closed at SCOPE_END (the
  // HUMAN-approved B2-R10 build feaca08). Every src line after it, untracked files included, is the open phase, pinned
  // line by line and checked by b0Scope in this same section.
  const files = cp.execSync(`git diff --name-only 398de56 ${SCOPE_END} -- src`, { cwd: ROOT }).toString().trim().split('\n').filter(Boolean);
  const untracked = [];
  // (+ B2-R8's targeting and cancellation in b2Super.js, its own authorized brief; smoke-b2r8 §10 guards R8's scope)
  const allowed = ['src/systems/b2Audio.js', 'src/systems/b2Thunder.js', 'src/systems/b2ThunderWorker.js', 'src/systems/debug.js', 'src/systems/b2Flagship.js', 'src/systems/b2Pellets.js', 'src/systems/b2PelletDepth.js', 'src/systems/b2Super.js'];
  check('R7 touches only the B2 pilot: src changes since 398de56 (B2-R6 final) are the audio files, the two new pellet modules and the flag lines in debug.js / b2Flagship.js', [...files, ...untracked].every((f) => allowed.includes(f)), JSON.stringify([...new Set([...files, ...untracked])]));
  // (the targeting, b2Super.js, is checked over R7's own range 398de56..1b64c56: B2-R8, authorized by the HUMAN, changes it
  // after; smoke-b2r8 §10 guards R8's scope)
  const frozen = ['src/systems/b2Reactor.js', 'src/systems/b2Feel.js', 'src/entities/Bullet.js', 'src/scenes/GameScene.js', 'src/systems/FX.js', 'src/config.js'];
  const changed = frozen.filter((f) => cp.execSync(`git diff --name-only 398de56 ${SCOPE_END} -- ${f}`, { cwd: ROOT }).toString().trim())
    .concat(cp.execSync('git diff --name-only 398de56 1b64c56 -- src/systems/b2Super.js', { cwd: ROOT }).toString().trim() ? ['src/systems/b2Super.js (in R7)'] : []);
  check('the approved shield and Super art (b2Reactor.js), the rifle presentation (b2Feel.js), Bullet.js, GameScene.js, FX.js and config.js are byte-identical to 398de56, and R7 (398de56..1b64c56) left the targeting (b2Super.js) untouched', changed.length === 0, JSON.stringify(changed));
}

await browser.close();
const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} passed`);
if (bad.length) { console.log('FAILED:'); bad.forEach((x) => console.log(`  - ${x.name}`)); process.exit(1); }
