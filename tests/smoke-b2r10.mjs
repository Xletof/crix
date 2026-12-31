// B2-R10 UNIFIED DISCHARGE. Standalone, against the dev server on :5173.
//  `&b2ud=1` (systems/b2Super.js "B2-R10", with `&b2c=1`; the candidate runs it over R9's `&b2tb=1&b2ti=1`): the
//  HUMAN rejected individually directed Super pellets. No lock re-aims a pellet; every Super, tap or hold, is the
//  shipped symmetrical fan (-15, -7.5, 0, +7.5, +15 deg) around the one committed heading, from `_superBlast`.
//  R9's directional intent picks that heading, unchanged. Lock marks lose their tethers and per-lock pips.
//  Every link: B2-R4 + the approved aura + R7's visibility fix + R8's cancellation fix + Electric Ascension.
//
//   0  FLAGS
//   1  THE FROZEN AUDIO: B2RE pinned bit for bit, every audio module byte-identical to 803155a, R10 plays B2RE
//   2  GAMEPLAY PARITY: the R10 links = the R9 link tick for tick in seeded fights with F taps
//   3  ONE FAN: staged R9 vs R10 casts through the real input paths: five pellets at the fixed offsets on every
//      cast, tap or hold, through pivots, drags and the mouse; R9's intent and committed heading unchanged
//   4  BALLISTICS: pierce, straight flight, range, walls and Vader's catch on held R10 casts
//   5  INDICATORS: no hero-to-target tether and no per-lock pip under b2ud (R9 draws them); locks still acquired
//   6  CANCELLATION (real touch) on the R10 link
//   7  RESTARTS
//   8  SCOPE
//
// usage: node tests/smoke-b2r10.mjs [--only=0,3]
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
const BASE9 = join(R4, 'b2aura=1', 'b2pf=1', 'b2fc=1', 'b2a=B2RE');
const M = {
  R9: join(BASE9, 'b2tb=1', 'b2ti=1', 'b0=R10R9'),                          // historical R9 (directed pellets)
  R10: join(BASE9, 'b2tb=1', 'b2ti=1', 'b2ud=1', 'b0=R10'),                 // R10: R9's intent + the unified fan
  DIAG: join(BASE9, 'b2tb=1', 'b2ti=1', 'b2ud=1', 'b2pd=2', 'b0=R10DIAG'),  // R10 + the pellet lifecycle overlay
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

// the B2-R9 rig (docs/evidence/b2-r9/tools/ti.mjs, same code): lanes, the analog stick, keys, the mouse, one cast, its measure
const LIB3 = () => {
  const gs = window.__gs, PL = () => gs.player, si = () => gs._b2.superInput;
  const W = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const deg = (a) => (a == null ? null : Math.round((W(a) * 180) / Math.PI));
  // lanes: a spot with clear lanes at a and a + off
  const cut = (x1, y1, x2, y2, r, pad) => { let t0 = 0, t1 = 1; const dx = x2 - x1, dy = y2 - y1; const pp = [-dx, dx, -dy, dy], qq = [x1 - (r.x - pad), (r.right + pad) - x1, y1 - (r.y - pad), (r.bottom + pad) - y1]; for (let i = 0; i < 4; i++) { if (pp[i] === 0) { if (qq[i] < 0) return false; } else { const t = qq[i] / pp[i]; if (pp[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } } } return true; };
  const clear = (x, y, a, d, pad = 40) => { const b = gs.roomSpec?.bounds ?? { w: 1600, h: 1600 }, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; return X > 120 && Y > 160 && X < b.w - 120 && Y < b.h - 120 && !(gs.losRects || []).some((r) => cut(x, y, X, Y, r, pad)); };
  window.__laneN = (lanes, spread = 20) => {   // lanes: [[offsetRad, dist], ...]; the hero moves to the first spot that has all of them
    const b = gs.roomSpec?.bounds ?? { w: 1600, h: 1600 }, R = gs.losRects || [];
    const ok = (x, y, a) => { for (const [off, d] of lanes) for (let s = -spread; s <= spread; s += 10) if (!clear(x, y, a + off + (s * Math.PI) / 180, d)) return false; return true; };
    for (let y = 250; y < b.h - 200; y += 50) for (let x = 250; x < b.w - 200; x += 50) {
      if (R.some((r) => x > r.x - 60 && x < r.right + 60 && y > r.y - 60 && y < r.bottom + 60)) continue;
      for (let k = 0; k < 24; k++) { const a = (k * Math.PI) / 12; if (ok(x, y, a)) { PL().x = x; PL().y = y; PL().body.reset(x, y); return a; } }
    }
    throw new Error('no lanes');
  };
  window.__spawn = (type, x, y, still = true) => { const e = gs.spawnEnemyAt(type, x, y); if (still) e.cfg = { ...e.cfg, speed: 0 }; return e; };
  // inputs
  const stick = (a, f = 1) => (a == null ? PL().setMoveInput({ x: 0, y: 0, force: 0 }) : PL().setMoveInput({ x: Math.cos(a), y: Math.sin(a), force: f }));
  const keys = (a) => (a == null ? window.__move(0, 0) : window.__move(Math.round(Math.cos(a) * 1.4), Math.round(Math.sin(a) * 1.4)));
  const cam = () => gs.cameras.main;
  const toScreen = (wx, wy) => { const c = cam(), o = c.getWorldPoint(0, 0), ex = c.getWorldPoint(1, 0), ey = c.getWorldPoint(0, 1); const ax = ex.x - o.x, ay = ex.y - o.y, bx = ey.x - o.x, by = ey.y - o.y, det = ax * by - ay * bx, dx = wx - o.x, dy = wy - o.y; return { x: (dx * by - dy * bx) / det, y: (ax * dy - ay * dx) / det }; };
  const mouseAt = (a) => { const ptr = gs.input.activePointer, w = { x: PL().x + Math.cos(a) * 260, y: PL().y + Math.sin(a) * 260 }, s = toScreen(w.x, w.y); ptr.x = s.x; ptr.y = s.y; };
  const apply = (c) => {
    if (!c) return;
    if ('stick' in c) { if (Array.isArray(c.stick)) stick(c.stick[0], c.stick[1]); else stick(c.stick); }
    if ('keys' in c) keys(c.keys);
    if (c.drag !== undefined) { if (c.drag === null) { const b = gs.scene.get('HUD').superButton; b.handleMove({ id: 7, x: b.x, y: b.y }); } else window.__touchDrag(c.drag); }
    if (c.mouse != null) mouseAt(c.mouse);
    if (c.kill && window.__victim?.active) { window.__killed = window.__victim; gs._destroyEnemyFully(window.__victim); }
  };
  // one cast. ctl(i) -> control for tick i (i < 0: before the press; 0..ticks-1: held; >= ticks: after the release, the wind-up)
  window.__cast = ({ src = 'touch', ticks = 24, pre = 0, post = 0, ctl = () => null, tap = false, snapAt = -1 }) => {
    window.__mid = null; window.__killed = null;
    for (let k = -pre; k < 0; k++) { apply(ctl(k)); window.__adv(1); }
    window.__charge();
    if (src === 'touch') window.__touchDown(); else { if (src === 'mouse') { const ptr = gs.input.activePointer; const s = toScreen(PL().x, PL().y + 1); ptr.x = s.x; ptr.y = s.y; } window.__keyF(true); }
    const n = tap ? 4 : ticks;
    for (let i = 0; i < n; i++) { if (i === snapAt) window.__mid = { locks: si().state.locks.length, intent: si().intentView?.()?.intent ?? null }; apply(ctl(i)); window.__adv(1); }
    const s = si(); window.__pre = { cone: s.state.heading, iv: s.intentView?.() || null, lv: (s.lockView?.() || []).map((q) => ({ id: q.e.__pdId ?? null, act: q.actionable })), locks: s.state.locks.length };
    if (src === 'touch') window.__touchUp(); else window.__keyF(false);
    for (let j = 0; j < post; j++) { apply(ctl(n + j)); window.__adv(1); }
    stick(null); keys(null);
  };
  window.__measure = (run, A) => {
    const alive = () => gs.enemies.getChildren().filter((e) => e.active && e.alive);
    const before = new Map(alive().map((e) => [e, e.hp]));
    run();
    window.__follow(220);
    const id = window.__lastCast(); const rep = window.__castReport(id);
    const ex = window.__pd().export(); const c = ex.casts.find((q) => q.id === id); const ps = ex.pellets.filter((r) => r.cast === id);
    let dmg = 0, kills = 0; for (const [e, hp] of before) { const after = e.active && e.alive ? Math.max(0, e.hp) : 0; dmg += Math.max(0, hp - after); if (!(e.active && e.alive)) kills++; }
    const hitIds = new Set(ps.flatMap((r) => r.contacts.map((q) => q.enemy)));
    const lockIds = c.locks.map((L) => L.id), act = c.actionable ?? lockIds;
    const pre = window.__pre || {}, s = si(), comm = s.intentView?.()?.committed || null;
    const R = (a) => (a == null ? null : deg(a - A));
    return {
      input: rep.input,
      intent: comm ? comm.intent : null, trans: comm ? comm.trans.map((t) => `${t.to}@${t.t}ms(${R((t.deg * Math.PI) / 180)})`).join(' ') : null,
      h0: comm ? R(comm.h0) : null, coneAtRelease: R(pre.cone), committed: R(c.angle), launchFan: rep.fanDeg != null ? R((rep.fanDeg * Math.PI) / 180) : null,
      bearings: rep.anglesDeg.map((d) => R((d * Math.PI) / 180)),
      offsets: ps.map((r) => { const a = (r.angDeg * Math.PI) / 180; return Math.round((Math.atan2(Math.sin(a - c.angle), Math.cos(a - c.angle)) * 1800) / Math.PI) / 10; }),
      locks: lockIds.length, actionable: act.length, remembered: (c.remembered ?? []).length,
      maxDevDeg: rep.maxDevFromCentreDeg, directed: rep.directed, fan: rep.spawned - rep.directed, spawned: rep.spawned,
      intendedHit: lockIds.filter((k) => hitIds.has(k)).length, actionableHit: act.filter((k) => hitIds.has(k)).length,
      effDamage: Math.round(dmg), kills, contacts: rep.contacts, merged: rep.merged.length,
      casts: s.stats.casts, commitsBy: s.stats.commitsBy || null, pivotsNoTarget: s.stats.pivotsNoTarget ?? null, reanchors: s.stats.reanchors ?? null, mid: window.__mid, killed: !!window.__killed,
    };
  };
};
const D = (d) => `(${d} * Math.PI / 180)`;
const G = (n, off, d0, step = 60) => `for (let k = 0; k < ${n}; k++) { const p = __at(A + ${D(off)}, ${d0} + k * ${step}); __spawn('grunt', p.x, p.y); }`;
const PIVOT = (off) => `const A = __laneN([[0, 300], [${D(off)}, 520]]); { const n = __at(A, 170); __spawn('grunt', n.x, n.y); } ${G(3, off, 260)} return { a: A };`;
const CROWD = `const A = __laneN([[0, 600]], 30); const c = __at(A, 300); const T = ['grunt', 'shielded', 'grunt', 'shooter']; let n = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const u = (i - 1.5) * 50, v = (j - 1) * 50; __spawn(T[n++ % 4], c.x + Math.cos(A) * u - Math.sin(A) * v, c.y + Math.sin(A) * u + Math.cos(A) * v); } return { a: A };`;
// [id, name, setup, cast spec (page-side source, A in scope)]
const S = [
  ['T1', 'quick tap at the nearest (aligned line of 5)', `const A = __laneN([[0, 600]], 25); for (const d of [140, 200, 260, 320, 380]) { const p = __at(A, d); __spawn('grunt', p.x, p.y); } return { a: A };`, `{ tap: true }`],
  ['T2', 'stationary hold, no adjustment (forward crowd of 12)', CROWD, `{ ticks: 24 }`],
  ['T3a', 'hold + incidental stick drift (force 0.3, wandering ±90)', CROWD, `{ ticks: 40, ctl: (i) => ({ stick: [A + Math.sin(i / 5) * ${D(90)}, 0.3] }) }`],
  ['T3b', 'hold + short side taps on the keys (6 ticks = 100 ms, then 10 neutral)', CROWD, `{ ticks: 48, ctl: (i) => ({ keys: (i % 16) < 6 ? A + ((i % 32) < 16 ? 1 : -1) * ${D(90)} : null }) }`],
  ['T4a', 'strafing at +90 from before the press, through the hold (crowd ahead)', CROWD, `{ pre: 40, ticks: 30, ctl: (i) => ({ stick: [A + ${D(90)}, 1] }) }`],
  ['T4b', 'strafing at +90 from before the press, a 2nd group along the strafe', `const A = __laneN([[0, 450], [${D(90)}, 450]], 15); ${G(5, 0, 200, 50)} ${G(3, 90, 260)} return { a: A };`, `{ pre: 40, ticks: 30, ctl: (i) => ({ stick: [A + ${D(90)}, 1] }) }`],
  ['T5a', 'deliberate 45 deg stick pivot (1 ahead, 3 at +45)', PIVOT(45), `{ ticks: 30, ctl: (i) => ({ stick: [A + ${D(45)}, 1] }) }`],
  ['T5b', 'deliberate 90 deg stick pivot (1 ahead, 3 at +90)', PIVOT(90), `{ ticks: 30, ctl: (i) => ({ stick: [A + ${D(90)}, 1] }) }`],
  ['T5c', 'deliberate 180 deg stick pivot (1 ahead, 3 behind)', PIVOT(180), `{ ticks: 36, ctl: (i) => ({ stick: [A + ${D(180)}, 1] }) }`],
  ['T5d', 'deliberate 90 deg pivot on the KEYS (F held + WASD)', PIVOT(90), `{ src: 'key', ticks: 30, ctl: (i) => ({ keys: A + ${D(90)} }) }`],
  ['T5e', 'deliberate 180 deg pivot on the KEYS (F held + WASD)', PIVOT(180), `{ src: 'key', ticks: 36, ctl: (i) => ({ keys: A + ${D(180)} }) }`],
  ['T6', 'pivot to +90, then the stick back to neutral before the release', PIVOT(90), `{ ticks: 44, ctl: (i) => ({ stick: i < 24 ? [A + ${D(90)}, 1] : null }) }`],
  ['T7a', 'explicit drag to +90 while the stick retreats to -90', PIVOT(90), `{ ticks: 30, ctl: (i) => ({ drag: i >= 2 ? A + ${D(90)} : undefined, stick: [A - ${D(90)}, 1] }) }`],
  ['T7b', 'drag to +90, the drag back to centre, then the stick at -90', PIVOT(90), `{ ticks: 40, ctl: (i) => (i < 14 ? { drag: i >= 2 ? A + ${D(90)} : undefined } : { drag: i === 14 ? null : undefined, stick: [A - ${D(90)}, 1] }) }`],
  ['T8', 'mouse aim at +90 while walking (WASD) to -90', PIVOT(90), `{ src: 'mouse', ticks: 30, ctl: (i) => ({ mouse: i >= 2 ? A + ${D(90)} : null, keys: A - ${D(90)} }) }`],
  ['T9', 'five slots filled ahead (a tight cluster), then a 90 deg pivot to 3 more', `const A = __laneN([[0, 400], [${D(90)}, 520]], 25); [-8, -4, 0, 4, 8].forEach((s, k) => { const p = __at(A + s * Math.PI / 180, 200 + k * 30); __spawn('grunt', p.x, p.y); }); ${G(3, 90, 260)} return { a: A };`, `{ ticks: 64, snapAt: 30, ctl: (i) => ({ stick: i >= 30 ? [A + ${D(90)}, 1] : null }) }`],
  ['T17a', 'analog pivot 15 deg off a group at +90 (stick at +75), a long hold while walking', PIVOT(90), `{ ticks: 54, ctl: (i) => ({ stick: [A + ${D(75)}, 1] }) }`],
  ['T17b', 'analog pivot 20 deg off a group behind (stick at 160), a long hold while walking', PIVOT(180), `{ ticks: 54, ctl: (i) => ({ stick: [A + ${D(160)}, 1] }) }`],
  ['T18', 'pivot into a crowd of 12 at +90 (1 grunt ahead, nearest)', `const A = __laneN([[0, 300], [${D(90)}, 520]], 25); { const n = __at(A, 170); __spawn('grunt', n.x, n.y); } const c = __at(A + ${D(90)}, 320); const T = ['grunt', 'shielded', 'grunt', 'shooter']; let n = 0; const B = A + ${D(90)}; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const u = (i - 1.5) * 50, v = (j - 1) * 50; __spawn(T[n++ % 4], c.x + Math.cos(B) * u - Math.sin(B) * v, c.y + Math.sin(B) * u + Math.cos(B) * v); } return { a: A };`, `{ ticks: 34, ctl: (i) => ({ stick: [A + ${D(90)}, 1] }) }`],
  ['T19', 'pivot to 3 grunts at +90 (-8, 0, +8 deg), the centre one killed before the release', `const A = __laneN([[0, 300], [${D(90)}, 400]]); { const n = __at(A, 170); __spawn('grunt', n.x, n.y); } [-8, 0, 8].forEach((s) => { const p = __at(A + ${D(90)} + s * Math.PI / 180, 300); const e = __spawn('grunt', p.x, p.y); if (s === 0) window.__victim = e; }); return { a: A };`, `{ ticks: 44, ctl: (i) => ({ stick: i < 30 ? [A + ${D(90)}, 1] : null, kill: i === 34 }) }`],
  ['T10a', 'moving targets (8 grunts at full speed), hold no input', `const A = __laneN([[0, 600]], 30); for (let i = 0; i < 8; i++) { const p = __at(A + (i - 3.5) * 0.12, 330 + (i % 2) * 60); __spawn('grunt', p.x, p.y, false); } return { a: A };`, `{ ticks: 20 }`],
  ['T10b', 'moving group at +90, stick pivot, wind-up while they move', `const A = __laneN([[0, 300], [${D(90)}, 520]]); { const n = __at(A, 170); __spawn('grunt', n.x, n.y); } for (let k = 0; k < 3; k++) { const p = __at(A + ${D(90)}, 280 + k * 60); __spawn('grunt', p.x, p.y, false); } return { a: A };`, `{ ticks: 30, ctl: (i) => ({ stick: [A + ${D(90)}, 1] }) }`],
  ['T11a', 'close ring of 6 at 80 px, hold no input', `const A = __laneN([[0, 300]], 20); for (let k = 0; k < 6; k++) { const p = __at(A + k * Math.PI / 3, 80); __spawn('grunt', p.x, p.y); } return { a: A };`, `{ ticks: 24 }`],
  ['T11b', 'close ring of 6, analog stick turning a full circle', `const A = __laneN([[0, 300]], 20); for (let k = 0; k < 6; k++) { const p = __at(A + k * Math.PI / 3, 80); __spawn('grunt', p.x, p.y); } return { a: A };`, `{ ticks: 60, ctl: (i) => ({ stick: [A + (i / 59) * ${D(330)}, 1] }) }`],
  ['T12', 'retreat: hold, then the stick straight away from the crowd (nothing behind)', CROWD, `{ ticks: 40, ctl: (i) => ({ stick: i >= 4 ? [A + ${D(180)}, 1] : null }) }`],
  ['T13', 'weave: hold, strafing +90 / -90 every 14 ticks (233 ms), nothing at the sides', CROWD, `{ ticks: 56, ctl: (i) => ({ stick: [A + ((i % 28) < 14 ? 1 : -1) * ${D(90)}, 1] }) }`],
  ['T14', 'release, then the stick at 180 through the wind-up (forward crowd)', CROWD, `{ ticks: 24, post: 30, ctl: (i) => ({ stick: i >= 24 ? [A + ${D(180)}, 1] : null }) }`],
  ['T15', 'wide group ±40 at 300 px, analog sweep -40..+40', `const A = __laneN([[0, 500]], 45); [-40, -20, 0, 20, 40].forEach((s) => { const p = __at(A + s * Math.PI / 180, 300); __spawn('grunt', p.x, p.y); }); return { a: A };`, `{ ticks: 48, ctl: (i) => ({ stick: [A + ${D(-40)} + (i / 47) * ${D(80)}, 1] }) }`],
  ['T16', 'R7 row 8: a lock on the left (170 px), then the stick ahead to 3 grunts', `const A = __laneN([[0, 520], [${D(-90)}, 260]]); { const p = __at(A - Math.PI / 2, 170); __spawn('grunt', p.x, p.y); } ${G(3, 0, 260)} return { a: A };`, `{ ticks: 30, ctl: (i) => ({ stick: [A, 1] }) }`],
];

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

const pivDeg = (r) => { const m = /pivot@\d+ms\((-?\d+)\)/.exec(r.trans || ''); return m ? +m[1] : null; };
const deg2 = (x) => Math.abs(((x + 540) % 360) - 180);   // |angle| in degrees, wrapped
const near = (a, b, tol) => a != null && b != null && deg2(a - b) <= tol;
// one staged scenario (S above) on one link, in a fresh page; the R9 rig's measure
async function runS(flags, id, { knob = null } = {}) {
  const [, , setup, spec] = S.find((s) => s[0] === id);
  const p = await bootLib(join(flags, 'b2pd=1'), { q: Q_MIXED }); await p.evaluate(LIB3);
  const r = await p.evaluate(({ setup, spec, knob }) => {
    const gs = window.__gs; window.__stage(800, 900); gs.arenaActive = false; gs._spawnQueue = [];
    if (knob) Object.assign(gs._b2.superInput.config, knob);
    const info = new Function('P', 'gs', setup)(gs.player, gs); window.__adv(2);
    const A = info.a, sp = new Function('A', `return (${spec});`)(A);
    return window.__measure(() => window.__cast(sp), A);
  }, { setup, spec, knob });
  await p.close(); return r;
}

// ── 0. FLAGS ──────────────────────────────────────────────────────────────
const FAN = [-15, -7.5, 0, 7.5, 15];
const fanOk = (o) => Array.isArray(o) && o.length === 5 && o.every((v, i) => Math.abs(v - FAN[i]) <= 0.11);   // angDeg is recorded to 0.1 deg
if (on(0)) {
  console.log('\n== 0. flags');
  const cases = [
    ['historical R9 (directed pellets)', M.R9, { ud: false, tb: true, ti: true, pd: 0 }],
    ['R10 (R9 intent + the unified fan)', M.R10, { ud: true, tb: true, ti: true, pd: 0 }],
    ['diagnostic (R10 + the lifecycle overlay)', M.DIAG, { ud: true, tb: true, ti: true, pd: 2 }],
    ['b2ud=1 over the plain closure base (no b2tb / b2ti)', join(BASE9, 'b2ud=1'), { ud: true, tb: false, ti: false, pd: 0 }],
    ['b2ud=1 without b2c=1 does nothing', join(VIS, 'b2=B', 'b2r=4', 'b2iso=1', 'b2a=B2RE', 'b2fc=1', 'b2tb=1', 'b2ti=1', 'b2ud=1'), { ud: false, tb: false, ti: false, pd: 0 }],
    ['b2ud=2 is ignored', join(M.R9, 'b2ud=2'), { ud: false, tb: true, ti: true, pd: 0 }],
  ];
  for (const [label, fl, w] of cases) {
    const p = await boot(fl);
    const r = await p.evaluate(() => { const gs = window.__gs, b = gs._b2, d = window.__dbg, si = b?.superInput; return { ud: d.isB2Unified(), tb: d.isB2TargetBound(), ti: d.isB2Intent(), kind: b?.voice?.kind ?? null, pd: d.getB2PelletDiag(), stat: si ? !!si.stats.unifiedFan : null }; });
    await p.close();
    check(`${label}: unified fan ${w.ud ? 'on' : 'off'}, bounded ${w.tb ? 'on' : 'off'}, intent ${w.ti ? 'on' : 'off'}, Super sound B2RE, diagnostic ${w.pd}`, r.ud === w.ud && r.tb === w.tb && r.ti === w.ti && r.kind === 'B2RE' && r.pd === w.pd && (r.stat === null ? !w.ud : r.stat === w.ud), JSON.stringify(r));
  }
}

// ── 1. THE FROZEN AUDIO ───────────────────────────────────────────────────
if (on(1)) {
  console.log('\n== 1. the HUMAN-approved Electric Ascension audio, frozen');
  const PIN8 = { 44100: { pre: '038f81affdfd3d4e', L: '1be54e648ba837d4', R: 'e655e7c4f2bcc1ff', imp: '4266380e6cf5c4c9,efc8404e40119a57,d590553e169a5bc5', st_asc: '84f8d325df45fb22,84f8d325df45fb22', st_ascRoom: '1aeddf6ef537a06f,d5e7af9ccc494644' },
    48000: { pre: '8f36b79fe182f2d4', L: 'fb2cb8a6a9e53d26', R: 'b12f378ea701c8ea', imp: '89def0580c49fe25,8b7fe109bac7d88d,328f9c26966a872c', st_asc: '7358afd7e14f7a5e,7358afd7e14f7a5e', st_ascRoom: 'a84f69951e076f5b,94bab0ebe65ac757' } };
  for (const sr of [44100, 48000]) {
    const e = thm.renderThunder(sr, { stems: true, variant: 'RE' });
    const g = { pre: hash(e.pre), L: hash(e.L), R: hash(e.R), imp: e.impacts.map(hash).join(','), st_asc: e.stems.asc.map(hash).join(','), st_ascRoom: e.stems.ascRoom.map(hash).join(',') };
    const bad = Object.keys(PIN8[sr]).filter((k) => PIN8[sr][k] !== g[k]);
    check(`B2RE at ${sr / 1000} kHz is the approved render bit for bit (wind-up rush, event L / R, three impacts, the ascension stems)`, bad.length === 0, bad.length ? `differs: ${bad.join(', ')}` : 'all 6 identical');
  }
  const cp = await import('child_process');
  const audio = ['src/systems/b2Thunder.js', 'src/systems/b2ThunderWorker.js', 'src/systems/b2Audio.js', 'src/systems/b2Voice.js', 'src/systems/b2Feel.js', 'src/systems/b2Flagship.js', 'src/systems/FX.js'];
  const moved = audio.filter((f) => cp.execSync(`git diff --name-only 803155a -- ${f}`, { cwd: ROOT }).toString().trim());
  check('every audio module is byte-identical to 803155a, the build the HUMAN approved (the Super kit, its worker, the kit factory, the rifle voice, the rifle presentation, the routing, SFX)', moved.length === 0, JSON.stringify(moved));
  for (const k of ['R10', 'DIAG']) {
    const p = await boot(M[k], { audio: true }); await waitRender(p);
    const v = await p.evaluate(() => { const s = window.__gs._b2.voice; return { kind: s.kind, mode: s.stats.super.render.mode, design: s.stats.super.design }; });
    await p.close();
    check(`the ${k} link plays the approved kit: B2RE, rendered by the worker`, v.kind === 'B2RE' && v.mode === 'worker', JSON.stringify(v));
  }
}

// ── 2. GAMEPLAY PARITY ────────────────────────────────────────────────────
if (on(2)) {
  console.log('\n== 2. gameplay parity: the R10 links = the R9 link tick for tick (F taps, movement, Broken Wings)');
  const o = { supers: [300, 700, 1100, 1400], melee: [500, 525, 550] };
  for (const [label, q, god] of [['MIXED s6', Q_MIXED, true], ['SWARM TIDE', Q_SWARM, true], ['MIXED s6, god mode off', Q_MIXED, false]]) {
    const base = await runFight(M.R9, q, { ...o, god });
    for (const k of ['R10', 'DIAG']) {
      const r = await runFight(M[k], q, { ...o, god }); const d = firstDiff(base.hashes, r.hashes);
      // How many of the four taps find a full meter depends on the seeded fight once he can be hurt. Until 2026-12-31 every canvas text
      // of the old HUD drew one of its random numbers (Phaser's object ids); without them the same seed is another fight, with three.
      check(`${k}, ${label}, 1500 ticks, Supers on taps and a Broken Wings chain: = the R9 link tick for tick`, d < 0 && r.supers === base.supers && r.supers >= (god ? 4 : 3) && r.shots > 100, d < 0 ? `${r.shots} rounds, ${r.supers} Supers, ${r.kills} kills, ${r.draws} draws` : `first divergent tick ${d}`);
    }
  }
}

// ── 3. ONE FAN ────────────────────────────────────────────────────────────
if (on(3)) {
  console.log('\n== 3. one fan: R9 vs R10, staged, killable, the real input paths');
  const ids = [
    ['T1', 'a quick tap (aligned line)'], ['T2', 'a stationary hold (crowd of 12)'], ['T3a', 'a hold with incidental stick drift'],
    ['T4a', 'a hold strafing from before the press'], ['T5b', 'a deliberate 90 deg stick pivot'], ['T5c', 'a deliberate 180 deg stick pivot'],
    ['T5d', 'a deliberate 90 deg key pivot'], ['T5e', 'a deliberate 180 deg key pivot'], ['T6', 'a pivot, then neutral'],
    ['T7a', 'an explicit drag while retreating'], ['T7b', 'a drag, back to centre, then the stick the other way'], ['T8', 'deliberate mouse aim while walking away'],
    ['T9', 'all five lock slots full, then a 90 deg pivot'], ['T14', 'the stick swung through the wind-up'], ['T18', 'a pivot into a crowd'], ['T19', 'a pivot whose anchor dies'],
  ];
  const all = [];
  for (const [id, lab] of ids) {
    const r9 = await runS(M.R9, id), r10 = await runS(M.R10, id);
    all.push({ id, r9, r10 });
    const sameAim = r10.intent === r9.intent && r10.committed === r9.committed && r10.trans === r9.trans && r10.locks === r9.locks;
    check(`${id} ${lab}: R10 fires five pellets at exactly -15 / -7.5 / 0 / +7.5 / +15 deg from the committed heading, no pellet directed; R9's intent picks the same heading (${r10.intent ?? 'tap'}, ${r10.committed} deg) — R9 offsets [${r9.offsets}] with ${r9.directed} directed; damage R9 ${r9.effDamage} / R10 ${r10.effDamage}`, r10.spawned === 5 && fanOk(r10.offsets) && r10.directed === 0 && sameAim, `R10 [${r10.offsets}], locks ${r10.locks}, trans ${r10.trans}`);
  }
  const t1 = all.find((x) => x.id === 'T1').r10, t2 = all.find((x) => x.id === 'T2').r10;
  check('a tap and a held cast produce the same fan geometry', JSON.stringify(t1.offsets) === JSON.stringify(t2.offsets) && fanOk(t1.offsets), `tap [${t1.offsets}], hold [${t2.offsets}]`);
  const locked = all.filter((x) => x.r10.locks > 0);
  check(`acquired targets never move a pellet: ${locked.length} R10 holds with locks (up to ${Math.max(...locked.map((x) => x.r10.locks))}), every one the fixed fan; the same holds on R9 directed ${locked.reduce((n, x) => n + x.r9.directed, 0)} pellets`, locked.length >= 10 && locked.every((x) => fanOk(x.r10.offsets) && x.r10.directed === 0), '');
  const d9 = all.reduce((n, x) => n + x.r9.effDamage, 0), d10 = all.reduce((n, x) => n + x.r10.effDamage, 0);
  console.log(`  (reported) damage over these ${all.length} casts: R9 ${d9}, R10 ${d10}; kills R9 ${all.reduce((n, x) => n + x.r9.kills, 0)}, R10 ${all.reduce((n, x) => n + x.r10.kills, 0)}`);
}

// ── 4. BALLISTICS ─────────────────────────────────────────────────────────
if (on(4)) {
  console.log('\n== 4. ballistics on held R10 casts: pierce, straight flight, range, walls, Vader');
  const one = async (setup, after = null) => {
    const p = await bootLib(join(M.R10, 'b2pd=1'));
    const r = await p.evaluate(({ setup, after }) => {
      const gs = window.__gs, P = gs.player; window.__stage(); new Function('P', 'gs', setup)(P, gs); window.__adv(2);
      window.__holdKey(26); if (after) new Function('P', 'gs', after)(P, gs); window.__follow();
      const id = window.__lastCast(), ex = window.__pd().export(), c = ex.casts.find((q) => q.id === id), ps = ex.pellets.filter((q) => q.cast === id);
      const W = (a) => Math.atan2(Math.sin(a), Math.cos(a));
      const offs = ps.map((q) => Math.round((W((q.angDeg * Math.PI) / 180 - c.angle) * 1800) / Math.PI) / 10);
      const bend = ps.filter((q) => q.end && Math.hypot(q.end.x - q.from.x, q.end.y - q.from.y) > 60).map((q) => Math.abs(W(Math.atan2(q.end.y - q.from.y, q.end.x - q.from.x) - (q.angDeg * Math.PI) / 180)) * 180 / Math.PI);
      return { rep: window.__castReport(id), offs, most: Math.max(0, ...ps.map((q) => q.contacts.length)), locks: c.locks.length, maxBend: bend.length ? Math.max(...bend) : null, nBend: bend.length, held: gs._b2.superInput.stats.unified };
    }, { setup, after });
    await p.close(); return r;
  };
  const pi = await one('const a = __lane(700, 25); for (const d of [150, 210, 270, 330, 390]) { const q = __at(a, d); __dummy("grunt", q.x, q.y); } return {};');
  check(`pierce and straight flight: a held cast down a line of 5 (locked ${pi.locks}) — the fan is fixed, a pellet passes through several enemies (most contacts by one pellet ${pi.most}), and every pellet flies straight (worst bend ${pi.maxBend?.toFixed(2)} deg over ${pi.nBend})`, pi.held === 1 && pi.locks >= 1 && fanOk(pi.offs) && pi.most >= 2 && pi.maxBend != null && pi.maxBend < 1, JSON.stringify({ offs: pi.offs, contacts: pi.rep.contacts, ends: pi.rep.ends }));
  const rg = await one('const a = __lane(700, 25); const q = __at(a, 200); __dummy("grunt", q.x, q.y); return {};');
  check('range: a held cast (one lock) in an open lane: all five pellets go through and end by `range` after 620 px, the fan fixed', rg.locks >= 1 && fanOk(rg.offs) && rg.rep.ends.range === 5 && rg.rep.traveled.every((t) => t >= 620 && t < 660), JSON.stringify({ ends: rg.rep.ends, traveled: rg.rep.traveled, offs: rg.offs }));
  const wl = await one('const w = __wallLane(180, 320); const q = __at(w.a, w.d - 40); __dummy("grunt", q.x, q.y); return {};');
  check('wall: a held cast at an enemy in front of cover: pellets end by `wall`, the fan fixed', wl.locks >= 1 && fanOk(wl.offs) && (wl.rep.ends.wall || 0) >= 3 && !wl.rep.unexplained.length, JSON.stringify({ ends: wl.rep.ends, offs: wl.offs }));
  const vd = await one('const a = __lane(700, 25); const q = __at(a, 260); gs.spawnBoss(q.x, q.y); window.__adv(2); gs.boss.cfg = { ...(gs.boss.cfg || {}), speed: 0 }; gs.boss.hp = gs.boss.hpMax = 1e9; gs.boss._reflectUntil = gs.time.now + 5000; return {};');
  check('Vader with the saber up, locked by a hold: every pellet ends by `vader-absorb`, the fan fixed', vd.locks >= 1 && fanOk(vd.offs) && vd.rep.ends['vader-absorb'] === 5, JSON.stringify({ ends: vd.rep.ends, offs: vd.offs, locks: vd.locks }));
}

// ── 5. INDICATORS ─────────────────────────────────────────────────────────
if (on(5)) {
  console.log('\n== 5. indicators: targets marked, not assigned');
  const look = async (flags) => {
    const p = await bootLib(join(flags, 'b2pd=1'), { q: Q_MIXED }); await p.evaluate(LIB3);
    const r = await p.evaluate((CROWD) => {
      const gs = window.__gs; window.__stage(800, 900); gs.arenaActive = false; gs._spawnQueue = [];
      new Function('P', 'gs', CROWD)(gs.player, gs); window.__adv(2);
      const g = gs.children.list.find((o) => o.type === 'Graphics' && o.depth === 8800), P = gs.player;
      const lines = [], rects = []; const lb = g.lineBetween, fr = g.fillRect;
      g.lineBetween = function (x1, y1, x2, y2) { lines.push([x1, y1, x2, y2, window.__t]); return lb.apply(this, arguments); };
      g.fillRect = function (x, y, w, h) { rects.push([w, h]); return fr.apply(this, arguments); };
      const voice = gs._b2.voice; let lockSounds = 0; const lt = voice.lockTick; voice.lockTick = function () { lockSounds++; return lt.apply(this, arguments); };
      const foes = () => gs.enemies.getChildren().filter((e) => e.active);
      const tether = (L) => foes().some((e) => Math.hypot(L[2] - e.x, L[3] - e.y) < 0.6);
      window.__charge(); window.__touchDown();
      let maxLocks = 0, tethers = 0, n0 = 0;
      for (let i = 0; i < 30; i++) { window.__adv(1); maxLocks = Math.max(maxLocks, gs._b2.superInput.state.locks.length); }
      tethers = lines.filter(tether).length; n0 = lines.length; const pips = rects.filter((q) => q[0] === 4 && q[1] === 4).length;
      window.__touchUp(); for (let i = 0; i < 12; i++) window.__adv(1);
      const relTethers = lines.slice(n0).filter(tether).length;
      window.__follow(200);
      const id = window.__lastCast(), ex = window.__pd().export(), c = ex.casts.find((q) => q.id === id);
      return { maxLocks, tethers, pips, relTethers, lockSounds, coneLines: n0 - tethers, impacts: gs._b2.superInput.stats.impacts, casts: gs._b2.superInput.stats.casts, angle: c?.angle };
    }, CROWD);
    await p.close(); return r;
  };
  const a = await look(M.R9), b = await look(M.R10);
  check(`R9 draws a tether from the hero to each held lock (${a.tethers} tether draws), per-lock pips (${a.pips}) and tethers on the release (${a.relTethers}); R10 draws none of them`, a.tethers > 0 && a.pips > 0 && a.relTethers > 0 && b.tethers === 0 && b.pips === 0 && b.relTethers === 0, JSON.stringify({ R9: a, R10: b }));
  check(`R10 still acquires and marks targets exactly as R9 does: the same locks (${b.maxLocks}), the same lock sounds (${b.lockSounds}), the cone drawn (${b.coneLines} cone lines; R9 ${a.coneLines}), one cast`, b.maxLocks === a.maxLocks && b.maxLocks > 0 && b.lockSounds === a.lockSounds && b.lockSounds > 0 && b.coneLines === a.coneLines && b.casts === 1 && a.casts === 1, '');
}

// ── 6. CANCELLATION ───────────────────────────────────────────────────────
if (on(6)) {
  console.log('\n== 6. cancellation on the R10 link: real touch events through the HUD Super button');
  const T = await bootTouch(M.R10);
  for (const [name, c] of Object.entries(TC)) {
    const s0 = await T.snap(); await c.run(T); const f0 = await T.snap();
    const f = { casts: f0.fire - s0.fire, blasts: f0.blast - s0.blast, deny: f0.deny - s0.deny, wind: f0.wind - s0.wind, charge: f0.charge, phase: f0.phase, aiming: f0.aiming, dead: f0.dead, held: f0.held, locks: f0.locks };
    const cancelled = c.want[1] === 0, clean = f.phase === 'idle' && !f.aiming && !f.dead && !f.held && f.locks === 0;
    check(`${name}: ${cancelled ? 'zero casts, zero blasts, the meter kept, no Super sound, nothing left targeting' : 'a legitimate gesture casts once'}`, f.casts === c.want[1] && f.blasts === c.want[1] && (cancelled ? f.charge === 4 && f.wind === 0 && f.deny === 0 : f.charge === 0) && clean, JSON.stringify(f));
  }
  await T.ctx.close();
  const flow = async (run) => { const T2 = await bootTouch(M.R10); const a0 = await T2.snap(); const extra = await run(T2); const a1 = await T2.snap(); await T2.ctx.close(); return { casts: a1.fire - a0.fire, phase: a1.phase, aiming: a1.aiming, extra }; };
  const pr = await flow(async (X) => { const bb = await X.prep(); await X.touch('touchStart', [at(bb)]); await X.adv(14); await X.ev(() => window.game.scene.getScene('HUD')._openPause()); await X.adv(3); await X.touch('touchEnd', []); await X.adv(3); await X.ev(() => window.game.scene.getScene('Pause')._resume()); await X.adv(20); await X.ev(() => { const s = window.game.scene.getScene('Game'); s.player.superCharge = 4; s.events.emit('player-super-changed'); }); await X.touch('touchStart', [at(bb)]); await X.adv(4); await X.touch('touchEnd', []); await X.adv(30); return null; });
  check('pause during a hold, the finger lifts while paused, resume, then a new tap: the paused hold never casts, the new tap casts once', pr.casts === 1, JSON.stringify(pr));
  const dz = await flow(async (X) => { const bb = await X.prep(); await X.touch('touchStart', [at(bb)]); await X.adv(14); await X.ev(() => { window.__dbg.setGodMode(false); const P = window.game.scene.getScene('Game').player; P.hp = 0; P.die(); }); await X.adv(3); await X.touch('touchEnd', []); await X.adv(40); return null; });
  check('the hero dies during a hold, then the finger lifts: no cast, nothing left targeting', dz.casts === 0 && dz.phase === 'idle' && !dz.aiming, JSON.stringify(dz));
}

// ── 7. RESTARTS ───────────────────────────────────────────────────────────
if (on(7)) {
  console.log('\n== 7. restarts');
  const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 } });
  const p = await boot(M.DIAG, { ctx });
  const r = await p.evaluate(() => {
    const out = [];
    for (let k = 0; k < 3; k++) {
      const gs = window.__gs; if (k > 0) { gs.scene.restart({ mode: 'endless', seed: 4242 }); for (let i = 0; i < 300 && !gs._b2; i++) window.__adv(1); window.__adv(30); }
      const si = gs._b2.superInput; out.push({ ud: !!si.stats.unifiedFan, unified: si.stats.unified, ti: !!si.stats.intent, idle: si.state.phase === 'idle', post: gs.events.listenerCount('postupdate') });
    }
    return out;
  });
  await ctx.close();
  check('restart twice (the diagnostic link): one install each run, the unified fan and intent on, counters fresh, the same listener counts', r.every((x) => x.ud && x.ti && x.idle && x.unified === 0) && r[0].post === r[1].post && r[1].post === r[2].post, JSON.stringify(r));
}

