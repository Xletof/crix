// PERF-0 report: re-reads the JSON records `diag-perf0.mjs --out=` wrote and prints robust per-cell
// statistics as markdown tables. No browser, no game: it only summarises what was measured.
//
//   node tests/perf0-report.mjs docs/evidence/perf-0/raw/ladder [more dirs...]
//
// Why robust statistics: in STEPPED mode the software rasteriser back-pressures the main thread in rare
// 0.3-1.1 s blocks that land in whichever phase issues the blocking GL call (usually render, sometimes
// update). Means are dominated by those blocks. The CPU columns therefore use medians and a 90% trimmed
// mean of (update + render) per frame; hitches (frames whose update alone exceeds 50 ms) are counted
// separately, with their tick.
import fs from 'node:fs';
import path from 'node:path';

const q = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const tmean = (a, k) => { const s = [...a].sort((x, y) => x - y).slice(0, Math.max(1, Math.floor(k * a.length))); return s.reduce((x, y) => x + y, 0) / s.length; };
const f = (v, d = 1) => (v == null || Number.isNaN(v) ? '-' : (+v).toFixed(d));

export function robust(r) {
  const u = r.series.upd, n = r.series.ren, c = u.map((x, i) => x + n[i]);
  const hitch = u.map((x, i) => [i, x]).filter(([, x]) => x > 50);
  const tk = r.series.texKB || [];
  return { texMaxKB: tk.length ? Math.max(...tk) : null, texMaxAt: tk.length ? tk.indexOf(Math.max(...tk)) : null, updP50: q(u, 0.5), renP50: q(n, 0.5), cpuP50: q(c, 0.5), cpuT90: tmean(c, 0.9), cpuP90: q(c, 0.9), hitches: hitch.length, hitchAt: hitch.map(([i, x]) => `${i}:${x.toFixed(0)}`).join(' '), stepMean: r.step.mean };
}

const dirs = process.argv.slice(2);
for (const d of dirs) {
  const files = fs.readdirSync(d).filter((x) => x.endsWith('.json')).sort();
  console.log(`\n### ${d}\n`);
  console.log('| cell | CPU p50 ms | CPU trim90 | upd p50 | ren p50 | hitches (upd>50ms @tick:ms) | step mean (incl. stalls) | draw/f | blend/f | tex KB/f | audio nodes/f | alloc KB/f | GC drops | objs | visible | ADD | Graphics | particles | enemies (peak) | kills | rounds | max tex upload in one frame KB @tick |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const x of files) {
    const r = JSON.parse(fs.readFileSync(path.join(d, x)));
    const b = robust(r), g = r.gl, k = r.counts, w = r.workload;
    console.log(`| ${x.replace('.json', '')} | ${f(b.cpuP50, 2)} | ${f(b.cpuT90, 2)} | ${f(b.updP50, 2)} | ${f(b.renP50, 2)} | ${b.hitches}${b.hitches ? ' (' + b.hitchAt + ')' : ''} | ${f(b.stepMean)} | ${f(g.draw)} | ${f(g.blend)} | ${f(g.texBytes / 1024, 0)} | ${f(g.aNodes, 2)} | ${f(r.heap.allocMBperFrame * 1024, 0)} | ${r.heap.gcDrops} | ${f(k.objs, 0)} | ${f(k.vis, 0)} | ${f(k.add, 0)} | ${f(k.gfx, 0)} | ${f(k.parts, 0)} | ${f(k.enemies, 1)} (${w.peakEnemies}) | ${w.kills} | ${w.rounds ?? '-'} | ${b.texMaxKB == null ? '-' : b.texMaxKB + ' @' + b.texMaxAt} |`);
  }
}
