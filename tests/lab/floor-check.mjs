// LAB: is a floor painted ahead (`eng=floor`, systems/floorAhead.js) the floor the shipped code paints?
// For every arena: loadRoom paints it on the main thread with recorded `Math.random` values, exactly as shipped; the
// worker paints it with the SAME values; the two images must be equal byte for byte and draw the same number of values
// (the Hangar: at most 15 pixels off by 1/255, the known OffscreenCanvas clip rounding; the boss room: never prepared).
// Then the room is loaded again and must take the prepared floor: the texture the GPU holds must equal the worker's
// image, and the stream of random values must continue at the same place.
// usage: node tests/lab/floor-check.mjs [--cfg=A,E,H4] [--eng=floor] [--no3d] [--mutate=draws|spec]
import { launch, boot, openBuild, CFG, opt } from './lab.mjs';
const base = await openBuild(String(opt('base', 'WORKTREE'))), eng = String(opt('eng', 'floor'));
const browser = await launch({ extra: opt('no3d', false) ? ['--disable-3d-apis'] : [] });
let bad = 0;
for (const c of String(opt('cfg', 'A,E')).split(',')) {
  const { ctx, page } = await boot(browser, { base, q: [CFG[c].q, `eng=${eng}`].filter(Boolean).join('&') });
  const rows = await page.evaluate(async () => {
    const G = window.__G, gs = G.scene.getScene('Game'), F = window.__crixFloor, out = [];
    if (!F) return [['install', 'the floor painter is not installed']];
    const gl = G.renderer.gl;
    const main = (key) => { const t = G.textures.get(key), img = t.getSourceImage(); if (!(img instanceof HTMLCanvasElement)) return null; const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return x.getImageData(0, 0, cv.width, cv.height).data; };
    const gpu = (key) => { const w = G.textures.get(key).source[0].glTexture, fb = gl.createFramebuffer(), old = gl.getParameter(gl.FRAMEBUFFER_BINDING); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, w.webGLTexture, 0); const b = new Uint8Array(w.width * w.height * 4); gl.readPixels(0, 0, w.width, w.height, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.bindFramebuffer(gl.FRAMEBUFFER, old); gl.deleteFramebuffer(fb); return b; };
    let peak = 0;
    const diff = (a, b) => { peak = 0; if (!a || !b) return 'no image'; if (a.length !== b.length) return `size ${a.length} / ${b.length}`; let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) { n++; peak = Math.max(peak, Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); } return n; };
    // the rooms the running game itself uses: loadRoom receives entries of ROOMS; walk its own order
    const specs = [gs.roomSpec]; gs.sector = 1;
    const seen = new Set(specs.map((s) => s.id)), lr = gs.loadRoom, cap = (s) => { if (!seen.has(s.id)) { seen.add(s.id); specs.push(s); } };
    gs.loadRoom = cap; const fo = gs.cameras.main.once; gs.cameras.main.once = (ev, fn) => { fn(); return gs.cameras.main; };
    const sec = gs.sector; for (let i = 0; i < 40 && specs.length < 4; i++) gs._transitionToNext(); gs.sector = sec; gs.cameras.main.once = fo; delete gs.loadRoom;
    const rnd = Math.random;
    for (const spec of specs) {
      await F.idle();
      const row = { room: spec.id };
      // shipped: nothing prepared, every random value recorded from the paint alone
      const vals = []; let on = false; const cc = G.textures.createCanvas; const key = `backdrop-${spec.id}`;
      const flat = G.textures.exists;                                      // force the shipped path for this load
      G.textures.exists = function (k) { if (k.startsWith('backdrop-') && !this.list[k]) { on = true; return false; } return flat.call(this, k); };
      const addImg = gs.add.image; gs.add.image = function (x, y, k, ...a) { if (k === key) on = false; return addImg.call(this, x, y, k, ...a); };
      Math.random = () => { const v = rnd(); if (on) vals.push(v); return v; };
      gs.loadRoom(spec); Math.random = rnd; gs.add.image = addImg; G.textures.exists = flat;
      const a = main(key); window.__step();
      const r = await F.paint(spec, vals); const b = r?.px ? new Uint8ClampedArray(r.px) : null;
      row.draws = `${vals.length}/${r?.draws}`; row.worker = r?.ok ? diff(a, b) : r?.why; row.peak = peak; row.boss = !!spec.boss;
      // prepared: load the current room again with the arena counter pointing at this one, so that plan() asks for it
      if (!spec.boss) for (let i = 0; i < 4 && !F.ready().includes(spec.id); i++) { gs._arenaCycle = ['hangar', 'corridor', 'detention'].indexOf(spec.id); gs.sector = 1; gs.loadRoom(gs.roomSpec); window.__step(); await F.idle(); }
      if (!F.ready().includes(spec.id)) { row.used = 'never prepared'; out.push(row); continue; }
      const used = F.stats.used; let n = 0; let atImage = -1;
      gs.add.image = function (x, y, k, ...a2) { if (k === key && atImage < 0) atImage = n; return addImg.call(this, x, y, k, ...a2); };
      Math.random = () => { n++; return rnd(); }; let n0 = -1; const ex = G.textures.exists; G.textures.exists = function (k) { if (k === key && !this.list[k] && n0 < 0) n0 = n; return ex.call(this, k); };
      gs.loadRoom(spec); Math.random = rnd; gs.add.image = addImg; G.textures.exists = ex;
      row.used = F.stats.used - used; row.burned = atImage - n0; row.burnOk = row.burned === vals.length;
      const t = G.textures.get(key), src = t.source[0]; row.size = `${src.width}x${src.height}`;
      const img = src.source instanceof Uint8Array ? new Uint8ClampedArray(src.source) : main(key);
      window.__step();
      row.gpu = gl ? diff(img, gpu(key)) : 'canvas renderer'; let op = 0; for (let i = 3; i < img.length; i += 4) if (img[i] !== 255) op++; row.transparent = op;
      out.push(row);
    }
    return { rows: out, stats: F.stats };
  });
  if (Array.isArray(rows)) { console.log('FAIL', c, JSON.stringify(rows)); bad++; await ctx.close(); continue; }
  for (const r of rows.rows) {
    const [m, w] = String(r.draws).split('/'), same = r.worker === 0 || (r.room === 'hangar' && r.worker <= 15 && r.peak <= 1);
    // the boss room must never be prepared: its octagon clip is not anti-aliased on an OffscreenCanvas (floorAhead.js)
    const ok = r.boss ? r.used === 'never prepared' && m === w : same && m === w && r.used === 1 && r.burnOk && (r.gpu === 0 || r.gpu === 'canvas renderer') && r.transparent === 0;
    if (!ok) bad++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${c} ${String(r.room).padEnd(10)} worker vs main thread: ${r.worker} px differ (by at most ${r.peak}/255), draws ${r.draws}; used ${r.used}, draws taken ${r.burned}, GPU vs image: ${r.gpu}, transparent ${r.transparent}, ${r.size}`);
  }
  console.log(`     ${c} stats ${JSON.stringify(rows.stats)} errs ${page.__errs.length} ${page.__errs[0] || ''}`); if (page.__errs.length) bad++;
  await ctx.close();
}
await browser.close(); console.log(bad ? `${bad} FAILED` : 'all PASS'); process.exit(bad ? 1 : 0);
