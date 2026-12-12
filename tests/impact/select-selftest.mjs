// MUTATION SELF-TEST for impact selection: every rule of tests/impact/select.mjs must give its verdict on a
// planted change. Runs in a throwaway worktree at HEAD with a SYNTHETIC coverage map (three suites; one executed
// HUD.update, one HUD.refreshHp, one CameraDirector.update), so it needs no browser and no real map.
// Cases marked (review) are the escapes an independent review found in the first selector.
// usage: node tests/impact/select-selftest.mjs                 (exit 1 on any wrong verdict)
//        node tests/impact/select-selftest.mjs --select=<rev>  A/B: judge the same cases with <rev>'s select.mjs
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseAst } from 'rollup/parseAst';
const ROOT = path.resolve(new URL('../..', import.meta.url).pathname);
const SELREV = (process.argv.find((a) => a.startsWith('--select=')) || '').slice(9) || null;
// an older select.mjs is imported from inside this repo (it resolves rollup from node_modules), then removed
const AB = path.join(ROOT, 'tests/impact/__ab_select.mjs');
if (SELREV) fs.writeFileSync(AB, execSync(`git show ${SELREV}:tests/impact/select.mjs`, { cwd: ROOT }));
const { select } = await import(SELREV ? AB : './select.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'impact-selftest-'));
const wt = path.join(tmp, 'wt');
execSync(`git worktree add --detach ${wt} HEAD -q`, { cwd: ROOT, stdio: 'ignore' });
const sh = (c) => execSync(c, { cwd: wt, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const U = ['smoke-title', 'smoke-controls', 'smoke-debug'];   // real suite files, so test-file rules can be exercised
const head = sh('git rev-parse HEAD').trim();

// the span of a class method, by name (as V8 reports a method: its whole definition)
const methodSpan = (f, cls, name) => {
  const text = fs.readFileSync(path.join(wt, f), 'utf8'); let out = null;
  const walk = (n) => { if (!n || typeof n.type !== 'string' || out) return; if (n.type === 'ClassDeclaration' && n.id?.name === cls) { for (const m of n.body.body) if (m.type === 'MethodDefinition' && m.key?.name === name) out = [m.start, m.end]; } for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } };
  walk(parseAst(text)); if (!out) throw new Error(`no ${cls}.${name} in ${f}`); return out;
};
const HUD = 'src/systems/HUD.js', CAM = 'src/systems/CameraDirector.js';
const camClass = (fs.readFileSync(path.join(wt, CAM), 'utf8').match(/export class (\w+)/) || [])[1];
const blob = (f) => sh(`git rev-parse HEAD:${f}`).trim();
const span = ([a, b]) => `${a}:${b}`;
const RANKS = 'src/data/ranks.js';   // smoke-title names it in its text
// (impact review 2) a curried arrow `(orig) => (…) => { … }` in p2aFx.js: V8 spans for the outer and the inner end
// at the same character; and Hazard.js's two identical `_shade` methods (collect.mjs credits every copy)
const P2A = 'src/systems/p2aFx.js', HAZ = 'src/systems/Hazard.js';
const astOf = (f) => parseAst(fs.readFileSync(path.join(wt, f), 'utf8'));
const findNodes = (f, pred) => { const out = []; const walk = (n) => { if (!n || typeof n.type !== 'string') return; if (pred(n)) out.push(n); for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } }; walk(astOf(f)); return out; };
const curried = () => findNodes(P2A, (n) => n.type === 'ArrowFunctionExpression' && n.body.type === 'ArrowFunctionExpression' && n.body.body.type === 'BlockStatement')[0];
const shades = () => findNodes(HAZ, (n) => n.type === 'MethodDefinition' && n.key?.name === '_shade');
const mapFor = (over = {}) => ({
  version: 1, commit: over.commit ?? head, built: 'synthetic', universeKind: over.universeKind ?? 'synthetic', universe: U, runs: 1,
  suites: Object.fromEntries(U.filter((s) => !(over.uncollected || []).includes(s)).map((s) => [s, { exit: 0 }])),
  files: {
    ...(over.curried ? { [P2A]: { blob: blob(P2A), unmapped: '0', spans: { [span([curried().start, curried().end])]: '1' } } } : {}),
    ...(over.shades ? { [HAZ]: { blob: blob(HAZ), unmapped: '0', spans: Object.fromEntries(shades().map((m) => [span([m.start, m.end]), '1'])) } } : {}),
    [HUD]: { blob: over.hudBlob ?? blob(HUD), unmapped: '0', spans: { [span(methodSpan(HUD, 'HUDScene', 'update'))]: '1', [span(methodSpan(HUD, 'HUDScene', 'refreshHp'))]: '2', ...(over.withCreate ? { [span(methodSpan(HUD, 'HUDScene', 'create'))]: '1' } : {}) } },
    [CAM]: { blob: blob(CAM), unmapped: '0', spans: { [span(methodSpan(CAM, camClass, 'update'))]: '4' } },
    [RANKS]: { blob: blob(RANKS), unmapped: '0', spans: {} },
  },
});
const mapPath = path.join(tmp, 'map.json');
const reset = () => { sh(`git reset -q --hard ${head}`); sh('git clean -fdq'); };   // --hard: a case may stage (git mv)
// insert a code line right after the opening brace of a method body
const inBody = (f, cls, name, line) => { const p = path.join(wt, f), t = fs.readFileSync(p, 'utf8'), [a] = methodSpan(f, cls, name), brace = t.indexOf('{', t.indexOf(')', a)); fs.writeFileSync(p, t.slice(0, brace + 1) + `\n    ${line}` + t.slice(brace + 1)); };
// insert a code line right after the opening brace of the first block-bodied arrow inside a method
const inInnerArrow = (f, cls, name, line) => {
  const p = path.join(wt, f), t = fs.readFileSync(p, 'utf8'), [a, b] = methodSpan(f, cls, name); let at = -1;
  const walk = (n) => { if (!n || typeof n.type !== 'string' || at >= 0) return; if (n.type === 'ArrowFunctionExpression' && n.body.type === 'BlockStatement' && n.start > a && n.end < b) { at = n.body.start; return; } for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); } };
  walk(parseAst(t)); if (at < 0) throw new Error(`no inner arrow in ${cls}.${name}`);
  fs.writeFileSync(p, t.slice(0, at + 1) + `\n    ${line}` + t.slice(at + 1));
};
const gitCfgColor = () => { process.env.GIT_CONFIG_COUNT = '1'; process.env.GIT_CONFIG_KEY_0 = 'color.diff'; process.env.GIT_CONFIG_VALUE_0 = 'always'; };
const clearEnv = () => { delete process.env.GIT_CONFIG_COUNT; delete process.env.GIT_CONFIG_KEY_0; delete process.env.GIT_CONFIG_VALUE_0; };
const edit = (f, fn) => { const p = path.join(wt, f), a = fs.readFileSync(p, 'utf8'), b = fn(a); if (a === b) throw new Error(`mutant did not apply to ${f}`); fs.writeFileSync(p, b); };

