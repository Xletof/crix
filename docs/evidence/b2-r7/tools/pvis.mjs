// B2-R7: how much of each Super pellet is actually SEEN, frame by frame. Each tick the Game scene is rendered
// twice (pellets shown / hidden) and the differing pixels are counted (gl.readPixels): whatever covers a pellet
// (enemy sprites, death explosions, hit flashes, numbers, the fireball) counts. Normalised by the same count for
// pellets in open space. usage: node pvis.mjs out.json
import fs from 'fs';
import { launch, boot, LINK } from './pboot.mjs';
const out = process.argv[2];
const DT = +((process.argv.find((a) => a.startsWith('--dt=')) || '').split('=')[1] || 1000 / 60);
const LIBSRC = fs.readFileSync(new URL('./pmatrix.mjs', import.meta.url), 'utf8');
const LIB = eval('(' + LIBSRC.slice(LIBSRC.indexOf('const LIB = () => {') + 'const LIB = '.length, LIBSRC.indexOf('\n};\n', LIBSRC.indexOf('const LIB = () => {')) + 2) + ')');
const browser = await launch();
const CROWD = (types, immortal) => `gs.arenaActive = false; gs._spawnQueue = []; const a = __lane(480, 20); const c = __at(a, 300); const T = ${JSON.stringify(types)}; let n = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const u = (i - 2.5) * 46, v = (j - 1.5) * 46; const e = gs.spawnEnemyAt(T[n++ % T.length], c.x + Math.cos(a) * u - Math.sin(a) * v, c.y + Math.sin(a) * u + Math.cos(a) * v); e.cfg = { ...e.cfg, speed: 0 }; ${immortal ? 'e.hp = e.hpMax = 1e6;' : ''} } return { a };`;
const S = [
  ['open lane (the reference: nothing in the way)', 'room=hangar&encdbg=mixed&sector=1', `gs.arenaActive = false; gs._spawnQueue = []; const a = __lane(480, 20); gs.player.facing = a; return { a };`, 'tapKey'],
  ['crowd of 24 grunts that cannot die (the matrix dummies)', 'room=hangar&encdbg=mixed&sector=1', CROWD(['grunt'], true), 'tapKey'],
  ['crowd of 24 grunts, real hp, sector 1 (each pellet kills)', 'room=hangar&encdbg=mixed&sector=1', CROWD(['grunt'], false), 'tapKey'],
  ['crowd of 24 grunts, real hp, sector 1, touch hold', 'room=hangar&encdbg=mixed&sector=1', CROWD(['grunt'], false), 'holdTouch:12'],
  ['crowd of 24 grunts, real hp, sector 12 (a grunt survives a pellet)', 'room=hangar&encdbg=mixed&sector=12', CROWD(['grunt'], false), 'tapKey'],
  ['mixed crowd with Bulwarks, real hp, sector 6', 'room=hangar&encdbg=mixed&sector=6', CROWD(['grunt', 'grunt', 'shielded', 'grunt', 'shooter', 'grunt'], false), 'tapKey'],
];
const rows = [];
for (const [name, q, setup, mode] of S) {
  const row = { name, mode };
  for (const pf of [0, 1]) {
    const page = await boot(browser, `${LINK}&b2pd=1${pf ? '&b2pf=1' : ''}`, { q });
    await page.evaluate(LIB);
    row[pf ? 'pf' : 'control'] = await page.evaluate(({ setup, mode, DT }) => {
      { const adv0 = window.__adv; window.__adv = (n = 1) => adv0(n, DT); }
      const gs = window.__gs, g = window.game, r = g.renderer, gl = r.gl, W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
      window.__stage(800, 900); window.__prefer = -Math.PI / 2;
      new Function('P', 'gs', setup)(gs.player, gs); window.__adv(2);
      const A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4);
      const renderGame = (buf) => { r.preRender(); gs.sys.render(r); r.postRender(); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf); };
      const live = () => gs.playerSuperBullets.getChildren().filter((b) => b.active);
      const [m, nS] = mode.split(':'); const n = +nS || 0;
      if (m === 'tapKey') { window.__charge(); window.__keyF(true); window.__adv(1); window.__keyF(false); }
      else { window.__charge(); window.__touchDown(); for (let i = 0; i < n; i++) window.__adv(1); window.__touchUp(); }
      const per = [];
      for (let t = 0; t < 120; t++) {
        window.__adv(1);
        const ps = live(); if (!ps.length) { if (per.length) break; continue; }
        renderGame(A); for (const b of ps) b.setVisible(false); renderGame(B); for (const b of ps) b.setVisible(true);
        let d = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 24) d++;
        // only pellets on screen count
        const cam = gs.cameras.main, on = ps.filter((b) => b.x > cam.worldView.x + 10 && b.x < cam.worldView.right - 10 && b.y > cam.worldView.y + 10 && b.y < cam.worldView.bottom - 10).length;
        if (on) per.push([d, on]);
      }
      return { frames: per.length, pixelsPerPelletFrame: per.map(([d, on]) => d / on) };
    }, { setup, mode, DT });
    await page.__ctx.close();
  }
  rows.push(row);
}
// normalise by the open-lane reference (the median pixels per pellet-frame there)
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const ref = med(rows[0].control.pixelsPerPelletFrame);
for (const r of rows) for (const k of ['control', 'pf']) {
  const v = r[k].pixelsPerPelletFrame.map((x) => x / ref);
  r[k].meanVisible = +(v.reduce((s, x) => s + x, 0) / Math.max(1, v.length)).toFixed(2);
  r[k].framesUnder25 = v.filter((x) => x < 0.25).length;
}
for (const r of rows) console.log(`${r.name.padEnd(66)} ${r.mode.padEnd(12)} seen: control ${r.control.meanVisible} (${r.control.framesUnder25}/${r.control.frames} frames under 25%) | b2pf ${r.pf.meanVisible} (${r.pf.framesUnder25}/${r.pf.frames})`);
fs.writeFileSync(out, JSON.stringify({ dt: DT, refPixels: ref, rows: rows.map((r) => ({ name: r.name, mode: r.mode, control: { meanVisible: r.control.meanVisible, framesUnder25: r.control.framesUnder25, frames: r.control.frames }, pf: { meanVisible: r.pf.meanVisible, framesUnder25: r.pf.framesUnder25, frames: r.pf.frames } })) }, null, 1));
await browser.close();
