// MERGE COVERAGE MAPS of the same source (EFI-2 impact review 2, finding 2: one run of nondeterministic suites is a
// sample, and two runs of identical source credited different suites on 20% of spans).
//
// Refuses unless every map has the same src hash, the same universe (in the same order) and the same blob for
// every file both maps saw. Then it takes the UNION: a span is credited to every suite any run saw execute it; module
// bodies and unlocated bits are unioned too; a suite counts as a failed collection if it failed in any run. The
// result's `runs` is the sum. The output's commit is the LAST map's (all share one src tree).
//
// A map from the collector before 400b9b4 counted every module body as an unlocated function, so its `unmapped`
// bits are mostly artefacts. --legacy=<i> (0-based index of such a map) keeps that map's unmapped bits ONLY for the
// files named by --rewritten=<f1,f2>: the files where the dev server rewrites text INSIDE a function, so an
// unlocated function there may be real (found by transforming every module in-process, EFI-2: only
// src/systems/b2Audio.js, a Worker URL). Everywhere else a legacy unmapped bit is dropped.
//
// usage: node tests/impact/merge-maps.mjs a.json b.json [...] --out=tests/impact/coverage-map.json [--legacy=0 --rewritten=src/systems/b2Audio.js]
import fs from 'node:fs';

const args = process.argv.slice(2), opt = (k) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : null; };
const inputs = args.filter((a) => !a.startsWith('--')), OUT = opt('out');
const LEGACY = opt('legacy') === null ? -1 : +opt('legacy'), REWRITTEN = (opt('rewritten') || '').split(',').filter(Boolean);
if (inputs.length < 2 || !OUT) { console.error('usage: merge-maps.mjs a.json b.json [...] --out=file [--legacy=i --rewritten=f,…]'); process.exit(2); }
const maps = inputs.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const refuse = (m) => { console.error(`REFUSED: ${m}`); process.exit(2); };
const [m0] = maps;
for (const [i, m] of maps.entries()) {
  if (m.srcHash !== m0.srcHash) refuse(`${inputs[i]} src ${m.srcHash} ≠ ${m0.srcHash}`);
  if (JSON.stringify(m.universe) !== JSON.stringify(m0.universe)) refuse(`${inputs[i]} has another universe`);
  for (const [f, F] of Object.entries(m.files)) for (const o of maps) if (o.files[f] && o.files[f].blob !== F.blob) refuse(`${f}: blobs differ between maps`);
}
const or = (a, b) => (BigInt('0x' + (a || '0')) | BigInt('0x' + (b || '0'))).toString(16);
const out = { ...maps[maps.length - 1], built: new Date().toISOString(), runs: 0, merged: inputs.map((f, i) => ({ from: f, commit: maps[i].commit, built: maps[i].built, runs: maps[i].runs, legacy: i === LEGACY })), suites: {}, files: {} };
for (const [i, m] of maps.entries()) {
  out.runs += m.runs || 1;
  for (const [s, r] of Object.entries(m.suites)) {
    const p = out.suites[s];
    out.suites[s] = p ? { ...p, exit: p.exit !== 0 ? p.exit : r.exit, exits: [...(p.exits || [p.exit]), ...(r.exits || [r.exit])], runs: (p.runs || 1) + (r.runs || 1), secs: Math.max(p.secs || 0, r.secs || 0) } : { ...r };
  }
  for (const [f, F] of Object.entries(m.files)) {
    const O = out.files[f] || (out.files[f] = { blob: F.blob, spans: {}, unmapped: '0', top: '0' });
    for (const [k, v] of Object.entries(F.spans)) O.spans[k] = or(O.spans[k], v);
    O.top = or(O.top, F.top);
    if (i !== LEGACY || REWRITTEN.includes(f)) O.unmapped = or(O.unmapped, F.unmapped);
  }
}
fs.writeFileSync(OUT, JSON.stringify(out));
const nSpans = Object.values(out.files).reduce((n, F) => n + Object.keys(F.spans).length, 0);
console.log(`merged ${inputs.length} maps (${out.runs} runs) of src ${String(out.srcHash).slice(0, 12)}: ${Object.keys(out.files).length} files, ${nSpans} spans; failed collections: ${Object.entries(out.suites).filter(([, r]) => r.exit !== 0).map(([s]) => s).join(', ') || 'none'} → ${OUT}`);
