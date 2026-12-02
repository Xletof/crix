// B2-R10 matched frames: one staged scenario (the B2-R9 ti-lib S, plus A1 below), rendered, on R9 / R10 (R9 + &b2ud=1),
// the same inputs tick for tick. --ov turns on the pellet lifecycle overlay (b2pd=2): each pellet's trajectory drawn.
// Copied from docs/evidence/b2-r9/tools/r9film.mjs.
// Frames: late in the hold (the cone and the locks), the release, and the pellets in flight. Then a contact sheet
// (rows = conditions, columns = moments) via tile.py. usage: node r10film.mjs OUTDIR T5b [--conds=R9,R10] [--ov]
import fs from 'fs';
import { execFileSync } from 'child_process';
import { launch, boot } from '/home/user/crix/docs/evidence/b2-r7/tools/pboot.mjs';
import { LIB, LIB3, S as S0 } from '../../b2-r9/tools/ti-lib.mjs';
// A1: T1's aligned line of five, HELD (R9 re-aims a pellet at each lock on the line, so they stack on it)
const S = [...S0, ['A1', 'held cast at an aligned line of 5', S0.find((x) => x[0] === 'T1')[2], '{ ticks: 30 }']];
const [outDir, id] = process.argv.slice(2);
const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const CONDS = opt('conds', 'R9,R10').split(','), OV = process.argv.includes('--ov');
const BASE = 'visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2a=B2RE&b2aura=1&b2pf=1&b2fc=1';
const FLAGS = { ORIG: '', R8: '&b2tb=1', R9: '&b2tb=1&b2ti=1', R10: '&b2tb=1&b2ti=1&b2ud=1' };
const [, name, setup, spec] = S.find((s) => s[0] === id);
fs.mkdirSync(outDir, { recursive: true });
const browser = await launch();
const meta = { id, name, conds: {} };
for (const cond of CONDS) {
  const page = await boot(browser, `${BASE}${FLAGS[cond]}&b2pd=${OV ? 2 : 1}`, { q: 'room=hangar&encdbg=mixed&sector=6' });
  await page.evaluate(LIB); await page.evaluate(LIB3);
  const plan = await page.evaluate(({ setup, spec }) => {
    const gs = window.__gs; window.__stage(800, 900); gs.arenaActive = false; gs._spawnQueue = [];
    const A = new Function('P', 'gs', setup)(gs.player, gs).a; window.__adv(2);
    window.__sp = new Function('A', `return (${spec});`)(A); window.__A = A;
    const sp = window.__sp; return { ticks: sp.tap ? 4 : sp.ticks, pre: sp.pre || 0, post: sp.post || 0 };
  }, { setup, spec });
  await page.evaluate(() => { window.__render = true; window.__adv(1); });
  // drive the same cast as __cast, one tick per call, filming the chosen ticks
  const shots = { hold: plan.ticks - 2, windup: plan.ticks + 7, flight1: plan.ticks + 12, flight2: plan.ticks + 19 };
  const total = plan.ticks + Math.max(plan.post, 0) + 26;
  await page.evaluate(() => {
    const gs = window.__gs, sp = window.__sp, si = gs._b2.superInput, PL = gs.player;
    const stick = (a, f = 1) => (a == null ? PL.setMoveInput({ x: 0, y: 0, force: 0 }) : PL.setMoveInput({ x: Math.cos(a), y: Math.sin(a), force: f }));
    const keys = (a) => (a == null ? window.__move(0, 0) : window.__move(Math.round(Math.cos(a) * 1.4), Math.round(Math.sin(a) * 1.4)));
    window.__apply = (c) => { if (!c) return; if ('stick' in c) { if (Array.isArray(c.stick)) stick(c.stick[0], c.stick[1]); else stick(c.stick); } if ('keys' in c) keys(c.keys); if (c.drag === null) { const b = window.game.scene.getScene('HUD').superButton; b.handleMove({ id: 7, x: b.x, y: b.y }); } else if (c.drag !== undefined) window.__touchDrag(c.drag); if (c.kill && window.__victim?.active) gs._destroyEnemyFully(window.__victim); };
    for (let k = -(sp.pre || 0); k < 0; k++) { window.__apply(sp.ctl ? sp.ctl(k) : null); window.__adv(1); }
    window.__charge(); if ((sp.src || 'touch') === 'touch') window.__touchDown(); else window.__keyF(true);
    window.__i = 0; window.__si = si;
  });
  for (let t = 0; t < total; t++) {
    await page.evaluate(({ t, n }) => {
      const sp = window.__sp;
      if (t < n) window.__apply(sp.ctl ? sp.ctl(t) : null);
      if (t === n) { if ((sp.src || 'touch') === 'touch') window.__touchUp(); else window.__keyF(false); }
      if (t > n && sp.ctl && t < n + (sp.post || 0)) window.__apply(sp.ctl(t));
      if (t === n + (sp.post || 0) + 1) { window.__gs.player.setMoveInput({ x: 0, y: 0, force: 0 }); window.__move(0, 0); }
      window.__adv(1);
    }, { t, n: plan.ticks });
    for (const [k, at] of Object.entries(shots)) if (t === at) await page.screenshot({ path: `${outDir}/${cond}-${k}.png` });
  }
  meta.conds[cond] = await page.evaluate(() => { const r = window.__castReport(window.__lastCast()); const c = window.__pd().export().casts.find((q) => q.id === window.__lastCast()); const ps = window.__pd().export().pellets.filter((q) => q.cast === c.id); const offsets = ps.map((q) => { const a = (q.angDeg * Math.PI) / 180; return Math.round((Math.atan2(Math.sin(a - c.angle), Math.cos(a - c.angle)) * 1800) / Math.PI) / 10; }); return { locks: r.locks, directed: r.directed, offsets, contacts: r.contacts, intent: window.__gs._b2.superInput.intentView?.()?.committed?.intent ?? null }; });
  if (page.__errs.length) meta.conds[cond].errs = page.__errs.slice(0, 3);
  await page.__ctx.close();
}
fs.writeFileSync(`${outDir}/meta.json`, JSON.stringify(meta, null, 1));
execFileSync('python3', [new URL('./tile.py', import.meta.url).pathname, outDir, CONDS.join(','), 'hold,windup,flight1,flight2', `${id}: ${name}`]);
console.log(id, JSON.stringify(meta.conds));
await browser.close();
