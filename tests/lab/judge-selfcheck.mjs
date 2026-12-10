// LAB SELF-CHECK: are the three judges (sim state, GL stream, pixels) reproducible run to run on ONE build?
// A judge that differs between two identical runs cannot reject a candidate. Run before trusting any A/B.
// usage: node tests/lab/judge-selfcheck.mjs [--base=URL] [--cfg=A,E] [--work=fire] [--ticks=300] [--pixels]
import { launch, boot, run, firstDiff, CFG, WORK, DEV, opt } from './lab.mjs';

const BASE = String(opt('base', DEV)), TICKS = +opt('ticks', 300), PIX = !!opt('pixels', false);
const cfgs = String(opt('cfg', 'A,E')).split(','), works = String(opt('work', 'fire')).split(',');
const browser = await launch();
let bad = 0;
for (const w of works) for (const c of cfgs) {
  const q = [CFG[c].q, WORK[w].enc].filter(Boolean).join('&');
  const R = [];
  for (let rep = 0; rep < 2; rep++) {
    const { ctx, page } = await boot(browser, { base: BASE, q, glDigest: true });
    const t0 = Date.now();
    const r = await run(page, { kind: w, ticks: TICKS, render: true, state: true, gl: true, pixels: PIX });
    r.ms = Date.now() - t0; r.errs = page.__errs; R.push(r); await ctx.close();
  }
  const [a, b] = R;
  const ds = firstDiff(a.st, b.st), dg = firstDiff(a.gl, b.gl), dp = PIX ? firstDiff(a.px, b.px) : -1;
  const ok = ds < 0 && dg < 0 && dp < 0;
  if (!ok) bad++;
  console.log(`${ok ? 'SAME' : 'DIFF'}  ${c} ${w}: state ${ds < 0 ? 'identical' : 'first diff @' + ds}, gl ${dg < 0 ? 'identical' : 'first diff @' + dg + ` (calls ${a.glCalls[dg]} vs ${b.glCalls[dg]})`}${PIX ? `, pixels ${dp < 0 ? 'identical' : 'first diff @' + dp}` : ''} | gl calls/frame ${(a.glCalls.reduce((x, y) => x + y, 0) / a.glCalls.length).toFixed(0)} | kills ${a.workload.kills}/${b.workload.kills} draws ${a.workload.draws}/${b.workload.draws} | ${a.ms}ms, ${b.ms}ms | errs ${a.errs.length + b.errs.length}${a.labErr ? ' LABERR ' + a.labErr : ''}`);
}
await browser.close();
process.exit(bad ? 1 : 0);
