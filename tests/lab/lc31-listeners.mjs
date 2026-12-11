// LAB: LISTENER CENSUS ACROSS RESTARTS, BY HANDLER IDENTITY (EFI-2 W2, register #31; v3 after independent review).
//
// Claim under test, for the lifecycle candidates (`?eng=lc31`, `?eng=b2td`, both): (1) nothing a run subscribes
// outlives the next restart (no growth per restart), (2) no legitimate listener is removed, (3) the handlers each
// event runs, and their order, are otherwise unchanged; (4) the two corrections are independent.
//
// Method. Same build, configuration and seed, one arm per flag set plus the shipped arm. Every emitter the game
// subscribes to is censused (game, renderer, scale, sound, textures, anims; per scene: events, input, keyboard,
// physics world, main camera, loader; plus the DOM listeners on window, document and the game canvas, through CDP).
// Each JS handler is identified by the IDENTITY of its function object (a WeakMap in the page gives every function
// object one id for the page's life) and keyed by its source-text hash and `once` flag for comparisons across arms.
// Samples: s_boot (the Title up, the Game scene never started), s_0 (the first run, 60 steps in), s_1 … s_N (after
// each restart, as PauseScene._restart, 90 steps in). In s_k a handler is BOOT (present in s_boot), FRESH (first
// seen in s_k) or STALE (first seen in an earlier run and still there).
//   STALE is not the same as leaked: Phaser's scene systems and plugins, and a few game modules guarded per scene
//   instance, subscribe ONCE, during the scene's first run, and stay for the instance's life by design (v2 of this
//   census counted them as accumulation: the review of its first run). They are the same in every later sample, so
//   GROWTH PER RESTART, (stale(s_N) − stale(s_1)) / (N − 1) per event, is what a leak shows and they cancel out of.
//   Population-driven events (`anims:remove`: one AnimationState listener per live animated sprite) vary with the
//   fight at the sample point and are reported, not compared (POPULATION).
//   check 1  the shipped arm grows (else the census proves nothing).
//   check 2  the COMPLETE candidate for the configuration (lc31 on A, lc31+b2td on E): zero growth on every event;
//            every run's handler key sequences equal run 0's (same handlers, same order), POPULATION excepted.
//   check 3  every candidate, run 0 vs shipped run 0: equal key sequences except DECLARED substitutions (SUBST), 1:1
//            at the same position, printed in full.
//   check 4  no legitimate listener removed: for every event, the candidate's run-0 handlers still present at s_N
//            are a sub-multiset (by key) of the shipped arm's, and the difference is exactly the shipped arm's growth
//            per restart on that event (the run-0 copy of each leaking handler). SUBST events compare by count.
//   check 5  independence: per event, growth(shipped) − growth(lc31) − growth(b2td) + growth(both) = 0, and b2td on a
//            configuration without B2 is the shipped arm exactly (every sample, every sequence).
//   check 6  DOM listeners at s_N are the shipped arm's (no candidate touches the DOM).
// What this does not show: behaviour while events fire between samples (pause / resume, hack events, room changes):
// `verify-candidate.mjs --work=cycle` judges that on state, GL stream and pixels. Retained memory: heap-retained.mjs.
//
// usage: node tests/lab/lc31-listeners.mjs [--cfg=A,E] [--restarts=4] [--base=WORKTREE|art:<id>]
//        [--flags=eng=lc31,eng=b2td,eng=lc31+b2td] [--out=file.json]
import { launch, boot, CFG, opt, openBuild, writeJSON } from './lab.mjs';

const BASE = String(opt('base', 'WORKTREE')), RESTARTS = +opt('restarts', 4), cfgs = String(opt('cfg', 'A,E')).split(',');
const FLAGS = String(opt('flags', 'eng=lc31')).split(',').map((f) => f.replace(/\+/g, ','));
const OUT = opt('out', null);
const build = await openBuild(BASE);
console.log(`LISTENER CENSUS BY IDENTITY @ ${build.label} | restarts ${RESTARTS} | candidates ${FLAGS.join(' ; ')}`);
const browser = await launch();

