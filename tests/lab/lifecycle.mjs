// LAB: RESOURCE LIFECYCLE ACROSS RESTARTS — what survives a Pause-menu restart, and what it costs.
//
// Phaser reuses the scene instance across scene.start(); its event emitters, plain fields, and anything a
// closure captured survive unless the game removes them. This probe performs N restarts the way PauseScene
// `_restart` does (stop HUD, stop Game, start Game), steps the new run, forces a full GC through CDP, and records:
//   listeners  — per emitter and event name: Game/HUD scene events, game.events, Game input + keyboard, the
//                scale manager, the sound manager, the texture manager
//   timers     — window setTimeout/setInterval scheduled and not yet fired or cleared (wrapped at page start)
//   heap       — usedJSHeapSize after a forced major GC (retained memory, not allocation churn)
//   objects    — display list sizes, tweens, scene timers, textures
// With --flag (a game flag) or --proto, it runs a baseline arm and a candidate arm and also compares the sim
// digest of the post-restart fights tick for tick (a lifecycle fix must not change any run).
// usage: node tests/lab/lifecycle.mjs [--cfg=A,E] [--restarts=8] [--ticks=120] [--flag=eng=lc31] [--base=URL]
import { launch, boot, run, firstDiff, CFG, DEV, opt } from './lab.mjs';

const BASE = String(opt('base', DEV)), N = +opt('restarts', 8), TICKS = +opt('ticks', 120);
const cfgs = String(opt('cfg', 'A,E')).split(','), FLAG = opt('flag', null);

const TIMERS_INIT = () => {
  const live = window.__liveTimers = new Map(); let seq = 0;
  const st = window.setTimeout, ct = window.clearTimeout, si = window.setInterval, ci = window.clearInterval;
  window.setTimeout = function (fn, ms, ...a) { const id = st.call(window, (...b) => { live.delete(id); return typeof fn === 'function' ? fn(...b) : undefined; }, ms, ...a); live.set(id, { kind: 'timeout', ms, seq: seq++ }); return id; };
  window.clearTimeout = function (id) { live.delete(id); return ct.call(window, id); };
  window.setInterval = function (fn, ms, ...a) { const id = si.call(window, fn, ms, ...a); live.set(id, { kind: 'interval', ms, seq: seq++ }); return id; };
  window.clearInterval = function (id) { live.delete(id); return ci.call(window, id); };
};

async function probe(page) {
  return page.evaluate(() => {
    const g = window.__G, gs = g.scene.getScene('Game'), hud = g.scene.getScene('HUD');
    const em = (e) => { const o = {}; if (!e?.eventNames) return o; for (const n of e.eventNames()) o[String(n)] = e.listenerCount(n); return o; };
    const count = (sc) => { let n = 0; const w = (l) => { for (const x of l) { n++; if (x.list && x.type === 'Container') w(x.list); } }; w(sc?.children?.list || []); return n; };
    return {
      listeners: { game: em(gs?.events), hud: em(hud?.events), gameEvents: em(g.events), input: em(gs?.input), keyboard: em(gs?.input?.keyboard), scale: em(g.scale), sound: em(g.sound), textures: em(g.textures) },
      timers: [...window.__liveTimers.values()].reduce((a, t) => { const k = `${t.kind}:${t.ms}`; a[k] = (a[k] || 0) + 1; return a; }, {}),
      objects: { game: count(gs), hud: count(hud), tweens: gs?.tweens?.getTweens?.().length ?? null, hudTweens: hud?.tweens?.getTweens?.().length ?? null, sceneTimers: gs?.time?._active?.length ?? null, textures: Object.keys(g.textures.list).length },
    };
  });
}

