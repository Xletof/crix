// THE SCOPE LEDGER — one place that says what may have changed under src/ since the last closed phase.
//
// Why: the phase suites (B0 … B2-R10, P2-A …) each prove "this phase touched only X" with `git diff <base>` against
// the WORKING TREE. Such a claim is true only until the next src change by anyone: every later phase broke all of
// them at once and had to hand-edit a dozen suites ("+ B2-R8's targeting…", "checked over R7's own range…").
// The ledger makes the split explicit and permanent:
//   CLOSED phases — each historical claim is measured over its own range, ending at SCOPE_END (the HUMAN-approved
//                   B2-R10 build, feaca08). History does not change, so those claims stay true forever.
//   THE OPEN PHASE — every src line changed since SCOPE_END must be pinned in tests/scope-pins.json: the exact
//                   added and removed lines of each edited file (comment-only and blank lines ignored, as the phase
//                   suites already do), or the sha256 of each new file. An unpinned line, an unpinned file, a pin
//                   that no longer matches, or any change to a NEVER_PIN file fails the guard.
// Nothing here weakens a historical check: each one keeps its exact claim over its own range, and everything after
// it is pinned line by line. `b0Scope` (tests/b0-scope.mjs) includes the open phase, so every suite that already
// calls it checks the open phase too.
//
// CLI:  node tests/scope-ledger.mjs           report the open phase (exit 1 if not clean)
//       node tests/scope-ledger.mjs --pin     write tests/scope-pins.json from the current diff (refuses NEVER_PIN
//                                             files); review the diff of the pin file before committing it
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const SCOPE_END = 'feaca08';   // B2-R10, HUMAN-APPROVED / FROZEN 2026-12-04: the last closed phase's build
const HERE = path.dirname(new URL(import.meta.url).pathname);
// the pin file of the tree being judged (root/tests/scope-pins.json), so a throwaway worktree is judged by its own pins
const pinsOf = (root) => path.join(root, 'tests', 'scope-pins.json');

// Files the open phase may never change, whatever the pin file says (CLAUDE.md: Enemy.js is frozen, guarded by
// tests/enemy-frozen.mjs; entities, config and data hold approved gameplay; the B2 package is HUMAN-APPROVED /
// FROZEN). A change here needs its own HUMAN gate and a new closed phase, not a pin.
export const NEVER_PIN = [
  /^src\/entities\//, /^src\/config\.js$/, /^src\/data\//, /^src\/main\.js$/,
  /^src\/systems\/b2[A-Za-z0-9]*\.js$/,
];

const sh = (cmd, root) => execSync(cmd, { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 });
const norm = (l) => l.trim();
const keep = (l) => { const t = norm(l); return t && !t.startsWith('//') && !t.startsWith('*') && !t.startsWith('/*'); };
const sha = (buf) => createHash('sha256').update(buf).digest('hex');

/** The open phase as it is: { file: { added:[], removed:[] } | { new:true, sha256 } } */
export function openPhaseDiff(root = process.cwd() + '/') {
  const tracked = sh(`git diff --name-only ${SCOPE_END} -- src`, root).split('\n').filter(Boolean);
  const untracked = sh('git ls-files --others --exclude-standard -- src', root).split('\n').filter(Boolean);
  const existedAtEnd = (f) => { try { execSync(`git cat-file -e ${SCOPE_END}:${f}`, { cwd: root, stdio: 'ignore' }); return true; } catch (_) { return false; } };
  const out = {};
  for (const f of [...new Set([...tracked, ...untracked])].sort()) {
    const abs = path.join(root, f);
    if (!existedAtEnd(f)) { out[f] = fs.existsSync(abs) ? { new: true, sha256: sha(fs.readFileSync(abs)) } : { deleted: true }; continue; }
    if (!fs.existsSync(abs)) { out[f] = { deleted: true }; continue; }
    const d = sh(`git diff -U0 ${SCOPE_END} -- ${f}`, root).split('\n');
    out[f] = {
      added: d.filter((l) => l.startsWith('+') && !l.startsWith('+++')).map((l) => l.slice(1)).filter(keep).map(norm).sort(),
      removed: d.filter((l) => l.startsWith('-') && !l.startsWith('---')).map((l) => l.slice(1)).filter(keep).map(norm).sort(),
    };
    // a comment-only edit is not a code change — except in a NEVER_PIN file, which must stay byte-identical
    if (!out[f].added.length && !out[f].removed.length && !NEVER_PIN.some((re) => re.test(f))) delete out[f];
  }
  return out;
}

