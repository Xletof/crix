// IMPACT SELECTION — which suites a change can affect, conservatively (HANDOVER register #30).
//
// This is an ITERATION tool. It never replaces a release gate: `npm run smoke` (run-all), the phase suites and the
// HUMAN handset verdict stay exactly what they were. It answers "what must I re-run after this edit?" with a
// superset, and says why for every suite it picks and every fallback it takes.
//
// Evidence used, in order:
//   1. tests/impact/coverage-map.json (tests/impact/collect.mjs): for each suite, every function of src/ it
//      EXECUTED, as a span in the committed file at the map's commit.
//   2. The diff of the change (git diff -U0 <base> [<head>], untracked files included), hunk by hunk.
//   3. Static imports among tests/*.mjs (a helper change selects every suite that imports it, transitively) and
//      from tests into src/ (a suite that imports a src module directly is selected when that module changes).
//   3b. SOURCE-TEXT READERS: a test file that names a src path anywhere in its text — a frozen-file `git diff`
//      list, a readFileSync of a module, a dynamic import(new URL('../src/…')) run in Node — is selected on ANY
//      change to that path (comments, renames and deletions included), and so is every suite importing that file;
//      a directory literal covers its files; a test that reads the whole tree (`-- src`, the scope ledger,
//      b0-scope) is selected on any src change. Coverage cannot see these: they read text, not run code.
//   4. CONTRACT OWNERS: each frozen system of CLAUDE.md "Human gates" names its owner suites (OWNERS below; the
//      list was completed after the EFI-2 impact review); any code change in an owned file selects all of them,
//      whatever coverage says.
//   COVERAGE IS A SAMPLE (EFI-2 review): suites are nondeterministic, and two collections of identical source
//   credited different suites on 20% of spans. Every printed selection says how many runs the map holds.
//
// Rules (a suite is selected when ANY applies; ALL means every suite of the universe):
//   - a src hunk inside a function: every suite that executed a function whose span contains the hunk; if the
//     INNERMOST function containing it has no execution record (an outer one ran, the inner one never did): ALL;
//   - a src hunk outside every function (imports, top-level code, class bodies, registries, constants): ALL;
//   - a hunk in a function NO suite executed in the map run: ALL (no evidence of who covers it is not evidence
//     that nobody does: coverage is one run of nondeterministic suites);
//   - any src change between the map's commit and the base (the map is stale: new call paths), a file whose blob
//     differs from the map's, a new, deleted or renamed src file (renames are read as delete + add), a non-JS src
//     file, or a src file the map never saw: ALL;
//   - a suite whose coverage collection did not exit 0, or recorded functions it could not locate in a changed
//     file: always selected for that file;
//   - (EFI-2 review 2) a hunk in a function whose text appears more than once in the file (coverage credits every
//     copy): ALL; the innermost function's own span must end where it ends and start across a name-only prefix,
//     so a curried arrow's or a class field's enclosing span does not count: otherwise ALL; a partial map (a
//     universe suite never collected): ALL; a suite or test helper edited between the map's commit and the base:
//     that suite / its importers; an app entry, build or dependency file changed in between: ALL; a run-all suite
//     the map never saw: always selected;
//   - index.html, public/, package*.json, vite.config.js, .github/, anything unrecognised: ALL;
//   - docs, markdown, tests/lab/, tests/impact/, .claude/: nothing to run (they do not reach a suite's run);
//   - comment-only and blank lines are ignored for COVERAGE selection (only `//` and blank lines: a line starting
//     with `*` counts as code); source-text readers and contract owners are selected on any change.
//   git is read with --no-renames, NUL-separated paths and no colour / external diff / textconv.
//   Tier 1 (tests/scope-sections.mjs, ~10 s) is ALWAYS listed: frozen-file contracts are git checks, cheap and
//   global.
//
// usage: node tests/impact/select.mjs [--base=<ref>] [--head=<ref>] [--map=tests/impact/coverage-map.json] [--json]
//        default base: the map's commit; default head: the working tree.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseAst } from 'rollup/parseAst';