const CASES = [
  ['code inside HUD.update → the suite that ran it only', () => inBody(HUD, 'HUDScene', 'update', 'this._m = 1;'), { all: false, selected: ['smoke-title'] }],
  ['code inside HUD.refreshHp → the suite that ran it only', () => inBody(HUD, 'HUDScene', 'refreshHp', 'this._m = 1;'), { all: false, selected: ['smoke-controls'] }],
  ['comment-only line inside HUD.update → nothing', () => inBody(HUD, 'HUDScene', 'update', '// a note'), { all: false, selected: [] }],
  ['top-level line in HUD.js → ALL', () => edit(HUD, (s) => 'const __m = 1;\n' + s), { all: true }],
  ['code in a HUD function no suite ran → ALL', () => inBody(HUD, 'HUDScene', '_layoutChrome', 'this._m = 1;'), { all: true }],
  ['CameraDirector.update (contract owner: camera) → its runner + owner outside the universe', () => inBody(CAM, camClass, 'update', 'this._m = 1;'), { all: false, selected: ['smoke-debug'], outside: ['smoke-camera'] }],
  ['a src file the map never saw → ALL', () => edit('src/systems/FX.js', (s) => s.replace(/\n(\s*)return/, '\n$1void 0;\n$1return')), { all: true }],
  ['new src file → ALL', () => fs.writeFileSync(path.join(wt, 'src/systems/__m.js'), 'export const x = 1;\n'), { all: true }],
  ['index.html → ALL', () => edit('index.html', (s) => s + '\n<!-- m -->\n'), { all: true }],
  ['docs only → nothing', () => fs.writeFileSync(path.join(wt, 'docs/__m.md'), '# m\n'), { all: false, selected: [] }],
  ['a suite\'s own test file → that suite', () => edit('tests/smoke-title.mjs', (s) => s + '\n// m\nconst __m = 1;\n'), { all: false, selected: ['smoke-title'] }],
  ['stale map (HUD.js blob differs) → ALL', () => inBody(HUD, 'HUDScene', 'update', 'this._m = 1;'), { all: true }, { hudBlob: '0000000' }],
  // (review) escapes of the first selector
  ['(review) comment-only edit in a file a suite reads as SOURCE TEXT → that suite', () => edit(RANKS, (s) => s + '\n// m\n'), { all: false, selected: ['smoke-title'] }],
  ['(review) src file renamed into docs/ with git mv → ALL (a src deletion)', () => sh('git mv src/systems/HUD.js docs/HUD.js'), { all: true }],
  ['(review) code in an inner arrow that never ran, inside a method that did → ALL', () => inInnerArrow(HUD, 'HUDScene', 'create', 'this._m = 1;'), { all: true }, { withCreate: true }],
  ['(review) map built at another commit with src changes before the base → ALL', () => inBody(HUD, 'HUDScene', 'update', 'this._m = 1;'), { all: true }, { commit: 'feaca08' }],
  ['(review) code inside HUD.update read under color.diff=always → its suite', () => { inBody(HUD, 'HUDScene', 'update', 'this._m = 1;'); gitCfgColor(); }, { all: false, selected: ['smoke-title'] }],
  // (impact review 2, EFI-2) escapes of the selector at cb9be6a
  ['(review 2) code in a curried arrow\'s inner function, only the outer ran (same end) → ALL', () => { const n = curried().body.body; edit(P2A, (t) => t.slice(0, n.start + 1) + '\n    void 0;' + t.slice(n.start + 1)); }, { all: true }, { curried: true }],
  ['(review 2) code in one of two identical method copies (both credited) → ALL', () => { const m = shades()[1]; const b = m.value.body.start; edit(HAZ, (t) => t.slice(0, b + 1) + '\n    void 0;' + t.slice(b + 1)); }, { all: true }, { shades: true }],
  ['(review 2) a suite of the universe was never collected (partial map) → ALL', () => inBody(HUD, 'HUDScene', 'update', 'this._m = 1;'), { all: true }, { uncollected: ['smoke-debug'] }],
  ['(review 2) a suite edited between the map and the base → that suite', () => { edit('tests/smoke-title.mjs', (t) => t + '\nconst __m2 = 1;\n'); sh('git -c user.name=t -c user.email=t@t commit -qam m'); return sh('git rev-parse HEAD').trim(); }, { all: false, selected: ['smoke-title'] }],
  ['(review 2) a run-all suite the map never saw → selected', () => inBody(HUD, 'HUDScene', 'update', 'this._m = 1;'), { all: false, includes: ['smoke-title', 'smoke-arc'] }, { universeKind: 'run-all' }],
];

