// The worker half of `?eng=floor` (systems/floorAhead.js). It runs the game's OWN floor painters, unchanged, on an
// OffscreenCanvas: `paintBackdrop`, and the Hangar's Visual Identity pass over it. Nothing here decides what a floor
// looks like.
import { paintBackdrop } from './pixelArt.js';
import { paintPilotHangarBackdrop } from './vpHangar.js';

// the painters build scratch layers with document.createElement('canvas')
self.document = { createElement: () => new OffscreenCanvas(1, 1) };

// sprite images the Hangar's cast shadows read, sent once per texture
const images = new Map();
const nativeRandom = Math.random;

self.onmessage = (e) => {
  const { id, spec, opts, variant, sprites, gone, draws } = e.data;
  for (const [k, bmp] of sprites) images.set(k, bmp);
  for (const k of gone) images.delete(k);
  let canvas = null, n = 0;
  const scene = { textures: {
    exists: (k) => images.has(k) || k === 'floor' && !!canvas,
    get: (k) => (k === 'floor' ? floor : { getSourceImage: () => images.get(k) }),
    createCanvas: (k, w, h) => { canvas = new OffscreenCanvas(w, h); return floor; },
  } };
  let ctx = null;
  const floor = { getContext: () => (ctx ||= canvas.getContext('2d', { willReadFrequently: true })), refresh() {} };
  // `draws` (tests only): the values to draw, so a floor can be compared with the main thread's byte for byte
  Math.random = () => { const v = draws ? draws[n] : nativeRandom(); n++; return v; };
  try {
    const { w, h } = spec.bounds;
    if (variant) paintPilotHangarBackdrop(scene, 'floor', w, h, opts, spec, variant); else paintBackdrop(scene, 'floor', w, h, opts);
    const px = ctx.getImageData(0, 0, w, h).data;
    let opaque = true; for (let i = 3; i < px.length; i += 4) if (px[i] !== 255) { opaque = false; break; }
    canvas.width = canvas.height = 1;
    self.postMessage({ id, ok: opaque, why: opaque ? null : 'not opaque', w, h, draws: n, px: px.buffer }, [px.buffer]);
  } catch (err) { self.postMessage({ id, ok: false, why: String(err) }); } finally { Math.random = nativeRandom; }
};
