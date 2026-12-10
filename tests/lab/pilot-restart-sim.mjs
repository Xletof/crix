// PILOT CONVERSION (HANDOVER register #30): smoke-restart's listener contract, on the deterministic lab.
//
// The ORIGINAL (`tests/smoke-restart.mjs`, 16 checks, ~139 s in the last run-all, mostly real-time waits) stays
// the release gate and is not edited. This converts ONE of its contracts — "restarts leave no duplicate handlers"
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
const errs = page.__errs; await ctx.close(); await browser.close();

check(before.tracked > 20, 'listeners are tracked for removal', `${before.tracked} tracked on the first run`);
for (const n of ['enemy-hit', 'enemy-died', 'player-fire', 'player-melee-land', 'boss-died', 'terminal-hacked']) check(after[n] === before[n], `${n} has no duplicate handler after 4 restarts`, `${before[n]} -> ${after[n]}`);
check(after.tracked === before.tracked, 'the tracked-handler list does not grow either', `${before.tracked} -> ${after.tracked}`);
check(alive.advanced >= 3 && alive.running, 'the game loop is still running after the restarts', JSON.stringify(alive));
check(alive.contextLost === false, 'the WebGL context is intact', `contextLost=${alive.contextLost}`);
check(errs.length === 0, 'no exception is thrown across the restarts', errs.slice(0, 2).join(' | '));
for (const c of checks) console.log(`${c.ok ? 'ok  ' : 'FAIL'}  ${c.label}  (${c.detail})`);
const bad = checks.filter((c) => !c.ok).length;
console.log(`\n${bad ? 'FAIL' : 'PASS'}: ${checks.length - bad}/${checks.length} checks${MUT ? ` — mutant ${MUT} planted` : ''} — ${((Date.now() - t0) / 1000).toFixed(1)}s`);
process.exit(bad ? 1 : 0);
