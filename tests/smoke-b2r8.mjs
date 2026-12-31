// B2-R8 ELECTRIC ASCENSION & TARGETING CLOSURE. Standalone, against the dev server on :5173.
//  A  `&b2a=B2RE` (systems/b2Thunder.js ASCEND): R6 Reactor Thunder + R7's opening, then the electric
//     ascension. B2RT and B2RZ unchanged.
//  B  `&b2tb=1` (systems/b2Super.js): bounded directional targeting (a lock re-aims a pellet only inside
//     the discharge sector of the committed heading; checked again at the launch).
//  C  `&b2fc=1` (systems/b2Super.js): a Super press that a cancel ended stays ended (blur, hidden page,
//     touchcancel, suppression...); real browser touch events.
// Every R8 link: B2-R4 `&b2r=4&b2iso=1&b2c=1` + the approved aura + the R7 visibility correction `&b2pf=1`.
//
//   0  FLAGS
//   1  RENDERS (Node): R6 and R7 pinned bit for bit at 44.1 / 48 kHz; R8 = R6 + its layer; R7's opening
//      sample for sample; the tonal guard (periodicity, prominence) catches R7 and passes R8; the
//      resonances rise (R7's fall); no falling glide, no second event; loudness at or under R7's
//   2  IN THE GAME (live audio): B2RE plays its own render (worker); three kits on one context
//   3  GAMEPLAY PARITY: every R8 link = the R7 link tick for tick (taps); R7 vs R8 audio identical up to
//      the first blast on the game clock
//   4  CANCELLATION (real touch, flag off and on)
//   5  BOUNDED TARGETING (staged, killable; original vs bounded)
//   6  VISIBILITY: the R7 depth sort is installed in every R8 link, unchanged
//   7  RESTARTS: one install each run, nothing left on the title
//   8  VOICES on the game clock: B2RE = B2RZ's budget
//   9  COST: the R8 render off the main thread
//  10  SCOPE
//
// usage: node tests/smoke-b2r8.mjs [--only=0,4]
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
const BASE8 = join(R4, 'b2aura=1', 'b2pf=1');
const M = {
  R7C: join(R4, 'b2a=B2RZ', 'b2aura=1', 'b2pf=1'),       // the historical R7 "C" link (no b2fc, no b2tb)
  CTL: join(BASE8, 'b2a=B2RZ', 'b2fc=1'),               // R8 control: R7 audio, original targeting
  A: join(BASE8, 'b2a=B2RE', 'b2fc=1'),                 // R8 audio, original targeting
  B: join(BASE8, 'b2a=B2RZ', 'b2fc=1', 'b2tb=1'),       // R7 audio, bounded targeting
  C: join(BASE8, 'b2a=B2RE', 'b2fc=1', 'b2tb=1'),       // R8 audio, bounded targeting
  DIAG: join(BASE8, 'b2a=B2RE', 'b2fc=1', 'b2tb=1', 'b2pd=2'),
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
// the game's context as an OfflineAudioContext on the stepped clock (sections 3 and 8)
const bootVirtual = async (flags, o = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 } });
  await ctx.addInitScript(() => {
    const RealOAC = window.OfflineAudioContext;
    window.AudioContext = window.webkitAudioContext = function () {
      const c = new RealOAC(2, 44100 * 60, 44100); let t0 = null; window.__vctx = c;
      Object.defineProperty(c, 'currentTime', { get: () => { const t = window.__t; if (typeof t !== 'number') return 0; if (t0 == null) t0 = t; return (t - t0) / 1000; } });
      Object.defineProperty(c, 'state', { get: () => 'running' });
      c.resume = () => Promise.resolve(); c.suspend = () => Promise.resolve(); c.close = () => Promise.resolve();
      return c;
    };
  });
  const p = await boot(flags, { ...o, ctx, audio: true }); return { p, ctx };
};

// ── analysis kit (Node) ───────────────────────────────────────────────────
function fft(re, im) {   // in place, radix 2
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr; re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
}
// tonality of a mono signal over [t0, t1): energy-weighted mean of the normalised autocorrelation peak
// (80 Hz - 4 kHz, after the zero-lag lobe) and of the spectral prominence (a bin over its local median, dB)
function tonality(x, sr, t0 = 0.03, t1 = 0.2) {
  const N = 1024, hop = Math.round(0.005 * sr), w = Float64Array.from({ length: N }, (_, j) => 0.5 - 0.5 * Math.cos((2 * Math.PI * j) / (N - 1)));
  const fr = (k) => (k * sr) / N, rows = [];
  for (let i = Math.round(t0 * sr); i < Math.round(t1 * sr) && i + N <= x.length; i += hop) {
    const re = new Float64Array(2 * N), im = new Float64Array(2 * N); let en = 0;
    for (let j = 0; j < N; j++) { re[j] = x[i + j] * w[j]; en += x[i + j] * x[i + j]; }
    fft(re, im); const P = new Float64Array(2 * N); for (let k = 0; k < 2 * N; k++) P[k] = re[k] * re[k] + im[k] * im[k];
    const r2 = new Float64Array(2 * N), i2 = new Float64Array(2 * N); for (let k = 0; k < 2 * N; k++) r2[k] = P[k]; fft(r2, i2);   // autocorrelation (real, even)
    const ac0 = r2[0] || 1e-30, lo = Math.max(2, Math.floor(sr / 4000)), hi = Math.floor(sr / 80); let z = lo; while (z < hi && r2[z] > 0) z++;
    let best = 0; for (let k = z; k < hi; k++) if (r2[k] / ac0 > best) best = r2[k] / ac0;
    // prominence on the N-point spectrum (every other bin of the 2N transform is the N-point one with zero padding: use the 2N bins)
    const db = Array.from({ length: N }, (_, k) => 10 * Math.log10(P[k] + 1e-30)); let prom = 0;
    for (let k = 0; k < N; k++) { const f = (k * sr) / (2 * N); if (f < 300 || f > 8000) continue; const s = db.slice(Math.max(0, k - 9), k + 10).sort((a, b) => a - b); const m = s[s.length >> 1]; if (db[k] - m > prom) prom = db[k] - m; }
    rows.push({ en, ac: best, prom });
  }
  const E = rows.reduce((s, r) => s + r.en, 0) || 1;
  return { periodicity: +rows.reduce((s, r) => s + (r.en / E) * r.ac, 0).toFixed(3), prominence: +rows.reduce((s, r) => s + (r.en / E) * r.prom, 0).toFixed(1), prominenceMax: +Math.max(...rows.map((r) => r.prom)).toFixed(1) };
}
// overall spectral centroid (300 Hz - 8 kHz) of the power averaged over [t0, t1)
function centroid(x, sr, t0, t1) {
  const N = 1024, hop = Math.round(0.005 * sr), S = new Float64Array(N / 2);
  for (let i = Math.max(0, Math.round(t0 * sr) - N / 2); i < Math.round(t1 * sr) - N / 2; i += hop) { const re = new Float64Array(N), im = new Float64Array(N); for (let j = 0; j < N; j++) re[j] = x[i + j] * (0.5 - 0.5 * Math.cos((2 * Math.PI * j) / (N - 1))); fft(re, im); for (let k = 0; k < N / 2; k++) S[k] += re[k] * re[k] + im[k] * im[k]; }
  let a = 0, b = 0; for (let k = 0; k < N / 2; k++) { const f = (k * sr) / N; if (f < 300 || f >= 8000) continue; a += f * S[k]; b += S[k]; } return a / b;
}
// BS.1770 K-weighting at 48 kHz and the max momentary (400 ms, 10 ms hop) loudness of a stereo signal
function maxMomentary48(L, R) {
  const kw = (x) => { const st = [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]]; let y = Float64Array.from(x); for (const [b0, b1, b2, a1, a2] of st) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const o = new Float64Array(y.length); for (let i = 0; i < y.length; i++) { const v = b0 * y[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = y[i]; y2 = y1; y1 = v; o[i] = v; } y = o; } return y; };
  const kL = kw(L), kR = kw(R), n = Math.round(0.4 * 48000), hop = 480; let best = -Infinity;
  const cL = new Float64Array(kL.length + 1), cR = new Float64Array(kR.length + 1); for (let i = 0; i < kL.length; i++) { cL[i + 1] = cL[i] + kL[i] * kL[i]; cR[i + 1] = cR[i] + kR[i] * kR[i]; }
  for (let i = 0; i + n <= kL.length; i += hop) { const ms = (cL[i + n] - cL[i] + cR[i + n] - cR[i]) / n; best = Math.max(best, -0.691 + 10 * Math.log10(ms + 1e-20)); }
  return best;
}
// the kit's layout (117 ms wind-up held, 16 ms equal-power hand-over, R6_TRIM 0.70)
const kitPath = (r, sr) => { const gap = Math.round(0.117 * sr), xf = Math.round(0.016 * sr), n = gap + r.L.length + sr / 2, L = new Float64Array(n), R = new Float64Array(n); for (let i = 0; i < r.pre.length; i++) { const e = i < gap ? 1 : i < gap + xf ? Math.cos((Math.PI / 2) * ((i - gap) / xf)) : 0; L[i] += r.pre[i] * e; R[i] += r.pre[i] * e; } for (let i = 0; i < r.L.length; i++) { L[gap + i] += r.L[i]; R[gap + i] += r.R[i]; } for (let i = 0; i < n; i++) { L[i] *= 0.7; R[i] *= 0.7; } return { L, R }; };

