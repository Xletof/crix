// rerun the §3 fight for the R7 link and link C (twice each), report first divergence and per-run summaries
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
const src = fs.readFileSync('/home/user/crix/tests/smoke-b2r8.mjs', 'utf8');
const pre = src.slice(0, src.indexOf('// ── analysis kit (Node)'));
fs.writeFileSync('/home/user/crix/tests/.cfight-tmp.mjs', pre + `
const o = { supers: [300, 700, 1100, 1400], melee: [500, 525, 550] };
const runs = {};
for (const [k, fl] of [['R7C', M.R7C], ['C', M.C], ['R7C2', M.R7C], ['C2', M.C], ['A', M.A]]) { runs[k] = await runFight(fl, Q_MIXED, o); console.log(k, runs[k].supers, runs[k].shots, runs[k].kills, runs[k].draws); }
for (const k of ['C', 'R7C2', 'C2', 'A']) console.log('vs R7C', k, firstDiff(runs.R7C.hashes, runs[k].hashes));
await browser.close();
`);
