// B2-R7 Super projectile reproduction matrix (the shipped playtest link + &b2pd=1).
// usage: node pmatrix.mjs [out.json] [--only=1,2] [--flags=extra]
import fs from 'fs';
import { launch, boot, LINK } from './pboot.mjs';
const out = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null;
const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const ONLY = opt('only', '') ? new Set(opt('only', '').split(',').map(String)) : null;
const EXTRA = opt('flags', '');
const browser = await launch();

// in-page library: staging, lanes, the HUD Super button, the key, casts, per-cast report
const LIB = () => {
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

// scenario: { id, name, q?, setup(page-side source), casts: [{ mode, ...}] } — page-side code as strings for evaluate
const S = [
  { id: '1', name: 'empty open space', setup: `const a = __lane(700, 25); P.facing = a; return { a };`, casts: ['tapKey', 'tapTouch', 'holdTouch:20'] },
  { id: '2', name: 'single ordinary enemy at close range (110 px)', setup: `const a = __lane(700, 25); const p = __at(a, 110); __dummy('grunt', p.x, p.y); return { a };`, casts: ['tapKey', 'tapTouch', 'holdTouch:20'] },
  { id: '3', name: 'a line of five enemies behind one another', setup: `const a = __lane(700, 25); for (const d of [140, 200, 260, 320, 380]) { const p = __at(a, d); __dummy('grunt', p.x, p.y); } return { a };`, casts: ['tapKey', 'tapTouch', 'holdTouch:20'] },
  { id: '4', name: 'a dense crowd (24 grunts, 46 px grid, centred 300 px)', setup: `const a = __lane(700, 30); const c = __at(a, 300); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const u = (i - 2.5) * 46, v = (j - 1.5) * 46; __dummy('grunt', c.x + Math.cos(a) * u - Math.sin(a) * v, c.y + Math.sin(a) * u + Math.cos(a) * v); } return { a };`, casts: ['tapKey', 'tapTouch', 'holdTouch:12', 'holdTouch:24'] },
  { id: '5', name: 'five enemies at nearly identical bearings (+-2 deg)', setup: `const a = __lane(700, 25); [-2, -1, 0, 1, 2].forEach((s, i) => { const p = __at(a + s * Math.PI / 180, 160 + i * 80); __dummy('grunt', p.x, p.y); }); return { a };`, casts: ['tapKey', 'holdTouch:12', 'holdTouch:24'] },
  { id: '6', name: 'a wide group (+-40 deg at 300 px), hold sweeping across it to lock all', setup: `const a = __lane(500, 45); [-40, -20, 0, 20, 40].forEach((s) => { const p = __at(a + s * Math.PI / 180, 300); __dummy('grunt', p.x, p.y); }); window.__A = a; return { a };`, casts: ['tapKey', 'holdSweep:48'] },
  { id: '7', name: 'moving enemies during the wind-up (8 grunts at full speed)', setup: `const a = __lane(600, 30); for (let i = 0; i < 8; i++) { const p = __at(a + (i - 3.5) * 0.12, 330 + (i % 2) * 60); __dummy('grunt', p.x, p.y, 1e6, false); } return { a };`, casts: ['tapKey', 'tapTouch', 'holdTouch:20'] },
  { id: '8', name: 'pivot during targeting: a lock on the left, then the fan aimed ahead by a drag', setup: `const a = __lane(600, 25), L = a - Math.PI / 2; const pl = __at(L, 170); __dummy('grunt', pl.x, pl.y); for (const d of [260, 320, 380]) { const p = __at(a, d); __dummy('grunt', p.x, p.y); } window.__A = a; return { a };`, casts: ['holdDragA:24', 'holdMoveA:24'] },
  { id: '9', name: 'close-range off-axis lock (70 px at 50 deg) with the fan aimed ahead', setup: `const a = __lane(600, 25); const pc = __at(a + 50 * Math.PI / 180, 70); __dummy('grunt', pc.x, pc.y); const pf = __at(a, 320); __dummy('grunt', pf.x, pf.y); window.__A = a; return { a };`, casts: ['holdDragA:20'] },
  { id: '10', name: 'Bulwark frontal field (facing the hero) with a grunt behind', setup: `const a = __lane(600, 20); const p = __at(a, 230); const e = __dummy('shielded', p.x, p.y); e._shieldFacing = Math.atan2(P.y - e.y, P.x - e.x); e.facing = e._shieldFacing; const q = __at(a, 320); __dummy('grunt', q.x, q.y); return { a, frontal: !!e._blocksFrontal };`, casts: ['tapKey'] },
  { id: '11', name: 'an enemy just in front of cover', setup: `const w = __wallLane(180, 360); if (!w) return { skip: true }; const p = __at(w.a, w.d - 34); __dummy('grunt', p.x, p.y); return { a: w.a, wallAt: w.d };`, casts: ['tapKey'] },
  { id: '12', name: 'a wall impact (no enemy; facing the wall)', setup: `const w = __wallLane(150, 300); if (!w) return { skip: true }; P.facing = w.a; return { a: w.a, wallAt: w.d };`, casts: ['tapKey'] },
  { id: '13', name: 'range expiry (open lane, no enemy)', setup: `const a = __lane(720, 20); P.facing = a; return { a };`, casts: ['tapKey'] },
  { id: '16', name: 'repeated casts and pool reuse (6 casts, 14 ticks apart, pellets still in flight)', setup: `const a = __lane(700, 25); for (const d of [200, 300, 400]) { const p = __at(a, d); __dummy('grunt', p.x, p.y); } return { a };`, casts: ['repeat:6'] },
];

const results = [];
for (const sc of S) {
  if (ONLY && !ONLY.has(sc.id)) continue;
  for (const mode of sc.casts) {
    const page = await boot(browser, `${LINK}&b2pd=1${EXTRA ? `&${EXTRA}` : ''}`, { q: sc.q || 'room=hangar&encdbg=mixed&sector=1' });
    await page.evaluate(LIB);
    const r = await page.evaluate(({ setupSrc, mode }) => {
      const gs = window.__gs, P = gs.player;
      window.__stage(800, 900);
      const info = new Function('P', 'gs', setupSrc)(P, gs);
      if (info?.skip) return { skip: true };
      window.__adv(2);
      const [m, nS] = mode.split(':'); const n = +nS || 0, A = window.__A ?? info.a;
      const before = window.__lastCast();
      if (m === 'tapKey') window.__tapKey();
      else if (m === 'tapTouch') window.__tapTouch(4);
      else if (m === 'holdTouch') window.__holdTouch(n);
      else if (m === 'holdSweep') window.__holdTouch(n, { sweep: [A - 0.85, A + 0.85] });
      else if (m === 'holdDragA') window.__holdTouch(n, { dragA: A });
      else if (m === 'holdMoveA') window.__holdTouch(n, { moveA: A });
      else if (m === 'repeat') { const ids = []; for (let i = 0; i < n; i++) { window.__tapKey(); window.__adv(14); } window.__follow(); const pd = window.__pd(); return { info, reports: pd.casts.slice(-n).map((c) => window.__castReport(c.id)), summary: pd.summary() }; }
      window.__follow();
      const id = window.__lastCast();
      if (id == null || id === before) return { info, noCast: true, superStats: gs._b2.superInput?.stats };
      return { info, report: window.__castReport(id), summary: window.__pd().summary() };
    }, { setupSrc: sc.setup, mode });
    const row = { id: sc.id, name: sc.name, mode, ...r, errors: page.__errs.slice() };
    results.push(row);
    const rep = r.report;
    console.log(`#${sc.id} ${mode.padEnd(12)} ${rep ? `${rep.input}${rep.locks ? `(${rep.locks})` : ''} ${rep.spawned}/${rep.requested} dir ${rep.directed} maxDev ${rep.maxDevFromCentreDeg} ends ${JSON.stringify(rep.ends)} contacts ${rep.contacts} kills ${rep.kills} merged [${rep.merged}] occl ${rep.occludedTicks}/${rep.liveTicks} errs dir ${rep.worstDirDeg} spd ${rep.worstSpeed} rot ${rep.worstRotDeg} hid ${rep.hidden} bodyOff ${rep.bodyOff}${rep.locksGeom.length ? ` geom ${JSON.stringify(rep.locksGeom)}` : ''}${rep.unexplained.length ? ` UNEXPLAINED ${JSON.stringify(rep.unexplained)}` : ''}` : r.reports ? r.reports.map((x) => `[${x.spawned}/${x.requested} ${JSON.stringify(x.ends)} c${x.contacts}]`).join(' ') + ` unexplained ${r.summary.unexplained}` : JSON.stringify(r)}${page.__errs.length ? ` PAGEERRORS ${page.__errs.join(' | ')}` : ''}`);
    await page.__ctx.close();
  }
}
if (out) fs.writeFileSync(out, JSON.stringify(results, null, 1));
await browser.close();
