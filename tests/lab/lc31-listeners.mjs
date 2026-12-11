// LAB: `?eng=lc31` LISTENER PROOF (EFI-2 W2, register #31).
//
// Claim under test: with lc31 on, (1) no legitimate listener is removed, (2) the order in which handlers run is
// unchanged, and (3) what accumulated per restart without it no longer does. Method: census every emitter the game
// subscribes to (game, Game / HUD scene events, their input plugins, the sound manager, scale manager, renderer,
// physics world) after the first run starts and after each of N Pause-menu-style restarts, in two arms (flag off,
// flag on) of the same build, configuration and seed. A handler is identified by a hash of its source text and its
// `once` flag (closures of different runs share a source; they are told apart by counting).
//
//   LEGITIMATE SET  = the flag-OFF arm's census after the FIRST run start (nothing has accumulated yet).
//   DECLARED SUBSTITUTIONS: lc31 replaces a few handlers in place by a wrapper that does the same work and also
//            unsubscribes (juice.js: endHitstop -> teardown on Game shutdown / destroy; HUD.js: the shutdown handler
//            subscribed `once` instead of `on`). They are allowed ONLY on the events listed in SUBST, only 1:1 at the
//            same position, and are printed with their source so a reader can check them.
//   check A  flag-on, every run k:  each event's handler sequence EQUALS the legitimate sequence after the declared
//            substitutions (same handlers, same order). A legitimate handler missing, or any reordering, fails.
//   check B  flag-off, run k: the legitimate sequence plus the accumulated stale handlers (reported per event), to
//            show what lc31 removes and that the census can see accumulation (a census that sees none in the off
//            arm proves nothing about the on arm).
// Retained memory is a separate question (tests/lab/heap-restarts.mjs); this counts listeners only.
//
// usage: node tests/lab/lc31-listeners.mjs [--cfg=A,E] [--restarts=4] [--base=WORKTREE] [--extra-flag=b2…]
import { launch, boot, CFG, opt, openBuild, writeJSON } from './lab.mjs';

const BASE = String(opt('base', 'WORKTREE')), RESTARTS = +opt('restarts', 4), cfgs = String(opt('cfg', 'A,E')).split(',');
const OUT = opt('out', null);
const build = await openBuild(BASE);
console.log(`LC31 LISTENER PROOF @ ${build.label} | restarts ${RESTARTS}`);
const browser = await launch();

async function census(page) {
  return page.evaluate(() => {
    const g = window.__G, gs = g.scene.getScene('Game'), hud = g.scene.getScene('HUD');
    const fnv = (str) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0; return h.toString(16); };
    const em = { game: g.events, gameScene: gs?.sys.events, hudScene: hud?.sys.events, gameInput: gs?.input, hudInput: hud?.input, sound: g.sound, scale: g.scale, renderer: g.renderer, world: gs?.physics?.world, gameKeys: gs?.input?.keyboard };
    const out = {}, src = {};
    for (const [name, e] of Object.entries(em)) {
      if (!e?._events) continue;
      for (const ev of Object.keys(e._events)) {
        const raw = e._events[ev]; const arr = Array.isArray(raw) ? raw : [raw];
        out[`${name}:${ev}`] = arr.map((l) => { const t = String(l.fn), h = `${fnv(t)}${l.once ? '!' : ''}`; src[h] = t.replace(/\s+/g, ' ').slice(0, 110); return h; });
      }
    }
    return { out, src };
  });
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
  const q = [CFG[c].q, flag, opt('extra-flag', null)].filter(Boolean).join('&');
  const { ctx, page } = await boot(browser, { base: build.url, q });
  await page.evaluate(() => { for (let i = 0; i < 90; i++) window.__step(); });
  const src = {}, take = async () => { const c = await census(page); Object.assign(src, c.src); return c.out; };
  const runs = [await take()];
  for (let k = 0; k < RESTARTS; k++) { await restart(page); runs.push(await take()); }
  const errs = page.__errs; await ctx.close();
  return { runs, errs, src };
}
// the only events on which lc31 may substitute a handler (see the header)
const SUBST = new Set(['gameScene:shutdown', 'gameScene:destroy', 'hudScene:shutdown']);
const diffSeq = (legit, got) => {
  // multiset difference got − legit, and whether legit is an ordered subsequence of got
  const left = [...got]; const missing = [];
  for (const h of legit) { const i = left.indexOf(h); if (i < 0) missing.push(h); else left.splice(i, 1); }
  return { missing, extra: left, equal: legit.length === got.length && legit.every((h, i) => h === got[i]) };
};

