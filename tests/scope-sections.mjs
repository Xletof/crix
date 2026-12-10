// TIER 1 — EVERY FROZEN-SCOPE CONTRACT IN SECONDS. Runs only the scope / frozen-file section of each phase suite
// (git checks; no game boot), in parallel, plus the open-phase ledger and the Enemy.js guard. The full suites still
// run these sections too; this is the same code, selected with each suite's own --only flag.
//
//   node tests/scope-sections.mjs                 run every scope section on this tree
//   node tests/scope-sections.mjs --mutants       END-TO-END MUTATION CHECK: in a throwaway worktree holding this
//                                                 tree, plant each unpinned change and require EVERY suite's scope
//                                                 section to FAIL (and the unmutated copy to pass)
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
export const SECTIONS = [
  ['smoke-b0', 6], ['smoke-b1', 8], ['smoke-b2', 13], ['smoke-b2c', 9], ['smoke-b2t', 9], ['smoke-b2r', 9], ['smoke-b2r2', 9],
  ['smoke-b2r3', 9], ['smoke-b2r4', 9], ['smoke-b2r5', 9], ['smoke-b2r6', 10], ['smoke-b2r7', 10], ['smoke-b2r8', 10],
  ['smoke-b2r9', 7], ['smoke-b2r10', 8], ['smoke-fx-p2a', 10], ['smoke-fx-p2a2', 10], ['smoke-fx-p2a3', 10],
];