const ROOT = path.resolve(new URL('../..', import.meta.url).pathname);
const opt = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : (process.argv.includes(`--${k}`) ? true : d); };

// Frozen systems (CLAUDE.md "Human gates") and the suites that own their contracts. A code change in an owned file
// selects every owner, whatever the coverage map says. Phase suites outside run-all are listed by name; the
// selector reports them even when the universe is run-all only.
export const OWNERS = [
  { system: 'Vader', files: [/^src\/entities\/Boss\.js$/, /^src\/data\/bossMoves\.js$/], suites: ['smoke-boss', 'smoke-boss-moves', 'smoke-vader'] },
  { system: 'camera', files: [/^src\/systems\/CameraDirector\.js$/], suites: ['smoke-camera'] },
  { system: 'arenas', files: [/^src\/data\/rooms\.js$/], suites: ['smoke-arena', 'smoke-hangar', 'smoke-junction', 'smoke-detention'] },
  { system: 'encounter composition', files: [/^src\/data\/encounters\.js$/], suites: ['smoke-encounters', 'smoke-encdbg', 'smoke-endless'] },
  { system: 'Champion placement / VANGUARD', files: [/^src\/entities\/Champion\.js$/, /^src\/data\/champions\.js$/], suites: ['smoke-champion', 'smoke-champion-placement', 'smoke-vanguard-screen', 'smoke-vanguard-front', 'smoke-vanguard-reinforce'] },
  { system: 'Shock Captain', files: [/^src\/entities\/ShockCaptain\.js$/, /^src\/systems\/CaptainTelemetry\.js$/], suites: ['smoke-captain', 'smoke-captain-state', 'smoke-captain-damage', 'smoke-captain-step', 'smoke-captain-rifle', 'smoke-captain-visual', 'smoke-captain-closeout', 'smoke-captel'] },
  { system: 'scripted moves', files: [/^src\/systems\/MoveScript\.js$/, /^src\/systems\/Telegraph\.js$/], suites: ['smoke-moves', 'smoke-boss-moves'] },
  { system: 'B2 Super package (HUMAN-approved B2-R10)', files: [/^src\/systems\/b2[A-Za-z0-9]*\.js$/], suites: ['smoke-b2r10', 'smoke-b2r9', 'smoke-b2r8'] },
  // added after the EFI-2 impact review (finding 8): the remaining frozen systems of CLAUDE.md "Human gates"
  { system: 'roster visuals', files: [/^src\/systems\/(rosterPaint|rosterWeaponFx|gunnerMuzzle)\.js$/], suites: ['smoke-roster-2b', 'smoke-roster-gunner', 'smoke-roster-seams'] },
  { system: 'movement v2.2 / gait v2', files: [/^src\/systems\/(actorMotion|rosterGait)\.js$/], suites: ['smoke-move-v2', 'smoke-gait-v2'] },
  { system: 'Bulwark field, Demolisher, Bulwark stuck-B, free-Bulwark T2', files: [/^src\/systems\/(bulwark[A-Za-z]*|demolisherPayload|shieldContact)\.js$/], suites: ['smoke-bulwark', 'smoke-bulwark-stuck', 'smoke-bulwark-angle', 'smoke-demolisher', 'smoke-stuck-audit'] },
  { system: 'Marksman stuck-B, Marksman T1', files: [/^src\/systems\/(marksman[A-Za-z]*|firingSpot)\.js$/], suites: ['smoke-marksman-stuck', 'smoke-marksman-angle', 'smoke-stuck-audit'] },
  { system: 'R1 production default (the gameplay baseline)', files: [/^src\/systems\/debug\.js$/], suites: ['smoke-integration-r0', 'smoke-debug'] },
  { system: 'Visual Identity V2C', files: [/^src\/systems\/(visualPilot|vpPaint|vpHangar)\.js$/], suites: ['smoke-visual-pilot'] },
  { system: 'P1 combat polish', files: [/^src\/systems\/p1[A-Za-z]*\.js$/], suites: ['smoke-polish-p1'] },
  { system: 'P2-A3 weapon presentation', files: [/^src\/systems\/(p2a[A-Za-z0-9]*)\.js$/], suites: ['smoke-fx-p2a3', 'smoke-fx-p2a2', 'smoke-fx-p2a'] },
];
// Coverage comes from runs of NONDETERMINISTIC suites (AI cooldowns draw from Math.random; the harness runs at
// 6-20 fps). EFI-2 measured two collections of the same source: 20% of shared spans credited a different set of
// suites (review finding 2). A selection is a superset of what the map's runs observed, never of every run.
export const RISK = 'coverage is a sample: a suite that did not reach this code in the map\'s run(s) is not selected; two runs of identical source disagreed on 20% of spans (EFI-2). Tier 3 iterates; `npm run smoke` gates.';