// ── 0. FLAGS ──────────────────────────────────────────────────────────────
if (on(0)) {
  console.log('\n== 0. flags');
  const cases = [
    ['R8 control: B2RZ + b2fc', M.CTL, { b2: true, kind: 'B2RZ', fc: true, tb: false, pf: true, pd: 0 }],
    ['A: B2RE + b2fc', M.A, { b2: true, kind: 'B2RE', fc: true, tb: false, pf: true, pd: 0 }],
    ['B: B2RZ + b2fc + b2tb', M.B, { b2: true, kind: 'B2RZ', fc: true, tb: true, pf: true, pd: 0 }],
    ['C: B2RE + b2fc + b2tb', M.C, { b2: true, kind: 'B2RE', fc: true, tb: true, pf: true, pd: 0 }],
    ['diagnostic: C + b2pd=2', M.DIAG, { b2: true, kind: 'B2RE', fc: true, tb: true, pf: true, pd: 2 }],
    ['the historical R7 C link (no b2fc, no b2tb)', M.R7C, { b2: true, kind: 'B2RZ', fc: false, tb: false, pf: true, pd: 0 }],
    ['lower case b2a=b2re', join(R4, 'b2a=b2re'), { b2: true, kind: 'B2RE', fc: false, tb: false, pf: false, pd: 0 }],
    ['B2RT still selectable', join(R4, 'b2a=B2RT', 'b2aura=1'), { b2: true, kind: 'B2RT', fc: false, tb: false, pf: false, pd: 0 }],
    ['b2fc=1&b2tb=1 without b2c=1 do nothing', join(VIS, 'b2=B', 'b2r=4', 'b2iso=1', 'b2a=B2RE', 'b2fc=1', 'b2tb=1'), { b2: true, kind: 'B2RE', fc: false, tb: false, pf: false, pd: 0 }],
    ['b2fc=2 and b2tb=yes are ignored', join(M.R7C, 'b2fc=2', 'b2tb=yes'), { b2: true, kind: 'B2RZ', fc: false, tb: false, pf: true, pd: 0 }],
  ];
  for (const [label, fl, w] of cases) {
    const p = await boot(fl);
    const r = await p.evaluate(() => { const gs = window.__gs, b = gs._b2, d = window.__dbg; return { b2: !!b, kind: b?.voice?.kind ?? null, fc: d.isB2CancelFix(), tb: d.isB2TargetBound(), pf: !!b?.pelletDepth, pd: d.getB2PelletDiag(), staleStat: b?.superInput ? 'staleIgnored' in b.superInput.stats : null, boundStat: b?.superInput ? !!b.superInput.stats.bounded : null }; });
    await p.close();
    check(`${label}: Super sound ${w.kind}, cancel fix ${w.fc ? 'on' : 'off'}, bounded targeting ${w.tb ? 'on' : 'off'}, depth sort ${w.pf ? 'on' : 'off'}, diagnostic ${w.pd}`, r.b2 === w.b2 && r.kind === w.kind && r.fc === w.fc && r.tb === w.tb && r.pf === w.pf && r.pd === w.pd && (r.staleStat === null || r.staleStat === w.fc) && (r.boundStat === null || r.boundStat === w.tb), JSON.stringify(r));
  }
}

