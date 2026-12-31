// POOL: suites by N workers off one queue, a line per result in OUT, each suite's full output in OUT.<name>.
//   node tests/rigs/pool.mjs 3 /tmp/full.txt smoke-carry:--part=gun smoke-zones ...      (names as in tests/run-all.mjs)
// Three at a time is the most four cores bear, and even that fails load-sensitive suites: rerun each failure alone, then on the previous build.
import { spawn } from 'node:child_process'; import { appendFileSync, writeFileSync } from 'node:fs';
const [, , N, out, ...q] = process.argv; writeFileSync(out, ''); const t00 = Date.now();
const work = async () => { while (q.length) { const it = q.shift(), [name, ...args] = it.split(':'), t0 = Date.now(); await new Promise((r) => { let o = ''; const c = spawn('node', [`tests/${name}.mjs`, ...args], { cwd: new URL('../..', import.meta.url).pathname }), k = setTimeout(() => { o += '\nTIMEOUT'; c.kill('SIGKILL'); }, 20 * 60e3); c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => (o += d)); c.on('close', (code) => { clearTimeout(k); writeFileSync(`${out}.${it.replace(/[^\w=-]/g, '_')}`, o); appendFileSync(out, `${code === 0 ? 'ok  ' : 'FAIL'} ${it} ${((Date.now() - t0) / 1000).toFixed(0)}s ${o.trim().split('\n').pop().slice(0, 160)}\n`); r(); }); }); } };
await Promise.all(Array.from({ length: +N }, work)); appendFileSync(out, `DONE ${((Date.now() - t00) / 1000).toFixed(0)}s\n`);
