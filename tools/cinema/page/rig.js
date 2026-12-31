// THE CAMERA CREW, inside the page. Drives any build of the game one tick at a time and films it with a camera of its own.
//
// The game's camera is never touched: it goes on following the player, unseen, because the fight reads it (auto-aim, spawn rings,
// off-screen arrows). The film camera is a second Phaser camera that exists only while a frame is drawn. Two views:
//   cine   the Game scene alone through the film camera, at the output's own resolution. No interface.
//   game   exactly what the phone shows, interface and all, drawn at a higher resolution (the same picture, more pixels).
import * as cam from './camera.js';
import { makeActors } from './actors.js';

const DT = 1000 / 60, C = window.__clock;
const wait = (ms) => new Promise((r) => C.real.st(r, ms));
export const S = { gs: null, view: null, tick: 0, log: [] };

const mod = async (re) => { const u = performance.getEntriesByType('resource').map((r) => r.name).find((n) => re.test(n)); return u ? import(/* @vite-ignore */ u) : null; };

/** Boot to a running Game scene. `start` is what the build's Title would hand to it. */
export async function boot({ seed = 4242, start = { mode: 'endless' }, settle = 60, room = null } = {}) {
  for (let i = 0; i < 600 && !window.game?.scene?.getScene('Title')?.sys?.isActive(); i++) await wait(100);
  const g = window.game; if (!g) throw new Error('no game on the page');
  if (document.fonts) await document.fonts.ready;
  // the living arenas are painted on a worker: wait for all four, so their life starts on the same tick in every take
  for (let i = 0; i < 900 && window.__crixWorld && Object.keys(window.__crixWorld.stats.baked).length < 4; i++) await wait(50);
  g.loop.sleep(); g.loop.delta = 15; g.sound && (g.sound.pauseOnBlur = false);
  C.roll();                                                                  // from here on every clock the game reads is ours (tweens keep the hour their scene began)
  C.seed(seed); S.now = 1e5;
  S.step = (draw = false) => { S.now += DT; C.advance(C.on ? DT : 0); if (draw) g.step(S.now, DT); else g.headlessStep(S.now, DT); S.tick++; };
  g.scene.getScene('Title').scene.start('Game', { ...start, seed });
  for (const k of ['Intro']) if (g.scene.getScene(k)?.sys.isActive()) g.scene.stop(k);
  for (let i = 0; i < 240; i++) { S.step(true); S.gs = g.scene.getScene('Game'); if (S.gs?.sys.isActive() && S.gs.player) break; if (i % 20 === 0) await wait(20); }
  const gs = S.gs; if (!gs?.player) throw new Error('the Game scene did not start');
  S.dbg = await mod(/systems\/debug\.js/); S.fx = await mod(/systems\/FX\.js/);
  for (let i = 0; i < settle; i++) S.step();
  S.api = makeActors(S); if (room) { await S.api.room(room); for (let i = 0; i < 10; i++) S.step(); }
  return { scenes: g.scene.scenes.filter((s) => s.sys.isActive()).map((s) => s.sys.settings.key), renderer: g.renderer.type, room: gs.roomSpec?.id, player: [gs.player.x, gs.player.y] };
}