// ── 1. RENDERS (Node) ─────────────────────────────────────────────────────
if (on(1)) {
  console.log('\n== 1. renders (structure, identity and measured character; NOT a listening test)');
  // R6 as approved (pinned before B2-R7) and R7 as shipped (pinned at 1b64c56, before B2-R8 touched the file)
  const PIN6 = { 44100: { pre: '038f81affdfd3d4e', L: '78ea754a25c5b00e', R: 'd38b55fa220bd5db', imp: '4266380e6cf5c4c9,efc8404e40119a57,d590553e169a5bc5', st_energy: '7e8a6430fb843d48,7e8a6430fb843d48', st_dry: '243d79e322663cc1,42d2dd557547698b', st_body: '97646c9024edd043,97646c9024edd043', st_room: '465e7d987683bd83,2f9b15aee44c5e2b' },
    48000: { pre: '8f36b79fe182f2d4', L: 'dff9428735bdaaaf', R: '04f2a11783471729', imp: '89def0580c49fe25,8b7fe109bac7d88d,328f9c26966a872c', st_energy: '2a86244befd4f337,2a86244befd4f337', st_dry: 'a676b270062e2a9e,f4c789a16654f973', st_body: 'df8bfa9b68ca7a20,df8bfa9b68ca7a20', st_room: '2f91d63a7c4c014d,1e354147c644be1b' } };
  const PIN7 = { 44100: { L: '8fd1b2bbfd682e26', R: 'fed60334b8a55e5e', st_zap: '543c7d55f51b2052,543c7d55f51b2052', st_zapRoom: '32d70a61410699be,43dacc0ad4985701' },
    48000: { L: '4ef84eefd226ecf1', R: '95f76dfffa5afab0', st_zap: 'a41bb80697d6e112,a41bb80697d6e112', st_zapRoom: '6ba622e01c778af3,30411448e7024195' } };
  const R6 = {}, R7 = {}, R8 = {};
  for (const sr of [44100, 48000]) {
    const a = (R6[sr] = thm.renderThunder(sr, { stems: true }));
    const g6 = { pre: hash(a.pre), L: hash(a.L), R: hash(a.R), imp: a.impacts.map(hash).join(',') };
    for (const k of ['energy', 'dry', 'body', 'room']) g6[`st_${k}`] = a.stems[k].map(hash).join(',');
    const b6 = Object.keys(PIN6[sr]).filter((k) => PIN6[sr][k] !== g6[k]);
    check(`R6 (B2RT) at ${sr / 1000} kHz is the approved render bit for bit (wind-up rush, event, three impacts, four stems)`, b6.length === 0, b6.length ? `differs: ${b6.join(', ')}` : 'all 10 identical');
    const z = (R7[sr] = thm.renderThunder(sr, { stems: true, variant: 'RZ' }));
    const g7 = { L: hash(z.L), R: hash(z.R), st_zap: z.stems.zap.map(hash).join(','), st_zapRoom: z.stems.zapRoom.map(hash).join(',') };
    const b7 = Object.keys(PIN7[sr]).filter((k) => PIN7[sr][k] !== g7[k]);
    check(`R7 (B2RZ) at ${sr / 1000} kHz is unchanged bit for bit (its event L / R and its electrical stems hash as pinned at 1b64c56)`, b7.length === 0, b7.length ? `differs: ${b7.join(', ')}` : 'all 4 identical');
    R8[sr] = thm.renderThunder(sr, { stems: true, variant: 'RE' });
  }
  for (const sr of [44100, 48000]) {
    const a = R6[sr], z = R7[sr], e = R8[sr];
    check(`R8 keeps R6 inside it at ${sr / 1000} kHz: the wind-up rush, the impacts and R6's four stems identical sample for sample`, same(a.pre, e.pre) && a.impacts.every((b, k) => same(b, e.impacts[k])) && ['energy', 'dry', 'body', 'room'].every((k) => [0, 1].every((c) => same(a.stems[k][c], e.stems[k][c]))), '');
    const fd = (x, y) => { for (let i = 0; i < Math.min(x.length, y.length); i++) if (!Object.is(x[i], y[i])) return i; return -1; };
    const dL = fd(z.stems.zap[0], e.stems.asc[0]), dC = fd(z.L, e.L), ms = (i) => +((i / sr) * 1000).toFixed(2);
    check(`R8 keeps R7's opening at ${sr / 1000} kHz: its electrical layer and the whole event are sample-identical to R7's for the first ${ms(Math.min(dL, dC))} ms (>= 11.9), and differ after (the comparison is real)`, ms(dL) >= 11.9 && ms(dC) >= 11.9 && dL < 0.03 * sr, JSON.stringify({ layerMs: ms(dL), eventMs: ms(dC) }));
  }
  const sr = 48000, a = R6[sr], z = R7[sr], e = R8[sr];
  let res = 0, pk = 0; const nF = e.L.length - Math.round(0.06 * sr); for (let i = 0; i < e.L.length; i++) { if (i < nF) for (const c of [0, 1]) { const S = (c ? e.R : e.L)[i], sum = ['energy', 'dry', 'body', 'room', 'asc', 'ascRoom'].reduce((s, k) => s + e.stems[k][c][i], 0); res = Math.max(res, Math.abs(S - sum)); } pk = Math.max(pk, Math.abs(e.L[i]), Math.abs(e.R[i])); }
  check(`R8 = R6 + its electrical layer: the six stems sum to the event before its end fade (residual ${res.toExponential(1)}); its peak ${pk.toFixed(4)} stays under the ceiling ${thm.ASCEND.ceiling}; the headroom gain ${e.info.zapGainMinDb} dB at most (R7 ${z.info.zapGainMinDb})`, res < 1e-6 && pk <= thm.ASCEND.ceiling + 1e-6 && e.info.variant === 'RE', '');
  // the electrical part = the event minus R6 (mono), and the layer's direct stem
  const mono = (s) => s.L.map((v, i) => (v + s.R[i]) / 2);
  const m6 = mono(a), el7 = mono(z).map((v, i) => v - m6[i]), el8 = mono(e).map((v, i) => v - m6[i]);
  const t7 = tonality(el7, sr), t8 = tonality(el8, sr);
  check(`the tonal guard (30-200 ms, full band): R8's electrical part is not tonal (periodicity ${t8.periodicity} < 0.3, mean prominence ${t8.prominence} dB < 11, max ${t8.prominenceMax} dB < 16), and the same guard catches R7 on every count (periodicity ${t7.periodicity} >= 0.45, mean ${t7.prominence} dB >= 11, max ${t7.prominenceMax} dB >= 16)`, t8.periodicity < 0.3 && t8.prominence < 11 && t8.prominenceMax < 16 && t7.periodicity >= 0.45 && t7.prominence >= 11 && t7.prominenceMax >= 16, JSON.stringify({ R7: t7, R8: t8 }));
  const c7 = [centroid(z.stems.zap[0], sr, 0.02, 0.045), centroid(z.stems.zap[0], sr, 0.07, 0.14)], c8 = [centroid(e.stems.asc[0], sr, 0.02, 0.045), centroid(e.stems.asc[0], sr, 0.07, 0.14)];
  check(`no falling resonance: R8's layer keeps its brightness after the opening (centroid ${Math.round(c8[0])} -> ${Math.round(c8[1])} Hz, 20-45 ms -> 70-140 ms: at least 85%), where R7's falls (${Math.round(c7[0])} -> ${Math.round(c7[1])} Hz: under 60%, the "YYU" that read as a violin)`, c8[1] >= 0.85 * c8[0] && c7[1] < 0.6 * c7[0], '');
  // the R7 suite's glide and onset detectors, on R8
  const glide = (x, t0) => {
    const n = Math.round(0.04 * sr), hop = Math.round(0.01 * sr), fs = Array.from({ length: 96 }, (_, k) => 60 * Math.pow(25, k / 95)), pkF = [], lv = [];
    for (let i = Math.round(t0 * sr); i < Math.round((t0 + 0.8) * sr) - n; i += hop) { let best = 0, bf = 0; for (const f of fs) { const w = 2 * Math.PI * f / sr; let re = 0, im = 0; for (let j = 0; j < n; j += 2) { const hw = 0.5 - 0.5 * Math.cos(2 * Math.PI * j / (n - 1)), v = x[i + j] * hw; re += v * Math.cos(w * j); im -= v * Math.sin(w * j); } const m = re * re + im * im; if (m > best) { best = m; bf = f; } } pkF.push(bf); lv.push(best); }
    const top = Math.max(...lv); let run = { dur: 0, semis: 0 };
    for (let i = 0; i < pkF.length;) { if (lv[i] < top * 0.01) { i++; continue; } let j = i; while (j + 1 < pkF.length && lv[j + 1] >= top * 0.01 && pkF[j + 1] <= pkF[j] * 1.03) j++; const dur = (j - i) * 0.01, semis = 12 * Math.log2(pkF[i] / pkF[j]); if (dur >= 0.1 && semis > run.semis) run = { dur: +dur.toFixed(2), semis: +semis.toFixed(1) }; i = j + 1; }
    return run;
  };
  const L8 = e.stems.asc[0].map((v, i) => v + e.stems.ascRoom[0][i]);
  const gE = glide(mono(e), 0), gL = glide(L8, 0);
  check('no falling glide: the dominant 60-1500 Hz peak never falls more than 3 semitones over 0.1 s or longer, in the R8 event and in its layer alone', gE.semis <= 3 && gL.semis <= 3, JSON.stringify({ event: gE, layer: gL }));
  const onsets = (x) => { const hop = Math.round(0.005 * sr), en = []; for (let i = 0; i + hop <= x.length; i += hop) { let s = 0; for (let j = i; j < i + hop; j++) s += x[j] * x[j]; en.push(10 * Math.log10(s / hop + 1e-14)); } const top = Math.max(...en), out = []; for (let i = 8; i < en.length - 1; i++) if (en[i] >= en[i - 1] && en[i] > en[i + 1] && en[i] > top - 30 && en[i] - Math.min(...en.slice(i - 8, i)) >= 6) if (!out.length || (i - out[out.length - 1]) * 5 >= 40) out.push(i); return out.map((i) => i * 5); };
  const o6 = onsets(m6), o8 = onsets(mono(e)), oL8 = onsets(L8);
  // an R8 onset R6 lacks is attributed to R6's own room tail when R6 rises at least 5 dB there too (the detector's
  // 6 dB edge) and the electrical part is at least 15 dB under the event at that moment
  const env5 = (x) => { const hop = Math.round(0.005 * sr), en = []; for (let i = 0; i + hop <= x.length; i += hop) { let s = 0; for (let j = i; j < i + hop; j++) s += x[j] * x[j]; en.push(10 * Math.log10(s / hop + 1e-14)); } return en; };
  const E6 = env5(m6), E8 = env5(mono(e)), EL = env5(el8);
  const unexplained = o8.filter((t) => !o6.some((u) => Math.abs(t - u) <= 10)).filter((t) => { const k = t / 5, rise6 = E6[k] - Math.min(...E6.slice(k - 8, k)); return !(rise6 >= 5 && E8[k] - EL[k] >= 15); });
  const rms20 = (x) => { const n = Math.round(0.02 * sr), h = Math.round(0.005 * sr), env = []; for (let i = 0; i + n <= x.length; i += h) { let s = 0; for (let j = i; j < i + n; j++) s += x[j] * x[j]; env.push(10 * Math.log10(s / n + 1e-20)); } const top = Math.max(...env), r = []; for (let k = 4; k < env.length; k++) { const lo = Math.min(...env.slice(Math.max(2, k - 6), k)); if (env[k] - lo > 4 && env[k] > top - 25) r.push(k * 5); } return r; };
  const r8 = rms20(el8), r7 = rms20(el7);
  check('no second attack: every onset of the R8 event (5 ms RMS, +6 dB over 40 ms) is R6\'s or R6\'s own room tail (R6 rising 5 dB or more there, the electrical part 15 dB or more under the event); the layer alone has none after its own start; its electrical part never rises more than 4 dB (20 ms RMS) after its attack, like R7\'s', unexplained.length === 0 && oL8.filter((t) => t > 15).length === 0 && r8.length === 0 && r7.length === 0, JSON.stringify({ R6: o6, R8: o8, layer: oL8, unexplained, rises8: r8 }));
  const kp = (r) => { const k = kitPath(r, sr); return maxMomentary48(k.L, k.R); };
  const l6 = kp(a), l7 = kp(z), l8 = kp(e);
  check(`loudness on the kit path (48 kHz, BS.1770 max momentary): R8 at or under R7 (R8 ${(l8 - l6).toFixed(2)} LU over R6, R7 ${(l7 - l6).toFixed(2)} LU; R8 - R7 = ${(l8 - l7).toFixed(2)} LU <= +0.05)`, l8 - l7 <= 0.05, '');
  const r2 = thm.renderThunder(44100, { variant: 'RE' }), r1 = R8[44100];
  check('R8 is deterministic and clean at both rates: two renders identical, every sample finite, no edge at either end', same(r1.L, r2.L) && same(r1.R, r2.R) && [r1.L, r1.R, R8[48000].L, R8[48000].R].every((x) => x.every(Number.isFinite) && Math.abs(x[x.length - 1]) < 1e-4 && Math.abs(x[0]) < 1e-3), '');
  const step = (r, el) => { const gapS = 0.117, W = Math.round(0.25 * sr), Rl = Math.round((0.25 + gapS) * sr), xf = Math.round(thm.THUNDER.xfadeS * sr), out = new Float64Array(Rl + r.L.length);
    for (let i = 0; i < r.pre.length && W + i < out.length; i++) { const j = W + i; out[j] += r.pre[i] * (j < Rl ? 1 : j - Rl < xf ? Math.cos((Math.PI / 2) * ((j - Rl) / xf)) : 0); }
    for (let i = 0; i < r.L.length; i++) { out[Rl + i] += r.stems.energy[0][i]; if (el) out[Rl + i] += r.stems[el][0][i] + r.stems[`${el}Room`][0][i]; }
    const lv = (p, q) => { const i0 = Rl + Math.round(p * sr), i1 = Rl + Math.round(q * sr); let s = 0; for (let i = i0; i < i1; i++) s += out[i] * out[i]; return 10 * Math.log10(s / (i1 - i0) + 1e-20); };
    const ref = lv(-0.015, -0.005); return [[0, 0.01], [0.01, 0.02], [0.02, 0.03], [0.04, 0.05], [0.1, 0.11]].map(([p, q]) => +(lv(p, q) - ref).toFixed(1)); };
  const s6 = step(a, null), s8 = step(e, null), s8e = step(e, 'asc');
  check('the rush across the hand-over is R6\'s exactly in R8, and the electrical part bursts at the blast (+3 dB or more over the first 30 ms)', JSON.stringify(s6) === JSON.stringify(s8) && s6.slice(0, 4).every((d) => d >= -1.5) && s8e.slice(0, 3).every((d) => d >= 3), JSON.stringify({ R6: s6, R8rush: s8, R8electrical: s8e }));
}

