// THE SCOPE LEDGER — one place that says what may have changed under src/ since the last closed phase.
//
// Why: the phase suites (B0 … B2-R10, P2-A …) each prove "this phase touched only X" with `git diff <base>` against
// the WORKING TREE. Such a claim is true only until the next src change by anyone: every later phase broke all of
// them at once and had to hand-edit a dozen suites ("+ B2-R8's targeting…", "checked over R7's own range…").
// The ledger makes the split explicit and permanent:
//   CLOSED phases — each historical claim is measured over its own range, ending at SCOPE_END (the HUMAN-approved
//                   B2-R10 build, feaca08). History does not change, so those claims stay true forever.
//   THE OPEN PHASE — every src file changed since SCOPE_END must be pinned in tests/scope-pins.json by the sha256
//                   of its WHOLE current content (or as deleted). The base is fixed, so this pins the exact diff:
//                   any further byte — code, comment, a moved line, a `/**/`-prefixed statement — fails the guard.
//                   An unpinned file, a pin that no longer matches, a stale pin, or any change to a frozen file fails.
// FROZEN FILES — NEVER_PIN (entities, config, data, main.js, the B2 package) and FROZEN_LIVE: every file the B2 / P2-A
//                   phase suites held byte-identical ON THE LIVE TREE before their ranges were closed (the camera,
//                   HUD, FX, juice, the Super button, joystick, AI seams, painters, GameScene …). Neither can be
//                   pinned. The single exception: CANDIDATE_EXCEPTIONS, FROZEN_LIVE files carrying an opt-in,
//                   flag-gated engineering candidate, each named with its flag. Their exact content is pinned like any
//                   other file, and every run prints them, because allowing them is a HUMAN decision (EFI README §9);
//                   if it is refused, reverting the candidates and emptying the list restores the full freeze.
// The diff is read with --no-renames (a rename is a deletion plus an addition, so a moved frozen file is caught),
// NUL-separated paths (no quoting of unusual names) and no colour / external diff / textconv, so user git
// configuration cannot hide a change.
// Nothing here weakens a historical check: each one keeps its exact claim over its own range, and everything after
// it is pinned byte for byte. `b0Scope` (tests/b0-scope.mjs) includes the open phase, so every suite that already
// calls it checks the open phase too.
//
// CLI:  node tests/scope-ledger.mjs           report the open phase (exit 1 if not clean)
//       node tests/scope-ledger.mjs --pin     write tests/scope-pins.json from the current tree (refuses frozen
//                                             files); review the src diff before committing the pins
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
// The union of the frozen lists the phase suites enforced on the live tree before 7167c61 closed their ranges at
// SCOPE_END (smoke-b2 §scope, smoke-b2r8 / r9 / r10 `frozen`, smoke-fx-p2a `paths`). A directory entry covers its files.
export const FROZEN_LIVE = [
  'src/config.js', 'src/data', 'src/entities', 'src/main.js', 'src/scenes/GameScene.js',
  'src/systems/CameraDirector.js', 'src/systems/EnvLight.js', 'src/systems/FX.js', 'src/systems/HUD.js',
  'src/systems/Joystick.js', 'src/systems/NavGrid.js', 'src/systems/SuperButton.js', 'src/systems/b2Audio.js',
  'src/systems/b2Feel.js', 'src/systems/b2PelletDepth.js', 'src/systems/b2Pellets.js', 'src/systems/b2Reactor.js',
  'src/systems/b2Thunder.js', 'src/systems/b2Voice.js', 'src/systems/bulwarkAngle.js', 'src/systems/bulwarkCurtain.js',
  'src/systems/bulwarkSidearm.js', 'src/systems/bulwarkStuck.js', 'src/systems/controlLayout.js',
  'src/systems/firingSpot.js', 'src/systems/gunnerMuzzle.js', 'src/systems/juice.js', 'src/systems/marksmanAngle.js',
  'src/systems/marksmanStuck.js', 'src/systems/p1Banner.js', 'src/systems/p1Paint.js', 'src/systems/p1Player.js',
  'src/systems/p2aFx.js', 'src/systems/p2aPaint.js', 'src/systems/pixelArt.js', 'src/systems/rng.js',
  'src/systems/rosterPaint.js', 'src/systems/rosterWeaponFx.js', 'src/systems/shieldContact.js',
  'src/systems/visualPilot.js', 'src/systems/vpHangar.js', 'src/systems/vpPaint.js',
];
// FROZEN_LIVE files that carry an opt-in engineering candidate (EFI, 2026-12-10). Flag off, each is proven identical
// to feaca08 by the lab's three judges (docs/evidence/efi/raw/gates/). HUMAN DECISION PENDING: accept these exact
// pinned contents in formerly frozen files, or revert the candidates and empty this list.
export const CANDIDATE_EXCEPTIONS = {
  'src/scenes/GameScene.js': '?eng=lc31 (terminal listeners released at shutdown)',
  'src/systems/HUD.js': '?eng=lc31 (shutdown / resume handlers) and ?eng=hudtext (hp readout colour set only when due)',
  'src/systems/juice.js': '?eng=lc31 (hitstop listeners released at shutdown)',
};
const inList = (f, list) => list.some((p) => f === p || f.startsWith(p + '/'));
/** Why a file can never be pinned ('' when it can). */
export function frozenReason(f) {
  if (NEVER_PIN.some((re) => re.test(f))) return 'NEVER_PIN';
  if (inList(f, FROZEN_LIVE) && !CANDIDATE_EXCEPTIONS[f]) return 'FROZEN_LIVE (held byte-identical by the phase suites)';
  return '';
}

