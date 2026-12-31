// LETTERING INSIDE THE GAME. A sign is a picture in the room, one pixel of it per texel of the art: it lies on the deck or stands behind the
// fighters, who walk over it and in front of it. The letters are the lane numbers' own shapes (films/font.json, ten cells high).
let FONT = null, n = 0;
export const font = async () => (FONT ||= await (await fetch('/__cinema/films/font.json')).json());
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + 1274126177; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const width = (s, cell = 1, gap = 2) => [...s].reduce((w, ch) => w + (FONT[ch] || FONT['?'])[0].length * cell + gap * cell, -gap * cell);
/** lines: string or [strings]. x, y: the middle, in room pixels. cell: texels a cell. */
export function sign(c, lines, { x, y, cell = 2, color = '#aebfd6', alpha = 1, wear = 0, bridge = 0, gap = 2, lead = 4, depth = null, shade = null, blend = null, align = 'mid' } = {}) {
  const L = [].concat(lines), W = Math.max(...L.map((s) => width(s, cell, gap))), H = L.length * 10 * cell + (L.length - 1) * lead * cell, d = shade ? cell : 0, cv = document.createElement('canvas'); cv.width = W + d; cv.height = H + d; const g = cv.getContext('2d');
  const put = (ox, oy, col) => { g.fillStyle = col; L.forEach((s, i) => { let px = align === 'left' ? 0 : Math.round((W - width(s, cell, gap)) / 2); const py = i * (10 + lead) * cell; for (const ch of s) { const G = FONT[ch] || FONT['?']; for (let v = 0; v < 10 * cell; v++) for (let u = 0; u < G[0].length * cell; u++) if (G[Math.floor(v / cell)][Math.floor(u / cell)] === '1' && !(bridge && v === 5 * cell) && !(wear && hash((px + u) >> 1, (py + v) >> 1) * 0.6 + hash(px + u, py + v) * 0.4 < wear)) g.fillRect(px + u + ox, py + v + oy, 1, 1); px += (G[0].length + gap) * cell; } }); };
  if (shade) put(d, d, shade); put(0, 0, color);
  const key = `__sign${n++}`, s = c.gs; s.textures.addCanvas(key, cv); const im = s.add.image(x, y, key).setOrigin(0.5).setScale(4).setAlpha(alpha).setDepth(depth ?? floor(c) + 0.01); im.texture.setFilter?.(1); if (blend != null) im.setBlendMode(blend); im.__sign = true; return im;
}
/** the height just under everybody's feet */
export const floor = (c) => c.mem.floor ??= c.view.floor ?? 0.5;
