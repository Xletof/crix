// The painted decks, made off the page while the game loads. A menu never waits for its floor: it opens in the dark, and when the
// floor is ready the lamps come on.
import { paintDeck } from './deck.js';
import { texture, CELL } from './kit.js';

const done = new Map(), want = new Map(); let worker = null, started = false;
export const floorStats = { made: {}, errors: [] };
function begin() {
  if (started) return; started = true;
  const fell = (e) => { floorStats.errors.push(String(e)); worker = null; for (const k of [...want.keys()]) give(k, paintDeck(k), 'page'); };
  try { worker = new Worker(new URL('./deckWorker.js', import.meta.url), { type: 'module' }); worker.onerror = (e) => fell(e?.message || 'worker'); worker.onmessage = ({ data }) => (data.error ? fell(data.error) : give(data.kind, data.p, 'worker')); } catch (e) { worker = null; floorStats.errors.push(String(e)); }
}
function give(kind, p, by) { done.set(kind, p); floorStats.made[kind] = by; const f = want.get(kind); want.delete(kind); f?.forEach((g) => g()); }
/** Start painting; `kinds` in the order they will be needed. */
export function prepare(...kinds) { begin(); for (const k of kinds) if (!done.has(k) && !want.has(k)) { want.set(k, []); worker?.postMessage(k); } }
/** Lay a deck under a scene. Calls `lit` once it is there (at once if it is ready). */
export function floor(scene, kind, lit) {
  let gone = false; scene.events.once('shutdown', () => { gone = true; });
  const lay = (late) => { if (gone || !scene.sys.displayList) return; const im = scene.add.image(0, 0, texture(scene, `deck-${kind}`, done.get(kind))).setOrigin(0).setScale(CELL).setDepth(-10); if (late) { im.setTint(0x30343f); scene.time.delayedCall(70, () => im.setTint(0x9aa0ac)); scene.time.delayedCall(120, () => im.setTint(0x50555f)); scene.time.delayedCall(190, () => im.clearTint()); } lit?.(im, late); };
  if (done.has(kind)) return lay(false);
  prepare(kind); if (!worker) { give(kind, paintDeck(kind), 'page'); return lay(false); }
  want.get(kind).push(() => lay(true));
}
