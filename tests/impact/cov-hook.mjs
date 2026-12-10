// COVERAGE HOOK for impact selection — preloaded with `node --import ./tests/impact/cov-hook.mjs tests/<suite>.mjs`.
//
// Inert unless CRIX_COV_RAW names an output file. Then it patches the shared Playwright `chromium.launch` (every
// suite imports the same global module) so that every page the suite opens records V8 precise coverage of the
// game's own modules (/src/…, served unbundled by the dev server), at function granularity (callCount, not block
// coverage: the cheapest precise mode). No suite file, assertion or timing is edited.
//
// Robustness: `Profiler.takePreciseCoverage` resets the counters, so the hook polls it every POLL_MS and keeps the
// UNION of functions seen executing; it rewrites the raw file after every poll, so a suite that calls
// process.exit() without closing its browser loses at most the last interval. browser/context/page close() take a
// final sample first. Output: { pages, scripts: { url: ["start:end", ...] } } — offsets into the served module,
// resolved to function source by tests/impact/collect.mjs while the same dev server is still serving it.
import fs from 'node:fs';

const OUT = process.env.CRIX_COV_RAW;
const POLL_MS = +(process.env.CRIX_COV_POLL_MS || 2000);

if (OUT) {
  const pw = await import('/opt/node22/lib/node_modules/playwright/index.mjs');
  const scripts = new Map();          // url -> Set("start:end")
  let pages = 0, errors = 0;
  const flush = () => {
    const o = { pages, errors, scripts: {} };
    for (const [u, s] of scripts) o.scripts[u] = [...s];
    try { fs.writeFileSync(OUT, JSON.stringify(o)); } catch (_) { /* best effort */ }
  };
  const absorb = (res) => {
    for (const sc of res.result || []) {
      if (!/\/src\/[^?#]+\.js/.test(sc.url) || /node_modules/.test(sc.url)) continue;
      const url = sc.url.replace(/[?#].*$/, '');
      let set = scripts.get(url); if (!set) scripts.set(url, (set = new Set()));
      for (const f of sc.functions) { const r = f.ranges[0]; if (r && r.count > 0) set.add(`${r.startOffset}:${r.endOffset}`); }
    }
  };
  const sessions = new Set();
  const take = async (cdp) => { try { absorb(await cdp.send('Profiler.takePreciseCoverage')); } catch (_) { /* page gone */ } };
  const instrument = async (page) => {
    if (page.__covd) return; page.__covd = true;   // browser.newPage() goes through context.newPage() too
    try {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.startPreciseCoverage', { callCount: true, detailed: false });
      pages++; sessions.add(cdp);
      const iv = setInterval(async () => { await take(cdp); flush(); }, POLL_MS); iv.unref?.();
      const fin = async () => { clearInterval(iv); if (sessions.delete(cdp)) { await take(cdp); flush(); } };
      const pc = page.close.bind(page); page.close = async (...a) => { await fin(); return pc(...a); };
      page.once('close', () => { clearInterval(iv); sessions.delete(cdp); });
      page.__covFin = fin;
    } catch (_) { errors++; flush(); }
  };
  const finAll = async () => { await Promise.all([...sessions].map(take)); flush(); };
  const wrapContext = (ctx) => {
    if (ctx.__cov) return ctx; ctx.__cov = true;
    const np = ctx.newPage.bind(ctx); ctx.newPage = async (...a) => { const p = await np(...a); await instrument(p); return p; };
    const cl = ctx.close.bind(ctx); ctx.close = async (...a) => { await finAll(); return cl(...a); };
    return ctx;
  };
  const ch = pw.chromium, launch = ch.launch.bind(ch);
  ch.launch = async (...a) => {
    const b = await launch(...a);
    const nc = b.newContext.bind(b); b.newContext = async (...x) => wrapContext(await nc(...x));
    const np = b.newPage.bind(b); b.newPage = async (...x) => { const p = await np(...x); await instrument(p); return p; };
    const cl = b.close.bind(b); b.close = async (...x) => { await finAll(); return cl(...x); };
    return b;
  };
  flush();
}
