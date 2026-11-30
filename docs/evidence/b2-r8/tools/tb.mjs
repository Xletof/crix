// B2-R8 targeting balance: original vs bounded (&b2tb=1) hold targeting on identical staged, KILLABLE scenarios.
// Every link: R8 base (R7 audio, b2pf, b2fc) + b2pd=1 (recording). usage: node tb.mjs out.json [--only=S1,S6]
import fs from 'fs';
import { launch, boot } from '/home/user/crix/docs/evidence/b2-r7/tools/pboot.mjs';
const out = process.argv[2];
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').split('=')[1]?.split(',');
const LIBSRC = fs.readFileSync('/home/user/crix/docs/evidence/b2-r7/tools/pmatrix.mjs', 'utf8');
const LIB = eval('(' + LIBSRC.slice(LIBSRC.indexOf('const LIB = () => {') + 'const LIB = '.length, LIBSRC.indexOf('\n};\n', LIBSRC.indexOf('const LIB = () => {')) + 2) + ')');
const SECTORS = (process.argv.find((a) => a.startsWith('--sectors=')) || '').split('=')[1]?.split(',').map(Number);
const BASE = 'visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2a=B2RZ&b2aura=1&b2pf=1&b2fc=1&b2pd=1';
const browser = await launch();
// page-side helpers on top of the R7 library
const LIB2 = () => {
  const gs = window.__gs, PL = () => gs.player;
  // a spot with a clear lane of d1 at some angle a AND a clear lane of d2 at a + off (pivot scenarios)
  const cut = (x1, y1, x2, y2, r, pad) => { let t0 = 0, t1 = 1; const dx = x2 - x1, dy = y2 - y1; const pp = [-dx, dx, -dy, dy], qq = [x1 - (r.x - pad), (r.right + pad) - x1, y1 - (r.y - pad), (r.bottom + pad) - y1]; for (let i = 0; i < 4; i++) { if (pp[i] === 0) { if (qq[i] < 0) return false; } else { const t = qq[i] / pp[i]; if (pp[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } } } return true; };
  const clear = (x, y, a, d, pad = 40) => { const b = gs.roomSpec?.bounds ?? { w: 1600, h: 1600 }, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; return X > 120 && Y > 160 && X < b.w - 120 && Y < b.h - 120 && !(gs.losRects || []).some((r) => cut(x, y, X, Y, r, pad)); };
  window.__lane2 = (d1, off, d2, spread = 20) => {
    const b = gs.roomSpec?.bounds ?? { w: 1600, h: 1600 }, R = gs.losRects || [];
    const ok = (x, y, a) => { for (let s = -spread; s <= spread; s += 10) { const q = (s * Math.PI) / 180; if (!clear(x, y, a + q, d1) || !clear(x, y, a + off + q, d2)) return false; } return true; };
    for (let y = 250; y < b.h - 200; y += 50) for (let x = 250; x < b.w - 200; x += 50) {
      if (R.some((r) => x > r.x - 60 && x < r.right + 60 && y > r.y - 60 && y < r.bottom + 60)) continue;
      for (let k = 0; k < 24; k++) { const a = (k * Math.PI) / 12; if (ok(x, y, a)) { PL().x = x; PL().y = y; PL().body.reset(x, y); return a; } }
    }
    throw new Error('no two-way lane');
  };
  window.__spawn = (type, x, y, still = true) => { const e = gs.spawnEnemyAt(type, x, y); if (still) e.cfg = { ...e.cfg, speed: 0 }; return e; };
  // a hold with a pivot: the move stick (un-aimed) or a drag (aimed) toward angle(i) for i in [0, ticks)
  window.__holdPivot = (ticks, kind, angOf) => {
    window.__charge(); window.__touchDown();
    for (let i = 0; i < ticks; i++) {
      const A = angOf ? angOf(i / Math.max(1, ticks - 1)) : null;
      if (A != null && kind === 'drag' && i >= 2) window.__touchDrag(A);
      if (A != null && kind === 'move') window.__move(Math.round(Math.cos(A) * 1.4), Math.round(Math.sin(A) * 1.4));
      window.__adv(1);
    }
    window.__move(0, 0); window.__touchUp();
  };
  window.__measure = (run) => {
    const alive = () => gs.enemies.getChildren().filter((e) => e.active && e.alive);
    const before = new Map(alive().map((e) => [e, e.hp]));
    const p0 = { x: PL().x, y: PL().y };
    run();
    window.__follow(200);
    const id = window.__lastCast(); const rep = window.__castReport(id);
    const ex = window.__pd().export(); const c = ex.casts.find((q) => q.id === id); const ps = ex.pellets.filter((r) => r.cast === id);
    let dmg = 0, kills = 0; for (const [e, hp] of before) { const after = e.active && e.alive ? Math.max(0, e.hp) : 0; dmg += Math.max(0, hp - after); if (!(e.active && e.alive)) kills++; }
    const hitIds = new Set(ps.flatMap((r) => r.contacts.map((q) => q.enemy)));
    const lockIds = c.locks.map((L) => L.id), act = c.actionable ?? lockIds;
    const si = gs._b2.superInput;
    return {
      input: rep.input, locks: lockIds.length, actionable: act.length, remembered: (c.remembered ?? []).length,
      maxLaunchDevDeg: rep.maxDevFromCentreDeg, directed: rep.directed, fan: rep.spawned - rep.directed, spawned: rep.spawned,
      intendedHit: lockIds.filter((k) => hitIds.has(k)).length, actionableHit: act.filter((k) => hitIds.has(k)).length,
      effDamage: Math.round(dmg), kills, contacts: rep.contacts, merged: rep.merged.length, fanDeg: rep.fanDeg, anglesDeg: rep.anglesDeg,
      heroMoved: Math.round(Math.hypot(PL().x - p0.x, PL().y - p0.y)), ends: rep.ends, aimedHolds: si.stats.aimedHolds || 0,
    };
  };
};
const D = (deg) => `(${deg} * Math.PI / 180)`;
// scenarios: setup (returns { a }), casts: [label, page-side runner using a]
const S = [
  { id: 'S1', name: 'aligned crowd: 5 grunts on one line ahead (140-380 px)', q: 'sector=6',
    setup: `const a = __lane(700, 25); for (const d of [140, 200, 260, 320, 380]) { const p = __at(a, d); __spawn('grunt', p.x, p.y); } return { a };`,
    casts: [['tap', `__tapTouch(4)`], ['hold (no pivot)', `__holdPivot(24, null, null)`]] },
  { id: 'S2', name: 'ordinary forward crowd: 12 mixed (grunt, Bulwark, shooter) in a 3x4 block 300 px ahead', q: 'sector=6',
    setup: `const a = __lane(700, 30); const c = __at(a, 300); const T = ['grunt', 'shielded', 'grunt', 'shooter']; let n = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const u = (i - 1.5) * 50, v = (j - 1) * 50; __spawn(T[n++ % 4], c.x + Math.cos(a) * u - Math.sin(a) * v, c.y + Math.sin(a) * u + Math.cos(a) * v); } return { a };`,
    casts: [['tap', `__tapTouch(4)`], ['hold (no pivot)', `__holdPivot(24, null, null)`], ['hold, drag ahead (aimed)', `__holdPivot(24, 'drag', () => A)`]] },
  { id: 'S3', name: 'wide group: 5 grunts at -40, -20, 0, +20, +40 deg, 300 px', q: 'sector=6',
    setup: `const a = __lane(500, 45); [-40, -20, 0, 20, 40].forEach((s) => { const p = __at(a + s * Math.PI / 180, 300); __spawn('grunt', p.x, p.y); }); return { a };`,
    casts: [['tap', `__tapTouch(4)`], ['hold, move-stick sweep -40..+40 (un-aimed)', `__holdPivot(48, 'move', (u) => A + ${D(-40)} + u * ${D(80)})`], ['hold, drag sweep -40..+40 (aimed)', `__holdPivot(48, 'drag', (u) => A + ${D(-40)} + u * ${D(80)})`]] },
  { id: 'S4', name: 'close ring: 6 grunts at 80 px all around the hero', q: 'sector=6',
    setup: `const a = __lane(400, 20); for (let k = 0; k < 6; k++) { const p = __at(a + k * Math.PI / 3, 80); __spawn('grunt', p.x, p.y); } return { a };`,
    casts: [['tap', `__tapTouch(4)`], ['hold (no pivot)', `__holdPivot(24, null, null)`], ['hold, move-stick full turn (un-aimed)', `__holdPivot(60, 'move', (u) => A + u * ${D(330)})`], ['hold, drag full turn (aimed)', `__holdPivot(60, 'drag', (u) => A + u * ${D(330)})`]] },
  { id: 'S5', name: 'moving targets: 8 grunts at full speed', q: 'sector=6',
    setup: `const a = __lane(600, 30); for (let i = 0; i < 8; i++) { const p = __at(a + (i - 3.5) * 0.12, 330 + (i % 2) * 60); __spawn('grunt', p.x, p.y, false); } return { a };`,
    casts: [['tap', `__tapTouch(4)`], ['hold (no pivot)', `__holdPivot(20, null, null)`], ['hold, drag ahead (aimed)', `__holdPivot(20, 'drag', () => A)`]] },
  { id: 'S6', name: '90 deg pivot: 1 grunt ahead (170 px, nearest), 3 grunts at +90 deg (260-380 px)', q: 'sector=6',
    setup: `const a = __lane2(260, Math.PI / 2, 520); const n = __at(a, 170); __spawn('grunt', n.x, n.y); for (const d of [260, 320, 380]) { const p = __at(a + Math.PI / 2, d); __spawn('grunt', p.x, p.y); } return { a };`,
    casts: [['hold, move-stick to +90 (un-aimed)', `__holdPivot(30, 'move', () => A + ${D(90)})`], ['hold, drag to +90 (aimed)', `__holdPivot(30, 'drag', () => A + ${D(90)})`]] },
  { id: 'S7', name: '180 deg pivot: 1 grunt ahead (170 px, nearest), 3 grunts behind (260-380 px)', q: 'sector=6',
    setup: `const a = __lane2(260, Math.PI, 520); const n = __at(a, 170); __spawn('grunt', n.x, n.y); for (const d of [260, 320, 380]) { const p = __at(a + Math.PI, d); __spawn('grunt', p.x, p.y); } return { a };`,
    casts: [['hold, move-stick to 180 (un-aimed)', `__holdPivot(36, 'move', () => A + ${D(180)})`], ['hold, drag to 180 (aimed)', `__holdPivot(36, 'drag', () => A + ${D(180)})`]] },
  { id: 'S8', name: 'R7 row 8: a lock on the left (170 px), then 3 grunts ahead (the 153 deg case)', q: 'sector=6',
    setup: `const a = __lane2(520, -Math.PI / 2, 260), L = a - Math.PI / 2; const pl = __at(L, 170); __spawn('grunt', pl.x, pl.y); for (const d of [260, 320, 380]) { const p = __at(a, d); __spawn('grunt', p.x, p.y); } return { a };`,
    casts: [['hold, move-stick ahead (un-aimed)', `__holdPivot(24, 'move', () => A)`], ['hold, drag ahead (aimed)', `__holdPivot(24, 'drag', () => A)`]] },
];
const rows = [];
for (const sc of S) {
  if (ONLY && !ONLY.includes(sc.id)) continue;
  for (const [label, run] of sc.casts) {
    const row = { id: sc.id, name: sc.name, cast: label };
    const conds = SECTORS ? SECTORS.map((d) => ['bounded' + d, 1, d]) : [['original', 0, null], ['bounded', 1, null]];
    for (const [key, tb, sec] of conds) {
      const page = await boot(browser, `${BASE}${tb ? '&b2tb=1' : ''}`, { q: `room=hangar&encdbg=mixed&${sc.q}` });
      await page.evaluate(LIB); await page.evaluate(LIB2);
      row[key] = await page.evaluate(({ setup, run, sec }) => {
        const gs = window.__gs; window.__stage(800, 900); gs.arenaActive = false; gs._spawnQueue = [];
        if (sec != null) gs._b2.superInput.config.sectorDeg = sec;
        const info = new Function('P', 'gs', setup)(gs.player, gs); window.__adv(2);
        const A = info.a;
        return window.__measure(() => new Function('A', run)(A));
      }, { setup: sc.setup, run, sec });
      if (page.__errs.length) row[key].errs = page.__errs.slice();
      await page.__ctx.close();
    }
    rows.push(row);
    const f = (r) => `locks ${r.locks} act ${r.actionable} maxDev ${r.maxLaunchDevDeg}° dir ${r.directed}/fan ${r.fan} (spawned ${r.spawned}) hitLocks ${r.intendedHit}/${r.locks} dmg ${r.effDamage} kills ${r.kills} contacts ${r.contacts} merged ${r.merged}${r.errs ? ' ERR ' + r.errs[0] : ''}`;
    if (SECTORS) for (const [key] of conds) console.log(`${sc.id} ${label.padEnd(44)} ${key.padEnd(10)} ${f(row[key])}`);
    else console.log(`${sc.id} ${label.padEnd(44)} ORIG ${f(row.original)}\n${''.padEnd(48)}BND  ${f(row.bounded)}`);
  }
}
if (out && !out.startsWith('--')) fs.writeFileSync(out, JSON.stringify(rows, null, 1));
await browser.close();
