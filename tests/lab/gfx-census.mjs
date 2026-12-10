// LAB: GRAPHICS CENSUS — which Graphics objects are stable, which are rebuilt, and what each costs Phaser.
//
// Phaser 3.90's GraphicsWebGLRenderer re-interprets every visible Graphics' command buffer on every render:
// each ARC command becomes ~101 `new Point` (iterStep 0.01, whatever the radius; a rounded rect is 4 arcs),
// each fillPath is re-triangulated by Earcut, each strokePath becomes one batchLine quad per segment.
// This census classifies every Graphics by what actually changes between its renders:
//   static   — command buffer identical to its previous render (geometry could be reused as-is)
//   redrawn  — the game cleared and re-issued commands, but the content is identical (the game's redraw is
//              redundant; Phaser's re-tessellation is redundant too)
//   changed  — content differs from the previous render (genuinely dynamic)
// and counts what Phaser builds per render: arcs, generated path points, Earcut calls, triangles, line quads.
// Isolated prototype hooks only (harness init script); nothing in src/ changes. Dev server for creation sites.
// usage: node tests/lab/gfx-census.mjs [--cfg=E] [--work=fire] [--ticks=300] [--base=URL]
import { launch, boot, run, CFG, WORK, DEV, opt } from './lab.mjs';

