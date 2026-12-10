// LAB: is the simulation independent of rendering? Same seeded, Date.now-pinned stepped run, once with
// game.step (update + render) and once with game.headlessStep (update only). If the per-tick sim digests agree,
// a non-visual check can run headless (no software rasteriser) and see the same fight. Also measures the cost
// of the unpinned wall clock: two runs with Date.now left alone (the PERF-0 rig's configuration).
// usage: node tests/lab/sim-render-independence.mjs [--cfg=A,E] [--work=fire,super,boss] [--ticks=400]
import { launch, boot, run, firstDiff, CFG, WORK, DEV, opt } from './lab.mjs';

const BASE = String(opt('base', DEV)), TICKS = +opt('ticks', 400);
const cfgs = String(opt('cfg', 'A,E')).split(','), works = String(opt('work', 'fire,super,boss')).split(',');
const browser = await launch();
let bad = 0;
for (const w of works) for (const c of cfgs) {
  const q = [CFG[c].q, WORK[w].enc].filter(Boolean).join('&');
  const R = {};
  for (const mode of ['render', 'sim', 'headless']) {
    const { ctx, page } = await boot(browser, { base: BASE, q });
    const t0 = Date.now();
    R[mode] = await run(page, { kind: w, ticks: TICKS, render: mode, state: true });
    R[mode].ms = Date.now() - t0; R[mode].errs = page.__errs.length; await ctx.close();
  }
  const d = firstDiff(R.render.st, R.sim.st), dh = firstDiff(R.render.st, R.headless.st);
  if (d >= 0) bad++;
  console.log(`${d < 0 ? 'SIM=RENDER' : 'SIM!=RENDER'}  ${c} ${w}: sim ${d < 0 ? 'identical over ' + TICKS + ' ticks' : 'first diff @' + d}; plain headlessStep ${dh < 0 ? 'identical' : 'first diff @' + dh} | kills ${R.render.workload.kills}/${R.sim.workload.kills}/${R.headless.workload.kills} draws ${R.render.workload.draws}/${R.sim.workload.draws}/${R.headless.workload.draws} | render ${R.render.ms}ms, sim ${R.sim.ms}ms (x${(R.render.ms / R.sim.ms).toFixed(1)}), headless ${R.headless.ms}ms | errs ${R.render.errs + R.sim.errs + R.headless.errs}`);
}
await browser.close();
process.exit(bad ? 1 : 0);