const TIER1 = 'node tests/scope-sections.mjs';
const NOTHING = [/^docs\//, /\.md$/, /^tests\/lab\//, /^tests\/impact\//, /^\.claude\//, /^HANDOVER/, /^tests\/scope-pins\.json$/];
const ALLPATHS = [/^index\.html$/, /^public\//, /^package(-lock)?\.json$/, /^vite\.config\.js$/, /^\.github\//];

function functionSpans(text) {
  const out = [];
  const walk = (n) => {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression') out.push([n.start, n.end]);
    for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); }
  };
  walk(parseAst(text));
  return out;
}

const lineStarts = (t) => { const s = [0]; for (let i = 0; i < t.length; i++) if (t[i] === '\n') s.push(i + 1); return s; };

export function select({ base, head = null, mapPath, root = ROOT } = {}) {
  const sh = (c) => execSync(c, { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] });
  const map = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
  const U = map.universe;
  base = base || map.commit;
  const reasons = new Map();   // suite -> [reason]
  const fallbacks = [];
  const add = (s, why) => { if (!reasons.has(s)) reasons.set(s, []); if (reasons.get(s).length < 6) reasons.get(s).push(why); };
  const ALL = (why) => { fallbacks.push(why); };
  const bits = (hex) => { const v = BigInt('0x' + (hex || '0')); return U.filter((_, i) => (v >> BigInt(i)) & 1n); };
  const range = head ? `${base} ${head}` : base;
  const GIT = 'git -c core.quotepath=off -c color.ui=never ', DIFF = 'diff --no-renames --no-color --no-ext-diff --no-textconv';
  const z = sh(`${GIT}${DIFF} --name-status -z ${range}`).split('\0'); z.pop();
  const changed = []; for (let i = 0; i + 1 < z.length; i += 2) changed.push({ st: z[i][0], f: z[i + 1] });
  if (!head) for (const f of sh(`${GIT}ls-files -z --others --exclude-standard`).split('\0').filter(Boolean)) changed.push({ st: 'A', f });
  // the map must describe the base: any src change between them can add call paths the map has never seen
  const drift = map.commit === base ? '' : sh(`${GIT}${DIFF} --name-only -z ${map.commit} ${base} -- src`).split('\0').filter(Boolean);
  if (drift.length) ALL(`coverage map ${map.commit.slice(0, 7)} is stale for base ${String(base).slice(0, 7)}: ${drift.length} src file(s) changed in between (${drift.slice(0, 3).join(', ')}); rebuild the map`);
  const failedCollect = U.filter((s) => map.suites[s] && map.suites[s].exit !== 0);
  // A map is partial if a suite of its universe has no collection record (collect --only): its suites would never
  // be selected (review finding 10).
  const uncollected = U.filter((s) => !map.suites[s]);
  if (uncollected.length) ALL(`coverage map is partial: ${uncollected.length} suite(s) of its universe were never collected (${uncollected.slice(0, 3).join(', ')})`);
  // Suites in today's universe that the map has never seen (added to run-all after it): always selected (finding 5).
  let current = U; try { const ra = fs.readFileSync(path.join(root, 'tests/run-all.mjs'), 'utf8'); const i0 = ra.indexOf('const TESTS = ['); if (i0 >= 0 && map.universeKind === 'run-all') current = [...ra.slice(i0, ra.indexOf('];', i0)).matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]); } catch (_) { /* keep U */ }
  const unseen = current.filter((s) => !U.includes(s));
  // Non-src drift between the map and the base (finding 5): a suite or a test helper edited since the map was
  // collected ran differently then; application config changes mean the whole map may describe another app.
  const driftOther = map.commit === base ? [] : sh(`${GIT}${DIFF} --name-only -z ${map.commit} ${base}`).split('\0').filter((f) => f && !f.startsWith('src/'));
  for (const f of driftOther) {
    if (NOTHING.some((re) => re.test(f))) continue;
    if (ALLPATHS.some((re) => re.test(f))) { ALL(`${f} changed between map ${map.commit.slice(0, 7)} and base ${String(base).slice(0, 7)} (application entry / build / dependency): rebuild the map`); continue; }
    if (f.startsWith('tests/')) changed.push({ st: 'M', f, drift: true });
  }

  // static import graph of tests/*.mjs
  const testFiles = fs.readdirSync(path.join(root, 'tests')).filter((f) => f.endsWith('.mjs'));
  const imports = new Map(testFiles.map((f) => [f, [...fs.readFileSync(path.join(root, 'tests', f), 'utf8').matchAll(/from\s+'(\.\.?\/[^']+)'/g)].map((m) => path.normalize(path.join('tests', m[1])))]));
  const importersOf = (target) => { const seen = new Set(); const q = [target]; while (q.length) { const t = q.shift(); for (const [f, deps] of imports) if (deps.includes(t) && !seen.has(f)) { seen.add(f); q.push(path.join('tests', f)); } } return [...seen].map((f) => f.replace(/\.mjs$/, '')); };

  // source-text readers: src paths named anywhere in a test file's text
  const SRC_LIT = /(?:\.\.\/)?(src\/[A-Za-z0-9_\-./]*[A-Za-z0-9_\-])/g;
  const WHOLE = /--\s+src(?=[\s'"`])|['"`]src\/?['"`]|b0-scope\.mjs|scope-ledger\.mjs/;
  const reads = new Map(testFiles.map((f) => { const t = fs.readFileSync(path.join(root, 'tests', f), 'utf8'); return [f, { paths: [...new Set([...t.matchAll(SRC_LIT)].map((m) => m[1]))], whole: WHOLE.test(t) }]; }));
  const readersOf = (srcFile) => {
    const out = new Set();
    for (const [tf, r] of reads) {
      const lit = r.paths.find((p) => p === srcFile || srcFile.startsWith(p.replace(/\/$/, '') + '/'));
      if (!lit && !r.whole) continue;
      const why = lit ? `reads ${lit} as source text` : 'reads the whole src tree through git (scope check)';
      const name = tf.replace(/\.mjs$/, '');
      out.add([name, why, !!lit]);
      for (const s of importersOf(path.join('tests', tf))) out.add([s, `${why} (via ${tf})`, !!lit]);
    }
    return [...out];
  };

  for (const s of unseen) add(s, 'in run-all but not in the coverage map (added after it): always selected');
  for (const { st, f, drift: dr } of changed) {
    if (NOTHING.some((re) => re.test(f))) continue;
    if (f.startsWith('tests/')) {
      const name = path.basename(f).replace(/\.mjs$/, '');
      const when = dr ? ' since the map was collected' : '';
      if (U.includes(name)) add(name, `its own file changed${when} (${f})`);
      for (const s of importersOf(f)) if (U.includes(s)) add(s, `imports ${f}${when ? ', changed' + when : ''}`);
      continue;
    }
    if (ALLPATHS.some((re) => re.test(f))) { ALL(`${f}: application entry / build / dependency change`); continue; }
    if (!f.startsWith('src/')) { ALL(`${f}: unrecognised path`); continue; }
    for (const s of importersOf(f)) if (U.includes(s)) add(s, `imports ${f} directly`);
    // outside the universe, a suite that NAMES this file is reported, like an owner (review 2, finding 8); the
    // whole-tree scope checks outside it are not (they read every src change and would drown the list)
    for (const [s, why, named] of readersOf(f)) if (U.includes(s) || (named && /^smoke-/.test(s))) add(s, why);
    for (const o of OWNERS) if (o.files.some((re) => re.test(f))) for (const s of o.suites) add(s, `contract owner: ${o.system} (${f})`);
    if (!f.endsWith('.js')) { ALL(`${f}: non-JS src file`); continue; }
    if (st !== 'M') { ALL(`${f}: ${st === 'A' ? 'new' : st === 'D' ? 'deleted' : `status ${st}`} src file`); continue; }
    const F = map.files[f];
    if (!F) { ALL(`${f}: no suite loaded it in the map run, or it is new since the map`); continue; }
    let baseBlob = null; try { baseBlob = sh(`git rev-parse '${base}:${f.replace(/'/g, `'\\''`)}'`).trim(); } catch (_) { /* absent */ }
    if (F.blob !== baseBlob) { ALL(`${f}: coverage map is stale for this file (changed between map ${map.commit.slice(0, 7)} and base ${String(base).slice(0, 7)}); rebuild the map`); continue; }
    for (const s of bits(F.unmapped)) add(s, `executed functions in ${f} it could not locate (conservative)`);
    for (const s of failedCollect) add(s, 'its coverage collection did not exit 0 (always selected)');
    const baseText = sh(`${GIT}show '${base}:${f.replace(/'/g, `'\\''`)}'`);
    let fnSpans; try { fnSpans = functionSpans(baseText); } catch (e) { ALL(`${f}: base version does not parse (${e.message})`); continue; }
    const LS = lineStarts(baseText);
    const spans = Object.entries(F.spans).map(([k, m]) => { const [a, b] = k.split(':').map(Number); return { a, b, m }; });
    const diff = sh(`${GIT}${DIFF} -U0 ${base} ${head || ''} -- '${f.replace(/'/g, `'\\''`)}'`).split('\n');
    for (let i = 0; i < diff.length; i++) {
      const h = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(diff[i]); if (!h) continue;
      const a = +h[1], b = h[2] === undefined ? 1 : +h[2];
      const body = []; for (let j = i + 1; j < diff.length && !diff[j].startsWith('@@'); j++) body.push(diff[j]);
      const code = body.filter((l) => /^[+-]/.test(l)).map((l) => l.slice(1).trim()).filter((t) => t && !t.startsWith('//'));
      if (!code.length) continue;   // comment-only / blank hunk
      // the hunk's position in the BASE file: removed lines' span, or the insertion point after line a
      const p0 = b > 0 ? LS[a - 1] : (LS[a] ?? baseText.length) - 1;
      const p1 = b > 0 ? (LS[a - 1 + b] ?? baseText.length) - 1 : p0 + 1;
      const where = `${f}:${a}`;
      const around = fnSpans.filter(([s, e]) => s < p0 && p1 <= e);
      if (!around.length) { ALL(`${where}: change outside every function (top-level code)`); continue; }
      const hit = spans.filter((sp) => sp.a <= p0 && p1 <= sp.b);
      if (!hit.length) { ALL(`${where}: inside a function no suite executed in the map run`); continue; }
      // the innermost function must itself have run: an executed span that contains the hunk and ends inside it
      // (V8 may start a method's range at its name or `async`, so the start is allowed up to 64 chars early)
      const [is, ie] = around.reduce((m, x) => (x[1] - x[0] < m[1] - m[0] ? x : m));
      // The innermost function's OWN span must have run: it ends exactly where the function ends and starts at it
      // or up to 64 chars earlier across a NAME-ONLY prefix (V8 starts a method at its name, `get`, `static` or
      // `async`). A prefix holding `=`, `(` or `>` belongs to an enclosing function or to a class-field
      // initialiser that ends at the same character (a curried arrow, a last class field): review finding 7.
      const own = (sp) => sp.b === ie && sp.a <= is && sp.a >= is - 64 && /^[\s\w$#*]*$/.test(baseText.slice(sp.a, is));
      if (!hit.some(own)) { ALL(`${where}: its innermost function never ran in the map run (only an enclosing one did)`); continue; }
      // Identical function text elsewhere in the file: collect.mjs credits every copy, so a copy that never ran
      // would inherit the other's suites (review finding 6). Run everything instead of guessing.
      const ftext = baseText.slice(is, ie), copies = baseText.split(ftext).length - 1;
      if (copies > 1) { ALL(`${where}: its function's text appears ${copies} times in ${f}; coverage cannot tell the copies apart`); continue; }
      for (const sp of hit) for (const s of bits(sp.m)) add(s, `executed the function containing ${where}`);
    }
  }
  const all = fallbacks.length > 0;
  const UU = [...U, ...unseen];
  const selected = all ? UU : UU.filter((s) => reasons.has(s));
  const outside = [...reasons.keys()].filter((s) => !UU.includes(s));
  return { risk: RISK, unseen, map: { commit: map.commit, built: map.built, universe: map.universeKind, runs: map.runs }, base, head: head || '(working tree)', all, fallbacks, selected, outside, reasons: Object.fromEntries(reasons), tier1: TIER1, skipped: UU.filter((s) => !selected.includes(s)) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const mapPath = path.resolve(ROOT, String(opt('map', 'tests/impact/coverage-map.json')));
  if (!fs.existsSync(mapPath)) { console.error(`no coverage map at ${path.relative(ROOT, mapPath)} — build one: node tests/impact/collect.mjs`); process.exit(2); }
  const r = select({ base: opt('base', null), head: opt('head', null), mapPath });
  if (opt('json', false)) { console.log(JSON.stringify(r, null, 2)); process.exit(0); }
  console.log(`impact of ${r.base.slice(0, 10)} → ${r.head} | coverage map ${r.map.commit.slice(0, 7)} (${r.map.universe}, ${r.map.runs} run${r.map.runs > 1 ? 's' : ''})`);
  console.log(`always: ${r.tier1}  (frozen-file contracts, ~10 s)`);
  console.log(`note: ${r.risk}`);
  if (r.all) { console.log(`\nRUN EVERYTHING (${r.selected.length} suites): conservative fallback —`); for (const w of r.fallbacks.slice(0, 12)) console.log(`  - ${w}`); if (r.fallbacks.length > 12) console.log(`  … ${r.fallbacks.length - 12} more`); }
  else {
    console.log(`\n${r.selected.length} of ${r.selected.length + r.skipped.length} suites selected (from ${r.map.runs} coverage run${r.map.runs > 1 ? 's' : ''}):`);
    for (const s of r.selected) console.log(`  ${s.padEnd(28)} ${r.reasons[s].join('; ')}`);
    if (r.selected.length) console.log(`\n  npm run smoke -- --only ${r.selected.join(',')}`);
  }
  if (r.outside.length) console.log(`\noutside the ${r.map.universe} universe, also run: ${r.outside.map((s) => `node tests/${s}.mjs`).join('  ')}`);
}
