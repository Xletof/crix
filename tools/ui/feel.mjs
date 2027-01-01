// Look at the red Super key and the stick's light without the game.   usage: node tools/ui/feel.mjs OUT.png [scale]
import { paint } from '../../src/feel/paint.js';
import { png } from './png.mjs';
const t = performance.now(), s = paint(), ms = performance.now() - t; png(process.argv[2], { w: s.w, h: Math.min(s.h, s.used + 1), d: s.d }, +(process.argv[3] || 3), [58, 66, 88]);
console.log(`${s.w}x${s.h}, ${s.used} rows used, ${Object.keys(s.frames).length} pictures, ${ms.toFixed(0)} ms`);