// ── what the picture is drawn on ────────────────────────────────────────────────────────────────────────────────────────────
/** kind 'cine': w x h output pixels, `ss` samples per side per pixel. kind 'game': the phone's 720 x 1280 at `w / 720` pixels a pixel. */
export function setView({ kind = 'cine', w = 1080, h = 1920, ss = 1, k = 1, clean = true, keep = null, shake = 0 } = {}) {
  const g = window.game, r = g.renderer, gl = r.gl, gs = S.gs, cv = g.canvas;
  if (kind === 'game') {
    const vw = g.scale.gameSize.width, vh = g.scale.gameSize.height, k = w / vw; if (Math.abs(vh * k - h) > 1) throw new Error('the game view is 9:16');
    cv.width = w; cv.height = h; r.drawingBufferHeight = vh;
    // the same draw calls into more pixels: every size Phaser sends to the screen (never to a texture) is multiplied. The last sizes
    // asked for are kept, because old builds set them while a texture is bound and expect them to hold for the screen after it.
    const V = gl.viewport.bind(gl), X = gl.scissor.bind(gl), B = gl.bindFramebuffer.bind(gl), m = (v) => Math.round(v * k); let port = [0, 0, vw, vh], box = [0, 0, vw, vh], screen = true;
    const lay = () => { const [x, y, a, b] = port, [q, t, c, d] = box; if (screen) { V(m(x), m(y), m(a), m(b)); X(m(q), m(t), m(q + c) - m(q), m(t + d) - m(t)); } else { V(x, y, a, b); X(q, t, c, d); } };
    gl.viewport = (...a) => { port = a; lay(); }; gl.scissor = (...a) => { box = a; lay(); }; gl.bindFramebuffer = (t, f) => { B(t, f); if (screen !== (f === null)) { screen = f === null; lay(); } };
    Object.defineProperty(gl, 'drawingBufferHeight', { configurable: true, get: () => (screen ? vh : cv.height) });
    B(gl.FRAMEBUFFER, null); lay();
  } else {
    const W = w * ss, H = h * ss; cv.width = W; cv.height = H; r.drawingBufferHeight = H; r.resize(W, H);
    const film = S.film = gs.cameras.add(0, 0, W, H, false, 'film'); film.visible = false; film.inputEnabled = false; film.setRoundPixels(false);
    film.setBackgroundColor(gs.cameras.main.backgroundColor?.color ?? 0x0a0c14);
    // Far pictures move slower than the floor. How far they have moved is counted from the game camera's own size, so the film
    // camera counts from that size too: over the same spot, the planet stands where the player sees it.
    const mw = gs.cameras.main.width, mh = gs.cameras.main.height;
    film.preRender = function () {
      const z = this.zoomX, cx = this.scrollX + mw / 2, cy = this.scrollY + mh / 2; this.renderList.length = 0; this.midPoint.set(cx, cy); this.worldView.setTo(cx - W / 2 / z, cy - H / 2 / z, W / z, H / z);
      this.matrix.applyITRS(W / 2, H / 2, 0, z, z); this.matrix.translate(-mw / 2, -mh / 2);
    };
    const shots = { off: [] };
    const glassy = (o) => (o.scrollFactorX === 0 && o.scrollFactorY === 0);
    g.events.on('poststep', () => {
      shots.off = []; for (const s of g.scene.scenes) if (s !== gs && s.sys.isVisible?.()) { s.sys.setVisible(false); shots.off.push(s); }
      shots.main = gs.cameras.cameras.map((c) => [c, c.visible]); for (const c of gs.cameras.cameras) c.visible = c === film;
      // what is fixed to the phone's glass is interface, not the world; and, for a clean picture, so are numbers and bars
      for (const o of gs.children.list) { if (o.__cineSeen && !o.__cineAsk) continue; o.__cineSeen = true; const hide = keep?.(o) ? false : glassy(o) || (clean && S.api.isLabel(o)); if (hide) film.ignore(o); else if (o.__cineAsk) o.cameraFilter &= ~film.id; o.__cineAsk = false; }
      // bars are also taken off for the length of the frame: a layer of the game may be about to copy them onto its own grid
      if (clean) for (const o of S.api.barList()) if (o.visible) { o.setVisible(false); shots.off.push({ sys: o }); }
      const p = S.pose, z = p.px / 4 * ss * k; film.setZoom(z); const snap = (v) => Math.round(v * z) / z; let sx = 0, sy = 0;
      if (shake) { const e = gs.cameras.main.shakeEffect; if (e?.isRunning) { sx = e._offsetX * shake; sy = e._offsetY * shake; } }
      film.scrollX = snap(p.x + sx) - mw / 2; film.scrollY = snap(p.y + sy) - mh / 2;
    });
    g.events.on('postrender', (rr) => { for (const s of shots.off) s.sys.setVisible(true); for (const [c, v] of shots.main || []) c.visible = v; film.visible = false; if (rr) gs.cameras.main.preRender(); });
  }
  S.view = { kind, w, h, ss, k, W: cv.width, H: cv.height }; S.bufs = [];
}
// A frame leaves through one of three packers; pixel buffers go round between them and the page.
const packers = [], jobs = new Map();
const packer = (i) => (packers[i] ||= (() => { const w = new Worker('/__cinema/page/lab.js'); w.onmessage = ({ data }) => { S.bufs.push(data.buf); const j = jobs.get(data.url); jobs.delete(data.url); data.ok ? j[0]() : j[1](new Error(data.err || 'frame refused')); }; w.onerror = (e) => { for (const j of jobs.values()) j[1](new Error(e.message || 'packer')); }; return w; })());
function send(url, n) {
  const gl = window.game.renderer.gl, { W, H } = S.view, buf = S.bufs.pop() || new ArrayBuffer(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(buf));
  return new Promise((ok, bad) => { jobs.set(url, [ok, bad]); packer(n % 3).postMessage({ url, buf }, [buf]); });
}