// ── 8. SCOPE ──────────────────────────────────────────────────────────────
if (on(8)) {
  console.log('\n== 8. scope');
  const s = b0Scope(ROOT);
  check('the B0 / B1 / B2 scope guard (GameScene and every frozen file untouched)', s.ok, s.detail);
  const cp = await import('child_process');
  // SCOPE LEDGER (tests/scope-ledger.mjs): this phase's claim is measured over its own range, closed at SCOPE_END (the
  // HUMAN-approved B2-R10 build feaca08). Every src line after it, untracked files included, is the open phase, pinned
  // line by line and checked by b0Scope in this same section.
  const files = cp.execSync(`git diff --name-only d3925da ${SCOPE_END} -- src`, { cwd: ROOT }).toString().trim().split('\n').filter(Boolean);
  const untracked = [];
  check('R10 touches only the Super input: src changes since d3925da (B2-R9 final) are b2Super.js and debug.js (the flag)', [...files, ...untracked].every((f) => ['src/systems/b2Super.js', 'src/systems/debug.js'].includes(f)), JSON.stringify([...new Set([...files, ...untracked])]));
  const frozen = ['src/systems/b2PelletDepth.js', 'src/systems/b2Pellets.js', 'src/systems/b2Reactor.js', 'src/systems/b2Thunder.js', 'src/systems/b2Audio.js', 'src/systems/b2Voice.js', 'src/systems/SuperButton.js', 'src/systems/Joystick.js', 'src/systems/HUD.js', 'src/systems/CameraDirector.js', 'src/systems/FX.js', 'src/entities/Player.js', 'src/entities/Bullet.js', 'src/entities/Enemy.js', 'src/scenes/GameScene.js', 'src/config.js'];
  const changed = frozen.filter((f) => cp.execSync(`git diff --name-only d3925da ${SCOPE_END} -- ${f}`, { cwd: ROOT }).toString().trim());
  check('byte-identical to d3925da: the R7 visibility fix, the pellet diagnostic, the shield and Super art, the Super audio and voice, the Super button, the joystick, the HUD, the camera, FX, Player, Bullet, Enemy, GameScene (and its _superBlast) and config', changed.length === 0, JSON.stringify(changed));
  const d = cp.execSync(`git diff -U0 d3925da ${SCOPE_END} -- src/systems/b2Super.js`, { cwd: ROOT }).toString().split('\n').filter((l) => l.startsWith('-') && !l.startsWith('---') && l.slice(1).trim() && !l.slice(1).trim().startsWith('//'));
  const okRemoved = d.every((l) => /import \{ isB2CancelFix, isB2TargetBound, isB2Intent \} from|if \(!p \|\| !plan \|\| locks\.length === 0\) return coolFlash|g\.lineStyle\(2, VIOLET, 0\.45\); g\.lineBetween\(p\.x, p\.y, e\.x, e\.y\);|for \(let i = 0; i <= k; i\+\+\)|if \(p\?\.alive\) \{ g\.lineStyle\(2\.5, VIOLET/.test(l));
  check('R9\'s lines are kept: the b2Super.js diff only gates the per-pellet substitution, the tethers and the pips behind b2ud (with it off they run unchanged)', okRemoved && d.length === 5, JSON.stringify(d));
}

await browser.close();
const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} passed`);
if (bad.length) { console.log('FAILED:'); bad.forEach((x) => console.log(`  - ${x.name}`)); process.exit(1); }
