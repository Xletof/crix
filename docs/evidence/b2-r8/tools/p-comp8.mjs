// (B2-R8: + RE) the game's master compressor (FX.js settings) on the Super alone at its in-game gain vs the same 40 dB lower
// (linear region): the level difference per 5 ms window is the compression the Super causes (make-up cancels)
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { CHROME } from '/home/user/crix/tests/diag-stuck-audit.mjs';
import { renderThunder } from '/home/user/crix/src/systems/b2Thunder.js';
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage();
const out = {};
for (const v of ['RT', 'RZ', 'RE']) {
  const r = renderThunder(44100, v !== 'RT' ? { variant: v } : undefined);
  out[v] = await page.evaluate(async ({ L, R }) => {
    const SR = 44100;
    const go = async (gain) => {
      const ctx = new OfflineAudioContext(2, SR * 2.2, SR);
      const b = ctx.createBuffer(2, L.length, SR); b.copyToChannel(Float32Array.from(L), 0); b.copyToChannel(Float32Array.from(R), 1);
      const s = ctx.createBufferSource(); s.buffer = b; const g = ctx.createGain(); g.gain.value = gain;
      const c = ctx.createDynamicsCompressor(); c.threshold.value = -10; c.knee.value = 20; c.ratio.value = 12; c.attack.value = 0.003; c.release.value = 0.25;
      s.connect(g); g.connect(c); c.connect(ctx.destination); s.start(0.2);
      const o = await ctx.startRendering(); return o.getChannelData(0);
    };
    const G = 0.7 * 0.6 * 0.5, hi = await go(G), lo = await go(G * 0.01);
    const n = Math.round(0.005 * SR), rows = []; let worst = 0, worstAt = 0;
    for (let i = Math.round(0.2 * SR); i < Math.round(1.2 * SR); i += n) {
      let a = 0, b2 = 0; for (let j = i; j < i + n; j++) { a += hi[j] * hi[j]; b2 += lo[j] * lo[j] * 1e4; }
      if (b2 < 1e-12) continue; const d = 10 * Math.log10(a / b2); rows.push(d);
    }
    const ref = rows.slice(-40).reduce((x, y) => x + y, 0) / 40;   // the late tail: linear in both (the make-up gain)
    const rel = rows.map((d) => d - ref); for (let k = 0; k < rel.length; k++) if (rel[k] < worst) { worst = rel[k]; worstAt = k * 5; }
    return { maxCompressionDb: +worst.toFixed(2), atMs: worstAt, first60ms: rel.slice(0, 12).map((x) => +x.toFixed(2)) };
  }, { L: Array.from(r.L), R: Array.from(r.R) });
}
console.log(JSON.stringify(out));
await browser.close();