const eqList = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

/** The guard. ok only if every change since SCOPE_END is pinned exactly and no NEVER_PIN file moved. */
export function openPhaseScope(root = process.cwd() + '/') {
  const cur = openPhaseDiff(root);
  const PINS = pinsOf(root);
  const pins = fs.existsSync(PINS) ? JSON.parse(fs.readFileSync(PINS, 'utf8')) : { files: {} };
  const bad = [];
  if (pins.scopeEnd && pins.scopeEnd !== SCOPE_END) bad.push(`pin file is for ${pins.scopeEnd}, ledger closes at ${SCOPE_END}`);
  for (const f of Object.keys(cur)) {
    if (NEVER_PIN.some((re) => re.test(f))) { bad.push(`${f}: NEVER_PIN file changed since ${SCOPE_END}`); continue; }
    const p = pins.files?.[f];
    if (!p) { bad.push(`${f}: changed since ${SCOPE_END} and not pinned`); continue; }
    const c = cur[f];
    if (c.deleted || p.deleted) { if (!(c.deleted && p.deleted)) bad.push(`${f}: deletion does not match the pin`); continue; }
    if (c.new || p.new) { if (!(c.new && p.new && c.sha256 === p.sha256)) bad.push(`${f}: new file content differs from its pinned sha256`); continue; }
    const ua = c.added.filter((l) => !p.added.includes(l)), ur = c.removed.filter((l) => !p.removed.includes(l));
    if (!eqList(c.added, [...p.added].sort())) bad.push(`${f}: added lines differ from the pin${ua.length ? ` (unpinned: ${JSON.stringify(ua.slice(0, 4))})` : ' (a pinned line is missing)'}`);
    if (!eqList(c.removed, [...p.removed].sort())) bad.push(`${f}: removed lines differ from the pin${ur.length ? ` (unpinned: ${JSON.stringify(ur.slice(0, 4))})` : ' (a pinned removal is missing)'}`);
  }
  for (const f of Object.keys(pins.files || {})) if (!cur[f]) bad.push(`${f}: pinned but unchanged since ${SCOPE_END} (stale pin)`);
  const files = Object.keys(cur);
  const lines = files.reduce((n, f) => n + (cur[f].added?.length || 0) + (cur[f].removed?.length || 0), 0);
  return { ok: bad.length === 0, files, lines, bad, detail: bad.length ? bad.join(' | ') : `open phase since ${SCOPE_END} (${pins.phase || 'no phase'}): ${files.length} files, ${lines} non-comment lines, all pinned` };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = path.resolve(HERE, '..') + '/';
  const PINS = pinsOf(root);
  if (process.argv.includes('--pin')) {
    const cur = openPhaseDiff(root);
    const refused = Object.keys(cur).filter((f) => NEVER_PIN.some((re) => re.test(f)));
    if (refused.length) { console.error(`REFUSED: NEVER_PIN files changed since ${SCOPE_END}: ${refused.join(', ')}`); process.exit(2); }
    const prev = fs.existsSync(PINS) ? JSON.parse(fs.readFileSync(PINS, 'utf8')) : {};
    const phase = process.argv.find((a) => a.startsWith('--phase='))?.slice(8) || prev.phase || 'unnamed open phase';
    fs.writeFileSync(PINS, JSON.stringify({ scopeEnd: SCOPE_END, phase, files: cur }, null, 2) + '\n');
    console.log(`pinned ${Object.keys(cur).length} files into ${path.relative(root, PINS)} — review its diff before committing`);
  } else {
    const r = openPhaseScope(root);
    console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${r.detail}`);
    process.exit(r.ok ? 0 : 1);
  }
}
