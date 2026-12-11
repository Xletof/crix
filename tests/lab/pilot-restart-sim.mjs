// PILOT CONVERSION (HANDOVER register #30): smoke-restart's listener contract, on the deterministic lab.
//
// The ORIGINAL (`tests/smoke-restart.mjs`, 16 checks, ~139 s in the last run-all, mostly real-time waits) stays
// the release gate and is not edited. EFI-2 W5 added its remaining five checks (kill scoring, medals after a
// restart), so the conversion now covers all 16. This converts — "restarts leave no duplicate handlers"
// (re-proven by 13 B2 suites) — to stepped, seeded execution:
//   same restart path   gs.scene.start('Game') from the Game scene, four times (hammering RETRY)
//   same measurement    listenerCount of the six events smoke-restart names, and the tracked-handler list
//   same assertions     the counts after 4 restarts equal the counts on the first run; tracked > 20; no page error;
//                       the loop still advances
// Its 1.4 s waits become 84 stepped ticks. Mutation proof: `--mutant=<name>` plants an in-page mutant
// (tests/lab/mutants.mjs); the same mutant is planted into the original with tests/lab/mutant-hook.mjs. Both must
// fail on it and pass without it (docs/evidence/efi/raw/pilot-restart/).
// usage: node tests/lab/pilot-restart-sim.mjs [--base=http://localhost:5173/] [--mutant=stale-enemy-hit]
import { launch, boot, DEV, opt } from './lab.mjs';
import { MUTANTS } from './mutants.mjs';

const BASE = String(opt('base', DEV)), MUT = opt('mutant', null);
const t0 = Date.now();
const checks = []; const check = (ok, label, detail) => checks.push({ ok, label, detail });
const browser = await launch();
const { ctx, page } = await boot(browser, { base: BASE, q: '', protos: MUT ? [[MUTANTS[MUT], {}]] : [] });
const count = () => page.evaluate(() => {
  const gs = window.__G.scene.getScene('Game'); const out = {};
  for (const n of ['enemy-hit', 'enemy-died', 'player-fire', 'player-melee-land', 'boss-died', 'terminal-hacked']) out[n] = gs.events.listenerCount(n);
  out.tracked = (gs._ownEvents || []).length; return out;
});
await page.evaluate(() => { for (let i = 0; i < 120; i++) window.__step(); });
const before = await count();
// EFI-2 W5: the original's medal precondition — a medal BEFORE the restarts, so the lazy medal Text exists in the run
// that gets torn down (300 ms there = 18 ticks here)
await page.evaluate(() => { window.__G.scene.getScene('Game').events.emit('score-medal', 'ARENA CLEAR', 400, '#ffd040'); for (let i = 0; i < 18; i++) window.__step(); });
const alive = await page.evaluate(() => {
  const g = window.__G;
  for (let k = 0; k < 4; k++) {
    g.scene.getScene('Game').scene.start('Game');
    for (let i = 0; i < 600 && !g.scene.getScene('Game')?.player; i++) window.__step();
    for (let i = 0; i < 84; i++) window.__step();     // smoke-restart waits 1400 ms after each restart
  }
  const f0 = g.loop.frame; for (let i = 0; i < 5; i++) window.__step();
  return { advanced: g.loop.frame - f0, running: !!g.scene.getScene('Game')?.sys.isActive(), contextLost: g.renderer.gl.isContextLost() };
});
const after = await count();
// EFI-2 W5 — the original's five remaining checks, stepped. Medals after the restarts (its 600 ms = 36 ticks).
const medals = await page.evaluate(() => {
  const gs = window.__G.scene.getScene('Game');
  // a throw out of the HUD's medal handler (the original bug: setText on a destroyed Text) is recorded, not fatal,
  // so it fails these checks by name instead of aborting the script
  let err = null;
  try {
    gs.events.emit('score-medal', 'FLAWLESS', 500, '#ffd040');
    gs.events.emit('score-medal', 'FAST CLEAR', 250, '#40ff90');
    gs.events.emit('show-combo', 7);
    for (let i = 0; i < 36; i++) window.__step();
  } catch (e) { err = String(e).slice(0, 120); }
  const hud = window.__G.scene.getScene('HUD');
  const alive = !err && !!hud._medalText?.active && !!hud._medalText?.canvas;
  return { medalAlive: alive, medalText: err ? null : (hud._medalText?.text ?? null), queueDraining: !err && hud._medalShowing === true, err };
});
// One kill pays one kill's score and fires one death event (its 1400 ms + 400 ms = 84 + 24 ticks). The room and the
// score table are read from the dev server's modules, as the original does.
const kill = await page.evaluate(async () => {
  const gs = window.__G.scene.getScene('Game');
  const { ROOMS } = await import('/src/data/rooms.js');
  const { SCORE } = await import('/src/config.js');
  gs.loadRoom(ROOMS[0]);
  for (let i = 0; i < 84; i++) window.__step();
  let deaths = 0; const onDeath = () => deaths++;
  gs.events.on('enemy-died', onDeath);
  gs.runScore = 0; gs._comboCount = 0; gs._lastKillTime = -99999;
  const victim = gs.enemies.getChildren().find((e) => e.alive);
  const type = victim?.enemyType;
  victim.damage(999999);
  for (let i = 0; i < 24; i++) window.__step();
  gs.events.off('enemy-died', onDeath);
  return { type, deaths, scored: gs.runScore, expected: SCORE.points[type] ?? SCORE.points.grunt };
});
const errs = page.__errs; await ctx.close(); await browser.close();

check(before.tracked > 20, 'listeners are tracked for removal', `${before.tracked} tracked on the first run`);
for (const n of ['enemy-hit', 'enemy-died', 'player-fire', 'player-melee-land', 'boss-died', 'terminal-hacked']) check(after[n] === before[n], `${n} has no duplicate handler after 4 restarts`, `${before[n]} -> ${after[n]}`);
check(after.tracked === before.tracked, 'the tracked-handler list does not grow either', `${before.tracked} -> ${after.tracked}`);
check(alive.advanced >= 3 && alive.running, 'the game loop is still running after the restarts', JSON.stringify(alive));
check(alive.contextLost === false, 'the WebGL context is intact', `contextLost=${alive.contextLost}`);
check(kill.deaths === 1, 'a kill fires exactly one enemy-died', `${kill.deaths} events`);
check(kill.scored === kill.expected, 'a kill scores exactly once', `${kill.scored} vs ${kill.expected} for ${kill.type}`);
check(medals.medalAlive, 'a medal after a restart draws onto a LIVE text object', JSON.stringify(medals));
check(!!medals.medalText && medals.medalText.includes('FLAWLESS'), 'and shows the medal that was awarded', `${medals.medalText}`);
check(medals.queueDraining, 'and the medal queue is still draining, not stranded', JSON.stringify(medals));
check(errs.length === 0, 'no exception is thrown across the restarts', errs.slice(0, 2).join(' | '));
for (const c of checks) console.log(`${c.ok ? 'ok  ' : 'FAIL'}  ${c.label}  (${c.detail})`);
const bad = checks.filter((c) => !c.ok).length;
console.log(`\n${bad ? 'FAIL' : 'PASS'}: ${checks.length - bad}/${checks.length} checks${MUT ? ` — mutant ${MUT} planted` : ''} — ${((Date.now() - t0) / 1000).toFixed(1)}s`);
process.exit(bad ? 1 : 0);