// git, immune to user configuration that would change its output
const GIT = 'git -c core.quotepath=off -c color.ui=never -c diff.external= ';
const DIFF = 'diff --no-renames --no-color --no-ext-diff --no-textconv';
const sh = (cmd, root) => execSync(cmd, { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 });
const q = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
const sha = (buf) => createHash('sha256').update(buf).digest('hex');

/** The open phase as it is: { file: { sha256, plus, minus } | { new:true, sha256 } | { deleted:true } } */
export function openPhaseDiff(root = process.cwd() + '/') {
  const tracked = sh(`${GIT}${DIFF} --name-only -z ${SCOPE_END} -- src`, root).split('\0').filter(Boolean);
  const untracked = sh(`${GIT}ls-files -z --others --exclude-standard -- src`, root).split('\0').filter(Boolean);
  const existedAtEnd = (f) => { try { execSync(`${GIT}cat-file -e ${q(`${SCOPE_END}:${f}`)}`, { cwd: root, stdio: 'ignore' }); return true; } catch (_) { return false; } };
  const out = {};
  for (const f of [...new Set([...tracked, ...untracked])].sort()) {
    const abs = path.join(root, f);
    const here = fs.existsSync(abs);
    if (!existedAtEnd(f)) { if (here) out[f] = { new: true, sha256: sha(fs.readFileSync(abs)) }; continue; }
    if (!here) { out[f] = { deleted: true }; continue; }
    const [plus, minus] = sh(`${GIT}${DIFF} --numstat ${SCOPE_END} -- ${q(f)}`, root).trim().split(/\s+/);
    out[f] = { sha256: sha(fs.readFileSync(abs)), plus: +plus || 0, minus: +minus || 0 };
  }
  return out;
}

/** The guard. ok only if every change since SCOPE_END is pinned exactly and no frozen file moved. */
export function openPhaseScope(root = process.cwd() + '/') {
  const cur = openPhaseDiff(root);
  const PINS = pinsOf(root);
  const pins = fs.existsSync(PINS) ? JSON.parse(fs.readFileSync(PINS, 'utf8')) : { files: {} };
  const bad = [];
  if (pins.scopeEnd && pins.scopeEnd !== SCOPE_END) bad.push(`pin file is for ${pins.scopeEnd}, ledger closes at ${SCOPE_END}`);
  if (pins.version !== 2 && Object.keys(pins.files || {}).length) bad.push('pin file is not version 2 (whole-content pins): re-pin');
  for (const f of Object.keys(cur)) {
    const why = frozenReason(f);
    if (why) { bad.push(`${f}: frozen file (${why}) changed since ${SCOPE_END}`); continue; }
    const p = pins.files?.[f];
    if (!p) { bad.push(`${f}: changed since ${SCOPE_END} and not pinned`); continue; }
    const c = cur[f];
    if (c.deleted || p.deleted) { if (!(c.deleted && p.deleted)) bad.push(`${f}: deletion does not match the pin`); continue; }
    if (!!c.new !== !!p.new) { bad.push(`${f}: ${c.new ? 'new' : 'edited'} file pinned as ${p.new ? 'new' : 'edited'}`); continue; }
    if (c.sha256 !== p.sha256) bad.push(`${f}: content differs from its pin (${c.new ? 'new file' : `now +${c.plus} -${c.minus} vs ${SCOPE_END}, pinned +${p.plus} -${p.minus}`})`);
  }
  for (const f of Object.keys(pins.files || {})) if (!cur[f]) bad.push(`${f}: pinned but unchanged since ${SCOPE_END} (stale pin)`);
  const files = Object.keys(cur);
  const lines = files.reduce((n, f) => n + (cur[f].plus || 0) + (cur[f].minus || 0), 0);
  const exceptions = files.filter((f) => CANDIDATE_EXCEPTIONS[f]);
  const exc = exceptions.length ? `; ${exceptions.length} formerly frozen file(s) carry pinned candidates (HUMAN decision pending): ${exceptions.map((f) => `${f.replace(/^src\/(systems|scenes)\//, '')} ${CANDIDATE_EXCEPTIONS[f]}`).join('; ')}` : '';
  return { ok: bad.length === 0, files, lines, exceptions, bad, detail: bad.length ? bad.join(' | ') : `open phase since ${SCOPE_END} (${pins.phase || 'no phase'}): ${files.length} files, ${lines} changed lines, all pinned byte for byte${exc}` };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = path.resolve(HERE, '..') + '/';
  const PINS = pinsOf(root);
  if (process.argv.includes('--pin')) {
    const cur = openPhaseDiff(root);
    const refused = Object.keys(cur).filter((f) => frozenReason(f));
    if (refused.length) { console.error(`REFUSED: frozen files changed since ${SCOPE_END}: ${refused.map((f) => `${f} (${frozenReason(f)})`).join(', ')}`); process.exit(2); }
    const prev = fs.existsSync(PINS) ? JSON.parse(fs.readFileSync(PINS, 'utf8')) : {};
    const phase = process.argv.find((a) => a.startsWith('--phase='))?.slice(8) || prev.phase || 'unnamed open phase';
    fs.writeFileSync(PINS, JSON.stringify({ scopeEnd: SCOPE_END, version: 2, phase, files: cur }, null, 2) + '\n');
    console.log(`pinned ${Object.keys(cur).length} files into ${path.relative(root, PINS)} — review its diff before committing`);
  } else {
    const r = openPhaseScope(root);
    console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${r.detail}`);
    process.exit(r.ok ? 0 : 1);
  }
}