const runOne = (root, [name, sec]) => new Promise((resolve) => {
  const t0 = Date.now();
  const c = spawn(process.execPath, [path.join(root, 'tests', `${name}.mjs`), `--only=${sec}`], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
  const kill = setTimeout(() => c.kill('SIGKILL'), 120000);
  c.on('close', (code) => { clearTimeout(kill); const fails = out.split('\n').filter((l) => l.startsWith('FAIL')); resolve({ name, sec, code, ms: Date.now() - t0, fails, out }); });
});

export async function runAll(root, par = 4) {
  const q = [...SECTIONS], res = [];
  await Promise.all(Array.from({ length: par }, async () => { while (q.length) res.push(await runOne(root, q.shift())); }));
  const ledger = await new Promise((r) => { const c = spawn(process.execPath, [path.join(root, 'tests/scope-ledger.mjs')], { cwd: root }); let o = ''; c.stdout.on('data', (d) => { o += d; }); c.on('close', (code) => r({ name: 'scope-ledger', code, out: o.trim() })); });
  // the Enemy.js guard (tests/enemy-frozen.mjs, imported by smoke-bulwark / roster-2b / demolisher), run in `root`
  const enemy = await new Promise((r) => {
    const js = `import(${JSON.stringify(path.join(root, 'tests/enemy-frozen.mjs'))}).then((m) => { const g = m.enemyJsGuard(${JSON.stringify(root + '/')}); console.log(g.outside && g.bomberOnlyVeto && g.vetoCode ? 'Enemy.js guard: frozen outside EnemyBomber, veto exactly as authorized' : 'Enemy.js guard FAILED ' + g.detail); process.exit(g.outside && g.bomberOnlyVeto && g.vetoCode ? 0 : 1); })`;
    const c = spawn(process.execPath, ['--input-type=module', '-e', js], { cwd: root }); let o = ''; c.stdout.on('data', (d) => { o += d; }); c.stderr.on('data', (d) => { o += d; }); c.on('close', (code) => r({ name: 'enemy-frozen', code, out: o.trim() }));
  });
  return { res: res.sort((a, b) => SECTIONS.findIndex((s) => s[0] === a.name) - SECTIONS.findIndex((s) => s[0] === b.name)), ledger, enemy };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!process.argv.includes('--mutants')) {
    const t0 = Date.now();
    const { res, ledger, enemy } = await runAll(ROOT);
    for (const r of res) console.log(`${r.code === 0 ? 'PASS' : 'FAIL'}  ${r.name} §${r.sec}  ${(r.ms / 1000).toFixed(1)}s${r.fails.length ? '  — ' + r.fails.map((l) => l.slice(6, 150)).join(' | ') : ''}`);
    console.log(`${ledger.code === 0 ? 'PASS' : 'FAIL'}  ${ledger.out}`);
    console.log(`${enemy.code === 0 ? 'PASS' : 'FAIL'}  ${enemy.out}`);
    const bad = res.filter((r) => r.code !== 0).length + (ledger.code ? 1 : 0) + (enemy.code ? 1 : 0);
    console.log(`\n${res.length + 2 - bad}/${res.length + 2} scope contracts hold — ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    process.exit(bad ? 1 : 0);
  }
  // ── mutation mode ──
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-mut-'));
  const wt = path.join(tmp, 'wt');
  execSync(`git worktree add --detach ${wt} HEAD -q`, { cwd: ROOT, stdio: 'ignore' });
  const sync = () => { for (const d of ['src', 'tests']) { fs.rmSync(path.join(wt, d), { recursive: true, force: true }); fs.cpSync(path.join(ROOT, d), path.join(wt, d), { recursive: true, filter: (s) => !/\/tests\/(out|lab\/out)\b/.test(s) }); } };
  // every mutant must actually change the tree: an anchor that is not found throws, so a mutant can never pass by
  // silently applying nothing
  const edit = (f, fn) => { const p = path.join(wt, f), a = fs.readFileSync(p, 'utf8'), b = fn(a); if (a === b) throw new Error(`mutant did not apply to ${f}`); fs.writeFileSync(p, b); };
  // the open phase's own pins, read from the tree under test: any byte added to a pinned file must fail the guard
  // (pins are whole-content since the EFI review; a trailing comment is the smallest change there is)
  const pinnedFile = () => {
    const pins = JSON.parse(fs.readFileSync(path.join(wt, 'tests/scope-pins.json'), 'utf8'));
    return Object.keys(pins.files || {}).find((f) => !pins.files[f].deleted && fs.existsSync(path.join(wt, f))) || null;
  };
  const MUT = [
    ['none (this tree as it is: every section must PASS)', () => {}, true],
    ['unpinned line in HUD.js', () => edit('src/systems/HUD.js', (s) => s.replace('  update(time, delta) {', '  update(time, delta) {\n    this._mutant = 1;'))],
    ['unpinned line in GameScene.js', () => edit('src/scenes/GameScene.js', (s) => s.replace('  spawnEnemyAt(type, x, y, spec = {}) {', '  spawnEnemyAt(type, x, y, spec = {}) {\n    this._mutant = 1;'))],
    ['new src file', () => fs.writeFileSync(path.join(wt, 'src/systems/__mutant.js'), 'export const x = 1;\n')],
    // only meaningful when the open phase has pins; with none, the mutant is reported as not applicable
    ['a comment appended to a pinned open-phase file', () => { const f = pinnedFile(); if (!f) return 'n/a'; console.log(`     (appending to ${f})`); edit(f, (s) => s + '\n// mutant\n'); }],
    // a file the phase suites held byte-identical on the live tree (not a candidate exception): the ledger refuses it
    ['CameraDirector.js changed (frozen on the live tree)', () => edit('src/systems/CameraDirector.js', (s) => s + '\nexport const __mutant = 1;\n'), 'ledger'],
    // a frozen-file change: the Enemy.js guard and the ledger (NEVER_PIN) must both reject it
    ['Enemy.js changed (frozen)', () => edit('src/entities/Enemy.js', (s) => s.replace('export class EnemyBomber', 'const __mutant = 1;\nexport class EnemyBomber')), 'enemy'],
  ];
  let wrong = 0;
  try {
    for (const [name, apply, expect] of MUT) {
      sync();
      if (apply() === 'n/a') { console.log(`n/a  ${name}: the open phase has no pinned file`); continue; }
      const { res, ledger, enemy } = await runAll(wt);
      const passed = res.filter((r) => r.code === 0).map((r) => r.name);
      // expect: true = everything passes; 'enemy' = the Enemy.js guard and the ledger reject it (phase sections that
      // do not cover entities may pass); default = every phase section and the ledger reject it
      const ok = expect === true ? passed.length === res.length && ledger.code === 0 && enemy.code === 0
        : expect === 'enemy' ? enemy.code !== 0 && ledger.code !== 0
          : expect === 'ledger' ? ledger.code !== 0
          : passed.length === 0 && ledger.code !== 0 && enemy.code === 0;
      if (!ok) wrong++;
      console.log(`${ok ? 'ok  ' : 'BAD '} ${name}: ${passed.length}/${res.length} sections passed, ledger ${ledger.code === 0 ? 'passed' : 'failed'}, Enemy.js guard ${enemy.code === 0 ? 'passed' : 'failed'}${!expect && passed.length ? ' — ESCAPED in ' + passed.join(', ') : ''}`);
    }
  } finally {
    execSync(`git worktree remove --force ${wt}`, { cwd: ROOT, stdio: 'ignore' });
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(wrong ? `\n${wrong} wrong verdict(s)` : '\nall verdicts right: every scope section passes the pinned tree and fails every unpinned change');
  process.exit(wrong ? 1 : 0);
}
