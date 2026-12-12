// COVERAGE MAP COLLECTOR for impact selection (HANDOVER register #30).
//
// Runs suites sequentially, each under tests/impact/cov-hook.mjs (V8 precise coverage of /src/ modules, function
// granularity), then resolves every function each suite EXECUTED to a [start,end] span in the committed source of
// its file. Writes tests/impact/coverage-map.json: per file, the distinct executed spans with a bitmask of the
// suites that executed each one, plus each suite's exit code and wall time (so one collection is also a timed
// sequential run of the same suites). The suites themselves are untouched; run-all.mjs is untouched.
//
// Requirements: a CLEAN tree (src/ identical to HEAD), because spans are resolved against HEAD's files, and a FREE
// :5173. Since EFI-2 the collector starts its own dev server on :5173 inside this process (tests/exp/identity.mjs:
// it refuses a port that is already taken, and dies with the collector) and proves, before and after EVERY suite,
// that it serves this tree's exact source and that nothing changed since it started; otherwise it stops with
// exit 3 and the map is not written for that suite. Each suite runs in its own process group, killed as a group.
// Load-sensitive like run-all: run it alone.
//
// usage: node tests/impact/collect.mjs [--suites=run-all|phase|all] [--only=a,b] [--out=tests/impact/coverage-map.json]
//                                       [--timeout-min=30] [--merge]   (--merge: union into an existing map of the
//                                       same commit, e.g. a second collection run to catch nondeterministic paths)
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { startDevServer, requireIdentity, repoState, spawnGroup, REPO, IdentityError } from '../exp/identity.mjs';

// An identity refusal stops the collection with exit 3, before any further suite runs or the map is written.
const must = (p) => p.catch((e) => { if (!(e instanceof IdentityError)) throw e; console.error(`\nREFUSED: ${e.message}`); process.exit(3); });

const ROOT = path.resolve(new URL('../..', import.meta.url).pathname);
const opt = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : (process.argv.includes(`--${k}`) ? true : d); };
const sh = (c) => execSync(c, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 }).trim();
const DEV = 'http://localhost:5173';

export function universe(kind = 'run-all') {
  const ra = fs.readFileSync(path.join(ROOT, 'tests/run-all.mjs'), 'utf8');
  const runAll = [...ra.slice(ra.indexOf('const TESTS = ['), ra.indexOf('];', ra.indexOf('const TESTS = ['))).matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]);
  const sc = fs.readFileSync(path.join(ROOT, 'tests/scope-sections.mjs'), 'utf8');
  const phase = [...new Set([...sc.slice(sc.indexOf('export const SECTIONS'), sc.indexOf('];', sc.indexOf('export const SECTIONS'))).matchAll(/'(smoke-[a-z0-9-]+)'/g)].map((m) => m[1]))];
  return kind === 'phase' ? phase : kind === 'all' ? [...runAll, ...phase] : runAll;
}

const sha12 = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);

