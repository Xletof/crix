// TEXTURES AT THEIR TRUE RESOLUTION — token `tex` (on by default since 2026-12-29; `?eng=off` turns it off).
//
// WHAT WAS FOUND (docs/evidence/perf-tex/README.md). Every sprite in this game is painted in code at 4 canvas pixels per
// logical pixel, one `fillRect` per logical pixel (about 200,000 canvas calls on the way to the Title). 50.8 of the 58.2 MB
// of texture at the Title is therefore made of 4×4 blocks of one colour: 16 identical texels where one would do. On top
// of that Phaser uploads each canvas twice (once blank, when the texture is created, and once painted), reads the blank
// canvas back into an ImageData it keeps for the life of the texture, and allocates a full-size texture for every
// DynamicTexture that it throws away in the same constructor. The renderer samples with NEAREST (`pixelArt: true`), so a
// texture k times smaller on the same quad reads the same colours.
//
// WHAT THIS DOES, without touching a painter:
//   1. `textures.createCanvas` returns a LogicalTexture. Its 2D context is a recorder: opaque fillRect / clearRect calls on
//      whole pixels are kept as numbers. At `refresh()` they are rasterised into a Uint32Array at the largest block size g
//      that divides EVERY recorded edge and the canvas size (g is computed, never assumed), and that small image is
//      uploaded. Frame sizes, UVs, hitboxes and display sizes are untouched: the texture still reports its full size.
//   2. ANYTHING ELSE a painter asks of the context (a gradient, a path, an alpha colour, a fractional edge, a transform,
//      a read-back) DEMOTES the texture: what was recorded is written to a real, full-size canvas and every later call
//      goes to it, exactly as shipped. Losslessness is by construction, not by a list of known painters.
//   3. Code that reads a sheet as an image (`getSourceImage()`, the Canvas renderer) gets a full-size canvas, built on the
//      first request.
//   4. UPLOADS COALESCE. A canvas (or blank) texture is uploaded when a draw or a framebuffer first needs it, or at the
//      latest before the frame renders; several redraws in one update cost one upload, of the final pixels.
//
// Never draws Math.random, never emits or listens to a gameplay event. Declines, leaving Phaser untouched, on another
// Phaser version, on a big-endian machine or with antialiased sampling. Equivalence: tests/lab (`verify-candidate`, state
// and pixels; the GL stream differs by design) and tests/lab/tex-check.mjs (every texture's image, byte for byte).
import Phaser from 'phaser';

export const texStats = {
  installed: false, declineReasons: {}, logical: 0, demoted: 0, demotedBy: {}, ops: 0, snapshots: 0,
  fullTexels: 0, uploadedTexels: 0, deferred: 0, uploads: 0, dropped: 0,
};
// `keep` (systems/gpuRecovery.js) listens here: a texture with a real canvas was painted; its pixels are already at hand.
export const texHooks = { painted: null, given: null };
let installed = false;