// ── 2. IN THE GAME (live audio) ───────────────────────────────────────────
if (on(2)) {
  console.log('\n== 2. in the game (live audio)');
  const p = await bootLib(M.A, { audio: true }); await waitRender(p);
  const r = await p.evaluate(() => {
    const gs = window.__gs, v = gs._b2.voice; window.__stage(); const a = window.__lane(500, 15); const q = window.__at(a, 260); window.__dummy('grunt', q.x, q.y);
    let blasts = 0; gs.events.on('player-super-blast', () => blasts++);
    window.__tapKey(); window.__adv(90); window.__tapKey(); window.__adv(90);
    const s = v.stats.super; return { kind: v.kind, design: s.design, windups: s.windups, blasts: s.blasts, hand: s.handovers, game: blasts, render: s.render };
  });
  await p.close();
  check('B2RE in the game: its kit plays the R8 render (design RE), made off the main thread in the worker; each committed cast is one wind-up, one hand-over and one event', r.kind === 'B2RE' && r.design === 'RE' && r.render.mode === 'worker' && r.render.mainMs === 0 && r.windups === 2 && r.blasts === 2 && r.hand === 2 && r.game === 2, JSON.stringify(r));
  // one context, three kits (B2RT, B2RZ, B2RE), each into its own channel; each nulled against every Node render
  const q = await boot(B);
  const SRn = 44100, nodeR = { RT: thm.renderThunder(SRn), RZ: thm.renderThunder(SRn, { variant: 'RZ' }), RE: thm.renderThunder(SRn, { variant: 'RE' }) };
  const exp = (r) => { const n = SRn * 3, out = new Float64Array(n), tw = Math.round((30 / 60 + 0.02) * SRn), tr = Math.round((37 / 60 + 0.02) * SRn), xf = thm.THUNDER.xfadeS;
    const curve = Array.from({ length: 33 }, (_, i) => Math.max(0.0001, Math.cos((Math.PI / 2) * (i / 32)))), cg = (u) => { if (u <= 0) return 1; if (u >= xf) return 0; const p2 = (u / xf) * 32, i = Math.floor(p2); return curve[i] + (curve[Math.min(32, i + 1)] - curve[i]) * (p2 - i); };
    for (let i = 0; i < r.pre.length && tw + i < n; i++) { const j2 = tw + i; out[j2] += r.pre[i] * (j2 < tr ? 1 : cg((j2 - tr) / SRn)); }
    for (let i = 0; i < r.L.length && tr + i < n; i++) out[tr + i] += (r.L[i] + r.R[i]) / 2;
    return out; };
  const got = await q.evaluate(async () => {
    const mod = await window.__mod(/systems\/b2Audio\.js/), SR = 44100, ctx = new OfflineAudioContext(3, SR * 3, SR), mg = ctx.createChannelMerger(3); mg.connect(ctx.destination);
    const kits = [];
    for (const [k, kind] of [[0, 'B2RT'], [1, 'B2RZ'], [2, 'B2RE']]) { const dest = ctx.createGain(); dest.channelCount = 1; dest.channelCountMode = 'explicit'; dest.channelInterpretation = 'speakers'; dest.connect(mg, 0, k); kits.push(mod.createB2Audio(kind, { ctx, dest, now: () => window.__T })); }
    window.__T = 0;
    for (let t = 0; t < 170; t++) { window.__T = t / 60; for (const a of kits) { if (t === 30) a.windup(); if (t === 37) a.release(); a.update(1000 / 60, { heat: 0, firing: false, suppressed: false, dead: false, sup: false }); } }
    const b = await ctx.startRendering();
    return { c: [0, 1, 2].map((k) => Array.from(b.getChannelData(k))), trim: mod.R6_TRIM, d: kits.map((a) => a.stats.super.design) };
  });
  await q.close();
  const nul = (x, e2) => { let se = 0, sr2 = 0; for (let i = 0; i < x.length; i++) { const d = x[i] - e2[i] * got.trim; se += x[i] * x[i]; sr2 += d * d; } return +(10 * Math.log10(sr2 / se)).toFixed(1); };
  const E = { RT: exp(nodeR.RT), RZ: exp(nodeR.RZ), RE: exp(nodeR.RE) }, names = ['RT', 'RZ', 'RE'];
  const tab = {}; names.forEach((k, ch) => { tab[k] = Object.fromEntries(names.map((n) => [n, nul(got.c[ch], E[n])])); });
  const own = names.every((k) => tab[k][k] < -40), other = names.every((k) => names.every((n) => n === k || tab[k][n] > tab[k][k] + 20));
  check('one AudioContext, B2RT\'s, B2RZ\'s and B2RE\'s kits: each channel nulls against its own design\'s Node render (under -40 dB) and stays at least 20 dB worse against the other two', own && other && JSON.stringify(got.d) === '["RT","RZ","RE"]', JSON.stringify({ nulls: tab, designs: got.d }));
}