let fail = 0; const report = { build: build.identity, cells: {} };
for (const c of cfgs) {
  const off = await arm(c, ''), on = await arm(c, 'eng=lc31');
  const legit = off.runs[0];
  const cell = { offGrowth: [], onGrowth: [], violations: [], substitutions: [] };
  // substitutions, learnt from the first run only and only on SUBST events: same length, 1:1 at the same position
  const sub = {};
  for (const ev of SUBST) {
    const L = legit[ev] || [], O = on.runs[0][ev] || [];
    if (L.length !== O.length) continue;   // a length change is not a substitution: check A reports it
    L.forEach((h, i) => { if (O[i] !== h) { (sub[ev] = sub[ev] || {})[h] = O[i]; cell.substitutions.push({ event: ev, off: off.src[h], on: on.src[O[i]] }); } });
  }
  for (const k of Object.keys(legit)) if (sub[k]) legit[k] = legit[k].map((h) => sub[k][h] || h);
  const events = new Set([...Object.keys(legit), ...off.runs.flatMap((r) => Object.keys(r)), ...on.runs.flatMap((r) => Object.keys(r))]);
  for (let k = 0; k <= RESTARTS; k++) {
    let offExtra = 0, onExtra = 0;
    for (const ev of events) {
      const L = legit[ev] || [], dOff = diffSeq(L, off.runs[k][ev] || []), dOn = diffSeq(L, on.runs[k][ev] || []);
      offExtra += dOff.extra.length; onExtra += dOn.extra.length;
      if (!dOn.equal) cell.violations.push({ run: k, event: ev, missing: dOn.missing, extra: dOn.extra, legit: L, on: on.runs[k][ev] || [] });
      if (k === RESTARTS && dOff.extra.length) (cell.offStale = cell.offStale || {})[ev] = dOff.extra.length;
    }
    cell.offGrowth.push(offExtra); cell.onGrowth.push(onExtra);
  }
  const sees = cell.offGrowth[RESTARTS] > 0;
  const ok = cell.violations.length === 0 && sees;
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  cfg ${c}: flag-on matches the legitimate set in every run: ${cell.violations.length === 0 ? 'yes' : `NO (${cell.violations.length} event-runs differ)`}`
    + ` | stale handlers per run, off ${cell.offGrowth.join(' → ')} | on ${cell.onGrowth.join(' → ')}${sees ? '' : ' | the census saw no accumulation in the off arm: proves nothing'}`);
  for (const x of cell.substitutions) console.log(`      substitution on ${x.event}:\n        off: ${x.off}\n        on:  ${x.on}`);
  if (cell.offStale) console.log(`      accumulated without lc31 after ${RESTARTS} restarts: ${Object.entries(cell.offStale).map(([e, n]) => `${e} +${n}`).join(', ')}`);
  for (const v of cell.violations.slice(0, 8)) console.log(`      run ${v.run} ${v.event}: missing ${v.missing.join(',') || '-'} extra ${v.extra.join(',') || '-'}${!v.missing.length && !v.extra.length ? ' (ORDER differs)' : ''}`);
  if (off.errs?.length || on.errs?.length) console.log(`      page errors: off ${off.errs?.length || 0}, on ${on.errs?.length || 0}`);
  report.cells[c] = cell;
}
if (OUT) writeJSON(OUT, report);
await browser.close();
console.log(fail ? `${fail} cell(s) FAILED` : 'all cells PASS');
process.exit(fail ? 1 : 0);
