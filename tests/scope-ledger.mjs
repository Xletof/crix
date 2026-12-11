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
// CHANGE DETECTION (v4, EFI-2 review 2026-12-11). What changed is decided by BYTES, not by `git diff`: every file under
// src/ in the working tree (tracked, untracked or ignored alike) is hashed as a git blob and compared with the blob of
// the same path in SCOPE_END's tree (read by full object id, replace refs off). A rename is a deletion plus an
// addition; a symlink is a change. So no git filter, attribute, exclude file, replace ref or user/system/env git
// configuration can hide a change (v3 claimed this and a clean filter, an attributes file and core.excludesFile each
// hid one: independent review). Diff text (authorizations, the +/- counts) is computed with `git diff --no-index
// --text` on two temporary copies OUTSIDE the repository, under an environment with no git configuration.
// Nothing here weakens a historical check: each one keeps its exact claim over its own range, and everything after
// it is pinned byte for byte. `b0Scope` (tests/b0-scope.mjs) includes the open phase, so every suite that already
// calls it checks the open phase too.
//
// AUTHORIZATIONS (v3, EFI-2 2026-12-11). A pin proves that content MATCHES the pin, not that anyone was allowed to
// write it. So a frozen file may differ from SCOPE_END only by an AUTHORIZED DIFF recorded in
// tests/scope-authorizations.json: the exact zero-context diff text against SCOPE_END, its sha256, the candidate it
// carries and the HUMAN instruction that allowed it. The guard compares the file's current diff with that record:
// one extra byte anywhere in the file (a new hunk, a widened hunk, a comment) is an EXPANSION and fails, whatever
// the pin file says, and `--pin` refuses to pin it. A NEVER_PIN file additionally needs `neverPin: true` in its
// record (`--authorize … --never-pin`), and every run lists it as a NEVER_PIN EXCEPTION.
//
// WHAT THE LEDGER CANNOT DO (independent review, 2026-12-11). It cannot authenticate a HUMAN. `--authorize` records
// whatever instruction it is given; the record's sha256 only detects a record whose diff and hash disagree (an
// inconsistent or hand-edited record), not a record rewritten whole. So the ledger guarantees that every exception
// is EXACT and VISIBLE (printed with its stated reference on every run, and its full diff in the JSON a commit
// changes), and that `--pin` can neither create nor widen one; whether a record is GENUINE is decided by HUMAN
// review of the commit that writes it. Also outside its reach, by construction: files outside src/ (index.html,
// vite.config.js, public/, tests/ itself, including this file's frozen lists), and runtime patching of a frozen
// module from a pinned file (the sanctioned seam pattern). Those rest on review.
//
// CLI:  node tests/scope-ledger.mjs           report the open phase (exit 1 if not clean)
//       node tests/scope-ledger.mjs --pin     write tests/scope-pins.json from the current tree (refuses frozen
//                                             files, and authorized files whose diff is not exactly the authorized
//                                             one); review the src diff before committing the pins
//       node tests/scope-ledger.mjs --authorize=<file> --by="<HUMAN instruction>" --candidates="<flags>" [--never-pin]
//                                             record the file's CURRENT diff as authorized. Only on an explicit HUMAN
//                                             instruction naming that file; the record is reviewed in the commit.
//                                             A NEVER_PIN file needs --never-pin (the record says so explicitly)
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export const SCOPE_END = 'feaca08';   // B2-R10, HUMAN-APPROVED / FROZEN 2026-12-04: the last closed phase's build
// the same commit by full object id: every git read uses it (a short id could become ambiguous)
export const SCOPE_END_OID = 'feaca082d52ee27e9b9b725b3e1ff4c5e23fa946';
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

