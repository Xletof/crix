// CRIX PERFORMANCE LAB — `?eng=tex`: is every texture's picture the one the shipped game paints?
//
//   node tests/lab/tex-check.mjs [--base=] [--cfg=A,E,H1,H4] [--rooms=4]
//
// For each config, boots the same seeded build with the flag off and on, and compares EVERY texture at the Title and in
// each arena, byte for byte, two ways: the full-size image any reader gets (`getSourceImage`), and what is on the GPU
// (read back through a framebuffer; a texture stored at 1/g scale is expanded g times first). Also compares every frame
// rectangle and UV. Exact equality; no tolerance.
import { boot, launch, openBuild, CFG, opt } from './lab.mjs';
const browser = await launch(); const build = await openBuild(opt('base', 'WORKTREE')); let bad = 0;
const rooms = +opt('rooms', 4);
const digest = (page) => page.evaluate(() => {
  const g = window.__G, gl = g.renderer.gl, out = {};
  const H = (u) => { let a = 0x811c9dc5, b = 0x9747b28c; for (let i = 0; i < u.length; i++) { a = Math.imul(a ^ u[i], 16777619); b = Math.imul(b ^ u[i], 0x5bd1e995); b ^= b >>> 15; } return (a >>> 0).toString(16) + (b >>> 0).toString(16); };
  const aux = document.createElement('canvas'), ax = aux.getContext('2d', { willReadFrequently: true });
  const fb = gl.createFramebuffer(), prevFb = gl.getParameter(gl.FRAMEBUFFER_BINDING);
  for (const [key, t] of Object.entries(g.textures.list)) {
    const s = t.source[0]; if (!s) continue;
    const W = s.width, h = s.height;
    const tex = s.glTexture; let gpu = null, scale = 1;
    // the GPU copy first: reading the image below must not be what puts it right
    if (tex?.webGLTexture && W && h) {
      const w = tex.width, hh = tex.height; scale = W / w;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.webGLTexture, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
        const px = new Uint32Array(w * hh); gl.readPixels(0, 0, w, hh, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px.buffer));
        let full = px;
        if (scale !== 1) { if (scale % 1 || h / hh !== scale) { full = null; gpu = `bad scale ${W}x${h} from ${w}x${hh}`; } else { full = new Uint32Array(W * h); for (let y = 0; y < h; y++) { const r = Math.floor(y / scale) * w; for (let x = 0; x < W; x++) full[y * W + x] = px[r + Math.floor(x / scale)]; } } }
        if (full) gpu = H(full);
      } else gpu = 'incomplete';
    }
    let img = null; const im = t.getSourceImage?.();
    if (im instanceof HTMLCanvasElement && im.width && im.height) { aux.width = im.width; aux.height = im.height; ax.globalCompositeOperation = 'copy'; ax.drawImage(im, 0, 0); img = `${im.width}x${im.height}:` + H(new Uint32Array(ax.getImageData(0, 0, im.width, im.height).data.buffer)); }
    const frames = Object.values(t.frames).map((f) => [f.name, f.cutX, f.cutY, f.cutWidth, f.cutHeight, f.width, f.height, f.u0, f.v0, f.u1, f.v1].join()).join('|');
    out[key] = { size: `${W}x${h}`, gpu, img, frames, scale };
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, prevFb); gl.deleteFramebuffer(fb);
  return { out, draws: window.__draws };
});
const one = async (q) => {
  const { page } = await boot(browser, { base: build, q, start: false, ua: 'android' }); const snaps = [];
  await page.evaluate(() => { window.__step(); }); snaps.push(['Title', await digest(page)]);
  await page.evaluate(() => { window.__startGame(); for (let i = 0; i < 30; i++) window.__step(); }); snaps.push(['room 1', await digest(page)]);
  for (let r = 2; r <= rooms; r++) { await page.evaluate(() => { window.__G.scene.getScene('Game')._transitionToNext(); for (let i = 0; i < 45; i++) window.__step(); }); snaps.push([`room ${r}`, await digest(page)]); }
  await page.evaluate(() => { const g = window.__G; g.scene.stop('HUD'); g.scene.stop('Game'); window.__startGame(); }); snaps.push(['restart', await digest(page)]);
  const errs = page.__errs.slice(); await page.context().close(); return { snaps, errs };
};
await Promise.all(String(opt('cfg', 'A,E')).split(',').map(async (cfg) => {
  const [off, on] = await Promise.all([one(CFG[cfg].q), one([CFG[cfg].q, 'eng=tex'].filter(Boolean).join('&'))]);
  for (let i = 0; i < off.snaps.length; i++) {
    const [name, a] = off.snaps[i], [, b] = on.snaps[i]; const keys = [...new Set([...Object.keys(a.out), ...Object.keys(b.out)])]; const diffs = []; let small = 0, compared = 0;
    for (const k of keys) {
      const x = a.out[k], y = b.out[k]; if (!x || !y) { diffs.push(`${k}: only ${x ? 'off' : 'on'}`); continue; }
      compared++; if (y.scale > 1) small++;
      for (const f of ['size', 'gpu', 'img', 'frames']) if (x[f] !== y[f]) diffs.push(`${k}.${f}: ${String(x[f]).slice(0, 60)} vs ${String(y[f]).slice(0, 60)}`);
    }
    const ok = !diffs.length && a.draws === b.draws && !on.errs.length; if (!ok) bad++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  cfg ${cfg} ${name}: ${compared} textures identical in image, GPU pixels and frames (${small} stored small); draws ${a.draws}/${b.draws}${diffs.length ? `\n      ${diffs.length} differences: ${diffs.slice(0, 8).join('\n      ')}` : ''}${on.errs.length ? `\n      errors: ${on.errs.slice(0, 3)}` : ''}`);
  }
}));
await browser.close(); process.exit(bad ? 1 : 0);
