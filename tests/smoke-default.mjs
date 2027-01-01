// WHAT A PLAIN LINK GETS (HUMAN, 2026-12-31: "make the full look default for everyone"). Grammar: src/systems/look.js.
//   1  the link rule itself, without a browser: plain = full, a named part = literal, `look=r1|full`
//   2  in the game: every part live on a plain link, none on `?look=r1`, `?world=w1` still R1 + W1
//   3  a plain link is the long link, tick for tick and draw for draw; `?look=r1` is not (the check can fail)
//   4  the four rooms on a plain link: load, fight, restart, no page error
// usage: node tests/smoke-default.mjs [--part=pure|live|same|rooms] [--base=http://localhost:5173/]
import { createRequire } from 'module';
import { bootPage } from './diag-stuck-audit.mjs';
import { FULL, lookOf, resolveLook } from '../src/systems/look.js';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `=${d}`).split('=').slice(1).join('=');
const part = arg('part', ''), BASE = arg('base', 'http://localhost:5173/'), on = (p) => !part || part === p;
let n = 0, bad = 0;
const check = (label, ok, detail = '') => { n++; if (!ok) bad++; console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${label}${ok || !detail ? '' : `: ${detail}`}`); };
const Q = (s) => new URLSearchParams(s);

if (on('pure')) {
  for (const s of ['', 'eng=off', 'perf=1', 'nodlg=1&nofreeze=1', 'encdbg=1&room=detention', 'duel=ripper&move=slidesmash', 'm1snd=0', 'feel=off', 'feel=f2', 'look=full', 'look=nonsense', 'look=full&world=w1'])
    check(`full: ?${s}`, lookOf(Q(s)) === 'full');
  for (const s of ['look=r1', 'look=off', 'baseline=legacy', 'baseline=production', 'visualPilot=v2c', 'world=w1', 'b2=B', 'b0=P0A', 'b1=G', 'gait=off', 'move=v2', 'marksmanStuck=off', 'look=r1&world=w2']) {
    check(`literal: ?${s}`, lookOf(Q(s)) === 'literal' && resolveLook(Q(s)).toString() === Q(s).toString());
  }
  const r = resolveLook(Q('nodlg=1')); check('the plain link carries every part', [...Q(FULL)].every(([k, v]) => r.get(k) === v) && r.get('nodlg') === '1');
  check('`look=full&world=w1` swaps one part', resolveLook(Q('look=full&world=w1')).get('world') === 'w1' && resolveLook(Q('look=full&world=w1')).get('model') === 's1');
  check('`feel=off` is the full look with the old controls', resolveLook(Q('feel=off')).get('feel') === 'off' && resolveLook(Q('feel=off')).get('world') === 'w2' && resolveLook(Q('world=w1')).get('feel') === null);
}

const browser = part === 'pure' ? null : await chromium.launch();
const open = async (q) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 } }), page = await ctx.newPage(); page.errs = [];
  page.on('pageerror', (e) => page.errs.push(e.message));
  await page.goto(`${BASE}?nodlg=1&nofreeze=1${q ? `&${q}` : ''}`); await page.waitForFunction(() => window.game?.scene?.isActive?.('Title'), null, { timeout: 60000 });
  return page;
};

if (on('live')) {
  const live = async (q) => { const p = await open(q); const r = await p.evaluate(async () => { const d = await import('/src/systems/debug.js'); return { v2c: d.isVisualPilotV2C(), p1: d.isPolishP1(), p2a3: d.isFxP2A3(), b2: d.isB2Unified() && d.isB2Intent(), m1: d.isMotionM1(), world: d.getWorld(), feel: d.getFeel(), keys: d.isRedKey(), s1: d.isModelS1(), f1: d.isShotsF1(), z1: d.isZonesZ1(), c1: d.isCarryC1(), base: d.getGameplayBaseline(), v1: d.isRosterV1() }; }); await p.context().close(); return r; };
  const [a, b, c] = await Promise.all([live(''), live('look=r1'), live('world=w1')]);
  check('plain: every part live over the R1 rules', a.v2c && a.p1 && a.p2a3 && a.b2 && a.m1 && a.world === 'w2' && a.s1 && a.f1 && a.z1 && a.c1 && a.feel === 'f1' && a.keys && a.base === 'production' && a.v1, JSON.stringify(a));
  check('?look=r1: no part live, the R1 rules', !b.v2c && !b.p1 && !b.p2a3 && !b.b2 && !b.m1 && !b.world && !b.s1 && !b.f1 && !b.z1 && !b.c1 && !b.feel && !b.keys && b.base === 'production' && b.v1, JSON.stringify(b));
  check('?world=w1: R1 and W1 only, as before', c.world === 'w1' && !c.v2c && !c.s1 && !c.f1 && !c.feel, JSON.stringify(c));
}

if (on('same')) {
  // one after the other the same dice, the same ticks (bootPage: a frozen loop stepped by hand)
  const run = async (flags) => {
    const p = await bootPage(browser, { base: BASE, flags, baseline: null, plain: true, q: 'encdbg=swarmTide&room=hangar&sector=4', viewport: { width: 360, height: 640 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    const r = await p.evaluate(async () => {
      window.__headless = true; const gs = window.__gs, P = gs.player, W = window.__crixWorld, { ROOMS } = await import('/src/data/rooms.js');
      if (W) await new Promise((f) => { const t0 = performance.now(), g = () => (W.built.has('hangar') || performance.now() - t0 > 30000 ? f() : setTimeout(g, 50)); g(); });
      gs._roomModifier = null; window.__seed(777); window.__draws = 0; gs.loadRoom(ROOMS.find((x) => x.id === 'hangar')); window.__adv(3); P.takeDamage = () => {}; const out = [];
      for (let i = 0; i < 90; i++) { window.__adv(10); out.push([window.__draws, P.x, P.y, ...gs.enemies.getChildren().map((e) => [e.x.toFixed(3), e.y.toFixed(3), e.hp])].join()); }
      return out;
    });
    await p.close(); return { r, errs };
  };
  const [a, b, c] = await Promise.all([run(''), run(FULL), run('look=r1')]);
  const at = a.r.findIndex((v, i) => v !== b.r[i]);
  check('a plain link is the long link: 900 ticks, positions, health and draws', at < 0 && a.r.length === 90, `differs at sample ${at}\n${a.r[at]}\n${b.r[at]}`);
  check('enemies were there to compare', a.r.at(-1).split(',').length > 6, a.r.at(-1));
  check('?look=r1 is another game (this check can fail)', a.r.some((v, i) => v !== c.r[i]));
  check('no page error', ![a, b, c].some((x) => x.errs.length), [...a.errs, ...b.errs, ...c.errs].join(' | '));
}

if (on('rooms')) {
  const room = async (id) => {
    const p = await open(`room=${id}&encdbg=1&sector=3`);
    await p.evaluate(() => { game.scene.stop('Title'); game.scene.start('Game', { mode: 'endless' }); });
    const ready = () => p.waitForFunction(() => { const G = game.scene.getScene('Game'); return G.player?.active && game.scene.isActive('HUD'); }, null, { timeout: 60000 });
    await ready(); await p.waitForTimeout(3000); await p.waitForFunction(() => { const G = game.scene.getScene('Game'); return G.enemies.countActive() > 0 || G.boss; }, null, { timeout: 45000 }).catch(() => {});
    const one = await p.evaluate(() => { const G = game.scene.getScene('Game'); return { t: G.time.now, e: G.enemies.countActive(), boss: !!G.boss }; });
    await p.evaluate(() => { game.scene.stop('HUD'); game.scene.stop('Game'); game.scene.start('Game', { mode: 'endless' }); }); await p.waitForTimeout(1500); await ready();
    const errs = p.errs; await p.context().close(); return { one, errs };
  };
  const ids = ['hangar', 'corridor', 'detention', 'vader'], R = await Promise.all(ids.map(room));
  ids.forEach((id, i) => { check(`${id}: loads, runs and restarts on a plain link`, !R[i].errs.length, R[i].errs.join(' | ')); check(`${id}: somebody to fight`, R[i].one.e > 0 || R[i].one.boss, JSON.stringify(R[i].one)); });
}
await browser?.close();
console.log(`${bad ? 'FAIL' : 'PASS'}: ${n - bad}/${n}`); process.exit(bad ? 1 : 0);
