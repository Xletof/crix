// PROBE: pre-fight wall-clock leak. Arms run the same build and flags and differ ONLY in how long the title screen ran
// on the real rAF loop before stepping began (titleWaitMs). Any GL / pixel / state difference is a leak of wall-clock
// time into the stepped run. Found the frozen game.loop (fixed in lab.mjs); evidence docs/evidence/efi/raw/render-variance/.
// usage: node tests/lab/probes/titlewait.mjs [CFG=E] [KIND=fire] [TICKS=560] [ARMS=0,4000,0,4000] [F0=515] [F1=545] [OUT.json]
// Same build and flags; arms differ ONLY in how long the title screen ran in real time before stepping began.
import fs from 'node:fs';
import { launch, boot, run, CFG, WORK } from '../lab.mjs';
const [C = 'E', kind = 'fire', T = '560', arms = '0,4000,0,4000', F0 = '515', F1 = '545', OUT = ''] = process.argv.slice(2);
const browser = await launch();
const R = [];
for (const w of arms.split(',').map(Number)) {
  const q = [CFG[C].q, WORK[kind].enc].filter(Boolean).join('&');
  const { ctx, page } = await boot(browser, { base: 'http://localhost:4173/', q, glDigest: true, titleWaitMs: w });
  const loopFrame = await page.evaluate(() => window.__G.loop.frame);
  const r = await run(page, { kind, ticks: +T, render: true, state: true, gl: true, pixels: true, glLogAt: [+F0, +F1] });
  R.push({ w, st: r.st.join(), gl: r.gl, px: r.px, logs: r.glLogs, loopFrame, tex: await page.evaluate(() => Object.keys(window.__G.textures.list).length) });
  await ctx.close();
  const a = R[0], b = R[R.length - 1];
  const fgl = a.gl.findIndex((h, i) => h !== b.gl[i]), fpx = a.px.findIndex((h, i) => h !== b.px[i]);
  console.log(`arm titleWait=${w}ms (title ran ${loopFrame} real frames, ${b.tex} textures at end): vs arm0 state ${a.st === b.st ? '=' : '≠'} GL first≠ ${fgl} px first≠ ${fpx}`);
  if (fgl >= 0 && a.logs[fgl] && b.logs[fgl]) {
    const x = a.logs[fgl], y = b.logs[fgl]; const hsh = (c) => (c || '').split(' ')[0], txt = (c) => (c || '').slice((c || '').indexOf(' ') + 1);
    let j = 0; while (j < x.length && hsh(x[j]) === hsh(y[j])) j++;   // first call whose cumulative hash differs: it carried different data
    console.log(`   frame ${fgl}: ${x.length} vs ${y.length} calls; first differing call #${j}`);
    for (let k = Math.max(0, j - 3); k < Math.min(Math.max(x.length, y.length), j + 5); k++) console.log(`     ${k === j ? '>>' : '  '} arm0: ${txt(x[k]).slice(0, 200)}\n        this: ${txt(y[k]).slice(0, 200)}`);
  }
}
if (OUT) fs.writeFileSync(OUT, JSON.stringify(R.map((r) => ({ w: r.w, gl: r.gl, px: r.px, logs: r.logs }))));
await browser.close();
