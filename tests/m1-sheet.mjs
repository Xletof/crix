// M1 CONTACT SHEET — draws M1's painted frames (pure pixel data, no browser) to one PNG for review.
//   node tests/m1-sheet.mjs --out=/abs/file.png [--only=dash,hurt] [--zoom=6] [--cols=5]
//   node tests/m1-sheet.mjs --out=/abs/file.png --blast=S|M|L [--seed=1] [--zoom=6] [--cols=6]
import { spawnSync } from 'node:child_process';
import { M1_HERO_FRAMES, HERO_GROUPS, heroGroup, heroCell } from '../src/systems/m1HeroPaint.js';
import { BLAST, blastFrame } from '../src/systems/m1FxPaint.js';

const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const zoom = +opt('zoom', 6), cols = +opt('cols', 5), only = opt('only', ''), blast = opt('blast', '');
const frames = blast
  ? Array.from({ length: BLAST.frames }, (_, f) => blastFrame(blast, f, +opt('seed', 1)))
  : (only ? only.split(',').flatMap((o) => [...M1_HERO_FRAMES, ...HERO_GROUPS.flatMap(heroGroup)].filter((f) => f.name.startsWith(o))) : M1_HERO_FRAMES).map((f) => heroCell(f));
const W = frames[0].w + 1, H = frames[0].h + 1, rows = Math.ceil(frames.length / cols), w = W * cols * zoom, h = H * rows * zoom;
const buf = Buffer.alloc(w * h * 3);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const cx = Math.floor(x / zoom), cy = Math.floor(y / zoom), f = frames[Math.floor(cy / H) * cols + Math.floor(cx / W)], X = cx % W, Y = cy % H;
  const c = X === W - 1 || Y === H - 1 ? '#000000' : f?.c[Y * (W - 1) + X] || '#33373d';
  buf.set([1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), (y * w + x) * 3);
}
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w}x${h}`, '-i', '-', opt('out', 'm1-sheet.png')], { input: buf });
if (r.status) { console.error(String(r.stderr)); process.exit(1); }
console.log(`${frames.length} frames, ${w}x${h}`);