async function census(page, cdp) {
  const js = await page.evaluate(() => {
    const g = window.__G;
    const ids = (window.__fnIds = window.__fnIds || new WeakMap()); window.__fnNext = window.__fnNext || 1;
    const idOf = (f) => { if (!ids.has(f)) ids.set(f, window.__fnNext++); return ids.get(f); };
    const fnv = (str) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0; return h.toString(16); };
    const em = { game: g.events, renderer: g.renderer, scale: g.scale, sound: g.sound, textures: g.textures, anims: g.anims };
    for (const [tag, key] of [['gameScene', 'Game'], ['hudScene', 'HUD']]) {
      const sc = g.scene.getScene(key); if (!sc) continue;
      Object.assign(em, { [tag]: sc.sys.events, [`${tag}.input`]: sc.input, [`${tag}.keyboard`]: sc.input?.keyboard, [`${tag}.world`]: sc.physics?.world, [`${tag}.camera`]: sc.cameras?.main, [`${tag}.load`]: sc.load });
    }
    const out = {}, src = {};
    for (const [name, e] of Object.entries(em)) {
      if (!e?._events) continue;
      for (const ev of Object.keys(e._events)) {
        const raw = e._events[ev]; const arr = Array.isArray(raw) ? raw : [raw];
        out[`${name}:${ev}`] = arr.map((l) => { const t = String(l.fn), k = `${fnv(t)}${l.once ? '!' : ''}`; src[k] = t; return [idOf(l.fn), k]; });
      }
    }
    return { out, src };
  });
  // DOM listeners (window, document, the game canvas): by type and handler description
  for (const [name, expr] of [['window', 'window'], ['document', 'document'], ['canvas', 'window.__G.canvas']]) {
    const { result } = await cdp.send('Runtime.evaluate', { expression: expr });
    const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId });
    const by = {};
    for (const l of listeners) (by[l.type] = by[l.type] || []).push(`${String(l.handler?.description || '?').replace(/\s+/g, ' ').slice(0, 80)}|${l.useCapture ? 'c' : ''}${l.once ? '!' : ''}`);
    for (const [t, arr] of Object.entries(by)) js.out[`dom.${name}:${t}`] = arr.map((d) => [null, d]);
  }
  return js;
}
async function restart(page) {
  await page.evaluate(() => {
    const g = window.__G;
    // what PauseScene._restart does (stop HUD, stop Game, start Game), with the lab's fixed run seed
    g.scene.stop('HUD'); g.scene.stop('Game'); g.scene.start('Game', { mode: 'endless', seed: 4242 });
    for (let i = 0; i < 600 && !(g.scene.getScene('Game')?.roomSpec && g.scene.getScene('Game')?.player); i++) window.__step();
    for (let i = 0; i < 90; i++) window.__step();
  });
}
async function arm(c, flag) {
  const q = [CFG[c].q, flag].filter(Boolean).join('&');
  const { ctx, page } = await boot(browser, { base: build.url, q, start: false });
  const cdp = await ctx.newCDPSession(page);
  const src = {}, take = async () => { const r = await census(page, cdp); Object.assign(src, r.src); return r.out; };
  const sBoot = await take();
  await page.evaluate(() => { window.__startGame(); for (let i = 0; i < 60; i++) window.__step(); });
  const runs = [await take()];
  for (let k = 0; k < RESTARTS; k++) { await restart(page); runs.push(await take()); }
  const errs = page.__errs.slice(); await ctx.close();
  return { sBoot, runs, errs, src };
}
// classify every JS handler of every run sample by identity
function classify(a) {
  const boot = new Set(Object.values(a.sBoot).flat().map(([id]) => id).filter((x) => x != null));
  const seen = new Map();   // id -> first run index
  const runs = a.runs.map((s, k) => {
    const stale = {}, fresh = {}, run0 = {};
    for (const [ev, arr] of Object.entries(s)) for (const [id, key] of arr) {
      if (id == null || boot.has(id)) continue;
      if (!seen.has(id)) seen.set(id, k);
      const first = seen.get(id);
      if (first < k) stale[ev] = (stale[ev] || 0) + 1; else fresh[ev] = (fresh[ev] || 0) + 1;
      if (first === 0) (run0[ev] = run0[ev] || []).push(key);
    }
    return { stale, fresh, run0, staleN: Object.values(stale).reduce((x, y) => x + y, 0) };
  });
  const N = a.runs.length - 1, growth = {};
  for (const ev of new Set([...Object.keys(runs[1].stale), ...Object.keys(runs[N].stale)])) {
    const gr = ((runs[N].stale[ev] || 0) - (runs[1].stale[ev] || 0)) / (N - 1);
    if (gr) growth[ev] = gr;
  }
  return { runs, growth, run0AtEnd: runs[N].run0 };
}
const keys = (s, ev) => (s[ev] || []).map(([, k]) => k);
const sameSeq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const fmt = (o) => Object.entries(o).map(([e, n]) => `${e} ${n > 0 ? '+' : ''}${+n.toFixed(2)}`).join(', ') || 'none';
// the only events on which a lifecycle candidate may substitute a handler: juice.js endHitstop -> teardown (lc31),
// HUD.js shutdown `on` -> `once` (lc31)
const SUBST = new Set(['gameScene:shutdown', 'gameScene:destroy', 'hudScene:shutdown']);
const POPULATION = new Set(['anims:remove']);
// the candidate that removes every leak in a configuration (B2 runs only with cfg E's flags)
const COMPLETE = { A: 'eng=lc31', E: 'eng=lc31,b2td' };
const hasB2 = (c) => /(^|&)b2=/.test(CFG[c].q);
const multisetMinus = (A, B) => { const m = new Map(); for (const x of A) m.set(x, (m.get(x) || 0) + 1); for (const x of B) { if (!m.get(x)) return null; m.set(x, m.get(x) - 1); } return [...m].reduce((t, [, n]) => t + n, 0); };