async function arm(browser, c, flag) {
  const q = [CFG[c].q, flag].filter(Boolean).join('&');
  const { ctx, page } = await boot(browser, { base: BASE, q, init: {} });
  await ctx.addInitScript(TIMERS_INIT); // for later navigations; the first page needs it now:
  await page.evaluate(TIMERS_INIT);
  const cdp = await ctx.newCDPSession(page);
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); return page.evaluate(() => performance.memory.usedJSHeapSize / 1048576); };
  const rows = [], st = [];
  await run(page, { kind: 'fire', ticks: TICKS, render: true, state: false });
  rows.push({ restart: 0, heapMB: await heap(), ...(await probe(page)) });
  for (let k = 1; k <= N; k++) {
    await page.evaluate(() => { const g = window.__G; g.scene.stop('HUD'); g.scene.stop('Game'); g.scene.start('Game', { mode: 'endless', seed: 4242 }); });
    const r = await run(page, { kind: 'fire', ticks: TICKS, render: true, state: true });
    st.push(...r.st);
    rows.push({ restart: k, heapMB: await heap(), ...(await probe(page)) });
  }
  const errs = page.__errs; await ctx.close();
  return { rows, st, errs };
}

const growth = (rows) => {
  const a = rows[1], b = rows[rows.length - 1], n = rows.length - 2; const out = {};
  for (const em of Object.keys(b.listeners)) for (const ev of new Set([...Object.keys(a.listeners[em] || {}), ...Object.keys(b.listeners[em] || {})])) {
    const d = ((b.listeners[em] || {})[ev] || 0) - ((a.listeners[em] || {})[ev] || 0);
    if (d) out[`${em}.${ev}`] = +(d / n).toFixed(2);
  }
  return out;
};
const slope = (rows) => { const xs = rows.slice(1); const n = xs.length; const mx = xs.reduce((s, r) => s + r.restart, 0) / n, my = xs.reduce((s, r) => s + r.heapMB, 0) / n; let num = 0, den = 0; for (const r of xs) { num += (r.restart - mx) * (r.heapMB - my); den += (r.restart - mx) ** 2; } return num / den; };

const browser = await launch();
for (const c of cfgs) {
  const arms = FLAG ? { base: null, cand: FLAG } : { base: null };
  const R = {};
  for (const [k, f] of Object.entries(arms)) R[k] = await arm(browser, c, f);
  for (const [k, r] of Object.entries(R)) {
    const last = r.rows[r.rows.length - 1], first = r.rows[1];
    console.log(`\n${c} ${k}${arms[k] ? ' (' + arms[k] + ')' : ''} — ${N} restarts, ${TICKS} ticks each | page errors ${r.errs.length}`);
    console.log(`  listener growth per restart (restart 1 → ${N}): ${JSON.stringify(growth(r.rows))}`);
    // absolute counts after the last restart for the events register #31 names: a fix must leave each handler
    // registered exactly once for the live run (0 would mean the live run lost its handler)
    const L = last.listeners, pick = (em, evs) => evs.map((e) => `${em}.${e}=${(L[em] || {})[e] || 0}`).join(' ');
    console.log(`  after restart ${N}: ${pick('game', ['pause', 'resume', 'shutdown', 'destroy', 'hack-start', 'hack-success', 'hack-fail', 'hack-cancel'])} ${pick('hud', ['shutdown', 'resume'])}`);
    console.log(`  retained heap after forced GC: ${r.rows.map((x) => x.heapMB.toFixed(2)).join(' ')} MB | slope ${slope(r.rows).toFixed(3)} MB/restart`);
    console.log(`  live timers at restart 1 → ${N}: ${JSON.stringify(first.timers)} → ${JSON.stringify(last.timers)}`);
    console.log(`  objects at restart 1 → ${N}: ${JSON.stringify(first.objects)} → ${JSON.stringify(last.objects)}`);
  }
  if (R.cand) { const d = firstDiff(R.base.st, R.cand.st); console.log(`  post-restart fights, base vs candidate: ${d < 0 ? 'IDENTICAL over ' + R.base.st.length + ' ticks' : 'first diff @' + d}`); }
}
await browser.close();
