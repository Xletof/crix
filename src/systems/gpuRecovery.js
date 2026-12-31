// RECOVERY FROM A GPU LOSS — `?eng=on,keep` (opt-in; register #33, docs/evidence/perf-tex/gpu-loss.md).
//
// WHAT WAS FOUND. When a browser's GPU process dies, the page lives on but every 2D canvas in it is blanked, and the WebGL
// context is lost and usually given back about a second later. Every sprite, floor and text of this game is painted into
// such canvases, most of them once, at boot. So after a loss the sprites are gone, and if WebGL never comes back the
// player is left with the browser's white box.
//
// WHAT THIS DOES.
//   1. A COPY THAT SURVIVES. Art held as numbers by `tex` already survives. The other textures (gradients, soft edges:
//      `tex` calls them demoted) are copied once into ordinary memory after they are painted, when they have been quiet for
//      a moment, a bounded number of pixels per frame, and compressed off the main thread (20 MB of gradients -> under 1).
//   2. REPAINT. Each canvas is painted again when the browser gives THAT canvas back (`contextrestored`), whichever order
//      it and WebGL return in. Texts draw themselves again.
//   3. PAUSE. A run that is being played goes to its Pause menu when the picture is lost, so nobody fights blind.
//   4. SAY SO. A dark notice covers the canvas while WebGL is away, and offers a reload when it does not return. Chrome gives
//      it back about 1 s after a first loss; after a second one within about 2 minutes it blocks WebGL and never does.
//
// Baked blood and scorch marks (the decal layer) are not kept: they are gone after a loss and new ones collect as usual.
// Never draws Math.random. In play it copies and listens, nothing else; without the token nothing here runs.
import Phaser from 'phaser';
import { texHooks, texStats } from './texRaster.js';

const QUIET_FRAMES = 20;           // a texture is copied once it has not been painted for this long …
const MAX_WAIT_FRAMES = 240;       // … or at the latest after this
const PIXELS_PER_FRAME = 1 << 18;  // 1 MB per frame at most
const NOTICE_MS = 250, GIVE_UP_MS = 4000;

export const recoveryStats = {
  installed: false, declineReasons: {}, copies: 0, copiedMB: 0, heldMB: 0, copyMs: 0, worstFrameMs: 0, losses: 0, paused: 0, restored: 0, gaveUp: 0,
  repainted: { numbers: 0, copies: 0, texts: 0 }, unkept: [],
};
let installed = false;

