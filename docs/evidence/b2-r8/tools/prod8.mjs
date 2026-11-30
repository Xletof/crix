// B2-R8 production check: the built bundle (vite preview of dist/) loads every link, initialises its Super kit, and
// PLAYS the right render: the stereo event buffer a started AudioBufferSourceNode carries is hashed in the page and
// compared with the Node render of that variant at the context's sample rate. usage: node prod8.mjs [port]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { CHROME } from '/home/user/crix/tests/diag-stuck-audit.mjs';
const PORT = process.argv[2] || 5176;
const thm = await import('/home/user/crix/src/systems/b2Thunder.js');
const fnv = (f32) => { const u = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619) >>> 0; return h.toString(16); };
const BASE = 'visualPilot=v2c&polish=p1&fxPilot=p2a3&b2=B&b2r=4&b2iso=1&b2c=1&b2aura=1&b2pf=1&b2fc=1';
const LINKS = [['Control', `${BASE}&b2a=B2RZ&b0=R8CTL`, 'RZ'], ['A', `${BASE}&b2a=B2RE&b0=R8A`, 'RE'], ['B', `${BASE}&b2a=B2RZ&b2tb=1&b0=R8B`, 'RZ'], ['C', `${BASE}&b2a=B2RE&b2tb=1&b0=R8C`, 'RE'], ['Diagnostic', `${BASE}&b2a=B2RE&b2tb=1&b2pd=2&b0=R8DIAG`, 'RE']];
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const expect = {}; const out = [];
for (const [name, q, v] of LINKS) {
  const ctx = await browser.newContext({ viewport: { width: 540, height: 960 } });
  await ctx.addInitScript(() => {
    window.__started = []; window.__workers = { made: 0, msgs: [] };
    const fnv = (f32) => { const u = new Uint8Array(f32.buffer, f32.byteOffset, f32.byteLength); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619) >>> 0; return h.toString(16); };
    const st0 = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) { const b = this.buffer; if (b && b.numberOfChannels === 2 && b.duration > 1) window.__started.push({ dur: +b.duration.toFixed(3), sr: b.sampleRate, x: Array.from(b.getChannelData(0)) }); return st0.apply(this, a); };
    const W0 = window.Worker;
    window.Worker = function (...a) { const w = new W0(...a); window.__workers.made++; w.addEventListener('message', (e) => window.__workers.msgs.push({ variant: e.data?.variant ?? null, sr: e.data?.sr ?? null, ms: e.data?.ms ?? null })); return w; };
    window.Worker.prototype = W0.prototype;
  });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 140)); });
  // the production bundle has no game handle (window.game is dev-only): drive it like a player, through the firing range
  await page.goto(`http://localhost:${PORT}/?nodlg=1&${q}&b2range=1`);
  await page.waitForSelector('canvas', { timeout: 60000 }); await page.waitForTimeout(3500);
  await page.keyboard.press('Shift');
  await page.mouse.click(270, 752); await page.waitForTimeout(5000);
  const range = await page.evaluate(() => !!document.getElementById('b2-range'));
  const btn = (t) => page.evaluate((t) => [...document.querySelectorAll('#b2-range button')].find((b) => b.textContent === t)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), t);
  if (range) { await btn('SQUAD'); await page.waitForTimeout(1500); await btn('FILL SUPER'); await page.waitForTimeout(600); }
  await page.keyboard.down('f'); await page.waitForTimeout(60); await page.keyboard.up('f');
  await page.waitForTimeout(3000);
  const r = await page.evaluate(() => ({ started: window.__started, workers: window.__workers }));
  // (Node and Chromium renders are not bit-identical: the R7 suite nulls them at about -55 dB) - null each played
  // event buffer against both Node renders at its rate: its own variant must null deep, the other must not
  const nul = (x, ref) => { let a2 = 0, b2 = 0; const n = Math.min(x.length, ref.length); for (let i = 0; i < n; i++) { a2 += (x[i] - ref[i]) ** 2; b2 += x[i] * x[i]; } return +(10 * Math.log10(a2 / b2 + 1e-30)).toFixed(1); };
  const other = v === 'RE' ? 'RZ' : 'RE';
  const nulls = r.started.map((s2) => { const k = (vv) => `${vv}${s2.sr}`; for (const vv of [v, other]) if (!expect[k(vv)]) expect[k(vv)] = thm.renderThunder(s2.sr, { variant: vv }).L; return { own: nul(s2.x, expect[k(v)]), other: nul(s2.x, expect[k(other)]) }; });
  const sr = r.started[0]?.sr, playedOwn = nulls.some((n) => n.own < -40), playedOther = nulls.some((n) => n.other < -40);
  const wv = r.workers.msgs.map((m) => m.variant);
  const ok = !errs.length && playedOwn && !playedOther && wv.includes(v);
  out.push({ name, ok, sampleRate: sr, eventsStarted: r.started.length, nullsDb: nulls, playedItsOwnRender: playedOwn, playedTheOther: playedOther, workerRenders: r.workers.msgs, errors: errs });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${JSON.stringify(out[out.length - 1])}`);
  await ctx.close();
}
await browser.close();
console.log(`${out.filter((o) => o.ok).length}/${out.length} links verified on the production bundle`);