// git with NO configuration: no user, system or GIT_CONFIG_* env config, no replace refs, no system attributes.
// (Repository-local config can still define filters and attributes; nothing below lets them decide what changed.)
const GIT_ENV = (() => {
  const e = {}; for (const [k, v] of Object.entries(process.env)) if (!/^GIT_/.test(k)) e[k] = v;
  return { ...e, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_NO_REPLACE_OBJECTS: '1', GIT_ATTR_NOSYSTEM: '1', LC_ALL: 'C' };
})();
const GITC = ['-c', 'core.attributesFile=/dev/null', '-c', 'core.quotepath=off', '-c', 'color.ui=never', '-c', 'diff.noprefix=false', '-c', 'diff.interHunkContext=0', '-c', 'diff.mnemonicPrefix=false', '-c', 'diff.relative=false'];
const git = (args, root, enc = 'utf8') => { const r = spawnSync('git', [...GITC, ...args], { cwd: root, env: GIT_ENV, encoding: enc, maxBuffer: 256 << 20 }); if (r.error) throw r.error; return r; };
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const blobOid = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
let endChecked = null;
/** SCOPE_END's src tree: { path: blobOid }, read by full id with replace refs off; refuses if the id does not resolve. */
function endTree(root) {
  if (endChecked !== root) {
    const r = git(['rev-parse', '--verify', '--end-of-options', `${SCOPE_END_OID}^{commit}`], root);
    if (r.status !== 0 || r.stdout.trim() !== SCOPE_END_OID) throw new Error(`SCOPE_END ${SCOPE_END_OID} is not a commit in ${root}`);
    endChecked = root;
  }
  const out = {};
  const r = git(['ls-tree', '-r', '-z', '--full-tree', SCOPE_END_OID, '--', 'src'], root);
  for (const rec of r.stdout.split('\0').filter(Boolean)) { const [meta, f] = rec.split('\t'); const [mode, type, oid] = meta.split(' '); if (type === 'blob') out[f] = { oid, mode }; }
  return out;
}
const endBlob = (root, oid) => git(['cat-file', 'blob', oid], root, 'buffer').stdout;
/** Every path under root/src: regular files by content; a symlink by its target text, marked so it never equals a blob. */
function workTree(root) {
  const out = {};
  const walk = (dir, rel) => { for (const n of fs.readdirSync(dir).sort()) { const a = path.join(dir, n), r = `${rel}/${n}`, st = fs.lstatSync(a); if (st.isSymbolicLink()) out[r] = { link: fs.readlinkSync(a) }; else if (st.isDirectory()) walk(a, r); else out[r] = { abs: a }; } };
  if (fs.existsSync(path.join(root, 'src'))) walk(path.join(root, 'src'), 'src');
  return out;
}
/** Zero-context diff of two byte buffers, as `git diff -U0` prints it for path f, computed outside any repository. */
function diffBytes(f, a, b) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-diff-'));
  try {
    fs.writeFileSync(path.join(d, 'a'), a); fs.writeFileSync(path.join(d, 'b'), b);
    const r = spawnSync('git', [...GITC, 'diff', '--no-index', '--text', '--no-renames', '--no-color', '--no-ext-diff', '--no-textconv', '-U0', 'a', 'b'], { cwd: d, env: GIT_ENV, encoding: 'utf8', maxBuffer: 256 << 20 });
    if (r.status !== 0 && r.status !== 1) throw new Error(`git diff --no-index failed: ${r.stderr}`);
    return r.stdout.split('\n').filter((l) => !/^index /.test(l)).map((l) => l
      .replace(/^diff --git a\/a b\/b$/, `diff --git a/${f} b/${f}`).replace(/^--- a\/a$/, `--- a/${f}`).replace(/^\+\+\+ b\/b$/, `+++ b/${f}`)
      // hunk-header trailing context (the "function name" git guesses) depends on git's version: dropped
      .replace(/^(@@ [^@]+ @@).*$/, '$1')).join('\n');
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
}
/** The file's diff against SCOPE_END, zero context, without the `index` line (blob ids): the authorized unit. */
export function authDiff(root, f) {
  const e = endTree(root)[f]; const abs = path.join(root, f);
  return diffBytes(f, e ? endBlob(root, e.oid) : Buffer.alloc(0), fs.existsSync(abs) ? fs.readFileSync(abs) : Buffer.alloc(0));
}
/** Check an authorization record's integrity and the file's current diff against it. '' when it holds. */
export function authorizationProblem(root, f, a) {
  if (!a || typeof a.diff !== 'string') return 'no authorization record';
  if (sha(a.diff) !== a.sha256) return 'authorization record inconsistent (its diff text does not hash to its sha256)';
  if (!a.by || !a.candidates) return 'authorization record has no HUMAN reference or candidate';
  if (NEVER_PIN.some((re) => re.test(f)) && a.neverPin !== true) return 'a NEVER_PIN file: its authorization must say so explicitly (neverPin: true, `--authorize … --never-pin`)';
  const cur = authDiff(root, f);
  if (sha(cur) !== a.sha256) {
    const want = new Set(a.diff.split('\n')), extra = cur.split('\n').filter((l) => /^[+-][^+-]/.test(l) && !want.has(l));
    return `differs from its HUMAN authorization (${a.candidates}): the exception would expand${extra.length ? `; unauthorized lines: ${extra.slice(0, 3).map((l) => JSON.stringify(l.slice(0, 80))).join(', ')}` : ''}`;
  }
  return '';
}