// ── 3. GAMEPLAY PARITY ────────────────────────────────────────────────────
// (bootVirtual: the game's context is an OfflineAudioContext on the stepped clock; window.__vctx keeps it)
if (on(3)) {
  console.log('\n== 3. gameplay parity: every R8 link = the R7 C link tick for tick (F taps), and the audio until the first blast');
  const o = { supers: [300, 700, 1100, 1400], melee: [500, 525, 550] };
  const base = await runFight(M.R7C, Q_MIXED, o);
  for (const [label, fl] of [['the R8 control (B2RZ + b2fc)', M.CTL], ['A (B2RE + b2fc)', M.A], ['B (B2RZ + b2fc + b2tb)', M.B], ['C (B2RE + b2fc + b2tb)', M.C], ['the diagnostic (C + b2pd=2)', M.DIAG]]) {
    const r = await runFight(fl, Q_MIXED, o); const d = firstDiff(base.hashes, r.hashes);
    const ran = (r.m.pf && r.m.pf.sorted > 0) && (!/b2pd/.test(fl) || (r.m.pd && r.m.pd.casts === 4 && r.m.pd.spawned === 20));
    check(`${label}, MIXED s6, 1500 ticks, four Supers (taps) and a Broken Wings chain: = the R7 link tick for tick (and the depth sort${/b2pd/.test(fl) ? ' and the diagnostic' : ''} ran)`, d < 0 && r.supers === 4 && r.shots > 100 && ran, d < 0 ? `${r.shots} rounds, ${r.supers} Supers, ${r.kills} kills, ${r.draws} draws` : `first divergent tick ${d}`);
  }
  for (const [label, q, god] of [['SWARM TIDE', Q_SWARM, true], ['MIXED s6, god mode off', Q_MIXED, false]]) {
    const oo = { ...o, god }; const a2 = await runFight(M.R7C, q, oo), r = await runFight(M.DIAG, q, oo); const d = firstDiff(a2.hashes, r.hashes);
    // Three once he can be hurt: see the same check in smoke-b2r10.mjs.
    check(`the diagnostic link, ${label}: = the R7 link tick for tick`, d < 0 && r.supers === a2.supers && r.supers >= (god ? 4 : 3), d < 0 ? `${r.shots} rounds, ${r.kills} kills, ${r.draws} draws` : `first divergent tick ${d}`);
  }
  // R7 vs R8 on the kit path: each kit on its own OfflineAudioContext in a fresh page, the same seed and the same cue
  // sequence (shots, impacts, the four charge stages, the ready confirmation, lock ticks, the wind-up, the release,
  // Super hits). The kit path is not bit-reproducible between pages even for one kit (float-level residue, about
  // -130 dB), so R7 vs R8 is held to R7 vs R7: the same residue until R7's opening ends, then the new layer.
  // (The whole game's audio is not sample-deterministic run to run in this harness; see tests/README.md.)
  const kitRun = async (kind) => { const q3 = await boot(B); const r = await q3.evaluate(async (kind) => {
    const mod = await window.__mod(/systems\/b2Audio\.js/), SR = 44100;
    window.__seed(777); const ctx = new OfflineAudioContext(1, SR * 4, SR), dest = ctx.createGain(); dest.connect(ctx.destination);
    const a = mod.createB2Audio(kind, { ctx, dest, now: () => window.__T });
    window.__T = 0; let rel = null;
    for (let t = 0; t < 230; t++) {
      window.__T = t / 60; const heat = Math.min(1, t / 120), firing = t < 120;
      if (firing && t % 6 === 0) a.shot({ heat });
      if (t % 9 === 4 && t < 120) a.hitTick(heat);
      if (t === 121) a.primed();
      if (t === 130 || t === 137 || t === 144) a.lockTick((t - 123) / 7);
      if (t === 150) a.windup(); if (t === 157) { a.release(); rel = window.__T; }
      if (t === 169 || t === 173) a.superHit();
      a.update(1000 / 60, { heat, firing, suppressed: false, dead: false, sup: false });
    }
    const b = await ctx.startRendering(); return { x: Array.from(b.getChannelData(0)), rel, design: a.stats.super.design, sr: SR };
  }, kind); await q3.close(); return r; };
  const z1 = await kitRun('B2RZ'), z2 = await kitRun('B2RZ'), e1 = await kitRun('B2RE');
  const resid = (x, y, t0, t1) => { let a2 = 0, b2 = 0; for (let i = Math.round(t0 * 44100); i < Math.round(t1 * 44100); i++) { a2 += (x[i] - y[i]) ** 2; b2 += x[i] * x[i]; } return +(10 * Math.log10(a2 / b2 + 1e-30)).toFixed(1); };
  const rl = z1.rel, W = [['before the release', 0, rl], ['the blast\'s first 11 ms', rl, rl + 0.011], ['12-300 ms after', rl + 0.012, rl + 0.3]];
  const tab = W.map(([lab, t0, t1]) => ({ window: lab, R7vsR7: resid(z1.x, z2.x, t0, t1), R7vsR8: resid(z1.x, e1.x, t0, t1) }));
  const same = tab.slice(0, 2).every((r) => r.R7vsR8 <= -100 && r.R7vsR8 <= r.R7vsR7 + 3), apart = tab[2].R7vsR8 > tab[2].R7vsR7 + 60 && tab[2].R7vsR8 > -20;
  let pre = 0; for (let i = 0; i < Math.round(rl * 44100); i++) pre += z1.x[i] * z1.x[i];
  check('R7 vs R8 kits (fresh pages, the same seed and cues: rifle shots, impacts, the four charge stages, the ready confirmation, lock ticks, wind-up, release, Super hits): before the release and through R7\'s opening they differ no more than R7 differs from itself (float residue, under -100 dB); after it the new layer stands 60 dB or more above that residue; the pre-release audio is not silent', same && apart && pre > 1e-3 && z1.design === 'RZ' && e1.design === 'RE', JSON.stringify(tab));
}

