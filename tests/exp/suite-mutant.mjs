// NEGATIVE CONTROLS FOR A BROWSER SUITE: run a suite file against the working tree and against deliberately broken
// copies of it (tests/lab/src-mutants.mjs), each on its own owned dev server on :5173, identity-checked (EFI-2).
// A repaired assertion must pass on the real game AND fail on the mutant that breaks its contract.
//
//   node tests/exp/suite-mutant.mjs --suite=tests/smoke-arcgrenade.mjs --mutants=none,captain-keeps-field[,…]
//        [--reps=1] [--out=dir]
// `none` is the unmodified working tree (a private copy of it, like every mutant). --suite may be any file (e.g. an older version of the suite saved
// elsewhere), so an old and a repaired assertion can be compared on the same builds.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { REPO, startDevServer, requireIdentity, makePatchedTree, refuse } from './identity.mjs';
import { hashTree } from './tree-hash.mjs';
import { SRC_MUTANTS } from '../lab/src-mutants.mjs';

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const suite = path.resolve(arg('suite', '')); if (!fs.existsSync(suite)) refuse(`--suite=<file> not found: ${suite}`);
const names = String(arg('mutants', 'none')).split(',').filter(Boolean);
const reps = +arg('reps', 1), out = arg('out', null), SUITE_MS = +arg('suite-timeout', 25) * 60000;
// --inpage=<name>: also plant an IN-PAGE mutant (tests/lab/mutants.mjs) into the unedited suite through
// tests/lab/mutant-hook.mjs, on every arm (use with --mutants=none to test only the in-page mutant)
const INPAGE = arg('inpage', null);
if (out) fs.mkdirSync(out, { recursive: true });
for (const n of names) if (n !== 'none' && !SRC_MUTANTS[n]) refuse(`unknown mutant ${n}`);

const runSuite = () => new Promise((ok) => {
  const t0 = Date.now();
  const nodeArgs = INPAGE ? ['--import', path.join(REPO, 'tests/lab/mutant-hook.mjs'), suite] : [suite];
  const child = spawn(process.execPath, nodeArgs, { stdio: ['ignore', 'pipe', 'pipe'], detached: true, cwd: REPO, env: { ...process.env, ...(INPAGE ? { CRIX_MUTANT: INPAGE } : {}) } });
  let text = '', timedOut = false;
  const kill = () => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} };
  const wd = setTimeout(() => { timedOut = true; kill(); }, SUITE_MS);
  child.stdout.on('data', (d) => { text += d; }); child.stderr.on('data', (d) => { text += d; });
  child.on('close', (code) => { clearTimeout(wd); kill(); ok({ code: timedOut ? 124 : code, secs: Math.round((Date.now() - t0) / 1000), text }); });
});

const rows = [];
for (let r = 1; r <= reps; r++) for (const n of names) {
  // every arm, `none` included, runs on a private COPY of the tree taken now: an edit to the repository during a
  // long A/B cannot reach a running arm (the copy's hash is checked before and after the suite)
  const tree = makePatchedTree(n, n === 'none' ? [] : SRC_MUTANTS[n].patches);
  try {
    const srcHash = hashTree(tree.dir).hash;
    const dev = await startDevServer({ root: tree.dir, port: 5173 });
    try {
      await requireIdentity(dev.url, { root: tree.dir, srcHash, fresh: true });
      const res = await runSuite();
      await requireIdentity(dev.url, { root: tree.dir, srcHash, fresh: true });
      const fails = res.text.split('\n').filter((l) => /^\s+FAIL\s/.test(l)).map((l) => l.trim().slice(0, 150));
      const last = res.text.trimEnd().split('\n').filter((l) => /^(PASS|FAIL)/.test(l)).pop() || res.text.trimEnd().split('\n').pop();
      rows.push({ rep: r, mutant: n, srcHash: srcHash.slice(0, 12), code: res.code, secs: res.secs, fails, last: (last || '').slice(0, 160) });
      console.log(`rep ${r} ${(INPAGE ? `${n}+inpage:${INPAGE}` : n).padEnd(22)} rc=${res.code} ${res.secs}s ${(last || '').slice(0, 120)}`);
      for (const f of fails) console.log(`      ${f}`);
      if (out) fs.writeFileSync(path.join(out, `${path.basename(suite, '.mjs')}-${n}-${r}.txt`), res.text);
    } finally { await dev.close(); }
  } finally { tree.remove(); }
}
if (out) fs.writeFileSync(path.join(out, `${path.basename(suite, '.mjs')}-summary.json`), JSON.stringify({ suite, rows }, null, 2));
