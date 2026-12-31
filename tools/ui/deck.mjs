// Look at a menu's deck without the game.   usage: node tools/ui/deck.mjs title|log|end OUT.png [scale]
import { paintDeck } from '../../src/ui/deck.js';
import { png } from './png.mjs';
const t = performance.now(), p = paintDeck(process.argv[2]), ms = performance.now() - t; png(process.argv[3], p, +(process.argv[4] || 4)); console.log(`${process.argv[2]} ${p.w}x${p.h} ${ms.toFixed(0)} ms`);