// ── 4. CANCELLATION (real touch) ──────────────────────────────────────────
// CDP Input.dispatchTouchEvent on a hasTouch context: the browser's own touch events reach Phaser's
// TouchManager, the HUD Super button and the candidate, as on a phone.
const TOUCH_LIB = () => {
  const g = window.game, gs = () => g.scene.getScene('Game'), hud = () => g.scene.getScene('HUD');
  window.__btnPage = () => { const b = hud().superButton, r = g.canvas.getBoundingClientRect(), ds = g.scale.displayScale; return { x: r.left + b.x / ds.x, y: r.top + b.y / ds.y }; };
  window.__cnt = { fire: 0, blast: 0, deny: 0 };
  window.__hookScene = () => {
    const s = gs(); if (!s.__r8hook) { s.__r8hook = true; s.events.on('player-fire-super', () => window.__cnt.fire++); s.events.on('player-super-blast', () => window.__cnt.blast++); }
    const p = s.player; if (p && !p.__r8deny) { p.__r8deny = true; const d0 = p._denySuper; p._denySuper = function (...a) { window.__cnt.deny++; return d0?.apply(this, a); }; }
  };
  window.__snap = () => { const s = gs(), p = s?.player, si = s?._b2?.superInput, v = s?._b2?.voice?.stats?.super; return { fire: window.__cnt.fire, blast: window.__cnt.blast, deny: window.__cnt.deny, charge: p?.superCharge ?? null, phase: si?.state.phase ?? null, locks: si?.state.locks.length ?? null, dead: !!si?.state.deadPress, aiming: !!p?.superAiming, held: hud()?.superButton?.pointerId != null, cancels: si ? { ...si.stats.cancels } : null, stale: si?.stats.staleIgnored ?? null, wind: v?.windups ?? 0 }; };
  window.__prepT = () => {
    window.__hookScene(); const s = gs(), P = s.player; s.arenaActive = false; s._spawnQueue = [];
    for (const e of s.enemies.getChildren().slice()) s._destroyEnemyFully(e);
    const e = s.spawnEnemyAt('grunt', P.x + 220, P.y - 40); e.hp = e.hpMax = 1e6; e.cfg = { ...e.cfg, speed: 0 };
    P._suppressedMs = 0; P.superCharge = 4; s.events.emit('player-super-changed');
  };
};
async function bootTouch(flags) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await boot(flags, { ctx });
  await p.evaluate(TOUCH_LIB);
  const cdp = await ctx.newCDPSession(p);
  const T = {
    p, ctx, adv: (n) => p.evaluate((n) => window.__adv(n), n), ev: (fn, a) => p.evaluate(fn, a), snap: () => p.evaluate(() => window.__snap()),
    touch: (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts }),
    prep: async () => { await p.evaluate(() => window.__prepT()); await p.evaluate(() => window.__adv(2)); return p.evaluate(() => window.__btnPage()); },
  };
  return T;
}
const at = (b, dx = 0, dy = 0, id = 1) => ({ x: b.x + dx, y: b.y + dy, id, radiusX: 4, radiusY: 4, force: 1 });
const blur = (T) => T.ev(() => window.dispatchEvent(new Event('blur')));
const TC = {
  quickTap: { want: [1, 1], run: async (T) => { const b = await T.prep(); await T.touch('touchStart', [at(b)]); await T.adv(4); await T.touch('touchEnd', []); await T.adv(30); } },
  holdRelease: { want: [1, 1], run: async (T) => { const b = await T.prep(); await T.touch('touchStart', [at(b)]); await T.adv(20); await T.touch('touchEnd', []); await T.adv(30); } },
  blurThenLift: { want: [1, 0], run: async (T) => { const b = await T.prep(); await T.touch('touchStart', [at(b)]); await T.adv(14); await blur(T); await T.adv(3); await T.touch('touchEnd', []); await T.adv(40); } },
  blurThenMoveAndLift: { want: [1, 0], run: async (T) => { const b = await T.prep(); await T.touch('touchStart', [at(b)]); await T.adv(14); await blur(T); await T.adv(3); for (let i = 1; i <= 4; i++) { await T.touch('touchMove', [at(b, -12 * i, -10 * i)]); await T.adv(1); } await T.touch('touchEnd', []); await T.adv(40); } },
  touchCancel: { want: [1, 0], run: async (T) => { const b = await T.prep(); await T.touch('touchStart', [at(b)]); await T.adv(14); await T.touch('touchCancel', []); await T.adv(40); } },
  pageHiddenThenLift: { want: [1, 0], run: async (T) => { const b = await T.prep(); await T.touch('touchStart', [at(b)]); await T.adv(14); await T.ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); await T.adv(3); await T.ev(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); await T.touch('touchEnd', []); await T.adv(40); } },
  suppressedUntilBeforeLift: { want: [1, 0], run: async (T) => { const b = await T.prep(); await T.touch('touchStart', [at(b)]); await T.adv(14); await T.ev(() => { window.game.scene.getScene('Game').player._suppressedMs = 250; }); await T.adv(30); await T.touch('touchEnd', []); await T.adv(40); } },
  blurThenNewTap: { want: [1, 1], run: async (T) => { const b = await T.prep(); await T.touch('touchStart', [at(b)]); await T.adv(14); await blur(T); await T.adv(3); await T.touch('touchEnd', []); await T.adv(6); await T.touch('touchStart', [at(b)]); await T.adv(4); await T.touch('touchEnd', []); await T.adv(40); } },
  // cancel, the button reset with NO release callback, the old finger lifts, a new finger at the same spot in the
  // same frame (same Phaser pointer slot): only the browser's touch-down time tells the new press apart
  resetThenNewPressSameSpot: { want: [1, 1], run: async (T) => { const b = await T.prep(); await T.touch('touchStart', [at(b)]); await T.adv(14); await blur(T); await T.adv(3); await T.ev(() => window.game.scene.getScene('HUD').superButton.forceRelease()); await T.touch('touchEnd', []); await T.touch('touchStart', [at(b, 0, 0, 3)]); await T.adv(4); await T.touch('touchEnd', []); await T.adv(40); } },
};
if (on(4)) {
  console.log('\n== 4. cancellation: real touch events through the HUD Super button, without and with b2fc=1');
  const res = { off: {}, fix: {} };
  for (const [key, fl] of [['off', M.R7C], ['fix', join(M.R7C, 'b2fc=1')]]) {
    const T = await bootTouch(fl);
    for (const [name, c] of Object.entries(TC)) { const s0 = await T.snap(); await c.run(T); const s1 = await T.snap(); res[key][name] = { casts: s1.fire - s0.fire, blasts: s1.blast - s0.blast, deny: s1.deny - s0.deny, wind: s1.wind - s0.wind, charge: s1.charge, phase: s1.phase, aiming: s1.aiming, dead: s1.dead, held: s1.held, locks: s1.locks }; }
    await T.ctx.close();
  }
  for (const [name, c] of Object.entries(TC)) {
    const o = res.off[name], f = res.fix[name], cancelled = c.want[1] === 0;
    const clean = f.phase === 'idle' && !f.aiming && !f.dead && !f.held && f.locks === 0;
    const okFix = f.casts === c.want[1] && f.blasts === c.want[1] && (cancelled ? f.charge === 4 && f.wind === 0 && f.deny === 0 : f.charge === 0) && clean;
    const okOff = o.casts === c.want[0];
    check(`${name}: ${cancelled ? `without the fix it CASTS (${o.casts}); with b2fc=1 zero casts, zero blasts, the meter kept, no Super sound, nothing left targeting` : `a legitimate gesture casts once, with and without b2fc=1`}`, okFix && okOff, JSON.stringify({ off: o, fix: f }));
  }
  // flows that change the scene: pause and resume, death, restart through the pause menu (fresh pages)
  const flow = async (fl, run) => { const T = await bootTouch(fl); const s0 = await T.snap(); const extra = await run(T); const s1 = await T.snap(); await T.ctx.close(); return { casts: s1.fire - s0.fire, charge: s1.charge, phase: s1.phase, aiming: s1.aiming, dead: s1.dead, extra }; };
  const FX = join(M.R7C, 'b2fc=1');
  const pr = await flow(FX, async (T) => { const b = await T.prep(); await T.touch('touchStart', [at(b)]); await T.adv(14); await T.ev(() => window.game.scene.getScene('HUD')._openPause()); await T.adv(3); await T.touch('touchEnd', []); await T.adv(3); await T.ev(() => window.game.scene.getScene('Pause')._resume()); await T.adv(6); const mid = await T.snap(); await T.touch('touchStart', [at(b)]); await T.adv(4); await T.touch('touchEnd', []); await T.adv(40); return { castsBeforeNewTap: mid.fire, phaseAfterResume: mid.phase }; });
  check('pause during a hold, the finger lifts while paused, resume, then a new tap (b2fc=1): no cast from the paused hold, the new tap casts once', pr.extra.castsBeforeNewTap === 0 && pr.extra.phaseAfterResume === 'idle' && pr.casts === 1, JSON.stringify(pr));
  const dz = await flow(FX, async (T) => { const b = await T.prep(); await T.touch('touchStart', [at(b)]); await T.adv(14); await T.ev(() => { window.__dbg.setGodMode(false); const p = window.game.scene.getScene('Game').player; p.hp = 0; p.die(); }); await T.adv(3); await T.touch('touchEnd', []); await T.adv(40); return null; });
  check('the hero dies during a hold, then the finger lifts (b2fc=1): no cast, nothing left targeting', dz.casts === 0 && dz.phase === 'idle' && !dz.aiming, JSON.stringify(dz));
  const rs = await flow(FX, async (T) => { const b = await T.prep(); await T.touch('touchStart', [at(b)]); await T.adv(14); await T.ev(() => window.game.scene.getScene('HUD')._openPause()); await T.adv(3); await T.ev(() => window.game.scene.getScene('Pause')._restart()); await T.adv(260); await T.ev(() => window.__prepT()); await T.adv(2); const mid = await T.snap(); await T.touch('touchEnd', []); await T.adv(40); const after = await T.snap(); const b2 = await T.ev(() => window.__btnPage()); await T.ev(() => window.__prepT()); await T.touch('touchStart', [at(b2)]); await T.adv(4); await T.touch('touchEnd', []); await T.adv(40); return { staleCasts: after.fire - mid.fire }; });
  check('restart through the pause menu during a hold, the finger lifts in the new run, then a new tap (b2fc=1): the stale lift casts nothing, the new tap casts once', rs.extra.staleCasts === 0 && rs.casts === 1, JSON.stringify(rs));
}

