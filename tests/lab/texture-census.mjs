// CRIX PERFORMANCE LAB — what is in texture memory, and how much of it is upscaled pixel art?
//
//   node tests/lab/texture-census.mjs [--base=] [--cfg=A,E] [--rooms] [--list=20]
//
// For every canvas texture in the running game: size, uploads, and the largest k for which the image is made of k×k
// blocks of one colour. A texture with k > 1 carries k² texels per distinct one: under NEAREST filtering (the game's
// `pixelArt: true`) a texture k times smaller drawn on the same quad samples the same colours. Container-independent:
// bytes and counts are exact, not timings.
import { boot, launch, openBuild, CFG, opt } from './lab.mjs';
const browser = await launch(); const build = await openBuild(opt('base', 'WORKTREE'));
for (const cfg of String(opt('cfg', 'A,E')).split(',')) {
  const { page } = await boot(browser, { base: build, q: CFG[cfg].q, start: false });
  const census = () => page.evaluate(() => {
    const g = window.__G, rows = [];
    for (const [key, t] of Object.entries(g.textures.list)) for (const s of t.source) {
      const im = s.image; if (!im?.getContext || !im.width) { rows.push({ key, w: s.width, h: s.height, k: 0, kind: s.isRenderTexture ? 'rt' : 'other' }); continue; }
      const w = im.width, h = im.height; const c = im.getContext('2d'); if (!c) { rows.push({ key, w, h, k: 0, kind: 'nogl' }); continue; }
      const u = new Uint32Array(c.getImageData(0, 0, w, h).data.buffer);
      let k = 1, soft = false; for (let i = 0; i < u.length && !soft; i++) { const a = u[i] >>> 24; if (a !== 0 && a !== 255) soft = true; }
      for (const q of [16, 12, 10, 8, 7, 6, 5, 4, 3, 2]) {
        if (w % q || h % q) continue; let ok = true;
        for (let y = 0; y < h && ok; y++) { const y0 = (y - y % q) * w; for (let x = 0; x < w; x++) if (u[y * w + x] !== u[y0 + x - x % q]) { ok = false; break; } }
        if (ok) { k = q; break; }
      }
      rows.push({ key, w, h, k, soft, frames: Object.keys(t.frames).length - 1, kind: 'canvas' });
    }
    return rows;
  });
  const print = (name, rows) => {
    const mb = (r) => r.w * r.h * 4 / 1048576; const cv = rows.filter((r) => r.kind === 'canvas');
    const by = {}; for (const r of cv) { const b = by[r.k] || (by[r.k] = { n: 0, mb: 0, min: 0 }); b.n++; b.mb += mb(r); b.min += mb(r) / (r.k * r.k); }
    const tot = cv.reduce((a, r) => a + mb(r), 0), min = cv.reduce((a, r) => a + mb(r) / (r.k * r.k), 0);
    console.log(`\n${build.label} cfg ${cfg} ${name}: ${cv.length} canvas textures, ${tot.toFixed(1)} MB; at their true resolution ${min.toFixed(1)} MB (÷${(tot / min).toFixed(1)})`);
    for (const k of Object.keys(by).sort((a, b) => b - a)) console.log(`   k=${k}: ${by[k].n} textures, ${by[k].mb.toFixed(1)} MB → ${by[k].min.toFixed(1)} MB`);
    console.log('   other:', rows.filter((r) => r.kind !== 'canvas').map((r) => `${r.key} ${r.w}x${r.h} ${r.kind}`).join(', '));
    console.log('   largest:'); for (const r of [...cv].sort((a, b) => mb(b) - mb(a)).slice(0, +opt('list', 20))) console.log(`     ${mb(r).toFixed(2).padStart(6)} MB  k=${r.k}  ${r.w}x${r.h}  ${r.frames}f ${r.soft ? 'soft' : ''} ${r.key}`);
  };
  print('at Title', await census());
  await page.evaluate(() => { window.__startGame(); for (let i = 0; i < 60; i++) window.__step(); });
  print('in the first room', await census());
  if (opt('rooms', false)) for (let r = 0; r < 4; r++) { await page.evaluate(() => { const gs = window.__G.scene.getScene('Game'); gs._transitionToNext(); for (let i = 0; i < 90; i++) window.__step(); }); print('next room', await census()); }
  await page.context().close();
}
await browser.close();