/** The open phase as it is: { file: { sha256, plus, minus } | { new:true, sha256 } | { deleted:true } }, by bytes. */
export function openPhaseDiff(root = process.cwd() + '/') {
  const end = endTree(root), here = workTree(root);
  const out = {};
  for (const f of [...new Set([...Object.keys(end), ...Object.keys(here)])].sort()) {
    const e = end[f], w = here[f];
    if (!w) { out[f] = { deleted: true }; continue; }
    if (w.link !== undefined) { out[f] = { ...(e ? {} : { new: true }), symlink: true, sha256: sha(`symlink:${w.link}`), plus: 0, minus: 0 }; continue; }
    const buf = fs.readFileSync(w.abs);
    if (!e) { out[f] = { new: true, sha256: sha(buf) }; continue; }
    if (e.mode === '100644' || e.mode === '100755') { if (blobOid(buf) === e.oid) continue; }
    const d = diffBytes(f, endBlob(root, e.oid), buf).split('\n');
    const plus = d.filter((l) => l.startsWith('+') && !l.startsWith('+++ ')).length, minus = d.filter((l) => l.startsWith('-') && !l.startsWith('--- ')).length;
    out[f] = { sha256: sha(buf), plus, minus };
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
  const exc = exceptions.length ? `; ${exceptions.length} frozen file(s) differ only by their authorized diff: ${exceptions.map((f) => `${NEVER_PIN.some((re) => re.test(f)) ? 'NEVER_PIN EXCEPTION ' : ''}${f.replace(/^src\/(systems|scenes|entities)\//, '')} [${auth.authorizations[f].candidates} — ${auth.authorizations[f].by}]`).join('; ')}` : '';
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
    const np = NEVER_PIN.some((re) => re.test(f));
    if (np && !process.argv.includes('--never-pin')) { console.error(`REFUSED: ${f} is NEVER_PIN; recording an exception to it needs --never-pin (and an explicit HUMAN instruction naming it)`); process.exit(2); }
    auth.authorizations[f] = { by, candidates, ...(np ? { neverPin: true } : {}), recordedAt: new Date().toISOString(), plus: cur.plus, minus: cur.minus, sha256: sha(diff), diff };
    fs.writeFileSync(AUTH_FILE(root), JSON.stringify(auth, null, 2) + '\n');
    console.log(`AUTHORIZED ${f}: +${cur.plus} -${cur.minus} against ${SCOPE_END} [${candidates}] by: ${by}\nThis records a HUMAN decision. Commit it only on that explicit instruction; the diff is in tests/scope-authorizations.json.`);
  } else {
    const r = openPhaseScope(root);
    console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${r.detail}`);
    process.exit(r.ok ? 0 : 1);
  }
}
