// MUTATION SELF-TEST for the scope ledger: the guard must ACCEPT the pinned open phase and REJECT every kind of
// unpinned change. Runs in a throwaway git worktree (the real tree is never modified): the current src/ and pin file
// are copied in, then each mutant is applied to a fresh copy and judged by openPhaseScope.
// usage: node tests/scope-ledger-selftest.mjs        (exit 1 if the pinned tree is rejected or any mutant passes)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname) + '/';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-selftest-'));
const wt = path.join(tmp, 'wt') + '/';
execSync(`git worktree add --detach ${wt} HEAD -q`, { cwd: ROOT, stdio: 'ignore' });
const reset = () => {
  fs.rmSync(path.join(wt, 'src'), { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'src'), path.join(wt, 'src'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'tests/scope-pins.json'), path.join(wt, 'tests/scope-pins.json'));
  fs.copyFileSync(path.join(ROOT, 'tests/scope-ledger.mjs'), path.join(wt, 'tests/scope-ledger.mjs'));
};
// a mutant that does not change the tree throws: no mutant can pass by silently applying nothing
const edit = (f, fn) => { const p = path.join(wt, f), a = fs.readFileSync(p, 'utf8'), b = fn(a); if (a === b) throw new Error(`mutant did not apply to ${f}`); fs.writeFileSync(p, b); };
const { openPhaseScope } = await import(path.join(ROOT, 'tests/scope-ledger.mjs'));
const pins = () => JSON.parse(fs.readFileSync(path.join(wt, 'tests/scope-pins.json'), 'utf8')).files || {};
// mutants that need an open phase with pins (a pinned line, a pinned new file) report n/a when there is none
const pinnedLine = () => {
  for (const [f, p] of Object.entries(pins())) for (const l of p.added || []) {
    const L = fs.readFileSync(path.join(wt, f), 'utf8').split('\n'), hits = L.flatMap((x, i) => (x.trim() === l ? [i] : []));
    if (hits.length === 1) return { f, i: hits[0] };
  }
  return null;
};
const pinnedNew = () => Object.keys(pins()).find((f) => pins()[f].new) || null;
const MUTANTS = [
  ['unpinned code line (HUD.js)', () => edit('src/systems/HUD.js', (s) => s.replace('  update(time, delta) {', '  update(time, delta) {\n    this._mutant = 1;'))],
  ['a pinned line deleted', () => { const q = pinnedLine(); if (!q) return 'n/a'; edit(q.f, (s) => { const L = s.split('\n'); L.splice(q.i, 1); return L.join('\n'); }); }],
  ['code change in an unpinned file (FX.js)', () => edit('src/systems/FX.js', (s) => s + '\nexport const __mutant = 1;\n')],
  ['comment-only change in a NEVER_PIN file (Enemy.js)', () => edit('src/entities/Enemy.js', (s) => s + '\n// mutant comment\n')],
  ['code change in a NEVER_PIN file (config.js)', () => edit('src/config.js', (s) => s + '\nexport const __MUT = 1;\n')],
  ['B2 package file touched (b2Super.js)', () => edit('src/systems/b2Super.js', (s) => s + '\nexport const __mut = 1;\n')],
  ['new unpinned src file', () => fs.writeFileSync(path.join(wt, 'src/systems/__mutant.js'), 'export const x = 1;\n')],
  ['a pinned new file modified', () => { const f = pinnedNew(); if (!f) return 'n/a'; edit(f, (s) => s + '\nexport const __mut = 1;\n'); }],
  ['comment-only change in an ordinary file (accepted: comments are not code)', () => edit('src/systems/HUD.js', (s) => s + '\n// a comment\n'), true],
];
let bad = 0;
try {
  reset();
  const base = openPhaseScope(wt);
  console.log(`${base.ok ? 'ACCEPTED' : 'REJECTED'}  the pinned open phase as committed — ${base.detail}`);
  if (!base.ok) bad++;
  for (const [name, apply, expectOk] of MUTANTS) {
    reset();
    if (apply() === 'n/a') { console.log(`n/a  ${name}: the open phase has nothing of that kind pinned`); continue; }
    const r = openPhaseScope(wt);
    const right = expectOk ? r.ok : !r.ok;
    if (!right) bad++;
    console.log(`${right ? 'ok  ' : 'BAD '} ${r.ok ? 'ACCEPTED' : 'REJECTED'}  ${name}${r.ok ? '' : ' — ' + r.bad[0]}`);
  }
} finally {
  execSync(`git worktree remove --force ${wt}`, { cwd: ROOT, stdio: 'ignore' });
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(bad ? `\n${bad} WRONG verdict(s)` : '\nall verdicts right');
process.exit(bad ? 1 : 0);
