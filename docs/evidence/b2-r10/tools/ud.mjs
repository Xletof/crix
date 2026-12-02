// B2-R10 unified discharge: the B2-R9 matrix (scenarios, inputs, measurement) with R10 = R9 + &b2ud=1 added and each
// pellet's launch offset from the committed heading recorded. Copied from docs/evidence/b2-r9/tools/ti.mjs.
// B2-R9 targeting matrix: ORIGINAL (unbounded) vs R8 BOUNDED (&b2tb=1) vs R9 INTENT (&b2tb=1&b2ti=1) on identical
// staged, KILLABLE scenarios, through the real input paths: the HUD Super button's own handlers (touch), F (key),
// WASD (8-way keys), the analog move stick (Player.setMoveInput with a real vector and force) and the mouse
// pointer. Every link: the closure base (B2RE, b2pf, b2fc) + b2pd=1 (the recording).
// usage: node ti.mjs out.json [--only=T5a,T6] [--conds=ORIG,R8,R9,R9NG] [--knob=pivotMs:240]
import fs from 'fs';
import { launch, boot } from '/home/user/crix/docs/evidence/b2-r7/tools/pboot.mjs';
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=');
const out = process.argv[2];
const ONLY = arg('only') ? arg('only').split(',') : null;
const CONDS = (arg('conds') || 'ORIG,R9,R10').split(',');
const KNOB = arg('knob') ? Object.fromEntries(arg('knob').split(',').map((kv) => { const [k, v] = kv.split(':'); return [k, Number(v)]; })) : null;
const LIBSRC = fs.readFileSync('/home/user/crix/docs/evidence/b2-r7/tools/pmatrix.mjs', 'utf8');
const LIB = eval('(' + LIBSRC.slice(LIBSRC.indexOf('const LIB = () => {') + 'const LIB = '.length, LIBSRC.indexOf('\n};\n', LIBSRC.indexOf('const LIB = () => {')) + 2) + ')');
const BASE = 'visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2a=B2RE&b2aura=1&b2pf=1&b2fc=1&b2pd=1';
const FLAGS = { ORIG: '', R8: '&b2tb=1', R9: '&b2tb=1&b2ti=1', R10: '&b2tb=1&b2ti=1&b2ud=1', R9NG: '&b2tb=1&b2ti=1', R9NA: '&b2tb=1&b2ti=1' };   // R9NG: R9 with pivotNeedsTarget = 0; R9NA: R9 with pivotAnchor = 0 (the stick steers)
const browser = await launch();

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
      // exact launch offsets (degrees, 0.1: the diagnostic records each launch angle to 0.1 deg) of each pellet from the committed heading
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
const rows = [];
for (const [id, name, setup, spec] of S) {
  if (ONLY && !ONLY.includes(id)) continue;
  const row = { id, name };
  for (const cond of CONDS) {
    const page = await boot(browser, BASE + FLAGS[cond], { q: 'room=hangar&encdbg=mixed&sector=6' });
    await page.evaluate(LIB); await page.evaluate(LIB3);
    try {
      row[cond] = await page.evaluate(({ setup, spec, cond, knob }) => {
        const gs = window.__gs; window.__stage(800, 900); gs.arenaActive = false; gs._spawnQueue = [];
        const C = gs._b2.superInput.config;
        if (cond === 'R9NG') C.pivotNeedsTarget = 0;
        if (cond === 'R9NA') C.pivotAnchor = 0;
        if (knob) Object.assign(C, knob);
        const info = new Function('P', 'gs', setup)(gs.player, gs); window.__adv(2);
        const A = info.a;
        const sp = new Function('A', `return (${spec});`)(A);
        return window.__measure(() => window.__cast(sp), A);
      }, { setup, spec, cond, knob: KNOB });
    } catch (e) { row[cond] = { err: String(e.message || e).slice(0, 200) }; }
    if (page.__errs.length) row[cond].errs = page.__errs.slice(0, 3);
    await page.__ctx.close();
  }
  rows.push(row);
  const f = (r) => (r.err ? `ERR ${r.err}` : `${(r.intent || '-').padEnd(8)} h0 ${String(r.h0).padStart(4)} cone ${String(r.coneAtRelease).padStart(4)} commit ${String(r.committed).padStart(4)} | locks ${r.locks} act ${r.actionable} dir ${r.directed} fan ${r.fan} sp ${r.spawned} maxDev ${r.maxDevDeg} | hitLocks ${r.intendedHit}/${r.locks} dmg ${r.effDamage} kills ${r.kills} contacts ${r.contacts}${r.trans ? ' | ' + r.trans : ''}${r.errs ? ' PAGEERR ' + r.errs[0] : ''}`);
  console.log(`${id} ${name}`);
  for (const cond of CONDS) console.log(`   ${cond.padEnd(5)} ${f(row[cond])}`);
}
if (out && !out.startsWith('--')) fs.writeFileSync(out, JSON.stringify(rows, null, 1));
await browser.close();