if (import.meta.url === `file://${process.argv[1]}`) {
  const OUT = path.resolve(ROOT, String(opt('out', 'tests/impact/coverage-map.json')));
  const KIND = String(opt('suites', 'run-all'));
  const ONLY = opt('only', null);
  const TMO = +opt('timeout-min', 30) * 60000;
  const U = universe(KIND);
  const chosen = ONLY ? U.filter((t) => String(ONLY).split(',').some((o) => t === o || t.includes(o))) : U;

  // a clean tree, so spans resolve against HEAD's committed files
  const dirty = sh('git status --porcelain -- src index.html vite.config.js package.json');
  if (dirty) { console.error(`REFUSED: src/ (or the app config) differs from HEAD; the map must describe a commit:\n${dirty}`); process.exit(2); }
  if (path.resolve(REPO) !== path.resolve(ROOT)) { console.error(`REFUSED: identity module root ${REPO} is not ${ROOT}`); process.exit(2); }
  const state = repoState();
  const dev = await must(startDevServer({ root: ROOT, port: 5173 }));   // refuses (exit 3) if :5173 is taken
  const want = { srcHash: state.srcHash, root: ROOT, fresh: true };
  const identity = await must(requireIdentity(DEV + '/', want));
  console.log(`[collect] dev server on :5173 serves ${ROOT} src ${String(identity.srcHash).slice(0, 12)} (HEAD ${state.head.slice(0, 12)}, clean)`);

  const commit = sh('git rev-parse HEAD');
  let map = { version: 1, commit, srcHash: state.srcHash, built: new Date().toISOString(), universeKind: KIND, universe: U, runs: 0, suites: {}, files: {} };
  if (opt('merge', false) && fs.existsSync(OUT)) {
    const prev = JSON.parse(fs.readFileSync(OUT, 'utf8'));
    if (prev.commit !== commit) { console.error(`REFUSED --merge: existing map is for ${prev.commit.slice(0, 7)}, HEAD is ${commit.slice(0, 7)}`); process.exit(2); }
    map = prev;
  }
  map.runs++;
  const idx = (name) => { let i = map.universe.indexOf(name); if (i < 0) { map.universe.push(name); i = map.universe.length - 1; } return i; };
  const setBit = (hex, i) => (BigInt('0x' + (hex || '0')) | (1n << BigInt(i))).toString(16);

  // committed text of each src file at HEAD (spans are offsets into these strings)
  const rawCache = new Map();
  const raw = (f) => { if (!rawCache.has(f)) { try { rawCache.set(f, execSync(`git show HEAD:${f}`, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] })); } catch (_) { rawCache.set(f, null); } } return rawCache.get(f); };
  const servedCache = new Map();
  const served = async (url) => { if (!servedCache.has(url)) { const r = await fetch(url); servedCache.set(url, r.ok ? await r.text() : null); } return servedCache.get(url); };

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'crix-cov-'));
  const logDir = path.join(path.dirname(OUT), 'logs'); fs.mkdirSync(logDir, { recursive: true });
  const save = () => fs.writeFileSync(OUT, JSON.stringify(map));
  let stats = { fns: 0, mapped: 0 };
  for (const name of chosen) {
    const rawFile = path.join(tmp, `${name}.json`);
    const t0 = Date.now();
    process.stdout.write(`${name.padEnd(28)} … `);
    await must(requireIdentity(DEV + '/', want));   // before: still this tree, unchanged
    const code = await new Promise((resolve) => {
      const g = spawnGroup(process.execPath, ['--import', path.join(ROOT, 'tests/impact/cov-hook.mjs'), path.join(ROOT, 'tests', `${name}.mjs`)], { cwd: ROOT, env: { ...process.env, CRIX_COV_RAW: rawFile }, stdio: ['ignore', 'pipe', 'pipe'] });
      const log = fs.createWriteStream(path.join(logDir, `${name}.txt`)); g.child.stdout.pipe(log); g.child.stderr.pipe(log);
      let timedOut = false;
      const k = setTimeout(() => { timedOut = true; g.stop(1000); }, TMO);
      g.done.then(({ code: cd }) => { clearTimeout(k); g.stop(500).catch(() => {}); resolve(timedOut ? 'timeout' : cd); });
    });
    await must(requireIdentity(DEV + '/', want));   // after: the suite measured this tree, and the tree did not move
    const secs = Math.round((Date.now() - t0) / 1000);
    const cov = fs.existsSync(rawFile) ? JSON.parse(fs.readFileSync(rawFile, 'utf8')) : { pages: 0, scripts: {} };
    const i = idx(name);
    let fns = 0, mapped = 0, tops = 0;
    for (const [url, spans] of Object.entries(cov.scripts)) {
      const f = 'src/' + url.split('/src/')[1];
      const src = await served(url), rf = raw(f);
      if (!map.files[f]) map.files[f] = { blob: rf === null ? null : sh(`git rev-parse HEAD:${f}`), spans: {}, unmapped: '0' };
      const F = map.files[f];
      // The dev server appends an inline `//# sourceMappingURL=` comment to every module and rewrites its import
      // lines, so the module's TOP-LEVEL range (0 → end of the served text) can never be found in the committed
      // file. Before EFI-2's fix it was counted as an unlocated function: every suite was then "conservatively"
      // selected for every file it loaded, and every selection was ALL (raw/w6/validate.txt, first run). The
      // top-level range is not a function that can contain a hunk inside a function: select.mjs sends every change
      // outside all functions to ALL anyway. It is recorded as "module loaded" (F.top) and never as a span.
      const body = src ? src.replace(/\n?\/\/# sourceMappingURL=[^\n]*\s*$/, '') : null;
      for (const s of spans) {
        const [a, b] = s.split(':').map(Number); fns++;
        if (body && a === 0 && b >= body.length) { F.top = setBit(F.top, i); mapped++; tops++; continue; }
        const text = src ? src.slice(a, b) : null;
        // locate the executed function's text in the committed file; every occurrence counts (conservative)
        let at = -1, hits = 0;
        if (text && rf) for (let p = rf.indexOf(text); p >= 0; p = rf.indexOf(text, p + 1)) { const key = `${p}:${p + text.length}`; F.spans[key] = setBit(F.spans[key], i); hits++; at = p; }
        if (hits) mapped++; else F.unmapped = setBit(F.unmapped, i);   // e.g. a function whose served text was rewritten
      }
    }
    stats.fns += fns; stats.mapped += mapped;
    const summary = (fs.readFileSync(path.join(logDir, `${name}.txt`), 'utf8').trimEnd().split('\n').filter(Boolean).pop() || '').slice(0, 160);
    const prev = map.suites[name];
    map.suites[name] = { exit: code, secs, pages: cov.pages, covErrors: cov.errors || 0, fns, mapped, modules: tops, summary, runs: (prev?.runs || 0) + 1, exits: [...(prev?.exits || []), code] };
    save();
    console.log(`${code === 0 ? 'PASS' : code === 'timeout' ? 'TIMEOUT' : 'FAIL'}  ${secs}s  pages ${cov.pages}  functions ${fns} (${fns ? Math.round(100 * mapped / fns) : 0}% located in HEAD; ${tops} module bodies, ${fns - mapped} unlocated)`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  await dev.close();
  const failed = chosen.filter((n) => map.suites[n].exit !== 0);
  console.log(`\n${chosen.length - failed.length}/${chosen.length} suites exited 0 under coverage${failed.length ? ' — not 0: ' + failed.join(', ') : ''}`);
  console.log(`functions executed: ${stats.fns}, located in HEAD's files: ${stats.mapped} (${stats.fns ? (100 * stats.mapped / stats.fns).toFixed(1) : 0}%). Map: ${path.relative(ROOT, OUT)}`);
}
