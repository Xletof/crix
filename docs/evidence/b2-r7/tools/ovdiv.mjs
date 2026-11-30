import fs from 'fs';
const src = fs.readFileSync('/home/user/crix/tests/smoke-b2r7.mjs', 'utf8');
// reuse the test's boot by evaluating its harness portion
const head = src.slice(0, src.indexOf('// the B2-R7 pellet library'));
const code = head.replace(/^import .*$/gm, '').replace('const results = [];', 'globalThis.results = [];').replace(/^const ROOT = .*$/m, '').replace(/^const thm = .*$/m, '');
const { chromium } = await import('/opt/node22/lib/node_modules/playwright/index.mjs');
const { createHash } = await import('node:crypto');
const { CHROME, FIGHT_SEG } = await import('/home/user/crix/tests/diag-stuck-audit.mjs');
const { b0Scope } = await import('/home/user/crix/tests/b0-scope.mjs');
const fn = new Function('chromium', 'createHash', 'CHROME', 'FIGHT_SEG', 'b0Scope', `return (async () => { ${code}; return { boot, browser, M, Q_MIXED, HOLD, join }; })();`);
const env = await fn(chromium, createHash, CHROME, FIGHT_SEG, b0Scope);
const run = async (fl, init = '') => { const ctx = await env.browser.newContext({ viewport: { width: 720, height: 1280 } }); if (init) await ctx.addInitScript(init); const p = await env.boot(fl, { q: env.Q_MIXED, ctx }); const r = await p.evaluate((x) => { window.__raw = []; window.__trace(x); return { raw: window.__raw.slice(0, 120), draws: window.__draws }; }, { seed: 9071, ticks: 120, seg: FIGHT_SEG, hold: env.HOLD, superTaps: [60, 100], melee: [] }); await ctx.close(); return r; };
const base = await run(env.join(env.M.RZF, 'b2pd=1'));
for (const [k, init] of [['ov2-lazy', '']]) {
  const r = await run(env.join(env.M.RZF, 'b2pd=2'), init);
  let d = -1; for (let i = 0; i < base.raw.length; i++) if (base.raw[i] !== r.raw[i]) { d = i; break; }
  console.log(k.padEnd(12), d < 0 ? 'SAME' : `diverges at tick ${d}`, 'draws', base.draws, r.draws);
  if (d >= 0) { const x = base.raw[d].split(/[;|]/), y = r.raw[d].split(/[;|]/); let n = 0; for (let q = 0; q < Math.max(x.length, y.length) && n < 8; q++) if (x[q] !== y[q]) { console.log('  pd1:', x[q], ' | pd2:', y[q]); n++; } console.log('  prev pd1 d/e:', base.raw[d - 1].split('|').slice(-2).join(' '), ' pd2:', r.raw[d - 1].split('|').slice(-2).join(' ')); }
}
await env.browser.close();
