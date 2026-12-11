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
// AUTHORIZATIONS (v3, EFI-2 2026-12-11). A pin proves that content MATCHES the pin, not that anyone was allowed to
// write it. So a frozen file may differ from SCOPE_END only by an AUTHORIZED DIFF recorded in
// tests/scope-authorizations.json: the exact zero-context diff text against SCOPE_END, its sha256, the candidate it
// carries and the HUMAN instruction that allowed it. The guard compares the file's current diff with that record:
// one extra byte anywhere in the file (a new hunk, a widened hunk, a comment) is an EXPANSION and fails, whatever
// the pin file says, and `--pin` refuses to pin it. Only `--authorize`, run on an explicit HUMAN instruction naming
// the file, writes a record; every run prints every authorization with its reference, and a record whose text does
// not hash to its sha256 fails (an edited hash cannot stand in for edited text).
//
// CLI:  node tests/scope-ledger.mjs           report the open phase (exit 1 if not clean)
//       node tests/scope-ledger.mjs --pin     write tests/scope-pins.json from the current tree (refuses frozen
//                                             files, and authorized files whose diff is not exactly the authorized
//                                             one); review the src diff before committing the pins
//       node tests/scope-ledger.mjs --authorize=<file> --by="<HUMAN instruction>" --candidates="<flags>"
//                                             record the file's CURRENT diff as authorized. Only on an explicit HUMAN
//                                             instruction naming that file; the record is reviewed in the commit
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
// HUMAN-authorized exceptions to the freeze (tests/scope-authorizations.json). EFI (2026-12-10) put opt-in candidates
// into three FROZEN_LIVE files; the EFI-2 brief (2026-12-11, §1) accepted them for those reviewed engineering
// candidates ONLY. Each record holds the exact authorized diff; nothing else in those files may change.
const AUTH_FILE = (root) => path.join(root, 'tests', 'scope-authorizations.json');
export function loadAuthorizations(root = path.resolve(HERE, '..')) {
  const f = AUTH_FILE(root);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { version: 1, scopeEnd: SCOPE_END, authorizations: {} };
}
// Kept for callers that print it: file -> the candidate(s) its authorization covers.
export const CANDIDATE_EXCEPTIONS = Object.fromEntries(Object.entries(loadAuthorizations().authorizations || {}).map(([f, a]) => [f, a.candidates]));
const inList = (f, list) => list.some((p) => f === p || f.startsWith(p + '/'));
/** Why a file can never be pinned ('' when it can). */
export function frozenReason(f) {
  if (NEVER_PIN.some((re) => re.test(f))) return 'NEVER_PIN';
  if (inList(f, FROZEN_LIVE)) return 'FROZEN_LIVE (held byte-identical by the phase suites)';
  return '';
}

