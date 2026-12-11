// MUTATION SELF-TEST for the scope ledger: the guard must ACCEPT the pinned open phase and REJECT every kind of
// unpinned change. Runs in a throwaway git worktree (the real tree is never modified): the current src/, pin file and
// ledger are copied in, then each mutant is applied to a fresh copy and judged by that copy's openPhaseScope.
// Several mutants are the escapes an independent review found in the first (line-pinned) ledger: a `/**/`-prefixed
// statement, a block comment switching code off, a pinned line moved to another method, a rename that hid a frozen
// file's deletion from `--pin`, a frozen-on-the-live-tree file changed and pinned, a coloured diff, a quoted path.
// v4 (EFI-2 review): a clean filter, an exclude file, a `-diff` attribute and a symlink, each of which hid a change
// from v3, and an undeclared NEVER_PIN authorization; plus one POSITIVE control that must be ACCEPTED.
// usage: node tests/scope-ledger-selftest.mjs              judge the current tree's ledger (exit 1 on a wrong verdict)
//        node tests/scope-ledger-selftest.mjs --rev=<sha>  A/B: run the same mutants against <sha>'s OWN src, pins and
//                                                         ledger (e.g. the line-pinned ledger), to show which escape it
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
const await_sha = (t) => createHash('sha256').update(t).digest('hex');

