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
  d.style.cssText = 'position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;box-sizing:border-box;background:#05070d;color:#90d8ff;text-align:center;font-family:Rajdhani,sans-serif;touch-action:none';
  d.innerHTML = '<h1 style="margin:0;font:700 26px Orbitron,sans-serif;letter-spacing:3px">GRAPHICS LOST</h1><p style="margin:0;font-size:18px;color:#c8d4e4">Restoring the picture…</p>'
    + '<button type="button" style="display:none;font:700 18px Orbitron,sans-serif;letter-spacing:2px;color:#90d8ff;background:#0c101d;border:2px solid #00a0ff;border-radius:8px;padding:14px 30px">RELOAD</button>';
  d.querySelector('button').addEventListener('click', () => location.reload());
  return d;
}