// git, immune to user configuration that would change its output
const GIT = 'git -c core.quotepath=off -c color.ui=never -c diff.external= ';
const DIFF = 'diff --no-renames --no-color --no-ext-diff --no-textconv';
const sh = (cmd, root) => execSync(cmd, { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 });
const q = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
/** The file's diff against SCOPE_END, zero context, without the `index` line (blob ids): the authorized unit. */
export function authDiff(root, f) {
  // hunk-header trailing context (the "function name" git guesses) depends on git's version and attributes: dropped
  return sh(`${GIT}${DIFF} -U0 ${SCOPE_END} -- ${q(f)}`, root).split('\n').filter((l) => !/^index /.test(l))
    .map((l) => l.replace(/^(@@ [^@]+ @@).*$/, '$1')).join('\n');
}
/** Check an authorization record's integrity and the file's current diff against it. '' when it holds. */
export function authorizationProblem(root, f, a) {
  if (!a || typeof a.diff !== 'string') return 'no authorization record';
  if (sha(a.diff) !== a.sha256) return 'authorization record altered (its diff text does not hash to its sha256)';
  if (!a.by || !a.candidates) return 'authorization record has no HUMAN reference or candidate';
  const cur = authDiff(root, f);
  if (sha(cur) !== a.sha256) {
    const want = new Set(a.diff.split('\n')), extra = cur.split('\n').filter((l) => /^[+-][^+-]/.test(l) && !want.has(l));
    return `differs from its HUMAN authorization (${a.candidates}): the exception would expand${extra.length ? `; unauthorized lines: ${extra.slice(0, 3).map((l) => JSON.stringify(l.slice(0, 80))).join(', ')}` : ''}`;
  }
  return '';
}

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
  const auth = loadAuthorizations(root);
  if (auth.scopeEnd && auth.scopeEnd !== SCOPE_END) bad.push(`authorizations are for ${auth.scopeEnd}, ledger closes at ${SCOPE_END}`);
  for (const f of Object.keys(cur)) {
    const why = frozenReason(f), a = auth.authorizations?.[f];
    if (why && !a) { bad.push(`${f}: frozen file (${why}) changed since ${SCOPE_END}`); continue; }
    if (a) { const prob = cur[f].deleted || cur[f].new ? 'an authorization covers edits only' : authorizationProblem(root, f, a); if (prob) { bad.push(`${f}: ${prob}`); continue; } }
    const p = pins.files?.[f];
    if (!p) { bad.push(`${f}: changed since ${SCOPE_END} and not pinned`); continue; }
    const c = cur[f];
    if (c.deleted || p.deleted) { if (!(c.deleted && p.deleted)) bad.push(`${f}: deletion does not match the pin`); continue; }
    if (!!c.new !== !!p.new) { bad.push(`${f}: ${c.new ? 'new' : 'edited'} file pinned as ${p.new ? 'new' : 'edited'}`); continue; }
    if (c.sha256 !== p.sha256) bad.push(`${f}: content differs from its pin (${c.new ? 'new file' : `now +${c.plus} -${c.minus} vs ${SCOPE_END}, pinned +${p.plus} -${p.minus}`})`);
  }
  for (const f of Object.keys(pins.files || {})) if (!cur[f]) bad.push(`${f}: pinned but unchanged since ${SCOPE_END} (stale pin)`);
  for (const f of Object.keys(auth.authorizations || {})) if (!cur[f]) bad.push(`${f}: authorized but unchanged since ${SCOPE_END} (stale authorization: remove it)`);
  const files = Object.keys(cur);
  const lines = files.reduce((n, f) => n + (cur[f].plus || 0) + (cur[f].minus || 0), 0);
  const exceptions = files.filter((f) => auth.authorizations?.[f]);
  const exc = exceptions.length ? `; ${exceptions.length} frozen file(s) differ only by their authorized diff: ${exceptions.map((f) => `${f.replace(/^src\/(systems|scenes|entities)\//, '')} [${auth.authorizations[f].candidates} — ${auth.authorizations[f].by}]`).join('; ')}` : '';
  return { ok: bad.length === 0, files, lines, exceptions, bad, detail: bad.length ? bad.join(' | ') : `open phase since ${SCOPE_END} (${pins.phase || 'no phase'}): ${files.length} files, ${lines} changed lines, all pinned byte for byte${exc}` };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = path.resolve(HERE, '..') + '/';
  const PINS = pinsOf(root);
  if (process.argv.includes('--pin')) {
    const cur = openPhaseDiff(root);
    const auth = loadAuthorizations(root);
    const refused = Object.keys(cur).map((f) => {
      const a = auth.authorizations?.[f];
      if (a) { const prob = authorizationProblem(root, f, a); return prob ? `${f} (${prob})` : null; }
      return frozenReason(f) ? `${f} (${frozenReason(f)})` : null;
    }).filter(Boolean);
    if (refused.length) { console.error(`REFUSED: frozen files changed since ${SCOPE_END} beyond any HUMAN authorization: ${refused.join(', ')}`); process.exit(2); }
    const prev = fs.existsSync(PINS) ? JSON.parse(fs.readFileSync(PINS, 'utf8')) : {};
    const phase = process.argv.find((a) => a.startsWith('--phase='))?.slice(8) || prev.phase || 'unnamed open phase';
    fs.writeFileSync(PINS, JSON.stringify({ scopeEnd: SCOPE_END, version: 2, phase, files: cur }, null, 2) + '\n');
    console.log(`pinned ${Object.keys(cur).length} files into ${path.relative(root, PINS)} — review its diff before committing`);
  } else if (process.argv.some((a) => a.startsWith('--authorize='))) {
    const f = process.argv.find((a) => a.startsWith('--authorize=')).slice(12);
    const by = process.argv.find((a) => a.startsWith('--by='))?.slice(5);
    const candidates = process.argv.find((a) => a.startsWith('--candidates='))?.slice(13);
    if (!by || !candidates) { console.error('REFUSED: --authorize needs --by="<the HUMAN instruction>" and --candidates="<flags>"'); process.exit(2); }
    const cur = openPhaseDiff(root)[f];
    if (!cur || cur.new || cur.deleted) { console.error(`REFUSED: ${f} has no edit against ${SCOPE_END} to authorize`); process.exit(2); }
    const diff = authDiff(root, f);
    const auth = loadAuthorizations(root);
    auth.version = 1; auth.scopeEnd = SCOPE_END; auth.authorizations = auth.authorizations || {};
    auth.authorizations[f] = { by, candidates, recordedAt: new Date().toISOString(), plus: cur.plus, minus: cur.minus, sha256: sha(diff), diff };
    fs.writeFileSync(AUTH_FILE(root), JSON.stringify(auth, null, 2) + '\n');
    console.log(`AUTHORIZED ${f}: +${cur.plus} -${cur.minus} against ${SCOPE_END} [${candidates}] by: ${by}\nThis records a HUMAN decision. Commit it only on that explicit instruction; the diff is in tests/scope-authorizations.json.`);
  } else {
    const r = openPhaseScope(root);
    console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${r.detail}`);
    process.exit(r.ok ? 0 : 1);
  }
}