export function censusInstaller(P) {
  const G = P.GameObjects.Graphics.prototype, orw = G.renderWebGL;
  const GF = P.GameObjects.GameObjectFactory.prototype, og = GF.graphics;
  const site = () => { const L = (new Error().stack || '').split('\n').slice(2).map((x) => x.trim()).filter((x) => /\/src\//.test(x)); return (L[0] || '?').replace(/^at /, '').replace(/https?:\/\/[^/]+\/src\//, '').replace(/\?[^:]*/, '').replace(/:\d+\)?$/, ')'); };
  GF.graphics = function (...a) { const o = og.apply(this, a); o.__site = site(); return o; };
  const C = P.GameObjects.Graphics.Commands || null;
  // count clear() calls per object (a redraw)
  const oclear = G.clear; G.clear = function () { this.__clears = (this.__clears || 0) + 1; return oclear.call(this); };
  const S = window.__census = new Map();
  window.__censusOn = false;
  G.renderWebGL = function (renderer, src, camera, parent) {
    if (window.__censusOn && src.commandBuffer.length) {
      const k = src.__site || '(new Graphics)';
      let e = S.get(k); if (!e) { e = { renders: 0, objs: new Set(), static: 0, redrawn: 0, changed: 0, cmds: 0, arcs: 0, pts: 0, fills: 0, strokes: 0, rects: 0, ms: 0 }; S.set(k, e); }
      e.renders++; e.objs.add(src); e.cmds += src.commandBuffer.length;
      const cb = src.commandBuffer, prev = src.__prevCmds;
      let same = !!prev && prev.length === cb.length;
      if (same) for (let i = 0; i < cb.length; i++) if (prev[i] !== cb[i]) { same = false; break; }
      const cleared = (src.__clears || 0) !== (src.__prevClears || 0);
      if (same && !cleared) e.static++; else if (same && cleared) e.redrawn++; else e.changed++;
      src.__prevCmds = cb.slice(); src.__prevClears = src.__clears || 0;
      // what Phaser will build: walk the buffer like GraphicsWebGLRenderer does (command ids from Commands)
      const K = window.__gcmd;
      for (let i = 0; i < cb.length; i++) {
        switch (cb[i]) {
          case K.ARC: { e.arcs++; e.pts += 101; i += 7; break; }
          case K.FILL_PATH: e.fills++; break;
          case K.STROKE_PATH: e.strokes++; break;
          case K.FILL_RECT: e.rects++; i += 4; break;
          case K.LINE_STYLE: i += 3; break; case K.FILL_STYLE: i += 2; break;
          case K.GRADIENT_FILL_STYLE: i += 8; break; case K.GRADIENT_LINE_STYLE: i += 6; break;
          case K.FILL_TRIANGLE: case K.STROKE_TRIANGLE: i += 6; break;
          case K.LINE_TO: case K.MOVE_TO: e.pts++; i += 2; break;
          case K.TRANSLATE: case K.SCALE: i += 2; break; case K.ROTATE: i += 1; break;
        }
      }
      const t = performance.now(); const r = orw.call(this, renderer, src, camera, parent); e.ms += performance.now() - t; return r;
    }
    return orw.call(this, renderer, src, camera, parent);
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const BASE = String(opt('base', DEV)), TICKS = +opt('ticks', 300);
  const cfgs = String(opt('cfg', 'E')).split(','), works = String(opt('work', 'fire')).split(',');
  const browser = await launch();
  for (const w of works) for (const c of cfgs) {
    const { ctx, page } = await boot(browser, { base: BASE, q: [CFG[c].q, WORK[w].enc].filter(Boolean).join('&'), protos: [[censusInstaller, {}]] });
    // Commands is not exported on the Graphics class in every build: read the ids from a probe Graphics.
    await page.evaluate(() => {
      const gs = window.__G.scene.getScene('Game'); const g = gs.add.graphics();
      const ids = {};
      const probe = (name, fn) => { g.commandBuffer.length = 0; fn(); ids[name] = g.commandBuffer[0]; };
      probe('ARC', () => g.arc(0, 0, 1, 0, 1)); probe('FILL_PATH', () => g.fillPath()); probe('STROKE_PATH', () => g.strokePath());
      probe('FILL_RECT', () => g.fillRect(0, 0, 1, 1)); probe('LINE_STYLE', () => g.lineStyle(1, 0, 1)); probe('FILL_STYLE', () => g.fillStyle(0, 1));
      probe('GRADIENT_FILL_STYLE', () => g.fillGradientStyle(0, 0, 0, 0)); probe('GRADIENT_LINE_STYLE', () => g.lineGradientStyle(1, 0, 0, 0, 0));
      probe('FILL_TRIANGLE', () => g.fillTriangle(0, 0, 1, 0, 0, 1)); probe('STROKE_TRIANGLE', () => g.strokeTriangle(0, 0, 1, 0, 0, 1));
      probe('LINE_TO', () => g.lineTo(0, 0)); probe('MOVE_TO', () => g.moveTo(0, 0));
      probe('TRANSLATE', () => g.translateCanvas(0, 0)); probe('SCALE', () => g.scaleCanvas(1, 1)); probe('ROTATE', () => g.rotateCanvas(0));
      window.__gcmd = ids; g.destroy(); window.__censusOn = true;
    });
    await run(page, { kind: w, ticks: TICKS, render: true, state: false });
    const rows = await page.evaluate((T) => [...window.__census.entries()].map(([k, e]) => ({ site: k, objs: e.objs.size, rendersPerTick: +(e.renders / T).toFixed(2), static: +(e.static / e.renders).toFixed(3), redrawn: +(e.redrawn / e.renders).toFixed(3), changed: +(e.changed / e.renders).toFixed(3), cmds: Math.round(e.cmds / e.renders), arcs: +(e.arcs / e.renders).toFixed(1), ptsPerRender: Math.round(e.pts / e.renders), fills: +(e.fills / e.renders).toFixed(1), strokes: +(e.strokes / e.renders).toFixed(1), msPerTick: +(e.ms / T).toFixed(3) })).sort((a, b) => b.msPerTick - a.msPerTick), TICKS);
    const tot = rows.reduce((a, r) => ({ ms: a.ms + r.msPerTick, renders: a.renders + r.rendersPerTick, pts: a.pts + r.ptsPerRender * r.rendersPerTick, st: a.st + r.static * r.rendersPerTick, rd: a.rd + r.redrawn * r.rendersPerTick, ch: a.ch + r.changed * r.rendersPerTick }), { ms: 0, renders: 0, pts: 0, st: 0, rd: 0, ch: 0 });
    console.log(`\n${c} ${w} — ${TICKS} ticks, Graphics renders/tick ${tot.renders.toFixed(1)}, renderWebGL ${tot.ms.toFixed(2)} ms/tick (dev, timed), path points built/tick ${Math.round(tot.pts)}`);
    console.log(`  share of Graphics renders: static ${(100 * tot.st / tot.renders).toFixed(1)}%  redrawn-identical ${(100 * tot.rd / tot.renders).toFixed(1)}%  changed ${(100 * tot.ch / tot.renders).toFixed(1)}%`);
    console.log('  site | objs | renders/tick | static | redrawn | changed | cmds | arcs | points | fills | strokes | ms/tick');
    for (const r of rows.slice(0, 30)) console.log(`  ${r.site} | ${r.objs} | ${r.rendersPerTick} | ${r.static} | ${r.redrawn} | ${r.changed} | ${r.cmds} | ${r.arcs} | ${r.ptsPerRender} | ${r.fills} | ${r.strokes} | ${r.msPerTick}`);
    if (opt('json', false)) console.log('JSON ' + JSON.stringify({ cfg: c, work: w, ticks: TICKS, tot, rows }));
    await ctx.close();
  }
  await browser.close();
}