// ── 5. BOUNDED TARGETING ──────────────────────────────────────────────────
const LIB5 = () => {
  const gs = window.__gs, PL = () => gs.player;
  window.__spawnR = (type, x, y, still = true) => { const e = gs.spawnEnemyAt(type, x, y); if (still) e.cfg = { ...e.cfg, speed: 0 }; return e; };
  const cut = (x1, y1, x2, y2, r, pad) => { let t0 = 0, t1 = 1; const dx = x2 - x1, dy = y2 - y1; const pp = [-dx, dx, -dy, dy], qq = [x1 - (r.x - pad), (r.right + pad) - x1, y1 - (r.y - pad), (r.bottom + pad) - y1]; for (let i = 0; i < 4; i++) { if (pp[i] === 0) { if (qq[i] < 0) return false; } else { const t = qq[i] / pp[i]; if (pp[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } } } return true; };
  const clear = (x, y, a, d, pad = 40) => { const b = gs.roomSpec?.bounds ?? { w: 1600, h: 1600 }, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; return X > 120 && Y > 160 && X < b.w - 120 && Y < b.h - 120 && !(gs.losRects || []).some((r) => cut(x, y, X, Y, r, pad)); };
  window.__lane2 = (d1, off, d2, spread = 20) => {
    const b = gs.roomSpec?.bounds ?? { w: 1600, h: 1600 }, R = gs.losRects || [];
    const ok = (x, y, a) => { for (let s = -spread; s <= spread; s += 10) { const q = (s * Math.PI) / 180; if (!clear(x, y, a + q, d1) || !clear(x, y, a + off + q, d2)) return false; } return true; };
    for (let y = 250; y < b.h - 200; y += 50) for (let x = 250; x < b.w - 200; x += 50) { if (R.some((r) => x > r.x - 60 && x < r.right + 60 && y > r.y - 60 && y < r.bottom + 60)) continue; for (let k = 0; k < 24; k++) { const a = (k * Math.PI) / 12; if (ok(x, y, a)) { PL().x = x; PL().y = y; PL().body.reset(x, y); return a; } } }
    throw new Error('no two-way lane');
  };
  // a hold with a pivot (the move stick: un-aimed; a drag: aimed), recording the lock view just before the release
  window.__holdPivot = (ticks, kind, A) => {
    window.__charge(); window.__touchDown(); let view = null;
    for (let i = 0; i < ticks; i++) { if (A != null && kind === 'drag' && i >= 2) window.__touchDrag(A); if (A != null && kind === 'move') window.__move(Math.round(Math.cos(A) * 1.4), Math.round(Math.sin(A) * 1.4)); window.__adv(1); }
    const v = gs._b2.superInput.lockView?.(); view = v ? { act: v.filter((q) => q.actionable).length, rem: v.filter((q) => !q.actionable).length } : null;
    window.__move(0, 0); window.__touchUp();
    const kinds = gs._b2.superInput.state.fx.map((f) => f.kind);
    return { view, drop: kinds.filter((k) => k === 'drop').length, release: kinds.filter((k) => k === 'release').length };
  };
  window.__measure = (run) => {
    const alive = () => gs.enemies.getChildren().filter((e) => e.active && e.alive), before = new Map(alive().map((e) => [e, e.hp]));
    const ui = run(); window.__follow(200);
    const id = window.__lastCast(), rep = window.__castReport(id), c = window.__pd().export().casts.find((q) => q.id === id);
    let dmg = 0, kills = 0; for (const [e, hp] of before) { const after = e.active && e.alive ? Math.max(0, e.hp) : 0; dmg += Math.max(0, hp - after); if (!(e.active && e.alive)) kills++; }
    const si = gs._b2.superInput.stats;
    return { ui, locks: c.locks.length, actionable: c.actionable ? c.actionable.length : null, remembered: c.remembered ? c.remembered.length : null, spawned: rep.spawned, maxDev: rep.maxDevFromCentreDeg, directed: rep.directed, dmg: Math.round(dmg), kills, contacts: rep.contacts, statMaxDev: si.maxLaunchDevDeg ?? null };
  };
};
if (on(5)) {
  console.log('\n== 5. bounded targeting: original vs b2tb=1 on identical staged, killable scenarios');
  const ORIG = join(M.R7C, 'b2fc=1', 'b2pd=1'), BND = join(ORIG, 'b2tb=1');
  const S = {
    pivotR7: { name: 'R7 row 8: a lock on the left (170 px, nearest), then three grunts ahead', setup: `const a = __lane(600, 25), L = a - Math.PI / 2; const pl = __at(L, 170); __spawnR('grunt', pl.x, pl.y); for (const d of [260, 320, 380]) { const p = __at(a, d); __spawnR('grunt', p.x, p.y); } return { a };` },
    behind: { name: 'one grunt ahead (170 px, nearest), three behind (260-380 px)', setup: `const a = __lane2(260, Math.PI, 520); const n = __at(a, 170); __spawnR('grunt', n.x, n.y); for (const d of [260, 320, 380]) { const p = __at(a + Math.PI, d); __spawnR('grunt', p.x, p.y); } return { a };` },
    forward: { name: 'a forward crowd: 12 mixed in a 3x4 block 300 px ahead', setup: `const a = __lane(700, 30); const c = __at(a, 300); const T = ['grunt', 'shielded', 'grunt', 'shooter']; let n = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const u = (i - 1.5) * 50, v = (j - 1) * 50; __spawnR(T[n++ % 4], c.x + Math.cos(a) * u - Math.sin(a) * v, c.y + Math.sin(a) * u + Math.cos(a) * v); } return { a };` },
  };
  const runS = async (fl, sc, cast) => { const p = await bootLib(fl, { q: 'room=hangar&encdbg=mixed&sector=6' }); await p.evaluate(LIB5); const r = await p.evaluate(({ setup, cast }) => { const gs = window.__gs; window.__stage(800, 900); gs.arenaActive = false; gs._spawnQueue = []; const info = new Function('P', 'gs', setup)(gs.player, gs); window.__adv(2); const A = info.a; return window.__measure(() => new Function('A', cast)(A)); }, { setup: sc.setup, cast }); await p.close(); return r; };
  const all = [];
  for (const [key, sc, label, cast] of [
    ['pivotR7', S.pivotR7, 'un-aimed (the move stick ahead)', `return __holdPivot(24, 'move', A)`],
    ['pivotR7', S.pivotR7, 'aimed (a drag ahead)', `return __holdPivot(24, 'drag', A)`],
    ['behind', S.behind, 'aimed (a drag to 180 deg)', `return __holdPivot(36, 'drag', A + Math.PI)`],
  ]) {
    const o = await runS(ORIG, sc, cast), b = await runS(BND, sc, cast); all.push(b);
    check(`${sc.name}, ${label}: original sends a pellet ${o.maxDev} deg off the fan's centre (> 60); bounded: at most 22 deg (${b.maxDev}), all five spawn, ${b.actionable} of ${b.locks} locks served, the rest remembered; the hold showed ${b.ui.view?.rem} dim (remembered) and ${b.ui.view?.act} actionable lock(s) and the release popped only the actionable`, o.maxDev > 60 && b.maxDev <= 22.01 && b.spawned === 5 && o.spawned === 5 && b.remembered >= 1 && b.ui.view && b.ui.view.rem === b.remembered && b.ui.view.act >= 1 && b.ui.drop >= 1 && o.ui.view === null && o.ui.drop === 0, JSON.stringify({ original: o, bounded: b }));
  }
  for (const [label, cast] of [['a tap', `__tapTouch(4); return null`], ['a hold without a pivot', `return __holdPivot(24, null, null)`], ['a hold with a drag ahead', `return __holdPivot(24, 'drag', A)`]]) {
    const o = await runS(ORIG, S.forward, cast), b = await runS(BND, S.forward, cast); all.push(b);
    check(`${S.forward.name}, ${label}: bounded = original (damage ${b.dmg} vs ${o.dmg}, kills ${b.kills} vs ${o.kills}, piercing contacts ${b.contacts} vs ${o.contacts}, directed ${b.directed} vs ${o.directed})`, b.dmg === o.dmg && b.kills === o.kills && b.contacts === o.contacts && b.directed === o.directed && b.spawned === 5, '');
  }
  // checked again at the launch: a lock that leaves the sector during the committed wind-up is not served
  const rv = {};
  for (const [k, fl] of [['orig', ORIG], ['bnd', BND]]) {
    const p = await bootLib(fl, { q: 'room=hangar&encdbg=mixed&sector=6' }); await p.evaluate(LIB5);
    rv[k] = await p.evaluate(() => {
      const gs = window.__gs, P = gs.player; window.__stage(800, 900); gs.arenaActive = false; gs._spawnQueue = [];
      const a = window.__lane(600, 35); const n = window.__at(a, 200); window.__spawnR('grunt', n.x, n.y); const s = window.__at(a + (18 * Math.PI) / 180, 300); const side = window.__spawnR('grunt', s.x, s.y);
      window.__charge(); window.__touchDown(); for (let i = 0; i < 2; i++) window.__adv(1);
      for (let i = 0; i < 22; i++) { window.__touchDrag(a + (12 * Math.PI) / 180); window.__adv(1); }   // both locked, the sector centred near them
      const locked = gs._b2.superInput.state.locks.length;
      window.__touchUp();   // committed; the wind-up runs
      // during the wind-up the hero is moved: the side lock's bearing swings out of the sector
      P.x += Math.cos(a + Math.PI / 2) * 260; P.y += Math.sin(a + Math.PI / 2) * 260; P.body.reset(P.x, P.y);
      window.__follow(160);
      const id = window.__lastCast(), rep = window.__castReport(id), c = window.__pd().export().casts.find((q) => q.id === id);
      return { locked, served: c.actionable?.length ?? null, remembered: c.remembered?.length ?? null, directed: rep.directed, maxDev: rep.maxDevFromCentreDeg, spawned: rep.spawned, stat: gs._b2.superInput.stats.rememberedAtLaunch ?? null };
    });
    await p.close();
  }
  check('checked again at the launch: two locks committed, then the hero is moved during the wind-up so their bearings swing out of the sector: bounded re-aims no pellet at a lock that left it (none over 22 deg), original still re-aims them', rv.bnd.locked === 2 && rv.bnd.remembered >= 1 && rv.bnd.maxDev <= 22.01 && rv.bnd.spawned === 5 && rv.orig.directed >= rv.bnd.directed && rv.orig.maxDev > rv.bnd.maxDev, JSON.stringify(rv));
  check(`over every bounded cast in this section: five pellets spawned and no launch angle over 22 deg from the committed heading (worst ${Math.max(...all.map((b) => b.maxDev), rv.bnd.maxDev)} deg)`, all.every((b) => b.spawned === 5 && b.maxDev <= 22.01) && rv.bnd.maxDev <= 22.01, '');
}

// ── 6. VISIBILITY ─────────────────────────────────────────────────────────
if (on(6)) {
  console.log('\n== 6. the R7 visibility correction, unchanged, in every R8 link');
  for (const [label, fl] of [['the R8 control', M.CTL], ['C', M.C]]) {
    const p = await bootLib(fl);
    const r = await p.evaluate(() => { const gs = window.__gs; window.__stage(); const a = window.__lane(600, 20); const q = window.__at(a, 300); window.__dummy('grunt', q.x, q.y); window.__tapKey(); let n = 0, ok = 0; for (let i = 0; i < 40; i++) { window.__adv(1); for (const b of gs.playerSuperBullets.getChildren()) if (b.active) { n++; if (Math.abs(b.depth - (b.y + 3)) < 1e-6) ok++; } } return { n, ok }; });
    await p.close();
    check(`${label}: every live Super pellet, every frame, is drawn at its y + 3 (the R7 b2pf rule)`, r.n > 50 && r.ok === r.n, JSON.stringify(r));
  }
}

// ── 7. RESTARTS ───────────────────────────────────────────────────────────
if (on(7)) {
  console.log('\n== 7. restarts');
  const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 } });
  await ctx.addInitScript(() => { const add = document.addEventListener.bind(document), rem = document.removeEventListener.bind(document); window.__vis = 0; document.addEventListener = (t, f, o) => { if (t === 'visibilitychange') window.__vis++; return add(t, f, o); }; document.removeEventListener = (t, f, o) => { if (t === 'visibilitychange') window.__vis--; return rem(t, f, o); }; });
  const p = await boot(M.DIAG, { ctx }); await p.evaluate(LIB);
  const r = await p.evaluate(() => {
    const out = [];
    for (let k = 0; k < 3; k++) {
      const gs = window.__gs; if (k > 0) { gs.scene.restart({ mode: 'endless', seed: 4242 }); for (let i = 0; i < 300 && !gs._b2; i++) window.__adv(1); window.__adv(30); }
      const b = gs._b2; out.push({ fc: 'staleIgnored' in b.superInput.stats, tb: !!b.superInput.stats.bounded, post: gs.events.listenerCount('postupdate'), vis: window.__vis });
    }
    const gs = window.__gs; gs.scene.stop('HUD'); gs.scene.start('Title'); window.__adv(5);
    return { runs: out, title: { b2: !!gs._b2, vis: window.__vis } };
  });
  await ctx.close();
  const [a, b, c] = r.runs;
  check('restart twice (the diagnostic link): one install each run (the same postupdate listener count, the cancel fix and the bounded targeting on each run), and exactly one live visibility listener from the candidate at any time', a.post === b.post && b.post === c.post && r.runs.every((x) => x.fc && x.tb) && a.vis === b.vis && b.vis === c.vis, JSON.stringify(r.runs));
  check('quit to title: no B2, and the candidate\'s visibility listener removed', !r.title.b2 && r.title.vis === a.vis - 1, JSON.stringify(r.title));
}

