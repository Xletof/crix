// B2-R7: the crowd scenarios with enemies that can DIE (real hp, the sector's multiplier), control vs b2pf=1,
// at 60 fps and at 30 fps; plus the real SWARM TIDE wave at peak density. usage: node preal.mjs out.json [--dt=33.33]
import fs from 'fs';
import { launch, boot, LINK } from './pboot.mjs';
const out = process.argv[2];
const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const DT = +opt('dt', String(1000 / 60));
const LIBSRC = fs.readFileSync(new URL('./pmatrix.mjs', import.meta.url), 'utf8');
const LIB = eval('(' + LIBSRC.slice(LIBSRC.indexOf('const LIB = () => {') + 'const LIB = '.length, LIBSRC.indexOf('\n};\n', LIBSRC.indexOf('const LIB = () => {')) + 2) + ')');
const browser = await launch();
const CROWD = (types) => `const a = __lane(700, 30); const c = __at(a, 300); const T = ${JSON.stringify(types)}; let n = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const u = (i - 2.5) * 46, v = (j - 1.5) * 46; const e = gs.spawnEnemyAt(T[n++ % T.length], c.x + Math.cos(a) * u - Math.sin(a) * v, c.y + Math.sin(a) * u + Math.cos(a) * v); e.cfg = { ...e.cfg, speed: 0 }; } return { a, hp: gs.enemies.getChildren().filter((e) => e.active).map((e) => Math.round(e.hp)).slice(0, 3), mult: gs.enemyHpMult };`;
const LINE = `const a = __lane(700, 25); for (const d of [140, 200, 260, 320, 380]) { const p = __at(a, d); const e = gs.spawnEnemyAt('grunt', p.x, p.y); e.cfg = { ...e.cfg, speed: 0 }; } return { a, mult: gs.enemyHpMult };`;
const S = [
  ['crowd of 24 grunts, real hp, sector 1 (every pellet kills)', 'room=hangar&encdbg=mixed&sector=1', CROWD(['grunt'])],
  ['crowd of 24 grunts, real hp, sector 12 (a grunt survives one pellet)', 'room=hangar&encdbg=mixed&sector=12', CROWD(['grunt'])],
  ['mixed crowd (grunts, Bulwarks, shooters), real hp, sector 6', 'room=hangar&encdbg=mixed&sector=6', CROWD(['grunt', 'grunt', 'shielded', 'grunt', 'shooter', 'grunt'])],
  ['line of five grunts, real hp, sector 12', 'room=hangar&encdbg=mixed&sector=12', LINE],
];
const res = [];
for (const [name, q, setup] of S) for (const mode of ['tapKey', 'holdTouch:12']) {
  const row = { name, mode };
  for (const pf of [0, 1]) {
    const page = await boot(browser, `${LINK}&b2pd=1${pf ? '&b2pf=1' : ''}`, { q });
    await page.evaluate(LIB);
    const r = await page.evaluate(({ setup, mode, DT }) => {
      const gs = window.__gs; const adv0 = window.__adv; window.__adv = (n = 1) => adv0(n, DT);
      // stage without the encounter: stop its spawner but keep the sector's hp multiplier
      window.__stage(800, 900); gs.arenaActive = false; gs._spawnQueue = [];
      const info = new Function('P', 'gs', setup)(gs.player, gs); window.__adv(2);
      const [m, nS] = mode.split(':'); if (m === 'tapKey') window.__tapKey(); else window.__holdTouch(+nS);
      window.__follow(200);
      const rep = window.__castReport(window.__lastCast());
      return { info, rep: { spawned: rep.spawned, input: rep.input, locks: rep.locks, directed: rep.directed, merged: rep.merged.length, contacts: rep.contacts, kills: rep.kills, ends: rep.ends, worstDirDeg: rep.worstDirDeg, worstSpeed: rep.worstSpeed, unexplained: rep.unexplained.length, occl: rep.occludedTicks, live: rep.liveTicks, contactsContinue: rep.contactsContinue } };
    }, { setup, mode, DT });
    row[pf ? 'pf' : 'control'] = r; await page.__ctx.close();
  }
  res.push(row);
  const c = row.control.rep, f = row.pf.rep;
  console.log(`${name.padEnd(70)} ${mode.padEnd(12)} hp ${JSON.stringify(row.control.info.hp ?? row.control.info.mult)} | ${c.spawned}/5 kills ${c.kills} contacts ${c.contacts} ends ${JSON.stringify(c.ends)} unexpl ${c.unexplained} dirErr ${c.worstDirDeg} | under-enemy: control ${c.occl}/${c.live}, b2pf ${f.occl}/${f.live}`);
}
// the real SWARM TIDE wave at its peak: wait until the room holds its most enemies, then a tap / a hold into the thickest bearing
for (const mode of ['tapKey', 'holdTouch:12']) {
  const row = { name: 'SWARM TIDE sector 3, the real wave at peak density', mode };
  for (const pf of [0, 1]) {
    const page = await boot(browser, `${LINK}&b2pd=1${pf ? '&b2pf=1' : ''}`, { q: 'room=hangar&encdbg=swarmTide&sector=3' });
    await page.evaluate(LIB);
    const r = await page.evaluate(({ mode, DT }) => {
      const gs = window.__gs, P = gs.player; const adv0 = window.__adv; window.__adv = (n = 1) => adv0(n, DT);
      let best = 0, bestT = 0; const alive = () => gs.enemies.getChildren().filter((e) => e.active && e.alive);
      for (let t = 0; t < 1200; t++) { window.__adv(1); const n = alive().length; if (n > best) { best = n; bestT = t; } if (best >= 14 && n < best - 2) break; }
      const n0 = alive().length;
      const [m, nS] = mode.split(':'); if (m === 'tapKey') window.__tapKey(); else window.__holdTouch(+nS);
      window.__follow(200);
      const rep = window.__castReport(window.__lastCast());
      return { alive: n0, peak: best, rep: { spawned: rep.spawned, input: rep.input, locks: rep.locks, contacts: rep.contacts, kills: rep.kills, ends: rep.ends, worstDirDeg: rep.worstDirDeg, unexplained: rep.unexplained.length, occl: rep.occludedTicks, live: rep.liveTicks } };
    }, { mode, DT });
    row[pf ? 'pf' : 'control'] = r; await page.__ctx.close();
  }
  res.push(row);
  const c = row.control.rep, f = row.pf.rep;
  console.log(`${row.name.padEnd(70)} ${mode.padEnd(12)} alive ${row.control.alive} | ${c.spawned}/5 kills ${c.kills} contacts ${c.contacts} ends ${JSON.stringify(c.ends)} unexpl ${c.unexplained} dirErr ${c.worstDirDeg} | under-enemy: control ${c.occl}/${c.live}, b2pf ${f.occl}/${f.live}`);
}
fs.writeFileSync(out, JSON.stringify({ dt: DT, rows: res }, null, 1));
await browser.close();
