// IMPACT MAP VALIDATION (EFI-2 §7E): does the selector pick the suites that actually catch a change?
//
// No browser. Two kinds of change are applied to a throwaway worktree at the coverage map's commit, and the
// selector (select.mjs `select()`) is asked what to run:
//
//   PLANTED DEFECTS — source mutants from tests/lab/src-mutants.mjs whose catching suite is PROVEN: that suite
//   was run on the mutant and failed, and passed on the unmodified game (tests/exp/suite-mutant.mjs; evidence
//   named per mutant below). A miss here is a selector defect.
//
//   HISTORICAL CHANGES — real commits that changed src/ together with smoke suites in the same commit. Each
//   commit's src change is REVERSED onto the map's tree (the old code comes back, as a regression would), and
//   the suites that commit added or edited are the expected selection. A commit whose reverse no longer applies
//   is skipped and counted. This is weaker evidence than a planted defect (a suite edited in the same commit is
//   only presumed to guard it), so misses are listed for reading, not counted as selector defects by themselves.
//
// For every case it reports: expected suites selected by evidence (coverage, owner, reader, import), selected
// only through the run-everything fallback, or MISSED; the selection's size; and the sequential wall time of the
// selection against the whole universe, from the map's own per-suite times (a collection is a timed run).
//
// usage: node tests/impact/validate.mjs [--map=tests/impact/coverage-map.json] [--hist=60] [--depth=3000] [--json=out.json]
//   --hist: at most this many historical commits judged; --depth: how far back src-changing commits are searched
import { execSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { select } from './select.mjs';
import { SRC_MUTANTS } from '../lab/src-mutants.mjs';

const ROOT = path.resolve(new URL('../..', import.meta.url).pathname);
const opt = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const MAP = path.resolve(ROOT, String(opt('map', 'tests/impact/coverage-map.json')));
const HIST = +opt('hist', 60), DEPTH = +opt('depth', 3000), JSONOUT = opt('json', null);
if (!fs.existsSync(MAP)) { console.error(`no coverage map at ${path.relative(ROOT, MAP)}: node tests/impact/collect.mjs`); process.exit(2); }
const map = JSON.parse(fs.readFileSync(MAP, 'utf8'));
const U = map.universe;
const secs = (list) => list.reduce((n, s) => n + (map.suites[s]?.secs || 0), 0);
const FULL = secs(U);

// Proven catchers (suite FAILS on the mutant, PASSES on the game), with the evidence that proves it.
const PLANTED = [
  { mutant: 'nade-tick-half', expect: ['smoke-captain-closeout'], evidence: 'raw/w5/ab4 (repaired file, 3 reps none PASS)' },
  { mutant: 'captain-trace-sticks', expect: ['smoke-captain-closeout'], evidence: 'raw/w5/ab4' },
  { mutant: 'captain-swap-restart', expect: ['smoke-captain-visual'], evidence: 'raw/w5/ab1' },
  { mutant: 'champion-slot-early', expect: ['smoke-champion-placement'], evidence: 'raw/w5/ab1' },
  { mutant: 'captel-one-super', expect: ['smoke-captel'], evidence: 'raw/w5/ab2' },
  { mutant: 'captain-keeps-field', expect: ['smoke-arcgrenade'], evidence: 'raw/w5/arcgrenade-ab.txt' },
  { mutant: 'captain-sweeps-all', expect: ['smoke-arcgrenade'], evidence: 'raw/w5/arcgrenade-ab.txt' },
];

const git = (args, cwd = ROOT) => execFileSync('git', ['-c', 'core.quotepath=off', '-c', 'color.ui=never', ...args], { cwd, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['pipe', 'pipe', 'pipe'] });
const wt = fs.mkdtempSync(path.join(os.tmpdir(), 'crix-impact-validate-'));
const cleanup = () => { try { git(['worktree', 'remove', '--force', wt]); } catch (_) { fs.rmSync(wt, { recursive: true, force: true }); try { git(['worktree', 'prune']); } catch (_) { /* gone */ } } };
process.on('exit', cleanup); process.on('SIGINT', () => process.exit(130)); process.on('SIGTERM', () => process.exit(143));
git(['worktree', 'add', '--detach', '--quiet', wt, map.commit]);
const reset = () => { git(['reset', '--hard', '--quiet', 'HEAD'], wt); git(['clean', '-fdq', '--', 'src'], wt); };   // also clears a failed 3-way apply's unmerged entries

function judge(name, kind, expect, note) {
  const r = select({ base: map.commit, mapPath: MAP, root: wt });
  const byEvidence = expect.filter((s) => r.reasons[s]);
  const byFallback = expect.filter((s) => !r.reasons[s] && r.all);
  const missed = expect.filter((s) => !r.selected.includes(s));
  const row = { name, kind, note, expect, byEvidence, byFallback, missed, all: r.all, fallbacks: r.fallbacks.slice(0, 3), selected: r.selected.length, universe: U.length,
    secsSelected: secs(r.selected), secsFull: FULL, reasons: Object.fromEntries(expect.filter((s) => r.reasons[s]).map((s) => [s, r.reasons[s]])) };
  const v = missed.length ? 'MISSED' : byFallback.length ? 'FALLBACK' : 'SELECTED';
  console.log(`${v.padEnd(9)} ${kind.padEnd(10)} ${name.padEnd(34)} ${r.all ? 'ALL' : `${r.selected.length}/${U.length}`} suites, ${Math.round(row.secsSelected / 60)} of ${Math.round(FULL / 60)} min | expect ${expect.join(',')}${missed.length ? ` | MISSED ${missed.join(',')}` : ''}${r.all ? ` | fallback: ${r.fallbacks[0]}` : ` | why: ${expect.filter((s) => r.reasons[s]).map((s) => r.reasons[s][0]).join('; ')}`}`);
  return row;
}

console.log(`IMPACT VALIDATION | map ${map.commit.slice(0, 10)} (${map.universeKind}, ${U.length} suites, ${map.runs} run${map.runs > 1 ? 's' : ''}, full sequential ${Math.round(FULL / 60)} min) | ${new Date().toISOString()}\n`);
const rows = [];

console.log('— planted defects (catching suite proven by a mutant A/B) —');
for (const p of PLANTED) {
  const m = SRC_MUTANTS[p.mutant]; if (!m) { console.log(`SKIP      planted    ${p.mutant}: not in src-mutants.mjs`); continue; }
  reset();
  let ok = true;
  for (const pt of m.patches) {
    const f = path.join(wt, pt.file); const t = fs.readFileSync(f, 'utf8');
    if (t.split(pt.find).length - 1 !== 1) { ok = false; break; }
    fs.writeFileSync(f, t.replace(pt.find, pt.replace));
  }
  if (!ok) { console.log(`SKIP      planted    ${p.mutant}: patch does not match the map's tree exactly once`); continue; }
  rows.push(judge(p.mutant, 'planted', p.expect.filter((s) => U.includes(s)), p.evidence));
}

console.log(`\n— historical changes (a commit's src change reversed onto the map's tree; expected = the smoke suites that commit edited) —`);
const log = git(['log', '--no-renames', '--format=%H', '-n', String(DEPTH), map.commit, '--', 'src']).split('\n').filter(Boolean);
let tried = 0, skippedApply = 0, noSuite = 0;
for (const h of log) {
  if (tried >= HIST) break;
  if (git(['rev-list', '--parents', '-n', '1', h]).trim().split(' ').length !== 2) continue;   // merges: skip
  const files = git(['diff-tree', '--no-commit-id', '--no-renames', '--name-only', '-r', h]).split('\n').filter(Boolean);
  const suites = [...new Set(files.filter((f) => /^tests\/smoke-[a-z0-9-]+\.mjs$/.test(f)).map((f) => path.basename(f, '.mjs')))].filter((s) => U.includes(s));
  if (!suites.length) { noSuite++; continue; }
  reset();
  const patch = git(['diff', '--no-renames', '--no-color', '--no-ext-diff', '--binary', h, `${h}^`, '--', 'src']);
  if (!patch.trim()) continue;
  try { execFileSync('git', ['apply', '--3way', '--whitespace=nowarn', '-'], { cwd: wt, input: patch, stdio: ['pipe', 'ignore', 'ignore'] }); } catch (_) { skippedApply++; reset(); continue; }
  tried++;
  const subj = git(['log', '-1', '--format=%s', h]).trim();
  // A change whose changed lines are all `//` comments or blank cannot change what any suite observes: select.mjs
  // ignores such lines for coverage, and a miss there is the oracle's (the commit's suite edits were unrelated),
  // not the selector's. Labelled, still counted in MISSED.
  const changed = patch.split('\n').filter((l) => /^[-+]/.test(l) && !/^(---|\+\+\+) /.test(l)).map((l) => l.slice(1).trim());
  const commentOnly = changed.every((l) => l === '' || l.startsWith('//'));
  const row = judge(`${h.slice(0, 7)} ${subj.slice(0, 26)}`, 'historical', suites, subj);
  row.commentOnly = commentOnly;
  if (row.missed.length) console.log(`          ${commentOnly ? 'the reversed change is comments and blank lines only: no suite can observe it' : 'the missed suite(s) never executed the changed code in the map run; whether they catch the reversal takes a run of them on it'}`);
  rows.push(row);
}
reset();

const sum = (k) => rows.filter((r) => r.kind === k);
for (const k of ['planted', 'historical']) {
  const R = sum(k); if (!R.length) continue;
  const exp = R.reduce((n, r) => n + r.expect.length, 0), ev = R.reduce((n, r) => n + r.byEvidence.length, 0), fb = R.reduce((n, r) => n + r.byFallback.length, 0), ms = R.reduce((n, r) => n + r.missed.length, 0);
  // savings are claimed only where the selection held every expected suite (impact review 2, finding 3)
  const narrowed = R.filter((r) => !r.all && !r.missed.length);
  const meanSel = narrowed.length ? narrowed.reduce((n, r) => n + r.secsSelected, 0) / narrowed.length : 0;
  console.log(`\n${k}: ${R.length} changes, ${exp} expected suite selections — by evidence ${ev}, by fallback ${fb}, MISSED ${ms}. Narrowed (no fallback, nothing missed) in ${narrowed.length}/${R.length}; their mean selection ${Math.round(meanSel / 60)} min of ${Math.round(FULL / 60)} (sequential, map timings).`);
  // which rule selected each expected suite: coverage alone is the map's own evidence; readers and owners would
  // select without any map (impact review 2, finding 3)
  const by = { coverage: 0, 'source-text reader': 0, 'contract owner': 0, 'failed collection': 0, other: 0 };
  for (const r of R) for (const s of r.byEvidence) { const w = (r.reasons[s] || []).join(' | '); by[/executed the function/.test(w) ? 'coverage' : /as source text|whole src/.test(w) ? 'source-text reader' : /contract owner/.test(w) ? 'contract owner' : /did not exit 0/.test(w) ? 'failed collection' : 'other']++; }
  console.log(`  expected suites selected by evidence (coverage where it applied, else reader, else owner): ${Object.entries(by).filter(([, n]) => n).map(([k2, n]) => `${k2} ${n}`).join(', ')}`);
  if (k === 'historical' && ms) { const co = R.filter((r) => r.commentOnly).reduce((n, r) => n + r.missed.length, 0); console.log(`  of the ${ms} MISSED: ${co} in comment-only changes (unobservable), ${ms - co} in code changes (listed above, to be settled by a run)`); }
}
console.log(`historical commits: ${tried} reversed and judged, ${skippedApply} whose reverse no longer applies (skipped), ${noSuite} with no smoke-suite edit in the universe (not a case).`);
if (JSONOUT) fs.writeFileSync(path.resolve(JSONOUT), JSON.stringify({ map: { commit: map.commit, universe: map.universeKind, n: U.length, runs: map.runs, fullSecs: FULL }, at: new Date().toISOString(), rows, tried, skippedApply, noSuite }, null, 1));
process.exit(rows.some((r) => r.kind === 'planted' && r.missed.length) ? 1 : 0);
