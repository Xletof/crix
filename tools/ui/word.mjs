// A line in the game's alphabet as one SVG path, for the two places that speak before or without the game: index.html and the lost-picture card.
//   node tools/ui/word.mjs "ONE MOMENT."
import { GLYPHS, ROWS } from '../../src/ui/glyphs.js';
export function svg(text, color = '#eef3fa', cell = 3) {
  let d = '', X = 0; for (const ch of text.toUpperCase()) { const [w, ...r] = GLYPHS[ch] || GLYPHS[' ']; for (let y = 0; y < ROWS; y++) for (let x = 0; x < w; x++) { if (!((r[y] >> (w - 1 - x)) & 1)) continue; let n = 1; while (x + n < w && (r[y] >> (w - 1 - x - n)) & 1) n++; d += `M${X + x} ${y}h${n}v1h-${n}z`; x += n; } X += w + 2; }
  return `<svg width="${(X - 2) * cell}" height="${ROWS * cell}" viewBox="0 0 ${X - 2} ${ROWS}" shape-rendering="crispEdges" aria-hidden="true"><path fill="${color}" d="${d}"/></svg>`;
}
if (process.argv[1]?.endsWith('word.mjs')) console.log(svg(...process.argv.slice(2)));
