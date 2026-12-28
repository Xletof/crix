// LAB: VERIFY A CANDIDATE against its baseline with the three judges, and prove the judges can reject it.
//
// For each (configuration x workload) cell: one baseline run and one candidate run, both seeded, Date.now-pinned
// and stepped with the renderer on. Reported per cell:
//   state  — per-tick sim digest identical?            (the fight is unchanged)
//   gl     — per-frame digest of every WebGL call identical?   (the GPU receives byte-identical work)
//   pixels — per-frame framebuffer digest identical?   (optional; --pixels)
// Then, with --mutants, each deliberately broken variant of the candidate must be REJECTED by at least one judge;
// a mutant that passes means the judges cannot see that class of error (reported, never hidden).
//
// Candidates are isolated prototypes injected by the harness (`--proto=gfxCache`) or game flags (`--flag=a=1`).
// usage: node tests/lab/verify-candidate.mjs --proto=gfxCache [--cfg=A,E] [--work=fire,super] [--ticks=300]
//        [--pixels] [--mutants=stale,alpha,droptri,eps] [--base=URL]
import { launch, boot, run, firstDiff, CFG, WORK, opt, openBuild, requireDistinct } from './lab.mjs';
import { gfxCacheInstaller } from './proto/gfxCache.mjs';
import { SRC_MUTANTS } from './src-mutants.mjs';

const PROTOS = { gfxCache: gfxCacheInstaller };
const BASE = String(opt('base', 'WORKTREE')), TICKS = +opt('ticks', 300), PIX = !!opt('pixels', false);
const cfgs = String(opt('cfg', 'A,E')).split(','), works = String(opt('work', 'fire')).split(',');
const PROTO = opt('proto', null), FLAG = opt('flag', null);
// --base-flag=eng=…: flags the BASELINE arm carries too (a build compared with another build under the same link).
const BASEFLAG = opt('base-flag', null);
// --vs-base=URL: the baseline arm runs against another served build (e.g. the previous commit's bundle), to prove
// that a build with candidates compiled in but switched off is identical to the build before it.
const VSBASE = String(opt('vs-base', BASE));
const mutants = opt('mutants', '') ? String(opt('mutants')).split(',') : [];
// --src-mutants=a,b: deliberately broken builds of the candidate's REAL source (tests/lab/src-mutants.mjs), run with
// the same flag; each must be REJECTED by at least one judge.
const srcMutants = opt('src-mutants', '') ? String(opt('src-mutants')).split(',') : [];
// --work-extra=kind: a lab workload not in WORK (e.g. gfxbound, defined in lab.mjs run()).

// --judges=state,px: which judges must agree. Default all three. A candidate that legitimately removes redundant
// GL work (an identical texture re-upload) changes the GL stream by construction, so it is judged on state and
// pixels (with --pixels), and the GL difference is reported, not hidden.
const JUDGES = new Set(String(opt('judges', 'state,gl,px')).split(','));
// The GL digest hashes canvas uploads by reading their pixels back; with --no-gl it is not installed at all.
const GLON = !opt('no-gl', false);
// --ctx-loss=lose,restore: both arms lose the WebGL context at tick `lose` and get it back at tick `restore`.
// --ua=android|iphone|<string>: run both arms as a handset (MobilePipeline); refused if Phaser does not pick it.
const UAOPT = opt('ua', null);
// --hide-floor: the room's backdrop is not drawn in either arm (eng=floor: every floor is rolled afresh, as shipped,
// but not from the same random values; the floors themselves are compared by floor-check.mjs).
const HIDEFLOOR = !!opt('hide-floor', false);
const CTXLOSS = opt('ctx-loss', null) ? String(opt('ctx-loss')).split(',').map(Number) : null;

