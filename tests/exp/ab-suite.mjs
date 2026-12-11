// A/B a browser suite between the working tree and an older commit, with both builds PROVEN (EFI-2 W0).
//
// The smoke suites hard-code the dev server on :5173, so the two builds cannot be served at once. This runner
// alternates them, one owned in-process server at a time, in interleaved order (H B B H H B …) so drift in machine
// load falls on both sides. Before each run it proves what :5173 serves (root + content hash + fresh); after each
// run it proves it again. It replaces hand-written shell loops like the one that once measured HEAD as "base".
//
// By default both sides run the CURRENT test file (only the game differs). If the suite file differs between the two
// trees the run is refused unless --suite-from=current|rev says which one to use.
//
//   node tests/exp/ab-suite.mjs --rev=feaca08 --suite=smoke-arcgrenade[,smoke-captel] [--reps=3] [--out=dir]
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { REPO, git, resolveRev, startDevServer, requireIdentity, repoState, refuse } from './identity.mjs';
import { hashTree } from './tree-hash.mjs';

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const rev = arg('rev'); if (!rev) refuse('--rev=<commit> is required');
const suites = String(arg('suite', '')).split(',').filter(Boolean); if (!suites.length) refuse('--suite=<name>[,<name>] is required');
const reps = +arg('reps', 1), from = arg('suite-from', null), SUITE_MS = +arg('suite-timeout', 25) * 60000;
const out = arg('out', null); if (out) fs.mkdirSync(out, { recursive: true });

const sha = resolveRev(rev);
const head = repoState();
const wt = fs.mkdtempSync(path.join(REPO, 'tests/lab/.artifacts/.ab-'));
fs.rmSync(wt, { recursive: true });
git(['worktree', 'add', '--detach', '--force', wt, sha]);
fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(wt, 'node_modules'));
const sides = {
  head: { root: REPO, label: `working tree (HEAD ${head.head.slice(0, 12)}${head.dirty ? ' + changes' : ''})`, srcHash: head.srcHash },
  base: { root: wt, label: `${rev} (${sha.slice(0, 12)})`, srcHash: hashTree(wt).hash },
};
if (sides.head.srcHash === sides.base.srcHash) refuse(`${rev} has the same source as the working tree: nothing to compare`);
for (const s of suites) {
  const a = fs.readFileSync(path.join(REPO, 'tests', `${s}.mjs`), 'utf8');
  let b = null; try { b = fs.readFileSync(path.join(wt, 'tests', `${s}.mjs`), 'utf8'); } catch {}
  if (a !== b && !from) refuse(`${s}.mjs differs between the working tree and ${rev}: say which to run with --suite-from=current|rev`);
}
const suitePath = (side, s) => path.join(from === 'rev' && side === 'base' ? wt : REPO, 'tests', `${s}.mjs`);

function runSuite(file) {
  return new Promise((ok) => {
    const t0 = Date.now();
    const child = spawn(process.execPath, [file], { stdio: ['ignore', 'pipe', 'pipe'], detached: true, cwd: path.dirname(path.dirname(file)) });
    let text = '', timedOut = false;
    const kill = () => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} };
    const wd = setTimeout(() => { timedOut = true; kill(); }, SUITE_MS);
    child.stdout.on('data', (d) => { text += d; }); child.stderr.on('data', (d) => { text += d; });
    child.on('close', (code) => { clearTimeout(wd); kill(); ok({ code: timedOut ? 124 : code, secs: Math.round((Date.now() - t0) / 1000), text }); });
  });
}

const log = [];
console.log(`A/B ${suites.join(',')} × ${reps}: head = ${sides.head.label}; base = ${sides.base.label}`);
try {
  for (let r = 0; r < reps; r++) {
    const order = r % 2 === 0 ? ['head', 'base'] : ['base', 'head'];
    for (const side of order) {
      const S = sides[side];
      const dev = await startDevServer({ root: S.root, port: 5173 });
      try {
        const idn = await requireIdentity(dev.url, { root: S.root, srcHash: S.srcHash, fresh: true });
        for (const s of suites) {
          const res = await runSuite(suitePath(side, s));
          await requireIdentity(dev.url, { root: S.root, srcHash: S.srcHash, fresh: true });   // unchanged during the run
          const last = res.text.trimEnd().split('\n').filter((l) => /^(PASS|FAIL)/.test(l)).pop() || res.text.trimEnd().split('\n').pop() || '';
          const rec = { rep: r + 1, side, suite: s, code: res.code, secs: res.secs, last: last.slice(0, 160), server: { root: idn.root, srcHash: idn.srcHash, startedAt: idn.startedAt } };
          log.push(rec);
          console.log(`rep ${rec.rep} ${side.padEnd(4)} ${s} rc=${rec.code} ${rec.secs}s ${rec.last}`);
          if (out) fs.writeFileSync(path.join(out, `${side}-${s}-${rec.rep}.txt`), res.text);
        }
      } finally { await dev.close(); }
    }
  }
} finally {
  try { git(['worktree', 'remove', '--force', wt]); } catch {}
  fs.rmSync(wt, { recursive: true, force: true });
}
const tally = {};
for (const x of log) { const k = `${x.suite} ${x.side}`; tally[k] = tally[k] || { pass: 0, n: 0 }; tally[k].n++; if (x.code === 0) tally[k].pass++; }
console.log('\n' + Object.entries(tally).map(([k, v]) => `${k.padEnd(34)} ${v.pass}/${v.n} pass`).join('\n'));
if (out) fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify({ rev, sha, head: head.head, dirty: head.dirty, sides, log, tally }, null, 2));