/** Film one take. `take` comes from a shot (shots/*.js); frames and sound go to the server that served this page. */
export async function roll({ shot, take, view, id, stills = null, sound = true, from = 0, to = null }) {
  const m = await import(`/__cinema/shots/${shot}.js`), T = m.takes[take]; if (!T) throw new Error(`no take ${take} in ${shot}`);
  const gs = S.gs, api = S.api, post = (path, body) => fetch(`/__cinema/${path}`, { method: 'POST', body, headers: { 'content-type': 'application/octet-stream' } }).then((r) => { if (!r.ok) throw new Error(`sink ${r.status}`); });
  const dur = Math.min(T.ticks, to || T.ticks), ctx = { ...api, S, gs, P: gs.player, cam, k: 0, dur, mem: {}, view };
  if (T.warm) await T.warm(ctx);
  let audio = null; if (sound && !stills) { audio = C.sound(dur / 60 + 0.05); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F15', code: 'F15', keyCode: 126 })); S.fx?.setMusicVolume?.(0); S.fx?.setSFXVolume?.(S.fx.getSFXVolume?.() ?? 0.6); }
  C.seed(T.seed ?? 9001); await T.set?.(ctx);
  if (T.through) C.seed((T.seed ?? 9001) ^ 0x5bd1e995);                      // one line of chance from the first second of the run to the last frame
  for (let i = 0; i < (T.pre || 0); i++) { ctx.k = i - T.pre; T.lead?.(ctx, ctx.k); S.step(); }
  if (!T.through) C.seed((T.seed ?? 9001) ^ 0x5bd1e995); const V = { ...view, ...(T.view || {}) }; setView(V);
  const pick = T.cam?.[V.h > V.w ? 'tall' : 'wide'] || T.cam || (() => cam.still(800, 700, 6)), path = pick(ctx);
  const hash = []; let flying = [], n = 0;
  const one = async (k) => {
    ctx.k = k; T.beat?.(ctx, k); api.tick(k); const want = !stills || stills.includes(k);
    if (V.kind === 'cine') { S.pose = path(k, ctx); if (!(S.pose.px > 0)) throw new Error('the camera has no pose'); }
    S.step(want); if (want && k >= from) { flying.push(send(`/__cinema/frame?id=${id}&n=${n}&k=${k}`, n++)); if (flying.length > 3) await flying.shift(); }
    if (k % 30 === 0) hash.push([k, Math.round(gs.player.x), Math.round(gs.player.y), gs.enemies?.getChildren?.().length ?? 0, C.draws]);
  };
  const t0 = C.real.perf();
  if (audio) {
    const { ctx: o, own } = audio; let k = 0, fail = null;
    await new Promise((done, bad) => {
      const next = () => { if (k >= dur) return; own.suspend(k / 60).then(async () => { try { await one(k); k++; next(); } catch (e) { fail = e; k = dur; } await own.resume(); }); };
      next(); own.resume; o.startRendering().then((b) => { S.pcm = b; fail ? bad(fail) : done(); }, bad);
    });
    const L = S.pcm.getChannelData(0), R = S.pcm.getChannelData(1), out = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { out[2 * i] = L[i]; out[2 * i + 1] = R[i]; }
    await Promise.all(flying); await post(`pcm?id=${id}&rate=${audio.rate}`, new Uint8Array(out.buffer));
  } else { for (let k = 0; k < dur; k++) await one(k); await Promise.all(flying); }
  return { frames: n, ms: Math.round(C.real.perf() - t0), hash, notes: ctx.mem.notes || null, moments: ctx.mem.moments || null };
}
