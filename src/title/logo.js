// THE NAME ON THE TITLE SCREEN, in cells of 4 px like everything else the game paints. The art is `logoCells.js`, generated from the
// films' own painter so the two never drift. A glint crosses the plate now and then: a step up the ramp, never a blend.
import { RAMP, NAME, LINE } from './logoCells.js';

const CELL = 4, LINE_CELL = 3, AIR = 18;
const HALO = [[17, 0.10], [11, 0.12], [6, 0.16], [3, 0.20]]; // cells from the letters, strength
const EVERY = 4200, STEP = 33, STRIDE = 7;

const canvas = (scene, key, w, h) => {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  return scene.textures.createCanvas(key, w, h);
};
const cells = (rows) => rows.map((r) => [...r].map((c) => (c === '.' ? -1 : +c)));

/** The name with a glint whose front stands on diagonal `g` (null: none). */
function paint(tex, name, g) {
  const w = name[0].length, h = name.length, im = tex.context.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = name[y][x];
    if (s < 0) continue;
    const u = g === null ? -1 : x + y - g;
    if (s >= 3 && u >= 0 && u < 7) s = Math.min(8, s + 2);
    else if (s >= 3 && u >= 10 && u < 12) s = Math.min(8, s + 1);
    im.data.set([...RAMP[s], 255], (y * w + x) * 4);
  }
  tex.context.putImageData(im, 0, 0);
  tex.refresh();
}

function paintHalo(tex, name) {
  const w = name[0].length, h = name.length, W = w + 2 * AIR, H = h + 2 * AIR, im = tex.context.createImageData(W, H);
  const solid = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (name[y][x] === 0) solid.push([x + AIR, y + AIR]); // the outline is the nearest edge
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let d = 1e9, a = 0;
    for (const [sx, sy] of solid) d = Math.min(d, (x - sx) ** 2 + (y - sy) ** 2);
    for (const [r, k] of HALO) if (d < r * r) a = a + k * (1 - a);
    im.data.set([...RAMP[4], Math.round(a * 255)], (y * W + x) * 4);
  }
  tex.context.putImageData(im, 0, 0);
  tex.refresh();
}

function paintLine(tex, line) {
  const c = tex.context, lit = [];
  line.forEach((r, y) => r.forEach((v, x) => { if (v > 0) lit.push([x + 1, y + 1]); }));
  c.fillStyle = '#08060c';
  for (const [x, y] of lit) c.fillRect(x - 1, y - 1, 3, 3);
  c.fillStyle = '#90d8ff';
  for (const [x, y] of lit) c.fillRect(x, y, 1, 1);
  tex.refresh();
}

/** Centres of the name and of its line, in screen px. */
export function addTitleLogo(scene, cx, nameY, lineY) {
  const name = cells(NAME), line = cells(LINE), w = name[0].length, h = name.length;
  const face = canvas(scene, 'title-logo', w, h), halo = canvas(scene, 'title-logo-halo', w + 2 * AIR, h + 2 * AIR);
  const text = canvas(scene, 'title-logo-line', line[0].length + 2, line.length + 2);
  paint(face, name, null); paintHalo(halo, name); paintLine(text, line);
  // whole pixels, or the cells come out uneven
  const put = (key, y, k) => { const i = scene.add.image(0, 0, key).setOrigin(0).setScale(k); return i.setPosition(Math.round(cx - i.displayWidth / 2), Math.round(y - i.displayHeight / 2)); };
  const glow = put('title-logo-halo', nameY, CELL);
  put('title-logo', nameY, CELL);
  put('title-logo-line', lineY, LINE_CELL);
  scene.tweens.add({ targets: glow, alpha: 0.55, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  const last = Math.ceil((w + h) / STRIDE) + 1;
  scene.time.addEvent({ delay: EVERY, startAt: EVERY - 900, loop: true, callback: () => {
    let k = 0;
    scene.time.addEvent({ delay: STEP, repeat: last, callback: () => { paint(face, name, k < last ? k * STRIDE - 12 : null); k++; } });
  } });
}
