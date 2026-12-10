// PROBE: judge self-consistency. Repeat ONE arm K times (GL digest + per-frame pixels + GL call log at frame F); group runs into variants and,
// for any odd run, say whether its GL stream differs (JS-side) or only its pixels (rasteriser-side).
import fs from 'node:fs';
import { launch, boot, run, CFG, WORK } from '../lab.mjs';
const [C = 'A', kind = 'regen', T = '600', K = '12', flag = '', F = '530', out = ''] = process.argv.slice(2);
const browser = await launch();
const R = [];
const crop = (d) => { const { w, h, data } = d, X0 = 150, X1 = 310, Y0 = 440, Y1 = 640, rows = []; for (let y = Y0; y < Y1; y++) { const yy = h - 1 - y; const r = []; for (let x = X0; x < X1; x++) { const i = (yy * w + x) * 4; r.push(data[i], data[i + 1], data[i + 2]); } rows.push(r); } return rows; };
for (let k = 0; k < +K; k++) {
  const q = [CFG[C].q, WORK[kind].enc, flag].filter(Boolean).join('&');
  const { ctx, page } = await boot(browser, { base: 'http://localhost:4173/', q, glDigest: true });
  const r = await run(page, { kind, ticks: +T, render: true, state: true, gl: true, pixels: true, glLogAt: +F, pxDumpAt: +F });
  R.push({ st: r.st.join(), gl: r.gl, px: r.px, glLog: r.glLog, crop: crop(r.pxDump) });
  await ctx.close();
  process.stdout.write(`run ${k} done\n`);
}
const groups = (f) => { const m = new Map(); R.forEach((r, i) => { const v = f(r); if (!m.has(v)) m.set(v, []); m.get(v).push(i); }); return [...m.values()]; };
console.log('state variants:', JSON.stringify(groups((r) => r.st)));
console.log('GL variants:', JSON.stringify(groups((r) => r.gl.join())));
console.log('pixel variants:', JSON.stringify(groups((r) => r.px.join())));
const fd = (a, b) => { for (let j = 0; j < a.length; j++) if (a[j] !== b[j]) return j; return -1; };
const pxg = groups((r) => r.px.join()); const maj = pxg.sort((a, b) => b.length - a.length)[0][0];
for (let i = 0; i < R.length; i++) {
  if (R[i].px.join() === R[maj].px.join()) continue;
  const fpx = fd(R[maj].px, R[i].px), fgl = fd(R[maj].gl, R[i].gl);
  const diffs = []; for (let y = 0; y < R[i].crop.length; y++) for (let x = 0; x < R[i].crop[y].length; x += 3) { const a = R[maj].crop[y], b = R[i].crop[y]; if (a[x] !== b[x] || a[x + 1] !== b[x + 1] || a[x + 2] !== b[x + 2]) diffs.push({ x: 150 + x / 3, y: 440 + y, maj: a.slice(x, x + 3), odd: b.slice(x, x + 3) }); }
  console.log(`run ${i} odd: first px≠ ${fpx}, first GL≠ ${fgl}; frame ${F} crop diffs: ${diffs.length}`, JSON.stringify(diffs.slice(0, 12)));
  if (fgl >= 0 && R[i].glLog && R[maj].glLog) { const a = R[maj].glLog, b = R[i].glLog; const j = fd(a, b); console.log(`   GL log @${F}: ${a.length} vs ${b.length} calls; first differing call #${j}:`, JSON.stringify(a.slice(Math.max(0, j - 2), j + 3)), ' VS ', JSON.stringify(b.slice(Math.max(0, j - 2), j + 3))); }
}
if (out) fs.writeFileSync(out + '.json', JSON.stringify({ C, kind, T, K, flag, F, runs: R.map((r) => ({ gl: r.gl, px: r.px, crop: r.crop })) }));
await browser.close();