async function arm(browser, c, w, { proto = null, mutate = null, flag = null, url = BASE } = {}) {
  const q = [CFG[c].q, WORK[w].enc, flag].filter(Boolean).join('&');
  const protos = proto ? [[PROTOS[proto], { mutate }]] : [];
  const { ctx, page } = await boot(browser, { base: url, q, glDigest: GLON, protos, ua: UAOPT });
  if (UAOPT) {
    const pl = await page.evaluate(() => { const g = window.__G; return { desktop: window.Phaser?.Device?.os?.desktop ?? g.device?.os?.desktop, def: g.renderer.pipelines.default?.name || g.renderer.pipelines.default?.constructor?.name, mobile: !!g.renderer.pipelines.MOBILE_PIPELINE && g.renderer.pipelines.default === g.renderer.pipelines.MOBILE_PIPELINE }; });
    if (!pl.mobile) { console.log(`REFUSED: --ua=${UAOPT} did not select MobilePipeline (${JSON.stringify(pl)})`); process.exit(3); }
  }
  const r = await run(page, { kind: w, ticks: TICKS, render: true, state: true, gl: GLON, pixels: PIX, ctxLoss: CTXLOSS, hideFloor: HIDEFLOOR });
  if (CTXLOSS && !(r.ctx?.ext && r.ctx.lost && r.ctx.restored)) { console.log(`REFUSED: context loss did not happen as asked (${JSON.stringify(r.ctx)})`); process.exit(3); }
  // the cycle workload must have done what it claims in this arm: the Pause menu, a terminal hack actually opened, a
  // room transition that changed the room, and a restart, at least once each
  if (w === 'cycle') {
    const ev = r.cycle || [], has = (k) => ev.some((e) => e[0] === k);
    const room = ev.find((e) => e[0] === 'room'), now = ev.find((e) => e[0] === 'roomNow' && e[1] > (room?.[1] ?? Infinity));
    const ok = has('pause') && ev.some((e) => e[0] === 'hack' && e[3] === true) && room && now && now[2] !== room[2] && has('restart');
    if (!ok) { console.log(`REFUSED: the cycle workload did not run all of its paths (${JSON.stringify(ev)})`); process.exit(3); }
    r.cycleSummary = ev.map((e) => e.slice(0, 3).join(':')).join(' ');
  }
  r.stats = await page.evaluate(() => ({ gc: (window.__gcStats || (window.__crixGfxCache ? (() => { const s = window.__crixGfxCache(); return { ...s, hit: s.hits, miss: s.misses + s.bypass, compiled: s.compiles }; })() : null)), gcErr: window.__gcErr || null, floor: window.__crixFloor ? { ...window.__crixFloor.stats } : null }));
  r.errs = page.__errs; await ctx.close();
  return r;
}
console.log(`judges required: ${[...JUDGES].join(',')}`);
console.log(`VERIFY candidate ${PROTO ? 'proto ' + PROTO : ''}${FLAG ? ' flag ' + FLAG : ''} @ ${BASE} vs baseline${BASEFLAG ? ' flag ' + BASEFLAG : ''} @ ${VSBASE} | ticks ${TICKS}${PIX ? ' | pixels' : ''}${CTXLOSS ? ` | WebGL context lost at ${CTXLOSS[0]}, restored at ${CTXLOSS[1]} (each arm refuses unless both happened)` : ''}${UAOPT ? ` | UA ${UAOPT} (each arm refuses unless Phaser chose MobilePipeline)` : ''}`);
const judge = (a, b) => ({ st: firstDiff(a.st, b.st), gl: firstDiff(a.gl, b.gl), px: PIX ? firstDiff(a.px, b.px) : -1 });
const fmt = (d) => `state ${d.st < 0 ? '=' : '≠@' + d.st} gl ${d.gl < 0 ? '=' : '≠@' + d.gl}${PIX ? ` px ${d.px < 0 ? '=' : '≠@' + d.px}` : ''}`;