let bad = 0;
try {
  for (const [name, apply, want, over] of CASES) {
    clearEnv(); reset(); fs.writeFileSync(mapPath, JSON.stringify(mapFor(over))); const base = apply() || head;
    let r; try { r = select({ base, mapPath, root: wt }); } finally { clearEnv(); }
    const ok = r.all === want.all && (want.all || (want.includes ? want.includes.every((s) => r.selected.includes(s)) : (JSON.stringify([...r.selected].sort()) === JSON.stringify([...want.selected].sort()) && (!want.outside || want.outside.every((s) => r.outside.includes(s))))));
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : (SELREV ? 'ESC ' : 'BAD ')} ${name}: ${r.all ? 'ALL (' + r.fallbacks[0] + ')' : '[' + r.selected.join(', ') + ']'}${r.outside.length ? ' + outside [' + r.outside.join(', ') + ']' : ''}`);
  }
} finally {
  clearEnv();
  execSync(`git worktree remove --force ${wt}`, { cwd: ROOT, stdio: 'ignore' });
  fs.rmSync(tmp, { recursive: true, force: true });
  if (SELREV) fs.rmSync(AB, { force: true });
}
console.log(bad ? `\n${bad} ${SELREV ? `case(s) escaped ${SELREV}'s selector` : 'WRONG verdict(s)'}` : '\nall verdicts right');
process.exit(bad ? 1 : 0);
