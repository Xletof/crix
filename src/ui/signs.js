// WHAT STANDS IN THE WORLD: the word under a weapon on the floor and the one over a terminal. Their entities are frozen and make a canvas
// text of their own; before it is ever drawn it is swapped for the same word lettered from the sheet: same place, same life, no pulse.
import { words, C } from './kit.js';

const SAYS = { SLICED: 'DONE.' }, HUES = { '#ffaa30': C.gold, '#40ff80': C.green };
function letter(scene, owner, dy) {
  const t = owner.label; if (t?.type !== 'Text') return;
  const o = words(scene, t.x, t.y + dy, SAYS[t.text] || t.text, { cell: 2, color: HUES[t.style.color] || t.style.color, depth: t.depth }), put = o.setPosition.bind(o), text = o.setText.bind(o), color = o.setColor.bind(o);
  o.setPosition = (x, y) => put(x, y + dy); o.setText = (v) => text(SAYS[v] || v); o.setColor = (c) => color(HUES[c] || c); o.setAlpha = () => o; owner.label = o; t.destroy();
}
/** After the game's own update, so whatever was put down in this frame is never seen in its old lettering. */
export function letterWorld(gs) { for (const p of gs.weaponPickups || []) letter(gs, p, 4); for (const t of gs.terminals || []) letter(gs, t, -4); }
