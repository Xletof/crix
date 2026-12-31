// Look at the interface's sheet without the game.   usage: node tools/ui/sheet.mjs OUT.png [scale]
import { build } from '../../src/ui/sheet.js';
import { png } from './png.mjs';
const t = performance.now(), s = build(), ms = performance.now() - t; png(process.argv[2], { w: s.w, h: Math.min(s.h, s.used + 1), d: s.d }, +(process.argv[3] || 3), [58, 66, 88]);
console.log(`${s.w}x${s.h}, ${s.used} rows used, ${Object.keys(s.frames).length} pictures, ${ms.toFixed(0)} ms`);