let fail = 0; const report = { build: build.identity, flags: FLAGS, cells: {} };
const verdict = (ok, msg) => { if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); return ok; };
for (const c of cfgs) {
  const off = await arm(c, ''), offCls = classify(off);
  const N = RESTARTS;
  console.log(`\ncfg ${c} shipped: stale handlers per run ${offCls.runs.map((x) => x.staleN).join(' → ')} | growth per restart: ${fmt(offCls.growth)}`);
  const pops = [...POPULATION].map((ev) => `${ev} ${off.runs.map((s) => (s[ev] || []).length).join('/')}`).join(', ');
  console.log(`   population-driven (reported, not compared): ${pops}`);
  report.cells[c] = { off: { staleByRun: offCls.runs.map((x) => x.staleN), growth: offCls.growth }, candidates: {} };
  verdict(Object.keys(offCls.growth).length > 0, `cfg ${c} shipped arm grows per restart (the census can see a leak)`);
  const arms = {};
  for (const flag of FLAGS) {
    const on = await arm(c, flag), cls = classify(on); arms[flag] = { on, cls };
    const v = { staleByRun: cls.runs.map((x) => x.staleN), growth: cls.growth, seqDiffs: [], subst: [], unexplained: [], removed: [], dom: [] };
    console.log(`\ncfg ${c} ${flag}: stale handlers per run ${v.staleByRun.join(' → ')} | growth per restart: ${fmt(cls.growth)} | page errors ${on.errs.length}`);
    // check 3: run 0 vs shipped run 0
    for (const ev of new Set([...Object.keys(off.runs[0]), ...Object.keys(on.runs[0])])) {
      if (POPULATION.has(ev)) continue;
      const A = keys(off.runs[0], ev), B = keys(on.runs[0], ev);
      if (sameSeq(A, B)) continue;
      if (SUBST.has(ev) && A.length === B.length) { A.forEach((h, i) => { if (B[i] !== h) v.subst.push({ ev, pos: i, shipped: off.src[h] ?? h, candidate: on.src[B[i]] ?? B[i] }); }); continue; }
      v.unexplained.push({ ev, shipped: A, candidate: B });
    }
    verdict(!v.unexplained.length && !on.errs.length, `cfg ${c} ${flag}: run 0 equals the shipped run 0 except ${v.subst.length} declared substitution(s)${v.unexplained.length ? `; ${v.unexplained.length} UNEXPLAINED` : ''}`);
    for (const x of v.unexplained.slice(0, 6)) console.log(`      UNEXPLAINED ${x.ev}: shipped [${x.shipped.join(',')}] candidate [${x.candidate.join(',')}]`);
    for (const x of v.subst) console.log(`      substitution ${x.ev} #${x.pos}:\n        shipped:   ${String(x.shipped).replace(/\s+/g, ' ').slice(0, 300)}\n        candidate: ${String(x.candidate).replace(/\s+/g, ' ').slice(0, 300)}`);
    // check 4: nothing legitimate removed (run-0 handlers still present at s_N)
    for (const ev of new Set([...Object.keys(offCls.run0AtEnd), ...Object.keys(cls.run0AtEnd)])) {
      if (POPULATION.has(ev)) continue;
      const A = offCls.run0AtEnd[ev] || [], B = cls.run0AtEnd[ev] || [], want = offCls.growth[ev] || 0;
      const dropped = SUBST.has(ev) ? A.length - B.length : multisetMinus(A, B);
      // the run-0 copy of each handler that leaks in the shipped arm may go, if the candidate stops that leak
      const allowed = (cls.growth[ev] || 0) < want ? want - (cls.growth[ev] || 0) : 0;
      if (dropped === null || dropped !== allowed) v.removed.push({ ev, shipped: A.length, candidate: B.length, allowed, notSubset: dropped === null });
    }
    verdict(!v.removed.length, `cfg ${c} ${flag}: no legitimate listener removed (run-0 handlers at s_${N}: only the run-0 copies of stopped leaks are gone)`);
    for (const x of v.removed.slice(0, 8)) console.log(`      ${x.ev}: shipped ${x.shipped}, candidate ${x.candidate}, allowed to drop ${x.allowed}${x.notSubset ? ' (NOT a subset of the shipped handlers)' : ''}`);
    // check 6: DOM listeners unchanged
    for (const ev of new Set([...Object.keys(off.runs[N]), ...Object.keys(on.runs[N])].filter((e) => e.startsWith('dom.')))) if (!sameSeq(keys(off.runs[N], ev), keys(on.runs[N], ev))) v.dom.push(ev);
    verdict(!v.dom.length, `cfg ${c} ${flag}: DOM listeners at s_${N} are the shipped arm's${v.dom.length ? ` (differ: ${v.dom.join(', ')})` : ''}`);
    // check 2: the complete candidate
    if (COMPLETE[c] === flag) {
      for (let k = 1; k <= N; k++) for (const ev of new Set([...Object.keys(on.runs[0]), ...Object.keys(on.runs[k])])) {
        if (POPULATION.has(ev)) continue;
        if (!sameSeq(keys(on.runs[0], ev), keys(on.runs[k], ev))) v.seqDiffs.push({ run: k, ev, first: keys(on.runs[0], ev), now: keys(on.runs[k], ev) });
      }
      verdict(!Object.keys(cls.growth).length && !v.seqDiffs.length, `cfg ${c} ${flag} (complete): zero growth on every event; every run's handler sequences equal run 0's${v.seqDiffs.length ? ` — ${v.seqDiffs.length} difference(s)` : ''}`);
      for (const x of v.seqDiffs.slice(0, 6)) console.log(`      run ${x.run} ${x.ev}: first [${x.first.join(',')}] now [${x.now.join(',')}]`);
    }
    report.cells[c].candidates[flag] = v;
  }
  // check 5: independence, and b2td without B2 is the shipped arm
  const L = arms['eng=lc31'], T = arms['eng=b2td'], B = arms['eng=lc31,b2td'];
  if (L && T && B) {
    const evs = new Set([...Object.keys(offCls.growth), ...Object.keys(L.cls.growth), ...Object.keys(T.cls.growth), ...Object.keys(B.cls.growth)]);
    const bad = [...evs].filter((ev) => Math.abs((offCls.growth[ev] || 0) - (L.cls.growth[ev] || 0) - (T.cls.growth[ev] || 0) + (B.cls.growth[ev] || 0)) > 1e-9);
    verdict(!bad.length, `cfg ${c}: lc31 and b2td are independent (per event, what each removes adds up to what both remove)${bad.length ? ` — not on ${bad.join(', ')}` : ''}`);
    report.cells[c].independence = { bad };
  }
  if (T && !hasB2(c)) {
    let same = true;
    for (let k = 0; k <= N && same; k++) for (const ev of new Set([...Object.keys(off.runs[k]), ...Object.keys(T.on.runs[k])])) if (!POPULATION.has(ev) && !sameSeq(keys(off.runs[k], ev), keys(T.on.runs[k], ev))) { same = false; break; }
    verdict(same, `cfg ${c} (no B2): eng=b2td is the shipped arm in every sample and sequence`);
  }
}
if (OUT) writeJSON(OUT, report);
await browser.close();
console.log(fail ? `\n${fail} check(s) FAILED` : '\nall checks PASS');
process.exit(fail ? 1 : 0);
