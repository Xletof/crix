// B2-R7 matrix part 2: last enemy / wave clear, Vader with and without DEFLECTION, cancel / suppress /
// death / restart, and a real fight with periodic Supers (tap and hold) — the shipped link + &b2pd=1
import fs from 'fs';
import { launch, boot, LINK } from './pboot.mjs';
const out = process.argv[2];
const browser = await launch();
const results = {};
const LIBSRC = fs.readFileSync(new URL('./pmatrix.mjs', import.meta.url), 'utf8');
const LIB = eval('(' + LIBSRC.slice(LIBSRC.indexOf('const LIB = () => {') + 'const LIB = '.length, LIBSRC.indexOf('\n};\n', LIBSRC.indexOf('const LIB = () => {')) + 2) + ')');
const run = async (name, q, fn, arg = {}, god = true) => {
  const page = await boot(browser, `${LINK}&b2pd=1`, { q, god });
  await page.evaluate(LIB);
  let r; try { r = await page.evaluate(fn, arg); } catch (e) { r = { error: e.message }; }
  r.pageErrors = page.__errs.slice();
  results[name] = r; console.log(name, JSON.stringify(r).slice(0, 1500));
  await page.__ctx.close();
};

// 14: the last enemy of a real wave killed by the Super (normal hp): does anything clear in-flight pellets?
await run('14-last-enemy', 'room=hangar&encdbg=mixed&sector=1', () => {
  const gs = window.__gs, P = gs.player;
  for (let i = 0; i < 900 && gs.enemies.getChildren().filter((e) => e.active && e.alive).length < 3; i++) window.__adv(1);
  const live = () => gs.enemies.getChildren().filter((e) => e.active && e.alive);
  let guard = 0; while (live().length > 1 && guard++ < 50) { const e = live()[0]; window.__pd().setContext('rig-kill'); e.damage(1e9); window.__pd().setContext(null); window.__adv(1); }
  gs._spawnQueue = []; const last = live()[0]; if (!last) return { skip: 'no enemy' };
  last.hp = 50; last.cfg = { ...last.cfg, speed: 0 };
  P.x = last.x - 200; P.y = last.y; P.body.reset(P.x, P.y); window.__adv(2);
  const ev = {}; const em = gs.events.emit.bind(gs.events); gs.events.emit = (n, ...a) => { if (/wave|room|clear|sector|door/i.test(n)) ev[n] = (ev[n] || 0) + 1; return em(n, ...a); };
  window.__tapKey(); window.__follow(); gs.events.emit = em;
  const id = window.__lastCast();
  return { events: ev, lastAlive: !!last.alive, report: window.__castReport(id) };
});

// 15: Vader, without and with DEFLECTION (the saber up: `_reflectUntil`, the state the move sets)
for (const reflect of [false, true]) {
  await run(`15-vader-${reflect ? 'deflection' : 'open'}`, 'room=hangar&encdbg=mixed&sector=1', ({ reflect }) => {
    const gs = window.__gs, P = gs.player; window.__stage(800, 900);
    const a = window.__lane(700, 25); const p = window.__at(a, 260);
    gs.spawnBoss(p.x, p.y); window.__adv(2);
    const B = gs.boss; if (!B) return { skip: 'no boss' };
    B.cfg = { ...(B.cfg || {}), speed: 0 }; B.hp = B.hpMax = 1e9;
    if (reflect) B._reflectUntil = gs.time.now + 5000;
    let absorbed = 0; gs.events.on('boss-absorbed', () => absorbed++);
    window.__tapKey(); window.__follow();
    return { reflecting: B.isReflecting?.(), absorbed, report: window.__castReport(window.__lastCast()) };
  }, { reflect });
}