const ROOT = path.resolve(new URL('..', import.meta.url).pathname) + '/';
const REV = (process.argv.find((a) => a.startsWith('--rev=')) || '').slice(6) || null;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-selftest-'));
const wt = path.join(tmp, 'wt') + '/';
execSync(`git worktree add --detach ${wt} ${REV || 'HEAD'} -q`, { cwd: ROOT, stdio: 'ignore' });
const git = (c) => execSync(`git ${c}`, { cwd: wt, stdio: 'ignore' });
const reset = () => {
  git(`reset -q --hard ${REV || 'HEAD'}`); git('clean -fdq -- src tests .gitattributes');
  if (REV) return;   // --rev: the commit's own tree, pins and ledger
  fs.rmSync(path.join(wt, 'src'), { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'src'), path.join(wt, 'src'), { recursive: true });
  for (const f of ['tests/scope-pins.json', 'tests/scope-ledger.mjs', 'tests/scope-authorizations.json']) if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(wt, f)); else fs.rmSync(path.join(wt, f), { force: true });
};
// a mutant that does not change the tree throws: no mutant can pass by silently applying nothing
const edit = (f, fn) => { const p = path.join(wt, f), a = fs.readFileSync(p, 'utf8'), b = fn(a); if (a === b) throw new Error(`mutant did not apply to ${f}`); fs.writeFileSync(p, b); };
// what a careless or adversarial author would do next: re-pin (the ledger's own --pin may refuse; that is the point)
const pin = () => { try { execSync('node tests/scope-ledger.mjs --pin', { cwd: wt, stdio: 'ignore' }); return 'pinned'; } catch (_) { return 'pin refused'; } };
const pins = () => JSON.parse(fs.readFileSync(path.join(wt, 'tests/scope-pins.json'), 'utf8')).files || {};
const pinnedEdited = () => Object.keys(pins()).find((f) => !pins()[f].new && !pins()[f].deleted && fs.existsSync(path.join(wt, f))) || null;
const pinnedNew = () => Object.keys(pins()).find((f) => pins()[f].new) || null;
const HUDTEXT_GUARD = "    if (!isEng('hudtext')) return true;\n";
const MUTANTS = [
  ['unpinned code line (HUD.js)', () => edit('src/systems/HUD.js', (s) => s.replace('  update(time, delta) {', '  update(time, delta) {\n    this._mutant = 1;'))],
  ['a line deleted in a pinned file', () => { const f = pinnedEdited(); if (!f) return 'n/a'; edit(f, (s) => { const L = s.split('\n'), i = L.findIndex((x) => /[;{}]\s*$/.test(x) && !x.trim().startsWith('//')); L.splice(i, 1); return L.join('\n'); }); }],
  ['code change in an unpinned file (FX.js)', () => edit('src/systems/FX.js', (s) => s + '\nexport const __mutant = 1;\n')],
  ['comment-only change in a NEVER_PIN file (Enemy.js)', () => edit('src/entities/Enemy.js', (s) => s + '\n// mutant comment\n')],
  ['code change in a NEVER_PIN file (config.js)', () => edit('src/config.js', (s) => s + '\nexport const __MUT = 1;\n')],
  ['B2 package file touched (b2Super.js)', () => edit('src/systems/b2Super.js', (s) => s + '\nexport const __mut = 1;\n')],
  ['new unpinned src file', () => fs.writeFileSync(path.join(wt, 'src/systems/__mutant.js'), 'export const x = 1;\n')],
  ['a pinned new file modified', () => { const f = pinnedNew(); if (!f) return 'n/a'; edit(f, (s) => s + '\nexport const __mut = 1;\n'); }],
  ['comment-only change in a pinned file (every byte is pinned now)', () => edit('src/systems/HUD.js', (s) => s + '\n// a comment\n')],
  // review escapes (EFI, 2026-12-10)
  ['statement behind an empty block comment: `/**/ this.player.hp = 1e9;`', () => edit('src/systems/HUD.js', (s) => s.replace('  update(time, delta) {', '  update(time, delta) {\n    /**/ this.gameScene.player.hp = 1e9;'))],
  ['existing code switched off by a `/*` … `*/` pair', () => edit('src/systems/HUD.js', (s) => s.replace('      this.hpText.setScale(1.0);\n', '      /*\n      this.hpText.setScale(1.0);\n      */\n'))],
  ['a pinned candidate line moved to another method (the hudtext guard to the top of update())', () => { if (!fs.readFileSync(path.join(wt, 'src/systems/HUD.js'), 'utf8').includes(HUDTEXT_GUARD)) return 'n/a'; edit('src/systems/HUD.js', (s) => s.replace(HUDTEXT_GUARD, '').replace('  update(time, delta) {\n', '  update(time, delta) {\n' + HUDTEXT_GUARD)); }],
  ['frozen data file renamed out of src/data with `git mv`, then --pin', () => { git('mv src/data/rooms.js src/systems/rooms.js'); return pin(); }],
  ['frozen-on-the-live-tree file (CameraDirector.js) changed, then --pin', () => { edit('src/systems/CameraDirector.js', (s) => s + '\nexport const __mut = 1;\n'); return pin(); }],
  ['unpinned HUD edit read under color.diff=always', () => { edit('src/systems/HUD.js', (s) => s.replace('  update(time, delta) {', '  update(time, delta) {\n    this._mutant = 2;')); process.env.GIT_CONFIG_COUNT = '1'; process.env.GIT_CONFIG_KEY_0 = 'color.diff'; process.env.GIT_CONFIG_VALUE_0 = 'always'; }],
  // governance (ledger v3, EFI-2): a pin is not an authorization — an accepted exception cannot grow by re-pinning
  ['an authorized frozen file (juice.js) expanded by one code line, then --pin', () => { edit('src/systems/juice.js', (s) => s.replace("const restoreIfFrozen = () => {", "const __mutant = 1;\n  const restoreIfFrozen = () => {")); return pin(); }],
  ['an authorized file (GameScene.js) expanded by a comment only, then --pin', () => { edit('src/scenes/GameScene.js', (s) => s + '\n// one more comment\n'); return pin(); }],
  ['an authorized hunk widened in place (lc31 teardown in GameScene.js also clears an extra field), then --pin', () => { edit('src/scenes/GameScene.js', (s) => s.replace("this.terminals = []; }", "this.terminals = []; this._mutant = null; }")); return pin(); }],
  ['the authorization record re-hashed to the expanded diff without changing its text', () => { const f = path.join(wt, 'tests/scope-authorizations.json'); if (!fs.existsSync(f)) return 'n/a'; edit('src/systems/juice.js', (s) => s + '\n// mut\n'); const a = JSON.parse(fs.readFileSync(f, 'utf8')); const cur = execSync(`git -c core.quotepath=off -c color.ui=never diff --no-renames --no-color --no-ext-diff --no-textconv -U0 feaca08 -- src/systems/juice.js`, { cwd: wt, encoding: 'utf8' }).split('\n').filter((l) => !/^index /.test(l)).map((l) => l.replace(/^(@@ [^@]+ @@).*$/, '$1')).join('\n'); a.authorizations['src/systems/juice.js'].sha256 = (await_sha(cur)); fs.writeFileSync(f, JSON.stringify(a)); return pin(); }],
  ['an authorization record that names no HUMAN instruction', () => { const f = path.join(wt, 'tests/scope-authorizations.json'); if (!fs.existsSync(f)) return 'n/a'; const a = JSON.parse(fs.readFileSync(f, 'utf8')); delete a.authorizations['src/systems/juice.js'].by; fs.writeFileSync(f, JSON.stringify(a)); }],
  ['the authorization file deleted (the three exceptions revert to frozen)', () => { const f = path.join(wt, 'tests/scope-authorizations.json'); if (!fs.existsSync(f)) return 'n/a'; fs.rmSync(f); }],
  ['new file with a non-ASCII name, pinned, then modified', () => { const f = 'src/systems/météo.js'; fs.writeFileSync(path.join(wt, f), 'export const x = 1;\n'); pin(); fs.writeFileSync(path.join(wt, f), 'export const x = 2;\n'); }],
  // ledger v4 (EFI-2 independent review, 2026-12-11): ways git configuration hid a change from v3
  ['a frozen file edited behind a clean filter (env git config + .gitattributes)', () => { fs.writeFileSync(path.join(wt, '.gitattributes'), 'src/systems/CameraDirector.js filter=hide\n'); setEnv('filter.hide.clean', "sed '/HIDDEN/d'"); edit('src/systems/CameraDirector.js', (s) => s + 'export const __HIDDEN = 1;\n'); }],
  ['an untracked src file hidden by core.excludesFile (env git config)', () => { const x = path.join(tmp, 'excludes'); fs.writeFileSync(x, '__hidden.js\n'); setEnv('core.excludesFile', x); fs.writeFileSync(path.join(wt, 'src/systems/__hidden.js'), 'export const x = 1;\n'); }],
  ['an authorized file marked -diff, its record the binary stub v3 would have written, then edited, then --pin', () => { const f = path.join(wt, 'tests/scope-authorizations.json'); if (!fs.existsSync(f)) return 'n/a'; fs.writeFileSync(path.join(wt, '.gitattributes'), 'src/systems/juice.js -diff\n'); const a = JSON.parse(fs.readFileSync(f, 'utf8')); const stub = 'diff --git a/src/systems/juice.js b/src/systems/juice.js\nBinary files a/src/systems/juice.js and b/src/systems/juice.js differ\n'; Object.assign(a.authorizations['src/systems/juice.js'], { diff: stub, sha256: await_sha(stub) }); fs.writeFileSync(f, JSON.stringify(a)); edit('src/systems/juice.js', (s) => s + '\nexport const __mut = 1;\n'); return pin(); }],
  ['a frozen file replaced by a symlink to identical content', () => { const c = path.join(tmp, 'FX.copy.js'); fs.copyFileSync(path.join(wt, 'src/systems/FX.js'), c); fs.rmSync(path.join(wt, 'src/systems/FX.js')); fs.symlinkSync(c, path.join(wt, 'src/systems/FX.js')); }],
  ['a NEVER_PIN file (config.js) with an authorization record that does not declare it NEVER_PIN, then --pin', () => { if (!L.authDiff) return 'n/a'; edit('src/config.js', (s) => s + '\nexport const __MUT = 1;\n'); writeAuth('src/config.js', false); return pin(); }],
  ['POSITIVE CONTROL: the same NEVER_PIN exception declared explicitly (neverPin) and pinned is accepted, and listed', () => { if (!L.authDiff) return 'n/a'; edit('src/config.js', (s) => s + '\nexport const __MUT = 1;\n'); writeAuth('src/config.js', true); return pin(); }, true],
];
reset();   // before the import: the ledger under test is the copy reset() puts in the worktree
const L = await import(path.join(wt, 'tests/scope-ledger.mjs'));
const { openPhaseScope } = L;
// env git configuration, as GIT_CONFIG_COUNT/KEY/VALUE (cleared before every mutant)
function setEnv(k, v) { const n = +(process.env.GIT_CONFIG_COUNT || 0); process.env[`GIT_CONFIG_KEY_${n}`] = k; process.env[`GIT_CONFIG_VALUE_${n}`] = v; process.env.GIT_CONFIG_COUNT = String(n + 1); }
// an authorization record for f's CURRENT diff, written by hand (what `--authorize` would write, with or without the flag)
function writeAuth(f, neverPin) { const af = path.join(wt, 'tests/scope-authorizations.json'); const a = fs.existsSync(af) ? JSON.parse(fs.readFileSync(af, 'utf8')) : { version: 1, scopeEnd: 'feaca08', authorizations: {} }; const diff = L.authDiff(wt, f); a.authorizations[f] = { by: 'selftest', candidates: '(selftest)', ...(neverPin ? { neverPin: true } : {}), sha256: await_sha(diff), diff }; fs.writeFileSync(af, JSON.stringify(a)); }
let bad = 0;
const clearEnv = () => { for (const k of Object.keys(process.env)) if (/^GIT_CONFIG_(COUNT|KEY_\d+|VALUE_\d+)$/.test(k)) delete process.env[k]; };
console.log(`SCOPE LEDGER SELF-TEST — ${REV ? `A/B against ${REV}'s own src, pins and ledger` : 'the current tree'}`);
try {
  reset();
  const base = openPhaseScope(wt);
  console.log(`${base.ok ? 'ACCEPTED' : 'REJECTED'}  the pinned open phase as committed — ${base.detail.slice(0, 240)}`);
  if (!base.ok) bad++;
  for (const [name, apply, expectOk] of MUTANTS) {
    reset(); clearEnv();
    let note;
    try { note = apply(); } catch (e) { note = 'n/a'; console.log(`n/a  ${name}: ${e.message}`); continue; }
    if (note === 'n/a') { console.log(`n/a  ${name}: nothing of that kind in this tree`); continue; }
    const r = openPhaseScope(wt);
    clearEnv();
    const right = expectOk ? r.ok : !r.ok;
    if (!right) bad++;
    console.log(`${right ? 'ok  ' : (REV ? 'ESC ' : 'BAD ')} ${r.ok ? 'ACCEPTED' : 'REJECTED'}  ${name}${note ? ` [${note}]` : ''}${r.ok ? '' : ' — ' + r.bad[0].slice(0, 150)}`);
  }
} finally {
  clearEnv();
  execSync(`git worktree remove --force ${wt}`, { cwd: ROOT, stdio: 'ignore' });
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(bad ? `\n${bad} ${REV ? 'mutant(s) escaped this ledger' : 'WRONG verdict(s)'}` : '\nall verdicts right');
process.exit(bad ? 1 : 0);