export function installGpuRecovery(game) {
  if (installed) return true;
  const S = recoveryStats, no = (k, v = 1) => { S.declineReasons[k] = v; return false; };
  if (!texStats.installed) return no('needs tex');
  const textures = game.textures, webgl = game.renderer?.type === Phaser.WEBGL, Text = Phaser.GameObjects.Text;
  const CanvasPool = Phaser.Display.Canvas.CanvasPool, POST = Phaser.Core.Events.POST_RENDER;

  // ── 1. copies ──
  const kept = new WeakMap();        // texture -> { w, h, raw: bytes, or null once `packed` holds them }
  const owners = new WeakMap(), watched = new WeakSet();   // canvas -> WeakRef of the texture or Text that paints it
  const queue = new Map();           // texture -> { since, dirty, at: next row, img }
  let frame = 0, lost = false;
  const realCanvas = (t) => (t._crixLogical ? t._canvas : t.canvas);
  const dirty = (t) => {
    const q = queue.get(t);
    if (q) { q.dirty = frame; q.img = null; q.at = 0; } else queue.set(t, { since: frame, dirty: frame, at: 0, img: null });
  };
  const alive = (t) => !!t.manager && !!realCanvas(t);
  const canPack = typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
  const through = async (bytes, stream) => new Uint8ClampedArray(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  let packing = Promise.resolve();   // one at a time
  const held = new Map();            // key -> MB, for the statistics only
  function keep(t, img) {
    const k = { w: img.width, h: img.height, raw: img.data, packed: null };
    const size = (n) => { if (textures.list[t.key] === t) { S.heldMB += n / 1048576 - (held.get(t.key) || 0); held.set(t.key, n / 1048576); } };
    S.copies++; S.copiedMB += k.raw.length / 1048576; size(k.raw.length); kept.set(t, k);
    if (canPack) packing = packing.then(async () => {
      if (kept.get(t) !== k) return;
      const packed = await through(k.raw, new CompressionStream('deflate-raw'));
      if (kept.get(t) === k) { k.packed = packed; k.raw = null; size(packed.length); }
    }).catch(() => {});              // no room to pack: the plain copy stays
  }
  textures.on(Phaser.Textures.Events.REMOVE, (key) => { S.heldMB -= held.get(key) || 0; held.delete(key); });
  const blank = (img) => { const p = new Uint32Array(img.data.buffer); for (let i = 0; i < p.length; i++) if (p[i]) return false; return true; };
  function copySome() {
    let budget = PIXELS_PER_FRAME;
    for (const [t, q] of queue) {
      if (!alive(t)) { queue.delete(t); continue; }
      if (frame - q.dirty < QUIET_FRAMES && frame - q.since < MAX_WAIT_FRAMES) continue;
      const cv = realCanvas(t), ctx = cv.getContext('2d'), w = cv.width, h = cv.height;
      if (ctx.isContextLost?.()) return;
      q.img ||= new ImageData(w, h);
      const rows = Math.min(h - q.at, Math.max(1, Math.floor(budget / w)));
      q.img.data.set(ctx.getImageData(0, q.at, w, rows).data, q.at * w * 4);
      q.at += rows; budget -= rows * w;
      if (q.at >= h) {
        queue.delete(t);
        // a canvas the browser has just blanked must not replace a good copy
        if (!(blank(q.img) && kept.has(t))) keep(t, q.img);
      }
      if (budget <= 0) return;
    }
  }
  texHooks.painted = dirty;
  texHooks.given = (t, img) => { queue.delete(t); keep(t, img); };
  // textures made from a ready canvas (a recoloured sheet). A Text registers its canvas here too, but paints itself.
  const addCanvas = textures.addCanvas;
  textures.addCanvas = function (key, source, skipCache) {
    const t = addCanvas.call(this, key, source, skipCache);
    if (t && !skipCache && source instanceof HTMLCanvasElement && !(owners.get(source)?.deref() instanceof Text)) { own(source, t); dirty(t); }
    return t;
  };
  const refresh = Phaser.Textures.CanvasTexture.prototype.refresh;   // `tex`'s textures have their own
  Phaser.Textures.CanvasTexture.prototype.refresh = function () { if (owners.get(this.canvas)?.deref() === this) dirty(this); return refresh.call(this); };

  // ── 2. repaint ──
  function own(canvas, o) {
    owners.set(canvas, new WeakRef(o));                              // the pool reuses canvases: the last owner counts
    if (watched.has(canvas)) return;
    watched.add(canvas);
    canvas.addEventListener('contextlost', onLost);
    canvas.addEventListener('contextrestored', onCanvasBack);
  }
  const create = CanvasPool.create;
  CanvasPool.create = function (parent, ...a) {
    const cv = create.call(this, parent, ...a);
    if (parent instanceof Text || parent?._crixLogical) own(cv, parent);
    return cv;
  };
  let mending = 0;
  function onCanvasBack(e) {
    const cv = e.target, o = owners.get(cv)?.deref(), k = o && kept.get(o);
    if (!o) return;
    if (!k?.packed) { mend(cv, o, k && new ImageData(k.raw, k.w, k.h)); return; }
    mending++;
    through(k.packed, new DecompressionStream('deflate-raw')).then((raw) => {
      // lost again meanwhile: the next `contextrestored` mends it. Painted anew meanwhile: that picture is the right one.
      if (!cv.getContext('2d').isContextLost?.() && owners.get(cv)?.deref() === o && kept.get(o) === k && !queue.has(o)) mend(cv, o, new ImageData(raw, k.w, k.h));
    }).catch(() => miss(o)).finally(() => { mending--; });
  }
  const miss = (o) => { if (!S.unkept.includes(o.key)) S.unkept.push(o.key); };
  function mend(cv, o, img) {
    if (o instanceof Text) { if (o.canvas === cv && o.scene && o.text !== '') { o.updateText(); S.repainted.texts++; } return; }
    if (!o.manager) return;
    if (o._crixLogical) {
      if (cv !== o._canvas && cv !== o._snap) return;
      const how = o._restore(img);
      if (how) S.repainted[how]++; else miss(o);
    } else if (o.canvas === cv) {
      if (!img) { miss(o); return; }
      o.context.putImageData(img, 0, 0); refresh.call(o); S.repainted.copies++;
    }
  }

  // ── 3. pause ──
  let lostAt = 0;
  function onLost() {
    if (lost) return;
    lost = true; lostAt = performance.now(); S.losses++;
    globalThis.__crixFloor?.distrust?.();
    const hud = game.scene.getScene('HUD');
    if (game.scene.isActive('Game') && game.scene.isActive('HUD') && hud?.gameScene && !game.scene.isActive('Pause')) {
      hud.scene.launch('Pause', { game: hud.gameScene }); hud.scene.pause('Game'); hud.scene.pause('HUD');
      S.paused++;
    }
    setTimeout(watch, NOTICE_MS);
  }

  // ── 4. the picture is back, or it is not ──
  const isBack = () => (webgl ? !game.renderer.contextLost && !game.renderer.gl.isContextLost() : !game.context.isContextLost?.());
  let notice = null;
  function watch() {
    const ms = performance.now() - lostAt;
    if (isBack() && !mending) {
      lost = false; notice?.remove(); notice = null; S.restored++;
      game.canvas.dispatchEvent(new CustomEvent('crixrecovered', { detail: { ms: Math.round(ms), repainted: { ...S.repainted }, unkept: S.unkept.length } }));
      return;
    }
    if (!notice) document.body.append(notice = makeNotice());
    if (ms > GIVE_UP_MS && !notice.dataset.gaveUp) {
      notice.dataset.gaveUp = '1'; S.gaveUp++;
      notice.querySelector('p').textContent = 'Your device stopped drawing the game. Reload to play again.';
      notice.querySelector('button').style.display = '';
      game.canvas.dispatchEvent(new CustomEvent('crixgaveup', { detail: { ms: Math.round(ms) } }));
    }
    setTimeout(watch, 250);                                          // keeps looking: a late return still resumes the run
  }

  game.canvas.addEventListener(webgl ? 'webglcontextlost' : 'contextlost', onLost);
  game.events.on(POST, () => {
    frame++;
    if (!queue.size || lost) return;
    const t0 = performance.now(); copySome(); const ms = performance.now() - t0;
    S.copyMs += ms; if (ms > S.worstFrameMs) S.worstFrameMs = ms;
  });
  installed = S.installed = true;
  return true;
}

function makeNotice() {
  const d = document.createElement('div');
  d.id = 'gpu-notice'; d.setAttribute('role', 'alert');
  d.style.cssText = 'position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;box-sizing:border-box;background:#080a12;color:#8e9eb8;text-align:center;font-family:ui-monospace,Menlo,Consolas,monospace;touch-action:none';
  d.innerHTML = '<h1 style="margin:0;line-height:0" aria-label="The picture is gone"><!-- node tools/ui/word.mjs "THE PICTURE IS GONE." --><svg width="276" height="20" viewBox="0 0 138 10" shape-rendering="crispEdges" aria-hidden="true"><path fill="#eef3fa" d="M0 0h6v1h-6zM0 1h6v1h-6zM2 2h2v1h-2zM2 3h2v1h-2zM2 4h2v1h-2zM2 5h2v1h-2zM2 6h2v1h-2zM2 7h2v1h-2zM2 8h2v1h-2zM2 9h2v1h-2zM8 0h2v1h-2zM12 0h2v1h-2zM8 1h2v1h-2zM12 1h2v1h-2zM8 2h2v1h-2zM12 2h2v1h-2zM8 3h2v1h-2zM12 3h2v1h-2zM8 4h6v1h-6zM8 5h6v1h-6zM8 6h2v1h-2zM12 6h2v1h-2zM8 7h2v1h-2zM12 7h2v1h-2zM8 8h2v1h-2zM12 8h2v1h-2zM8 9h2v1h-2zM12 9h2v1h-2zM16 0h6v1h-6zM16 1h6v1h-6zM16 2h2v1h-2zM16 3h2v1h-2zM16 4h5v1h-5zM16 5h5v1h-5zM16 6h2v1h-2zM16 7h2v1h-2zM16 8h6v1h-6zM16 9h6v1h-6zM29 0h6v1h-6zM29 1h6v1h-6zM29 2h2v1h-2zM33 2h2v1h-2zM29 3h2v1h-2zM33 3h2v1h-2zM29 4h6v1h-6zM29 5h6v1h-6zM29 6h2v1h-2zM29 7h2v1h-2zM29 8h2v1h-2zM29 9h2v1h-2zM37 0h2v1h-2zM37 1h2v1h-2zM37 2h2v1h-2zM37 3h2v1h-2zM37 4h2v1h-2zM37 5h2v1h-2zM37 6h2v1h-2zM37 7h2v1h-2zM37 8h2v1h-2zM37 9h2v1h-2zM41 0h6v1h-6zM41 1h6v1h-6zM41 2h2v1h-2zM41 3h2v1h-2zM41 4h2v1h-2zM41 5h2v1h-2zM41 6h2v1h-2zM41 7h2v1h-2zM41 8h6v1h-6zM41 9h6v1h-6zM49 0h6v1h-6zM49 1h6v1h-6zM51 2h2v1h-2zM51 3h2v1h-2zM51 4h2v1h-2zM51 5h2v1h-2zM51 6h2v1h-2zM51 7h2v1h-2zM51 8h2v1h-2zM51 9h2v1h-2zM57 0h2v1h-2zM61 0h2v1h-2zM57 1h2v1h-2zM61 1h2v1h-2zM57 2h2v1h-2zM61 2h2v1h-2zM57 3h2v1h-2zM61 3h2v1h-2zM57 4h2v1h-2zM61 4h2v1h-2zM57 5h2v1h-2zM61 5h2v1h-2zM57 6h2v1h-2zM61 6h2v1h-2zM57 7h2v1h-2zM61 7h2v1h-2zM57 8h6v1h-6zM57 9h6v1h-6zM65 0h6v1h-6zM65 1h6v1h-6zM65 2h2v1h-2zM69 2h2v1h-2zM65 3h2v1h-2zM69 3h2v1h-2zM65 4h6v1h-6zM65 5h5v1h-5zM65 6h4v1h-4zM65 7h2v1h-2zM68 7h2v1h-2zM65 8h2v1h-2zM69 8h2v1h-2zM65 9h2v1h-2zM69 9h2v1h-2zM73 0h6v1h-6zM73 1h6v1h-6zM73 2h2v1h-2zM73 3h2v1h-2zM73 4h5v1h-5zM73 5h5v1h-5zM73 6h2v1h-2zM73 7h2v1h-2zM73 8h6v1h-6zM73 9h6v1h-6zM86 0h2v1h-2zM86 1h2v1h-2zM86 2h2v1h-2zM86 3h2v1h-2zM86 4h2v1h-2zM86 5h2v1h-2zM86 6h2v1h-2zM86 7h2v1h-2zM86 8h2v1h-2zM86 9h2v1h-2zM91 0h5v1h-5zM90 1h6v1h-6zM90 2h2v1h-2zM90 3h2v1h-2zM90 4h5v1h-5zM91 5h5v1h-5zM94 6h2v1h-2zM94 7h2v1h-2zM90 8h6v1h-6zM90 9h5v1h-5zM103 0h6v1h-6zM103 1h6v1h-6zM103 2h2v1h-2zM103 3h2v1h-2zM103 4h2v1h-2zM106 4h3v1h-3zM103 5h2v1h-2zM106 5h3v1h-3zM103 6h2v1h-2zM107 6h2v1h-2zM103 7h2v1h-2zM107 7h2v1h-2zM103 8h6v1h-6zM103 9h6v1h-6zM111 0h6v1h-6zM111 1h6v1h-6zM111 2h2v1h-2zM115 2h2v1h-2zM111 3h2v1h-2zM115 3h2v1h-2zM111 4h2v1h-2zM115 4h2v1h-2zM111 5h2v1h-2zM115 5h2v1h-2zM111 6h2v1h-2zM115 6h2v1h-2zM111 7h2v1h-2zM115 7h2v1h-2zM111 8h6v1h-6zM111 9h6v1h-6zM119 0h2v1h-2zM124 0h2v1h-2zM119 1h3v1h-3zM124 1h2v1h-2zM119 2h4v1h-4zM124 2h2v1h-2zM119 3h4v1h-4zM124 3h2v1h-2zM119 4h2v1h-2zM122 4h4v1h-4zM119 5h2v1h-2zM122 5h4v1h-4zM119 6h2v1h-2zM123 6h3v1h-3zM119 7h2v1h-2zM124 7h2v1h-2zM119 8h2v1h-2zM124 8h2v1h-2zM119 9h2v1h-2zM124 9h2v1h-2zM128 0h6v1h-6zM128 1h6v1h-6zM128 2h2v1h-2zM128 3h2v1h-2zM128 4h5v1h-5zM128 5h5v1h-5zM128 6h2v1h-2zM128 7h2v1h-2zM128 8h6v1h-6zM128 9h6v1h-6zM136 8h2v1h-2zM136 9h2v1h-2z"/></svg></h1><p style="margin:0;font-size:16px;color:#8e9eb8">Restoring the picture…</p>'
    + '<button type="button" style="display:none;line-height:0;background:#c3cede;border:0;border-top:4px solid #f4f8fd;border-bottom:12px solid #4d586f;border-radius:0;padding:16px 34px" aria-label="Reload"><svg width="92" height="20" viewBox="0 0 46 10" shape-rendering="crispEdges" aria-hidden="true"><path fill="#080a12" d="M0 0h6v1h-6zM0 1h6v1h-6zM0 2h2v1h-2zM4 2h2v1h-2zM0 3h2v1h-2zM4 3h2v1h-2zM0 4h6v1h-6zM0 5h5v1h-5zM0 6h4v1h-4zM0 7h2v1h-2zM3 7h2v1h-2zM0 8h2v1h-2zM4 8h2v1h-2zM0 9h2v1h-2zM4 9h2v1h-2zM8 0h6v1h-6zM8 1h6v1h-6zM8 2h2v1h-2zM8 3h2v1h-2zM8 4h5v1h-5zM8 5h5v1h-5zM8 6h2v1h-2zM8 7h2v1h-2zM8 8h6v1h-6zM8 9h6v1h-6zM16 0h2v1h-2zM16 1h2v1h-2zM16 2h2v1h-2zM16 3h2v1h-2zM16 4h2v1h-2zM16 5h2v1h-2zM16 6h2v1h-2zM16 7h2v1h-2zM16 8h6v1h-6zM16 9h6v1h-6zM24 0h6v1h-6zM24 1h6v1h-6zM24 2h2v1h-2zM28 2h2v1h-2zM24 3h2v1h-2zM28 3h2v1h-2zM24 4h2v1h-2zM28 4h2v1h-2zM24 5h2v1h-2zM28 5h2v1h-2zM24 6h2v1h-2zM28 6h2v1h-2zM24 7h2v1h-2zM28 7h2v1h-2zM24 8h6v1h-6zM24 9h6v1h-6zM32 0h6v1h-6zM32 1h6v1h-6zM32 2h2v1h-2zM36 2h2v1h-2zM32 3h2v1h-2zM36 3h2v1h-2zM32 4h6v1h-6zM32 5h6v1h-6zM32 6h2v1h-2zM36 6h2v1h-2zM32 7h2v1h-2zM36 7h2v1h-2zM32 8h2v1h-2zM36 8h2v1h-2zM32 9h2v1h-2zM36 9h2v1h-2zM40 0h5v1h-5zM40 1h6v1h-6zM40 2h2v1h-2zM44 2h2v1h-2zM40 3h2v1h-2zM44 3h2v1h-2zM40 4h2v1h-2zM44 4h2v1h-2zM40 5h2v1h-2zM44 5h2v1h-2zM40 6h2v1h-2zM44 6h2v1h-2zM40 7h2v1h-2zM44 7h2v1h-2zM40 8h6v1h-6zM40 9h5v1h-5z"/></svg></button>';
  d.querySelector('button').addEventListener('click', () => location.reload());
  return d;
}