// 17: cancellation, suppression, death in the wind-up, restart with pellets in flight
await run('17a-hold-then-pause', 'room=hangar&encdbg=mixed&sector=1', () => {
  const gs = window.__gs; window.__stage(800, 900); const a = window.__lane(600, 20); const p = window.__at(a, 250); window.__dummy('grunt', p.x, p.y);
  window.__charge(); window.__touchDown(); window.__adv(14); gs.events.emit('pause'); window.__adv(2); window.__touchUp(); window.__adv(30);
  return { casts: window.__pd().casts.length, cancels: gs._b2.superInput.stats.cancels, superCharge: gs.player.superCharge };
});
await run('17b-suppressed-press', 'room=hangar&encdbg=mixed&sector=1', () => {
  const gs = window.__gs, P = gs.player; window.__stage(800, 900); const a = window.__lane(600, 20); const p = window.__at(a, 250); window.__dummy('grunt', p.x, p.y);
  P._suppressedMs = 3000; P.suppressed = true; window.__tapKey(); window.__adv(30);
  return { casts: window.__pd().casts.length, denied: gs._b2.superInput.stats.denied };
});
await run('17c-death-in-windup', 'room=hangar&encdbg=mixed&sector=1', () => {
  const gs = window.__gs, P = gs.player; window.__stage(800, 900); const a = window.__lane(600, 20); const p = window.__at(a, 250); window.__dummy('grunt', p.x, p.y);
  window.__dbg.setGodMode(false); window.__tapKey(); window.__adv(1); P.damage(1e9); window.__adv(60);
  return { alive: P.alive, casts: window.__pd()?.casts.length ?? 'diag gone', pelletsActive: gs.playerSuperBullets.getChildren().filter((b) => b.active).length };
}, {}, true);
await run('17d-restart-mid-flight', 'room=hangar&encdbg=mixed&sector=1', async () => {
  const gs = window.__gs, P = gs.player; window.__stage(800, 900); const a = window.__lane(700, 20); const p = window.__at(a, 300); window.__dummy('grunt', p.x, p.y);
  window.__tapKey(); window.__adv(8);
  const before = { live: window.__pd().live.size, active: gs.playerSuperBullets.getChildren().filter((b) => b.active).length };
  gs.scene.restart({ mode: 'endless', seed: 4242 }); window.__adv(3);
  const gs2 = window.game.scene.getScene('Game'); window.__gs = gs2;
  for (let i = 0; i < 400 && !gs2.roomSpec; i++) window.__adv(1);
  window.__adv(30);
  const pd2 = gs2._b2?.pelletDiag;
  const act = gs2.playerSuperBullets.getChildren().filter((b) => b.active).length;
  // a clean first cast in the new run
  const P2 = gs2.player; P2.superCharge = 4; gs2.input.keyboard.emit('keydown-F', { repeat: false }); window.__adv(1); gs2.input.keyboard.emit('keyup-F', { repeat: false });
  for (let i = 0; i < 120; i++) window.__adv(1);
  return { before, newScene: gs2 !== gs, diagNew: !!pd2 && pd2 !== gs._b2?.pelletDiag, activeAfterRestart: act, firstCast: pd2?.summary() };
});

// a real fight: MIXED sector 6 and SWARM TIDE sector 3, 1500 ticks, a Super every 150 ticks (taps and
// 14-tick touch holds alternating), the hero moving; pellets ending at range near a live enemy counted
for (const [nm, q] of [['fight-mixed6', 'room=hangar&encdbg=mixed&sector=6'], ['fight-swarm3', 'room=hangar&encdbg=swarmTide&sector=3']]) {
  await run(nm, q, () => {
    const gs = window.__gs, P = gs.player;
    const SEG = [[0, 200, 'D'], [200, 420, 'W'], [420, 640, 'A'], [640, 900, 'S'], [900, 1150, 'DW'], [1150, 1500, 'AS']];
    let rangeNear = 0, rangeFar = 0;
    const pd = window.__pd();
    const wasEnd = new Set();
    for (let i = 0; i < 1500; i++) {
      const cur = SEG.find(([a, b]) => i >= a && i < b)[2]; const K = gs.keys; K.A.isDown = cur.includes('A'); K.D.isDown = cur.includes('D'); K.W.isDown = cur.includes('W'); K.S.isDown = cur.includes('S');
      gs.cursors.space.isDown = i % 300 < 220;
      if (i % 150 === 40) { if ((i / 150 | 0) % 2) { window.__charge(); window.__touchDown(); for (let k = 0; k < 14; k++) window.__adv(1); window.__touchUp(); } else window.__tapKey(); }
      window.__adv(1);
      for (const r of pd.recs) if (r.end && !wasEnd.has(r) && r.end.reason === 'range') {
        wasEnd.add(r); const near = gs.enemies.getChildren().some((e) => e.active && e.alive && Math.hypot(e.x - r.end.x, e.y - r.end.y) < (e.cfg?.radius ?? 22) + 40);
        if (near) rangeNear++; else rangeFar++;
      }
    }
    gs.cursors.space.isDown = false; window.__move(0, 0); window.__follow();
    const casts = pd.casts.map((c) => window.__castReport(c.id));
    return { summary: pd.summary(), rangeEndNearEnemy: rangeNear, rangeEndAway: rangeFar,
      casts: casts.map((c) => ({ input: c.input, locks: c.locks, spawned: c.spawned, dir: c.directed, maxDev: c.maxDevFromCentreDeg, merged: c.merged.length, ends: c.ends, contacts: c.contacts, kills: c.kills, occl: `${c.occludedTicks}/${c.liveTicks}` })) };
  });
}
fs.writeFileSync(out, JSON.stringify(results, null, 1));
await browser.close();
