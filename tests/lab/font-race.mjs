// LAB: THE WEB-FONT RACE AT BOOT. Canvas text bakes in whatever font is loaded when it is drawn. Up to 2026-12-28
// main.js waited for document.fonts.ready, which only covers fonts something on the page has already asked for; it now
// asks for the three faces itself, for at most 1.5 s. This tool holds each font file back by a fixed time and reports,
// per build and flag, which web fonts were loaded when the Title was created.
// usage: node tests/lab/font-race.mjs [--base=REV] [--cfg=A,E] [--eng=,tex,nofx] [--delays=0,150,400] [--reps=2]
import { launch, openBuild, CFG, opt } from './lab.mjs';
const base = await openBuild(String(opt('base', 'WORKTREE')));
const cfgs = String(opt('cfg', 'E')).split(','), engs = String(opt('eng', '') === true ? '' : opt('eng', '')).split(';');
const delays = String(opt('delays', '0,150,400')).split(',').map(Number), reps = +opt('reps', 2);
const browser = await launch();
for (const c of cfgs) for (const d of delays) for (const e of engs) {
  const rows = [];
  for (let i = 0; i < reps; i++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await ctx.route('**/*.woff2', async (r) => { await new Promise((x) => setTimeout(x, d)); await r.continue(); });
    await page.addInitScript(() => {
      const ft = CanvasRenderingContext2D.prototype.fillText; window.__ft = [];
      CanvasRenderingContext2D.prototype.fillText = function (s, ...a) {
        if (this.canvas?.isConnected === false || !this.canvas) window.__ft.push([Math.round(performance.now()), document.fonts.check(this.font), this.font, String(s).slice(0, 24)]);
        return ft.call(this, s, ...a);
      };
      document.fonts.addEventListener('loadingdone', (ev) => (window.__fl ||= []).push([Math.round(performance.now()), ...ev.fontfaces.map((f) => f.family + f.weight)]));
      const q = MutationObserver && new MutationObserver(() => { if (document.querySelector('canvas') && !window.__cv) window.__cv = Math.round(performance.now()); });
      q.observe(document, { childList: true, subtree: true });
    });
    await page.goto(`${base.url}?${[CFG[c].q, 'nodlg=1', 'eng=' + (e || 'off')].filter(Boolean).join('&')}`);
    await page.waitForFunction(() => window.__ft.some((x) => x[3] === 'CAMPAIGN') , null, { timeout: 30000 });
    await page.waitForTimeout(d + 300);
    rows.push(await page.evaluate(() => {
      const t = window.__ft.filter((x) => /Orbitron|Rajdhani/.test(x[2]));
      const last = {}; for (const x of t) last[x[3]] = x;   // a text is what its LAST draw baked in
      const v = Object.values(last);
      return { canvasAt: window.__cv, firstText: t[0]?.[0], texts: v.length, fallback: v.filter((x) => !x[1]).map((x) => x[3]), fonts: window.__fl };
    }));
    await ctx.close();
  }
  for (const r of rows) console.log(`${c} +${d}ms eng=${(e || '-').padEnd(9)} game at ${r.canvasAt} first text ${r.firstText} | texts baked in the fallback font ${r.fallback.length}/${r.texts} ${JSON.stringify(r.fallback)} | fonts ${JSON.stringify(r.fonts)}`);
}
await browser.close();