const gcd = (a, b) => { while (b) { const t = a % b; a = b; b = t; } return a; };
const UNSUPPORTED = -1;
// '#rgb' / '#rrggbb' -> 0xAABBGGRR (an opaque pixel as a little-endian ImageData word). Anything else is not recorded.
const colours = new Map();
function parseColour(v) {
  let c = UNSUPPORTED;
  if (typeof v === 'string') {
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
    if (m) { const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1]; const n = parseInt(h, 16); c = (0xff000000 | ((n & 0xff) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; }
  }
  colours.set(v, c);
  return c;
}

// The painted image of a texture as numbers. `ops` until the first refresh (x, y, w, h, colour per call), `px` (one word
// per g×g block) after it.
class Raster {
  constructor(w, h) { this.w = w; this.h = h; this.g = gcd(w, h); this.ops = new Uint32Array(1280); this.n = 0; this.px = null; this.g0 = 0; }
  // x, y, w, h already clipped to the canvas, all integers
  add(x, y, w, h, c) {
    let g = this.g;
    if (g > 1 && (x % g || y % g || w % g || h % g)) g = this.g = gcd(gcd(gcd(gcd(g, x), y), w), h);
    let n = this.n;
    if (n + 5 > this.ops.length) { const o = new Uint32Array(this.ops.length * 2); o.set(this.ops); this.ops = o; }
    const o = this.ops; o[n++] = x; o[n++] = y; o[n++] = w; o[n++] = h; o[n++] = c; this.n = n;
  }
  // apply everything recorded; keeps an already rasterised image (a texture painted again after a refresh)
  settle() {
    const g = this.g, W = this.w / g, H = this.h / g, o = this.ops, n = this.n;
    let px = this.px;
    if (!px) px = new Uint32Array(W * H);
    else if (this.g0 !== g) px = expand(px, this.w / this.g0, this.g0 / g);
    if (!n && px === this.px) return px;
    for (let i = 0; i < n; i += 5) {
      const x = o[i] / g, y = o[i + 1] / g, w = o[i + 2] / g, h = o[i + 3] / g, c = o[i + 4];
      if (w === 1 && h === 1) { px[y * W + x] = c; continue; }
      for (let r = y * W + x, e = r + h * W; r < e; r += W) px.fill(c, r, r + w);
    }
    texStats.ops += n / 5;
    this.px = px; this.g0 = g; this.n = 0; if (o.length > 1280) this.ops = new Uint32Array(80);
    return px;
  }
  full() { const px = this.settle(); return this.g === 1 ? px : expand(px, this.w / this.g, this.g); }
}
function expand(px, w, k) {
  const h = px.length / w, W = w * k, out = new Uint32Array(W * h * k);
  for (let y = 0; y < h; y++) {
    const r0 = y * k * W;
    for (let x = 0, p = y * w, q = r0; x < w; x++, p++) { const c = px[p]; for (let i = 0; i < k; i++) out[q++] = c; }
    for (let i = 1; i < k; i++) out.copyWithin(r0 + i * W, r0, r0 + W);
  }
  return out;
}

export function installTexRaster(game) {
  if (installed) return true;
  const no = (k, v = 1) => { texStats.declineReasons[k] = v; return false; };
  if (Phaser.VERSION !== '3.90.0') return no('phaser-version', Phaser.VERSION);
  if (new Uint8Array(new Uint32Array([1]).buffer)[0] !== 1) return no('big-endian');
  if (typeof CanvasRenderingContext2D === 'undefined') return no('no-2d-context');
  const T = Phaser.Textures, renderer = game?.renderer, textures = game?.textures;
  if (!renderer || !textures || !T?.CanvasTexture || !T.TextureSource || !T.Texture) return no('phaser-shape');
  if (game.config.antialias) return no('antialias');
  const gl = renderer.type === Phaser.WEBGL ? renderer.gl : null;
  const Wrapper = gl ? Phaser.Renderer.WebGL.Wrappers?.WebGLTextureWrapper : null;
  if (gl && (typeof Wrapper?.prototype?._processTexture !== 'function' || typeof renderer.setTextureFilter !== 'function')) return no('phaser-shape');
  const CanvasPool = Phaser.Display.Canvas.CanvasPool;
  if (textures.createCanvas !== T.TextureManager.prototype.createCanvas) return no('already-wrapped');

  if (gl) coalesceUploads(game, renderer, gl, Wrapper);

  // ── the recording context ──
  const proto = CanvasRenderingContext2D.prototype;
  function LogicalContext(tex) { this._t = tex; this._style = '#000000'; this._c = 0xff000000; this._smooth = true; }
  // every method and property of a real context, forwarded to the demoted canvas
  for (const k of Object.getOwnPropertyNames(proto)) {
    const d = Object.getOwnPropertyDescriptor(proto, k);
    if (k === 'constructor') continue;
    if (typeof d.value === 'function') LogicalContext.prototype[k] = function (...a) { return this._t._demote(k)[k](...a); };
    else if (d.get) Object.defineProperty(LogicalContext.prototype, k, { configurable: true, get() { return this._t._demote(k)[k]; }, set(v) { this._t._demote(k)[k] = v; } });
  }
  const P = LogicalContext.prototype;
  Object.defineProperty(P, 'fillStyle', {
    get() { return this._t._ctx ? this._t._ctx.fillStyle : this._t._demote('get fillStyle').fillStyle; },
    set(v) {
      if (this._t._ctx) { this._t._ctx.fillStyle = v; return; }
      if (v === this._style) return;
      let c = colours.get(v); if (c === undefined) c = parseColour(v);
      if (c === UNSUPPORTED) { this._t._demote('fillStyle').fillStyle = v; return; }
      this._style = v; this._c = c;
    },
  });
  Object.defineProperty(P, 'imageSmoothingEnabled', {
    get() { return this._t._ctx ? this._t._ctx.imageSmoothingEnabled : this._smooth; },
    set(v) { if (this._t._ctx) this._t._ctx.imageSmoothingEnabled = v; else this._smooth = !!v; },
  });
  // setting the default again changes nothing; any other value is not recordable
  for (const [k, def] of [['globalAlpha', 1], ['globalCompositeOperation', 'source-over']]) Object.defineProperty(P, k, {
    get() { return this._t._ctx ? this._t._ctx[k] : def; },
    set(v) { if (this._t._ctx) this._t._ctx[k] = v; else if (v !== def) this._t._demote(k)[k] = v; },
  });
  const record = (name, colour) => function (x, y, w, h) {
    const t = this._t;
    if (t._ctx) { t._ctx[name](x, y, w, h); return; }
    if ((x | 0) !== x || (y | 0) !== y || (w | 0) !== w || (h | 0) !== h || w < 0 || h < 0 || t._snap) { t._demote(t._snap ? `${name} after a read` : `${name} geometry`)[name](x, y, w, h); return; }
    let x1 = x + w, y1 = y + h;
    if (x < 0) x = 0; if (y < 0) y = 0; if (x1 > t.width) x1 = t.width; if (y1 > t.height) y1 = t.height;
    if (x >= x1 || y >= y1) return;
    t._raster.add(x, y, x1 - x, y1 - y, colour ? 0 : this._c);
  };
  P.fillRect = record('fillRect', false);
  P.clearRect = record('clearRect', true);

  // ── the texture source: full size to every reader, small on the GPU ──
  function LogicalSource(texture, w, h) {
    this.renderer = renderer; this.texture = texture; this.source = null; this.compressionAlgorithm = null; this.resolution = 1;
    this.width = w; this.height = h; this.scaleMode = 1; this.isCanvas = true; this.isVideo = false; this.isRenderTexture = false;
    this.isGLTexture = false; this.isPowerOf2 = Phaser.Math.Pow2.IsSize(w, h); this.flipY = false; this._gl = null;
  }
  LogicalSource.prototype = Object.create(T.TextureSource.prototype);
  LogicalSource.prototype.constructor = LogicalSource;
  Object.defineProperty(LogicalSource.prototype, 'image', { get() { return this.texture ? this.texture._image() : null; }, set() {} });
  // a texture drawn before its first refresh is blank, as shipped
  Object.defineProperty(LogicalSource.prototype, 'glTexture', { get() { if (gl && !this._gl && this.texture) this._gl = blank(this); return this._gl; }, set(v) { this._gl = v; } });
  const wrapOf = (s) => (s.isPowerOf2 ? gl.REPEAT : gl.CLAMP_TO_EDGE);   // decided by the FULL size, as canvasToTexture does
  const blank = (s) => renderer.createTexture2D(0, gl.NEAREST, gl.NEAREST, wrapOf(s), wrapOf(s), gl.RGBA, new Uint8Array(4), 1, 1, true, false, false);
  LogicalSource.prototype.setFilter = function (mode) { if (gl) renderer.setTextureFilter(this.glTexture, mode); this.scaleMode = mode; };
  LogicalSource.prototype.setFlipY = function (v = true) { if (v !== this.flipY) { this.flipY = v; this.texture._demote('flipY'); this.update(); } return this; };
  LogicalSource.prototype.update = function () { this.texture._upload(); };
  LogicalSource.prototype.destroy = function () {
    if (this._gl) renderer.deleteTexture(this._gl);
    const cv = this.texture?._canvas || this.texture?._snap; if (cv) CanvasPool.remove(cv);
    this._gl = null; this.renderer = null; this.texture = null;
  };

  // ── the texture ──
  function LogicalTexture(manager, key, w, h) {
    this._raster = new Raster(w, h); this._canvas = null; this._ctx = null; this._snap = null; this._facade = null;
    this.width = w; this.height = h;
    T.Texture.call(this, manager, key, [], w, h);
    this.source.push(new LogicalSource(this, w, h));
    this.add('__BASE', 0, 0, 0, w, h);
    this._source = this.frames.__BASE.source;
    this._facade = new LogicalContext(this);
    texStats.logical++;
  }
  const L = LogicalTexture.prototype = Object.create(T.CanvasTexture.prototype);
  L.constructor = LogicalTexture;
  L._crixLogical = true;
  const newCanvas = (t) => CanvasPool.create(t, t.width, t.height, Phaser.CANVAS, true);
  const paint = (t, ctx) => { const px = t._raster.full(); ctx.putImageData(new ImageData(new Uint8ClampedArray(px.buffer), t.width, t.height), 0, 0); };
  L._demote = function (why) {
    if (this._ctx) return this._ctx;
    texStats.demoted++; texStats.demotedBy[why] = (texStats.demotedBy[why] || 0) + 1;
    const blankSoFar = !this._raster.n && !this._raster.px;
    const cv = this._canvas = this._snap || newCanvas(this);
    const ctx = this._ctx = cv.getContext('2d', { willReadFrequently: true });
    if (!this._snap && !blankSoFar) paint(this, ctx);
    ctx.imageSmoothingEnabled = this._facade._smooth; ctx.fillStyle = this._facade._style;
    this._snap = null; this._raster = null;
    texHooks.painted?.(this);
    return ctx;
  };
  // the full-size image, for readers (getSourceImage, the Canvas renderer). A later write demotes onto this same canvas,
  // so a caller that kept it sees what it would have seen.
  L._image = function () {
    if (this._canvas) return this._canvas;
    if (!this._snap) { texStats.snapshots++; this._snap = newCanvas(this); paint(this, this._snap.getContext('2d', { willReadFrequently: true })); }
    return this._snap;
  };
  L._upload = function () {
    const s = this._source;
    if (this._ctx) texHooks.painted?.(this);
    if (!gl) { if (this._snap && this._raster.n) this._demote('refresh after a read'); return; }
    if (this._ctx) { s._gl = renderer.canvasToTexture(this._canvas, s._gl, false, s.flipY); return; }
    const px = this._raster.settle(), g = this._raster.g, w = this.width / g, h = this.height / g, u8 = new Uint8Array(px.buffer);
    texStats.fullTexels += this.width * this.height; texStats.uploadedTexels += w * h;
    if (!s._gl) s._gl = renderer.createTexture2D(0, gl.NEAREST, gl.NEAREST, wrapOf(s), wrapOf(s), gl.RGBA, u8, w, h, true, false, false);
    else s._gl.update(u8, w, h, false, wrapOf(s), wrapOf(s), s._gl.minFilter, s._gl.magFilter, gl.RGBA);
  };
  // `keep`: the browser blanked this texture's canvas. Paint it again from the numbers, or from the copy it was given.
  L._restore = function (copy) {
    if (this._ctx) {
      if (!copy) return null;
      this._ctx.imageSmoothingEnabled = this._facade._smooth; this._ctx.putImageData(copy, 0, 0);
      if (gl) this._source._gl = renderer.canvasToTexture(this._canvas, this._source._gl, false, this._source.flipY);
      return 'copies';
    }
    if (this._snap) paint(this, this._snap.getContext('2d'));
    return 'numbers';
  };
  L.refresh = function () { this._upload(); return this; };
  L.getContext = function () { return this._ctx || this._facade; };
  L.getCanvas = function () { this._demote('getCanvas'); return this._canvas; };
  // the remaining CanvasTexture API (draw, setPixel, setSize …) is inherited and works on these: the real canvas
  for (const [k, get] of [['canvas', (t) => (t._demote('canvas'), t._canvas)], ['context', (t) => t._demote('context')],
    ['imageData', (t) => t._demote('imageData').getImageData(0, 0, t.width, t.height)], ['data', (t) => t.imageData.data],
    ['buffer', (t) => t.imageData.data.buffer], ['pixels', (t) => new Uint32Array(t.imageData.data.buffer)]]) {
    Object.defineProperty(L, k, { configurable: true, get() { return get(this); }, set(v) { Object.defineProperty(this, k, { value: v, writable: true, configurable: true }); } });
  }
  L.destroy = function () { T.Texture.prototype.destroy.call(this); this._source = null; this._canvas = null; this._ctx = null; this._snap = null; this._raster = null; };

  textures.createCanvas = function (key, width = 256, height = 256) {
    if (!(width > 0 && height > 0 && (width | 0) === width && (height | 0) === height)) return T.TextureManager.prototype.createCanvas.call(this, key, width, height);
    if (!this.checkKey(key)) return null;
    const t = new LogicalTexture(this, key, width, height);
    this.list[key] = t;
    this.emit(T.Events.ADD, key, t); this.emit(T.Events.ADD_KEY + key, t);
    return t;
  };
  installed = texStats.installed = true;
  return true;
}

// ── UPLOADS, ONCE PER FRAME, ONLY IF USED ────────────────────────────────────────────────────────────────────────
// Phaser uploads a canvas every time anything redraws it: a banner's setText + setColor + setAlign is three uploads of a
// texture no frame ever showed, and a texture is uploaded blank when it is created. Here `_processTexture` (the one place a
// texture's pixels reach the GPU) marks canvas and blank textures pending. A pending texture is uploaded when something
// reads its GL handle (a draw flushing its batch, a framebuffer attaching it), and whatever is left goes up on PRE_RENDER,
// before the frame draws. Destroyed first: never uploaded.
function coalesceUploads(game, renderer, gl, Wrapper) {
  const W = Wrapper.prototype, process = W._processTexture, destroy = W.destroy;
  const pending = new Set();
  const flushOne = (w) => {
    pending.delete(w); w._crixPending = false;
    if (!w.gl || gl.isContextLost()) return;       // createResource runs again on restore
    texStats.uploads++; process.call(w);
  };
  W._processTexture = function () {
    const p = this.pixels;
    if (p === null || p === undefined || p instanceof HTMLCanvasElement) { if (!this._crixPending) { this._crixPending = true; pending.add(this); } texStats.deferred++; return; }
    if (this._crixPending) { this._crixPending = false; pending.delete(this); }
    process.call(this);
  };
  Object.defineProperty(W, 'webGLTexture', {
    configurable: true,
    get() {
      if (this._crixPending) { const unit = gl.getParameter(gl.ACTIVE_TEXTURE); flushOne(this); gl.activeTexture(unit); }
      return this._crixTex === undefined ? null : this._crixTex;
    },
    set(v) { this._crixTex = v; },
  });
  // textures made before the install (Phaser's own) hold the handle as an own property, which shadows the accessor
  for (const w of renderer.glTextureWrappers) { const v = w.webGLTexture; delete w.webGLTexture; w._crixTex = v; w._crixPending = false; }
  Object.defineProperty(W, 'spectorMetadata', { configurable: true, get() { return this.__SPECTOR_Metadata; }, set(v) { this.__SPECTOR_Metadata = v; if (this._crixTex && !gl.isContextLost()) this._crixTex.__SPECTOR_Metadata = v; } });
  W.destroy = function () { if (this._crixPending) { this._crixPending = false; pending.delete(this); texStats.dropped++; } destroy.call(this); };
  // a pending texture's filter is applied by its upload; setting it now would force the upload it is waiting to avoid
  const setTextureFilter = renderer.setTextureFilter;
  renderer.setTextureFilter = function (texture, filter) {
    if (texture?._crixPending) { const f = filter === 0 ? gl.LINEAR : gl.NEAREST; texture.minFilter = f; texture.magFilter = f; return this; }
    return setTextureFilter.call(this, texture, filter);
  };
  game.events.on(Phaser.Core.Events.PRE_RENDER, () => { if (pending.size) for (const w of [...pending]) flushOne(w); });
}