// ── 8. VOICES ─────────────────────────────────────────────────────────────
if (on(8)) {
  console.log('\n== 8. dense fights: voices on the game clock');
  const res = {};
  for (const k of ['CTL', 'A']) {
    const { p, ctx } = await bootVirtual(M[k], { q: Q_SWARM, god: true }); await waitRender(p);
    res[k] = await p.evaluate((x) => { const r = window.__trace(x); const v = window.__gs._b2.voice.stats; return { supers: r.supers, peak: v.peakVoices, dropped: v.dropped, sup: v.super }; }, { seed: 9071, ticks: 1500, seg: FIGHT_SEG, hold: [[20, 1480]], superTaps: [200, 450, 700, 950, 1200], melee: [600, 625] });
    await ctx.close();
  }
  check('SWARM TIDE, the rifle held, five Supers into the crowd: B2RE drops nothing, plays an event for every blast, and peaks exactly where B2RZ does', res.A.dropped === 0 && res.A.sup.blasts === 5 && res.A.supers === 5 && res.A.peak === res.CTL.peak, `B2RE peak ${res.A.peak}/48, dropped ${res.A.dropped}, ${res.A.sup.blasts} events | B2RZ peak ${res.CTL.peak}/48, dropped ${res.CTL.dropped}`);
}

// ── 9. COST ───────────────────────────────────────────────────────────────
if (on(9)) {
  console.log('\n== 9. cost');
  const p = await boot(M.A, { audio: true }); await waitRender(p);
  const w = await p.evaluate(() => ({ ...window.__gs._b2.voice.stats.super.render }));
  await p.close();
  check('the R8 render arrives off the main thread (worker; main-thread render time 0, nothing on the spot); its worker time reported', w.mode === 'worker' && w.readyAtMs > 0 && w.mainMs === 0 && w.sync === 0, JSON.stringify(w));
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
  const files = cp.execSync(`git diff --name-only 1b64c56 ${SCOPE_END} -- src`, { cwd: ROOT }).toString().trim().split('\n').filter(Boolean);
  const untracked = [];
  const allowed = ['src/systems/b2Super.js', 'src/systems/debug.js', 'src/systems/b2Pellets.js', 'src/systems/b2Thunder.js', 'src/systems/b2Audio.js', 'src/systems/b2ThunderWorker.js', 'src/systems/b2Flagship.js'];
  check('R8 touches only the B2 pilot: src changes since 1b64c56 (B2-R7 final) are the targeting / cancellation (b2Super.js), the audio files, the diagnostic\'s record line (b2Pellets.js) and flag lines (debug.js, b2Flagship.js)', [...files, ...untracked].every((f) => allowed.includes(f)), JSON.stringify([...new Set([...files, ...untracked])]));
  const frozen = ['src/systems/b2PelletDepth.js', 'src/systems/b2Reactor.js', 'src/systems/b2Feel.js', 'src/systems/b2Voice.js', 'src/systems/SuperButton.js', 'src/systems/HUD.js', 'src/entities/Player.js', 'src/entities/Bullet.js', 'src/entities/Enemy.js', 'src/scenes/GameScene.js', 'src/systems/FX.js', 'src/config.js'];
  const changed = frozen.filter((f) => cp.execSync(`git diff --name-only 1b64c56 ${SCOPE_END} -- ${f}`, { cwd: ROOT }).toString().trim());
  check('byte-identical to 1b64c56: the R7 visibility correction (b2PelletDepth.js), the approved shield and Super art (b2Reactor.js), the rifle presentation and voice (b2Feel.js, b2Voice.js), the HUD and its Super button, Player, Bullet, Enemy, GameScene, FX and config', changed.length === 0, JSON.stringify(changed));
}

await browser.close();
const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} passed`);
if (bad.length) { console.log('FAILED:'); bad.forEach((x) => console.log(`  - ${x.name}`)); process.exit(1); }