// Name both builds before measuring; an explicit --vs-base must be a different source (EFI-2 W0).
const candBuild = await openBuild(BASE), baseBuild = await openBuild(VSBASE);
if (opt('vs-base', null)) requireDistinct(candBuild, baseBuild, !!opt('same-build', false));
console.log(`candidate build: ${candBuild.label}\nbaseline build:  ${baseBuild.label}`);
// --no3d: WebGL unavailable in both arms, so Phaser falls back to its Canvas renderer
const browser = await launch({ extra: opt('no3d', false) ? ['--disable-3d-apis'] : [] });
let fail = 0, mutantEscapes = 0;
for (const w of works) for (const c of cfgs) {
  const base = await arm(browser, c, w, { url: VSBASE, flag: BASEFLAG });
  const cand = await arm(browser, c, w, { proto: PROTO, flag: FLAG });
  if (PIX && !(base.px.length === TICKS && cand.px.length === TICKS)) { console.log(`REFUSED: ${base.px.length} / ${cand.px.length} frames read, ${TICKS} asked`); process.exit(3); }
  const d = judge(base, cand), ok = (!JUDGES.has('state') || d.st < 0) && (!JUDGES.has('gl') || d.gl < 0) && (!JUDGES.has('px') || d.px < 0);
  const tex = (r) => (r.pc.reduce((a, x) => a + x.tex, 0) / r.pc.length).toFixed(2);
  if (!ok) fail++;
  const s = cand.stats.gc;
  if (cand.stats.floor) console.log(`   ${c} ${w} floors: ${JSON.stringify(cand.stats.floor)}`);
  if (cand.cycleSummary) console.log(`   cycle paths (candidate arm): ${cand.cycleSummary}`);
  console.log(`${ok ? 'EQUIVALENT' : 'DIFFERENT '}  ${c} ${w}: ${fmt(d)} | gl calls/frame ${(base.glCalls.reduce((x, y) => x + y, 0) / TICKS).toFixed(0)} → ${(cand.glCalls.reduce((x, y) => x + y, 0) / TICKS).toFixed(0)}, tex uploads/frame ${tex(base)} → ${tex(cand)} | ${s ? `cache hit ${(100 * s.hit / Math.max(1, s.hit + s.miss)).toFixed(1)}% (${s.hit}/${s.hit + s.miss}), compiled ${s.compiled}${s.declineReasons ? `, bypass ${s.bypass}, pipeline fallback ${s.pipelineFallback}, unsettled ${s.unsettled}, oversize ${s.oversize}, declined ${JSON.stringify(s.declineReasons)}, live entries ${s.entries}, cached points ${s.points}` : ''}` : ''}${cand.stats.gcErr ? ' ERR ' + cand.stats.gcErr : ''} | errs ${base.errs.length}/${cand.errs.length}${cand.labErr ? ' LABERR ' + cand.labErr : ''}`);
  for (const m of srcMutants) {
    const mb = await openBuild(`mutant:${m}@${candBuild.identity.srcHash}`);
    // a mutant must be its candidate plus the patch, nothing else (EFI-2 W0: no build changing under an experiment)
    if (mb.identity.baseSrcHash !== candBuild.identity.srcHash) { console.log(`REFUSED: mutant ${m} was derived from source ${String(mb.identity.baseSrcHash).slice(0, 12)}, the candidate is ${candBuild.identity.srcHash.slice(0, 12)} (the tree changed during the experiment)`); process.exit(3); }
    const mut = await arm(browser, c, w, { flag: FLAG, url: mb.url });
    const dm = judge(base, mut), caught = dm.st >= 0 || dm.gl >= 0 || dm.px >= 0;
    // a mutant declared `expect: 'equivalent'` changes no output (cost only, or shown equivalent by reasoning): the
    // judges must ACCEPT it (a rejection would be a false alarm of the judges themselves). It never counts as coverage.
    const wantEq = SRC_MUTANTS[m]?.expect === 'equivalent';
    const s = mut.stats?.gc;
    const st = s ? ` | hits ${s.hits} compiles ${s.compiles} misses ${s.misses} unsettled ${s.unsettled ?? '-'} bypass ${s.bypass}` : '';
    if (wantEq ? caught : !caught) mutantEscapes++;
    console.log(`   src mutant ${m.padEnd(16)} ${wantEq ? (caught ? 'FALSE ALARM' : 'ACCEPTED (declared equivalent)') : (caught ? 'REJECTED' : 'ESCAPED ')}: ${fmt(dm)}${st}`);
  }
  for (const m of mutants) {
    const mut = await arm(browser, c, w, { proto: PROTO, mutate: m, flag: FLAG });
    const dm = judge(base, mut), caught = dm.st >= 0 || dm.gl >= 0 || dm.px >= 0;
    if (!caught) mutantEscapes++;
    console.log(`   mutant ${m.padEnd(8)} ${caught ? 'REJECTED' : 'ESCAPED '}: ${fmt(dm)}`);
  }
}
await browser.close();
console.log(`\n${fail ? fail + ' cell(s) DIFFERENT' : 'all cells EQUIVALENT'}${mutants.length || srcMutants.length ? `; ${mutantEscapes} mutant escape(s)` : ''}`);
process.exit(fail ? 1 : 0);
